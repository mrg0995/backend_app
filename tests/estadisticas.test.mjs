import test from 'node:test';
import assert from 'node:assert/strict';
import { getEstadisticas } from '../src/models/estadisticas.model.js';
import { getEstadisticasAdmin } from '../src/controllers/estadisticas.controller.js';

function baseDePrueba(respuestas) {
    const consultas = [];
    return {
        consultas,
        async query(sql) {
            consultas.push(sql);
            return [respuestas[consultas.length - 1]];
        }
    };
}

const datos = [
    [{ total: '7', nuevos_30_dias: '3', bloqueados: '1' }],
    [{ estado: 'publicado', total: '10' }, { estado: 'vendido', total: '2' }],
    [{ mes: '2026-10', total: '1' }, { mes: '2026-11', total: '1' }],
    [{ estado: 'pendiente', total: '4' }],
    [{ accion: 'retirar', total: '2' }],
    [{ id: 1, nombre: 'Anillos', total: '8' }]
];

test('devuelve los seis grupos del contrato y completa los estados que faltan', async () => {
    const r = await getEstadisticas(baseDePrueba(datos));
    assert.deepEqual(r.usuarios, { total: 7, nuevos_30_dias: 3, bloqueados: 1 });
    assert.deepEqual(r.articulos_por_estado, {
        borrador: 0, publicado: 10, en_revision: 0, retirado: 0, vendido: 2
    });
    assert.deepEqual(r.vendidos_por_mes, [{ mes: '2026-10', total: 1 }, { mes: '2026-11', total: 1 }]);
    assert.deepEqual(r.reportes, { pendiente: 4, resuelto: 0 });
    assert.deepEqual(r.acciones_moderacion, { mantener: 0, retirar: 2, avisar_usuario: 0, bloquear_usuario: 0 });
    assert.deepEqual(r.categorias, [{ id: 1, nombre: 'Anillos', total: 8 }]);
});

test('base vacía: devuelve ceros y listas vacías', async () => {
    const db = baseDePrueba([[{ total: 0, nuevos_30_dias: 0, bloqueados: 0 }], [], [], [], [], []]);
    const r = await getEstadisticas(db);
    assert.deepEqual(Object.values(r.usuarios), [0, 0, 0]);
    assert.deepEqual(Object.values(r.articulos_por_estado), [0, 0, 0, 0, 0]);
    assert.deepEqual(Object.values(r.reportes), [0, 0]);
    assert.deepEqual(Object.values(r.acciones_moderacion), [0, 0, 0, 0]);
    assert.deepEqual(r.vendidos_por_mes, []);
    assert.deepEqual(r.categorias, []);
});

test('hace seis consultas agregadas y no incluye usuarios eliminados', async () => {
    const db = baseDePrueba(datos);
    await getEstadisticas(db);
    assert.equal(db.consultas.length, 6);
    assert.ok(db.consultas.every(sql => /COUNT\(/i.test(sql)));
    assert.match(db.consultas[0], /WHERE eliminado = FALSE/);
    assert.match(db.consultas[0], /INTERVAL 30 DAY/);
    assert.match(db.consultas[2], /WHERE estado = 'vendido'/);
    assert.match(db.consultas[2], /GROUP BY DATE_FORMAT/);
    assert.match(db.consultas[5], /ORDER BY total DESC, c.id ASC/);
    assert.match(db.consultas[5], /LIMIT 5/);
});

test('propaga errores de base de datos', async () => {
    await assert.rejects(getEstadisticas({ query: async () => { throw new Error('sin conexión'); } }), /sin conexión/);
});

test('el controlador exporta el handler que utiliza el router', () => {
    assert.equal(typeof getEstadisticasAdmin, 'function');
});
