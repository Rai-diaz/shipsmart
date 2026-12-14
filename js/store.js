/* SHIPSMART · store.js — estado de la aplicación y persistencia local
 * Persistencia: localStorage del navegador (si está disponible). Los datos
 * quedan en este navegador y dispositivo; no hay servidor ni cuentas reales.
 */
(function (root) {
  'use strict';
  const SS = root.SS, E = SS.engine;
  const KEY = 'shipsmart.v1';
  const St = SS.store = {};
  let persistOk = true;

  function load() { try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { persistOk = false; return null; } }
  St.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(St.state)); persistOk = true; } catch (e) { persistOk = false; }
  };
  St.persistent = () => persistOk;

  const clone = (o) => JSON.parse(JSON.stringify(o));

  function freshProfile(p) {
    return {
      id: p.id, type: p.type, name: p.name, label: p.label,
      origin: { country: 'ES', cp: p.originCp, city: p.originCity, address: '' },
      prefs: { preset: 'equilibrado', weights: clone(SS.PRESETS.equilibrado.w), pickup: 'any', delivery: 'any' },
      history: [], tariffs: p.type === 'empresa' ? clone(SS.DEMO_NEGOTIATED) : [],
      overrides: {}, disabledCarriers: [], customCarriers: [], customServices: [], lastInput: null
    };
  }

  St.ctx = function (profile, date) {
    const p = profile || St.profile();
    return { profile: { type: p.type }, tariffs: p.tariffs, overrides: p.overrides, disabledCarriers: p.disabledCarriers,
      customCarriers: p.customCarriers, customServices: p.customServices, date: date || new Date() };
  };

  St.compactAlt = (a) => ({
    id: a.id, carrier: a.carrier, carrierName: a.carrierObj.name, service: a.svc.name, serviceId: a.svc.id, pickup: a.pickup, delivery: a.delivery,
    price: a.price, total: a.total, publicTotal: a.publicTotal, days: a.days, onTime: a.onTime, relLevel: a.rel ? a.rel.level : null,
    score: a.score, source: a.priceSource.type, eco: a.eco ? a.eco.g : null
  });

  St.recordRun = function (profile, input, res, date) {
    const avail = res.available.slice().sort((a, b) => b.score - a.score);
    const prices = avail.map((a) => a.price);
    const rec = {
      id: 'h-' + (date || new Date()).getTime().toString(36) + Math.random().toString(36).slice(2, 6),
      date: (date || new Date()).toISOString(), profileType: profile.type, input: clone(input), zone: res.sh.zone,
      originLabel: input.origin.cp + ' ' + (input.origin.city || E.provinceOf(input.origin.cp).name),
      destLabel: input.dest.cp + ' ' + (input.dest.city || E.provinceOf(input.dest.cp).name),
      destProvince: E.provinceOf(input.dest.cp).name,
      count: avail.length, unavailable: res.unavailable.length,
      alts: avail.slice(0, 40).map(St.compactAlt),
      recommended: res.H.best ? St.compactAlt(res.H.best) : null,
      cheapest: res.H.cheapest ? St.compactAlt(res.H.cheapest) : null,
      avgPrice: prices.length ? E.r2(prices.reduce((a, b) => a + b, 0) / prices.length) : null,
      explanation: res.explanation ? res.explanation.text : '',
      selected: null
    };
    profile.history.unshift(rec);
    if (profile.history.length > 200) profile.history.length = 200;
    return rec;
  };

  function seedHistory(profile) {
    const list = SS.DEMO_HISTORY[profile.id] || [];
    const now = new Date();
    list.slice().reverse().forEach((h) => {
      const d = new Date(now.getTime() - h.daysAgo * 86400000);
      d.setHours(10 + (h.daysAgo % 7), 15, 0, 0);
      const input = {
        origin: clone(profile.origin), dest: { country: 'ES', cp: h.dest[0], city: h.dest[1], address: '' },
        kg: h.kg, L: h.dims[0], W: h.dims[1], H: h.dims[2], n: h.n || 1, value: h.value, goods: h.goods,
        fragile: !!h.fragile, extraIns: !!h.extraIns, notes: '', pickup: h.pickup, delivery: h.delivery,
        preset: h.preset, weights: clone(SS.PRESETS[h.preset].w)
      };
      const res = E.run(input, St.ctx(profile, d));
      const rec = St.recordRun(profile, input, res, d);
      rec.demo = true;
      if (res.H.best) rec.selected = rec.recommended.id;
    });
  }

  St.reset = function () {
    St.state = { version: 1, active: 'p-part', profiles: {} };
    SS.DEMO_PROFILES.forEach((p) => {
      const prof = freshProfile(p);
      seedHistory(prof);
      St.state.profiles[p.id] = prof;
    });
    St.save();
  };

  St.init = function () {
    const s = load();
    if (s && s.version === 1 && s.profiles && s.profiles['p-part'] && s.profiles['p-emp']) St.state = s;
    else St.reset();
  };
  St.profile = () => St.state.profiles[St.state.active];
  St.setActive = (id) => { St.state.active = id; St.save(); };

  /* ---------- Estadísticas ---------- */
  St.stats = function (profile) {
    const h = profile.history;
    const chosen = (r) => (r.selected && r.alts.find((a) => a.id === r.selected)) || r.recommended;
    const out = { count: h.length, spend: 0, savingNeg: 0, savingAvg: 0, byCarrier: {}, byZone: {}, byWeek: [], bestByZone: {} };
    h.forEach((r) => {
      const c = chosen(r);
      if (!c) return;
      out.spend += c.price;
      out.savingNeg += Math.max(0, (c.publicTotal || c.total) - c.total);
      if (r.avgPrice) out.savingAvg += Math.max(0, r.avgPrice - c.price);
      out.byCarrier[c.carrierName] = (out.byCarrier[c.carrierName] || 0) + 1;
      out.byZone[r.zone] = (out.byZone[r.zone] || 0) + 1;
      const bz = out.bestByZone[r.zone] = out.bestByZone[r.zone] || {};
      if (r.recommended) bz[r.recommended.carrierName] = (bz[r.recommended.carrierName] || 0) + 1;
    });
    // evolución semanal (últimas 6 semanas)
    const now = new Date();
    for (let w = 5; w >= 0; w--) {
      const end = new Date(now.getTime() - w * 7 * 86400000), start = new Date(end.getTime() - 7 * 86400000);
      const recs = h.filter((r) => { const d = new Date(r.date); return d > start && d <= end; });
      out.byWeek.push({ label: start.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }), spend: E.r2(recs.reduce((a, r) => a + ((chosen(r) || {}).price || 0), 0)), n: recs.length });
    }
    const top = Object.entries(out.byCarrier).sort((a, b) => b[1] - a[1])[0];
    out.topCarrier = top ? top[0] : null;
    out.spend = E.r2(out.spend); out.savingNeg = E.r2(out.savingNeg); out.savingAvg = E.r2(out.savingAvg);
    return out;
  };
})(window);
