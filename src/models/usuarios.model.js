import db from '../config/db.js';
import { escaparLike } from './busqueda.model.js';

/**
 * Usuario tal como se devuelve al front: todas las columnas menos password_hash.
 * @typedef {Object} Usuario
 * @property {number} id
 * @property {string} nombre_usuario - Nombre público del usuario.
 * @property {string} email - Nunca se muestra a otros usuarios.
 * @property {'usuario'|'moderador'|'administrador'} rol
 * @property {string|null} foto_url - Ruta de la foto de perfil, por ejemplo '/uploads/foto.jpg'.
 * @property {string|null} ubicacion
 * @property {boolean} bloqueado - true si la cuenta está bloqueada, false si no.
 * @property {boolean} eliminado - true si la cuenta está eliminada (borrado lógico), false si no.
 * @property {Date} fecha_creacion
 */

/**
 * Usuario con su contraseña cifrada. Solo se usa en el login, nunca se devuelve al front.
 * @typedef {Usuario & { password_hash: string }} UsuarioConPassword
 */

/** Columnas que se pueden devolver al front: todas menos password_hash. */
const COLUMNAS = 'id, nombre_usuario, email, rol, foto_url, ubicacion, bloqueado, eliminado, fecha_creacion';

const formatearUsuario = (fila) => {
    if (!fila) return null;
    return {
        ...fila,
        bloqueado: Boolean(fila.bloqueado),
        eliminado: Boolean(fila.eliminado),
    };
};

/**
 * Busca un usuario por su id, sin la contraseña.
 * @param {number} id - Id del usuario.
 * @returns {Promise<Usuario|null>} El usuario, o null si no existe.
 */
const selectById = async (id) => {
    const [result] = await db.execute(`SELECT ${COLUMNAS} FROM usuario WHERE id = ?`, [id]);
    if (result.length === 0) {
        return null;
    }
    return formatearUsuario(result[0]);
};

/**
 * Busca un usuario por su email, CON la contraseña cifrada.
 * Solo para el login: el resultado nunca se debe devolver al front tal cual.
 * @param {string} email - Email del usuario.
 * @returns {Promise<UsuarioConPassword|null>} El usuario con password_hash, o null si no existe.
 */
const selectByEmail = async (email) => {
    const [result] = await db.execute(`SELECT * FROM usuario WHERE email = ?`, [email]);
    if (result.length === 0) {
        return null;
    }
    return result[0];
};

/**
 * Busca un usuario por su nombre de usuario, sin la contraseña.
 * Sirve para comprobar si un nombre ya está cogido al registrarse o al editar el perfil.
 * @param {string} nombre_usuario - Nombre de usuario a buscar.
 * @returns {Promise<Usuario|null>} El usuario, o null si no existe.
 */
const selectByNombreUsuario = async (nombre_usuario) => {
    const [result] = await db.execute(`SELECT ${COLUMNAS} FROM usuario WHERE nombre_usuario = ?`, [nombre_usuario]);
    if (result.length === 0) {
        return null;
    }
    return formatearUsuario(result[0]);
};

/**
 * Crea un usuario nuevo con el rol 'usuario'.
 * @param {string} nombre_usuario - Nombre público, único.
 * @param {string} email - Email, único.
 * @param {string} password_hash - Contraseña ya cifrada con bcrypt, nunca en claro.
 * @param {string} [ubicacion] - Opcional. Si no llega, se guarda NULL.
 * @returns {Promise<import('mysql2').ResultSetHeader>} Resultado del insert: el id nuevo está en insertId.
 */
const insert = async (nombre_usuario, email, password_hash, ubicacion) => {
    const [result] = await db.execute(
        `INSERT INTO usuario (nombre_usuario, email, password_hash, ubicacion) VALUES (?, ?, ?, ?)`,
        [nombre_usuario, email, password_hash, ubicacion ?? null]
    );
    return result;
};

/**
 * Edita los datos del perfil de un usuario.
 * @param {number} id - Id del usuario.
 * @param {Object} datos
 * @param {string} datos.nombre_usuario - Nuevo nombre de usuario.
 * @param {string} [datos.ubicacion] - Nueva ubicación. Si no llega, se guarda NULL.
 * @returns {Promise<import('mysql2').ResultSetHeader>} Resultado del update: affectedRows es 0 si el usuario no existe.
 */
const update = async (id, { nombre_usuario, ubicacion }) => {
    const [result] = await db.execute(
        `UPDATE usuario SET nombre_usuario = ?, ubicacion = ? WHERE id = ?`,
        [nombre_usuario, ubicacion ?? null, id]
    );
    return result;
};

/**
 * Cambia la foto de perfil de un usuario.
 * @param {number} id - Id del usuario.
 * @param {string} foto_url - Ruta de la foto ya guardada, por ejemplo '/uploads/foto.jpg'.
 * @returns {Promise<import('mysql2').ResultSetHeader>} Resultado del update.
 */
const updateFoto = async (id, foto_url) => {
    const [result] = await db.execute(
        `UPDATE usuario SET foto_url = ? WHERE id = ?`,
        [foto_url, id]
    );
    return result;
};

/**
 * Bloquea o desbloquea a un usuario.
 * La usan la moderación (bloquear_usuario) y el admin (PATCH /api/admin/usuarios/:idUsuario/bloqueo).
 * @param {number} id - Id del usuario.
 * @param {boolean} bloqueado - true para bloquear, false para desbloquear.
 * @param {import('mysql2/promise').Pool | import('mysql2/promise').PoolConnection} [conexion=db]
 *   Conexión con la que se ejecuta. Dentro de una transacción se le pasa la conexión de la transacción.
 * @returns {Promise<import('mysql2').ResultSetHeader>} Resultado del update.
 */
const setBloqueado = async (id, bloqueado, conexion = db) => {
    const [result] = await conexion.execute(
        `UPDATE usuario SET bloqueado = ? WHERE id = ?`,
        [bloqueado, id]
    );
    return result;
};

/**
 * Lista usuarios para administración con búsqueda, filtros y paginación, sin password_hash.
 */
const listarAdmin = async ({
    q = '',
    rol = '',
    bloqueado = '',
    eliminado = '',
    pagina = 1,
    por_pagina = 12,
}) => {
    const condiciones = [];
    const params = [];

    if (eliminado === '' || eliminado === undefined || eliminado === null) {
        condiciones.push('eliminado = 0');
    } else {
        condiciones.push('eliminado = ?');
        params.push(eliminado ? 1 : 0);
    }

    if (q) {
        condiciones.push('(nombre_usuario LIKE ? OR email LIKE ?)');
        const patron = `%${escaparLike(q)}%`;
        params.push(patron, patron);
    }

    if (rol) {
        condiciones.push('rol = ?');
        params.push(rol);
    }

    if (bloqueado !== '' && bloqueado !== undefined && bloqueado !== null) {
        condiciones.push('bloqueado = ?');
        params.push(bloqueado ? 1 : 0);
    }

    const whereSql = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
    const limite = Number(por_pagina);
    const offset = (Number(pagina) - 1) * limite;

    const [[{ total }]] = await db.execute(
        `SELECT COUNT(*) AS total FROM usuario ${whereSql}`,
        params
    );

    const [usuarios] = await db.execute(
        `SELECT ${COLUMNAS} FROM usuario ${whereSql} ORDER BY id DESC LIMIT ${limite} OFFSET ${offset}`,
        params
    );

    return {
        usuarios: usuarios.map(formatearUsuario),
        total: Number(total),
        pagina: Number(pagina),
        por_pagina: limite,
    };
};

/**
 * Actualiza el rol de un usuario.
 */
const updateRol = async (id, rol) => {
    const [result] = await db.execute(
        `UPDATE usuario SET rol = ? WHERE id = ?`,
        [rol, id]
    );
    return result;
};

/**
 * Borrado lógico de un usuario (eliminado = 1).
 */
const marcarEliminado = async (id, conexion = db) => {
    const [result] = await conexion.execute(
        `UPDATE usuario SET eliminado = 1 WHERE id = ?`,
        [id]
    );
    return result;
};

/**
 * Pasa a estado 'retirado' los artículos en 'publicado' o 'en_revision' del usuario.
 */
const retirarArticulosActivosUsuario = async (idUsuario, conexion = db) => {
    const [result] = await conexion.execute(
        `UPDATE articulo
         SET estado = 'retirado'
         WHERE id_vendedor = ? AND estado IN ('publicado', 'en_revision')`,
        [idUsuario]
    );
    return result;
};

export default { selectById, selectByEmail, selectByNombreUsuario, insert, update, updateFoto, setBloqueado, listarAdmin, updateRol, marcarEliminado, retirarArticulosActivosUsuario };