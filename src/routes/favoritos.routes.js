import { Router } from 'express';
import { checkToken } from '../middlewares/auth.middleware.js';
import { getFavoritos, guardarFavorito, quitarFavorito } from '../controllers/favoritos.controller.js';

const router = Router();

// Los favoritos son de cada usuario: todas las rutas con sesión
router.use(checkToken);

router.get('/', getFavoritos);
router.post('/:idArticulo', guardarFavorito);
router.delete('/:idArticulo', quitarFavorito);

export default router;