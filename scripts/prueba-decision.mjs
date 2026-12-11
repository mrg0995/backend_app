/**
 * Prueba de la decisión de moderación (POST /api/moderacion/reportes/:idReporte/accion).
 * Necesita el back arrancado y el seed RECIÉN cargado: cambia datos, así que antes de repetirla
 * hay que volver a cargar schema.sql y seed.sql.
 * Uso: node --env-file=.env scripts/prueba-decision.mjs
 */
import { io } from 'socket.io-client';
import db from '../src/config/db.js';

const URL = 'http://localhost:3000';
let fallos = 0;

const login = async (email) => {
    const respuesta = await fetch(`${URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: '12345678' })
    });
    return { status: respuesta.status, token: (await respuesta.json()).token };
};

const decidir = async (token, idReporte, accion, comentario) => {
    const respuesta = await fetch(`${URL}/api/moderacion/reportes/${idReporte}/accion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ accion, comentario })
    });
    return { status: respuesta.status, body: await respuesta.json() };
};

/** Escribe ✓ o ✗ según si se cumple lo esperado */
const comprobar = (texto, ok, detalle = '') => {
    if (!ok) fallos++;
    console.log(`${ok ? '✓' : '✗'} ${texto}${detalle ? ` (${detalle})` : ''}`);
};

const estadoArticulo = async (titulo) =>
    (await db.execute('SELECT estado FROM articulo WHERE titulo = ?', [titulo]))[0][0].estado;
const ultimoAviso = async (email) =>
    (await db.execute(
        `SELECT n.texto FROM notificacion n JOIN usuario u ON u.id = n.id_usuario
            WHERE u.email = ? ORDER BY n.id DESC LIMIT 1`, [email]))[0][0]?.texto;

const { token: mod } = await login('moderador@test.com');

console.log('--- Errores de validación');
let r = await decidir(mod, 1, 'borrar', 'x');
comprobar('Acción que no existe → 400', r.status === 400, r.body.message);
r = await decidir(mod, 3, 'retirar', 'x');
comprobar('Retirar un reporte de usuario → 400', r.status === 400, r.body.message);
r = await decidir(mod, 1, 'retirar', '   ');
comprobar('Comentario vacío → 400', r.status === 400, r.body.message);
r = await decidir(mod, 999, 'mantener', 'x');
comprobar('Reporte que no existe → 404', r.status === 404, r.body.message);

console.log('--- Retirar un artículo (reporte 1, «Pendientes largos de cristal» de luis)');
r = await decidir(mod, 1, 'retirar', 'Las fotos no son del artículo.');
comprobar('Decisión guardada → 201', r.status === 201, `resueltos ${r.body.resueltos}`);
comprobar('El reporte vuelve resuelto y con su acción', r.body.reporte?.estado === 'resuelto' && r.body.reporte?.accion?.accion === 'retirar');
comprobar('El artículo pasa a retirado', (await estadoArticulo('Pendientes largos de cristal')) === 'retirado');
comprobar('A luis le llega el aviso', (await ultimoAviso('luis.joyas@test.com'))?.startsWith('Se ha retirado'), await ultimoAviso('luis.joyas@test.com'));
r = await decidir(mod, 1, 'mantener', 'Otra vez');
comprobar('Decidir otra vez el mismo reporte → 409', r.status === 409, r.body.message);

console.log('--- Mantener con dos reportes sobre el mismo artículo (reporte 2, «Broche vintage de flor» de sara)');
const [nuevo] = await db.execute(
    `INSERT INTO reporte (id_denunciante, tipo, id_articulo, motivo)
        SELECT u.id, 'articulo', a.id, 'Segundo reporte del broche' FROM usuario u, articulo a
        WHERE u.email = 'usuario@test.com' AND a.titulo = 'Broche vintage de flor'`);
r = await decidir(mod, 2, 'mantener', 'Es bisutería y así lo pone la descripción.');
comprobar('Se resuelven los dos reportes', r.status === 201 && r.body.resueltos === 2, `resueltos ${r.body.resueltos}`);
const [[segundo]] = await db.execute('SELECT estado FROM reporte WHERE id = ?', [nuevo.insertId]);
comprobar('El segundo reporte también queda resuelto', segundo.estado === 'resuelto');
comprobar('El broche vuelve a publicado', (await estadoArticulo('Broche vintage de flor')) === 'publicado');
comprobar('A sara le llega el aviso', (await ultimoAviso('sara.joyas@test.com'))?.includes('vuelve a estar publicado'), await ultimoAviso('sara.joyas@test.com'));

console.log('--- Avisar en una conversación (reporte 4: luis reporta, el afectado es ana)');
r = await decidir(mod, 4, 'avisar_usuario', 'No insistas si te dicen que no.');
comprobar('Decisión guardada → 201', r.status === 201);
comprobar('A ana le llega el aviso', (await ultimoAviso('ana.joyas@test.com'))?.startsWith('Aviso de moderación'), await ultimoAviso('ana.joyas@test.com'));

console.log('--- Bloquear a un usuario (reporte 3: sara), con sara conectada por socket');
const { token: tokenSara } = await login('sara.joyas@test.com');
const socketSara = io(URL, { auth: { token: tokenSara }, reconnection: false });
await new Promise((resolve) => socketSara.on('connect', resolve));
const desconectada = new Promise((resolve) => socketSara.on('disconnect', (motivo) => resolve(motivo)));
r = await decidir(mod, 3, 'bloquear_usuario', 'Pide pagos fuera de la plataforma.');
comprobar('Decisión guardada → 201', r.status === 201);
comprobar('Se le cierra el socket a sara', await Promise.race([desconectada, new Promise((res) => setTimeout(() => res(false), 2000))]) !== false);
comprobar('Sara ya no puede entrar → 403', (await login('sara.joyas@test.com')).status === 403);
const [[{ publicados }]] = await db.execute(
    `SELECT COUNT(*) AS publicados FROM articulo a JOIN usuario u ON u.id = a.id_usuario
        WHERE u.email = 'sara.joyas@test.com' AND a.estado IN ('publicado', 'en_revision')`);
comprobar('Sus artículos publicados pasan a retirado', publicados === 0, `le quedan ${publicados}`);

console.log('--- Reglas sobre quién decide');
const [propio] = await db.execute(
    `INSERT INTO reporte (id_denunciante, tipo, id_articulo, motivo)
        SELECT u.id, 'articulo', a.id, 'Reporte del propio moderador' FROM usuario u, articulo a
        WHERE u.email = 'moderador@test.com' AND a.titulo = 'Collar de perlas cultivadas'`);
r = await decidir(mod, propio.insertId, 'mantener', 'x');
comprobar('Decidir sobre un reporte tuyo → 403', r.status === 403, r.body.message);
const [aAdmin] = await db.execute(
    `INSERT INTO reporte (id_denunciante, tipo, id_usuario_reportado, motivo)
        SELECT u.id, 'usuario', a.id, 'Reporte al admin' FROM usuario u, usuario a
        WHERE u.email = 'usuario@test.com' AND a.email = 'admin@test.com'`);
r = await decidir(mod, aAdmin.insertId, 'bloquear_usuario', 'x');
comprobar('Bloquear a un administrador → 409', r.status === 409, r.body.message);

console.log(fallos === 0 ? '\nTodo correcto.' : `\n${fallos} comprobaciones han fallado.`);
await db.end();