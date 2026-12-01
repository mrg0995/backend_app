import moderacionModel from '../models/moderacion.model.js';
import mensajesModel from '../models/mensajes.model.js';
import usuariosModel from '../models/usuarios.model.js';
import { crearNotificacion } from '../socket/notificaciones.js';
import { desconectarUsuario } from '../socket/index.js';

/** Valores que admite el back (docs/api.md, «Moderación») */
const ESTADOS = ['pendiente', 'resuelto'];
const ACCIONES = ['mantener', 'retirar', 'avisar_usuario', 'bloquear_usuario'];

/** Máximo de caracteres del comentario del moderador (docs/api.md) */
const MAX_COMENTARIO = 1000;

/**
 * Reportes pendientes o resueltos.
 * GET /api/moderacion/reportes?estado=pendiente|resuelto (por defecto, pendiente)
 *
 * Respuestas:
 * - 200: array de reportes
 * - 400: el estado no es pendiente ni resuelto
 */
export const getReportes = async (req, res) => {
    const estado = req.query.estado ?? 'pendiente';
    if (!ESTADOS.includes(estado)) {
        return res.status(400).json({ message: 'El estado tiene que ser pendiente o resuelto' });
    }

    const reportes = await moderacionModel.selectByEstado(estado);
    res.json(reportes);
}

/**
 * Un reporte con todos sus datos. Si es de una conversación, lleva también sus mensajes.
 * GET /api/moderacion/reportes/:idReporte (usa checkReporte -> req.reporte)
 */
export const getReporte = async (req, res) => {
    const reporte = req.reporte;
    if (reporte.tipo === 'conversacion') {
        const mensajes = await mensajesModel.selectByConversacion(reporte.id_conversacion);
        return res.json({ ...reporte, mensajes });
    }
    res.json(reporte);
}

/**
 * Las 100 decisiones más recientes.
 * GET /api/moderacion/historial
 */
export const getHistorial = async (req, res) => {
    const historial = await moderacionModel.selectHistorial();
    res.json(historial);
}

/**
 * Texto y enlace del aviso al afectado, o null si esa decisión no avisa a nadie.
 * @param {import('../models/moderacion.model.js').ReporteModeracion} reporte
 * @param {string} accion
 * @param {string} comentario
 * @returns {{texto: string, enlace: string|null}|null}
 */
const avisoPara = (reporte, accion, comentario) => {
    const articulo = reporte.destino.articulo;
    const enlace = articulo ? '/mis-articulos' : null;
    const recortar = (texto) => (texto.length > 255 ? `${texto.slice(0, 254)}…` : texto);

    if (accion === 'bloquear_usuario') {
        return { texto: recortar(`Tu cuenta ha sido bloqueada: ${comentario}`), enlace: null };
    }
    if (accion === 'retirar') {
        return { texto: recortar(`Se ha retirado «${articulo.titulo}»: ${comentario}`), enlace };
    }
    if (accion === 'avisar_usuario') {
        const sobre = articulo ? ` sobre «${articulo.titulo}»` : '';
        return { texto: recortar(`Aviso de moderación${sobre}: ${comentario}`), enlace };
    }
    // mantener: solo se avisa si el artículo estaba en revisión y vuelve a publicarse
    if (articulo && articulo.estado === 'en_revision') {
        return { texto: recortar(`Tu artículo «${articulo.titulo}» vuelve a estar publicado`), enlace };
    }
    return null;
}

/**
 * Decisión de un moderador sobre un reporte. Resuelve también los demás pendientes del mismo destino.
 * POST /api/moderacion/reportes/:idReporte/accion (usa checkReporte -> req.reporte)
 * Body: { accion, comentario }
 *
 * Respuestas:
 * - 201: { message, resueltos, reporte }
 * - 400: acción no válida, retirar en un reporte que no es de un artículo, o comentario vacío o largo
 * - 403: el reporte es tuyo o el afectado eres tú
 * - 409: el reporte ya está resuelto, o se intenta bloquear a un moderador o administrador
 */
export const decidir = async (req, res) => {
    const reporte = req.reporte;
    const accion = req.body?.accion;
    const comentario = typeof req.body?.comentario === 'string' ? req.body.comentario.trim() : '';

    if (!ACCIONES.includes(accion)) {
        return res.status(400).json({ message: 'La acción tiene que ser mantener, retirar, avisar_usuario o bloquear_usuario' });
    }
    if (accion === 'retirar' && reporte.tipo !== 'articulo') {
        return res.status(400).json({ message: 'Solo se pueden retirar artículos' });
    }
    if (!comentario || comentario.length > MAX_COMENTARIO) {
        return res.status(400).json({ message: `El comentario es obligatorio y tiene como máximo ${MAX_COMENTARIO} caracteres` });
    }

    const idModerador = req.usuario.id;
    if (reporte.denunciante.id === idModerador || reporte.afectado.id === idModerador) {
        return res.status(403).json({ message: 'No puedes decidir sobre un reporte tuyo o que te afecta a ti' });
    }
    if (reporte.estado === 'resuelto') {
        return res.status(409).json({ message: 'El reporte ya está resuelto' });
    }
    if (accion === 'bloquear_usuario') {
        const afectado = await usuariosModel.selectById(reporte.afectado.id);
        if (afectado.rol !== 'usuario') {
            return res.status(409).json({ message: 'No se puede bloquear a un moderador o administrador' });
        }
    }

    const resueltos = await moderacionModel.resolver(reporte, accion, comentario, idModerador);
    if (resueltos === 0) {
        return res.status(409).json({ message: 'El reporte ya está resuelto' });
    }

    try {
        const aviso = avisoPara(reporte, accion, comentario);
        if (aviso) {
            await crearNotificacion(reporte.afectado.id, 'moderacion', aviso.texto, aviso.enlace);
        }
        if (accion === 'bloquear_usuario') {
            desconectarUsuario(reporte.afectado.id);
        }
    } catch (error) {
        console.error('Decisión guardada, pero no se ha podido avisar al afectado:', error.message);
    }

    const actualizado = await moderacionModel.selectById(reporte.id);
    res.status(201).json({ message: 'Decisión guardada', resueltos, reporte: actualizado });
}