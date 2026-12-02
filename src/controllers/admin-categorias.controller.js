import * as CategoriasModel from '../models/categorias.model.js';

const limpiarNombre = (valor) => (typeof valor === 'string' ? valor.trim() : '');

export const crear = async (req, res, next) => {
    try {
        const nombre = limpiarNombre(req.body?.nombre);
        if (!nombre) {
            return res.status(400).json({ message: 'El nombre es obligatorio' });
        }
        if (nombre.length > 80) {
            return res.status(400).json({ message: 'El nombre no puede tener más de 80 caracteres' });
        }
        const id = await CategoriasModel.insert(nombre);
        const categoria = await CategoriasModel.selectById(id);
        res.status(201).json({ message: 'Categoría creada', categoria });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Ya existe una categoría con ese nombre' });
        }
        next(error);
    }
};

export const editar = async (req, res, next) => {
    try {
        const id = Number(req.params.idCategoria);
        if (!Number.isInteger(id)) {
            return res.status(400).json({ message: 'El id de la categoría no es un número' });
        }
        const nombre = limpiarNombre(req.body?.nombre);
        if (!nombre) {
            return res.status(400).json({ message: 'El nombre es obligatorio' });
        }
        if (nombre.length > 80) {
            return res.status(400).json({ message: 'El nombre no puede tener más de 80 caracteres' });
        }
        const existente = await CategoriasModel.selectById(id);
        if (!existente) {
            return res.status(404).json({ message: 'La categoría no existe' });
        }
        await CategoriasModel.update(id, nombre);
        const categoria = await CategoriasModel.selectById(id);
        res.json({ message: 'Categoría actualizada', categoria });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Ya existe otra categoría con ese nombre' });
        }
        next(error);
    }
};

export const borrar = async (req, res, next) => {
    try {
        const id = Number(req.params.idCategoria);
        if (!Number.isInteger(id)) {
            return res.status(400).json({ message: 'El id de la categoría no es un número' });
        }
        const existente = await CategoriasModel.selectById(id);
        if (!existente) {
            return res.status(404).json({ message: 'La categoría no existe' });
        }
        await CategoriasModel.remove(id);
        res.json({ message: 'Categoría borrada' });
    } catch (error) {
        if (error.errno === 1451 || error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                message: 'No se puede borrar: la categoría tiene artículos'
            });
        }
        next(error);
    }
};