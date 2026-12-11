import usuariosModel from '../models/usuarios.model.js';
import { desconectarUsuario } from '../socket/index.js';

const ROLES_VALIDOS = ['usuario', 'moderador', 'administrador'];

const normalizarUsuario = (u) => ({
    ...u,
    bloqueado: Boolean(u.bloqueado),
    eliminado: Boolean(u.eliminado),
});

function parsearBooleano(valor) {
    if (valor === undefined || valor === null || valor === '') {
        return { ok: true, valor: '' };
    }
    if (valor === 'true' || valor === '1' || valor === true) {
        return { ok: true, valor: true };
    }
    if (valor === 'false' || valor === '0' || valor === false) {
        return { ok: true, valor: false };
    }
    return { ok: false, valor: null };
}

export const getUsuarios = async (req, res, next) => {
    try {
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        const rol = typeof req.query.rol === 'string' ? req.query.rol.trim() : '';
        const pagina = req.query.pagina !== undefined ? Number(req.query.pagina) : 1;
        const por_pagina = req.query.por_pagina !== undefined ? Number(req.query.por_pagina) : 12;

        if (!Number.isInteger(pagina) || pagina < 1 || !Number.isInteger(por_pagina) || por_pagina < 1 || por_pagina > 48) {
            return res.status(400).json({ message: 'Parámetros de paginación no válidos' });
        }

        if (rol && !ROLES_VALIDOS.includes(rol)) {
            return res.status(400).json({ message: 'Rol no válido' });
        }

        const bloqueadoParsed = parsearBooleano(req.query.bloqueado);
        if (!bloqueadoParsed.ok) {
            return res.status(400).json({ message: 'Filtro bloqueado no válido' });
        }

        const eliminadoParsed = parsearBooleano(req.query.eliminado);
        if (!eliminadoParsed.ok) {
            return res.status(400).json({ message: 'Filtro eliminado no válido' });
        }

        const resultado = await usuariosModel.listarAdmin({
            q,
            rol,
            bloqueado: bloqueadoParsed.valor,
            eliminado: eliminadoParsed.valor,
            pagina,
            por_pagina,
        });

        return res.json({
            ...resultado,
            usuarios: resultado.usuarios.map(normalizarUsuario),
        });
    } catch (error) {
        next(error);
    }
};

export const patchRolUsuario = async (req, res, next) => {
    try {
        const idUsuario = Number(req.params.idUsuario);
        const { rol } = req.body;

        if (!Number.isInteger(idUsuario) || idUsuario < 1) {
            return res.status(400).json({ message: 'El id de usuario no es válido' });
        }

        if (!ROLES_VALIDOS.includes(rol)) {
            return res.status(400).json({ message: 'El rol indicado no es válido' });
        }

        if (idUsuario === Number(req.usuario.id)) {
            return res.status(409).json({ message: 'No puedes cambiar o quitar tu propio rol' });
        }

        const objetivo = await usuariosModel.selectById(idUsuario);
        if (!objetivo || objetivo.eliminado) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        await usuariosModel.updateRol(idUsuario, rol);
        const usuarioActualizado = await usuariosModel.selectById(idUsuario);

        return res.json({
            message: 'Rol actualizado',
            usuario: normalizarUsuario(usuarioActualizado),
        });
    } catch (error) {
        next(error);
    }
};

export const patchBloqueoUsuario = async (req, res, next) => {
    try {
        const idUsuario = Number(req.params.idUsuario);
        const { bloqueado } = req.body;

        if (!Number.isInteger(idUsuario) || idUsuario < 1) {
            return res.status(400).json({ message: 'El id de usuario no es válido' });
        }

        if (typeof bloqueado !== 'boolean') {
            return res.status(400).json({ message: 'El campo bloqueado debe ser booleano' });
        }

        if (idUsuario === Number(req.usuario.id)) {
            return res.status(409).json({ message: 'No puedes bloquearte a ti mismo' });
        }

        const objetivo = await usuariosModel.selectById(idUsuario);
        if (!objetivo || objetivo.eliminado) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        await usuariosModel.setBloqueado(idUsuario, bloqueado);

        if (bloqueado) {
            await usuariosModel.retirarArticulosActivosUsuario(idUsuario);
            desconectarUsuario(idUsuario);
        }

        const usuarioActualizado = await usuariosModel.selectById(idUsuario);

        return res.json({
            message: 'Estado de bloqueo actualizado',
            usuario: normalizarUsuario(usuarioActualizado),
        });
    } catch (error) {
        next(error);
    }
};

export const deleteUsuario = async (req, res, next) => {
    try {
        const idUsuario = Number(req.params.idUsuario);

        if (!Number.isInteger(idUsuario) || idUsuario < 1) {
            return res.status(400).json({ message: 'El id de usuario no es válido' });
        }

        if (idUsuario === Number(req.usuario.id)) {
            return res.status(409).json({ message: 'No puedes eliminarte a ti mismo' });
        }

        const objetivo = await usuariosModel.selectById(idUsuario);
        if (!objetivo || objetivo.eliminado) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        await usuariosModel.marcarEliminado(idUsuario);
        await usuariosModel.retirarArticulosActivosUsuario(idUsuario);
        desconectarUsuario(idUsuario);

        return res.json({ message: 'Usuario eliminado' });
    } catch (error) {
        next(error);
    }
};