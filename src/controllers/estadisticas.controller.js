import { getEstadisticas } from '../models/estadisticas.model.js';

export const getEstadisticasAdmin = async (req, res, next) => {
    try {
        const estadisticas = await getEstadisticas();
        res.json(estadisticas);
    } catch (error) {
        next(error);
    }
};
