import { Router } from 'express';
import { checkToken, checkRole } from '../middlewares/auth.middleware.js';
import { crear, editar, borrar } from '../controllers/admin-categorias.controller.js';

const router = Router();

// Rutas de admin

// --- Categorías (Persona 2) ---
router.post('/categorias', checkToken, checkRole('administrador'), crear);
router.put('/categorias/:idCategoria', checkToken, checkRole('administrador'), editar);
router.delete('/categorias/:idCategoria', checkToken, checkRole('administrador'), borrar);
// --- Fin categorías ---

export default router;