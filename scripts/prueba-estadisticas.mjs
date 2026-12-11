// Ejecutar con la API local y MySQL de desarrollo en marcha y el seed cargado.
import assert from 'node:assert/strict';

const base = 'http://localhost:3000/api';

async function login(email) {
    const r = await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: '12345678' })
    });
    assert.equal(r.status, 200, `Login de ${email}`);
    const datos = await r.json();
    assert.ok(datos.token);
    return datos.token;
}

async function consultar(token) {
    return fetch(`${base}/admin/estadisticas`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
}

const admin = await login('admin@test.com');
const usuario = await login('usuario@test.com');
const moderador = await login('moderador@test.com');

assert.equal((await consultar()).status, 401);
assert.equal((await consultar(usuario)).status, 403);
assert.equal((await consultar(moderador)).status, 403);
console.log('OK: sin sesión (401), usuario normal y moderador (403)');

const r = await consultar(admin);
assert.equal(r.status, 200);
const d = await r.json();
const esTotal = n => Number.isInteger(n) && n >= 0;
for (const [grupo, campos] of Object.entries({
    usuarios: ['total', 'nuevos_30_dias', 'bloqueados'],
    articulos_por_estado: ['borrador', 'publicado', 'en_revision', 'retirado', 'vendido'],
    reportes: ['pendiente', 'resuelto'],
    acciones_moderacion: ['mantener', 'retirar', 'avisar_usuario', 'bloquear_usuario']
})) {
    for (const campo of campos) assert.ok(esTotal(d[grupo]?.[campo]), `${grupo}.${campo}`);
}
assert.ok(d.usuarios.total >= d.usuarios.bloqueados);
assert.ok(d.usuarios.total >= d.usuarios.nuevos_30_dias);
assert.ok(Array.isArray(d.vendidos_por_mes));
assert.ok(d.vendidos_por_mes.every(v => /^\d{4}-\d{2}$/.test(v.mes) && esTotal(v.total)));
assert.equal(d.vendidos_por_mes.reduce((suma, v) => suma + v.total, 0), d.articulos_por_estado.vendido);
assert.ok(Array.isArray(d.categorias) && d.categorias.length <= 5);
assert.ok(d.categorias.every(c => Number.isInteger(c.id) && typeof c.nombre === 'string' && esTotal(c.total)));
assert.ok(d.categorias.every((c, i) => i === 0 || d.categorias[i - 1].total >= c.total));
console.log('OK: administrador (200), formato y coherencia de los totales');
console.log(JSON.stringify(d, null, 2));
