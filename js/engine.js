/* SHIPSMART · engine.js
 * Lógica de negocio pura (sin DOM): zonas, tarifas, fiabilidad, sostenibilidad,
 * modelo multicriterio y explicación. Testeable con Node (tests/engine.test.js).
 */
(function (root) {
  'use strict';
  const SS = root.SS;
  const E = SS.engine = {};

  const r2 = (x) => Math.round(x * 100) / 100;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  E.r2 = r2;

  /* ---------- Geografía ---------- */
  E.provinceOf = function (cp) {
    if (!/^\d{5}$/.test(String(cp || ''))) return null;
    const code = String(cp).slice(0, 2);
    const p = SS.PROVINCES[code];
    if (!p) return null;
    return { code, name: p[0], region: p[1], regionName: SS.REGIONS[p[1]] };
  };

  E.validatePostal = function (cp, country) {
    if ((country || 'ES') !== 'ES') return 'De momento solo está activo el mercado español.';
    if (!cp) return 'Introduce el código postal.';
    if (!/^\d{5}$/.test(cp)) return 'El código postal debe tener 5 dígitos.';
    if (!E.provinceOf(cp)) return 'Los dos primeros dígitos no corresponden a ninguna provincia (01–52).';
    return null;
  };

  const ISLAND = { BAL: 'baleares', CAN: 'canarias', CEU: 'ceutamelilla', MEL: 'ceutamelilla' };
  E.zoneFor = function (oCp, dCp) {
    const o = E.provinceOf(oCp), d = E.provinceOf(dCp);
    if (!o || !d) return null;
    if (o.region === 'CAN' || d.region === 'CAN') return o.code === d.code ? 'provincial' : 'canarias';
    if (ISLAND[o.region] === 'ceutamelilla' || ISLAND[d.region] === 'ceutamelilla') return o.code === d.code ? 'provincial' : 'ceutamelilla';
    if (o.region === 'BAL' || d.region === 'BAL') return o.code === d.code ? 'provincial' : 'baleares';
    if (o.code === d.code) return 'provincial';
    if (o.region === d.region) return 'regional';
    return 'peninsular';
  };

  /* ---------- Peso ---------- */
  E.volumetric = (L, W, H, divisor) => (L * W * H) / divisor;
  E.billable = function (realKg, volKg, rule, rounding) {
    const raw = rule === 'real' ? realKg : Math.max(realKg, volKg);
    const step = rounding || 0.5;
    return Math.max(step, Math.ceil(raw / step - 1e-9) * step);
  };
  E.bracketPrice = function (brackets, kg, extraKg) {
    const sorted = brackets.slice().sort((a, b) => a.upTo - b.upTo);
    for (const b of sorted) if (kg <= b.upTo + 1e-9) return { price: b.price, bracket: b, over: 0 };
    const last = sorted[sorted.length - 1];
    if (extraKg == null) return null;
    const over = Math.ceil(kg - last.upTo - 1e-9);
    return { price: last.price + over * extraKg, bracket: last, over };
  };

  /* ---------- Fechas ---------- */
  E.addBusinessDays = function (date, days, saturday) {
    const d = new Date(date.getTime());
    let left = days;
    while (left > 0) {
      d.setDate(d.getDate() + 1);
      const wd = d.getDay();
      if (wd === 0 || (wd === 6 && !saturday)) continue;
      left--;
    }
    return d;
  };

  /* ---------- Servicios disponibles en el contexto ---------- */
  E.carrierById = function (id, ctx) {
    return SS.CARRIERS.find((c) => c.id === id) || ((ctx && ctx.customCarriers) || []).find((c) => c.id === id) || null;
  };
  E.servicesFor = function (ctx) {
    const disabled = new Set((ctx && ctx.disabledCarriers) || []);
    const custom = ((ctx && ctx.customServices) || []).map((s) => SS.makeService(s));
    return SS.SERVICES.concat(custom)
      .filter((s) => !disabled.has(s.carrier))
      .map((s) => {
        const ov = (ctx && ctx.overrides && ctx.overrides[s.id]) || null;
        return ov ? Object.assign({}, s, ov) : s;
      });
  };

  /* ---------- Fiabilidad territorial ---------- */
  function rec(arr, level, label, extra) {
    return Object.assign({ onTime: arr[0], delay: arr[1], incidents: arr[2], failed: arr[3], quality: arr[4], n: arr[5], level, label, period: SS.DATA_PERIOD }, extra || {});
  }
  function confidence(level, n) {
    if (level === 'cp') return n >= 300 ? 'alta' : 'media';
    if (level === 'provincia') return n >= 300 ? 'alta' : n >= 150 ? 'media' : 'baja';
    if (level === 'region') return n >= 400 ? 'media' : 'baja';
    return 'baja';
  }
  E.reliabilityFor = function (carrier, destCp) {
    const prov = E.provinceOf(destCp);
    const tried = [];
    if (!prov) return null;
    const cp3 = destCp.slice(0, 3);
    let r = null;
    const a = SS.REL_CP3[cp3] && SS.REL_CP3[cp3][carrier];
    tried.push('código postal ' + cp3 + 'xx');
    if (a) r = rec(a, 'cp', 'Código postal ' + cp3 + 'xx');
    if (!r) {
      tried.push('provincia de ' + prov.name);
      const p = SS.REL_PROVINCE[prov.code] && SS.REL_PROVINCE[prov.code][carrier];
      if (p) r = rec(p, 'provincia', 'Provincia de ' + prov.name);
    }
    if (!r) {
      tried.push('región ' + prov.region);
      const base = SS.REL_NATIONAL[carrier];
      const deltas = SS.REL_REGION_DELTA[carrier];
      const idx = SS.REGION_ORDER.indexOf(prov.region);
      const dl = deltas ? deltas[idx] : null;
      if (base && dl != null) {
        r = rec([
          r2(clamp(base[0] + dl, 70, 99.5)), r2(Math.max(0.1, base[1] - dl * 0.05)), r2(Math.max(0.5, base[2] * (1 - dl * 0.04))),
          r2(Math.max(0.4, base[3] * (1 - dl * 0.04))), r2(clamp(base[4] + dl * 0.05, 1, 5)), Math.round(base[5] * 0.12)
        ], 'region', prov.regionName);
      }
    }
    if (!r) {
      tried.push('ámbito nacional');
      const base = SS.REL_NATIONAL[carrier];
      if (base) r = rec(base, 'nacional', 'Media nacional (estimación general)');
    }
    if (!r) return null;
    r.confidence = confidence(r.level, r.n);
    r.fallback = r.level !== 'cp';
    r.tried = tried;
    return r;
  };
  E.reliabilityIndex = function (rel, relAdj) {
    if (!rel) return null;
    const onTime = Math.min(99.5, rel.onTime + (relAdj || 0));
    return r2(clamp(0.6 * onTime + 0.25 * (100 - 4 * rel.incidents) + 0.15 * (100 - 5 * rel.failed), 0, 100));
  };

  /* ---------- Puntos de depósito simulados ---------- */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let s = seed || 1;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  const POINT_NAMES = { point: ['Comercio de barrio', 'Papelería', 'Estanco', 'Tienda de conveniencia', 'Ferretería'], locker: ['Locker estación', 'Locker supermercado', 'Locker gasolinera'], office: ['Oficina', 'Delegación', 'Agencia'] };
  const pointCache = {};
  E.pointsFor = function (cp, ctx) {
    const key = cp + '|' + ((ctx && ctx.disabledCarriers) || []).join(',') + '|' + (((ctx && ctx.customServices) || []).length);
    if (pointCache[key]) return pointCache[key];
    const out = [];
    const byCarrier = {};
    E.servicesFor(ctx).forEach((s) => {
      byCarrier[s.carrier] = byCarrier[s.carrier] || new Set();
      ['point', 'locker', 'office'].forEach((m) => { if (s.pickup[m] != null || s.delivery[m] != null) byCarrier[s.carrier].add(m); });
    });
    Object.keys(byCarrier).forEach((cid) => {
      byCarrier[cid].forEach((type) => {
        const rand = rng(hash(cp + cid + type));
        const count = 1 + Math.floor(rand() * 3);
        for (let i = 0; i < count; i++) {
          const names = POINT_NAMES[type];
          out.push({
            id: cid + '-' + type + '-' + i, carrier: cid, type,
            name: names[Math.floor(rand() * names.length)] + ' · demo ' + (i + 1),
            distKm: r2(0.2 + rand() * 3.8), bearing: Math.round(rand() * 359),
            hours: type === 'locker' ? '24 h (simulado)' : (rand() > 0.5 ? 'L–V 9:00–20:00 (simulado)' : 'L–S 9:30–14:00 / 17:00–20:30 (simulado)')
          });
        }
      });
    });
    out.sort((a, b) => a.distKm - b.distKm);
    pointCache[key] = out;
    return out;
  };
  E.nearestPoint = function (cp, carrier, type, ctx) {
    return E.pointsFor(cp, ctx).find((p) => p.carrier === carrier && p.type === type) || null;
  };

  /* ---------- Tarifas negociadas ---------- */
  E.negotiatedFor = function (svc, zone, ctx) {
    if (!ctx || !ctx.profile || ctx.profile.type !== 'empresa') return null;
    const today = (ctx.date || new Date()).toISOString().slice(0, 10);
    return (ctx.tariffs || []).find((t) => t.active && t.service === svc.id && t.zones.indexOf(zone) !== -1 &&
      (!t.validFrom || t.validFrom <= today) && (!t.validTo || t.validTo >= today)) || null;
  };
  E.tariffStatus = function (t, date) {
    const today = (date || new Date()).toISOString().slice(0, 10);
    if (!t.active) return 'inactiva';
    if (t.validFrom && t.validFrom > today) return 'futura';
    if (t.validTo && t.validTo < today) return 'caducada';
    return 'vigente';
  };

  /* ---------- Cotización de una combinación servicio + modalidades ---------- */
  function priceLines(S, sh, zone, billKg, pickup, delivery, nt) {
    const n = sh.n;
    const lines = [];
    const add = (key, label, amount, note) => { if (Math.abs(amount) > 0.0001) lines.push({ key, label, amount: r2(amount), note }); };
    let baseUnit, zoneUnit = 0, discount = 0, ntUsed = null, ntNote = null;
    if (nt && nt.kind === 'brackets') {
      const table = nt.brackets && nt.brackets[zone];
      const bp = table ? E.bracketPrice(table, billKg, null) : null;
      if (bp) { baseUnit = bp.price; ntUsed = nt; }
      else ntNote = 'La tarifa negociada no cubre ' + billKg + ' kg; se aplica la pública.';
    }
    if (baseUnit == null) {
      const bp = E.bracketPrice(S.brackets, billKg, S.extraKg);
      baseUnit = bp.price;
      zoneUnit = baseUnit * ((S.zoneFactor[zone] || 1) - 1);
      if (nt && nt.kind === 'discount') { ntUsed = nt; discount = -(baseUnit + zoneUnit) * n * nt.discountPct / 100; }
    }
    add('base', 'Precio base (' + n + ' × ' + billKg + ' kg facturables)', baseUnit * n);
    if (zoneUnit) add('zone', zoneUnit > 0 ? 'Recargo por zona (' + SS.ZONES[zone].label + ')' : 'Bonificación zona ' + SS.ZONES[zone].label.toLowerCase(), zoneUnit * n);
    if (discount) add('negotiated', 'Descuento negociado (' + ntUsed.discountPct + ' %)', discount);
    const fuelPct = ntUsed && ntUsed.fuelPct != null ? ntUsed.fuelPct : S.fuelPct;
    const transport = baseUnit * n + zoneUnit * n + discount;
    add('fuel', 'Recargo variable de combustible (' + fuelPct + ' %)', transport * fuelPct / 100);
    let pFee = S.pickup[pickup];
    if (ntUsed && ntUsed.pickupFee != null && pickup === 'home') pFee = ntUsed.pickupFee;
    add('pickup', SS.PICKUP_MODES[pickup].short, pFee);
    add('delivery', SS.DELIVERY_MODES[delivery].short, S.delivery[delivery]);
    return { lines, ntUsed, ntNote };
  }

  E.quote = function (S, sh, ctx, pickup, delivery) {
    const zone = sh.zone;
    const n = sh.n;
    const volKg = E.volumetric(sh.L, sh.W, sh.H, S.divisor);
    const billKg = E.billable(sh.kg, volKg, S.billing, S.rounding);
    const dims = [sh.L, sh.W, sh.H].sort((a, b) => b - a);
    const girth = dims[0] + 2 * (dims[1] + dims[2]);
    const fragile = sh.fragile || sh.goods === 'fragil';

    const nt = E.negotiatedFor(S, zone, ctx);
    const pub = priceLines(S, sh, zone, billKg, pickup, delivery, null);
    const main = nt ? priceLines(S, sh, zone, billKg, pickup, delivery, nt) : pub;

    const extras = [];
    if (dims[0] > S.oversizeSide) extras.push({ key: 'oversize', label: 'Suplemento por dimensiones (lado > ' + S.oversizeSide + ' cm)', amount: S.oversizeFee * n });
    if (billKg > S.heavyKg) extras.push({ key: 'heavy', label: 'Suplemento por peso (> ' + S.heavyKg + ' kg por bulto)', amount: S.heavyFee * n });
    if (fragile && S.fragileFee) extras.push({ key: 'fragile', label: 'Manipulación de mercancía frágil', amount: S.fragileFee });

    // Seguro
    const V = sh.value || 0;
    const ins = S.insurance;
    let coverage = Math.min(V, ins.included), insFee = 0, insNote = null;
    if (sh.extraIns && V > ins.included) {
      coverage = Math.min(V, ins.maxCover);
      insFee = Math.max(ins.minFee, (coverage - ins.included) * ins.ratePct / 100);
      if (V > ins.maxCover) insNote = 'Cobertura máxima del servicio: ' + ins.maxCover + ' €. Parte del valor queda sin asegurar.';
    }
    if (insFee) extras.push({ key: 'insurance', label: 'Seguro adicional (' + ins.ratePct + ' % sobre ' + r2(coverage - ins.included) + ' €)', amount: insFee });

    const sum = (ls) => r2(ls.reduce((a, l) => a + l.amount, 0));
    const lines = main.lines.concat(extras.map((x) => Object.assign({}, x, { amount: r2(x.amount) })));
    const total = Math.max(0.5, sum(lines));
    const publicTotal = Math.max(0.5, sum(pub.lines.concat(extras.map((x) => Object.assign({}, x, { amount: r2(x.amount) })))));
    const vatApplies = ['canarias', 'ceutamelilla'].indexOf(zone) === -1;
    const totalVat = vatApplies ? r2(total * 1.21) : total;
    const isBiz = ctx && ctx.profile && ctx.profile.type === 'empresa';

    // Tiempo
    const pointDelay = pickup !== 'home' ? (S.pointDelay || 0) : 0;
    const days = S.transit[zone] + pointDelay;
    const eta = E.addBusinessDays(ctx.date || new Date(), days, S.features.saturday);

    // Fiabilidad
    const rel = E.reliabilityFor(S.carrier, sh.dest.cp);
    const relIndex = E.reliabilityIndex(rel, S.relAdj);
    const onTime = rel ? r2(Math.min(99.5, rel.onTime + (S.relAdj || 0))) : null;

    // Comodidad
    const f = S.features;
    const featScore = (f.attempts >= 3 ? 35 : f.attempts === 2 ? 20 : 0) + (f.saturday ? 20 : 0) + (f.slot ? 25 : 0) + (f.notify ? 20 : 0);
    let near = null, distPenalty = 0;
    if (pickup !== 'home') {
      near = E.nearestPoint(sh.origin.cp, S.carrier, pickup, ctx);
      distPenalty = Math.min(15, (near ? near.distKm : 2.5) * 4);
    }
    const comfort = r2(clamp(SS.PICKUP_MODES[pickup].comfort * 0.4 + SS.DELIVERY_MODES[delivery].comfort * 0.35 + featScore * 0.25 - distPenalty, 0, 100));

    // Sostenibilidad (estimación ficticia)
    let eco = null;
    if (S.transport) {
      const mode = S.transport === 'air' ? (SS.ECO.airOnlyFor.indexOf(zone) !== -1 ? 'air' : 'road') : S.transport;
      const trunk = SS.ECO.factors[mode] * billKg * n * SS.ZONES[zone].km;
      const last = SS.DELIVERY_MODES[delivery].lastMileG * (S.ecoFleet ? 1 - SS.ECO.ecoFleetCut : 1);
      const first = SS.ECO.pickupG[pickup];
      eco = { g: Math.round(trunk + last + first), trunk: Math.round(trunk), last: Math.round(last), first, mode };
    }

    return {
      id: S.id + '|' + pickup + '|' + delivery, svc: S, carrier: S.carrier, pickup, delivery, zone,
      volKg: r2(volKg), billKg, total, totalVat, vatApplies, publicTotal, price: isBiz ? total : totalVat,
      saving: main.ntUsed ? r2(publicTotal - total) : 0,
      lines, priceSource: main.ntUsed ? { type: 'negotiated', name: main.ntUsed.name, id: main.ntUsed.id } : { type: 'public', name: 'Tarifa pública simulada' },
      ntNote: main.ntNote, days, pointDelay, eta, rel, onTime, relIndex,
      coverage: r2(coverage), insFee: r2(insFee), insNote, comfort, near, eco, girth,
      crit: {
        price: isBiz ? total : totalVat, time: days, reliability: relIndex,
        insurance: V > 0 ? r2(coverage / V) : null, comfort, eco: eco ? eco.g : null
      }
    };
  };

  /* ---------- Construcción de alternativas ---------- */
  E.prepareShipment = function (input) {
    const sh = Object.assign({}, input);
    sh.kg = +sh.kg; sh.L = +sh.L; sh.W = +sh.W; sh.H = +sh.H; sh.n = Math.max(1, Math.round(+sh.n || 1)); sh.value = +sh.value || 0;
    sh.zone = E.zoneFor(sh.origin.cp, sh.dest.cp);
    return sh;
  };

  E.validateShipment = function (sh) {
    const err = {};
    const o = E.validatePostal(sh.origin && sh.origin.cp, sh.origin && sh.origin.country); if (o) err.originCp = o;
    const d = E.validatePostal(sh.dest && sh.dest.cp, sh.dest && sh.dest.country); if (d) err.destCp = d;
    const num = (k, min, max, label) => {
      const v = +sh[k];
      if (sh[k] === '' || sh[k] == null || isNaN(v)) err[k] = 'Indica ' + label + '.';
      else if (v < min) err[k] = label.charAt(0).toUpperCase() + label.slice(1) + ' debe ser al menos ' + min + '.';
      else if (v > max) err[k] = 'El máximo admitido en la demo es ' + max + '.';
    };
    num('kg', 0.01, 70, 'el peso'); num('L', 1, 300, 'el largo'); num('W', 1, 300, 'el ancho'); num('H', 1, 300, 'el alto');
    num('n', 1, 20, 'el número de bultos'); num('value', 0, 20000, 'el valor declarado');
    if (!SS.GOODS.find((g) => g.id === sh.goods)) err.goods = 'Selecciona un tipo de mercancía permitido.';
    return err;
  };

  E.buildAlternatives = function (input, ctx) {
    const sh = E.prepareShipment(input);
    const available = [], unavailable = [];
    const fragile = sh.fragile || sh.goods === 'fragil';
    E.servicesFor(ctx).forEach((S) => {
      const carrier = E.carrierById(S.carrier, ctx);
      const reasons = [];
      if (S.transit[sh.zone] == null) reasons.push('Sin cobertura en la zona ' + SS.ZONES[sh.zone].label.toLowerCase());
      const dims = [sh.L, sh.W, sh.H].sort((a, b) => b - a);
      if (sh.kg > S.maxKg) reasons.push('Supera el peso máximo por bulto (' + S.maxKg + ' kg)');
      if (dims[0] > S.maxSide) reasons.push('Supera el lado máximo (' + S.maxSide + ' cm)');
      if (dims[0] + 2 * (dims[1] + dims[2]) > S.maxGirth) reasons.push('Supera largo + contorno máximo (' + S.maxGirth + ' cm)');
      if (fragile && !S.acceptsFragile) reasons.push('No admite mercancía frágil');
      const pks = sh.pickup === 'any' ? Object.keys(S.pickup) : (S.pickup[sh.pickup] != null ? [sh.pickup] : []);
      const dls = sh.delivery === 'any' ? Object.keys(S.delivery) : (S.delivery[sh.delivery] != null ? [sh.delivery] : []);
      if (!pks.length) reasons.push('No ofrece ' + SS.PICKUP_MODES[sh.pickup].label.toLowerCase() + ' (ofrece: ' + Object.keys(S.pickup).map((k) => SS.PICKUP_MODES[k].short.toLowerCase()).join(', ') + ')');
      if (!dls.length) reasons.push('No ofrece ' + SS.DELIVERY_MODES[sh.delivery].label.toLowerCase() + ' (ofrece: ' + Object.keys(S.delivery).map((k) => SS.DELIVERY_MODES[k].short.toLowerCase()).join(', ') + ')');
      if (reasons.length) { unavailable.push({ svc: S, carrier, reasons }); return; }
      pks.forEach((p) => dls.forEach((d) => {
        const q = E.quote(S, sh, ctx, p, d);
        q.carrierObj = carrier;
        available.push(q);
      }));
    });
    return { sh, available, unavailable };
  };

  /* ---------- Modelo multicriterio ---------- */
  function quantile(sorted, q) {
    const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }
  E.normalizeWeights = function (w, applicable) {
    const keys = SS.CRITERIA_KEYS.filter((k) => applicable[k]);
    let sum = keys.reduce((a, k) => a + Math.max(0, +w[k] || 0), 0);
    const out = {};
    SS.CRITERIA_KEYS.forEach((k) => { out[k] = 0; });
    if (!keys.length) return out;
    if (sum === 0) { keys.forEach((k) => { out[k] = 1 / keys.length; }); return out; }
    keys.forEach((k) => { out[k] = Math.max(0, +w[k] || 0) / sum; });
    return out;
  };
  E.criterionStats = function (alts, k) {
    const vals = alts.map((a) => a.crit[k]).filter((v) => v != null && isFinite(v));
    if (!vals.length) return null;
    const sorted = vals.slice().sort((a, b) => a - b);
    let lo = sorted[0], hi = sorted[sorted.length - 1], clipped = false;
    if (sorted.length >= 5) {
      const q1 = quantile(sorted, 0.25), q3 = quantile(sorted, 0.75), iqr = q3 - q1;
      const flo = q1 - 1.5 * iqr, fhi = q3 + 1.5 * iqr;
      const nlo = Math.max(lo, flo), nhi = Math.min(hi, fhi);
      if (nlo !== lo || nhi !== hi) clipped = true;
      lo = nlo; hi = nhi;
    }
    return { min: lo, max: hi, clipped, count: vals.length, missing: alts.length - vals.length };
  };
  E.normalizeValue = function (v, st, dir) {
    if (v == null || !isFinite(v) || !st) return null;
    if (st.max - st.min < 1e-9) return 1;
    const x = (clamp(v, st.min, st.max) - st.min) / (st.max - st.min);
    return dir > 0 ? x : 1 - x;
  };

  E.score = function (alts, weights, sh) {
    const applicable = {};
    const stats = {};
    SS.CRITERIA_KEYS.forEach((k) => {
      stats[k] = E.criterionStats(alts, k);
      applicable[k] = !!stats[k] && !(k === 'insurance' && !(sh.value > 0));
    });
    const w = E.normalizeWeights(weights, applicable);
    const eqW = E.normalizeWeights({ price: 1, time: 1, reliability: 1, insurance: 1, comfort: 1, eco: 1 }, applicable);
    alts.forEach((a) => {
      a.norm = {}; a.contrib = {}; a.missing = [];
      let s = 0, se = 0;
      SS.CRITERIA_KEYS.forEach((k) => {
        if (!applicable[k]) { a.norm[k] = null; a.contrib[k] = 0; return; }
        let nv = E.normalizeValue(a.crit[k], stats[k], SS.CRITERIA[k].dir);
        if (nv == null) { nv = 0.5; a.missing.push(k); }
        a.norm[k] = nv;
        a.contrib[k] = w[k] * nv * 100;
        s += w[k] * nv; se += eqW[k] * nv;
      });
      a.score = r2(s * 100);
      a.scoreEq = r2(se * 100);
    });
    return { weights: w, applicable, stats };
  };

  E.pickHighlights = function (alts) {
    if (!alts.length) return {};
    const best = (cmp) => alts.slice().sort(cmp)[0];
    return {
      best: best((a, b) => b.score - a.score || a.price - b.price),
      balanced: best((a, b) => b.scoreEq - a.scoreEq || a.price - b.price),
      cheapest: best((a, b) => a.price - b.price || b.score - a.score),
      fastest: best((a, b) => a.days - b.days || a.price - b.price),
      reliable: best((a, b) => (b.relIndex == null ? -1 : b.relIndex) - (a.relIndex == null ? -1 : a.relIndex) || a.price - b.price)
    };
  };

  /* ---------- Explicabilidad (generada a partir del cálculo) ---------- */
  const eur = (x) => x.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const num1 = (x) => x.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  E.num1 = num1;
  const pct = (x) => x.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %';
  E.fmtEur = eur; E.fmtPct = pct;

  function phrase(k, a, H) {
    switch (k) {
      case 'price': return a === H.cheapest ? 'el precio más bajo de la comparativa (' + eur(a.price) + ')' : 'un precio competitivo (' + eur(a.price) + ', ' + eur(a.price - H.cheapest.price) + ' más que la opción más barata)';
      case 'time': return a.days === H.fastest.days ? 'el plazo más corto disponible (' + a.days + (a.days === 1 ? ' día laborable' : ' días laborables') + ')' : 'un plazo estimado de ' + a.days + ' días laborables';
      case 'reliability': return 'una tasa estimada de entregas en plazo del ' + pct(a.onTime) + ' (' + lcFirst(a.rel.label) + ')';
      case 'insurance': return 'una cobertura de ' + eur(a.coverage) + ' sobre un valor declarado de ' + eur(a.coverage / (a.crit.insurance || 1));
      case 'comfort': return 'una modalidad cómoda (' + SS.PICKUP_MODES[a.pickup].short.toLowerCase() + ' y ' + SS.DELIVERY_MODES[a.delivery].short.toLowerCase() + ', ' + a.svc.features.attempts + ' intentos de entrega)';
      case 'eco': return 'una de las menores emisiones estimadas (' + (a.eco.g / 1000).toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' kg CO₂e, dato ficticio)';
    }
    return '';
  }
  function weakPhrase(k, a, H) {
    switch (k) {
      case 'price': return 'no es la alternativa más barata (' + eur(a.price - H.cheapest.price) + ' más que ' + H.cheapest.carrierObj.name + ')';
      case 'time': return 'no es la más rápida (' + a.days + ' días frente a ' + H.fastest.days + ')';
      case 'reliability': return 'su fiabilidad estimada en la zona es menor que la de otras opciones (' + pct(a.onTime) + ')';
      case 'insurance': return 'su cobertura es inferior a la de otras opciones';
      case 'comfort': return 'resulta menos cómoda que otras modalidades';
      case 'eco': return 'sus emisiones estimadas son más altas';
    }
    return '';
  }
  const lcFirst = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const joinEs = (arr) => arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' y ' + arr[arr.length - 1];

  E.explain = function (a, alts, model, H) {
    const w = model.weights;
    const strong = SS.CRITERIA_KEYS.filter((k) => model.applicable[k] && w[k] >= 0.1 && a.norm[k] != null && a.norm[k] >= 0.7 && a.missing.indexOf(k) === -1)
      .sort((x, y) => a.contrib[y] - a.contrib[x]).slice(0, 3);
    const weak = SS.CRITERIA_KEYS.filter((k) => model.applicable[k] && w[k] >= 0.1 && a.norm[k] != null && a.norm[k] <= 0.4 && a.missing.indexOf(k) === -1)
      .sort((x, y) => w[y] - w[x]).slice(0, 2);
    const sorted = alts.slice().sort((x, y) => y.score - x.score);
    const second = sorted.find((x) => x !== a && x.svc.id !== a.svc.id);
    const parts = [];
    parts.push('Esta alternativa obtiene ' + (a === sorted[0] ? 'la mayor puntuación' : 'una puntuación alta') + ' (' + num1(a.score) + '/100) con tus preferencias' +
      (strong.length ? ' porque combina ' + joinEs(strong.map((k) => phrase(k, a, H))) + '.' : '.'));
    if (weak.length) parts.push('Aunque ' + joinEs(weak.map((k) => weakPhrase(k, a, H))) + ', el conjunto de criterios ponderados le resulta más favorable.');
    if (second && a === sorted[0]) parts.push('Supera a ' + second.carrierObj.name + ' ' + second.svc.name + ' por ' + num1(a.score - second.score) + ' puntos.');
    if (a.priceSource.type === 'negotiated') parts.push('Se ha aplicado tu tarifa negociada «' + a.priceSource.name + '», con un ahorro de ' + eur(a.saving) + ' sobre la tarifa pública simulada.');
    const notes = [];
    if (a.rel && a.rel.fallback) notes.push('la fiabilidad procede de un nivel más general (' + lcFirst(a.rel.label) + ') porque no hay datos específicos del código postal');
    if (a.missing.length) notes.push('faltan datos de ' + a.missing.map((k) => SS.CRITERIA[k].label.toLowerCase()).join(', ') + ' y se ha usado un valor neutro');
    if (notes.length) parts.push('Nota: ' + joinEs(notes) + '.');
    return { text: parts.join(' '), strong, weak };
  };

  E.shortReason = function (a, model) {
    const top = SS.CRITERIA_KEYS.filter((k) => model.applicable[k] && a.norm[k] != null && a.norm[k] >= 0.75 && model.weights[k] > 0 && a.missing.indexOf(k) === -1)
      .sort((x, y) => a.contrib[y] - a.contrib[x]).slice(0, 2);
    if (!top.length) return 'Sin un punto fuerte destacado con estas preferencias';
    return 'Destaca en ' + joinEs(top.map((k) => SS.CRITERIA[k].label.toLowerCase()));
  };

  /* ---------- Ejecución completa ---------- */
  E.run = function (input, ctx) {
    const res = E.buildAlternatives(input, ctx);
    const model = E.score(res.available, input.weights || SS.PRESETS.equilibrado.w, res.sh);
    const H = E.pickHighlights(res.available);
    let explanation = null;
    if (H.best) explanation = E.explain(H.best, res.available, model, H);
    res.available.forEach((a) => { a.reason = E.shortReason(a, model); });
    return Object.assign(res, { model, H, explanation, ranAt: (ctx.date || new Date()).toISOString() });
  };

  /* ---------- CSV ---------- */
  E.CSV_HEADER = ['carrier_id', 'service_id', 'tariff_name', 'zone', 'weight_up_to', 'price', 'valid_from', 'valid_to'];
  E.parseCsv = function (text) {
    const rows = [];
    let cur = [], field = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
        else field += c;
      } else if (c === '"') q = true;
      else if (c === ',' || c === ';') { cur.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        cur.push(field); field = '';
        if (cur.some((x) => x.trim() !== '')) rows.push(cur);
        cur = [];
      } else field += c;
    }
    cur.push(field);
    if (cur.some((x) => x.trim() !== '')) rows.push(cur);
    return rows;
  };
  E.importTariffsCsv = function (text, existing, ctx) {
    const rows = E.parseCsv(text.trim());
    const errors = [], warnings = [];
    if (!rows.length) return { errors: ['El archivo está vacío.'], warnings, tariffs: [] };
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const missing = E.CSV_HEADER.filter((h) => head.indexOf(h) === -1);
    if (missing.length) return { errors: ['Faltan columnas obligatorias: ' + missing.join(', ') + '.'], warnings, tariffs: [] };
    const col = (r, h) => (r[head.indexOf(h)] || '').trim();
    const services = E.servicesFor(Object.assign({}, ctx, { disabledCarriers: [] }));
    const groups = {};
    const seen = new Set();
    rows.slice(1).forEach((r, i) => {
      const line = i + 2;
      const rowErr = [];
      const cid = col(r, 'carrier_id'), sid = col(r, 'service_id'), name = col(r, 'tariff_name'), zone = col(r, 'zone');
      const up = col(r, 'weight_up_to').replace(',', '.'), price = col(r, 'price').replace(',', '.');
      const vf = col(r, 'valid_from'), vt = col(r, 'valid_to');
      const S = services.find((s) => s.id === sid);
      if (!cid || !sid || !name || !zone || !up || !price) rowErr.push('campos obligatorios vacíos');
      if (sid && !S) rowErr.push('service_id desconocido «' + sid + '»');
      if (S && cid && S.carrier !== cid) rowErr.push('el servicio no pertenece a «' + cid + '»');
      if (zone && !SS.ZONES[zone]) rowErr.push('zona no válida «' + zone + '» (usa: ' + SS.ZONE_KEYS.join(', ') + ')');
      if (up && (isNaN(+up) || +up <= 0 || +up > 100)) rowErr.push('weight_up_to debe ser un número entre 0 y 100');
      if (price && (isNaN(+price) || +price <= 0 || +price > 1000)) rowErr.push('price debe ser un número positivo (máx. 1000)');
      const dre = /^\d{4}-\d{2}-\d{2}$/;
      if (vf && !dre.test(vf)) rowErr.push('valid_from debe tener formato AAAA-MM-DD');
      if (vt && !dre.test(vt)) rowErr.push('valid_to debe tener formato AAAA-MM-DD');
      if (vf && vt && dre.test(vf) && dre.test(vt) && vf > vt) rowErr.push('valid_from es posterior a valid_to');
      const key = [sid, name, zone, +up].join('|');
      if (!rowErr.length && seen.has(key)) rowErr.push('tramo duplicado (mismo servicio, tarifa, zona y peso)');
      if (rowErr.length) { errors.push('Línea ' + line + ': ' + rowErr.join('; ') + '.'); return; }
      seen.add(key);
      const gk = sid + '|' + name;
      const g = groups[gk] = groups[gk] || { carrier: cid, service: sid, name, validFrom: vf, validTo: vt, brackets: {} };
      if ((g.validFrom || '') !== vf || (g.validTo || '') !== vt) warnings.push('Línea ' + line + ': vigencia distinta dentro de la misma tarifa; se mantiene la primera.');
      (g.brackets[zone] = g.brackets[zone] || []).push({ upTo: +up, price: +price });
    });
    const tariffs = Object.keys(groups).map((gk, i) => {
      const g = groups[gk];
      Object.keys(g.brackets).forEach((z) => g.brackets[z].sort((a, b) => a.upTo - b.upTo));
      if ((existing || []).some((t) => t.service === g.service && t.name === g.name)) warnings.push('Ya existe una tarifa «' + g.name + '» para ' + g.service + '; se importará como copia.');
      return { id: 'csv-' + Date.now().toString(36) + '-' + i, name: g.name, carrier: g.carrier, service: g.service, kind: 'brackets',
        zones: Object.keys(g.brackets), brackets: g.brackets, validFrom: g.validFrom, validTo: g.validTo, pickupFee: null, fuelPct: null, active: true };
    });
    return { errors, warnings, tariffs };
  };
  E.csvEscape = (v) => { const s = String(v == null ? '' : v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  E.toCsv = (rows) => rows.map((r) => r.map(E.csvEscape).join(',')).join('\n');

  if (typeof module !== 'undefined' && module.exports) module.exports = SS;
})(typeof window !== 'undefined' ? window : globalThis);
