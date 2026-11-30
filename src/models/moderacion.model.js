import db from '../config/db.js';
import usuariosModel from './usuarios.model.js';

/**
 * Reporte con los datos que necesita el moderador (el formato de docs/api.md, «Objeto reporte de moderación»).
 * @typedef {Object} ReporteModeracion
 * @property {number} id
 * @property {'articulo'|'usuario'|'conversacion'} tipo
 * @property {number|null} id_articulo
 * @property {number|null} id_usuario_reportado
 * @property {number|null} id_conversacion
 * @property {string} motivo
 * @property {'pendiente'|'resuelto'} estado
 * @property {Date} fecha_creacion
 * @property {{id: number, nombre_usuario: string}} denunciante
 * @property {Object} destino - Una sola clave según el tipo: articulo, usuario o conversacion.
 * @property {{id: number, nombre_usuario: string, bloqueado: boolean}} afectado
 * @property {number} otros_pendientes
 * @property {Object|null} accion
 */

/**
 * Consulta de los reportes con todo lo que necesita el moderador. Después va el WHERE de cada función.
 * - Los LEFT JOIN del destino solo encuentran algo en el que corresponde al tipo; los otros quedan a NULL.
 * - El afectado depende del tipo: el dueño del artículo, el usuario reportado
 *   o, en una conversación, el participante que no ha hecho el reporte.
 * - Cada reporte resuelto tiene una fila en accion_moderacion; los pendientes, ninguna (accion a NULL).
 */
const SELECT_REPORTE = `
    SELECT r.id, r.tipo, r.id_articulo, r.id_usuario_reportado, r.id_conversacion,
        r.motivo, r.estado, r.fecha_creacion,
        d.id AS denunciante_id, d.nombre_usuario AS denunciante_nombre,
        a.titulo AS articulo_titulo, a.estado AS articulo_estado,
        (SELECT f.url FROM foto_articulo f WHERE f.id_articulo = a.id ORDER BY f.posicion LIMIT 1) AS articulo_foto,
        ur.nombre_usuario AS reportado_nombre, ur.foto_url AS reportado_foto,
        ca.id AS conv_articulo_id, ca.titulo AS conv_articulo_titulo,
        cc.id AS comprador_id, cc.nombre_usuario AS comprador_nombre,
        cv.id AS vendedor_id, cv.nombre_usuario AS vendedor_nombre,
        af.id AS afectado_id, af.nombre_usuario AS afectado_nombre, af.bloqueado AS afectado_bloqueado,
        (SELECT COUNT(*) FROM reporte o
            WHERE o.estado = 'pendiente' AND o.id <> r.id AND o.tipo = r.tipo
                AND o.id_articulo <=> r.id_articulo
                AND o.id_usuario_reportado <=> r.id_usuario_reportado
                AND o.id_conversacion <=> r.id_conversacion) AS otros_pendientes,
        am.id AS accion_id, am.accion, am.comentario, am.fecha_creacion AS accion_fecha,
        mo.id AS moderador_id, mo.nombre_usuario AS moderador_nombre
    FROM reporte r
    JOIN usuario d ON d.id = r.id_denunciante
    LEFT JOIN articulo a ON a.id = r.id_articulo
    LEFT JOIN usuario ur ON ur.id = r.id_usuario_reportado
    LEFT JOIN conversacion c ON c.id = r.id_conversacion
    LEFT JOIN articulo ca ON ca.id = c.id_articulo
    LEFT JOIN usuario cc ON cc.id = c.id_comprador
    LEFT JOIN usuario cv ON cv.id = c.id_vendedor
    LEFT JOIN usuario af ON af.id = CASE r.tipo
        WHEN 'articulo' THEN a.id_usuario
        WHEN 'usuario' THEN r.id_usuario_reportado
        ELSE IF(c.id_comprador = r.id_denunciante, c.id_vendedor, c.id_comprador)
    END
    LEFT JOIN accion_moderacion am ON am.id_reporte = r.id
    LEFT JOIN usuario mo ON mo.id = am.id_moderador`;

/** Arma el destino según el tipo del reporte: un objeto con una sola clave */
const aDestino = (fila) => {
    if (fila.tipo === 'articulo') {
        return { articulo: { id: fila.id_articulo, titulo: fila.articulo_titulo, estado: fila.articulo_estado, foto_portada: fila.articulo_foto } };
    }
    if (fila.tipo === 'usuario') {
        return { usuario: { id: fila.id_usuario_reportado, nombre_usuario: fila.reportado_nombre, foto_url: fila.reportado_foto } };
    }
    return {
        conversacion: {
            id: fila.id_conversacion,
            articulo: { id: fila.conv_articulo_id, titulo: fila.conv_articulo_titulo },
            comprador: { id: fila.comprador_id, nombre_usuario: fila.comprador_nombre },
            vendedor: { id: fila.vendedor_id, nombre_usuario: fila.vendedor_nombre }
        }
    };
}

/**
 * Pasa una fila de SELECT_REPORTE al formato del contrato.
 * @returns {ReporteModeracion}
 */
const aReporte = (fila) => ({
    id: fila.id,
    tipo: fila.tipo,
    id_articulo: fila.id_articulo,
    id_usuario_reportado: fila.id_usuario_reportado,
    id_conversacion: fila.id_conversacion,
    motivo: fila.motivo,
    estado: fila.estado,
    fecha_creacion: fila.fecha_creacion,
    denunciante: { id: fila.denunciante_id, nombre_usuario: fila.denunciante_nombre },
    destino: aDestino(fila),
    afectado: { id: fila.afectado_id, nombre_usuario: fila.afectado_nombre, bloqueado: fila.afectado_bloqueado === 1 },
    otros_pendientes: fila.otros_pendientes,
    accion: fila.accion_id === null
        ? null
        : {
            id: fila.accion_id,
            accion: fila.accion,
            comentario: fila.comentario,
            moderador: { id: fila.moderador_id, nombre_usuario: fila.moderador_nombre },
            fecha_creacion: fila.accion_fecha
        }
});

/**
 * Reportes pendientes (del más antiguo al más reciente) o resueltos (del más reciente al más antiguo).
 * @param {'pendiente'|'resuelto'} estado
 * @returns {Promise<ReporteModeracion[]>}
 */
const selectByEstado = async (estado) => {
    // El orden no puede ir con «?»: se elige entre dos textos fijos, nunca con lo que llega del usuario
    const orden = estado === 'pendiente' ? 'ASC' : 'DESC';
    const [result] = await db.execute(
        `${SELECT_REPORTE} WHERE r.estado = ? ORDER BY r.fecha_creacion ${orden}, r.id ${orden}`,
        [estado]
    );
    return result.map(aReporte);
}

/**
 * Un reporte con todos sus datos.
 * @param {number} idReporte
 * @returns {Promise<ReporteModeracion|null>} El reporte, o null si no existe.
 */
const selectById = async (idReporte) => {
    const [result] = await db.execute(`${SELECT_REPORTE} WHERE r.id = ?`, [idReporte]);
    if (result.length === 0) {
        return null;
    }
    return aReporte(result[0]);
}

/**
 * Las decisiones más recientes, de la más nueva a la más antigua (el formato de docs/api.md, «Historial»).
 * @param {number} [limite=100]
 * @returns {Promise<Object[]>}
 */
const selectHistorial = async (limite = 100) => {
    const [result] = await db.query(
        `${SELECT_REPORTE} WHERE am.id IS NOT NULL ORDER BY am.fecha_creacion DESC, am.id DESC LIMIT ?`,
        [limite]
    );
    return result.map((fila) => {
        const reporte = aReporte(fila);
        return {
            ...reporte.accion,
            reporte: {
                id: reporte.id,
                tipo: reporte.tipo,
                motivo: reporte.motivo,
                destino: reporte.destino,
                afectado: reporte.afectado
            }
        };
    });
}

/**
 * Guarda la decisión de un moderador sobre un reporte, todo en una transacción:
 * 1. Busca los reportes pendientes del mismo destino (este incluido) y los bloquea con FOR UPDATE
 *    para que otro moderador no pueda decidir a la vez sobre ellos.
 * 2. Guarda una fila en accion_moderacion por cada uno y los marca como resueltos.
 * 3. Aplica el efecto de la acción sobre el artículo o el usuario afectado.
 * Si algo falla, se deshace todo (rollback).
 *
 * @param {ReporteModeracion} reporte - El reporte tal como lo carga checkReporte.
 * @param {'mantener'|'retirar'|'avisar_usuario'|'bloquear_usuario'} accion
 * @param {string} comentario
 * @param {number} idModerador
 * @returns {Promise<number>} Cuántos reportes se han resuelto (0 si este ya no estaba pendiente).
 */
const resolver = async (reporte, accion, comentario, idModerador) => {
    const conexion = await db.getConnection();
    try {
        await conexion.beginTransaction();

        // 1. Pendientes del mismo destino (este incluido). Con <=> porque dos de los tres ids son NULL
        const [pendientes] = await conexion.execute(
            `SELECT id FROM reporte
            WHERE estado = 'pendiente' AND tipo = ?
                AND id_articulo <=> ? AND id_usuario_reportado <=> ? AND id_conversacion <=> ?
            FOR UPDATE`,
            [reporte.tipo, reporte.id_articulo, reporte.id_usuario_reportado, reporte.id_conversacion]
        );
        const ids = pendientes.map((fila) => fila.id);

        // Otro moderador lo ha resuelto mientras tanto: no se guarda nada
        if (!ids.includes(reporte.id)) {
            await conexion.rollback();
            return 0;
        }

        // 2. Una acción por reporte, y todos resueltos
        for (const idReporte of ids) {
            await conexion.execute('INSERT INTO accion_moderacion (id_reporte, id_moderador, accion, comentario) VALUES (?, ?, ?, ?)', [idReporte, idModerador, accion, comentario]);
        }
        const marcas = ids.map(() => '?').join(', ');
        await conexion.execute(`UPDATE reporte SET estado = 'resuelto' WHERE id IN (${marcas})`, ids);

        // 3. El efecto de la acción
        if (accion === 'bloquear_usuario') {
            await usuariosModel.setBloqueado(reporte.afectado.id, true, conexion);
            await conexion.execute(`UPDATE articulo SET estado = 'retirado' WHERE id_usuario = ? AND estado IN ('publicado', 'en_revision')`, [reporte.afectado.id]);
        } else if (reporte.tipo === 'articulo') {
            if (accion === 'retirar') {
                await conexion.execute(`UPDATE articulo SET estado = 'retirado' WHERE id = ? AND estado IN ('publicado', 'en_revision')`, [reporte.id_articulo]);
            } else {
                // mantener y avisar_usuario: si estaba en revisión por el reporte, vuelve a publicarse
                await conexion.execute(`UPDATE articulo SET estado = 'publicado' WHERE id = ? AND estado = 'en_revision'`, [reporte.id_articulo]);
            }
        }

        await conexion.commit();
        return ids.length;
    } catch (error) {
        await conexion.rollback();
        throw error;
    } finally {
        conexion.release();
    }
}

export default { selectByEstado, selectById, selectHistorial, resolver };