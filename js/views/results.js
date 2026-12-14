/* Vista: Resultados de la comparación */
(function () {
  'use strict';
  const SS = window.SS, U = SS.ui, St = SS.store, E = SS.engine, A = SS.app;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const RV = A.rv = { sort: 'score', view: 'cards', collapse: true, open: {}, f: { maxPrice: '', maxDays: '', carriers: [], minOnTime: '', pickup: 'all', delivery: 'all', fullIns: false, negOnly: false } };
  const CRIT_COLORS = { price: '#0a5cff', time: '#e6261f', reliability: '#00a05a', insurance: '#7a3cf0', comfort: '#ffb400', eco: '#00a3b4' };
  A.CRIT_COLORS = CRIT_COLORS;

  const modeTxt = (a) => SS.PICKUP_MODES[a.pickup].short + ' → ' + SS.DELIVERY_MODES[a.delivery].short.replace('Entrega ', '').replace(/^en /, '');
  const relCls = (v) => v == null ? '' : v >= 93 ? 'green' : v >= 89 ? 'amber' : 'red';
  const relLevel = { cp: 'Código postal', provincia: 'Provincia', region: 'Región', nacional: 'Nacional' };

  function filtered(res) {
    const f = RV.f;
    let list = res.available.filter((a) =>
      (f.maxPrice === '' || a.price <= +f.maxPrice) && (f.maxDays === '' || a.days <= +f.maxDays) &&
      (!f.carriers.length || f.carriers.indexOf(a.carrier) !== -1) && (f.minOnTime === '' || (a.onTime != null && a.onTime >= +f.minOnTime)) &&
      (f.pickup === 'all' || a.pickup === f.pickup) && (f.delivery === 'all' || a.delivery === f.delivery) &&
      (!f.fullIns || a.crit.insurance == null || a.crit.insurance >= 0.999) && (!f.negOnly || a.priceSource.type === 'negotiated'));
    if (RV.collapse) {
      const best = {};
      list.forEach((a) => { if (!best[a.svc.id] || a.score > best[a.svc.id].score) best[a.svc.id] = a; });
      list = Object.values(best);
    }
    const s = {
      score: (a, b) => b.score - a.score, priceAsc: (a, b) => a.price - b.price, priceDesc: (a, b) => b.price - a.price,
      time: (a, b) => a.days - b.days || a.price - b.price, reliability: (a, b) => (b.relIndex || 0) - (a.relIndex || 0),
      comfort: (a, b) => b.comfort - a.comfort, eco: (a, b) => (a.eco ? a.eco.g : 1e9) - (b.eco ? b.eco.g : 1e9)
    }[RV.sort];
    return list.sort(s);
  }

  function breakdown(a) {
    return '<table class="bd"><tbody>' + a.lines.map((l) => '<tr class="' + (l.amount < 0 ? 'neg' : '') + '"><td>' + U.esc(l.label) + '</td><td>' + U.eur(l.amount) + '</td></tr>').join('') +
      '<tr class="tot"><td>Total sin IVA</td><td>' + U.eur(a.total) + '</td></tr>' +
      (a.vatApplies ? '<tr><td class="muted">Total con IVA (21 %, orientativo)</td><td>' + U.eur(a.totalVat) + '</td></tr>' : '<tr><td class="muted" colspan="2">Envío con Canarias, Ceuta o Melilla: impuestos indirectos no calculados en la demo.</td></tr>') +
      '</tbody></table><p class="tiny muted" style="margin-top:8px">' + U.esc(a.priceSource.type === 'negotiated' ? 'Origen del precio: ' + a.priceSource.name + '. Tarifa pública equivalente: ' + U.eur(a.publicTotal) + '.' : 'Origen del precio: tarifa pública simulada.') +
      (a.ntNote ? ' ' + U.esc(a.ntNote) : '') + ' Peso volumétrico ' + U.num(a.volKg, 2) + ' kg (÷' + a.svc.divisor + '); facturable ' + U.num(a.billKg) + ' kg por bulto.</p>';
  }
  function relPanel(a) {
    const r = a.rel;
    if (!r) return '<p class="muted">Sin datos de fiabilidad para este transportista. Se usa un valor neutro en la puntuación.</p>';
    return '<dl class="kv"><dt>Entregas en plazo</dt><dd>' + U.pct(a.onTime) + '</dd><dt>Retraso medio</dt><dd>' + U.num(r.delay, 1) + ' días</dd>' +
      '<dt>Incidencias</dt><dd>' + U.pct(r.incidents) + '</dd><dt>Entregas fallidas</dt><dd>' + U.pct(r.failed) + '</dd>' +
      '<dt>Calidad estimada</dt><dd>' + U.num(r.quality, 1) + ' / 5</dd><dt>Observaciones</dt><dd>' + r.n.toLocaleString('es-ES') + ' (simuladas)</dd>' +
      '<dt>Índice de fiabilidad</dt><dd>' + U.num(a.relIndex, 1) + ' / 100</dd></dl>' +
      '<p class="tiny" style="margin-top:10px"><span class="pill ' + (r.level === 'cp' ? 'green' : r.level === 'nacional' ? 'amber' : 'blue') + '">' + relLevel[r.level] + ' · confianza ' + r.confidence + '</span></p>' +
      '<p class="tiny muted" style="margin-top:6px">Dato de: ' + U.esc(r.label) + '. ' + (r.fallback ? 'Búsqueda: ' + U.esc(r.tried.join(' → ')) + '. ' : '') + U.esc(r.period) + '.' + (a.svc.relAdj ? ' Ajuste del servicio: +' + U.num(a.svc.relAdj) + ' p.p. en plazo.' : '') + '</p>';
  }
  function otherPanel(a, res) {
    const f = a.svc.features, m = res.model;
    return '<dl class="kv"><dt>Cobertura</dt><dd>' + U.eur(a.coverage) + '</dd><dt>Incluida sin coste</dt><dd>' + U.eur(a.svc.insurance.included) + '</dd>' +
      '<dt>Cobertura máxima</dt><dd>' + U.eur(a.svc.insurance.maxCover) + '</dd>' +
      '<dt>Intentos de entrega</dt><dd>' + f.attempts + '</dd><dt>Sábados</dt><dd>' + (f.saturday ? 'Sí' : 'No') + '</dd><dt>Franja horaria</dt><dd>' + (f.slot ? 'Sí' : 'No') + '</dd>' +
      (a.near ? '<dt>Punto más cercano</dt><dd>' + U.num(a.near.distKm, 1) + ' km</dd>' : '') +
      '<dt>Emisiones estimadas</dt><dd>' + (a.eco ? U.num(a.eco.g / 1000, 2) + ' kg CO₂e' : 'Sin datos') + '</dd>' +
      '<dt>Comodidad</dt><dd>' + U.num(a.comfort, 0) + ' / 100</dd></dl>' +
      (a.insNote ? '<p class="tiny" style="color:var(--amber-ink);margin-top:8px">' + U.esc(a.insNote) + '</p>' : '') +
      '<p class="small" style="font-weight:700;margin-top:12px">Puntuación por criterio</p>' + contrib(a, m, true);
  }
  function contrib(a, m, compact) {
    return '<div class="contrib">' + SS.CRITERIA_KEYS.filter((k) => m.applicable[k]).map((k) => {
      const nv = a.norm[k];
      return '<div class="cr"><span>' + SS.CRITERIA[k].label + (a.missing.indexOf(k) !== -1 ? ' <span class="pill amber" title="Dato faltante: valor neutro">s/d</span>' : '') + '</span>' +
        '<span class="bar" title="Normalizado ' + U.num(nv * 100, 0) + ' / peso ' + U.num(m.weights[k] * 100, 0) + ' %"><i style="width:' + (nv * 100).toFixed(1) + '%;background:' + CRIT_COLORS[k] + ';opacity:' + (m.weights[k] > 0 ? 1 : 0.3) + '"></i></span>' +
        '<b>' + (compact ? U.num(nv * 100, 0) : '+' + U.num(a.contrib[k], 1)) + '</b></div>';
    }).join('') + '</div>';
  }

  function altRow(a, res) {
    const H = res.H, open = RV.open[a.id];
    const tags = [];
    if (a === H.best) tags.push('<span class="pill blue">' + U.icon('star') + 'Recomendada</span>');
    if (a === H.cheapest) tags.push('<span class="pill green">' + U.icon('euro') + 'Más barata</span>');
    if (a === H.fastest) tags.push('<span class="pill red">' + U.icon('bolt') + 'Más rápida</span>');
    if (a === H.reliable) tags.push('<span class="pill green">' + U.icon('target') + 'Más fiable</span>');
    if (a.priceSource.type === 'negotiated') tags.push('<span class="pill amber">' + U.icon('tag') + 'Tarifa negociada</span>');
    if (a.rel && a.rel.level === 'nacional') tags.push('<span class="pill">Fiabilidad: media nacional</span>');
    return '<div class="alt' + (a === H.best ? ' top' : '') + '">' + U.carrierBadge(a.carrierObj) +
      '<div><div class="nm">' + U.esc(a.carrierObj.name) + ' · ' + U.esc(a.svc.name) + '</div><div class="sub">' + U.esc(modeTxt(a)) + '</div><div class="tags">' + tags.join('') + '</div></div>' +
      '<div class="c3"><div class="pr">' + U.eur(a.price) + '</div><div class="sub">' + (St.profile().type === 'empresa' ? 'sin IVA' : (a.vatApplies ? 'IVA incl.' : 'sin impuestos calculados')) + (a.saving ? ' · ahorras ' + U.eur(a.saving) : '') + '</div></div>' +
      '<div class="c4"><div class="small"><b>' + a.days + (a.days === 1 ? ' día' : ' días') + '</b> · ' + U.dateShort(a.eta) + '</div>' +
      '<div class="row" style="gap:8px;flex-wrap:nowrap">' + U.meter(a.onTime || 0, 100, relCls(a.onTime)) + '<span class="tiny num">' + U.pct(a.onTime) + ' en plazo</span></div><div class="sub">' + U.esc(a.reason) + '</div></div>' +
      '<div class="act">' + U.ring(a.score) + '<button class="btn sm" data-open="' + U.esc(a.id) + '" aria-expanded="' + !!open + '">' + (open ? 'Ocultar' : 'Detalles') + U.icon(open ? 'down' : 'chevron') + '</button></div></div>' +
      (open ? '<div class="altd fadein"><div class="grid"><div class="card"><h3>Desglose del precio</h3>' + breakdown(a) + '</div><div class="card"><h3>Fiabilidad en destino</h3>' + relPanel(a) + '</div><div class="card"><h3>Seguro, servicio y sostenibilidad</h3>' + otherPanel(a, res) + '</div></div>' +
        '<div class="row" style="margin-top:12px"><button class="btn sm primary" data-pick="' + U.esc(a.id) + '">' + U.icon('check') + 'Elegir esta opción</button><span class="tiny muted">Queda registrada en el historial y en las estadísticas.</span></div></div>' : '');
  }

  function tableView(list, res) {
    return '<div class="scroll"><table class="t stack-t"><thead><tr><th>Transportista</th><th>Modalidad</th><th class="r">Precio</th><th class="r">Plazo</th><th class="r">En plazo</th><th class="r">Incid.</th><th class="r">Cobertura</th><th class="r">CO₂e</th><th class="r">Puntos</th></tr></thead><tbody>' +
      list.map((a) => '<tr><td data-l="Transportista"><span class="row" style="flex-wrap:nowrap">' + U.carrierBadge(a.carrierObj, 'sm') + '<span><b>' + U.esc(a.carrierObj.name) + '</b><br><span class="tiny muted">' + U.esc(a.svc.name) + '</span></span></span></td>' +
        '<td data-l="Modalidad" class="small">' + U.esc(modeTxt(a)) + '</td><td data-l="Precio" class="r"><b>' + U.eur(a.price) + '</b>' + (a.priceSource.type === 'negotiated' ? '<br><span class="tiny" style="color:var(--amber-ink)">negociada</span>' : '') + '</td>' +
        '<td data-l="Plazo" class="r">' + a.days + ' d</td><td data-l="En plazo" class="r">' + U.pct(a.onTime) + '</td><td data-l="Incidencias" class="r">' + U.pct(a.rel ? a.rel.incidents : null) + '</td>' +
        '<td data-l="Cobertura" class="r">' + U.eur(a.coverage) + '</td><td data-l="CO₂e" class="r">' + (a.eco ? U.num(a.eco.g / 1000, 2) + ' kg' : 's/d') + '</td><td data-l="Puntos" class="r"><b>' + U.num(a.score, 1) + '</b></td></tr>').join('') +
      '</tbody></table></div>';
  }

  A.views.resultados = {
    render(el) {
      let res = A.result;
      const p = St.profile();
      if (!res && p.lastInput) { res = A.result = E.run(clone(p.lastInput), St.ctx(p)); }
      if (!res) {
        el.insertAdjacentHTML('beforeend', '<div class="pagehead"><h1>Resultados</h1></div><div class="card empty">' + U.icon('results') + '<h2>Aún no hay ninguna comparación</h2><p>Introduce un envío en el comparador para ver las alternativas.</p><a class="btn primary" href="#comparador">' + U.icon('compare') + 'Ir al comparador</a></div>');
        return;
      }
      const sh = res.sh, H = res.H, o = E.provinceOf(sh.origin.cp), d = E.provinceOf(sh.dest.cp);
      const best = H.best;
      const presetBtns = Object.keys(SS.PRESETS).map((k) => '<button type="button" data-preset="' + k + '" aria-pressed="' + (sh.preset === k) + '">' + SS.PRESETS[k].label + '</button>').join('');
      el.insertAdjacentHTML('beforeend',
        '<div class="pagehead"><div><h1>' + (best ? U.esc(best.carrierObj.name + ' ' + best.svc.name) + ' es la opción recomendada' : 'Ningún servicio disponible') + '</h1>' +
        '<p>' + res.available.length + ' alternativas calculadas · ' + res.unavailable.length + ' servicios no disponibles · ' + (p.type === 'empresa' ? 'precios sin IVA (perfil empresa)' : 'precios con IVA orientativo (perfil particular)') + '</p></div>' +
        '<div class="row"><button class="btn" id="edit">' + U.icon('edit') + 'Editar envío</button><button class="btn" id="csv">' + U.icon('copy') + 'Copiar CSV</button></div></div>' +
        '<section class="card routecard"><div class="fig"><svg id="routesvg" role="img" aria-label="Ruta de ' + U.esc(o.name) + ' a ' + U.esc(d.name) + '"></svg></div><div class="info">' +
          '<h2>' + U.esc(o.name) + ' → ' + U.esc(d.name) + '</h2><div class="chips">' +
          '<span class="pill blue">' + U.icon('route') + SS.ZONES[sh.zone].label + '</span><span class="pill">' + U.icon('box') + sh.n + ' × ' + U.num(sh.kg) + ' kg · ' + sh.L + '×' + sh.W + '×' + sh.H + ' cm</span>' +
          '<span class="pill">' + U.icon('shield') + 'Valor ' + U.eur(sh.value) + (sh.extraIns ? ' · seguro adicional' : '') + '</span>' + (sh.fragile || sh.goods === 'fragil' ? '<span class="pill amber">Frágil</span>' : '') +
          '<span class="pill">' + U.esc(SS.GOODS.find((g) => g.id === sh.goods).label) + '</span></div>' +
          '<div><span class="flabel small">Recalcular con otro perfil de prioridades</span><div class="seg" style="margin-top:6px" id="presets">' + presetBtns + '</div></div></div></section>');

      if (best) {
        el.insertAdjacentHTML('beforeend', '<section class="hl">' +
          hl('star', 'Recomendada', H.best) + hl('euro', 'Más barata', H.cheapest) + hl('bolt', 'Más rápida', H.fastest) + hl('target', 'Más fiable en destino', H.reliable) + '</section>' +
          '<section class="card reco"><div class="stack"><div class="head">' + U.carrierBadge(best.carrierObj, 'lg') + '<div><span class="pill blue">' + U.icon('star') + 'Mejor opción según tus preferencias</span><h2 style="margin-top:6px">' + U.esc(best.carrierObj.name + ' · ' + best.svc.name) + '</h2><p class="small muted">' + U.esc(modeTxt(best)) + ' · entrega estimada ' + U.dateShort(best.eta) + '</p></div></div>' +
          '<div class="row" style="gap:18px"><span class="price">' + U.eur(best.price) + '</span>' + U.ring(best.score) + '<span class="small muted">de 100 puntos</span></div>' +
          '<div class="why"><h3>' + U.icon('info') + '¿Por qué recomendamos esta opción?</h3><p class="small">' + U.esc(res.explanation.text) + '</p></div>' +
          (H.balanced !== best ? '<p class="small muted">Con todos los criterios al mismo peso, la mejor opción global sería <b>' + U.esc(H.balanced.carrierObj.name + ' ' + H.balanced.svc.name) + '</b> (' + U.eur(H.balanced.price) + ').</p>' : '<p class="small muted">También es la mejor opción global con todos los criterios al mismo peso.</p>') +
          '<div class="row"><button class="btn primary" data-pick="' + U.esc(best.id) + '">' + U.icon('check') + 'Elegir esta opción</button><button class="btn" data-open-best="' + U.esc(best.id) + '">Ver desglose</button></div></div>' +
          '<div class="stack"><h3>Contribución de cada criterio</h3><p class="tiny muted">Barra: valor normalizado (0–100) frente al resto de alternativas. Cifra: puntos aportados = peso × valor normalizado.</p>' + contrib(best, res.model, false) +
          '<p class="small" style="margin-top:4px">Pesos aplicados: ' + SS.CRITERIA_KEYS.filter((k) => res.model.applicable[k]).map((k) => SS.CRITERIA[k].label.toLowerCase() + ' ' + Math.round(res.model.weights[k] * 100) + ' %').join(', ') + '.</p>' +
          (res.model.applicable.insurance ? '' : '<p class="tiny muted">Seguro no aplicable: el valor declarado es 0.</p>') + '</div></section>');
      }

      const carriersInRes = SS.CARRIERS.concat(p.customCarriers || []).filter((c) => res.available.some((a) => a.carrier === c.id));
      const nActive = Object.keys(RV.f).filter((k) => Array.isArray(RV.f[k]) ? RV.f[k].length : (RV.f[k] !== '' && RV.f[k] !== 'all' && RV.f[k] !== false)).length;
      el.insertAdjacentHTML('beforeend', '<section class="stack"><div class="toolbar"><h2>Todas las alternativas</h2><div class="row">' +
        '<label class="sr" for="sort" style="font-weight:700;font-size:14px">Ordenar</label><select id="sort" style="width:auto">' +
        [['score', 'Puntuación global'], ['priceAsc', 'Precio ascendente'], ['priceDesc', 'Precio descendente'], ['time', 'Tiempo de entrega'], ['reliability', 'Fiabilidad'], ['comfort', 'Comodidad'], ['eco', 'Menores emisiones']].map((s) => '<option value="' + s[0] + '"' + (RV.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>').join('') + '</select>' +
        '<div class="tabs" role="tablist" aria-label="Vista"><button role="tab" data-view="cards" aria-selected="' + (RV.view === 'cards') + '">Tarjetas</button><button role="tab" data-view="table" aria-selected="' + (RV.view === 'table') + '">Tabla</button></div></div></div>' +
        '<details class="card" id="fbox"' + (nActive ? ' open' : '') + '><summary class="row between"><span class="row" style="font-weight:800">' + U.icon('filter') + 'Filtros' + (nActive ? ' <span class="pill blue">' + nActive + ' activos</span>' : '') + '</span><span class="tiny muted">Los filtros ocultan opciones; no cambian las puntuaciones.</span></summary>' +
        '<div class="filters" style="margin-top:14px">' +
        '<div class="field"><label for="fp">Precio máximo (€)</label><input id="fp" type="number" min="0" step="0.5" data-f="maxPrice" value="' + RV.f.maxPrice + '"></div>' +
        '<div class="field"><label for="fd">Plazo máximo (días)</label><input id="fd" type="number" min="1" step="1" data-f="maxDays" value="' + RV.f.maxDays + '"></div>' +
        '<div class="field"><label for="fr">Entregas en plazo mínimas (%)</label><input id="fr" type="number" min="0" max="100" step="1" data-f="minOnTime" value="' + RV.f.minOnTime + '"></div>' +
        '<div class="field"><label for="fpk">Recogida</label><select id="fpk" data-f="pickup"><option value="all">Todas</option>' + Object.keys(SS.PICKUP_MODES).map((m) => '<option value="' + m + '"' + (RV.f.pickup === m ? ' selected' : '') + '>' + SS.PICKUP_MODES[m].short + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="fdl">Entrega</label><select id="fdl" data-f="delivery"><option value="all">Todas</option>' + Object.keys(SS.DELIVERY_MODES).map((m) => '<option value="' + m + '"' + (RV.f.delivery === m ? ' selected' : '') + '>' + SS.DELIVERY_MODES[m].short + '</option>').join('') + '</select></div>' +
        '<label class="check"><input type="checkbox" data-f="fullIns"' + (RV.f.fullIns ? ' checked' : '') + '>Solo cobertura total del valor</label>' +
        (p.type === 'empresa' ? '<label class="check"><input type="checkbox" data-f="negOnly"' + (RV.f.negOnly ? ' checked' : '') + '>Solo tarifas negociadas</label>' : '') +
        '</div><div class="stack" style="margin-top:12px"><span class="flabel">Transportistas</span><div class="seg">' + carriersInRes.map((c) => '<button type="button" class="chip" data-car="' + c.id + '" aria-pressed="' + (RV.f.carriers.indexOf(c.id) !== -1) + '">' + U.esc(c.name) + '</button>').join('') + '</div>' +
        '<div class="row"><button class="btn sm ghost" id="fclear">' + U.icon('x') + 'Quitar filtros</button></div></div></details>' +
        '<div class="row between"><label class="check small"><input type="checkbox" id="collapse"' + (RV.collapse ? ' checked' : '') + '>Mostrar solo la mejor modalidad de cada servicio</label><span class="small muted" id="cnt"></span></div>' +
        '<div class="card pad0" id="list"></div></section>' +
        (res.unavailable.length ? '<details class="card"><summary class="row between"><span class="row" style="font-weight:800">' + U.icon('alert') + res.unavailable.length + ' servicios no disponibles para este envío</span>' + U.icon('down') + '</summary><ul class="clean unav" style="margin-top:10px">' +
          res.unavailable.map((u) => '<li><span class="row" style="flex-wrap:nowrap">' + U.carrierBadge(u.carrier, 'sm') + '<span><b>' + U.esc(u.carrier.name + ' · ' + u.svc.name) + '</b><br><span class="muted">' + U.esc(u.reasons.join(' · ')) + '</span></span></span></li>').join('') + '</ul></details>' : '') +
        A.simNote('La fiabilidad se ha buscado por código postal, provincia, región y ámbito nacional, por este orden.'));

      if (best) A.draw(el.querySelector('#routesvg'), A.routeSvg({
        from: sh.origin.city || o.name, fromSub: sh.origin.cp, to: sh.dest.city || d.name, toSub: sh.dest.cp, color: best.carrierObj.color,
        s1: SS.PICKUP_MODES[best.pickup].short, s2: SS.DELIVERY_MODES[best.delivery].short
      }));
      else el.querySelector('.routecard .fig').remove();

      function renderList() {
        const list = filtered(res);
        el.querySelector('#cnt').textContent = list.length + ' de ' + res.available.length + ' alternativas';
        el.querySelector('#list').innerHTML = list.length ? (RV.view === 'table' ? tableView(list, res) : list.map((a) => altRow(a, res)).join(''))
          : '<div class="empty">' + U.icon('filter') + '<p>Ninguna alternativa cumple los filtros.</p><button class="btn sm" id="fclear2">Quitar filtros</button></div>';
        const c2 = el.querySelector('#fclear2'); if (c2) c2.addEventListener('click', clearF);
      }
      function clearF() { RV.f = { maxPrice: '', maxDays: '', carriers: [], minOnTime: '', pickup: 'all', delivery: 'all', fullIns: false, negOnly: false }; A.render(); }
      renderList();

      el.querySelector('#sort').addEventListener('change', (e) => { RV.sort = e.target.value; renderList(); });
      el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { RV.view = b.dataset.view; el.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-selected', x === b)); renderList(); }));
      el.querySelector('#collapse').addEventListener('change', (e) => { RV.collapse = e.target.checked; renderList(); });
      el.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener(inp.type === 'checkbox' || inp.tagName === 'SELECT' ? 'change' : 'input', () => {
        RV.f[inp.dataset.f] = inp.type === 'checkbox' ? inp.checked : inp.value; renderList();
      }));
      el.querySelectorAll('[data-car]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.car, i = RV.f.carriers.indexOf(id);
        if (i === -1) RV.f.carriers.push(id); else RV.f.carriers.splice(i, 1);
        b.setAttribute('aria-pressed', i === -1); renderList();
      }));
      el.querySelector('#fclear').addEventListener('click', clearF);
      el.addEventListener('click', (e) => {
        const ob = e.target.closest('[data-open]');
        if (ob) { RV.open[ob.dataset.open] = !RV.open[ob.dataset.open]; renderList(); return; }
        const bb = e.target.closest('[data-open-best]');
        if (bb) { RV.open[bb.dataset.openBest] = true; RV.sort = 'score'; renderList(); el.querySelector('#list').scrollIntoView({ behavior: 'smooth' }); return; }
        const hb = e.target.closest('[data-hl]');
        if (hb) { RV.open[hb.dataset.hl] = true; renderList(); const row = el.querySelector('[data-open="' + CSS.escape(hb.dataset.hl) + '"]'); if (row) row.closest('.alt').scrollIntoView({ behavior: 'smooth', block: 'center' }); else U.toast('Esa opción está oculta por los filtros'); return; }
        const pk = e.target.closest('[data-pick]');
        if (pk) pick(pk.dataset.pick);
      });
      el.querySelectorAll('#presets [data-preset]').forEach((b) => b.addEventListener('click', () => {
        const input = clone(p.lastInput || res.sh);
        input.preset = b.dataset.preset; input.weights = clone(SS.PRESETS[b.dataset.preset].w);
        A.draft = clone(input);
        A.runAndSave(input);
        U.toast('Recalculado con «' + SS.PRESETS[b.dataset.preset].label + '» y guardado en el historial');
        A.render();
      }));
      el.querySelector('#edit').addEventListener('click', () => { A.draft = clone(p.lastInput || res.sh); A.draftStep = 0; A.go('comparador'); });
      el.querySelector('#csv').addEventListener('click', () => {
        const rows = [['transportista', 'servicio', 'recogida', 'entrega', 'precio_total_eur', 'precio_sin_iva_eur', 'origen_precio', 'plazo_dias', 'entregas_en_plazo_pct', 'cobertura_eur', 'co2e_kg', 'puntuacion']]
          .concat(filtered(res).map((a) => [a.carrierObj.name, a.svc.name, a.pickup, a.delivery, a.price, a.total, a.priceSource.type === 'negotiated' ? 'negociada' : 'publica', a.days, a.onTime, a.coverage, a.eco ? E.r2(a.eco.g / 1000) : '', a.score]));
        U.copy(E.toCsv(rows) + '\n# ' + SS.DISCLAIMER, 'Resultados copiados en formato CSV');
      });
      function pick(id) {
        const recId = res.recordId || (p.history[0] && p.history[0].input && JSON.stringify(p.history[0].input) === JSON.stringify(p.lastInput) ? p.history[0].id : null);
        const rec = p.history.find((h) => h.id === recId);
        const a = res.available.find((x) => x.id === id);
        if (!rec) { U.toast('Esta comparación no está en el historial; repítela para guardarla', 'error'); return; }
        if (!rec.alts.find((x) => x.id === id)) rec.alts.push(St.compactAlt(a));
        rec.selected = id; St.save();
        U.toast('Elegida: ' + a.carrierObj.name + ' ' + a.svc.name + ' · ' + U.eur(a.price));
      }
    }
  };
  function hl(icon, t, a) {
    return '<button type="button" class="hlc" data-hl="' + U.esc(a.id) + '"><span class="t">' + U.icon(icon) + t + '</span><span class="p">' + U.eur(a.price) + '</span>' +
      '<span class="s">' + U.carrierBadge(a.carrierObj, 'sm') + '<span>' + U.esc(a.carrierObj.name) + '<br><span class="tiny muted">' + U.esc(a.svc.name) + ' · ' + a.days + ' d · ' + U.pct(a.onTime) + '</span></span></span></button>';
  }
})();
