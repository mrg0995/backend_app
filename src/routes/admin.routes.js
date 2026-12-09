import { Router } from 'express';
import { checkToken, checkRole } from '../middlewares/auth.middleware.js';
import { getUsuarios, patchRolUsuario, patchBloqueoUsuario, deleteUsuario } from '../controllers/admin-usuarios.controller.js';
import { crear, editar, borrar } from '../controllers/admin-categorias.controller.js';

import { getEstadisticasAdmin } from '../controllers/estadisticas.controller.js';

const router = Router();

router.use(checkToken, checkRole('administrador'));

// Rutas de /usuarios
router.get('/usuarios', getUsuarios);
router.patch('/usuarios/:idUsuario/rol', patchRolUsuario);
router.patch('/usuarios/:idUsuario/bloqueo', patchBloqueoUsuario);
router.delete('/usuarios/:idUsuario', deleteUsuario);

// Aquí se añaden las rutas de categorías (Pam) y estadísticas (Adel)

// --- Categorías (Persona 2) ---
router.post('/categorias', crear);
router.put('/categorias/:idCategoria', editar);
router.delete('/categorias/:idCategoria', borrar);
// --- Fin categorías ---

// Estadísticas (Persona 3)
router.get('/estadisticas', getEstadisticasAdmin);

export default router;