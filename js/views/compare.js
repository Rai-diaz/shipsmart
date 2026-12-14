/* Vista: Comparador (formulario por pasos) */
(function () {
  'use strict';
  const SS = window.SS, U = SS.ui, St = SS.store, E = SS.engine, A = SS.app;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const STEPS = ['Ruta', 'Paquete', 'Recogida y entrega', 'Preferencias'];
  const STEP_OF = { originCp: 0, destCp: 0, kg: 1, L: 1, W: 1, H: 1, n: 1, value: 1, goods: 1 };

  A.defaultDraft = function () {
    const p = St.profile();
    return {
      origin: clone(p.origin), dest: { country: 'ES', cp: '', city: '', address: '' },
      kg: 2, L: 30, W: 20, H: 15, n: 1, value: 50, goods: 'ropa', fragile: false, extraIns: false, notes: '',
      pickup: p.prefs.pickup, delivery: p.prefs.delivery, preset: p.prefs.preset, weights: clone(p.prefs.weights)
    };
  };

  A.runAndSave = function (input, opts) {
    const p = St.profile();
    const res = E.run(input, St.ctx(p));
    if (!opts || opts.save !== false) {
      const rec = St.recordRun(p, input, res);
      res.recordId = rec.id;
    }
    p.lastInput = clone(input);
    St.save();
    A.result = res;
    return res;
  };

  A.repeat = function (id) {
    const r = St.profile().history.find((h) => h.id === id);
    if (!r) return;
    A.runAndSave(clone(r.input));
    U.toast('Búsqueda repetida con los datos actuales');
    A.go('resultados');
  };

  A.views.comparador = {
    render(el) {
      if (!A.draft) { A.draft = St.profile().lastInput ? clone(St.profile().lastInput) : A.defaultDraft(); A.draftStep = 0; }
      if (A.draftStep == null) A.draftStep = 0;
      const d = A.draft;
      let errors = {};
      el.insertAdjacentHTML('beforeend',
        '<div class="pagehead"><div><h1>Comparador de envíos</h1><p>Introduce la ruta y el paquete, elige cómo entregarlo y recogerlo y ajusta tus prioridades. Puedes volver a cualquier paso.</p></div>' +
        '<button class="btn ghost" id="resetf">' + U.icon('repeat') + 'Vaciar formulario</button></div>' +
        '<nav class="steps" aria-label="Pasos" id="steps"></nav>' +
        '<div class="cmp"><form class="card stack" id="cform" novalidate><div id="stepbody" class="stack"></div>' +
        '<div class="formnav"><button type="button" class="btn" id="prev">Anterior</button>' +
        '<span class="row"><button type="button" class="btn" id="next">Siguiente' + U.icon('chevron') + '</button>' +
        '<button type="submit" class="btn primary" id="go">' + U.icon('compare') + 'Comparar opciones</button></span></div></form>' +
        '<aside class="card summary" id="summary" aria-live="polite"></aside></div>' + A.simNote());

      const body = el.querySelector('#stepbody');
      const fieldErr = (k) => errors[k] ? '<span class="err" id="e-' + k + '">' + U.esc(errors[k]) + '</span>' : '';
      const inv = (k) => errors[k] ? ' invalid' : '';
      const loc = (side, t) => {
        const o = d[side], prov = E.provinceOf(o.cp), k = side + 'Cp';
        return '<fieldset class="stack" style="border:0;padding:0;margin:0"><legend class="flabel" style="font-size:17px;margin-bottom:10px">' + t + '</legend><div class="fgrid">' +
          '<div class="field"><label for="' + side + '-c">País</label><select id="' + side + '-c" data-k="' + side + '.country">' + SS.COUNTRIES.map((c) => '<option value="' + c.code + '"' + (c.active ? '' : ' disabled') + (o.country === c.code ? ' selected' : '') + '>' + c.name + '</option>').join('') + '</select></div>' +
          '<div class="field' + inv(k) + '"><label for="' + side + '-cp">Código postal</label><input id="' + side + '-cp" type="text" inputmode="numeric" maxlength="5" autocomplete="off" data-k="' + side + '.cp" value="' + U.esc(o.cp) + '"' + (errors[k] ? ' aria-invalid="true" aria-describedby="e-' + k + '"' : '') + '>' + fieldErr(k) + '</div>' +
          '<div class="field"><label for="' + side + '-m">Municipio</label><input id="' + side + '-m" type="text" data-k="' + side + '.city" value="' + U.esc(o.city) + '" placeholder="Opcional"></div>' +
          '<div class="field"><label for="' + side + '-p">Provincia</label><input id="' + side + '-p" type="text" readonly value="' + U.esc(prov ? prov.name : '') + '" placeholder="Se deduce del CP"><span class="hint">Deducida del código postal; no se valida la dirección.</span></div>' +
          '</div><div class="field"><label for="' + side + '-a">Dirección <span class="muted">(opcional en la simulación)</span></label><input id="' + side + '-a" type="text" data-k="' + side + '.address" value="' + U.esc(o.address) + '"></div></fieldset>';
      };
      const numf = (k, label, unit, step, hint) => '<div class="field' + inv(k) + '"><label for="f-' + k + '">' + label + (unit ? ' <span class="muted">(' + unit + ')</span>' : '') + '</label><input id="f-' + k + '" type="number" inputmode="decimal" step="' + (step || 1) + '" min="0" data-k="' + k + '" value="' + U.esc(d[k]) + '"' + (errors[k] ? ' aria-invalid="true"' : '') + '>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + fieldErr(k) + '</div>';

      const modeCards = (kind) => {
        const modes = kind === 'pickup' ? SS.PICKUP_MODES : SS.DELIVERY_MODES;
        const svcs = E.servicesFor(St.ctx());
        const icons = { home: 'home', point: 'store', locker: 'locker', office: 'building', any: 'grid' };
        const opts = [['any', 'Indiferente', 'Compara todas las modalidades disponibles']].concat(Object.keys(modes).map((m) => [m, modes[m].label, svcs.filter((s) => s[kind][m] != null).length + ' de ' + svcs.length + ' servicios']));
        return '<div class="modegrid" role="group" aria-label="' + (kind === 'pickup' ? 'Recogida o depósito' : 'Entrega') + '">' + opts.map((o) => '<button type="button" class="mode" data-mode="' + kind + '" data-v="' + o[0] + '" aria-pressed="' + (d[kind] === o[0]) + '">' + U.icon(icons[o[0]]) + o[1] + '<small>' + o[2] + '</small></button>').join('') + '</div>';
      };

      const prefs = () => {
        const applicable = { price: true, time: true, reliability: true, insurance: +d.value > 0, comfort: true, eco: true };
        const w = E.normalizeWeights(d.weights, applicable);
        const icons = { price: 'euro', time: 'clock', reliability: 'target', insurance: 'shield', comfort: 'user', eco: 'leaf' };
        return '<div class="stack"><span class="flabel">Perfiles rápidos</span><div class="seg">' + Object.keys(SS.PRESETS).map((k) => '<button type="button" data-preset="' + k + '" aria-pressed="' + (d.preset === k) + '">' + SS.PRESETS[k].label + '</button>').join('') + '</div></div>' +
          '<div><span class="flabel">Importancia de cada criterio</span><p class="hint muted small">Los niveles se transforman en pesos que suman 100 %. ' + (applicable.insurance ? '' : 'El seguro no se tiene en cuenta porque el valor declarado es 0.') + '</p>' +
          SS.CRITERIA_KEYS.map((k) => '<div class="prefrow"><span class="lab">' + U.icon(icons[k]) + SS.CRITERIA[k].label + '</span><div class="seg" role="group" aria-label="Prioridad de ' + SS.CRITERIA[k].label + '">' +
            SS.PRIORITY_LEVELS.map((l) => '<button type="button" data-w="' + k + '" data-v="' + l.v + '" aria-pressed="' + (+d.weights[k] === l.v) + '"' + (!applicable[k] ? ' disabled' : '') + '>' + l.label + '</button>').join('') +
            '</div><span class="w">' + Math.round(w[k] * 100) + ' %</span></div>').join('') + '</div>';
      };

      function renderStep() {
        el.querySelector('#steps').innerHTML = STEPS.map((s, i) => '<button type="button" data-step="' + i + '" class="' + (i < A.draftStep ? 'done' : '') + '"' + (i === A.draftStep ? ' aria-current="step"' : '') + '><span class="dot">' + (i < A.draftStep ? '✓' : i + 1) + '</span>' + s + '</button>').join('');
        let h = '';
        if (A.draftStep === 0) h = loc('origin', 'Origen') + '<hr style="border:0;border-top:1px solid var(--line);margin:4px 0">' + loc('dest', 'Destino') +
          '<p class="tiny muted">Mercado inicial: España. La estructura admite otros países, que aparecen como «próximamente».</p>';
        if (A.draftStep === 1) h = '<h2>Datos del paquete</h2><div class="fgrid">' + numf('kg', 'Peso real por bulto', 'kg', 0.1) + numf('L', 'Largo', 'cm') + numf('W', 'Ancho', 'cm') + numf('H', 'Alto', 'cm') + '</div>' +
          '<div class="fgrid">' + numf('n', 'Número de bultos', '', 1, 'Bultos idénticos') + numf('value', 'Valor declarado total', '€', 1) +
          '<div class="field' + inv('goods') + '"><label for="f-goods">Tipo de mercancía</label><select id="f-goods" data-k="goods">' + SS.GOODS.map((g) => '<option value="' + g.id + '"' + (d.goods === g.id ? ' selected' : '') + '>' + g.label + '</option>').join('') + '</select><span class="hint">No se admiten mercancías peligrosas ni prohibidas.</span>' + fieldErr('goods') + '</div></div>' +
          '<div class="row"><label class="check"><input type="checkbox" data-k="fragile"' + (d.fragile ? ' checked' : '') + '>Contenido frágil</label>' +
          '<label class="check"><input type="checkbox" data-k="extraIns"' + (d.extraIns ? ' checked' : '') + '>Contratar seguro adicional hasta el valor declarado</label></div>' +
          '<div class="field"><label for="f-notes">Observaciones <span class="muted">(opcional)</span></label><textarea id="f-notes" data-k="notes" rows="2">' + U.esc(d.notes) + '</textarea></div>';
        if (A.draftStep === 2) h = '<h2>Recogida o depósito</h2>' + modeCards('pickup') + '<h2 style="margin-top:8px">Entrega</h2>' + modeCards('delivery') +
          '<p class="tiny muted">Cada servicio solo ofrece las modalidades configuradas en el dataset simulado. Los que no ofrezcan la elegida aparecerán como no disponibles, con el motivo.</p>';
        if (A.draftStep === 3) h = '<h2>Tus prioridades</h2>' + prefs();
        body.innerHTML = h;
        el.querySelector('#prev').disabled = A.draftStep === 0;
        el.querySelector('#next').hidden = A.draftStep === STEPS.length - 1;
        bind();
        renderSummary();
      }

      function setVal(k, v) {
        if (k.indexOf('.') > 0) { const [a, b] = k.split('.'); d[a][b] = v; }
        else d[k] = v;
      }
      function bind() {
        body.querySelectorAll('[data-k]').forEach((inp) => {
          const ev = inp.type === 'checkbox' || inp.tagName === 'SELECT' ? 'change' : 'input';
          inp.addEventListener(ev, () => {
            let v = inp.type === 'checkbox' ? inp.checked : inp.value;
            if (inp.type === 'number') v = inp.value === '' ? '' : +inp.value;
            setVal(inp.dataset.k, v);
            if (/\.cp$/.test(inp.dataset.k)) {
              const side = inp.dataset.k.split('.')[0], prov = E.provinceOf(inp.value);
              body.querySelector('#' + side + '-p').value = prov ? prov.name : '';
            }
            if (inp.dataset.k === 'value' && A.draftStep === 3) renderStep();
            renderSummary();
          });
        });
        body.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { d[b.dataset.mode] = b.dataset.v; renderStep(); }));
        body.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => { d.preset = b.dataset.preset; d.weights = clone(SS.PRESETS[b.dataset.preset].w); renderStep(); }));
        body.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => { d.weights[b.dataset.w] = +b.dataset.v; d.preset = 'personalizado'; renderStep(); }));
      }

      function renderSummary() {
        const o = E.provinceOf(d.origin.cp), de = E.provinceOf(d.dest.cp);
        const zone = o && de ? E.zoneFor(d.origin.cp, d.dest.cp) : null;
        const okDims = +d.L > 0 && +d.W > 0 && +d.H > 0 && +d.kg > 0;
        let avail = '';
        const errs = E.validateShipment(d);
        if (!Object.keys(errs).length) {
          const res = E.buildAlternatives(d, St.ctx());
          const svcCount = new Set(res.available.map((a) => a.svc.id)).size;
          avail = '<p class="pill ' + (svcCount ? 'green' : 'red') + '" style="margin-top:12px">' + U.icon(svcCount ? 'check' : 'alert') + svcCount + ' servicios disponibles · ' + res.available.length + ' combinaciones</p>';
        }
        el.querySelector('#summary').innerHTML = '<h3>Resumen del envío</h3><dl>' +
          '<dt>Origen</dt><dd>' + (o ? U.esc(d.origin.cp + ' · ' + o.name) : '—') + '</dd>' +
          '<dt>Destino</dt><dd>' + (de ? U.esc(d.dest.cp + ' · ' + de.name) : '—') + '</dd>' +
          '<dt>Zona tarifaria</dt><dd>' + (zone ? SS.ZONES[zone].label : '—') + '</dd>' +
          '<dt>Bultos</dt><dd>' + (d.n || '—') + ' × ' + (d.kg ? U.num(d.kg) + ' kg' : '—') + '</dd>' +
          '<dt>Medidas</dt><dd>' + (okDims ? d.L + '×' + d.W + '×' + d.H + ' cm' : '—') + '</dd>' +
          '<dt>Recogida</dt><dd>' + (d.pickup === 'any' ? 'Indiferente' : SS.PICKUP_MODES[d.pickup].short) + '</dd>' +
          '<dt>Entrega</dt><dd>' + (d.delivery === 'any' ? 'Indiferente' : SS.DELIVERY_MODES[d.delivery].short) + '</dd></dl>' +
          (okDims ? '<p class="small" style="margin-top:14px;font-weight:700">Peso facturable por bulto según divisor</p><div class="wcalc">' + [4000, 5000, 6000].map((dv) => {
            const vol = E.volumetric(+d.L, +d.W, +d.H, dv), bill = E.billable(+d.kg, vol, 'max', 0.5);
            return '<div><b>' + U.num(bill) + ' kg</b><span>÷' + dv + ' · vol. ' + U.num(vol, 2) + '</span></div>';
          }).join('') + '</div><p class="tiny muted" style="margin-top:6px">Se factura el mayor entre peso real y volumétrico, redondeado a 0,5 kg. Cada servicio usa su propio divisor.</p>' : '') + avail;
      }

      function validate(stepOnly) {
        errors = E.validateShipment(d);
        const keys = Object.keys(errors).filter((k) => stepOnly == null || STEP_OF[k] === stepOnly);
        if (stepOnly != null) { const e2 = {}; keys.forEach((k) => { e2[k] = errors[k]; }); errors = e2; }
        return keys;
      }

      el.querySelector('#steps').addEventListener('click', (e) => {
        const b = e.target.closest('[data-step]');
        if (!b) return;
        errors = {}; A.draftStep = +b.dataset.step; renderStep();
      });
      el.querySelector('#prev').addEventListener('click', () => { errors = {}; A.draftStep = Math.max(0, A.draftStep - 1); renderStep(); });
      el.querySelector('#next').addEventListener('click', () => {
        if (validate(A.draftStep).length) { renderStep(); focusErr(); return; }
        errors = {}; A.draftStep++; renderStep();
      });
      el.querySelector('#resetf').addEventListener('click', () => { A.draft = A.defaultDraft(); Object.assign(d, A.draft); A.draft = d; errors = {}; A.draftStep = 0; renderStep(); U.toast('Formulario vaciado'); });
      function focusErr() { const f = body.querySelector('[aria-invalid=true]'); if (f) f.focus(); U.toast('Revisa los campos marcados', 'error'); }

      el.querySelector('#cform').addEventListener('submit', (e) => {
        e.preventDefault();
        const bad = validate();
        if (bad.length) { A.draftStep = Math.min.apply(null, bad.map((k) => STEP_OF[k])); renderStep(); focusErr(); return; }
        const btn = el.querySelector('#go');
        btn.disabled = true;
        btn.innerHTML = '<span class="spin" style="width:18px;height:18px;border-width:2px"></span>Calculando…';
        setTimeout(() => {
          const res = A.runAndSave(clone(d));
          if (!res.available.length) U.toast('Ningún servicio cubre este envío; revisa los motivos', 'error');
          A.go('resultados');
        }, 380);
      });
      renderStep();
    }
  };
})();
