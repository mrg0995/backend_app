import { Router } from 'express';
import { checkToken, checkRole } from '../middlewares/auth.middleware.js';
import { listarUsuarios, cambiarRolUsuario, cambiarBloqueoUsuario, borrarUsuario } from '../controllers/admin-usuarios.controller.js';

const router = Router();

// Todas las rutas de administración requieren sesión y rol administrador
router.use(checkToken, checkRole('administrador'));

// --- Usuarios (admin) ---
router.get('/usuarios', listarUsuarios);
router.patch('/usuarios/:idUsuario/rol', cambiarRolUsuario);
router.patch('/usuarios/:idUsuario/bloqueo', cambiarBloqueoUsuario);
router.delete('/usuarios/:idUsuario', borrarUsuario);

// --- Categorías y estadísticas ---

export default router;