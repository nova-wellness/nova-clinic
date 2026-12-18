/* Nova Clinic — views */
window.NOVA_VIEWS = (function () {
  'use strict';
  var N = window.NOVA, U = window.NOVA_UI, P = window.NOVA_PLAN;
  var V = {};

  function waNumber() {
    var raw = String((N.S.data.profile.phone || '')).replace(/[^\d+]/g, '');
    if (raw.indexOf('+') === 0) return raw.slice(1);
    if (raw.indexOf('00') === 0) return raw.slice(2);
    if (raw.charAt(0) === '0') return '20' + raw.slice(1);
    return raw;
  }
  function waLink(text) {
    var n = waNumber();
    return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(text || '') : '#';
  }
  function initial(name) { return (String(name || '?').trim().charAt(0) || '?'); }
  function delta(a, b) {
    if (a == null || b == null) return '';
    var d = N.round1(a - b);
    if (Math.abs(d) < 0.05) return '<span class="flat">—</span>';
    return '<span class="dl ' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '+' : '') + N.nf(d, 1) + '</span>';
  }
  function goalLabel(g) { return N.t(g === 'loss' ? 'goal_loss' : g === 'gain' ? 'goal_gain' : g === 'maintain' ? 'goal_maintain' : 'goal_health'); }
  function fuChip(p) {
    var s = N.fuStatus(p);
    if (s.state === 'none') return '';
    if (s.state === 'overdue') return '<span class="chip bad">' + s.days + '</span>';
    if (s.state === 'today') return '<span class="chip warn">' + N.t('due_today') + '</span>';
    return '<span class="chip tq">' + N.fmtDate(p.nextVisit) + '</span>';
  }
  function allPatients() { return (N.S.data.patients || []).filter(function (p) { return !p.archived; }); }

  /* ================= LOCK ================= */
  V.lock = function () {
    var ui = N.S.ui, hasPin = !!N.S.data.profile.pin;
    var mode = hasPin ? 'enter' : (ui.pinMode === 'repeat' ? 'repeat' : 'create');
    var title = mode === 'enter' ? N.t('confirm_unlock') : mode === 'create' ? N.t('set_pin') : N.t('repeat_pin');
    var dots = '';
    for (var i = 0; i < Math.max(4, ui.pin.length); i++) dots += '<i class="' + (i < ui.pin.length ? 'f' : '') + '"></i>';
    var pad = ['1','2','3','4','5','6','7','8','9'].map(function (k) { return '<button data-act="pin-digit" data-d="' + k + '">' + k + '</button>'; }).join('');
    pad += '<button data-act="pin-del" class="wide">' + (N.S.ui.lang === 'en' ? 'Del' : 'مسح') + '</button><button data-act="pin-digit" data-d="0">0</button><button data-act="pin-ok" class="wide">' + (mode === 'enter' ? N.t('unlock') : N.t('continue')) + '</button>';
    return '<div class="lock page" id="lockbox">' + U.mark() +
      '<div><h1>' + N.t('brand') + '</h1><div class="tiny" style="margin-top:4px">' + N.t('tagline') + '</div></div>' +
      '<div class="h3" style="color:var(--ink-2)">' + title + '</div>' +
      (mode === 'enter' ? '' : '<div class="tiny" style="max-width:250px;margin-top:-10px">' + N.t('set_pin_sub') + '</div>') +
      '<div class="pin-dots">' + dots + '</div>' +
      (ui.pinErr ? '<div class="chip bad">' + N.esc(ui.pinErr) + '</div>' : '') +
      '<div class="pad">' + pad + '</div>' +
      (hasPin ? '<button class="btn ghost sm" data-act="pin-forgot">' + (N.S.ui.lang === 'en' ? 'Forgot the code?' : 'نسيتي الكود؟') + '</button>' : '') +
      '</div>';
  };

  /* ================= DASHBOARD ================= */
  V.dash = function () {
    var ps = allPatients(), today = N.todayISO();
    var overdue = [], dueWeek = [], inactive = [], recent = [];
    ps.forEach(function (p) {
      var s = N.fuStatus(p);
      if (s.state === 'overdue') overdue.push(p);
      if (s.state === 'today' || s.state === 'soon') dueWeek.push(p);
      var ls = N.lastSeen(p);
      if (!ls || N.daysBetween(ls, today) > 30) inactive.push(p);
      var lm = N.lastMeas(p), dd = lm ? N.daysBetween(lm.date, today) : null;
      if (dd != null && dd <= 14) recent.push(p);
    });
    overdue.sort(function (a, b) { return (a.nextVisit || '') < (b.nextVisit || '') ? -1 : 1; });
    recent.sort(function (a, b) { return ((N.lastMeas(b) || {}).date || '') > ((N.lastMeas(a) || {}).date || '') ? 1 : -1; });

    var html = U.topbar({}) + '<div class="page">';
    html += '<div style="margin:6px 2px 16px"><div class="eyebrow">' + N.t('dashboard') + '</div>' +
      '<div class="h1">' + N.t('hello') + ' </div><div class="tiny" style="margin-top:3px">' + N.todayLong() + '</div></div>';
    html += '<div class="grid two" style="gap:9px">' +
      '<div class="kpi"><div class="n">' + ps.length + '</div><div class="l">' + N.t('active') + '</div></div>' +
      '<div class="kpi ' + (overdue.length ? 'alert' : 'good') + '"><div class="n">' + overdue.length + '</div><div class="l">' + N.t('overdue') + '</div></div>' +
      '<div class="kpi"><div class="n">' + dueWeek.length + '</div><div class="l">' + N.t('due_week') + '</div></div>' +
      '<div class="kpi good"><div class="n">' + recent.length + '</div><div class="l">' + N.t('new_meas') + '</div></div></div>';
    if (!ps.length) {
      html += '<div class="card hero" style="margin-top:12px"><div class="h2" style="margin-bottom:6px">' + N.t('empty_patients') + '</div>' +
        '<div class="tiny" style="margin-bottom:12px">' + N.t('empty_patients_sub') + '</div>' +
        '<div class="row" style="gap:8px"><button class="btn primary grow" data-act="add-patient">' + U.icon('plus') + ' ' + N.t('new_patient') + '</button></div>' +
        '<div class="hr"></div><div class="row between"><div><div class="h3">' + N.t('demo') + '</div><div class="tiny">' + N.t('demo_note') + '</div></div>' +
        '<button class="btn sm ghost" data-act="load-demo">' + N.t('load_demo') + '</button></div></div>';
    } else {
      html += '<div class="row" style="gap:8px;margin-top:12px">' +
        '<button class="btn primary grow" data-act="add-patient">' + U.icon('plus') + ' ' + N.t('new_patient') + '</button>' +
        '<button class="btn grow" data-act="new-plan-pick">' + U.icon('file') + ' ' + N.t('new_plan') + '</button></div>';
    }

    html += '<div class="sec-head"><div class="h2">' + N.t('needs_follow') + '</div>' +
      (overdue.length + dueWeek.length ? '<button class="link" data-act="nav" data-r="followups">' + N.t('view_all') + '</button>' : '') + '</div>';
    var need = overdue.concat(dueWeek).slice(0, 4);
    if (!need.length) html += '<div class="card tight center tiny">' + N.t('no_follow') + '</div>';
    else html += '<div class="stack">' + need.map(function (p) {
      var s = N.fuStatus(p);
      return '<div class="item" data-act="open-patient" data-id="' + p.id + '">' +
        '<div class="avatar">' + N.esc(initial(p.name)) + '</div><div class="grow">' +
        '<div class="it-name">' + N.esc(p.name) + '</div><div class="it-sub"><span>' + goalLabel(p.goal) + '</span>' +
        (p.nextVisit ? '<span class="dot-sep">' + N.fmtDate(p.nextVisit) + '</span>' : '') + '</div></div>' +
        (s.state === 'overdue' ? '<span class="chip bad">' + s.days + ' ' + N.pl(s.days, 'day') + '</span>' : s.state === 'today' ? '<span class="chip warn">' + N.t('due_today') + '</span>' : '<span class="chip tq">' + N.t('soon') + '</span>') +
        '</div>';
    }).join('') + '</div>';

    if (recent.length) {
      html += '<div class="sec-head"><div class="h2">' + N.t('recent_meas') + '</div></div><div class="stack">' +
        recent.slice(0, 3).map(function (p) {
          var lm = N.lastMeas(p), pm = N.prevMeas(p);
          var dlt = (pm && N.num(lm.w) != null && N.num(pm.w) != null) ? N.round1(N.num(lm.w) - N.num(pm.w)) : null;
          return '<div class="item" data-act="open-patient" data-id="' + p.id + '" data-tab="measurements">' +
            '<div class="avatar gold">' + N.esc(initial(p.name)) + '</div><div class="grow">' +
            '<div class="it-name">' + N.esc(p.name) + '</div><div class="it-sub"><span>' + N.fmtDate(lm.date) + '</span>' +
            '<span class="dot-sep">' + N.nf(N.num(lm.w)) + ' ' + N.t('kg') + '</span></div></div>' +
            (dlt != null && Math.abs(dlt) >= 0.05 ? '<span class="chip dl ' + (dlt < 0 ? 'em' : 'warn') + '">' + (dlt > 0 ? '+' : '') + N.nf(dlt, 1) + ' ' + N.t('kg') + '</span>' : '') + '</div>';
        }).join('') + '</div>';
    }
    if (inactive.length) {
      html += '<div class="sec-head"><div class="h2">' + N.t('inactive') + '</div></div><div class="stack">' +
        inactive.slice(0, 3).map(function (p) {
          var ls = N.lastSeen(p);
          return '<div class="item" data-act="open-patient" data-id="' + p.id + '">' +
            '<div class="avatar">' + N.esc(initial(p.name)) + '</div><div class="grow"><div class="it-name">' + N.esc(p.name) + '</div>' +
            '<div class="it-sub"><span>' + N.t('not_seen') + ': ' + (ls ? N.fmtDate(ls) : N.t('never')) + '</span></div></div>' +
            '<span class="chip warn">' + (ls ? N.daysBetween(ls, today) + ' ' + N.pl(N.daysBetween(ls, today), 'day') : '—') + '</span></div>';
        }).join('') + '</div>';
    }
    html += '</div>';
    return html + U.nav('dash', overdue.length);
  };

  /* ================= PATIENTS ================= */
  V.patients = function () {
    var q = (N.S.ui.q || '').trim().toLowerCase();
    var ps = allPatients().filter(function (p) {
      return !q || (p.name || '').toLowerCase().indexOf(q) >= 0 || (p.phone || '').indexOf(q) >= 0;
    });
    ps.sort(function (a, b) { return (N.lastSeen(b) || '') > (N.lastSeen(a) || '') ? 1 : -1; });
    var html = U.topbar({ title: N.t('patients'), sub: allPatients().length + ' ' + N.pl(allPatients().length, 'patient'),
      actions: '<button class="icon-btn" data-act="add-patient" aria-label="' + N.t('new_patient') + '">' + U.icon('plus') + '</button>' }) + '<div class="page">';
    html += '<div class="search" style="margin-bottom:12px">' + U.icon('search') +
      '<input data-act="search" value="' + N.esc(N.S.ui.q) + '" placeholder="' + N.esc(N.t('search_ph')) + '" autocomplete="off"></div>';
    if (!ps.length) {
      html += U.empty('users', N.t('empty_patients'), N.t('empty_patients_sub'),
        '<div style="margin-top:14px"><button class="btn primary" data-act="add-patient">' + N.t('new_patient') + '</button></div>');
    } else {
      html += '<div class="stack">' + ps.map(function (p) {
        var lm = N.lastMeas(p), ls = N.lastSeen(p);
        return '<div class="item" data-act="open-patient" data-id="' + p.id + '">' +
          '<div class="avatar">' + N.esc(initial(p.name)) + '</div><div class="grow">' +
          '<div class="it-name">' + N.esc(p.name) + '</div><div class="it-sub">' +
          '<span>' + goalLabel(p.goal) + '</span>' +
          (lm ? '<span class="dot-sep">' + N.nf(N.num(lm.w)) + ' ' + N.t('kg') + '</span>' : '') +
          '<span class="dot-sep">' + (ls ? N.fmtDate(ls) : N.t('never')) + '</span></div></div>' +
          fuChip(p) + '</div>';
      }).join('') + '</div>';
    }
    return html + '</div>' + U.nav('patients');
  };

  /* ================= PATIENT FILE ================= */
  V.patient = function (id, tab) {
    var p = N.patient(id);
    if (!p) return U.topbar({ back: true }) + U.empty('search', N.t('no_data'), '', '');
    tab = tab || 'overview';
    var lm = N.lastMeas(p), pm = N.prevMeas(p), b = N.bmi(p), prog = N.targetProgress(p);
    var html = U.topbar({ back: true, title: N.t('patient'), sub: p.name }) + '<div class="page">';
    html += '<div class="card hero" style="margin-bottom:12px"><div class="phead">' +
      '<div class="avatar">' + N.esc(initial(p.name)) + '</div><div class="grow">' +
      '<div class="pname">' + N.esc(p.name) + '</div><div class="pmeta"><span>' + N.t('goal_prefix') + goalLabel(p.goal) + '</span>' +
      (p.age ? '<span class="dot-sep">' + p.age + ' ' + N.t('years') + '</span>' : '') +
      (p.height ? '<span class="dot-sep">' + p.height + ' ' + N.t('cm') + '</span>' : '') +
      (p.phone ? '<span class="dot-sep">' + N.esc(p.phone) + '</span>' : '') + '</div></div>' +
      '<div class="row" style="gap:6px"><button class="btn sm" data-act="issue-code" data-id="' + p.id + '">' + N.t('sub_code') + '</button>' +
      '<button class="icon-btn" data-act="edit-patient" data-id="' + p.id + '">' + U.icon('edit') + '</button></div></div>';
    html += '<div class="metrics" style="margin-top:13px">' +
      '<div class="metric"><div class="v tnum">' + (lm ? N.nf(N.num(lm.w)) : '—') + '</div><div class="k">' + N.t('weight') + ' · ' + N.t('kg') + '</div>' +
      '<div class="d">' + (pm ? delta(N.num(lm.w), N.num(pm.w)) : '') + '</div></div>' +
      '<div class="metric"><div class="v tnum">' + (b != null ? N.nf(b) : '—') + '</div><div class="k">' + N.t('bmi') + '</div>' +
      '<div class="d">' + (b != null ? bmiWord(b) : '') + '</div></div>' +
      '<div class="metric"><div class="v tnum">' + (lm && N.num(lm.fat) != null ? N.nf(N.num(lm.fat)) + '%' : '—') + '</div><div class="k">' + N.t('body_fat') + ' (%)</div>' +
      '<div class="d">' + (pm && N.num(pm.fat) != null && lm && N.num(lm.fat) != null ? delta(N.num(lm.fat), N.num(pm.fat)) : '') + '</div></div>' +
      '<div class="metric"><div class="v tnum">' + (prog != null ? prog + '%' : '—') + '</div><div class="k">' + N.t('progress_to_target') + '</div>' +
      '<div class="d">' + (p.targetWeight ? N.t('target_line') + ' ' + N.nf(N.num(p.targetWeight)) + ' ' + N.t('kg') : '') + '</div></div></div></div>';

    var tabs = [['overview', N.t('overview')], ['measurements', N.t('measurements')], ['plan', N.t('plan')], ['follow', N.t('follow_tab')]];
    html += '<div class="tabs">' + tabs.map(function (t2) {
      return '<button data-act="tab" data-tab="' + t2[0] + '" class="' + (tab === t2[0] ? 'on' : '') + '">' + t2[1] + '</button>';
    }).join('') + '</div>';

    if (tab === 'overview') html += tabOverview(p, lm, b, prog);
    else if (tab === 'measurements') html += tabMeas(p);
    else if (tab === 'plan') html += tabPlan(p);
    else if (tab === 'follow') html += tabFollow(p);

    html += '<div class="row" style="gap:8px;margin-top:16px">' +
      '<button class="btn ghost grow" data-act="open-report" data-id="' + p.id + '">' + U.icon('file') + ' ' + N.t('report') + '</button>' +
      (p.phone ? '<a class="btn ghost grow" href="' + waLink('أهلاً ' + p.name) + '" target="_blank" rel="noopener">' + U.icon('wa') + ' ' + N.t('wa') + '</a>' : '') +
      '</div></div>';
    return html + U.nav('patients');
  };

  function bmiWord(b) {
    var c = N.bmiCat(b);
    return '<span class="' + (c === 'ok' ? 'down' : 'up') + '">' + (c === 'low' ? N.t('lowv') : c === 'ok' ? N.t('ok') : N.t('high')) + '</span>';
  }

  function clinicalNotes(p, lm, b) {
    var out = [];
    if (!lm) return out;
    var fat = N.num(lm.fat), vis = N.num(lm.visceral), wat = N.num(lm.water);
    var male = p.sex === 'm';
    if (b != null) { var c = N.bmiCat(b); if (c === 'high' || c === 'vhigh') out.push(['warn', N.t('bmi') + ' ' + N.nf(b) + ' · ' + N.t('high')]); if (c === 'low') out.push(['warn', N.t('bmi') + ' ' + N.nf(b) + ' · ' + N.t('lowv')]); }
    if (fat != null && fat > (male ? 25 : 32)) out.push(['bad', N.t('body_fat') + ' ' + N.nf(fat) + '% · ' + N.t('high')]);
    if (fat != null && fat < (male ? 8 : 20)) out.push(['warn', N.t('body_fat') + ' ' + N.nf(fat) + '% · ' + N.t('lowv')]);
    if (vis != null && vis >= 10) out.push(['bad', N.t('visceral') + ' ' + N.nf(vis)]);
    else if (vis != null && vis >= 8) out.push(['warn', N.t('visceral') + ' ' + N.nf(vis)]);
    if (wat != null && wat < (male ? 55 : 50)) out.push(['warn', N.t('water') + ' ' + N.nf(wat) + '% · ' + N.t('lowv')]);
    return out;
  }

  function tabOverview(p, lm, b, prog) {
    var html = '';
    if (p.targetWeight && prog != null) {
      html += '<div class="card" style="margin-bottom:10px"><div class="row between" style="margin-bottom:7px">' +
        '<div class="h3">' + N.t('progress') + '</div><span class="tiny tnum">' + prog + '%</span></div>' +
        '<div class="prog"><i style="width:' + prog + '%"></i></div>' +
        '<div class="row between" style="margin-top:7px"><span class="tiny">' + N.t('start') + ': ' + N.nf(N.startWeight(p)) + '</span>' +
        '<span class="tiny">' + N.t('target') + ': ' + N.nf(N.num(p.targetWeight)) + '</span></div></div>';
    }
    html += '<div class="row" style="gap:8px;margin-bottom:10px">' +
      '<button class="btn sm primary grow" data-act="add-meas" data-id="' + p.id + '">+ ' + N.t('add_measurement') + '</button>' +
      '<button class="btn sm grow" data-act="add-follow" data-id="' + p.id + '">+ ' + N.t('add_followup') + '</button></div>';
    var alerts = clinicalNotes(p, lm, b);
    if (alerts.length) {
      html += '<div class="card" style="margin-bottom:10px"><div class="h3" style="margin-bottom:8px">' + N.t('alerts') + '</div><div class="chips">' +
        alerts.map(function (a) { return '<span class="chip ' + a[0] + '">' + N.esc(a[1]) + '</span>'; }).join('') + '</div></div>';
    }
    if (lm) {
      var rows = [['muscle', lm.muscle, ' ' + N.t('kg')], ['visceral', lm.visceral, ''], ['water', lm.water, '%'], ['bmr', lm.bmr, ' ' + N.t('kcal')], ['waist', lm.waist, ' ' + N.t('cm')], ['hip', lm.hip, ' ' + N.t('cm')]];
      html += '<div class="card" style="margin-bottom:10px"><div class="row between" style="margin-bottom:9px">' +
        '<div class="h3">' + N.t('last_update') + '</div><span class="tiny">' + N.fmtDate(lm.date) + '</span></div>' +
        '<div class="metrics">' + rows.filter(function (r) { return N.num(r[1]) != null; }).map(function (r) {
          return '<div class="metric"><div class="v tnum">' + N.nf(N.num(r[1])) + (r[2] || '') + '</div><div class="k">' + N.t(r[0]) + '</div></div>';
        }).join('') + '</div>' +
        (lm.note ? '<div class="tiny" style="margin-top:9px;white-space:pre-wrap">' + N.esc(lm.note) + '</div>' : '') + '</div>';
    }
    var med = [];
    if ((p.conditions || []).length) med.push([N.t('conditions'), p.conditions]);
    if ((p.meds || []).length) med.push([N.t('meds'), p.meds]);
    if ((p.allergies || []).length) med.push([N.t('allergies'), p.allergies]);
    html += '<div class="card" style="margin-bottom:10px"><div class="row between" style="margin-bottom:9px"><div class="h3">' + N.t('medical') + '</div>' +
      '<button class="link" data-act="edit-medical" data-id="' + p.id + '">' + N.t('edit') + '</button></div>';
    if (!med.length && !p.notes) html += '<div class="tiny">' + N.t('no_data') + '</div>';
    med.forEach(function (m) {
      html += '<div style="margin-bottom:8px"><div class="tiny" style="margin-bottom:4px">' + m[0] + '</div><div class="chips">' +
        m[1].map(function (x) { return '<span class="chip">' + N.esc(x) + '</span>'; }).join('') + '</div></div>';
    });
    if (p.notes) html += '<div class="tiny" style="white-space:pre-wrap;margin-top:6px">' + N.esc(p.notes) + '</div>';
    html += '</div>';

    html += msgCard(p);
    html += auditCard(p);

    var s = N.fuStatus(p);
    html += '<div class="card"><div class="row between"><div><div class="h3">' + N.t('next_visit') + '</div>' +
      '<div class="tiny">' + (p.nextVisit ? N.fmtLong(p.nextVisit) : N.t('no_next')) + '</div></div>' +
      (s.state === 'overdue' ? '<span class="chip bad">' + s.days + ' ' + N.pl(s.days, 'day') + '</span>' : s.state === 'today' ? '<span class="chip warn">' + N.t('due_today') + '</span>' : '') +
      '</div><div class="row" style="gap:8px;margin-top:11px">' +
      '<button class="btn sm grow" data-act="set-next" data-id="' + p.id + '">' + N.t('next_visit') + '</button>' +
      '<button class="btn sm primary grow" data-act="add-follow" data-id="' + p.id + '">' + N.t('add_followup') + '</button></div></div>';
    return html;
  }

  function tabMeas(p) {
    var list = (p.measurements || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var asc = list.slice().reverse();
    var html = '<div class="row between" style="margin-bottom:10px"><div class="h3">' + N.t('measurements') + ' <span class="muted">(' + list.length + ')</span></div>' +
      '<button class="btn sm primary" data-act="add-meas" data-id="' + p.id + '">+ ' + N.t('add_measurement') + '</button></div>';
    if (!list.length) return html + U.empty('chart', N.t('no_meas'), '', '');
    var wp = asc.filter(function (m) { return N.num(m.w) != null; }).map(function (m) { return { x: N.fmtDate(m.date), y: N.num(m.w), label: N.fmtDate(m.date) }; });
    var fp = asc.filter(function (m) { return N.num(m.fat) != null; }).map(function (m) { return { x: N.fmtDate(m.date), y: N.num(m.fat), label: N.fmtDate(m.date) }; });
    html += '<div class="card" style="margin-bottom:10px"><div class="h3" style="margin-bottom:4px">' + N.t('weight') + ' (' + N.t('kg') + ')</div>' + U.lineChart(wp, { color: '#34d399', empty: N.t('no_data') }) + '</div>';
    if (fp.length > 1) html += '<div class="card" style="margin-bottom:10px"><div class="h3" style="margin-bottom:4px">' + N.t('body_fat') + ' (%)</div>' + U.lineChart(fp, { color: '#2dd4bf', empty: N.t('no_data') }) + '</div>';
    var withMeal = list.filter(function (m) { return N.num(m.kcal) != null; })[0];
    if (withMeal) {
      html += '<div class="card" style="margin-bottom:10px"><div class="row between" style="margin-bottom:6px"><div class="h3" style="margin:0">' + N.t('meal_kcal') + '</div>' +
        '<span class="pill">' + N.t('estimate') + '</span></div>' +
        '<div class="metric" style="margin-bottom:6px"><div class="v tnum">≈ ' + N.nf(N.num(withMeal.kcal)) + '</div><div class="k">' + N.t('kcal') + ' · ' + N.fmtDate(withMeal.date) + '</div></div>' +
        '<div class="tiny">' + N.t('protein') + ' ' + N.nf(N.num(withMeal.protein_g)) + 'غ · ' + N.t('carbs') + ' ' + N.nf(N.num(withMeal.carbs_g)) + 'غ · ' + N.t('fat') + ' ' + N.nf(N.num(withMeal.fat_g)) + 'غ</div>' +
        (withMeal.meal_note ? '<div class="tiny" style="margin-top:4px;opacity:.8">' + N.esc(withMeal.meal_note) + '</div>' : '') + '</div>';
    }
    html += '<div class="card tight"><div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      '<th>' + N.t('date') + '</th><th>' + N.t('weight') + ' (' + N.t('kg') + ')</th><th>' + N.t('body_fat') + ' (%)</th><th>' + N.t('muscle') + ' (' + N.t('kg') + ')</th><th>' + N.t('visceral') + '</th><th>' + N.t('meal_kcal') + '</th><th></th>' +
      '</tr></thead><tbody>' + list.map(function (m) {
        return '<tr><td>' + N.fmtDate(m.date) + '</td><td class="num">' + (N.num(m.w) != null ? N.nf(N.num(m.w)) : '—') + '</td>' +
          '<td class="num">' + (N.num(m.fat) != null ? N.nf(N.num(m.fat)) + '%' : '—') + '</td>' +
          '<td class="num">' + (N.num(m.muscle) != null ? N.nf(N.num(m.muscle)) : '—') + '</td>' +
          '<td class="num">' + (N.num(m.visceral) != null ? N.nf(N.num(m.visceral)) : '—') + '</td>' +
          '<td class="num">' + (N.num(m.kcal) != null ? '≈ ' + N.nf(N.num(m.kcal)) : '—') + '</td>' +
          '<td><button class="del" style="width:26px;height:26px" data-act="del-meas" data-id="' + p.id + '" data-mid="' + m.id + '">×</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';
    return html;
  }

  function tabPlan(p) {
    var plans = p.plans || [];
    var html = '';
    if (!N.S.ui.planId) {
      html += '<div class="row between" style="margin-bottom:10px"><div class="h3">' + N.t('plans') + ' <span class="muted">(' + plans.length + ')</span></div>' +
        '<button class="btn sm primary" data-act="plan-new" data-id="' + p.id + '">+ ' + N.t('create_plan') + '</button></div>';
      if (!plans.length) return html + U.empty('book', N.t('no_plans'), N.t('empty_templates_sub'), '');
      return html + '<div class="stack">' + plans.map(function (pl) {
        return '<div class="item" data-act="plan-open" data-id="' + p.id + '" data-pid="' + pl.id + '">' +
          '<div class="avatar tq">' + U.icon('file') + '</div><div class="grow">' +
          '<div class="it-name">' + N.esc(pl.title || N.t('new_plan_title')) + '</div>' +
          '<div class="it-sub"><span>' + N.fmtDate(pl.start) + '</span><span class="dot-sep">' + (pl.days || []).length + ' ' + N.pl((pl.days || []).length, 'day') + '</span>' +
          '<span class="dot-sep">' + P.countItems(pl) + ' ' + N.t('food') + '</span></div></div>' +
          '<span class="chip tq">' + N.t('open') + '</span></div>';
      }).join('') + '</div>';
    }
    var pl = (p.plans || []).filter(function (x) { return x.id === N.S.ui.planId; })[0];
    if (!pl) { N.S.ui.planId = null; return tabPlan(p); }
    var di = N.S.ui.day || 0;
    if (N.S.ui.planEdit) {
      html += '<div class="row between" style="margin-bottom:10px"><button class="btn sm ghost" data-act="plan-back" data-id="' + p.id + '">' + U.icon('back') + ' ' + N.t('back') + '</button>' +
        '<button class="btn sm primary" data-act="plan-save" data-id="' + p.id + '">' + U.icon('check') + ' ' + N.t('save') + '</button></div>';
      html += '<div class="card">' + P.editor(N.S.ui.draft, di) + '</div>';
      html += '<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm ghost grow" data-act="plan-to-template">' + N.t('template_save') + '</button>' +
        '<button class="btn sm danger grow" data-act="plan-delete" data-id="' + p.id + '" data-pid="' + pl.id + '">' + N.t('del_plan') + '</button></div>';
      return html;
    }
    html += '<div class="row between" style="margin-bottom:10px"><button class="btn sm ghost" data-act="plan-back" data-id="' + p.id + '">' + U.icon('back') + ' ' + N.t('plans') + '</button>' +
      '<button class="btn sm" data-act="plan-edit" data-id="' + p.id + '">' + U.icon('edit') + ' ' + N.t('edit') + '</button></div>';
    html += '<div class="card hero" style="margin-bottom:10px"><div class="eyebrow">' + N.esc(p.name) + '</div>' +
      '<div class="plan-title">' + N.esc(pl.title || N.t('new_plan_title')) + '</div>' +
      '<div class="tiny">' + N.t('start') + ': ' + N.fmtLong(pl.start) + ' · ' + (pl.days || []).length + ' ' + N.pl((pl.days || []).length, 'day') + '</div></div>';
    html += '<div class="row" style="gap:8px;margin-bottom:10px">' +
      '<button class="btn sm grow" data-act="plan-share" data-id="' + p.id + '" data-pid="' + pl.id + '">' + U.icon('share') + ' ' + N.t('share_plan') + '</button>' +
      '<button class="btn sm grow" data-act="plan-print" data-id="' + p.id + '" data-pid="' + pl.id + '">' + U.icon('print') + ' ' + N.t('print') + '</button></div>';
    html += P.view(pl);
    return html;
  }

  function tabFollow(p) {
    var list = (p.followups || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var s = N.fuStatus(p);
    var html = '<div class="card" style="margin-bottom:10px"><div class="row between"><div><div class="h3">' + N.t('next_visit') + '</div>' +
      '<div class="tiny">' + (p.nextVisit ? N.fmtLong(p.nextVisit) : N.t('no_next')) + '</div></div>' +
      (s.state === 'overdue' ? '<span class="chip bad">' + s.days + ' ' + N.pl(s.days, 'day') + '</span>' : s.state === 'today' ? '<span class="chip warn">' + N.t('due_today') + '</span>' : s.state === 'soon' ? '<span class="chip tq">' + s.days + '</span>' : '') +
      '</div><div class="row" style="gap:8px;margin-top:11px">' +
      '<button class="btn sm grow" data-act="set-next" data-id="' + p.id + '">' + N.t('next_visit') + '</button>' +
      '<button class="btn sm primary grow" data-act="add-follow" data-id="' + p.id + '">+ ' + N.t('add_followup') + '</button></div></div>';
    if (!list.length) return html + U.empty('calendar', N.t('no_follow'), '', '');
    html += '<div class="stack">' + list.map(function (f) {
      var st = f.status || 'done';
      return '<div class="card tight"><div class="row between"><div class="grow">' +
        '<div class="it-name">' + N.fmtDate(f.date) + ' · <span class="muted" style="font-weight:500">' + N.t(f.mode === 'clinic' ? 'clinic' : 'online') + '</span></div>' +
        (f.note ? '<div class="tiny" style="margin-top:3px;white-space:pre-wrap">' + N.esc(f.note) + '</div>' : '') +
        (f.weight ? '<div class="tiny" style="margin-top:2px">' + N.t('weight') + ': ' + N.esc(f.weight) + ' ' + N.t('kg') + '</div>' : '') +
        '</div><span class="chip ' + (st === 'done' ? 'em' : st === 'missed' ? 'bad' : 'tq') + '">' + N.t(st) + '</span></div></div>';
    }).join('') + '</div>';
    return html;
  }

  /* ================= FOLLOW-UPS BOARD ================= */
  V.followups = function () {
    var ps = allPatients(), today = N.todayISO();
    var buckets = { overdue: [], today: [], soon: [], later: [], none: [] };
    ps.forEach(function (p) {
      var s = N.fuStatus(p);
      (buckets[s.state] || buckets.none).push(p);
    });
    function sortByDate(arr) { return arr.sort(function (a, b) { return (a.nextVisit || '9') < (b.nextVisit || '9') ? -1 : 1; }); }
    sortByDate(buckets.overdue); sortByDate(buckets.soon); sortByDate(buckets.later);
    var html = U.topbar({ title: N.t('follow_ups'), sub: buckets.overdue.length + ' ' + N.t('overdue') }) + '<div class="page">';
    var groups = [['overdue', 'bad', N.t('overdue')], ['today', 'warn', N.t('due_today')], ['soon', 'tq', N.t('due_week')], ['later', '', N.t('planned')]];
    var any = false;
    groups.forEach(function (g) {
      var arr = buckets[g[0]]; if (!arr.length) return; any = true;
      html += '<div class="sec-head"><div class="h2">' + g[2] + ' <span class="muted">(' + arr.length + ')</span></div></div><div class="stack">' +
        arr.map(function (p) {
          var lm = N.lastMeas(p);
          return '<div class="item" data-act="open-patient" data-id="' + p.id + '" data-tab="follow">' +
            '<div class="avatar">' + N.esc(initial(p.name)) + '</div><div class="grow"><div class="it-name">' + N.esc(p.name) + '</div>' +
            '<div class="it-sub"><span>' + (p.nextVisit ? N.fmtDate(p.nextVisit) : '') + '</span>' +
            (lm ? '<span class="dot-sep">' + N.nf(N.num(lm.w)) + ' ' + N.t('kg') + '</span>' : '') + '</div></div>' +
            '<span class="chip ' + g[1] + '">' + (g[0] === 'overdue' ? N.daysBetween(p.nextVisit, today) + ' ' + N.pl(N.daysBetween(p.nextVisit, today), 'day') : N.t('open')) + '</span></div>';
        }).join('') + '</div>';
    });
    if (!any) html += U.empty('check', N.t('no_follow'), '', '');
    return html + '</div>' + U.nav('followups', buckets.overdue.length);
  };

  /* ================= TEMPLATES ================= */
  V.templates = function () {
    var ts = N.S.data.templates || [];
    var html = U.topbar({ title: N.t('templates'), sub: ts.length + ' ' + N.t('plans') }) + '<div class="page">';
    if (!ts.length) {
      html += U.empty('book', N.t('empty_templates'), N.t('empty_templates_sub'), '');
    } else {
      html += '<div class="stack">' + ts.map(function (tp) {
        return '<div class="card tight"><div class="row between"><div class="grow">' +
          '<div class="it-name">' + N.esc(tp.title || N.t('new_plan_title')) + '</div>' +
          '<div class="it-sub"><span>' + (tp.days || []).length + ' ' + N.pl((tp.days || []).length, 'day') + '</span><span class="dot-sep">' + P.countItems(tp) + ' ' + N.pl(P.countItems(tp), 'item') + '</span></div></div></div>' +
          '<div class="row" style="gap:7px;margin-top:10px">' +
          '<button class="btn sm primary grow" data-act="tpl-apply" data-tid="' + tp.id + '">' + N.t('apply') + '</button>' +
          '<button class="btn sm ghost" data-act="tpl-view" data-tid="' + tp.id + '">' + N.t('open') + '</button>' +
          '<button class="btn sm ghost" data-act="tpl-del" data-tid="' + tp.id + '" style="color:var(--bad)">' + U.icon('trash') + '</button>' +
          '</div></div>';
      }).join('') + '</div>';
    }
    return html + '</div>' + U.nav('templates');
  };

  function syncCard() {
    var SY = window.NOVA_SYNC, st = SY ? SY.st : { on: false, last: 0 };
    if (window.NOVA_CLOUD && window.NOVA_CLOUD.st.on) return '';   /* an account replaces device pairing */
    var html = '<div class="card" style="margin-bottom:10px"><div class="row between" style="margin-bottom:6px">' +
      '<div class="h3">' + N.t('sync_title') + '</div>' +
      (st.on ? '<span class="chip em">' + N.t('sync_connected') + '</span>' : '') + '</div>';

    if (!st.on && st.needPair) {
      html += '<div class="tiny" style="margin-bottom:10px;color:var(--warn)">' + N.t('sync_need_pair') + '</div>' +
        '<button class="btn sm primary block" data-act="sync-join">' + N.t('sync_repair') + '</button>';
      return html + '</div>';
    }
    if (!st.on) {
      html += '<div class="tiny" style="margin-bottom:10px">' + N.t('sync_off_text') + '</div>' +
        '<div class="row" style="gap:8px"><button class="btn sm primary grow" data-act="sync-start">' + N.t('sync_start') + '</button>' +
        '<button class="btn sm ghost grow" data-act="sync-join">' + N.t('sync_join') + '</button></div>';
      return html + '</div>';
    }

    html += '<div class="tiny" style="margin-bottom:10px">' + N.t('sync_on_text') + '</div>' +
      '<div class="row between" style="margin-bottom:10px"><span class="tiny">' + N.t('sync_last') + '</span>' +
      '<span class="tiny">' + (st.last ? N.fmtDate(N.isoOf(new Date(st.last))) + ' · ' + new Date(st.last).toTimeString().slice(0, 5) : '—') + '</span></div>' +
      '<div class="row" style="gap:8px;margin-bottom:8px"><button class="btn sm grow" data-act="sync-now">' + N.t('sync_now') + '</button>' +
      '<button class="btn sm grow" data-act="sync-code">' + N.t('sync_code') + '</button></div>';

    var devs = (st.devices || []).filter(function (d) { return !d.revoked; });
    if (devs.length) {
      html += '<div class="hr"></div><div class="tiny" style="margin-bottom:6px">' + N.t('sync_devices') + '</div>' +
        devs.map(function (d) {
          var when = d.last_seen ? N.fmtDate(N.isoOf(new Date(d.last_seen))) + ' · ' + new Date(d.last_seen).toTimeString().slice(0, 5) : N.t('sync_never');
          return '<div class="row between" style="gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,.05)">' +
            '<div class="grow"><div class="tiny" style="color:var(--ink)">' + N.esc(d.name || 'device') + (d.self ? ' · ' + N.t('sync_this_device') : '') + '</div>' +
            '<div class="tiny">' + when + '</div></div>' +
            (d.self ? '' : '<button class="btn sm ghost" data-act="sync-revoke" data-id="' + N.esc(d.id) + '" style="color:var(--bad)">' + N.t('sync_revoke') + '</button>') +
            '</div>';
        }).join('');
    }
    html += '<div class="hr"></div><button class="btn sm ghost block" data-act="sync-off" style="color:var(--bad)">' + N.t('sync_off') + '</button>';
    return html + '</div>';
  }

  /* ================= AUTH (NOVA CORE) ================= */
  V.auth = function () {
    var m = N.S.ui.authMode || 'in';
    return '<div class="page" style="max-width:520px;margin:0 auto">' +
      '<div class="center" style="padding:8px 0 16px"><div class="brand" style="font-size:26px;letter-spacing:4px">NOVA</div>' +
      '<div class="tiny">' + N.t('brand') + '</div></div>' +
      '<div class="card">' +
      '<div class="h3" style="margin-bottom:4px">' + (m === 'in' ? N.t('auth_signin') : N.t('auth_signup')) + '</div>' +
      '<div class="tiny" style="margin-bottom:12px">' + (m === 'in' ? N.t('auth_in_hint') : N.t('auth_up_hint')) + '</div>' +
      '<form id="authform" class="stack">' +
      '<div class="field"><label>' + N.t('auth_email') + '</label><input name="email" type="email" autocomplete="email" dir="ltr" style="text-align:start" value="' + N.esc(N.S.ui.authEmail || '') + '"></div>' +
      '<div class="field"><label>' + N.t('auth_pass') + '</label><input name="pass" type="password" autocomplete="current-password" dir="ltr" style="text-align:start"></div>' +
      (m === 'up' ? '<div class="field"><label>' + N.t('auth_clinic') + '</label><input name="clinic" value="' + N.esc((N.S.data.profile && N.S.data.profile.name) || '') + '"></div>' : '') +
      '<button class="btn primary block" type="submit">' + (m === 'in' ? N.t('auth_go') : N.t('auth_create')) + '</button>' +
      '</form>' +
      '<div class="hr"></div>' +
      '<button class="btn sm ghost block" data-act="auth-mode" data-m="' + (m === 'in' ? 'up' : 'in') + '">' + (m === 'in' ? N.t('auth_new') : N.t('auth_have')) + '</button>' +
      '</div>' +
      '<div class="tiny center" style="margin-top:12px">' + N.t('auth_local_note') + '</div>' +
      '<button class="btn sm ghost block" data-act="nav" data-r="settings" style="margin-top:8px">' + N.t('cancel') + '</button>' +
      '</div>';
  };

  function accountCard() {
    var CL = window.NOVA_CLOUD, st = CL ? CL.st : { on: false };
    var html = '<div class="card" style="margin-bottom:10px"><div class="row between" style="margin-bottom:6px">' +
      '<div class="h3">' + N.t('account') + '</div>' +
      (st.on ? '<span class="chip em">' + N.t('auth_on') + '</span>' : '') + '</div>';
    if (st.on) {
      html += '<div class="tiny" style="margin-bottom:4px;direction:ltr;text-align:start">' + N.esc(st.email || '') + '</div>' +
        '<div class="row between" style="margin-bottom:10px"><span class="tiny">' + N.t('role_now') + ': ' +
        (st.activeRole === 'patient' ? N.t('role_patient') : N.t('role_practitioner')) + '</span>' +
        ((st.roles || []).length > 1 ? '<button class="link" data-act="role-switch">' + N.t('role_switch') + '</button>' : '') + '</div>' +
        '<button class="btn sm ghost block" data-act="auth-out" style="color:var(--bad)">' + N.t('auth_out') + '</button>';
    } else {
      html += '<div class="tiny" style="margin-bottom:10px">' + N.t('auth_card_off') + '</div>' +
        '<div class="row" style="gap:8px"><button class="btn sm primary grow" data-act="auth-open" data-m="in">' + N.t('auth_signin') + '</button>' +
        '<button class="btn sm ghost grow" data-act="auth-open" data-m="up">' + N.t('auth_signup') + '</button></div>';
    }
    return html + '</div>';
  }

  /* ================= AUDIT TRAIL ================= */
  var FIELD_AR = {
    name: 'الاسم', phone: 'الموبايل', height: 'الطول', birth: 'الميلاد', goal: 'الهدف', target: 'الوزن المستهدف',
    next_visit: 'المتابعة الجاية', note: 'ملاحظات', conditions: 'الأمراض', meds: 'الأدوية', allergies: 'الحساسية',
    w: 'الوزن', fat: 'دهون الجسم', muscle: 'العضلات', visceral: 'الدهون الحشوية', water: 'المياه', bmr: 'الحرق',
    waist: 'الوسط', hip: 'الأرداف', arm: 'الذراع', thigh: 'الفخذ', date: 'التاريخ', status: 'الحالة',
    mode: 'النوع', weight: 'الوزن', title: 'العنوان', start: 'البداية', next: 'المتابعة الجاية', sex: 'النوع'
  };
  var SKIP = { id: 1, org_id: 1, updated_at: 1, created_at: 1, user_id: 1, deleted: 1, extra: 1 };
  var VALUE_AR = {
    goal: { loss: 'خسارة وزن', gain: 'زيادة وزن', maintain: 'تثبيت', health: 'صحة عامة' },
    sex: { f: 'أنثى', m: 'ذكر' },
    status: { done: 'تمت', missed: 'متأخرة', planned: 'قادمة' },
    mode: { online: 'أونلاين', clinic: 'عيادة' }
  };
  function fieldValue(k, v) {
    if (v == null || v === '') return '—';
    var m = VALUE_AR[k];
    if (m && m[String(v)]) return m[String(v)];
    if (Object.prototype.toString.call(v) === '[object Array]') return v.join('، ');
    return String(v);
  }

  function actLabel(a) {
    var en = N.S.ui.lang === 'en';
    var t = {
      'patients.insert': ['ملف مريض جديد', 'Patient file created'],
      'patients.update': ['تعديل بيانات المريض', 'Patient details edited'],
      'patients.delete': ['حذف ملف مريض', 'Patient file deleted'],
      'measurements.insert': ['قياس جديد', 'Measurement added'],
      'measurements.update': ['تعديل قياس', 'Measurement edited'],
      'measurements.delete': ['حذف قياس', 'Measurement deleted'],
      'plans.insert': ['خطة جديدة', 'Plan created'],
      'plans.update': ['تعديل خطة', 'Plan edited'],
      'plans.delete': ['حذف خطة', 'Plan deleted'],
      'followups.insert': ['متابعة جديدة', 'Follow-up added'],
      'followups.update': ['تعديل متابعة', 'Follow-up edited'],
      'followups.delete': ['حذف متابعة', 'Follow-up deleted']
    }[a];
    return t ? (en ? t[1] : t[0]) : a;
  }

  function diffLine(before, after) {
    if (!before || !after) return '';
    var out = [];
    Object.keys(after).forEach(function (k) {
      if (SKIP[k] || out.length >= 3) return;
      var a = JSON.stringify(before[k]), b = JSON.stringify(after[k]);
      if (a === b) return;
      var label = FIELD_AR[k] || k;
      var fa = fieldValue(k, before[k]);
      var fb = fieldValue(k, after[k]);
      if (fa.length > 18) fa = fa.slice(0, 18) + '…';
      if (fb.length > 18) fb = fb.slice(0, 18) + '…';
      out.push(label + ': ' + fa + ' ← ' + fb);
    });
    return out.join(' · ');
  }

  function msgCard(p) {
    var CL = window.NOVA_CLOUD;
    if (!CL || !CL.st.on) return '';
    var list = CL.st.msgs[p.id];
    var html = '<div class="card" style="margin-bottom:10px"><div class="row between" style="margin-bottom:8px">' +
      '<div class="h3">' + N.t('msgs') + '</div>' + (list ? '<span class="chip">' + list.length + '</span>' : '') + '</div>';
    if (!list) return html + '<div class="tiny">' + N.t('audit_loading') + '</div></div>';
    if (!list.length) html += '<div class="tiny" style="margin-bottom:8px">' + N.t('no_msgs') + '</div>';
    else html += '<div style="max-height:260px;overflow:auto;margin-bottom:8px">' + list.map(function (m) {
      var mine = m.sender === 'clinic';
      return '<div class="msg ' + (mine ? 'me' : 'her') + '">' + N.esc(m.body) +
        (m.photo ? '<img src="' + N.esc(m.photo) + '" style="width:100%;border-radius:12px;margin-top:6px">' : '') +
        '<span class="t">' + (m.at ? N.fmtDate(N.isoOf(new Date(m.at))) + ' · ' + new Date(m.at).toTimeString().slice(0, 5) : '') + '</span></div>';
    }).join('') + '</div>';
    html += '<form id="msgreply" class="row" style="gap:8px"><input name="t" class="grow" placeholder="' + N.t('msg_ph') + '">' +
      '<button class="btn sm primary" type="submit">' + N.t('send') + '</button></form></div>';
    return html;
  }

  function auditCard(p) {
    var CL = window.NOVA_CLOUD;
    if (!CL || !CL.st.on) return '';
    var list = CL.st.audit[p.id];
    var html = '<div class="card" style="margin-bottom:10px"><div class="row between" style="margin-bottom:6px">' +
      '<div class="h3">' + N.t('audit_title') + '</div>' +
      (list ? '<span class="chip">' + list.length + '</span>' : '') + '</div>';
    if (!list) return html + '<div class="tiny">' + N.t('audit_loading') + '</div></div>';
    if (!list.length) return html + '<div class="tiny">' + N.t('audit_none') + '</div></div>';
    html += list.slice(0, 10).map(function (a) {
      var when = a.at ? N.fmtDate(N.isoOf(new Date(a.at))) + ' · ' + new Date(a.at).toTimeString().slice(0, 5) : '';
      var who = String(a.actor_email || '').split('@')[0];
      var diff = a.action.slice(-6) === 'update' ? diffLine(a.before, a.after) : '';
      return '<div style="padding:7px 0;border-top:1px solid rgba(255,255,255,.06)">' +
        '<div class="row between"><div class="tiny" style="color:var(--ink)">' + N.esc(actLabel(a.action)) + '</div>' +
        '<div class="tiny">' + when + '</div></div>' +
        (diff ? '<div class="tiny" style="margin-top:3px">' + N.esc(diff) + '</div>' : '') +
        '<div class="tiny" style="margin-top:2px;opacity:.65">' + N.esc(who) +
        (a.role ? ' · ' + (a.role === 'patient' ? N.t('role_patient') : N.t('role_practitioner')) : '') + '</div></div>';
    }).join('');
    if (list.length > 10) html += '<div class="tiny center" style="margin-top:8px">' + N.t('audit_more') + '</div>';
    return html + '</div>';
  }

  /* ================= TEAM ================= */
  V.team = function () {
    var CL = window.NOVA_CLOUD;
    var list = (CL && CL.st.team) || null;
    var html = U.topbar({ back: true, title: N.t('team_title'), sub: N.t('team_sub') }) + '<div class="page">';
    if (!CL || !CL.st.on) return html + U.empty('users', N.t('team_off'), '', '') + '</div>';
    if (!CL.st.owner) return html + U.empty('users', N.t('team_owner_only'), '', '') + '</div>';
    html += '<div class="row" style="gap:8px;margin-bottom:12px">' +
      '<button class="btn primary grow" data-act="invite-new">+ ' + N.t('team_invite') + '</button></div>';
    if (!list) return html + '<div class="tiny">' + N.t('team_loading') + '</div></div>';
    html += list.map(function (m) {
      var when = m.last ? N.fmtDate(N.isoOf(new Date(m.last))) : N.t('team_never');
      var assigned = Number(m.assigned || 0);
      return '<div class="card" style="margin-bottom:10px">' +
        '<div class="row between" style="margin-bottom:4px"><div class="grow">' +
        '<div class="pname" style="font-size:15px;direction:ltr;text-align:start">' + N.esc(m.email || m.user_id) + '</div>' +
        '<div class="tiny">' + (m.owner ? N.t('team_owner') : (m.role === 'patient' ? N.t('role_patient') : N.t('role_practitioner'))) + '</div></div>' +
        (m.owner ? '<span class="chip em">' + N.t('team_you') + '</span>' : '') + '</div>' +
        '<div class="row between" style="margin-top:6px"><span class="tiny">' + N.t('team_assigned') + ': ' + (assigned ? assigned : N.t('team_all')) + '</span>' +
        '<span class="tiny">' + N.t('team_last') + ': ' + when + '</span></div>' +
        (m.owner ? '' : '<div class="row" style="gap:8px;margin-top:10px">' +
          '<button class="btn sm grow" data-act="team-patients" data-id="' + m.user_id + '">' + N.t('team_pick') + '</button>' +
          '<button class="btn sm ghost" data-act="team-remove" data-id="' + m.user_id + '" style="color:var(--bad)">' + N.t('team_remove') + '</button></div>') +
        '</div>';
    }).join('');
    return html + '</div>';
  };

  V.join = function (token) {
    var CL = window.NOVA_CLOUD;
    var html = '<div class="page" style="max-width:520px;margin:0 auto">' +
      '<div class="center" style="padding:8px 0 16px"><div class="brand" style="font-size:26px;letter-spacing:4px">NOVA</div>' +
      '<div class="tiny">' + N.t('join_title') + '</div></div>' +
      '<div class="card"><div class="tiny" style="margin-bottom:12px">' + N.t('join_hint') + '</div>';
    if (CL && CL.st.on) {
      html += '<button class="btn primary block" data-act="join-accept" data-t="' + N.esc(token) + '">' + N.t('join_go') + '</button>';
    } else {
      html += '<form id="joinform" class="stack">' +
        '<div class="field"><label>' + N.t('auth_email') + '</label><input name="email" type="email" dir="ltr" style="text-align:start"></div>' +
        '<div class="field"><label>' + N.t('auth_pass') + '</label><input name="pass" type="password" dir="ltr" style="text-align:start"></div>' +
        '<button class="btn primary block" type="submit" data-t="' + N.esc(token) + '">' + N.t('join_create') + '</button></form>' +
        '<div class="tiny" style="margin-top:10px">' + N.t('join_note') + '</div>' +
        '<button class="btn sm ghost block" style="margin-top:10px" data-act="join-signin" data-t="' + N.esc(token) + '">' + N.t('auth_signin') + '</button>';
    }
    return html + '</div></div>';
  };

  V.audit = function () {
    var CL = window.NOVA_CLOUD, ui = N.S.ui;
    var f = ui.audit || (ui.audit = { patient: '', from: '', to: '' });
    var html = U.topbar({ back: true, title: N.t('audit_all'), sub: N.t('audit_all_sub') }) + '<div class="page">';
    html += '<div class="card" style="margin-bottom:10px"><div class="row" style="gap:8px;flex-wrap:wrap">' +
      '<select id="audit-patient" class="grow" style="min-width:140px"><option value="">' + N.t('audit_any_patient') + '</option>' +
      (N.S.data.patients || []).map(function (p) { return '<option value="' + p.id + '"' + (f.patient === p.id ? ' selected' : '') + '>' + N.esc(p.name) + '</option>'; }).join('') +
      '</select>' +
      '<input id="audit-from" type="date" value="' + N.esc(f.from || '') + '">' +
      '<input id="audit-to" type="date" value="' + N.esc(f.to || '') + '">' +
      '<button class="btn sm primary" data-act="audit-apply">' + N.t('apply') + '</button>' +
      '<button class="btn sm ghost" data-act="audit-export">' + U.icon('download') + ' CSV</button>' +
      '</div></div>';
    var list = ui.auditRows;
    if (!list) return html + '<div class="tiny">' + N.t('audit_loading') + '</div></div>';
    if (!list.length) return html + '<div class="card"><div class="tiny">' + N.t('audit_none') + '</div></div></div>';
    var byId = {};
    (N.S.data.patients || []).forEach(function (p) { byId[p.id] = p.name; });
    html += '<div class="card"><div class="row between" style="margin-bottom:8px"><div class="h3">' + N.t('audit_all') + '</div>' +
      '<span class="chip">' + list.length + '</span></div>' +
      list.map(function (a) {
        var when = a.at ? N.fmtDate(N.isoOf(new Date(a.at))) + ' · ' + new Date(a.at).toTimeString().slice(0, 5) : '';
        var diff = a.action.slice(-6) === 'update' ? diffLine(a.before, a.after) : '';
        return '<div style="padding:8px 0;border-top:1px solid rgba(255,255,255,.06)">' +
          '<div class="row between"><div class="tiny" style="color:var(--ink)">' + N.esc(actLabel(a.action)) +
          (byId[a.patient_id] ? ' · ' + N.esc(byId[a.patient_id]) : '') + '</div><div class="tiny">' + when + '</div></div>' +
          (diff ? '<div class="tiny" style="margin-top:3px">' + N.esc(diff) + '</div>' : '') +
          '<div class="tiny" style="margin-top:2px;opacity:.65">' + N.esc(String(a.actor_email || '').split('@')[0]) + '</div></div>';
      }).join('') + '</div></div>';
    return html;
  };

  /* ================= SETTINGS ================= */
  V.settings = function () {
    var pr = N.S.data.profile, ps = allPatients();
    var measCount = 0; ps.forEach(function (p) { measCount += (p.measurements || []).length; });
    var html = U.topbar({ title: N.t('settings') }) + '<div class="page">';
    html += '<div class="card" style="margin-bottom:10px"><div class="row" style="gap:12px">' +
      '<div class="avatar" style="width:52px;height:52px;flex:0 0 52px;border-radius:18px;font-size:19px">' + N.esc(initial(pr.name)) + '</div>' +
      '<div class="grow"><div class="pname" style="font-size:17px">' + N.esc(pr.name) + '</div><div class="tiny">' + N.esc(pr.phone) + '</div></div>' +
      '<button class="icon-btn" data-act="edit-profile">' + U.icon('edit') + '</button></div>' +
      '<div class="metrics" style="margin-top:12px">' +
      '<div class="metric"><div class="v">' + ps.length + '</div><div class="k">' + N.t('patient') + '</div></div>' +
      '<div class="metric"><div class="v">' + measCount + '</div><div class="k">' + N.t('measurements') + '</div></div>' +
      '<div class="metric"><div class="v">' + (N.S.data.templates || []).length + '</div><div class="k">' + N.t('templates') + '</div></div></div></div>';

    html += '<div class="card" style="margin-bottom:10px"><div class="h3" style="margin-bottom:10px">' + N.t('language') + '</div>' +
      '<div class="row" style="gap:8px"><button class="btn grow ' + (pr.lang !== 'en' ? 'primary' : '') + '" data-act="lang-set" data-lang="ar">العربية</button>' +
      '<button class="btn grow ' + (pr.lang === 'en' ? 'primary' : '') + '" data-act="lang-set" data-lang="en">English</button></div></div>';

    html += '<div class="card" style="margin-bottom:10px"><div class="row between"><div><div class="h3">' + N.t('pin') + '</div>' +
      '<div class="tiny">' + (pr.pin ? '••••' : N.t('no_pin_yet')) + '</div></div>' +
      '<button class="btn sm" data-act="change-pin">' + N.t('change_pin') + '</button></div>' +
      '<div class="hr"></div><button class="btn sm ghost block" data-act="lock">' + U.icon('lock') + ' ' + N.t('lock') + '</button></div>';

    html += accountCard();
    if (window.NOVA_CLOUD && window.NOVA_CLOUD.st.on && window.NOVA_CLOUD.st.owner) {
      html += '<div class="card" style="margin-bottom:10px"><div class="row between"><div><div class="h3">' + N.t('team_title') + '</div>' +
        '<div class="tiny">' + N.t('team_sub') + '</div></div>' +
        '<button class="btn sm" data-act="nav" data-r="team">' + N.t('open') + '</button></div></div>';
      html += '<div class="card" style="margin-bottom:10px"><div class="row between"><div><div class="h3">' + N.t('audit_all') + '</div>' +
        '<div class="tiny">' + N.t('audit_all_sub') + '</div></div>' +
        '<button class="btn sm" data-act="nav" data-r="audit">' + N.t('open') + '</button></div></div>';
    }
    html += syncCard();
    html += '<div class="card" style="margin-bottom:10px"><div class="h3" style="margin-bottom:4px">' + N.t('backup') + '</div>' +
      '<div class="tiny" style="margin-bottom:10px">' + N.t('backup_hint') + '</div>' +
      '<div class="row" style="gap:8px"><button class="btn sm grow" data-act="export">' + U.icon('download') + ' ' + N.t('export') + '</button>' +
      '<button class="btn sm grow" data-act="import">' + U.icon('upload') + ' ' + N.t('import') + '</button></div>' +
      '<div class="tiny" style="margin-top:10px;color:var(--warn)">' + N.t('data_local_note') + '</div></div>';

    html += '<div class="card" style="margin-bottom:10px"><div class="h3" style="margin-bottom:4px">' + N.t('demo') + '</div>' +
      '<div class="tiny" style="margin-bottom:10px">' + N.t('demo_note') + '</div>' +
      '<button class="btn sm ghost" data-act="load-demo">' + N.t('load_demo') + '</button></div>';

    html += '<div class="card"><div class="h3" style="margin-bottom:6px">' + N.t('install') + '</div>' +
      '<div class="tiny">' + N.t('install_hint') + '</div><div class="hr"></div>' +
      '<div class="tiny">' + N.t('about') + ' · v1.0 · ' + N.t('brand') + '</div></div>';
    return html + '</div>' + U.nav('settings');
  };

  /* ================= REPORT ================= */
  V.report = function (id, planId) {
    var p = N.patient(id);
    if (!p) return U.empty('search', N.t('no_data'), '', '');
    var lm = N.lastMeas(p), b = N.bmi(p), prog = N.targetProgress(p);
    var asc = (p.measurements || []).slice().sort(function (a, b2) { return a.date < b2.date ? -1 : 1; });
    var wp = asc.filter(function (m) { return N.num(m.w) != null; }).map(function (m) { return { x: N.fmtDate(m.date), y: N.num(m.w), label: N.fmtDate(m.date) }; });
    var plans = planId ? (p.plans || []).filter(function (x) { return x.id === planId; }) : (p.plans || []).slice(-1);
    var html = '<div class="page">';
    html += '<div class="row no-print" style="gap:8px;margin-bottom:14px"><button class="btn ghost" data-act="back">' + U.icon('back') + ' ' + N.t('back') + '</button>' +
      '<button class="btn primary grow" data-act="print">' + U.icon('print') + ' ' + N.t('print') + '</button></div>';
    html += '<div class="print-head" style="margin-bottom:14px"><div class="row between"><div><div class="h2">' + N.t('brand') + '</div>' +
      '<div class="tiny">' + N.esc(N.S.data.profile.name) + ' · ' + N.esc(N.S.data.profile.phone) + '</div></div>' +
      '<div class="tiny">' + N.t('generated') + ': ' + N.fmtLong(N.todayISO()) + '</div></div><div class="hr"></div></div>';
    html += '<div class="card" style="margin-bottom:10px"><div class="row between"><div><div class="pname">' + N.esc(p.name) + '</div>' +
      '<div class="pmeta"><span>' + goalLabel(p.goal) + '</span>' + (p.age ? '<span class="dot-sep">' + p.age + ' ' + N.t('years') + '</span>' : '') +
      (p.height ? '<span class="dot-sep">' + p.height + ' ' + N.t('cm') + '</span>' : '') + (p.phone ? '<span class="dot-sep">' + N.esc(p.phone) + '</span>' : '') + '</div></div>' +
      '<div class="center"><div class="tiny">' + N.t('report') + '</div><div class="h3">' + N.fmtDate(N.todayISO(), { year: 'numeric', month: '2-digit', day: '2-digit' }) + '</div></div></div>';
    html += '<div class="metrics" style="margin-top:12px">' +
      '<div class="metric"><div class="v tnum">' + (lm ? N.nf(N.num(lm.w)) : '—') + '</div><div class="k">' + N.t('weight') + ' (' + N.t('kg') + ')</div></div>' +
      '<div class="metric"><div class="v tnum">' + (b != null ? N.nf(b) : '—') + '</div><div class="k">' + N.t('bmi') + '</div></div>' +
      '<div class="metric"><div class="v tnum">' + (lm && N.num(lm.fat) != null ? N.nf(N.num(lm.fat)) + '%' : '—') + '</div><div class="k">' + N.t('body_fat') + ' (%)</div></div>' +
      '<div class="metric"><div class="v tnum">' + (lm && N.num(lm.muscle) != null ? N.nf(N.num(lm.muscle)) + ' ' + N.t('kg') : '—') + '</div><div class="k">' + N.t('muscle') + '</div></div>' +
      '<div class="metric"><div class="v tnum">' + (lm && N.num(lm.visceral) != null ? N.nf(N.num(lm.visceral)) : '—') + '</div><div class="k">' + N.t('visceral') + '</div></div>' +
      '<div class="metric"><div class="v tnum">' + (prog != null ? prog + '%' : '—') + '</div><div class="k">' + N.t('progress_to_target') + '</div></div></div></div>';

    if (wp.length > 1) html += '<div class="card" style="margin-bottom:10px"><div class="h3" style="margin-bottom:6px">' + N.t('weight') + ' (' + N.t('kg') + ')</div>' + U.lineChart(wp, { color: '#0f9f74' }) + '</div>';
    if (asc.length) {
      html += '<div class="card" style="margin-bottom:10px"><div class="h3" style="margin-bottom:8px">' + N.t('measurements') + '</div><div class="tbl-wrap"><table class="tbl"><thead><tr>' +
        '<th>' + N.t('date') + '</th><th>' + N.t('weight') + ' (' + N.t('kg') + ')</th><th>' + N.t('body_fat') + ' (%)</th><th>' + N.t('muscle') + ' (' + N.t('kg') + ')</th><th>' + N.t('visceral') + '</th><th>' + N.t('water') + ' (%)</th><th>' + N.t('bmr') + ' (' + N.t('kcal') + ')</th></tr></thead><tbody>' +
        asc.map(function (m) {
          return '<tr><td>' + N.fmtDate(m.date) + '</td><td class="num">' + (N.num(m.w) != null ? N.nf(N.num(m.w)) : '—') + '</td><td class="num">' + (N.num(m.fat) != null ? N.nf(N.num(m.fat)) + '%' : '—') + '</td>' +
            '<td class="num">' + (N.num(m.muscle) != null ? N.nf(N.num(m.muscle)) : '—') + '</td><td class="num">' + (N.num(m.visceral) != null ? N.nf(N.num(m.visceral)) : '—') + '</td>' +
            '<td class="num">' + (N.num(m.water) != null ? N.nf(N.num(m.water)) + '%' : '—') + '</td><td class="num">' + (N.num(m.bmr) != null ? N.nf(N.num(m.bmr)) : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }
    var med = [];
    if ((p.conditions || []).length) med.push([N.t('conditions'), p.conditions]);
    if ((p.meds || []).length) med.push([N.t('meds'), p.meds]);
    if ((p.allergies || []).length) med.push([N.t('allergies'), p.allergies]);
    if (med.length) {
      html += '<div class="card" style="margin-bottom:10px"><div class="h3" style="margin-bottom:8px">' + N.t('medical') + '</div>' +
        med.map(function (m) { return '<div style="margin-bottom:6px"><span class="tiny">' + m[0] + ': </span>' + m[1].map(function (x) { return '<span class="chip">' + N.esc(x) + '</span>'; }).join(' ') + '</div>'; }).join('') + '</div>';
    }
    if (plans.length) {
      html += '<div class="sec-head"><div class="h2">' + N.t('plan') + '</div></div>';
      plans.forEach(function (pl) { html += '<div class="plan-title" style="font-size:19px;margin:4px 2px 8px">' + N.esc(pl.title || '') + '</div>' + P.view(pl); });
    }
    if ((p.followups || []).length) {
      html += '<div class="card" style="margin-top:10px"><div class="h3" style="margin-bottom:8px">' + N.t('follow_ups') + '</div>' +
        (p.followups || []).slice().sort(function (a, b2) { return a.date < b2.date ? 1 : -1; }).slice(0, 8).map(function (f) {
          return '<div class="row between" style="padding:5px 0;border-bottom:1px solid var(--line-2)"><span class="tiny">' + N.fmtDate(f.date) + ' · ' + N.t(f.mode === 'clinic' ? 'clinic' : 'online') + '</span>' +
            '<span class="tiny">' + N.t(f.status || 'done') + '</span></div>' + (f.note ? '<div class="tiny" style="padding-bottom:5px;color:var(--ink-2)">' + N.esc(f.note) + '</div>' : '');
        }).join('') + '</div>';
    }
    html += '<div class="card tight" style="margin-top:10px"><div class="tiny">' + N.t('report_note') + '</div>' +
      '<div class="hr"></div><div class="tiny">' + N.t('signed_by') + '</div></div></div>';
    return html;
  };

  /* ================= CLIENT SHARE VIEW ================= */
  V.share = function () {
    var sh = N.S.ui.share;
    if (!sh) return '<div class="client page"><div class="card center" style="margin-top:40px"><div class="h2">' + N.t('no_data') + '</div></div></div>';
    var html = '<div class="client page">';
    html += '<div class="bar"><div class="bar-id"><div class="brand">' + U.mark() + '<div><div class="brand-name">' + N.t('brand') + '</div>' +
      '<div class="brand-sub">' + N.esc(sh.c || N.S.data.profile.name) + '</div></div></div></div></div>';
    html += '<div class="card hero" style="margin-bottom:12px"><div class="eyebrow">' + N.esc(sh.name) + '</div>' +
      '<div class="plan-title">' + N.esc(sh.title || N.t('new_plan_title')) + '</div>' +
      (sh.start ? '<div class="tiny">' + N.t('start') + ': ' + N.fmtLong(sh.start) + '</div>' : '') + '</div>';
    html += P.view(sh);
    html += '<div class="card tight center" style="margin-top:12px"><div class="tiny">' + N.esc(sh.c || '') + ' · ' + N.esc(sh.p || '') + '</div>' +
      (sh.p ? '<a class="btn sm primary" style="margin-top:9px" href="' + waLink('') + '" target="_blank" rel="noopener">' + U.icon('wa') + ' ' + N.t('wa') + '</a>' : '') + '</div>';
    html += '</div><div class="wm">' + N.t('brand') + '</div>';
    return html;
  };

  V.helpers = { waLink: waLink, waNumber: waNumber, goalLabel: goalLabel, initial: initial, allPatients: allPatients };
  return V;
})();
