import db from '../config/db.js';

/**
 * Mis favoritos en formato tarjeta (como la búsqueda), del más reciente al más antiguo.
 * Solo los publicados y los vendidos: los retirados, en revisión o borradores no se ven en la web.
 * @param {number} idUsuario
 * @returns {Promise<Object[]>}
 */
const selectByUsuario = async (idUsuario) => {
    const [result] = await db.execute(
        `SELECT a.id, a.titulo, a.precio, a.estado_conservacion, a.estado, a.ubicacion,
            u.id AS vendedor_id, u.nombre_usuario AS vendedor_nombre,
            (SELECT f.url FROM foto_articulo f WHERE f.id_articulo = a.id ORDER BY f.posicion LIMIT 1) AS foto_portada
        FROM favorito fa
        JOIN articulo a ON a.id = fa.id_articulo
        JOIN usuario u ON u.id = a.id_usuario
        WHERE fa.id_usuario = ? AND a.estado IN ('publicado', 'vendido')
        ORDER BY fa.fecha_creacion DESC`,
        [idUsuario]
    );
    return result.map((fila) => ({
        id: fila.id,
        titulo: fila.titulo,
        precio: Number(fila.precio),
        estado_conservacion: fila.estado_conservacion,
        estado: fila.estado,
        ubicacion: fila.ubicacion,
        foto_portada: fila.foto_portada,
        vendedor: { id: fila.vendedor_id, nombre_usuario: fila.vendedor_nombre }
    }));
}

/**
 * Guarda un artículo en favoritos. Si ya estaba, no hace nada (INSERT IGNORE).
 * @param {number} idUsuario
 * @param {number} idArticulo
 */
const insert = async (idUsuario, idArticulo) => {
    await db.execute('INSERT IGNORE INTO favorito (id_usuario, id_articulo) VALUES (?, ?)', [idUsuario, idArticulo]);
}

/**
 * Quita un artículo de favoritos. Si no estaba, no hace nada.
 * @param {number} idUsuario
 * @param {number} idArticulo
 */
const remove = async (idUsuario, idArticulo) => {
    await db.execute('DELETE FROM favorito WHERE id_usuario = ? AND id_articulo = ?', [idUsuario, idArticulo]);
}

export default { selectByUsuario, insert, remove };