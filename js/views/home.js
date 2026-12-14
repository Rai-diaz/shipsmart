/* Vista: Inicio */
(function () {
  'use strict';
  const SS = window.SS, U = SS.ui, St = SS.store, E = SS.engine, A = SS.app;

  A.views.inicio = {
    render(el) {
      const p = St.profile();
      const st = St.stats(p);
      const recent = p.history.slice(0, 4);
      el.insertAdjacentHTML('beforeend',
        '<section class="hero">' +
          '<div><span class="pill blue">' + U.icon('user') + U.esc(p.label) + '</span>' +
          '<h1 style="margin-top:14px">Elige el envío que más te conviene, no solo el más barato</h1>' +
          '<p class="lead">SHIPSMART compara 9 transportistas y 18 servicios simulados por precio, plazo, fiabilidad en tu zona de destino, seguro, comodidad y sostenibilidad, y te explica por qué recomienda cada opción.</p>' +
          '<form class="quick" id="qform" novalidate>' +
            '<div class="field"><label for="qo">CP origen</label><input id="qo" type="text" inputmode="numeric" maxlength="5" value="' + U.esc(p.origin.cp) + '"></div>' +
            '<div class="field"><label for="qd">CP destino</label><input id="qd" type="text" inputmode="numeric" maxlength="5" placeholder="28013"></div>' +
            '<div class="field"><label for="qk">Peso (kg)</label><input id="qk" type="number" min="0.1" step="0.1" value="2"></div>' +
            '<button class="btn primary" type="submit">' + U.icon('compare') + 'Comparar</button>' +
          '</form><p class="err tiny" id="qerr" role="alert" style="color:var(--red-ink);margin-top:6px"></p></div>' +
          '<div class="fig"><svg id="herosvg" role="img" aria-label="Varias líneas de transportistas convergen en el modelo de SHIPSMART y salen como una única ruta recomendada"></svg></div>' +
        '</section>' +
        '<section class="grid g4">' +
          kpi('history', st.count, 'Consultas guardadas') +
          kpi('euro', U.eur(st.spend), 'Gasto estimado de las opciones elegidas') +
          kpi('tag', U.eur(p.type === 'empresa' ? st.savingNeg : st.savingAvg), p.type === 'empresa' ? 'Ahorro por tarifas negociadas' : 'Ahorro frente al precio medio') +
          kpi('truck', U.esc(st.topCarrier || '—'), 'Transportista más elegido') +
        '</section>' +
        '<section class="grid g2">' +
          '<div class="card stack"><div class="row between"><h2>Últimas búsquedas</h2><a class="btn sm ghost" href="#historial">Ver historial' + U.icon('chevron') + '</a></div>' +
          (recent.length ? '<ul class="clean">' + recent.map((r) => '<li class="row between" style="padding:10px 0;border-bottom:1px solid var(--line)">' +
            '<span><b>' + U.esc(r.originLabel.split(' ')[0]) + ' → ' + U.esc(r.destLabel) + '</b><br><span class="tiny muted">' + U.dateTime(r.date) + ' · ' + U.num(r.input.kg) + ' kg · ' + SS.ZONES[r.zone].label + '</span></span>' +
            '<span class="row">' + (r.recommended ? '<span class="pill blue">' + U.esc(r.recommended.carrierName) + ' · <span class="num">' + U.eur(r.recommended.price) + '</span></span>' : '') +
            '<button class="btn sm" data-rep="' + r.id + '" aria-label="Repetir búsqueda">' + U.icon('repeat') + '</button></span></li>').join('') + '</ul>'
            : '<div class="empty">' + U.icon('history') + '<p>Todavía no hay búsquedas guardadas.</p></div>') +
          '</div>' +
          '<div class="card stack"><h2>Qué tiene en cuenta</h2>' +
          feat('euro', 'Tarifas por tramos y desglose', 'Peso real frente a volumétrico con divisor propio de cada servicio, suplementos sin duplicar e IVA indicado.') +
          feat('target', 'Fiabilidad territorial', 'Entregas en plazo, retrasos e incidencias por código postal, provincia o región, con aviso cuando se usa un dato más general.') +
          feat('star', 'Recomendación explicable', 'Modelo multicriterio ponderado con tus prioridades; cada recomendación muestra la contribución de cada criterio.') +
          (p.type === 'empresa' ? feat('building', 'Tarifas negociadas', 'Se aplican automáticamente cuando el servicio, la zona y la vigencia coinciden.') : feat('leaf', 'Sostenibilidad', 'Estimación orientativa de emisiones según trayecto y modalidad de entrega.')) +
          '<div class="row"><a class="btn primary" href="#comparador">' + U.icon('compare') + 'Nueva comparación</a>' +
          (p.type === 'empresa' ? '<a class="btn" href="#empresa">' + U.icon('building') + 'Panel empresarial</a>' : '<a class="btn" href="#info">' + U.icon('info') + 'Cómo funciona</a>') + '</div></div>' +
        '</section>' + A.simNote());

      A.draw(el.querySelector('#herosvg'), A.heroSvg);
      el.querySelector('#qform').addEventListener('submit', (e) => {
        e.preventDefault();
        const o = el.querySelector('#qo').value.trim(), d = el.querySelector('#qd').value.trim(), k = el.querySelector('#qk').value;
        const err = E.validatePostal(o) || E.validatePostal(d) || (!(+k > 0 && +k <= 70) ? 'Indica un peso entre 0,1 y 70 kg.' : null);
        el.querySelector('#qerr').textContent = err ? err : '';
        if (err) return;
        A.draft = A.defaultDraft();
        A.draft.origin.cp = o; A.draft.origin.city = o === p.origin.cp ? p.origin.city : '';
        A.draft.dest.cp = d; A.draft.dest.city = '';
        A.draft.kg = +k;
        A.draftStep = 1;
        A.go('comparador');
      });
      el.querySelectorAll('[data-rep]').forEach((b) => b.addEventListener('click', () => A.repeat(b.dataset.rep)));
    }
  };
  function kpi(icon, v, l) { return '<div class="card kpi">' + U.icon(icon) + '<span class="v">' + v + '</span><span class="l">' + l + '</span></div>'; }
  function feat(icon, t, d) { return '<div class="feat">' + U.icon(icon) + '<span><b>' + t + '</b><span class="small muted">' + d + '</span></span></div>'; }
})();
