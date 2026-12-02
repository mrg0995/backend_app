import favoritosModel from '../models/favoritos.model.js';
import * as articulosModel from '../models/articulos.model.js';

/**
 * Mis favoritos.
 * GET /api/favoritos
 *
 * Respuestas:
 * - 200: array de artículos en formato tarjeta
 */
export const getFavoritos = async (req, res) => {
    const favoritos = await favoritosModel.selectByUsuario(req.usuario.id);
    res.json(favoritos);
}

/**
 * Guarda un artículo en mis favoritos. Si ya estaba, responde igual.
 * POST /api/favoritos/:idArticulo
 *
 * Respuestas:
 * - 201: guardado
 * - 400: el id no es válido
 * - 403: el artículo es tuyo
 * - 404: el artículo no existe o no está publicado
 */
export const guardarFavorito = async (req, res) => {
    const idArticulo = Number(req.params.idArticulo);
    if (!Number.isInteger(idArticulo) || idArticulo <= 0) {
        return res.status(400).json({ message: 'El id del artículo no es válido' });
    }

    const articulo = await articulosModel.selectById(idArticulo);
    if (!articulo || articulo.estado !== 'publicado') {
        return res.status(404).json({ message: 'El artículo no existe o no está publicado' });
    }
    if (articulo.vendedor.id === req.usuario.id) {
        return res.status(403).json({ message: 'No puedes guardar tu propio artículo' });
    }
    await favoritosModel.insert(req.usuario.id, idArticulo);
    res.status(201).json({ message: 'Guardado en favoritos' });
}

/**
 * Quita un artículo de mis favoritos. Si no estaba, responde igual.
 * DELETE /api/favoritos/:idArticulo
 *
 * Respuestas:
 * - 200: quitado
 * - 400: el id no es válido
 */
export const quitarFavorito = async (req, res) => {
    const idArticulo = Number(req.params.idArticulo);
    if (!Number.isInteger(idArticulo) || idArticulo <= 0) {
        return res.status(400).json({ message: 'El id del artículo no es válido' });
    }

    await favoritosModel.remove(req.usuario.id, idArticulo);
    res.json({ message: 'Quitado de favoritos' });
}