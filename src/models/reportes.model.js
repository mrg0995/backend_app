import db from '../config/db.js';

/**
 * Columna de la tabla reporte que guarda el destino de cada tipo.
 * Solo una de las tres tiene valor (lo comprueba chk_reporte_destino).
 */
export const COLUMNA_DESTINO = {
    articulo: 'id_articulo',
    usuario: 'id_usuario_reportado',
    conversacion: 'id_conversacion'
};

/**
 * Un reporte por su id, con el formato de docs/api.md (objeto reporte).
 * @param {number} id
 * @param {import('mysql2/promise').Pool | import('mysql2/promise').PoolConnection} [conexion=db]
 * @returns {Promise<object|null>}
 */
const selectById = async (id, conexion = db) => {
    const [result] = await conexion.execute(
        `SELECT id, tipo, id_articulo, id_usuario_reportado, id_conversacion, motivo, estado, fecha_creacion
        FROM reporte WHERE id = ?`,
        [id]
    );
    return result[0] ?? null;
}

/**
 * ¿Tiene ya este usuario un reporte pendiente sobre el mismo destino?
 * @param {number} idDenunciante
 * @param {'articulo'|'usuario'|'conversacion'} tipo
 * @param {number} idDestino
 * @returns {Promise<boolean>}
 */
const existePendiente = async (idDenunciante, tipo, idDestino) => {
    const [result] = await db.execute(
        `SELECT id FROM reporte
        WHERE id_denunciante = ? AND tipo = ? AND ${COLUMNA_DESTINO[tipo]} = ? AND estado = 'pendiente'
        LIMIT 1`,
        [idDenunciante, tipo, idDestino]
    );
    return result.length > 0;
}

/**
 * Guarda un reporte nuevo (pendiente). Solo rellena la columna del destino de su tipo.
 * Se le pasa la conexión de la transacción.
 * @param {{idDenunciante: number, tipo: string, idDestino: number, motivo: string}} datos
 * @param {import('mysql2/promise').PoolConnection} conexion
 * @returns {Promise<number>} El id del reporte creado
 */
const insert = async ({ idDenunciante, tipo, idDestino, motivo }, conexion) => {
    const [result] = await conexion.execute(
        `INSERT INTO reporte (id_denunciante, tipo, ${COLUMNA_DESTINO[tipo]}, motivo) VALUES (?, ?, ?, ?)`,
        [idDenunciante, tipo, idDestino, motivo]
    );
    return result.insertId;
}

/**
 * Pasa un artículo a en_revision, pero solo si estaba publicado.
 * Se le pasa la conexión de la transacción.
 * @param {number} idArticulo
 * @param {import('mysql2/promise').PoolConnection} conexion
 * @returns {Promise<boolean>} true si ha cambiado el estado
 */
const pasarArticuloARevision = async (idArticulo, conexion) => {
    const [result] = await conexion.execute(
        `UPDATE articulo SET estado = 'en_revision' WHERE id = ? AND estado = 'publicado'`,
        [idArticulo]
    );
    return result.affectedRows === 1;
}

export default { selectById, existePendiente, insert, pasarArticuloARevision };
