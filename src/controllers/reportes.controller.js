import db from '../config/db.js';
import reportesModel, { COLUMNA_DESTINO } from '../models/reportes.model.js';
import * as ArticulosModel from '../models/articulos.model.js';
import usuariosModel from '../models/usuarios.model.js';
import conversacionesModel from '../models/conversaciones.model.js';
import { crearNotificacion } from '../socket/notificaciones.js';

const MAX_MOTIVO = 255;

/**
 * Comprueba que el destino existe y que el usuario lo puede reportar.
 * Devuelve el error ({ status, message }) si no se puede, o los datos del destino si se puede.
 * @param {'articulo'|'usuario'|'conversacion'} tipo
 * @param {number} idDestino
 * @param {number} idUsuario - Quien reporta
 */
const comprobarDestino = async (tipo, idDestino, idUsuario) => {
    if (tipo === 'articulo') {
        const articulo = await ArticulosModel.selectById(idDestino);
        // Los borradores y los retirados no se ven en la web: no se pueden reportar
        if (!articulo || ['borrador', 'retirado'].includes(articulo.estado)) {
            return { error: { status: 404, message: 'El artículo no existe' } };
        }
        if (articulo.vendedor.id === idUsuario) {
            return { error: { status: 403, message: 'No puedes reportar tu propio artículo' } };
        }
        return { articulo };
    }

    if (tipo === 'usuario') {
        const usuario = await usuariosModel.selectById(idDestino);
        if (!usuario || usuario.eliminado) {
            return { error: { status: 404, message: 'El usuario no existe' } };
        }
        if (usuario.id === idUsuario) {
            return { error: { status: 403, message: 'No puedes reportarte a ti mismo' } };
        }
        return {};
    }

    // conversacion
    const conversacion = await conversacionesModel.selectById(idDestino);
    if (!conversacion) {
        return { error: { status: 404, message: 'La conversación no existe' } };
    }
    if (conversacion.id_comprador !== idUsuario && conversacion.id_vendedor !== idUsuario) {
        return { error: { status: 403, message: 'No participas en esta conversación' } };
    }
    return {};
};

/**
 * Reporta un artículo, un usuario o una conversación.
 *
 * POST /api/reportes
 * Body: { tipo, id_articulo | id_usuario_reportado | id_conversacion, motivo }
 *
 * Si se reporta un artículo publicado, el reporte y el paso del artículo a en_revision van en
 * una transacción (si falla uno, no se guarda ninguno) y, al terminar, se avisa a su dueño.
 *
 * Respuestas:
 * - 201: el reporte creado
 * - 400: tipo no válido, falta el id del tipo o llega otro, o el motivo está vacío o es demasiado largo
 * - 403: te reportas a ti, tu propio artículo o una conversación en la que no participas
 * - 404: el destino no existe (o el artículo es un borrador o está retirado)
 * - 409: ya tienes un reporte pendiente sobre el mismo destino
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export const crearReporte = async (req, res) => {
    const { tipo, motivo } = req.body ?? {};

    // 1. Datos del body
    if (!Object.hasOwn(COLUMNA_DESTINO, tipo ?? '')) {
        return res.status(400).json({ message: 'El tipo debe ser articulo, usuario o conversacion' });
    }

    const campoDestino = COLUMNA_DESTINO[tipo];
    const idDestino = Number(req.body[campoDestino]);
    if (!Number.isInteger(idDestino) || idDestino <= 0) {
        return res.status(400).json({ message: `Falta ${campoDestino} o no es un número válido` });
    }

    const otrosCampos = Object.values(COLUMNA_DESTINO).filter((campo) => campo !== campoDestino);
    if (otrosCampos.some((campo) => req.body[campo] !== undefined && req.body[campo] !== null)) {
        return res.status(400).json({ message: `En un reporte de tipo ${tipo} solo va ${campoDestino}` });
    }

    if (typeof motivo !== 'string' || motivo.trim() === '') {
        return res.status(400).json({ message: 'El motivo es obligatorio' });
    }
    if (motivo.trim().length > MAX_MOTIVO) {
        return res.status(400).json({ message: `El motivo no puede tener más de ${MAX_MOTIVO} caracteres` });
    }

    // 2. El destino existe y se puede reportar
    const idUsuario = req.usuario.id;
    const { error, articulo } = await comprobarDestino(tipo, idDestino, idUsuario);
    if (error) {
        return res.status(error.status).json({ message: error.message });
    }

    // 3. Un solo reporte pendiente por usuario y destino
    if (await reportesModel.existePendiente(idUsuario, tipo, idDestino)) {
        return res.status(409).json({ message: 'Ya tienes un reporte pendiente sobre esto' });
    }

    // 4. Guardar el reporte (y pasar el artículo a revisión) en una transacción
    const conexion = await db.getConnection();
    let idReporte;
    let pasoARevision = false;
    try {
        await conexion.beginTransaction();
        idReporte = await reportesModel.insert({ idDenunciante: idUsuario, tipo, idDestino, motivo: motivo.trim() }, conexion);
        if (tipo === 'articulo') {
            pasoARevision = await reportesModel.pasarArticuloARevision(idDestino, conexion);
        }
        await conexion.commit();
    } catch (err) {
        await conexion.rollback();
        throw err;
    } finally {
        conexion.release();
    }

    // 5. Aviso al dueño del artículo, solo si ha pasado a revisión.
    //    Va después del commit: si fallara el aviso, el reporte ya está guardado.
    if (pasoARevision) {
        try {
            await crearNotificacion(
                articulo.vendedor.id,
                'moderacion',
                `Tu artículo «${articulo.titulo}» está en revisión por un reporte`,
                '/mis-articulos'
            );
        } catch (err) {
            console.error('No se pudo avisar al dueño del artículo reportado:', err.message);
        }
    }

    const reporte = await reportesModel.selectById(idReporte);
    res.status(201).json(reporte);
};
