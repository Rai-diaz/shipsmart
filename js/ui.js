/* SHIPSMART · ui.js — iconos, formato y utilidades de interfaz */
(function (root) {
  'use strict';
  const SS = root.SS;
  const U = SS.ui = {};

  // Iconografía propia (trazo 2 px, 24×24) en estilo lineal coherente
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    compare: '<path d="M7 4v16"/><path d="m3 8 4-4 4 4"/><path d="M17 20V4"/><path d="m13 16 4 4 4-4"/>',
    results: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    building: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10"/><path d="M8 7h4M8 11h4M8 15h4M3 21h18"/>',
    settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    truck: '<path d="M2 6h12v10H2z"/><path d="M14 9h4l3 3v4h-7"/><circle cx="6.5" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    shield: '<path d="M12 3 4 6v6c0 4.6 3.4 8 8 9 4.6-1 8-4.4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19c3-4 6-6 10-8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    repeat: '<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8"/><path d="M20 4v4h-4"/><path d="M20 12a8 8 0 0 1-13.7 5.7L4 16"/><path d="M4 20v-4h4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    sort: '<path d="M7 4v16M3 16l4 4 4-4"/><path d="M14 6h7M14 12h5M14 18h3"/>',
    star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.7l6.2-.9z"/>',
    route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    euro: '<path d="M18 6.5A7 7 0 1 0 18 17.5"/><path d="M4 10h9M4 14h9"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
    locker: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 9h16M4 15h16M12 3v18"/>',
    store: '<path d="M4 10v10h16V10"/><path d="M3 10 5 4h14l2 6z"/><path d="M10 20v-5h4v5"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>'
  };
  U.icon = (name, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.box) + '</svg>';

  U.esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  U.eur = (x) => (x == null ? '—' : (+x).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
  U.num = (x, d) => (x == null ? '—' : (+x).toLocaleString('es-ES', { maximumFractionDigits: d == null ? 1 : d }));
  U.pct = (x) => (x == null ? '—' : U.num(x, 1) + ' %');
  U.date = (d) => new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  U.dateShort = (d) => new Date(d).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
  U.dateTime = (d) => new Date(d).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  U.carrierBadge = function (c, size) {
    if (!c) return '';
    return '<span class="cbadge ' + (size || '') + '" style="--c:' + U.esc(c.color || '#4b5563') + '" title="' + U.esc(c.name) + '">' + U.esc(c.abbr || c.name.slice(0, 2).toUpperCase()) + '</span>';
  };

  U.toast = function (msg, kind) {
    const host = document.getElementById('toasts');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.setAttribute('role', 'status');
    el.innerHTML = U.icon(kind === 'error' ? 'alert' : 'check') + '<span></span>';
    el.querySelector('span').textContent = msg;
    host.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3200);
  };

  // Diálogo propio (confirm/alert están bloqueados en el visor)
  U.modal = function (opts) {
    const host = document.getElementById('modal');
    host.innerHTML = '<div class="mback" data-close></div><div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mtitle">' +
      '<div class="mhead"><h2 id="mtitle"></h2><button class="ibtn" data-close aria-label="Cerrar">' + U.icon('x') + '</button></div>' +
      '<div class="mbody">' + (opts.html || '') + '</div>' +
      (opts.actions ? '<div class="mfoot">' + opts.actions + '</div>' : '') + '</div>';
    host.querySelector('#mtitle').textContent = opts.title || '';
    host.hidden = false;
    document.body.classList.add('noscroll');
    const close = () => { host.hidden = true; host.innerHTML = ''; document.body.classList.remove('noscroll'); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    host.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    const f = host.querySelector('input,select,textarea,button:not([data-close])');
    if (f) setTimeout(() => f.focus(), 30);
    if (opts.onOpen) opts.onOpen(host, close);
    return close;
  };
  U.confirm = function (title, text, okLabel, onOk, danger) {
    U.modal({
      title, html: '<p class="muted"></p>',
      actions: '<button class="btn ghost" data-close>Cancelar</button><button class="btn ' + (danger ? 'danger' : 'primary') + '" id="mok">' + U.esc(okLabel) + '</button>',
      onOpen: (host, close) => {
        host.querySelector('.mbody p').textContent = text;
        host.querySelector('#mok').addEventListener('click', () => { close(); onOk(); });
      }
    });
  };

  U.copy = function (text, okMsg) {
    const fallback = () => {
      U.modal({ title: 'Copiar datos', html: '<p class="muted small">El navegador no permite copiar automáticamente. Selecciona el texto y cópialo.</p><textarea class="copyarea" readonly rows="10"></textarea>',
        onOpen: (h) => { const t = h.querySelector('textarea'); t.value = text; t.select(); } });
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => U.toast(okMsg || 'Copiado al portapapeles'), fallback);
      else fallback();
    } catch (e) { fallback(); }
  };

  U.meter = (v, max, cls) => '<span class="meter ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, (v / (max || 100)) * 100)).toFixed(1) + '%"></i></span>';
  U.ring = function (score) {
    const r = 18, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(100, score)) / 100);
    return '<span class="ring" aria-label="Puntuación ' + U.num(score, 0) + ' de 100"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="' + r + '" class="rbg"/><circle cx="22" cy="22" r="' + r + '" class="rfg" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '"/></svg><b>' + U.num(score, 0) + '</b></span>';
  };
})(window);
