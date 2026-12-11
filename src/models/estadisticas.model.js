import pool from '../config/db.js';

// Las consultas devuelven los totales, no las filas de cada tabla.
const estados = ['borrador', 'publicado', 'en_revision', 'retirado', 'vendido'];
const acciones = ['mantener', 'retirar', 'avisar_usuario', 'bloquear_usuario'];

function agrupar(filas, campo, valores) {
    const resultado = Object.fromEntries(valores.map(valor => [valor, 0]));
    for (const fila of filas) {
        if (valores.includes(fila[campo])) {
            resultado[fila[campo]] = Number(fila.total);
        }
    }
    return resultado;
}

export const getEstadisticas = async (db = pool) => {
    const [usuarios] = await db.query(`
        SELECT COUNT(*) AS total,
               COUNT(CASE WHEN fecha_creacion >= NOW() - INTERVAL 30 DAY
                           AND fecha_creacion <= NOW() THEN 1 END) AS nuevos_30_dias,
               COUNT(CASE WHEN bloqueado = TRUE THEN 1 END) AS bloqueados
        FROM usuario
        WHERE eliminado = FALSE`);

    const [articulos] = await db.query(`
        SELECT estado, COUNT(*) AS total
        FROM articulo
        GROUP BY estado`);

    // No existe fecha_venta en el esquema; usamos la última actualización del vendido.
    const [vendidos] = await db.query(`
        SELECT DATE_FORMAT(fecha_actualizacion, '%Y-%m') AS mes, COUNT(*) AS total
        FROM articulo
        WHERE estado = 'vendido'
        GROUP BY DATE_FORMAT(fecha_actualizacion, '%Y-%m')
        ORDER BY mes ASC`);

    const [reportes] = await db.query(`
        SELECT estado, COUNT(*) AS total
        FROM reporte
        GROUP BY estado`);

    const [moderacion] = await db.query(`
        SELECT accion, COUNT(*) AS total
        FROM accion_moderacion
        GROUP BY accion`);

    const [categorias] = await db.query(`
        SELECT c.id, c.nombre, COUNT(a.id) AS total
        FROM categoria c
        JOIN articulo a ON a.id_categoria = c.id
        GROUP BY c.id, c.nombre
        ORDER BY total DESC, c.id ASC
        LIMIT 5`);

    return {
        usuarios: {
            total: Number(usuarios[0].total),
            nuevos_30_dias: Number(usuarios[0].nuevos_30_dias),
            bloqueados: Number(usuarios[0].bloqueados)
        },
        articulos_por_estado: agrupar(articulos, 'estado', estados),
        vendidos_por_mes: vendidos.map(fila => ({ mes: fila.mes, total: Number(fila.total) })),
        reportes: agrupar(reportes, 'estado', ['pendiente', 'resuelto']),
        acciones_moderacion: agrupar(moderacion, 'accion', acciones),
        categorias: categorias.map(fila => ({ id: Number(fila.id), nombre: fila.nombre, total: Number(fila.total) }))
    };
};
