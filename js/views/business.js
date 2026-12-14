/* Vista: Panel empresarial */
(function () {
  'use strict';
  const SS = window.SS, U = SS.ui, St = SS.store, E = SS.engine, A = SS.app;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const BV = { tab: 'resumen', cmpSvc: 'gls-bus', cmpZone: 'peninsular', csvText: '', csvRes: null };
  const TABS = [['resumen', 'Resumen'], ['tarifas', 'Tarifas negociadas'], ['comparar', 'Pública vs negociada'], ['csv', 'Importar CSV'], ['suplementos', 'Suplementos'], ['transportistas', 'Transportistas propios']];
  const statusPill = { vigente: 'green', caducada: 'red', futura: 'amber', inactiva: '' };

  const svcLabel = (S, p) => { const c = E.carrierById(S.carrier, St.ctx(p)); return (c ? c.name : S.carrier) + ' · ' + S.name; };

  A.views.empresa = {
    render(el) {
      const p = St.profile();
      if (p.type !== 'empresa') {
        el.insertAdjacentHTML('beforeend', '<div class="pagehead"><h1>Panel empresarial</h1></div><div class="card empty">' + U.icon('building') +
          '<h2>Disponible para perfiles de empresa</h2><p>Las empresas y autónomos pueden registrar tarifas negociadas, importarlas por CSV, ajustar suplementos y ver estadísticas de ahorro.</p>' +
          '<button class="btn primary" id="toemp">' + U.icon('building') + 'Cambiar al perfil empresa de demostración</button></div>');
        el.querySelector('#toemp').addEventListener('click', () => { St.setActive('p-emp'); A.result = null; A.draft = null; A.render(); });
        return;
      }
      el.insertAdjacentHTML('beforeend', '<div class="pagehead"><div><h1>Panel empresarial</h1><p>' + U.esc(p.name) + ' · tarifas, suplementos y estadísticas. Todas las tarifas negociadas de la demo son ficticias y editables.</p></div></div>' +
        '<div class="tabs" role="tablist">' + TABS.map((t) => '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (BV.tab === t[0]) + '">' + t[1] + '</button>').join('') + '</div><div id="tabbody" class="stack"></div>' + A.simNote());
      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { BV.tab = b.dataset.tab; A.render(true); }));
      const body = el.querySelector('#tabbody');
      ({ resumen, tarifas, comparar, csv, suplementos, transportistas })[BV.tab](body, p);
    }
  };

  /* ---------- Resumen ---------- */
  function resumen(body, p) {
    const st = St.stats(p);
    const negCount = p.history.filter((h) => { const c = (h.selected && h.alts.find((a) => a.id === h.selected)) || h.recommended; return c && c.source === 'negotiated'; }).length;
    const maxW = Math.max(1, ...st.byWeek.map((w) => w.spend));
    const zoneEntries = Object.entries(st.byZone).sort((a, b) => b[1] - a[1]);
    const carEntries = Object.entries(st.byCarrier).sort((a, b) => b[1] - a[1]);
    const maxZ = Math.max(1, ...zoneEntries.map((z) => z[1])), maxC = Math.max(1, ...carEntries.map((z) => z[1]));
    const vig = p.tariffs.filter((t) => E.tariffStatus(t) === 'vigente').length;
    body.innerHTML = '<section class="grid g4">' +
      kpi('history', st.count, 'Consultas registradas') + kpi('euro', U.eur(st.spend), 'Gasto estimado (sin IVA)') +
      kpi('tag', U.eur(st.savingNeg), 'Ahorro por tarifas negociadas') + kpi('chart', U.eur(st.savingAvg), 'Ahorro frente al precio medio de cada consulta') + '</section>' +
      '<section class="grid g3">' +
      '<div class="card stack"><h3>Evolución del coste estimado</h3><p class="tiny muted">Suma semanal de la opción elegida (o recomendada), últimas 6 semanas.</p><div class="cols">' +
        st.byWeek.map((w) => '<div class="cl" title="' + w.n + ' consultas"><b>' + (w.spend ? U.num(w.spend, 0) + ' €' : '') + '</b><i style="height:' + (w.spend / maxW * 100).toFixed(1) + '%"></i><span>' + U.esc(w.label) + '</span></div>').join('') + '</div></div>' +
      '<div class="card stack"><h3>Consultas por zona</h3><div class="bars">' + (zoneEntries.length ? zoneEntries.map((z) => '<div class="br"><span>' + SS.ZONES[z[0]].label + '</span>' + U.meter(z[1], maxZ) + '<b>' + z[1] + '</b></div>').join('') : '<p class="muted small">Sin datos.</p>') + '</div></div>' +
      '<div class="card stack"><h3>Transportistas elegidos</h3><div class="bars">' + (carEntries.length ? carEntries.map((z) => '<div class="br"><span>' + U.esc(z[0]) + '</span>' + U.meter(z[1], maxC, 'green') + '<b>' + z[1] + '</b></div>').join('') : '<p class="muted small">Sin datos.</p>') + '</div></div></section>' +
      '<section class="grid g2"><div class="card stack"><h3>Mejor alternativa según zona</h3><p class="tiny muted">Transportista recomendado con más frecuencia en cada zona tarifaria.</p>' +
        '<div class="scroll"><table class="t"><thead><tr><th>Zona</th><th>Recomendado</th><th class="r">Veces</th></tr></thead><tbody>' +
        (Object.keys(st.bestByZone).length ? Object.entries(st.bestByZone).map(([z, m]) => { const top = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; return '<tr><td>' + SS.ZONES[z].label + '</td><td><b>' + U.esc(top ? top[0] : '—') + '</b></td><td class="r">' + (top ? top[1] : 0) + '</td></tr>'; }).join('') : '<tr><td colspan="3" class="muted">Sin datos</td></tr>') +
        '</tbody></table></div></div>' +
      '<div class="card stack"><h3>Tarifas negociadas</h3><div class="grid g2">' + kpiIn(vig, 'Vigentes') + kpiIn(p.tariffs.length - vig, 'Caducadas, futuras o inactivas') + kpiIn(negCount + ' de ' + p.history.length, 'Consultas resueltas con tarifa negociada') + kpiIn(st.topCarrier || '—', 'Transportista más elegido') + '</div>' +
        '<div class="row"><button class="btn primary" data-goto="tarifas">' + U.icon('tag') + 'Gestionar tarifas</button><a class="btn" href="#comparador">' + U.icon('compare') + 'Nueva comparación</a></div></div></section>';
    body.querySelector('[data-goto]').addEventListener('click', () => { BV.tab = 'tarifas'; A.render(); });
  }
  const kpi = (icon, v, l) => '<div class="card kpi">' + U.icon(icon) + '<span class="v">' + v + '</span><span class="l">' + l + '</span></div>';
  const kpiIn = (v, l) => '<div class="kpi"><span class="v" style="font-size:24px">' + U.esc(v) + '</span><span class="l">' + l + '</span></div>';

  /* ---------- Tarifas ---------- */
  function tarifas(body, p) {
    body.innerHTML = '<div class="row between"><p class="muted small" style="max-width:70ch">Cuando una tarifa vigente cubre el servicio, la zona y el peso del envío, se usa como precio principal; si no, se aplica la tarifa pública simulada y se indica el origen del precio.</p>' +
      '<div class="row"><button class="btn" id="texp">' + U.icon('copy') + 'Exportar CSV</button><button class="btn primary" id="tnew">' + U.icon('plus') + 'Nueva tarifa</button></div></div>' +
      '<div class="card pad0">' + (p.tariffs.length ? '<div class="scroll"><table class="t stack-t"><thead><tr><th>Tarifa</th><th>Servicio</th><th>Tipo</th><th>Zonas</th><th>Vigencia</th><th>Estado</th><th class="r">Acciones</th></tr></thead><tbody>' +
        p.tariffs.map((t) => {
          const S = E.servicesFor(Object.assign(St.ctx(p), { disabledCarriers: [] })).find((s) => s.id === t.service);
          const stt = E.tariffStatus(t);
          return '<tr><td data-l="Tarifa"><b>' + U.esc(t.name) + '</b></td><td data-l="Servicio">' + U.esc(S ? svcLabel(S, p) : t.service) + '</td>' +
            '<td data-l="Tipo">' + (t.kind === 'discount' ? 'Descuento ' + U.num(t.discountPct) + ' %' : 'Por tramos') + (t.pickupFee != null ? '<br><span class="tiny muted">Recogida ' + U.eur(t.pickupFee) + '</span>' : '') + (t.fuelPct != null ? '<br><span class="tiny muted">Combustible ' + t.fuelPct + ' %</span>' : '') + '</td>' +
            '<td data-l="Zonas" class="small">' + t.zones.map((z) => SS.ZONES[z].label).join(', ') + '</td>' +
            '<td data-l="Vigencia" class="small num">' + (t.validFrom || '—') + '<br>' + (t.validTo || 'sin fin') + '</td>' +
            '<td data-l="Estado"><span class="pill ' + statusPill[stt] + '">' + stt + '</span></td>' +
            '<td data-l="Acciones" class="r"><span class="row" style="justify-content:flex-end;flex-wrap:nowrap"><button class="ibtn" data-tog="' + t.id + '" title="' + (t.active ? 'Desactivar' : 'Activar') + '" aria-label="' + (t.active ? 'Desactivar' : 'Activar') + ' tarifa">' + U.icon(t.active ? 'x' : 'check') + '</button>' +
            '<button class="ibtn" data-ed="' + t.id + '" title="Editar" aria-label="Editar tarifa">' + U.icon('edit') + '</button><button class="ibtn" data-del="' + t.id + '" title="Eliminar" aria-label="Eliminar tarifa">' + U.icon('trash') + '</button></span></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">' + U.icon('tag') + '<p>No hay tarifas negociadas. Crea una o impórtalas por CSV.</p></div>') + '</div>';
    body.querySelector('#tnew').addEventListener('click', () => editor(p, null));
    body.querySelector('#texp').addEventListener('click', () => U.copy(E.toCsv([E.CSV_HEADER].concat(tariffRows(p))), p.tariffs.length ? 'Tarifas copiadas (los descuentos se exportan como tramos calculados)' : 'Cabecera CSV copiada'));
    body.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const t = p.tariffs.find((x) => x.id === (b.dataset.tog || b.dataset.ed || b.dataset.del));
      if (!t) return;
      if (b.dataset.tog) { t.active = !t.active; St.save(); A.result = null; U.toast('Tarifa ' + (t.active ? 'activada' : 'desactivada')); A.render(true); }
      if (b.dataset.ed) editor(p, t);
      if (b.dataset.del) U.confirm('Eliminar tarifa', 'Se eliminará «' + t.name + '». Las consultas ya guardadas no cambian.', 'Eliminar', () => { p.tariffs = p.tariffs.filter((x) => x !== t); St.save(); A.result = null; U.toast('Tarifa eliminada'); A.render(); }, true);
    });
  }
  function tariffRows(p) {
    const rows = [];
    const svcs = E.servicesFor(Object.assign(St.ctx(p), { disabledCarriers: [] }));
    p.tariffs.forEach((t) => {
      const S = svcs.find((s) => s.id === t.service); if (!S) return;
      t.zones.forEach((z) => {
        const br = t.kind === 'brackets' ? (t.brackets[z] || []) : S.brackets.map((b) => ({ upTo: b.upTo, price: E.r2(b.price * (S.zoneFactor[z] || 1) * (1 - t.discountPct / 100)) }));
        br.forEach((b) => rows.push([t.carrier, t.service, t.name, z, b.upTo, b.price, t.validFrom || '', t.validTo || '']));
      });
    });
    return rows;
  }

  function editor(p, t) {
    const isNew = !t;
    const svcs = E.servicesFor(Object.assign(St.ctx(p), { disabledCarriers: [] }));
    const d = t ? clone(t) : { id: 'neg-' + Date.now().toString(36), name: '', carrier: svcs[0].carrier, service: svcs[0].id, kind: 'discount', discountPct: 10, zones: ['peninsular'], validFrom: new Date().toISOString().slice(0, 10), validTo: '', pickupFee: null, fuelPct: null, active: true, brackets: {} };
    d.brackets = d.brackets || {};
    let bz = d.zones[0] || 'peninsular';
    U.modal({
      title: isNew ? 'Nueva tarifa negociada' : 'Editar tarifa',
      html: '<div id="ted" class="stack"></div>',
      actions: '<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="tsave">' + U.icon('check') + 'Guardar tarifa</button>',
      onOpen(host, close) {
        const box = host.querySelector('#ted');
        let errs = {};
        function draw() {
          const S = svcs.find((s) => s.id === d.service);
          const er = (k) => errs[k] ? '<span class="err">' + U.esc(errs[k]) + '</span>' : '';
          box.innerHTML = '<div class="fgrid"><div class="field"><label for="tn">Nombre</label><input id="tn" type="text" value="' + U.esc(d.name) + '" placeholder="Ej. Acuerdo 2027">' + er('name') + '</div>' +
            '<div class="field"><label for="ts">Servicio</label><select id="ts">' + svcs.map((s) => '<option value="' + s.id + '"' + (s.id === d.service ? ' selected' : '') + '>' + U.esc(svcLabel(s, p)) + '</option>').join('') + '</select></div></div>' +
            '<div class="field"><span class="flabel">Tipo de tarifa</span><div class="seg"><button type="button" data-kind="discount" aria-pressed="' + (d.kind === 'discount') + '">Descuento sobre pública</button><button type="button" data-kind="brackets" aria-pressed="' + (d.kind === 'brackets') + '">Precios por tramos</button></div></div>' +
            '<div class="field"><span class="flabel">Zonas en las que aplica</span><div class="seg">' + SS.ZONE_KEYS.map((z) => '<button type="button" class="chip" data-zone="' + z + '" aria-pressed="' + (d.zones.indexOf(z) !== -1) + '"' + (S.transit[z] == null ? ' disabled title="El servicio no cubre esta zona"' : '') + '>' + SS.ZONES[z].label + '</button>').join('') + '</div>' + er('zones') + '</div>' +
            (d.kind === 'discount' ? '<div class="field" style="max-width:220px"><label for="tdp">Descuento (%)</label><input id="tdp" type="number" min="0.5" max="80" step="0.5" value="' + d.discountPct + '">' + er('discountPct') + '</div>'
              : '<div class="stack"><div class="row between"><label for="tbz" class="flabel">Tramos de la zona</label><span class="row"><select id="tbz" style="width:auto">' + d.zones.map((z) => '<option value="' + z + '"' + (z === bz ? ' selected' : '') + '>' + SS.ZONES[z].label + '</option>').join('') + '</select>' +
                '<button type="button" class="btn sm" id="tcopy">' + U.icon('copy') + 'Partir de la pública</button></span></div>' +
                (d.zones.length ? '<table class="t"><thead><tr><th>Hasta (kg)</th><th>Precio por bulto (€)</th><th></th></tr></thead><tbody>' + (d.brackets[bz] || []).map((b, i) => '<tr><td><input type="number" step="0.5" min="0.5" data-bi="' + i + '" data-bf="upTo" value="' + b.upTo + '"></td><td><input type="number" step="0.01" min="0.01" data-bi="' + i + '" data-bf="price" value="' + b.price + '"></td><td><button type="button" class="ibtn" data-brm="' + i + '" aria-label="Quitar tramo">' + U.icon('trash') + '</button></td></tr>').join('') + '</tbody></table>' +
                '<button type="button" class="btn sm" id="tadd">' + U.icon('plus') + 'Añadir tramo</button>' : '<p class="muted small">Selecciona al menos una zona.</p>') + er('brackets') + '</div>') +
            '<div class="fgrid"><div class="field"><label for="tvf">Vigente desde</label><input id="tvf" type="date" value="' + (d.validFrom || '') + '"></div><div class="field"><label for="tvt">Vigente hasta</label><input id="tvt" type="date" value="' + (d.validTo || '') + '">' + er('validTo') + '</div>' +
            '<div class="field"><label for="tpf">Recogida a domicilio (€)</label><input id="tpf" type="number" min="0" step="0.1" value="' + (d.pickupFee == null ? '' : d.pickupFee) + '" placeholder="Como la pública"></div>' +
            '<div class="field"><label for="tfp">Combustible (%)</label><input id="tfp" type="number" min="0" max="30" step="0.5" value="' + (d.fuelPct == null ? '' : d.fuelPct) + '" placeholder="Como la pública (' + S.fuelPct + ' %)"></div></div>' +
            '<label class="check"><input type="checkbox" id="tact"' + (d.active ? ' checked' : '') + '>Tarifa activa</label>';
          bindEd(S);
        }
        function readCommon() {
          const v = (id) => box.querySelector(id) ? box.querySelector(id).value : null;
          d.name = v('#tn').trim(); d.validFrom = v('#tvf'); d.validTo = v('#tvt');
          d.pickupFee = v('#tpf') === '' ? null : +v('#tpf'); d.fuelPct = v('#tfp') === '' ? null : +v('#tfp');
          d.active = box.querySelector('#tact').checked;
          if (box.querySelector('#tdp')) d.discountPct = +v('#tdp');
          box.querySelectorAll('[data-bi]').forEach((inp) => { d.brackets[bz][+inp.dataset.bi][inp.dataset.bf] = inp.value === '' ? '' : +inp.value; });
        }
        function bindEd(S) {
          box.querySelector('#ts').addEventListener('change', (e) => { readCommon(); d.service = e.target.value; const S2 = svcs.find((s) => s.id === d.service); d.carrier = S2.carrier; d.zones = d.zones.filter((z) => S2.transit[z] != null); draw(); });
          box.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { readCommon(); d.kind = b.dataset.kind; draw(); }));
          box.querySelectorAll('[data-zone]').forEach((b) => b.addEventListener('click', () => {
            readCommon(); const z = b.dataset.zone, i = d.zones.indexOf(z);
            if (i === -1) d.zones.push(z); else d.zones.splice(i, 1);
            if (d.zones.indexOf(bz) === -1) bz = d.zones[0];
            draw();
          }));
          const bzs = box.querySelector('#tbz'); if (bzs) bzs.addEventListener('change', (e) => { readCommon(); bz = e.target.value; draw(); });
          const cp = box.querySelector('#tcopy'); if (cp) cp.addEventListener('click', () => { readCommon(); d.brackets[bz] = S.brackets.map((b) => ({ upTo: b.upTo, price: E.r2(b.price * (S.zoneFactor[bz] || 1)) })); draw(); });
          const ad = box.querySelector('#tadd'); if (ad) ad.addEventListener('click', () => { readCommon(); const arr = d.brackets[bz] = d.brackets[bz] || []; const last = arr[arr.length - 1]; arr.push({ upTo: last ? last.upTo + 5 : 1, price: last ? E.r2(last.price + 2) : 5 }); draw(); });
          box.querySelectorAll('[data-brm]').forEach((b) => b.addEventListener('click', () => { readCommon(); d.brackets[bz].splice(+b.dataset.brm, 1); draw(); }));
        }
        draw();
        host.querySelector('#tsave').addEventListener('click', () => {
          readCommon(); errs = {};
          if (!d.name) errs.name = 'Indica un nombre.';
          if (!d.zones.length) errs.zones = 'Selecciona al menos una zona.';
          if (d.kind === 'discount' && !(d.discountPct > 0 && d.discountPct <= 80)) errs.discountPct = 'Entre 0,5 y 80 %.';
          if (d.validFrom && d.validTo && d.validFrom > d.validTo) errs.validTo = 'La fecha final es anterior a la inicial.';
          if (d.kind === 'brackets') {
            const bad = d.zones.find((z) => {
              const arr = d.brackets[z] || [];
              if (!arr.length) return true;
              const ups = arr.map((b) => +b.upTo);
              return arr.some((b) => !(+b.upTo > 0) || !(+b.price > 0)) || new Set(ups).size !== ups.length;
            });
            if (bad) errs.brackets = 'Revisa los tramos de «' + SS.ZONES[bad].label + '»: cada zona necesita tramos con peso y precio positivos y sin pesos repetidos.';
            else d.zones.forEach((z) => d.brackets[z].sort((a, b) => a.upTo - b.upTo));
          }
          if (Object.keys(errs).length) { draw(); U.toast('Revisa los campos marcados', 'error'); return; }
          if (d.kind === 'discount') d.brackets = undefined;
          else Object.keys(d.brackets).forEach((z) => { if (d.zones.indexOf(z) === -1) delete d.brackets[z]; });
          if (isNew) p.tariffs.push(d); else Object.assign(t, d);
          St.save(); A.result = null; close(); U.toast(isNew ? 'Tarifa creada' : 'Tarifa actualizada'); A.render();
        });
      }
    });
  }

  /* ---------- Comparar pública vs negociada ---------- */
  function comparar(body, p) {
    const svcs = E.servicesFor(Object.assign(St.ctx(p), { disabledCarriers: [] }));
    const withNeg = svcs.filter((s) => p.tariffs.some((t) => t.service === s.id));
    if (!svcs.find((s) => s.id === BV.cmpSvc)) BV.cmpSvc = svcs[0].id;
    const S = svcs.find((s) => s.id === BV.cmpSvc);
    if (S.transit[BV.cmpZone] == null) BV.cmpZone = SS.ZONE_KEYS.find((z) => S.transit[z] != null);
    const ctx = St.ctx(p);
    const nt = E.negotiatedFor(S, BV.cmpZone, ctx);
    const kgs = S.brackets.map((b) => b.upTo);
    const rows = kgs.map((kg) => {
      const sh = { kg, L: 10, W: 10, H: 10, n: 1, value: 0, goods: 'otros', zone: BV.cmpZone, origin: { cp: p.origin.cp }, dest: { cp: '28013' } };
      const pub = E.quote(S, sh, { profile: { type: 'empresa' }, tariffs: [], date: new Date() }, 'home', 'home');
      const neg = nt ? E.quote(S, sh, ctx, 'home', 'home') : null;
      return { kg, pub: pub.total, neg: neg && neg.priceSource.type === 'negotiated' ? neg.total : null };
    });
    body.innerHTML = '<div class="card stack"><div class="fgrid"><div class="field"><label for="cs">Servicio</label><select id="cs">' + svcs.map((s) => '<option value="' + s.id + '"' + (s.id === S.id ? ' selected' : '') + '>' + U.esc(svcLabel(s, p)) + (withNeg.indexOf(s) !== -1 ? ' ★' : '') + '</option>').join('') + '</select><span class="hint">★ con tarifa negociada registrada</span></div>' +
      '<div class="field"><label for="cz">Zona</label><select id="cz">' + SS.ZONE_KEYS.filter((z) => S.transit[z] != null).map((z) => '<option value="' + z + '"' + (z === BV.cmpZone ? ' selected' : '') + '>' + SS.ZONES[z].label + '</option>').join('') + '</select></div></div>' +
      '<p class="small">' + (nt ? 'Tarifa aplicada hoy: <b>' + U.esc(nt.name) + '</b>.' : 'No hay ninguna tarifa negociada vigente para este servicio y zona: solo se muestra la pública.') + ' Coste total sin IVA de un bulto pequeño con recogida y entrega a domicilio (incluye combustible).</p>' +
      '<div class="scroll"><table class="t"><thead><tr><th>Peso facturable</th><th class="r">Pública simulada</th><th class="r">Negociada simulada</th><th class="r">Ahorro</th><th class="r">Ahorro %</th></tr></thead><tbody>' +
      rows.map((r) => '<tr><td>hasta ' + U.num(r.kg) + ' kg</td><td class="r">' + U.eur(r.pub) + '</td><td class="r">' + (r.neg != null ? '<b>' + U.eur(r.neg) + '</b>' : '—') + '</td><td class="r">' + (r.neg != null ? U.eur(r.pub - r.neg) : '—') + '</td><td class="r">' + (r.neg != null ? U.pct((r.pub - r.neg) / r.pub * 100) : '—') + '</td></tr>').join('') +
      '</tbody></table></div></div>';
    body.querySelector('#cs').addEventListener('change', (e) => { BV.cmpSvc = e.target.value; A.render(true); });
    body.querySelector('#cz').addEventListener('change', (e) => { BV.cmpZone = e.target.value; A.render(true); });
  }

  /* ---------- CSV ---------- */
  const EXAMPLE = E.CSV_HEADER.join(',') + '\n' +
    'nacex,nac-19,Acuerdo NX península (ficticio),peninsular,1,5.40,2026-01-01,2026-12-31\n' +
    'nacex,nac-19,Acuerdo NX península (ficticio),peninsular,5,6.90,2026-01-01,2026-12-31\n' +
    'nacex,nac-19,Acuerdo NX península (ficticio),peninsular,10,8.80,2026-01-01,2026-12-31\n' +
    'nacex,nac-19,Acuerdo NX península (ficticio),regional,5,6.10,2026-01-01,2026-12-31\n' +
    'nacex,nac-19,Acuerdo NX península (ficticio),regional,10,7.90,2026-01-01,2026-12-31\n' +
    'nacex,nac-19,Acuerdo NX península (ficticio),luna,10,7.90,2026-01-01,2026-12-31\n';
  function csv(body, p) {
    const r = BV.csvRes;
    body.innerHTML = '<div class="grid g2"><div class="card stack"><h3>Cargar tarifas</h3>' +
      '<div class="field"><label for="cfile">Archivo CSV</label><input id="cfile" type="file" accept=".csv,text/csv"></div>' +
      '<div class="field"><label for="ctext">O pega el contenido</label><textarea id="ctext" class="copyarea" rows="9" spellcheck="false">' + U.esc(BV.csvText) + '</textarea></div>' +
      '<div class="row"><button class="btn" id="cex">Cargar ejemplo</button><button class="btn primary" id="cval">' + U.icon('check') + 'Validar</button></div></div>' +
      '<div class="card stack prose"><h3>Formato</h3><p class="small">Una fila por tramo de peso. Separador coma o punto y coma; decimales con punto o coma.</p><div class="formula">' + E.CSV_HEADER.join(',') + '</div>' +
      '<ul class="small"><li><code>carrier_id</code> y <code>service_id</code>: identificadores del dataset (ej. <code>gls</code>, <code>gls-bus</code>).</li><li><code>zone</code>: ' + SS.ZONE_KEYS.map((z) => '<code>' + z + '</code>').join(', ') + '.</li><li><code>weight_up_to</code>: límite superior del tramo en kg; <code>price</code>: € por bulto sin IVA.</li><li>Fechas en formato AAAA-MM-DD (opcionales).</li></ul>' +
      '<p class="small">Se valida: columnas y campos obligatorios, formato numérico y de fecha, valores, servicio y zona existentes y tramos duplicados.</p>' +
      '<details><summary class="small" style="font-weight:700">Identificadores de servicio</summary><p class="tiny muted" style="margin-top:6px">' + E.servicesFor(Object.assign(St.ctx(p), { disabledCarriers: [] })).map((s) => s.carrier + ' / ' + s.id).join(' · ') + '</p></details></div></div>' +
      (r ? '<div class="card stack"><h3>Resultado de la validación</h3>' +
        '<p class="row"><span class="pill green">' + r.tariffs.length + ' tarifas válidas (' + r.tariffs.reduce((a, t) => a + Object.values(t.brackets).reduce((x, y) => x + y.length, 0), 0) + ' tramos)</span><span class="pill ' + (r.errors.length ? 'red' : '') + '">' + r.errors.length + ' errores</span><span class="pill ' + (r.warnings.length ? 'amber' : '') + '">' + r.warnings.length + ' avisos</span></p>' +
        (r.errors.length ? '<ul class="small" style="color:var(--red-ink)">' + r.errors.map((e) => '<li>' + U.esc(e) + '</li>').join('') + '</ul>' : '') +
        (r.warnings.length ? '<ul class="small" style="color:var(--amber-ink)">' + r.warnings.map((e) => '<li>' + U.esc(e) + '</li>').join('') + '</ul>' : '') +
        (r.tariffs.length ? '<p class="small">' + r.tariffs.map((t) => '<b>' + U.esc(t.name) + '</b> → ' + U.esc(t.service) + ' (' + t.zones.map((z) => SS.ZONES[z].label).join(', ') + ')').join('<br>') + '</p><div class="row"><button class="btn primary" id="cimp">' + U.icon('upload') + 'Importar ' + r.tariffs.length + ' tarifas' + (r.errors.length ? ' (se omiten las filas con error)' : '') + '</button></div>' : '') + '</div>' : '');
    const ta = body.querySelector('#ctext');
    ta.addEventListener('input', () => { BV.csvText = ta.value; });
    body.querySelector('#cfile').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 500000) { U.toast('El archivo supera 500 KB', 'error'); return; }
      const rd = new FileReader();
      rd.onload = () => { BV.csvText = String(rd.result); BV.csvRes = E.importTariffsCsv(BV.csvText, p.tariffs, St.ctx(p)); A.render(); };
      rd.readAsText(f);
    });
    body.querySelector('#cex').addEventListener('click', () => { BV.csvText = EXAMPLE; BV.csvRes = null; A.render(); });
    body.querySelector('#cval').addEventListener('click', () => {
      if (!BV.csvText.trim()) { U.toast('Pega o carga un CSV primero', 'error'); return; }
      BV.csvRes = E.importTariffsCsv(BV.csvText, p.tariffs, St.ctx(p)); A.render();
    });
    const imp = body.querySelector('#cimp');
    if (imp) imp.addEventListener('click', () => {
      p.tariffs = p.tariffs.concat(BV.csvRes.tariffs); St.save(); A.result = null;
      U.toast(BV.csvRes.tariffs.length + ' tarifas importadas'); BV.csvRes = null; BV.csvText = ''; BV.tab = 'tarifas'; A.render();
    });
  }

  /* ---------- Suplementos ---------- */
  function suplementos(body, p) {
    const base = E.servicesFor(Object.assign({}, St.ctx(p), { overrides: {}, disabledCarriers: [] }));
    const F = [['fuelPct', 'Combustible %', 0.5], ['oversizeFee', 'Dimensiones €', 0.5], ['heavyFee', 'Peso €', 0.5], ['fragileFee', 'Frágil €', 0.5]];
    body.innerHTML = '<div class="row between"><p class="muted small" style="max-width:70ch">Ajusta los suplementos simulados de cada servicio para este perfil. Los cambios se aplican en las próximas comparaciones; las celdas modificadas se resaltan.</p><button class="btn" id="sreset">' + U.icon('repeat') + 'Restablecer todos</button></div>' +
      '<div class="card pad0"><div class="scroll"><table class="t stack-t"><thead><tr><th>Servicio</th>' + F.map((f) => '<th class="r">' + f[1] + '</th>').join('') + '<th class="r">Umbrales</th></tr></thead><tbody>' +
      base.map((S) => { const ov = p.overrides[S.id] || {}; return '<tr><td data-l="Servicio"><b>' + U.esc(svcLabel(S, p)) + '</b></td>' + F.map((f) => '<td data-l="' + f[1] + '" class="r"><input type="number" min="0" max="100" step="' + f[2] + '" style="width:96px;text-align:right' + (ov[f[0]] != null ? ';border-color:var(--amber);background:var(--amber-soft)' : '') + '" data-svc="' + S.id + '" data-fld="' + f[0] + '" value="' + (ov[f[0]] != null ? ov[f[0]] : S[f[0]]) + '" aria-label="' + f[1] + ' ' + U.esc(S.name) + '"></td>').join('') + '<td data-l="Umbrales" class="r tiny muted">lado &gt; ' + S.oversizeSide + ' cm<br>&gt; ' + S.heavyKg + ' kg</td></tr>'; }).join('') +
      '</tbody></table></div></div>';
    body.querySelectorAll('[data-fld]').forEach((inp) => inp.addEventListener('change', () => {
      const S = base.find((s) => s.id === inp.dataset.svc), v = +inp.value;
      if (inp.value === '' || isNaN(v) || v < 0 || v > 100) { U.toast('Valor no válido (0–100)', 'error'); inp.value = S[inp.dataset.fld]; return; }
      const ov = p.overrides[S.id] = p.overrides[S.id] || {};
      if (v === S[inp.dataset.fld]) delete ov[inp.dataset.fld]; else ov[inp.dataset.fld] = v;
      if (!Object.keys(ov).length) delete p.overrides[S.id];
      St.save(); A.result = null;
      inp.style.borderColor = ov[inp.dataset.fld] != null ? 'var(--amber)' : ''; inp.style.background = ov[inp.dataset.fld] != null ? 'var(--amber-soft)' : '';
      U.toast('Suplemento actualizado');
    }));
    body.querySelector('#sreset').addEventListener('click', () => U.confirm('Restablecer suplementos', 'Se eliminarán todos los ajustes y se volverá a los valores del dataset simulado.', 'Restablecer', () => { p.overrides = {}; St.save(); A.result = null; A.render(); }));
  }

  /* ---------- Transportistas propios ---------- */
  function transportistas(body, p) {
    body.innerHTML = '<div class="row between"><p class="muted small" style="max-width:70ch">Añade transportistas con los que trabajas (por ejemplo, una mensajería local). Al no existir datos de fiabilidad para ellos, el modelo usa un valor neutro y lo indica en los resultados.</p><button class="btn primary" id="cnew">' + U.icon('plus') + 'Añadir transportista</button></div>' +
      '<div class="card pad0">' + (p.customCarriers.length ? '<table class="t stack-t"><thead><tr><th>Transportista</th><th>Servicio</th><th>Plazo peninsular</th><th>Modalidades</th><th class="r">Acciones</th></tr></thead><tbody>' +
        p.customCarriers.map((c) => { const S = p.customServices.find((s) => s.carrier === c.id); return '<tr><td data-l="Transportista"><span class="row" style="flex-wrap:nowrap">' + U.carrierBadge(c, 'sm') + '<b>' + U.esc(c.name) + '</b></span></td><td data-l="Servicio">' + U.esc(S ? S.name : '—') + '</td><td data-l="Plazo">' + (S && S.transit.peninsular != null ? S.transit.peninsular + ' días' : 'Sin cobertura') + '</td><td data-l="Modalidades" class="small">' + (S ? Object.keys(S.pickup).map((m) => SS.PICKUP_MODES[m].short).join(', ') + ' / ' + Object.keys(S.delivery).map((m) => SS.DELIVERY_MODES[m].short).join(', ') : '') + '</td><td data-l="Acciones" class="r"><button class="ibtn" data-cdel="' + c.id + '" aria-label="Eliminar transportista">' + U.icon('trash') + '</button></td></tr>'; }).join('') +
        '</tbody></table>' : '<div class="empty">' + U.icon('truck') + '<p>No has añadido transportistas propios.</p></div>') + '</div>';
    body.querySelector('#cnew').addEventListener('click', () => newCarrier(p));
    body.querySelectorAll('[data-cdel]').forEach((b) => b.addEventListener('click', () => U.confirm('Eliminar transportista', 'Se eliminará el transportista y su servicio. Las tarifas negociadas asociadas también se eliminarán.', 'Eliminar', () => {
      const id = b.dataset.cdel, sids = p.customServices.filter((s) => s.carrier === id).map((s) => s.id);
      p.customCarriers = p.customCarriers.filter((c) => c.id !== id); p.customServices = p.customServices.filter((s) => s.carrier !== id);
      p.tariffs = p.tariffs.filter((t) => sids.indexOf(t.service) === -1); St.save(); A.result = null; A.render();
    }, true)));
  }
  function newCarrier(p) {
    const zs = SS.ZONE_KEYS;
    U.modal({
      title: 'Añadir transportista propio',
      html: '<div class="fgrid"><div class="field"><label for="nn">Nombre</label><input id="nn" type="text" placeholder="Ej. Mensajería Turia (ficticia)"></div><div class="field"><label for="ns">Nombre del servicio</label><input id="ns" type="text" value="Estándar"></div>' +
        '<div class="field"><label for="nd">Divisor volumétrico</label><input id="nd" type="number" min="1000" max="10000" step="500" value="5000"></div><div class="field"><label for="ne">Precio por kg extra (€)</label><input id="ne" type="number" min="0" step="0.05" value="0.6"></div></div>' +
        '<div><span class="flabel">Plazo en días por zona (vacío = sin cobertura)</span><div class="fgrid" style="margin-top:6px">' + zs.map((z, i) => '<div class="field"><label for="nt-' + z + '" class="small">' + SS.ZONES[z].label + '</label><input id="nt-' + z + '" type="number" min="1" max="10" value="' + (i < 3 ? [1, 1, 2][i] : '') + '"></div>').join('') + '</div></div>' +
        '<div><span class="flabel">Precio base por tramo, zona peninsular (€)</span><div class="fgrid" style="margin-top:6px">' + SS.BRACKETS.map((b, i) => '<div class="field"><label for="nb-' + i + '" class="small">hasta ' + b + ' kg</label><input id="nb-' + i + '" type="number" min="0.1" step="0.1" value="' + [5, 6, 7, 9.5, 13.5, 18][i] + '"></div>').join('') + '</div></div>' +
        '<div class="row"><span class="flabel">Modalidades:</span>' + ['home', 'point', 'office'].map((m) => '<label class="check small"><input type="checkbox" data-pm="' + m + '"' + (m === 'home' ? ' checked' : '') + '>' + SS.PICKUP_MODES[m].short + '</label>').join('') + ['home', 'point'].map((m) => '<label class="check small"><input type="checkbox" data-dm="' + m + '"' + (m === 'home' ? ' checked' : '') + '>' + SS.DELIVERY_MODES[m].short + '</label>').join('') + '</div>' +
        '<p class="err small" id="nerr" role="alert" style="color:var(--red-ink)"></p><p class="tiny muted">Recargo de islas por defecto: ×1,45 Baleares, ×2,1 Canarias, ×1,8 Ceuta y Melilla. Seguro incluido: 100 €.</p>',
      actions: '<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="nsave">' + U.icon('check') + 'Añadir</button>',
      onOpen(host, close) {
        host.querySelector('#nsave').addEventListener('click', () => {
          const v = (id) => host.querySelector(id).value;
          const name = v('#nn').trim(), sname = v('#ns').trim() || 'Estándar';
          const transit = {}; zs.forEach((z) => { const x = v('#nt-' + z); transit[z] = x === '' ? null : Math.max(1, Math.round(+x)); });
          const prices = SS.BRACKETS.map((b, i) => +v('#nb-' + i));
          const pickup = {}, delivery = {};
          host.querySelectorAll('[data-pm]').forEach((c) => { if (c.checked) pickup[c.dataset.pm] = 0; });
          host.querySelectorAll('[data-dm]').forEach((c) => { if (c.checked) delivery[c.dataset.dm] = c.dataset.dm === 'point' ? -0.4 : 0; });
          let err = '';
          if (!name) err = 'Indica el nombre del transportista.';
          else if (prices.some((x) => !(x > 0))) err = 'Todos los tramos necesitan un precio positivo.';
          else if (!zs.some((z) => transit[z] != null)) err = 'Indica el plazo de al menos una zona.';
          else if (!Object.keys(pickup).length || !Object.keys(delivery).length) err = 'Selecciona al menos una modalidad de recogida y una de entrega.';
          else if (!(+v('#nd') >= 1000)) err = 'El divisor debe ser al menos 1000.';
          host.querySelector('#nerr').textContent = err;
          if (err) return;
          const id = 'cus-' + Date.now().toString(36);
          const colors = ['#5b4bff', '#0f766e', '#b45309', '#be185d'];
          p.customCarriers.push({ id, name, trade: name, color: colors[p.customCarriers.length % colors.length], abbr: name.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ ]/g, '').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'TP', custom: true });
          p.customServices.push({ id: id + '-s', carrier: id, name: sname, type: 'Propio', divisor: +v('#nd'), brackets: SS.BRACKETS.map((b, i) => ({ upTo: b, price: prices[i] })),
            extraKg: +v('#ne') || 0, zoneFactor: { provincial: 0.85, regional: 0.94, peninsular: 1, baleares: 1.45, canarias: 2.1, ceutamelilla: 1.8 }, transit, pickup, delivery, transport: 'road', custom: true });
          St.save(); A.result = null; close(); U.toast('Transportista añadido: aparecerá en las próximas comparaciones'); A.render();
        });
      }
    });
  }
})();
