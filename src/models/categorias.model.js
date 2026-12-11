import pool from '../config/db.js';

export const selectAll = async () => {
    const [rows] = await pool.query(
        'SELECT id, nombre FROM categoria ORDER BY id ASC'
    );
    return rows;
};

export const selectById = async (id) => {
    const [rows] = await pool.query(
        'SELECT id, nombre FROM categoria WHERE id = ?',
        [id]
    );
    return rows[0] || null;
};

export const insert = async (nombre) => {
    const [result] = await pool.query(
        'INSERT INTO categoria (nombre) VALUES (?)',
        [nombre]
    );
    return result.insertId;
};

export const update = async (id, nombre) => {
    const [result] = await pool.query(
        'UPDATE categoria SET nombre = ? WHERE id = ?',
        [nombre, id]
    );
    return result.affectedRows;
};

export const remove = async (id) => {
    const [result] = await pool.query(
        'DELETE FROM categoria WHERE id = ?',
        [id]
    );
    return result.affectedRows;
};