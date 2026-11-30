/**
 * Prueba de setBloqueado. Necesita el back arrancado y el seed cargado.
 * Uso: node --env-file=.env scripts/prueba-bloqueo.mjs
 */
import db from '../src/config/db.js';
import usuariosModel from '../src/models/usuarios.model.js';

const URL = 'http://localhost:3000';

const login = async (email) => {
    const respuesta = await fetch(`${URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: '12345678' })
    });
    return respuesta.status;
};

const usuario = await usuariosModel.selectByEmail('usuario@test.com');

await usuariosModel.setBloqueado(usuario.id, true);
console.log('Bloqueado, login (esperado 403):', await login('usuario@test.com'));

await usuariosModel.setBloqueado(usuario.id, false);
console.log('Desbloqueado, login (esperado 200):', await login('usuario@test.com'));

await db.end();