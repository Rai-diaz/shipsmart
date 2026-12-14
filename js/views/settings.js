/* Vistas: Configuración y Puntos de depósito */
(function () {
  'use strict';
  const SS = window.SS, U = SS.ui, St = SS.store, E = SS.engine, A = SS.app;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  A.views.configuracion = {
    render(el) {
      const p = St.profile();
      const pr = p.prefs;
      el.insertAdjacentHTML('beforeend', '<div class="pagehead"><div><h1>Configuración</h1><p>Ajustes del perfil «' + U.esc(p.name) + '». Se guardan en este navegador.</p></div></div>' +
        '<section class="grid g2">' +
        '<form class="card stack" id="fprof" novalidate><h2>Perfil</h2>' +
          '<div class="fgrid"><div class="field"><label for="pn">Nombre visible</label><input id="pn" type="text" value="' + U.esc(p.name) + '"></div>' +
          '<div class="field"><label for="pt">Tipo de usuario</label><input id="pt" type="text" readonly value="' + (p.type === 'empresa' ? 'Empresa / autónomo' : 'Particular') + '"><span class="hint">Cambia de perfil desde el selector lateral.</span></div></div>' +
          '<h3>Origen habitual</h3><div class="fgrid"><div class="field"><label for="po">Código postal</label><input id="po" type="text" inputmode="numeric" maxlength="5" value="' + U.esc(p.origin.cp) + '"><span class="err" id="poerr"></span></div>' +
          '<div class="field"><label for="pc">Municipio</label><input id="pc" type="text" value="' + U.esc(p.origin.city) + '"></div></div>' +
          '<div class="row"><button class="btn primary" type="submit">' + U.icon('check') + 'Guardar perfil</button></div></form>' +
        '<div class="card stack"><h2>Preferencias de comparación por defecto</h2><p class="small muted">Se usan al abrir un formulario nuevo. Puedes cambiarlas en cada comparación.</p>' +
          '<div class="seg" id="ppres">' + Object.keys(SS.PRESETS).map((k) => '<button type="button" data-p="' + k + '" aria-pressed="' + (pr.preset === k) + '">' + SS.PRESETS[k].label + '</button>').join('') + '</div>' +
          '<div id="pw"></div>' +
          '<div class="fgrid"><div class="field"><label for="dpk">Recogida preferida</label><select id="dpk"><option value="any">Indiferente</option>' + Object.keys(SS.PICKUP_MODES).map((m) => '<option value="' + m + '"' + (pr.pickup === m ? ' selected' : '') + '>' + SS.PICKUP_MODES[m].short + '</option>').join('') + '</select></div>' +
          '<div class="field"><label for="ddl">Entrega preferida</label><select id="ddl"><option value="any">Indiferente</option>' + Object.keys(SS.DELIVERY_MODES).map((m) => '<option value="' + m + '"' + (pr.delivery === m ? ' selected' : '') + '>' + SS.DELIVERY_MODES[m].short + '</option>').join('') + '</select></div></div></div>' +
        '</section>' +
        '<section class="card stack"><div class="row between"><div><h2>Transportistas en la comparación</h2><p class="small muted">Desactiva los que no quieras comparar (por ejemplo, si no operan con tu empresa).</p></div>' + (p.type === 'empresa' ? '<a class="btn" href="#empresa">' + U.icon('building') + 'Tarifas y suplementos</a>' : '') + '</div>' +
          '<div class="grid g3">' + SS.CARRIERS.concat(p.customCarriers).map((c) => {
            const svcs = SS.SERVICES.concat(p.customServices).filter((s) => s.carrier === c.id);
            return '<label class="check card" style="padding:12px 14px"><input type="checkbox" data-car="' + c.id + '"' + (p.disabledCarriers.indexOf(c.id) === -1 ? ' checked' : '') + '>' + U.carrierBadge(c, 'sm') + '<span>' + U.esc(c.name) + '<br><span class="tiny muted">' + svcs.map((s) => U.esc(s.name)).join(' · ') + '</span></span></label>';
          }).join('') + '</div></section>' +
        '<section class="card stack"><h2>Datos de la demo</h2>' +
          '<p class="small">' + (St.persistent() ? 'Persistencia activa: historial, tarifas y ajustes se guardan en el almacenamiento local de este navegador. No se envían a ningún servidor y no están disponibles en otros dispositivos.' : 'El almacenamiento local no está disponible: los cambios se perderán al recargar.') + '</p>' +
          '<div class="row"><button class="btn" id="dexp">' + U.icon('copy') + 'Copiar copia de seguridad (JSON)</button><button class="btn" id="dimp">' + U.icon('upload') + 'Restaurar copia</button><button class="btn danger" id="dreset">' + U.icon('repeat') + 'Restablecer datos de demostración</button></div></section>' +
        A.simNote());

      function drawW() {
        const applicable = { price: true, time: true, reliability: true, insurance: true, comfort: true, eco: true };
        const w = E.normalizeWeights(pr.weights, applicable);
        el.querySelector('#pw').innerHTML = SS.CRITERIA_KEYS.map((k) => '<div class="prefrow"><span class="lab">' + SS.CRITERIA[k].label + '</span><div class="seg">' + SS.PRIORITY_LEVELS.map((l) => '<button type="button" data-w="' + k + '" data-v="' + l.v + '" aria-pressed="' + (pr.weights[k] === l.v) + '">' + l.label + '</button>').join('') + '</div><span class="w">' + Math.round(w[k] * 100) + ' %</span></div>').join('');
        el.querySelectorAll('#pw [data-w]').forEach((b) => b.addEventListener('click', () => { pr.weights[b.dataset.w] = +b.dataset.v; pr.preset = 'personalizado'; el.querySelectorAll('#ppres [data-p]').forEach((x) => x.setAttribute('aria-pressed', 'false')); St.save(); drawW(); }));
      }
      drawW();
      el.querySelectorAll('#ppres [data-p]').forEach((b) => b.addEventListener('click', () => {
        pr.preset = b.dataset.p; pr.weights = clone(SS.PRESETS[b.dataset.p].w); St.save();
        el.querySelectorAll('#ppres [data-p]').forEach((x) => x.setAttribute('aria-pressed', x === b)); drawW(); U.toast('Preferencias guardadas');
      }));
      el.querySelector('#dpk').addEventListener('change', (e) => { pr.pickup = e.target.value; St.save(); U.toast('Preferencia guardada'); });
      el.querySelector('#ddl').addEventListener('change', (e) => { pr.delivery = e.target.value; St.save(); U.toast('Preferencia guardada'); });
      el.querySelector('#fprof').addEventListener('submit', (e) => {
        e.preventDefault();
        const cp = el.querySelector('#po').value.trim(), err = E.validatePostal(cp);
        el.querySelector('#poerr').textContent = err || '';
        const name = el.querySelector('#pn').value.trim();
        if (err || !name) { if (!name) U.toast('El nombre no puede estar vacío', 'error'); return; }
        p.name = name; p.origin.cp = cp; p.origin.city = el.querySelector('#pc').value.trim(); A.draft = null;
        St.save(); U.toast('Perfil guardado'); A.render();
      });
      el.querySelectorAll('[data-car]').forEach((c) => c.addEventListener('change', () => {
        const id = c.dataset.car;
        p.disabledCarriers = p.disabledCarriers.filter((x) => x !== id);
        if (!c.checked) p.disabledCarriers.push(id);
        if (p.disabledCarriers.length >= SS.CARRIERS.length + p.customCarriers.length) { c.checked = true; p.disabledCarriers = p.disabledCarriers.filter((x) => x !== id); U.toast('Debe quedar al menos un transportista activo', 'error'); return; }
        St.save(); A.result = null; U.toast(c.checked ? 'Transportista activado' : 'Transportista desactivado');
      }));
      el.querySelector('#dexp').addEventListener('click', () => U.copy(JSON.stringify(St.state), 'Copia de seguridad copiada'));
      el.querySelector('#dimp').addEventListener('click', () => U.modal({
        title: 'Restaurar copia de seguridad', html: '<p class="small muted">Pega el JSON copiado previamente desde esta pantalla. Sustituirá los datos actuales.</p><textarea id="bk" class="copyarea" rows="8"></textarea><p class="err small" id="bkerr" style="color:var(--red-ink)"></p>',
        actions: '<button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="bkok">Restaurar</button>',
        onOpen(host, close) {
          host.querySelector('#bkok').addEventListener('click', () => {
            try {
              const s = JSON.parse(host.querySelector('#bk').value);
              if (!s || s.version !== 1 || !s.profiles || !s.profiles['p-part'] || !s.profiles['p-emp']) throw new Error('formato');
              St.state = s; St.save(); A.result = null; A.draft = null; close(); U.toast('Datos restaurados'); A.render();
            } catch (e) { host.querySelector('#bkerr').textContent = 'El texto no es una copia válida de SHIPSMART.'; }
          });
        }
      }));
      el.querySelector('#dreset').addEventListener('click', () => U.confirm('Restablecer la demo', 'Se borrarán el historial, las tarifas y los ajustes de ambos perfiles y se cargarán de nuevo los datos de demostración.', 'Restablecer', () => {
        St.reset(); A.result = null; A.draft = null; A.draftStep = 0; U.toast('Datos de demostración restaurados'); A.render();
      }, true));
    }
  };

  /* ---------- Puntos de depósito (mapa esquemático) ---------- */
  const PV = { cp: null, type: 'all', carrier: 'all', sel: null };
  const SHAPE = { point: 'Punto de conveniencia', locker: 'Locker', office: 'Oficina' };
  A.views.puntos = {
    render(el) {
      const p = St.profile(), ctx = St.ctx(p);
      if (!PV.cp) PV.cp = p.origin.cp;
      const err = E.validatePostal(PV.cp);
      const all = err ? [] : E.pointsFor(PV.cp, ctx);
      const pts = all.filter((x) => (PV.type === 'all' || x.type === PV.type) && (PV.carrier === 'all' || x.carrier === PV.carrier));
      const cars = SS.CARRIERS.concat(p.customCarriers).filter((c) => all.some((x) => x.carrier === c.id));
      el.insertAdjacentHTML('beforeend', '<div class="pagehead"><div><h1>Puntos de depósito</h1><p>Plano esquemático de los puntos, lockers y oficinas alrededor de tu código postal de origen. La distancia al punto más cercano reduce la puntuación de comodidad cuando eliges depositar el paquete.</p></div></div>' +
        '<div class="banner">' + U.icon('alert') + '<span>Ubicaciones simuladas generadas para la demo a partir del código postal. No corresponden a establecimientos reales ni se ha verificado que estén operativos.</span></div>' +
        '<div class="card filters"><div class="field"><label for="mcp">Código postal de origen</label><input id="mcp" type="text" inputmode="numeric" maxlength="5" value="' + U.esc(PV.cp) + '">' + (err ? '<span class="err">' + U.esc(err) + '</span>' : '') + '</div>' +
        '<div class="field"><label for="mty">Tipo</label><select id="mty"><option value="all">Todos</option>' + Object.keys(SHAPE).map((k) => '<option value="' + k + '"' + (PV.type === k ? ' selected' : '') + '>' + SHAPE[k] + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="mca">Transportista</label><select id="mca"><option value="all">Todos</option>' + cars.map((c) => '<option value="' + c.id + '"' + (PV.carrier === c.id ? ' selected' : '') + '>' + U.esc(c.name) + '</option>').join('') + '</select></div></div>' +
        '<section class="mapwrap"><div class="card" style="padding:10px"><div class="radar"><svg id="radar" role="img" aria-label="Plano de puntos de depósito simulados alrededor del origen"></svg></div>' +
        '<p class="tiny muted" style="padding:8px 6px 0">Anillos cada 1 km · ● punto de conveniencia · ■ locker · ◆ oficina</p></div>' +
        '<div class="card stack"><h3>' + pts.length + ' ubicaciones</h3><ul class="clean plist" id="plist">' + (pts.length ? pts.map((x) => {
          const c = E.carrierById(x.carrier, ctx);
          return '<li data-pid="' + x.id + '" aria-selected="' + (PV.sel === x.id) + '" tabindex="0">' + U.carrierBadge(c, 'sm') + '<span style="flex:1"><b>' + U.esc(x.name) + '</b><br><span class="tiny muted">' + SHAPE[x.type] + ' · ' + U.esc(c.name) + ' · ' + U.esc(x.hours) + '</span></span><span class="num small">' + U.num(x.distKm, 1) + ' km</span></li>';
        }).join('') : '<li class="muted">Sin ubicaciones con estos filtros.</li>') + '</ul></div></section>' + A.simNote());

      A.draw(el.querySelector('#radar'), (W, H) => {
        const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 18, k = R / 4.2;
        let s = '';
        for (let r = 1; r <= 4; r++) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * k) + '" fill="none" stroke="var(--line)" stroke-width="1.5"/><text x="' + (cx + r * k * 0.707 + 4) + '" y="' + (cy - r * k * 0.707 - 4) + '" font-size="11" fill="var(--muted)">' + r + ' km</text>';
        pts.forEach((x) => {
          const c = E.carrierById(x.carrier, ctx), a = x.bearing * Math.PI / 180;
          const px = cx + Math.sin(a) * x.distKm * k, py = cy - Math.cos(a) * x.distKm * k, sel = PV.sel === x.id, z = sel ? 10 : 7;
          const st = 'fill="' + c.color + '" stroke="var(--card)" stroke-width="2"';
          s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + px + '" y2="' + py + '" stroke="' + c.color + '" stroke-width="' + (sel ? 3 : 0) + '"/>';
          s += x.type === 'locker' ? '<rect x="' + (px - z) + '" y="' + (py - z) + '" width="' + 2 * z + '" height="' + 2 * z + '" rx="2" ' + st + '/>'
            : x.type === 'office' ? '<path d="M' + px + ' ' + (py - z - 2) + 'L' + (px + z + 2) + ' ' + py + 'L' + px + ' ' + (py + z + 2) + 'L' + (px - z - 2) + ' ' + py + 'Z" ' + st + '/>'
            : '<circle cx="' + px + '" cy="' + py + '" r="' + z + '" ' + st + '/>';
          if (sel) s += '<text x="' + px + '" y="' + (py - 16) + '" text-anchor="middle" font-size="12" font-weight="800" fill="var(--ink)">' + U.esc(c.name) + ' · ' + U.num(x.distKm, 1) + ' km</text>';
        });
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="11" fill="var(--card)" stroke="var(--ink)" stroke-width="5"/><text x="' + cx + '" y="' + (cy + 28) + '" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ink)">' + U.esc(PV.cp) + '</text>';
        return s;
      });
      el.querySelector('#mcp').addEventListener('change', (e) => { PV.cp = e.target.value.trim(); PV.sel = null; A.render(); });
      el.querySelector('#mty').addEventListener('change', (e) => { PV.type = e.target.value; A.render(true); });
      el.querySelector('#mca').addEventListener('change', (e) => { PV.carrier = e.target.value; A.render(true); });
      const choose = (li) => { PV.sel = PV.sel === li.dataset.pid ? null : li.dataset.pid; A.render(true); };
      el.querySelectorAll('[data-pid]').forEach((li) => { li.addEventListener('click', () => choose(li)); li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(li); } }); });
    }
  };
})();
