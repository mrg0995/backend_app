import moderacionModel from '../models/moderacion.model.js';

/**
 * Comprueba que el reporte existe y lo carga en req.reporte (con el formato de moderación).
 * Va DESPUÉS de checkToken y checkRole.
 *
 * Respuestas:
 * - 400: el id no es un número válido
 * - 404: el reporte no existe
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const checkReporte = async (req, res, next) => {
    const idReporte = Number(req.params.idReporte);
    if (!Number.isInteger(idReporte) || idReporte <= 0) {
        return res.status(400).json({ message: 'El id del reporte no es correcto.' });
    }

    const reporte = await moderacionModel.selectById(idReporte);
    if (!reporte) {
        return res.status(404).json({ message: 'El reporte no existe.' });
    }

    req.reporte = reporte;
    next();
}