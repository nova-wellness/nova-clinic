/* Nova Clinic — shared UI: icons, chrome, charts, sheet */
window.NOVA_UI = (function () {
  'use strict';
  var N = window.NOVA;

  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.8 20c0-3.4 2.8-5.6 6.2-5.6s6.2 2.2 6.2 5.6"/><path d="M16 5.6a3 3 0 0 1 0 5.6"/><path d="M17.4 14.6c2.3.5 3.8 2.3 3.8 5"/>',
    calendar: '<rect x="3.2" y="5" width="17.6" height="16" rx="3"/><path d="M8 3v4M16 3v4M3.2 10.5h17.6"/>',
    book: '<path d="M4 5.2A2.2 2.2 0 0 1 6.2 3H20v16.5H6.2A2.2 2.2 0 0 0 4 21.7z"/><path d="M4 5.2v16.5"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 4.6 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 11.5 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 22 11a2 2 0 1 1 0 4z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    share: '<path d="M12 15V3"/><path d="m8 7 4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    print: '<path d="M7 8V3h10v5"/><rect x="4" y="8" width="16" height="8" rx="2"/><path d="M7 16h10v5H7z"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    wa: '<path d="M20.5 11.6a8.4 8.4 0 0 1-12.4 7.4L3.5 20.5l1.6-4.5A8.4 8.4 0 1 1 20.5 11.6z"/><path d="M8.7 8.4c.4-.1.8 0 1 .4l.7 1.4c.1.3 0 .6-.2.8l-.5.4c.5 1 1.3 1.8 2.3 2.3l.4-.5c.2-.2.5-.3.8-.2l1.4.7c.4.2.5.6.4 1-.2.7-.9 1.2-1.7 1.2-2.6 0-5.6-3-5.6-5.6 0-.8.5-1.5 1.2-1.7z"/>',
    download: '<path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 21h16"/>',
    upload: '<path d="M12 16V4"/><path d="m7 8 5-5 5 5"/><path d="M4 21h16"/>',
    lock: '<rect x="4.5" y="10" width="15" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="m14.5 5.5 4 4"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 3.5-4 3 2.5L20 7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    star: '<path d="m12 3 2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/>',
    alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17h.01"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>'
  };
  function icon(name, cls) {
    var p = ICONS[name] || '';
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  }
  function mark() {
    return '<span class="mark">' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="9" r="4.4"/><path d="M5.5 15.5c1.8 2.2 3.9 3.3 6.5 3.3s4.7-1.1 6.5-3.3"/></svg>' + '</span>';
  }

  /* ---------- chrome ---------- */
  function topbar(opts) {
    opts = opts || {};
    var html = '<div class="bar">';
    if (opts.back) html += '<button class="icon-btn" data-act="back" aria-label="' + N.t('back') + '">' + icon('back') + '</button>';
    html += '<div class="bar-id"><div class="brand">' + (opts.noMark ? '' : mark()) +
      '<div><div class="brand-name">' + (opts.title || N.t('brand')) + '</div>' +
      '<div class="brand-sub">' + (opts.sub || N.t('tagline')) + '</div></div></div></div>';
    var CL = window.NOVA_CLOUD;
    if (CL && CL.st.on && (CL.st.roles || []).length > 1) {
      html += '<button class="chip tq" data-act="role-switch" style="margin-inline-start:auto">' +
        N.t(CL.st.activeRole === 'patient' ? 'role_patient' : 'role_practitioner') + '</button>';
    }
    html += '<button class="icon-btn" data-act="lang" title="' + N.t('language') + '">' + (N.S.ui.lang === 'en' ? 'ع' : 'EN') + '</button>';
    if (opts.actions) html += opts.actions;
    html += '</div>';
    return html;
  }

  var NAVS = [
    { r: 'dash', i: 'home', k: 'nav_home' },
    { r: 'patients', i: 'users', k: 'nav_patients' },
    { r: 'followups', i: 'calendar', k: 'nav_follow' },
    { r: 'templates', i: 'book', k: 'nav_templates' },
    { r: 'settings', i: 'gear', k: 'nav_settings' }
  ];
  function nav(active, badge) {
    var items = NAVS.map(function (n) {
      var b = (n.r === 'followups' && badge) ? '<span class="dot"></span>' : '';
      return '<button data-act="nav" data-r="' + n.r + '" class="' + (active === n.r ? 'on' : '') + '">' + icon(n.i) + '<span>' + N.t(n.k) + '</span>' + b + '</button>';
    }).join('');
    var side = NAVS.map(function (n) {
      return '<button data-act="nav" data-r="' + n.r + '" class="' + (active === n.r ? 'on' : '') + '">' + icon(n.i) + '<span>' + N.t(n.k) + '</span></button>';
    }).join('');
    return '<nav class="nav"><div class="nav-in">' + items + '</div></nav><aside class="sidenav">' + side + '</aside>';
  }

  /* ---------- charts ---------- */
  function lineChart(pts, opts) {
    opts = opts || {};
    var W = 320, H = opts.h || 130, PL = 32, PR = 10, PT = 10, PB = 24;
    if (!pts || pts.length === 0) return '<div class="empty tiny">' + (opts.empty || '—') + '</div>';
    var ys = pts.map(function (p) { return p.y; });
    var min = Math.min.apply(null, ys), max = Math.max.apply(null, ys);
    if (min === max) { min -= 1; max += 1; }
    var padY = (max - min) * 0.18; min -= padY; max += padY;
    var color = opts.color || '#34d399';
    function X(i) { return PL + (pts.length === 1 ? (W - PL - PR) / 2 : (i * (W - PL - PR) / (pts.length - 1))); }
    function Y(v) { return PT + (1 - (v - min) / (max - min)) * (H - PT - PB); }
    var g = '', i;
    for (i = 0; i <= 3; i++) {
      var v = min + (max - min) * i / 3, y = Y(v);
      g += '<line class="gl" x1="' + PL + '" y1="' + y.toFixed(1) + '" x2="' + (W - PR) + '" y2="' + y.toFixed(1) + '"/>';
      g += '<text x="' + (PL - 5) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end">' + N.nf(v, 1) + '</text>';
    }
    var d = '', area = '';
    pts.forEach(function (p, k) {
      d += (k ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Y(p.y).toFixed(1) + ' ';
    });
    area = d + 'L' + X(pts.length - 1).toFixed(1) + ' ' + (H - PB) + ' L' + X(0).toFixed(1) + ' ' + (H - PB) + ' Z';
    var dots = pts.map(function (p, k) {
      return '<circle class="pt" cx="' + X(k).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="3.4" fill="' + color + '"><title>' + N.esc(p.label || '') + ': ' + N.nf(p.y, 1) + '</title></circle>';
    }).join('');
    var labels = '';
    var step = Math.max(1, Math.ceil(pts.length / 5));
    pts.forEach(function (p, k) {
      if (k % step === 0 || k === pts.length - 1) {
        var lx = Math.max(38, Math.min(W - 38, X(k)));
        labels += '<text x="' + lx.toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle">' + N.esc(p.x || '') + '</text>';
      }
    });
    var gid = 'gr' + Math.random().toString(36).slice(2, 7);
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + color + '" stop-opacity=".28"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
      g + '<path d="' + area + '" fill="url(#' + gid + ')"/>' +
      '<path class="ln" d="' + d + '" stroke="' + color + '"/>' + dots + labels + '</svg>';
  }
  function spark(vals, color) {
    if (!vals || vals.length < 2) return '';
    var W = 100, H = 30, min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (min === max) { min -= 1; max += 1; }
    var d = vals.map(function (v, i) {
      var x = (i * W / (vals.length - 1)).toFixed(1);
      var y = (H - 4 - ((v - min) / (max - min)) * (H - 8)).toFixed(1);
      return (i ? 'L' : 'M') + x + ' ' + y;
    }).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path d="' + d + '" fill="none" stroke="' + (color || '#34d399') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  }

  /* ---------- sheet ---------- */
  function sheet(html) {
    var w = document.getElementById('sheet');
    w.innerHTML = '<div class="sheet"><div class="grab"></div>' + html + '</div>';
    w.classList.add('open'); w.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var first = w.querySelector('input,select,textarea');
    if (first && window.innerWidth > 700) setTimeout(function () { try { first.focus(); } catch (e) {} }, 120);
  }
  function closeSheet() {
    var w = document.getElementById('sheet');
    w.classList.remove('open'); w.setAttribute('aria-hidden', 'true'); w.innerHTML = '';
    document.body.style.overflow = '';
  }
  function sheetHead(title, sub) {
    return '<div class="sheet-head"><div><div class="h2">' + N.esc(title) + '</div>' + (sub ? '<div class="tiny">' + N.esc(sub) + '</div>' : '') + '</div>' +
      '<button class="icon-btn" data-act="sheet-close" aria-label="' + N.t('close') + '">' + icon('x') + '</button></div>';
  }

  function empty(iconName, title, sub, action) {
    return '<div class="empty"><div class="big">' + icon(iconName) + '</div><div class="h3" style="color:var(--ink-2)">' + N.esc(title) + '</div>' +
      (sub ? '<div class="tiny" style="margin-top:6px;max-width:280px;margin-inline:auto">' + N.esc(sub) + '</div>' : '') +
      (action || '') + '</div>';
  }

  return { icon: icon, mark: mark, topbar: topbar, nav: nav, lineChart: lineChart, spark: spark,
    sheet: sheet, closeSheet: closeSheet, sheetHead: sheetHead, empty: empty };
})();
