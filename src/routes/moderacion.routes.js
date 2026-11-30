import { Router } from 'express';
import { checkToken, checkRole } from '../middlewares/auth.middleware.js';
import { checkReporte } from '../middlewares/moderacion.middleware.js';
import { getReportes, getReporte, getHistorial, decidir } from '../controllers/moderacion.controller.js';


const router = Router();

router.use(checkToken, checkRole('moderador', 'administrador'));
router.get('/reportes', getReportes);
router.get('/reportes/:idReporte', checkReporte, getReporte);
router.post('/reportes/:idReporte/accion', checkReporte, decidir);
router.get('/historial', getHistorial);

export default router;