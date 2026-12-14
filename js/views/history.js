/* Vista: Historial de consultas */
(function () {
  'use strict';
  const SS = window.SS, U = SS.ui, St = SS.store, E = SS.engine, A = SS.app;
  const HF = { q: '', from: '', to: '', prov: '', carrier: '' };

  const modeLbl = (m, kind) => m === 'any' ? 'Indiferente' : (kind === 'p' ? SS.PICKUP_MODES : SS.DELIVERY_MODES)[m].short;

  A.views.historial = {
    render(el) {
      const p = St.profile();
      const provs = [...new Set(p.history.map((h) => h.destProvince))].sort();
      const cars = [...new Set(p.history.flatMap((h) => h.alts.map((a) => a.carrierName)))].sort();
      el.insertAdjacentHTML('beforeend',
        '<div class="pagehead"><div><h1>Historial de consultas</h1><p>' + p.history.length + ' búsquedas de ' + U.esc(p.name) + '. Se guardan en este navegador (almacenamiento local) y se conservan entre sesiones en este dispositivo.</p></div>' +
        '<div class="row"><button class="btn" id="hcsv">' + U.icon('copy') + 'Copiar CSV</button><button class="btn danger" id="hclear"' + (p.history.length ? '' : ' disabled') + '>' + U.icon('trash') + 'Borrar todo</button></div></div>' +
        '<div class="card filters">' +
        '<div class="field"><label for="hq">Buscar</label><input id="hq" type="search" placeholder="CP, municipio, transportista…" value="' + U.esc(HF.q) + '"></div>' +
        '<div class="field"><label for="hfrom">Desde</label><input id="hfrom" type="date" value="' + HF.from + '"></div>' +
        '<div class="field"><label for="hto">Hasta</label><input id="hto" type="date" value="' + HF.to + '"></div>' +
        '<div class="field"><label for="hprov">Destino</label><select id="hprov"><option value="">Todas las provincias</option>' + provs.map((x) => '<option' + (HF.prov === x ? ' selected' : '') + '>' + U.esc(x) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="hcar">Transportista</label><select id="hcar"><option value="">Todos</option>' + cars.map((x) => '<option' + (HF.carrier === x ? ' selected' : '') + '>' + U.esc(x) + '</option>').join('') + '</select><span class="hint">Recomendado o elegido</span></div>' +
        '</div><div class="card pad0" id="hlist"></div>' + A.simNote());

      function list() {
        const q = HF.q.trim().toLowerCase();
        return p.history.filter((h) => {
          const day = h.date.slice(0, 10);
          const sel = h.selected && h.alts.find((a) => a.id === h.selected);
          const hay = [h.originLabel, h.destLabel, h.destProvince, h.recommended && h.recommended.carrierName, sel && sel.carrierName].join(' ').toLowerCase();
          return (!q || hay.indexOf(q) !== -1) && (!HF.from || day >= HF.from) && (!HF.to || day <= HF.to) && (!HF.prov || h.destProvince === HF.prov) &&
            (!HF.carrier || (h.recommended && h.recommended.carrierName === HF.carrier) || (sel && sel.carrierName === HF.carrier));
        });
      }
      function draw() {
        const rows = list();
        el.querySelector('#hlist').innerHTML = rows.length ? '<div class="scroll"><table class="t stack-t"><thead><tr><th>Fecha</th><th>Ruta</th><th>Paquete</th><th>Modalidades</th><th>Recomendación</th><th>Elegida</th><th class="r">Acciones</th></tr></thead><tbody>' +
          rows.map((h) => {
            const sel = h.selected && h.alts.find((a) => a.id === h.selected);
            return '<tr><td data-l="Fecha" class="small">' + U.dateTime(h.date) + (h.demo ? '<br><span class="tiny muted">precargada</span>' : '') + '</td>' +
              '<td data-l="Ruta"><b>' + U.esc(h.originLabel) + '</b><br>→ ' + U.esc(h.destLabel) + '<br><span class="tiny muted">' + SS.ZONES[h.zone].label + '</span></td>' +
              '<td data-l="Paquete" class="small">' + h.input.n + ' × ' + U.num(h.input.kg) + ' kg<br><span class="muted">' + h.input.L + '×' + h.input.W + '×' + h.input.H + ' cm · ' + U.eur(h.input.value) + '</span></td>' +
              '<td data-l="Modalidades" class="small">' + modeLbl(h.input.pickup, 'p') + '<br><span class="muted">' + modeLbl(h.input.delivery, 'd') + '</span></td>' +
              '<td data-l="Recomendación">' + (h.recommended ? '<b>' + U.esc(h.recommended.carrierName) + '</b> <span class="num">' + U.eur(h.recommended.price) + '</span><br><span class="tiny muted">' + U.esc(h.recommended.service) + ' · ' + U.num(h.recommended.score, 1) + ' pts</span>' : '<span class="muted">Sin opciones</span>') + '</td>' +
              '<td data-l="Elegida">' + (sel ? U.esc(sel.carrierName) + ' <span class="num">' + U.eur(sel.price) + '</span>' : '<span class="muted">—</span>') + '</td>' +
              '<td data-l="Acciones" class="r"><span class="row" style="justify-content:flex-end;flex-wrap:nowrap"><button class="ibtn" data-view="' + h.id + '" title="Ver resultados guardados" aria-label="Ver resultados guardados">' + U.icon('results') + '</button>' +
              '<button class="ibtn" data-rep="' + h.id + '" title="Repetir búsqueda" aria-label="Repetir búsqueda">' + U.icon('repeat') + '</button>' +
              '<button class="ibtn" data-del="' + h.id + '" title="Eliminar" aria-label="Eliminar registro">' + U.icon('trash') + '</button></span></td></tr>';
          }).join('') + '</tbody></table></div>'
          : '<div class="empty">' + U.icon('history') + '<p>' + (p.history.length ? 'Ningún registro coincide con los filtros.' : 'El historial está vacío. Cada comparación se guarda aquí automáticamente.') + '</p>' + (p.history.length ? '' : '<a class="btn primary" href="#comparador">Nueva comparación</a>') + '</div>';
      }
      draw();
      const bindF = (id, k, ev) => el.querySelector(id).addEventListener(ev || 'input', (e) => { HF[k] = e.target.value; draw(); });
      bindF('#hq', 'q'); bindF('#hfrom', 'from', 'change'); bindF('#hto', 'to', 'change'); bindF('#hprov', 'prov', 'change'); bindF('#hcar', 'carrier', 'change');
      el.querySelector('#hlist').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.rep) A.repeat(b.dataset.rep);
        if (b.dataset.view) showRecord(p.history.find((h) => h.id === b.dataset.view));
        if (b.dataset.del) {
          U.confirm('Eliminar registro', 'Se eliminará esta búsqueda del historial y de las estadísticas.', 'Eliminar', () => {
            p.history = p.history.filter((h) => h.id !== b.dataset.del); St.save(); U.toast('Registro eliminado'); A.render();
          }, true);
        }
      });
      el.querySelector('#hclear').addEventListener('click', () => U.confirm('Borrar todo el historial', 'Se eliminarán las ' + p.history.length + ' búsquedas de este perfil. Esta acción no se puede deshacer, aunque puedes restaurar los datos de demostración desde Configuración.', 'Borrar todo', () => {
        p.history = []; St.save(); U.toast('Historial vaciado'); A.render();
      }, true));
      el.querySelector('#hcsv').addEventListener('click', () => {
        const rows = [['id', 'fecha', 'perfil', 'origen', 'destino', 'zona', 'bultos', 'peso_kg', 'largo', 'ancho', 'alto', 'valor_eur', 'recogida', 'entrega', 'alternativas', 'recomendado', 'servicio', 'precio_eur', 'puntuacion', 'elegido']]
          .concat(list().map((h) => { const s = h.selected && h.alts.find((a) => a.id === h.selected); return [h.id, h.date, h.profileType, h.originLabel, h.destLabel, h.zone, h.input.n, h.input.kg, h.input.L, h.input.W, h.input.H, h.input.value, h.input.pickup, h.input.delivery, h.count, h.recommended ? h.recommended.carrierName : '', h.recommended ? h.recommended.service : '', h.recommended ? h.recommended.price : '', h.recommended ? h.recommended.score : '', s ? s.carrierName + ' ' + s.service : '']; }));
        U.copy(E.toCsv(rows), 'Historial copiado en formato CSV');
      });

      function showRecord(h) {
        if (!h) return;
        const w = h.input.weights;
        U.modal({
          title: h.originLabel + ' → ' + h.destLabel,
          html: '<p class="small muted">' + U.dateTime(h.date) + ' · ' + SS.ZONES[h.zone].label + ' · ' + h.input.n + ' × ' + U.num(h.input.kg) + ' kg · ' + h.input.L + '×' + h.input.W + '×' + h.input.H + ' cm · valor ' + U.eur(h.input.value) + '</p>' +
            '<p class="small"><b>Preferencias:</b> ' + SS.CRITERIA_KEYS.map((k) => SS.CRITERIA[k].label + ' ' + SS.PRIORITY_LEVELS[w[k]].label.toLowerCase()).join(' · ') + '</p>' +
            (h.explanation ? '<div class="why"><h3>' + U.icon('info') + '¿Por qué se recomendó?</h3><p class="small">' + U.esc(h.explanation) + '</p></div>' : '') +
            '<div class="scroll"><table class="t"><thead><tr><th>Transportista</th><th>Modalidad</th><th class="r">Precio</th><th class="r">Plazo</th><th class="r">En plazo</th><th class="r">Puntos</th></tr></thead><tbody>' +
            h.alts.slice(0, 15).map((a) => '<tr' + (a.id === h.selected ? ' style="background:var(--blue-soft)"' : '') + '><td><b>' + U.esc(a.carrierName) + '</b><br><span class="tiny muted">' + U.esc(a.service) + (a.id === h.selected ? ' · elegida' : '') + (a.source === 'negotiated' ? ' · negociada' : '') + '</span></td><td class="small">' + SS.PICKUP_MODES[a.pickup].short + ' → ' + SS.DELIVERY_MODES[a.delivery].short + '</td><td class="r">' + U.eur(a.price) + '</td><td class="r">' + a.days + ' d</td><td class="r">' + U.pct(a.onTime) + '</td><td class="r">' + U.num(a.score, 1) + '</td></tr>').join('') +
            '</tbody></table></div><p class="tiny muted">Instantánea guardada en el momento de la consulta (15 mejores de ' + h.count + '). Si los datos o tarifas han cambiado, al repetirla puede variar.</p>',
          actions: '<button class="btn ghost" data-close>Cerrar</button><button class="btn primary" id="mrep">' + U.icon('repeat') + 'Repetir con datos actuales</button>',
          onOpen: (host, close) => host.querySelector('#mrep').addEventListener('click', () => { close(); A.repeat(h.id); })
        });
      }
    }
  };
})();
