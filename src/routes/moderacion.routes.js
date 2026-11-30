import { Router } from 'express';
import { checkToken, checkRole } from '../middlewares/auth.middleware.js';
import { checkReporte } from '../middlewares/moderacion.middleware.js';
import { getReportes, getReporte, getHistorial } from '../controllers/moderacion.controller.js';

const router = Router();

router.use(checkToken, checkRole('moderador', 'administrador'));
router.get('/reportes', getReportes);
router.get('/reportes/:idReporte', checkReporte, getReporte);
router.get('/historial', getHistorial);

export default router;