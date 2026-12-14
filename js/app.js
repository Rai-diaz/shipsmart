/* SHIPSMART · app.js — arranque, navegación, perfiles e ilustraciones */
(function () {
  'use strict';
  const SS = window.SS, U = SS.ui, St = SS.store, E = SS.engine;
  const A = SS.app = { result: null, draft: null, views: {} };

  const NAV = [
    { id: 'inicio', label: 'Inicio', icon: 'home' },
    { id: 'comparador', label: 'Comparador', icon: 'compare' },
    { id: 'resultados', label: 'Resultados', icon: 'results' },
    { id: 'historial', label: 'Historial', icon: 'history' },
    { id: 'empresa', label: 'Panel empresarial', icon: 'building', biz: true },
    { id: 'puntos', label: 'Puntos de depósito', icon: 'pin' },
    { id: 'configuracion', label: 'Configuración', icon: 'settings' },
    { id: 'info', label: 'Cómo funciona', icon: 'info' }
  ];
  A.NAV = NAV;

  A.go = (id) => { if (location.hash === '#' + id) A.render(); else location.hash = id; };
  A.current = () => { const h = (location.hash || '').replace('#', ''); return NAV.find((n) => n.id === h) ? h : 'inicio'; };

  function navHtml(cls) {
    const cur = A.current();
    return NAV.map((n) => {
      return '<a href="#' + n.id + '" class="' + (n.biz ? 'biz' : '') + '"' + (cur === n.id ? ' aria-current="page"' : '') + '>' +
        (cls === 'side' ? '<span class="st">' + U.icon(n.icon) + '</span>' : U.icon(n.icon)) + '<span>' + n.label + '</span>' +
        '</a>';
    }).join('');
  }
  function profileSelect(id) {
    return '<select id="' + id + '" aria-label="Perfil de demostración">' + Object.values(St.state.profiles).map((p) =>
      '<option value="' + p.id + '"' + (p.id === St.state.active ? ' selected' : '') + '>' + U.esc(p.name) + ' · ' + (p.type === 'empresa' ? 'Empresa' : 'Particular') + '</option>').join('') + '</select>';
  }
  const LOGO = '<svg class="logo" viewBox="0 0 34 34" aria-hidden="true"><path d="M5 26h9l9-18h6" fill="none" stroke="#0a5cff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5" cy="26" r="4" fill="var(--card)" stroke="var(--ink)" stroke-width="2.5"/><circle cx="29" cy="8" r="4" fill="var(--card)" stroke="var(--ink)" stroke-width="2.5"/></svg>';

  function renderShell() {
    const p = St.profile();
    document.getElementById('side').innerHTML =
      '<a class="brand" href="#inicio">' + LOGO + '<span>SHIPSMART<small>Comparador logístico · demo</small></span></a>' +
      '<nav class="nav" aria-label="Principal">' + navHtml('side') + '</nav>' +
      '<div class="profile-box"><label for="psel">Perfil de demostración</label>' + profileSelect('psel') +
      '<span class="tiny muted">' + (p.type === 'empresa' ? 'Usa tarifas negociadas cuando son aplicables. Precios sin IVA.' : 'Usa tarifas públicas simuladas. Precios con IVA.') + '</span></div>' +
      '<p class="disc">Simulación académica independiente. Sin relación, afiliación ni integración con los transportistas citados.</p>';
    document.getElementById('topbar').innerHTML =
      '<div class="row between"><a class="brand" href="#inicio">' + LOGO + '<span>SHIPSMART</span></a>' + profileSelect('psel2') + '</div>' +
      '<nav class="tnav" aria-label="Principal">' + navHtml('top') + '</nav>';
    ['psel', 'psel2'].forEach((id) => document.getElementById(id).addEventListener('change', (e) => {
      St.setActive(e.target.value);
      A.result = null; A.draft = null;
      U.toast('Perfil activo: ' + St.profile().name);
      A.render();
    }));
    const cur = document.querySelector('.tnav [aria-current=page]');
    if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  A.render = function (keepScroll) {
    renderShell();
    const id = A.current();
    const old = document.getElementById('view');
    const view = old.cloneNode(false); // nodo nuevo: descarta los manejadores de la vista anterior
    old.replaceWith(view);
    view.className = 'view fadein';
    if (!St.persistent()) {
      view.insertAdjacentHTML('beforeend', '<div class="banner">' + U.icon('alert') + '<span>Este navegador no permite guardar datos locales: el historial y las tarifas se perderán al recargar la página.</span></div>');
    }
    const v = A.views[id];
    try { v.render(view); }
    catch (err) {
      console.error(err);
      view.insertAdjacentHTML('beforeend', '<div class="card"><h2>Se ha producido un error</h2><p class="muted">No se ha podido mostrar esta sección. Vuelve al inicio o restablece los datos de la demo en Configuración.</p></div>');
    }
    document.title = 'SHIPSMART · ' + NAV.find((n) => n.id === id).label;
    if (keepScroll !== true) window.scrollTo(0, 0);
  };

  A.simNote = (extra) => '<p class="simnote">' + U.icon('info') + '<span>' + U.esc(SS.DISCLAIMER) + (extra ? ' ' + U.esc(extra) : '') + '</span></p>';

  /* ---------- Ilustraciones dibujadas a tamaño real ---------- */
  const observers = [];
  A.draw = function (svg, fn) {
    const go = () => { const W = svg.clientWidth, H = svg.clientHeight; if (W && H) svg.innerHTML = fn(W, H); };
    const ro = new ResizeObserver(go);
    ro.observe(svg);
    observers.push(ro);
    go();
  };

  // Ruta de envío como línea de metro: origen → recogida → red → entrega → destino
  A.routeSvg = function (o) {
    return function (W, H) {
      const pad = Math.max(28, W * 0.08), y1 = H * 0.68, y2 = H * 0.32;
      const x0 = pad, x3 = W - pad, mid = (x0 + x3) / 2, rise = y1 - y2;
      const xa = mid - rise / 2, xb = mid + rise / 2;
      const path = 'M' + x0 + ' ' + y1 + ' H' + xa + ' L' + xb + ' ' + y2 + ' H' + x3;
      const col = o.color || '#0a5cff';
      const small = W < 420;
      const st = [
        { x: x0, y: y1, big: true, label: o.from, sub: o.fromSub, anchor: 'start', above: false },
        { x: (x0 + xa) / 2 + 6, y: y1, label: small ? '' : o.s1, anchor: 'middle', above: true },
        { x: xb + (x3 - xb) / 2 - 6, y: y2, label: small ? '' : o.s2, anchor: 'middle', above: false },
        { x: x3, y: y2, big: true, label: o.to, sub: o.toSub, anchor: 'end', above: true }
      ];
      let s = '<path d="' + path + '" fill="none" stroke="' + col + '" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" class="drawline"/>';
      st.forEach((p) => {
        s += '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (p.big ? 13 : 8) + '" fill="var(--card)" stroke="var(--ink)" stroke-width="' + (p.big ? 5 : 4) + '"/>';
        if (p.label) {
          const ty = p.above ? p.y - (p.big ? 48 : 22) : p.y + (p.big ? 40 : 30);
          s += '<text x="' + p.x + '" y="' + ty + '" text-anchor="' + p.anchor + '" font-size="' + (p.big ? 17 : 13) + '" font-weight="' + (p.big ? 800 : 600) + '" fill="var(' + (p.big ? '--ink' : '--muted') + ')">' + U.esc(p.label) + '</text>';
          if (p.sub) s += '<text x="' + p.x + '" y="' + (ty + 19) + '" text-anchor="' + p.anchor + '" font-size="13" fill="var(--muted)">' + U.esc(p.sub) + '</text>';
        }
      });
      return s;
    };
  };

  // Portada: varias líneas (transportistas) convergen en un intercambiador y sale una única ruta recomendada
  A.heroSvg = function (W, H) {
    const cx = W * 0.56, cy = H * 0.5, n = SS.CARRIERS.length;
    let s = '';
    SS.CARRIERS.forEach((c, i) => {
      const y = H * 0.1 + (H * 0.8) * (i / (n - 1));
      const x0 = W * 0.04, xb = cx - Math.abs(cy - y) - 18;
      const p = 'M' + x0 + ' ' + y + ' H' + Math.max(x0 + 10, xb) + ' L' + (cx - 18) + ' ' + cy;
      s += '<path d="' + p + '" fill="none" stroke="' + c.color + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity="' + (i === 2 ? 1 : 0.85) + '" class="drawline" style="animation-delay:' + (i * 60) + 'ms"/>';
      s += '<circle cx="' + x0 + '" cy="' + y + '" r="7" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/>';
      if (W > 380) s += '<text x="' + (x0 + 14) + '" y="' + (y - 9) + '" font-size="12" font-weight="700" fill="var(--muted)">' + U.esc(c.name) + '</text>';
    });
    const ex = W * 0.95, ey = H * 0.3;
    s += '<path d="M' + (cx + 18) + ' ' + cy + ' H' + (cx + 40) + ' L' + (cx + 40 + (cy - ey)) + ' ' + ey + ' H' + ex + '" fill="none" stroke="var(--ink)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" class="drawline" style="animation-delay:500ms"/>';
    s += '<rect x="' + (cx - 30) + '" y="' + (cy - 30) + '" width="60" height="60" rx="30" fill="var(--card)" stroke="var(--ink)" stroke-width="6"/>';
    s += '<path d="M' + (cx - 11) + ' ' + cy + ' l7 7 15-15" fill="none" stroke="#0a5cff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
    s += '<circle cx="' + ex + '" cy="' + ey + '" r="14" fill="var(--card)" stroke="var(--ink)" stroke-width="5"/>';
    s += '<text x="' + (ex + 14) + '" y="' + (ey - 44) + '" text-anchor="end" font-size="15" font-weight="800" fill="var(--ink)">Mejor opción</text>';
    s += '<text x="' + (ex + 14) + '" y="' + (ey - 26) + '" text-anchor="end" font-size="13" fill="var(--muted)">para tu envío</text>';
    s += '<text x="' + (cx + 40) + '" y="' + (cy + 36) + '" font-size="13" font-weight="700" fill="var(--muted)">Modelo</text>';
    s += '<text x="' + (cx + 40) + '" y="' + (cy + 53) + '" font-size="13" font-weight="700" fill="var(--muted)">multicriterio</text>';
    return s;
  };

  /* ---------- Arranque ---------- */
  window.addEventListener('hashchange', A.render);
  document.addEventListener('DOMContentLoaded', () => {
    St.init();
    A.render();
  });
})();
