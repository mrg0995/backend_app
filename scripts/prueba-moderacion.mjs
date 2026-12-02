/**
 * Prueba de las lecturas de moderación (modelo). Necesita el seed recién cargado.
 * Uso: node --env-file=.env scripts/prueba-moderacion.mjs
 */
import db from '../src/config/db.js';
import moderacionModel from '../src/models/moderacion.model.js';

const pendientes = await moderacionModel.selectByEstado('pendiente');
console.log(`Pendientes (esperados 4): ${pendientes.length}`);
for (const r of pendientes) {
    console.log(`  #${r.id} ${r.tipo} · denuncia ${r.denunciante.nombre_usuario} · afectado ${r.afectado.nombre_usuario} · otros pendientes ${r.otros_pendientes}`);
}

const resueltos = await moderacionModel.selectByEstado('resuelto');
console.log(`Resueltos (esperados 4): ${resueltos.length}`);
for (const r of resueltos) {
    console.log(`  #${r.id} ${r.tipo} · ${r.accion.accion} por ${r.accion.moderador.nombre_usuario} · afectado ${r.afectado.nombre_usuario}${r.afectado.bloqueado ? ' (bloqueado)' : ''}`);
}

console.log('\nReporte de conversación (el 4), completo:');
console.log(JSON.stringify(await moderacionModel.selectById(4), null, 2));
console.log('\nReporte que no existe (esperado null):', await moderacionModel.selectById(999));

const historial = await moderacionModel.selectHistorial();
console.log(`\nHistorial (esperadas 4 decisiones): ${historial.length}`);
console.log(JSON.stringify(historial[0], null, 2));

await db.end();