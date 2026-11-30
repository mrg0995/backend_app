import moderacionModel from '../models/moderacion.model.js';
import mensajesModel from '../models/mensajes.model.js';

const ESTADOS = ['pendiente', 'resuelto'];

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