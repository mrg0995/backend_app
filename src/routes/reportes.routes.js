import { Router } from 'express';
import { checkToken } from '../middlewares/auth.middleware.js';
import { crearReporte } from '../controllers/reportes.controller.js';

const router = Router();

// Rutas de reportes: cualquier usuario con sesión puede reportar
router.post('/', checkToken, crearReporte);

export default router;
