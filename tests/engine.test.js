// Ejecutar con: node tests/engine.test.js
require('../js/data.js');
const SS = require('../js/engine.js');
const E = SS.engine;
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('FALLO:', msg); } }
const near = (a, b, eps = 0.011) => Math.abs(a - b) < eps;

// Geografía y zonas
ok(E.provinceOf('46470').name === 'Valencia', 'provincia Valencia');
ok(E.provinceOf('53000') === null, 'provincia inexistente');
ok(E.validatePostal('4647') !== null, 'CP corto inválido');
ok(E.zoneFor('46470', '46001') === 'provincial', 'zona provincial');
ok(E.zoneFor('46470', '03001') === 'regional', 'zona regional');
ok(E.zoneFor('46470', '28013') === 'peninsular', 'zona peninsular');
ok(E.zoneFor('46470', '07001') === 'baleares', 'zona baleares');
ok(E.zoneFor('07001', '07800') === 'provincial', 'intra-baleares provincial');
ok(E.zoneFor('35001', '38001') === 'canarias', 'interislas canarias');
ok(E.zoneFor('46470', '51001') === 'ceutamelilla', 'ceuta');

// Peso volumétrico y facturable
ok(near(E.volumetric(40, 30, 20, 5000), 4.8), 'volumétrico 40x30x20/5000 = 4.8');
ok(near(E.volumetric(40, 30, 20, 4000), 6), 'volumétrico divisor 4000 = 6');
ok(E.billable(2, 4.8, 'max', 0.5) === 5, 'facturable max redondeo 0.5 → 5');
ok(E.billable(2, 4.8, 'real', 0.5) === 2, 'facturable regla real');
ok(E.billable(0.1, 0.05, 'max', 0.5) === 0.5, 'facturable mínimo');
ok(E.billable(3, 1, 'max', 0.5) === 3, 'facturable exacto sin redondear de más');

// Tramos
const b = SS.SERVICES.find((s) => s.id === 'cor-std').brackets;
ok(E.bracketPrice(b, 1, 0.48).price === 4.2, 'tramo 0-1');
ok(E.bracketPrice(b, 1.5, 0.48).price === 5.1, 'tramo 1-3');
ok(E.bracketPrice(b, 30, 0.48).price === 15.4, 'tramo 20-30 límite');
ok(near(E.bracketPrice(b, 32.5, 0.48).price, 15.4 + 3 * 0.48), 'exceso por kg fuera de tramos');

// Fiabilidad con fallback
const r1 = E.reliabilityFor('correos', '46001');
ok(r1.level === 'cp', 'fiabilidad nivel CP');
const r2 = E.reliabilityFor('correos', '46470');
ok(r2.level === 'provincia', 'fiabilidad nivel provincia');
const r3 = E.reliabilityFor('correos', '45001');
ok(r3.level === 'region', 'fiabilidad nivel región');
const r4 = E.reliabilityFor('cex', '51001');
ok(r4.level === 'nacional' && r4.confidence === 'baja', 'fallback nacional');

// Cotización y tarifas negociadas
const ctxP = { profile: { type: 'particular' }, tariffs: SS.DEMO_NEGOTIATED, date: new Date('2026-12-01T10:00:00') };
const ctxE = { profile: { type: 'empresa' }, tariffs: SS.DEMO_NEGOTIATED, date: new Date('2026-12-01T10:00:00') };
const input = { origin: { country: 'ES', cp: '46470' }, dest: { country: 'ES', cp: '28013' }, kg: 2, L: 40, W: 30, H: 20, n: 1, value: 100, goods: 'ropa', fragile: false, extraIns: false, pickup: 'home', delivery: 'home', weights: SS.PRESETS.equilibrado.w };
const resP = E.run(input, ctxP);
const resE = E.run(input, ctxE);
const glsP = resP.available.find((a) => a.svc.id === 'gls-bus');
const glsE = resE.available.find((a) => a.svc.id === 'gls-bus');
ok(glsP.priceSource.type === 'public', 'particular usa pública');
ok(glsE.priceSource.type === 'negotiated', 'empresa usa negociada aplicable');
ok(glsE.total < glsP.total, 'negociada más barata');
ok(near(glsE.saving, glsE.publicTotal - glsE.total), 'ahorro coherente');
// gls divisor 4000 → 6 kg vol → facturable 6 → tramo 5-10 (9.7)
ok(glsP.billKg === 6, 'gls facturable 6 kg');
ok(glsP.lines.find((l) => l.key === 'base').amount === 9.7, 'gls base tramo 5-10');
const sumLines = glsP.lines.reduce((a, l) => a + l.amount, 0);
ok(near(sumLines, glsP.total), 'desglose suma total');
ok(near(glsP.totalVat, Math.round(glsP.total * 121) / 100), 'IVA 21 %');
// Caducada no aplica
const mrwE = resE.available.find((a) => a.svc.id === 'mrw-24');
ok(mrwE.priceSource.type === 'public', 'tarifa caducada no se aplica');
// brackets negociada SEUR
const seurE = resE.available.find((a) => a.svc.id === 'seur-24');
ok(seurE.priceSource.type === 'negotiated' && seurE.lines.find((l) => l.key === 'base').amount === 9.8, 'tarifa por tramos negociada');
// Exceso de tramos en tarifa negociada → pública
const resHeavy = E.run(Object.assign({}, input, { kg: 29, L: 30, W: 30, H: 30 }), ctxE);
const seurHeavy = resHeavy.available.find((a) => a.svc.id === 'seur-24');
ok(seurHeavy && seurHeavy.priceSource.type === 'negotiated', 'negociada cubre 29 kg');
const resOver = E.run(Object.assign({}, input, { kg: 35, L: 30, W: 30, H: 30 }), ctxE);
ok(!resOver.available.find((a) => a.svc.id === 'seur-24'), 'seur-24 excluido por >30 kg');
ok(resOver.unavailable.some((u) => u.svc.id === 'seur-24' && /peso máximo/.test(u.reasons[0])), 'motivo peso máximo');

// Modalidades no disponibles
const resLocker = E.run(Object.assign({}, input, { pickup: 'locker' }), ctxP);
ok(resLocker.unavailable.some((u) => u.svc.id === 'mrw-24'), 'mrw sin locker excluido');
ok(resLocker.available.every((a) => a.pickup === 'locker'), 'solo locker');
// Indiferente enumera combinaciones
const resAny = E.run(Object.assign({}, input, { pickup: 'any', delivery: 'any' }), ctxP);
ok(resAny.available.length > resP.available.length, 'indiferente enumera más combinaciones');
// Cobertura de zona
const resCan = E.run(Object.assign({}, input, { dest: { country: 'ES', cp: '35001' } }), ctxP);
ok(resCan.unavailable.some((u) => u.svc.id === 'dhl-par'), 'dhl-par sin Canarias');
ok(resCan.available.every((a) => !a.vatApplies), 'sin IVA calculado en Canarias');
// Frágil
const resFr = E.run(Object.assign({}, input, { goods: 'fragil' }), ctxP);
ok(resFr.unavailable.some((u) => u.svc.id === 'mrw-eco'), 'mrw-eco no admite frágil');
ok(resFr.available[0].lines.some((l) => l.key === 'fragile'), 'suplemento frágil');
// Seguro adicional
const resIns = E.run(Object.assign({}, input, { value: 800, extraIns: true }), ctxP);
const corIns = resIns.available.find((a) => a.svc.id === 'cor-std');
ok(corIns.coverage === 800 && near(corIns.insFee, Math.max(1.2, 750 * 0.01)), 'seguro adicional');
const resInsNo = E.run(Object.assign({}, input, { value: 800, extraIns: false }), ctxP);
ok(resInsNo.available.find((a) => a.svc.id === 'cor-std').coverage === 50, 'sin seguro adicional: cobertura incluida');
// Suplementos sin duplicar
const resBig = E.run(Object.assign({}, input, { kg: 22, L: 110, W: 40, H: 30 }), ctxP);
const ups = resBig.available.find((a) => a.svc.id === 'ups-std');
ok(ups.lines.filter((l) => l.key === 'oversize').length === 1 && ups.lines.filter((l) => l.key === 'heavy').length === 1, 'suplementos únicos');

// Normalización
const st = E.criterionStats([{ crit: { price: 5 } }, { crit: { price: 5 } }], 'price');
ok(E.normalizeValue(5, st, -1) === 1, 'todos iguales → 1');
const w0 = E.normalizeWeights({ price: 0, time: 0, reliability: 0, insurance: 0, comfort: 0, eco: 0 }, { price: true, time: true, reliability: true, insurance: false, comfort: true, eco: true });
ok(near(w0.price, 0.2) && w0.insurance === 0, 'pesos cero → iguales entre aplicables');
const wsum = Object.values(resP.model.weights).reduce((a, b) => a + b, 0);
ok(near(wsum, 1, 1e-9), 'pesos normalizados suman 1');
ok(resP.model.applicable.insurance === true, 'seguro aplicable con valor');
const res0 = E.run(Object.assign({}, input, { value: 0 }), ctxP);
ok(res0.model.applicable.insurance === false && res0.model.weights.insurance === 0, 'seguro no aplicable sin valor');
const ext = E.criterionStats([1, 2, 3, 4, 100].map((p) => ({ crit: { price: p } })), 'price');
ok(ext.clipped && ext.max < 100, 'recorte de extremos');
ok(resP.available.every((a) => a.score >= 0 && a.score <= 100), 'puntuaciones en rango');
const fdx = resP.available.find((a) => a.svc.id === 'fdx-eco');
ok(fdx.missing.indexOf('eco') !== -1 && fdx.norm.eco === 0.5, 'dato faltante → neutro');

// La recomendación cambia con las preferencias
const prefs = Object.keys(SS.PRESETS).map((p) => E.run(Object.assign({}, input, { pickup: 'any', delivery: 'any', weights: SS.PRESETS[p].w }), ctxP).H.best);
const distinct = new Set(prefs.map((a) => a.id));
ok(distinct.size >= 3, 'recomendación varía con preferencias (' + [...distinct].join(', ') + ')');
const cheap = E.run(Object.assign({}, input, { weights: SS.PRESETS.barato.w }), ctxP);
ok(cheap.H.best.price <= cheap.H.cheapest.price * 1.15, 'preset barato elige opción barata');
ok(/porque combina/.test(resP.explanation.text), 'explicación generada');
console.log('Explicación ejemplo:\n' + resP.explanation.text);
console.log('Mejores por preset:', Object.keys(SS.PRESETS).map((p, i) => p + '→' + prefs[i].svc.id + ' ' + prefs[i].pickup + '/' + prefs[i].delivery).join(' | '));

// Estabilidad: misma entrada → mismo resultado
const again = E.run(input, ctxP);
ok(again.available.map((a) => a.score).join() === resP.available.map((a) => a.score).join(), 'resultados deterministas');

// CSV
const csv = 'carrier_id,service_id,tariff_name,zone,weight_up_to,price,valid_from,valid_to\n' +
  'gls,gls-exp,Prueba,peninsular,1,5.1,2026-01-01,2026-12-31\n' +
  'gls,gls-exp,Prueba,peninsular,5,6.4,2026-01-01,2026-12-31\n' +
  'gls,gls-exp,Prueba,peninsular,5,6.9,2026-01-01,2026-12-31\n' +
  'gls,gls-xx,Prueba,peninsular,10,8,2026-01-01,2026-12-31\n' +
  'gls,gls-exp,Prueba,luna,10,8,2026-01-01,2026-12-31\n' +
  'gls,gls-exp,Prueba,peninsular,abc,8,2026-01-01,2026-12-31\n';
const imp = E.importTariffsCsv(csv, [], ctxE);
ok(imp.tariffs.length === 1 && imp.tariffs[0].brackets.peninsular.length === 2, 'CSV importa válidos');
ok(imp.errors.length === 4, 'CSV detecta 4 errores (' + imp.errors.length + ')');
const badHead = E.importTariffsCsv('a,b\n1,2', [], ctxE);
ok(badHead.errors.length === 1, 'CSV cabecera inválida');

console.log(`\n${pass} pruebas correctas, ${fail} fallidas`);
process.exit(fail ? 1 : 0);
