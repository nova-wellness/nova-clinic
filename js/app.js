/* Nova Clinic — boot, router, actions */
(function () {
  'use strict';
  var N = window.NOVA, U = window.NOVA_UI, P = window.NOVA_PLAN, V = window.NOVA_VIEWS;
  var S = N.S, ui = S.ui;

  N.load();
  var SY = window.NOVA_SYNC;
  if (SY) SY.load();
  var CL = window.NOVA_CLOUD;
  if (CL) CL.load();
  ui.unlocked = N.sessionOK();
  ui.route = N.parseHash();

  function refreshDir() {
    document.documentElement.lang = ui.lang === 'en' ? 'en' : 'ar';
    document.documentElement.dir = N.isRTL() ? 'rtl' : 'ltr';
  }
  refreshDir();

  function render() {
    var r = N.parseHash();
    ui.route = r;
    var app = document.getElementById('app');
    if (r.name === 'share') {
      if (!ui.share && r.params[0]) {
        P.unpack(r.params[0]).then(function (payload) { ui.share = P.expand(payload); render(); })
          .catch(function () { ui.share = null; render(); });
        return;
      }
      app.innerHTML = V.share();
      return;
    }
    var locked = !ui.unlocked && !N.sessionOK();
    if (locked && r.name !== 'lock') { location.hash = '#/lock'; return; }
    if (!locked && r.name === 'lock' && S.data.profile.pin) { location.hash = '#/dash'; return; }
    var html = '';
    try {
      if (r.name === 'lock') html = V.lock();
      else if (r.name === 'dash') html = V.dash();
      else if (r.name === 'patients') html = V.patients();
      else if (r.name === 'p') html = V.patient(r.params[0], r.params[1] || 'overview');
      else if (r.name === 'followups') html = V.followups();
      else if (r.name === 'templates') html = V.templates();
      else if (r.name === 'settings') html = V.settings();
      else if (r.name === 'auth') html = V.auth();
      else if (r.name === 'team') html = V.team();
      else if (r.name === 'audit') html = V.audit();
      else if (r.name === 'join') html = V.join(r.params[0] || '');
      else if (r.name === 'report') html = V.report(r.params[0], r.params[1]);
      else html = V.dash();
    } catch (err) {
      html = '<div class="page"><div class="card"><div class="h3">' + N.t('no_data') + '</div><div class="tiny">' + N.esc(err.message) + '</div></div></div>';
    }
    app.innerHTML = html;
    var af = document.getElementById('authform');
    if (af) af.addEventListener('submit', doAuth);
    var jf = document.getElementById('joinform');
    if (jf) jf.addEventListener('submit', doJoin);
    var mr = document.getElementById('msgreply');
    if (mr) mr.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var t = String(new FormData(ev.target).get('t') || '').trim();
      if (!t || !CL) return;
      var pid4 = (N.parseHash().params[0] || '');
      CL.sendMessage(pid4, t).then(function (ok) { if (ok) { CL.st.msgsAt[pid4] = 0; CL.patientMessages(pid4).then(function () { render(); }); } });
    });
    document.body.classList.toggle('has-nav', r.name !== 'lock' && r.name !== 'report' && r.name !== 'share');
    document.body.classList.toggle('has-fab', r.name === 'dash' || r.name === 'patients');
    if (ui.pinErr) { var lb = document.getElementById('lockbox'); if (lb) lb.classList.add('shake'); }
    if (r.name !== 'patients') window.scrollTo(0, 0);
    if (r.name === 'settings' && SY && SY.st.on && Date.now() - (SY.st.devicesAt || 0) > 4000) SY.refreshDevices();
    if (r.name === 'team' && CL && CL.st.on && Date.now() - (CL.st.teamAt || 0) > 3000) { CL.st.teamAt = Date.now(); CL.team().then(function () { render(); }); }
    if (r.name === 'audit' && CL && CL.st.on && Date.now() - (ui.auditAt || 0) > 3000) {
      ui.auditAt = Date.now();
      CL.auditAll(ui.audit).then(function (rows) { ui.auditRows = rows; render(); });
    }
    if (r.name === 'settings' && CL && CL.st.on && Date.now() - (CL.st.membersAt || 0) > 5000) { CL.st.membersAt = Date.now(); CL.members().then(function () { render(); }); }
    if (r.name === 'p' && CL && CL.st.on && (r.params[1] || 'overview') === 'overview' && r.params[0]) {
      var pid = r.params[0];
      if (Date.now() - (CL.st.msgsAt[pid] || 0) > 4000) {
        CL.st.msgsAt[pid] = Date.now();
        CL.patientMessages(pid).then(function () { render(); });
      }
      if (Date.now() - (CL.st.auditAt[pid] || 0) > 4000) {
        CL.st.auditAt[pid] = Date.now();
        CL.loadAudit(pid).then(function (res) { if (res.changed) render(); });
      }
    }
  }
  window.NOVA_RENDER = render;
  window.addEventListener('hashchange', function () { render(); });

  function close() { U.closeSheet(); }
  function after(msg) { N.save(); if (SY) SY.push(); if (CL && CL.st.on) CL.push(); close(); render(); if (msg) N.toast(msg); }
  function tomb(id) { S.data.tomb = S.data.tomb || {}; S.data.tomb[id] = Date.now(); }

  /* ---------- patient form ---------- */
  function patientSheet(p) {
    p = p || {};
    var isNew = !p.id;
    var html = U.sheetHead(isNew ? N.t('new_patient') : N.t('edit'), isNew ? N.t('empty_patients_sub') : '') +
      '<form id="pform" class="form-grid">' +
      '<div class="field full"><label>' + N.t('name') + '</label><input name="name" required value="' + N.esc(p.name || '') + '" autocomplete="off"></div>' +
      '<div class="field"><label>' + N.t('phone') + '</label><input name="phone" inputmode="tel" value="' + N.esc(p.phone || '') + '" placeholder="' + N.esc(N.t('phone_hint')) + '"></div>' +
      '<div class="field"><label>' + N.t('age') + '</label><input name="age" inputmode="numeric" value="' + (p.age || '') + '"></div>' +
      '<div class="field"><label>' + N.t('sex') + '</label><select name="sex"><option value="f"' + (p.sex !== 'm' ? ' selected' : '') + '>' + N.t('female') + '</option><option value="m"' + (p.sex === 'm' ? ' selected' : '') + '>' + N.t('male') + '</option></select></div>' +
      '<div class="field"><label>' + N.t('height') + ' (' + N.t('cm') + ')</label><input name="height" inputmode="decimal" value="' + (p.height || '') + '"></div>' +
      '<div class="field"><label>' + N.t('goal') + '</label><select name="goal">' +
      ['loss', 'gain', 'maintain', 'health'].map(function (g) { return '<option value="' + g + '"' + (p.goal === g ? ' selected' : '') + '>' + N.t('goal_' + g) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>' + N.t('target') + ' (' + N.t('kg') + ')</label><input name="targetWeight" inputmode="decimal" value="' + (p.targetWeight || '') + '"></div>' +
      '<div class="field"><label>' + N.t('start') + '</label><input name="startDate" type="date" value="' + (p.startDate || N.todayISO()) + '"></div>' +
      '<div class="field"><label>' + N.t('activity') + '</label><select name="activity">' +
      ['low', 'mid', 'high'].map(function (a) { return '<option value="' + a + '"' + (p.activity === a ? ' selected' : '') + '>' + N.t(a) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field full"><label>' + N.t('notes') + '</label><textarea name="notes" placeholder="' + N.esc(N.t('notes_ph')) + '">' + N.esc(p.notes || '') + '</textarea></div>' +
      '<div class="full row" style="gap:8px"><button type="submit" class="btn primary grow">' + N.t('save') + '</button>' +
      '<button type="button" class="btn ghost" data-act="sheet-close">' + N.t('cancel') + '</button></div></form>';
    U.sheet(html);
    document.getElementById('pform').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      var data = { name: (f.get('name') || '').trim(), phone: (f.get('phone') || '').trim(), age: N.num(f.get('age')),
        sex: f.get('sex'), height: N.num(f.get('height')), goal: f.get('goal'), targetWeight: N.num(f.get('targetWeight')),
        startDate: f.get('startDate'), activity: f.get('activity'), notes: (f.get('notes') || '').trim() };
      if (!data.name) { N.toast(N.t('name')); return; }
      if (isNew) {
        var np = Object.assign({ id: N.uid('p'), createdAt: new Date().toISOString(), conditions: [], meds: [], allergies: [], measurements: [], plans: [], followups: [], nextVisit: null }, data);
        S.data.patients.push(np);
        after(N.t('saved'));
        location.hash = '#/p/' + np.id + '/overview';
      } else {
        Object.assign(N.patient(p.id), data);
        after(N.t('saved'));
      }
    });
  }

  function medicalSheet(p) {
    var html = U.sheetHead(N.t('medical'), N.esc(p.name)) +
      '<form id="mform" class="stack">' +
      '<div class="field"><label>' + N.t('conditions') + '</label><input name="conditions" value="' + N.esc((p.conditions || []).join('، ')) + '"></div>' +
      '<div class="field"><label>' + N.t('meds') + '</label><input name="meds" value="' + N.esc((p.meds || []).join('، ')) + '"></div>' +
      '<div class="field"><label>' + N.t('allergies') + '</label><input name="allergies" value="' + N.esc((p.allergies || []).join('، ')) + '"></div>' +
      '<div class="field"><label>' + N.t('notes') + '</label><textarea name="notes">' + N.esc(p.notes || '') + '</textarea></div>' +
      '<button class="btn primary block" type="submit">' + N.t('save') + '</button></form>';
    U.sheet(html);
    document.getElementById('mform').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      function split(v) { return String(v || '').split(/[،,\n]/).map(function (s) { return s.trim(); }).filter(Boolean); }
      p.conditions = split(f.get('conditions')); p.meds = split(f.get('meds')); p.allergies = split(f.get('allergies'));
      p.notes = (f.get('notes') || '').trim();
      after(N.t('saved'));
    });
  }

  /* ---------- measurement form ---------- */
  function measSheet(p) {
    var last = N.lastMeas(p);
    function v(k) { return (last && last[k]) ? last[k] : ''; }
    var html = U.sheetHead(N.t('add_measurement'), N.esc(p.name)) +
      '<form id="msform" class="form-grid">' +
      '<div class="field"><label>' + N.t('date') + '</label><input name="date" type="date" value="' + N.todayISO() + '"></div>' +
      '<div class="field"><label>' + N.t('weight') + ' (' + N.t('kg') + ')</label><input name="w" inputmode="decimal" value="' + v('w') + '"></div>' +
      '<div class="field"><label>' + N.t('body_fat') + ' (%)</label><input name="fat" inputmode="decimal" value="' + v('fat') + '"></div>' +
      '<div class="field"><label>' + N.t('muscle') + ' (' + N.t('kg') + ')</label><input name="muscle" inputmode="decimal" value="' + v('muscle') + '"></div>' +
      '<div class="field"><label>' + N.t('visceral') + '</label><input name="visceral" inputmode="decimal" value="' + v('visceral') + '"></div>' +
      '<div class="field"><label>' + N.t('water') + ' (%)</label><input name="water" inputmode="decimal" value="' + v('water') + '"></div>' +
      '<div class="field"><label>' + N.t('bmr') + ' (' + N.t('kcal') + ')</label><input name="bmr" inputmode="numeric" value="' + v('bmr') + '"></div>' +
      '<div class="field"><label>' + N.t('waist') + ' (' + N.t('cm') + ')</label><input name="waist" inputmode="decimal" value="' + v('waist') + '"></div>' +
      '<div class="field"><label>' + N.t('hip') + ' (' + N.t('cm') + ')</label><input name="hip" inputmode="decimal" value="' + v('hip') + '"></div>' +
      '<div class="field"><label>' + N.t('arm') + ' (' + N.t('cm') + ')</label><input name="arm" inputmode="decimal"></div>' +
      '<div class="field"><label>' + N.t('thigh') + ' (' + N.t('cm') + ')</label><input name="thigh" inputmode="decimal"></div>' +
      '<div class="field full"><label>' + N.t('notes') + '</label><input name="note"></div>' +
      '<div class="full row" style="gap:8px"><button class="btn primary grow" type="submit">' + N.t('save') + '</button>' +
      '<button type="button" class="btn ghost" data-act="sheet-close">' + N.t('cancel') + '</button></div></form>';
    U.sheet(html);
    document.getElementById('msform').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target), m = { id: N.uid('m'), date: f.get('date') || N.todayISO(), note: (f.get('note') || '').trim() };
      ['w', 'fat', 'muscle', 'visceral', 'water', 'bmr', 'waist', 'hip', 'arm', 'thigh'].forEach(function (k) { m[k] = N.num(f.get(k)); });
      if (m.w == null && m.fat == null) { N.toast(N.t('weight')); return; }
      p.measurements = p.measurements || []; p.measurements.push(m);
      after(N.t('saved'));
    });
  }

  function followSheet(p) {
    var html = U.sheetHead(N.t('add_followup'), N.esc(p.name)) +
      '<form id="fform" class="form-grid">' +
      '<div class="field"><label>' + N.t('date') + '</label><input name="date" type="date" value="' + N.todayISO() + '"></div>' +
      '<div class="field"><label>' + N.t('level') + '</label><select name="mode"><option value="online">' + N.t('online') + '</option><option value="clinic">' + N.t('clinic') + '</option></select></div>' +
      '<div class="field"><label>' + N.t('status') + '</label><select name="status"><option value="done">' + N.t('done') + '</option><option value="missed">' + N.t('missed') + '</option><option value="planned">' + N.t('planned') + '</option></select></div>' +
      '<div class="field"><label>' + N.t('weight') + ' (' + N.t('kg') + ')</label><input name="weight" inputmode="decimal"></div>' +
      '<div class="field full"><label>' + N.t('notes') + '</label><textarea name="note"></textarea></div>' +
      '<div class="field full"><label>' + N.t('next_visit') + '</label><input name="next" type="date" value="' + (p.nextVisit || '') + '"></div>' +
      '<div class="full row" style="gap:8px"><button class="btn primary grow" type="submit">' + N.t('save') + '</button>' +
      '<button type="button" class="btn ghost" data-act="sheet-close">' + N.t('cancel') + '</button></div></form>';
    U.sheet(html);
    document.getElementById('fform').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      p.followups = p.followups || [];
      p.followups.push({ id: N.uid('f'), date: f.get('date'), mode: f.get('mode'), status: f.get('status'), weight: f.get('weight'), note: (f.get('note') || '').trim() });
      p.nextVisit = f.get('next') || null;
      after(N.t('saved'));
    });
  }

  function nextSheet(p) {
    var html = U.sheetHead(N.t('next_visit'), N.esc(p.name)) +
      '<form id="nform" class="stack"><div class="field"><label>' + N.t('date') + '</label><input name="d" type="date" value="' + (p.nextVisit || '') + '"></div>' +
      '<button class="btn primary block" type="submit">' + N.t('save') + '</button>' +
      (p.nextVisit ? '<button class="btn ghost block" type="button" data-act="clear-next" data-id="' + p.id + '">' + N.t('delete') + '</button>' : '') + '</form>';
    U.sheet(html);
    document.getElementById('nform').addEventListener('submit', function (e) {
      e.preventDefault(); p.nextVisit = new FormData(e.target).get('d') || null; after(N.t('saved'));
    });
  }

  function profileSheet() {
    var pr = S.data.profile;
    var html = U.sheetHead(N.t('edit'), '') +
      '<form id="prform" class="form-grid">' +
      '<div class="field full"><label>' + N.t('name') + '</label><input name="name" value="' + N.esc(pr.name || '') + '"></div>' +
      '<div class="field full"><label>' + N.t('phone') + '</label><input name="phone" inputmode="tel" value="' + N.esc(pr.phone || '') + '"></div>' +
      '<button class="btn primary block full" type="submit">' + N.t('save') + '</button></form>';
    U.sheet(html);
    document.getElementById('prform').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target);
      pr.name = (f.get('name') || '').trim() || pr.name;
      pr.phone = (f.get('phone') || '').trim();
      after(N.t('saved'));
    });
  }

  function pinSheet() {
    var html = U.sheetHead(N.t('change_pin'), N.t('set_pin_sub')) +
      '<form id="pinf" class="stack"><div class="field"><label>' + N.t('set_pin') + '</label><input name="a" inputmode="numeric" autocomplete="new-password"></div>' +
      '<div class="field"><label>' + N.t('repeat_pin') + '</label><input name="b" inputmode="numeric" autocomplete="new-password"></div>' +
      '<button class="btn primary block" type="submit">' + N.t('save') + '</button></form>';
    U.sheet(html);
    document.getElementById('pinf').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target), a = String(f.get('a') || '').trim(), b = String(f.get('b') || '').trim();
      if (a.length < 4) { N.toast(N.t('set_pin_sub')); return; }
      if (a !== b) { N.toast(N.t('pin_mismatch')); return; }
      N.setPin(a).then(function () { ui.unlocked = true; N.startSession(); after(N.t('saved')); });
    });
  }

  function shareSheet(p, pl) {
    P.shareLink(p, pl).then(function (link) {
      var msg = (ui.lang === 'en' ? 'Your plan from ' : 'خطتك من ') + (S.data.profile.name || '') + ':\n' + link;
      U.sheet(U.sheetHead(N.t('share_plan'), N.t('share_hint')) +
        '<textarea id="sharebox" readonly style="min-height:88px;font-size:12px;direction:ltr">' + N.esc(link) + '</textarea>' +
        '<div class="row" style="gap:8px;margin-top:10px">' +
        '<button class="btn primary grow" data-act="copy-link">' + N.t('copy_link') + '</button>' +
        '<a class="btn grow" href="' + V.helpers.waLink(msg) + '" target="_blank" rel="noopener">' + U.icon('wa') + ' ' + N.t('wa') + '</a></div>');
    });
  }

  function syncCodeSheet() {
    U.sheet(U.sheetHead(N.t('sync_code'), '') + '<div class="center" style="padding:16px 0"><span class="chip tq">' + N.t('sync_joining') + '</span></div>');
    SY.makeCode().then(function (r) {
      if (!r.ok) { close(); N.toast(N.t('sync_bad')); render(); return; }
      U.sheet(U.sheetHead(N.t('sync_code'), N.t('sync_code_hint')) +
        '<input id="syncbox" readonly value="' + N.esc(r.code) + '" style="direction:ltr;letter-spacing:7px;text-align:center;font-weight:700;font-size:22px">' +
        '<div class="tiny" style="margin-top:8px">' + N.t('sync_code_once') + '</div>' +
        '<div class="row" style="gap:8px;margin-top:10px">' +
        '<button class="btn primary grow" data-act="sync-copy">' + N.t('sync_copy') + '</button></div>');
    });
  }

  function newPlanSheet() {
    var ps = V.helpers.allPatients();
    if (!ps.length) { N.toast(N.t('empty_patients')); return; }
    var html = U.sheetHead(N.t('new_plan'), N.t('select_patient')) + '<div class="stack">' +
      ps.map(function (p) { return '<div class="item" data-act="plan-new-for" data-id="' + p.id + '"><div class="avatar">' + N.esc(V.helpers.initial(p.name)) + '</div><div class="grow"><div class="it-name">' + N.esc(p.name) + '</div></div><span class="chip">' + N.t('open') + '</span></div>'; }).join('') + '</div>';
    U.sheet(html);
  }

  /* ---------- backup / demo ---------- */
  function exportData() {
    var blob = new Blob([JSON.stringify(S.data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nova-clinic-' + N.todayISO() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    N.toast(N.t('saved'));
  }
  function importData() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var d = JSON.parse(rd.result);
          if (!d || !Array.isArray(d.patients)) throw new Error('bad');
          S.data = d; if (!S.data.profile) S.data.profile = N.defaults().profile;
          if (!Array.isArray(S.data.templates)) S.data.templates = [];
          ui.lang = S.data.profile.lang || 'ar'; refreshDir();
          N.save(); if (SY) SY.push(); if (CL && CL.st.on) CL.push(); render(); N.toast(N.t('import_done'));
        } catch (err) { N.toast(N.t('import_bad')); }
      };
      rd.readAsText(f);
    };
    inp.click();
  }
  function demoData() {
    function iso(d) { return N.isoOf(d); }
    function dayAgo(n) { return iso(new Date(Date.now() - n * 864e5)); }
    function mk(name, phone, age, height, goal, target, sex, rows) {
      var p = { id: N.uid('p'), name: name, phone: phone, age: age, height: height, sex: sex, goal: goal, targetWeight: target,
        startDate: rows[0][0], activity: 'mid', notes: '', conditions: [], meds: [], allergies: [],
        measurements: [], plans: [], followups: [], nextVisit: null, demo: true };
      rows.forEach(function (r) { p.measurements.push({ id: N.uid('m'), date: r[0], w: r[1], fat: r[2], muscle: r[3], visceral: r[4], water: r[5], bmr: r[6], waist: r[7], hip: r[8] }); });
      return p;
    }
    var p1 = mk('منى عبد الرحمن', '01001234567', 32, 165, 'loss', 68, 'f', [
      [dayAgo(84), 86.4, 41.2, 24.8, 12, 46.1, 1520, 98, 112], [dayAgo(56), 83.1, 39.4, 25.2, 11, 47, 1512, 95, 109],
      [dayAgo(28), 80.2, 37.8, 25.6, 10, 47.8, 1505, 92, 107], [dayAgo(5), 78.6, 36.5, 26, 9, 48.2, 1500, 90, 105]]);
    var p2 = mk('أحمد سيد', '01122334455', 41, 178, 'loss', 88, 'm', [
      [dayAgo(56), 104.2, 32.8, 33.1, 16, 51.2, 1980, 112, 116], [dayAgo(5), 99.8, 31.2, 33.4, 14, 52, 1975, 108, 113]]);
    var p3 = mk('سارة إبراهيم', '01233445566', 24, 158, 'gain', 52, 'f', [
      [dayAgo(28), 45.6, 22.4, 18.9, 3, 52.1, 1210, 66, 90], [dayAgo(5), 47.1, 23.6, 19.4, 3, 52.4, 1218, 67, 91]]);
    p3.conditions = ['أنيميا']; p3.allergies = ['لاكتوز'];
    var pl = P.newPlan('الأسبوع الأول');
    pl.days[0].meals[0].items = [{ food: 'بيض مسلوق', portion: '2', sub: 'جبنة قريش' }, { food: 'عيش بلدي', portion: 'ربع رغيف', sub: 'عيش سن' }, { food: 'خيار وطماطم', portion: 'طبق صغير', sub: 'جرجير' }];
    pl.days[0].meals[1].items = [{ food: 'زبادي يوناني', portion: 'علبة', sub: 'لبن رايب' }, { food: 'تفاحة', portion: '1', sub: 'برتقالة' }];
    pl.days[0].meals[2].items = [{ food: 'فراخ مشوية', portion: '150 جم', sub: 'سمك مشوي' }, { food: 'رز بني', portion: '5 ملاعق', sub: 'كسكسي' }, { food: 'سلطة خضراء', portion: 'طبق', sub: 'خضار سوتيه' }];
    pl.days[0].meals[3].items = [{ food: 'جبنة قريش', portion: '100 جم', sub: 'تونة في ماء' }, { food: 'خس', portion: 'طبق', sub: 'خيار' }];
    pl.notes = 'شرب ٢ لتر مياه يومياً. المشي ٣٠ دقيقة ٤ مرات أسبوعياً.';
    p1.plans.push(pl);
    p1.nextVisit = dayAgo(3);
    p1.followups = [{ id: N.uid('f'), date: dayAgo(28), mode: 'online', status: 'done', weight: '80.2', note: 'ملتزمة، اشتكت من الجوع آخر اليوم — زودنا السناك.' }];
    p2.nextVisit = iso(new Date(Date.now() + 2 * 864e5));
    p3.nextVisit = iso(new Date(Date.now() + 9 * 864e5));
    S.data.patients = S.data.patients.concat([p1, p2, p3]);
    if (SY) setTimeout(function () { SY.push(); }, 100);
    if (CL && CL.st.on) CL.push();
    var t = P.clone(pl); t.id = N.uid('t'); t.title = 'نموذج تخسيس — أسبوع';
    S.data.templates = (S.data.templates || []).concat([t]);
    N.save(); render(); N.toast(N.t('saved'));
  }

  /* ---------- language ---------- */
  function setLang(l) {
    ui.lang = l; S.data.profile.lang = l; N.save(); refreshDir(); render();
  }

  /* ---------- plan editor draft helpers ---------- */
  function draft() {
    if (!ui.draft) ui.draft = P.clone({ title: '', start: N.todayISO(), days: [P.day()], notes: '' });
    return ui.draft;
  }
  function savePlan(pid) {
    var p = N.patient(pid); if (!p) return;
    var i = (p.plans || []).map(function (x) { return x.id; }).indexOf(ui.planId);
    if (i < 0) return;
    var keep = p.plans[i].id;
    p.plans[i] = Object.assign({}, ui.draft, { id: keep });
    ui.planEdit = false;
    after(N.t('saved_plan'));
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) { if (e.target.id === 'sheet') close(); return; }
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id'), p = id ? N.patient(id) : null;
    var pid = el.getAttribute('data-pid');
    switch (act) {
      case 'nav': location.hash = '#/' + el.getAttribute('data-r'); break;
      case 'back': history.length > 1 ? history.back() : (location.hash = '#/dash'); break;
      case 'lang': setLang(ui.lang === 'en' ? 'ar' : 'en'); break;
      case 'lang-set': setLang(el.getAttribute('data-lang')); break;
      case 'sheet-close': close(); break;
      case 'open-patient': ui.planId = null; ui.planEdit = false; location.hash = '#/p/' + id + '/' + (el.getAttribute('data-tab') || 'overview'); break;
      case 'tab': ui.planId = null; ui.planEdit = false; location.hash = '#/p/' + id + '/' + el.getAttribute('data-tab'); break;
      case 'add-patient': patientSheet(null); break;
      case 'edit-patient': if (p) patientSheet(p); break;
      case 'edit-medical': if (p) medicalSheet(p); break;
      case 'add-meas': if (p) measSheet(p); break;
      case 'del-meas':
        if (p) { var mid = el.getAttribute('data-mid'); tomb(mid); p.measurements = (p.measurements || []).filter(function (m) { return m.id !== mid; }); after(N.t('deleted')); }
        break;
      case 'set-next': if (p) nextSheet(p); break;
      case 'clear-next': if (p) { p.nextVisit = null; after(N.t('deleted')); } break;
      case 'add-follow': if (p) followSheet(p); break;
      case 'plan-new':
        if (p) { var npl = P.newPlan(''); p.plans = p.plans || []; p.plans.push(npl); ui.planId = npl.id; ui.planEdit = true; ui.day = 0; ui.draft = P.clone(npl); N.save(); render(); }
        break;
      case 'plan-new-for': {
        close(); var pp = N.patient(id);
        if (pp) { var n2 = P.newPlan(''); pp.plans = pp.plans || []; pp.plans.push(n2); ui.planId = n2.id; ui.planEdit = true; ui.day = 0; ui.draft = P.clone(n2); N.save(); location.hash = '#/p/' + pp.id + '/plan'; render(); }
        break;
      }
      case 'new-plan-pick': newPlanSheet(); break;
      case 'plan-open': ui.planId = pid; ui.planEdit = false; ui.day = 0; render(); break;
      case 'plan-back': ui.planId = null; ui.planEdit = false; render(); break;
      case 'plan-edit':
        if (p) { var cur = (p.plans || []).filter(function (x) { return x.id === ui.planId; })[0]; if (cur) { ui.draft = P.clone(cur); ui.planEdit = true; render(); } }
        break;
      case 'plan-save': savePlan(id); break;
      case 'plan-delete':
        if (p) { tomb(pid); p.plans = (p.plans || []).filter(function (x) { return x.id !== pid; }); ui.planId = null; ui.planEdit = false; after(N.t('deleted_plan')); }
        break;
      case 'plan-day': ui.day = +el.getAttribute('data-i'); render(); break;
      case 'plan-add-day': draft().days.push(P.day()); ui.day = draft().days.length - 1; render(); break;
      case 'plan-del-day':
        if (draft().days.length > 1) { draft().days.splice(+el.getAttribute('data-i'), 1); ui.day = 0; render(); }
        break;
      case 'plan-add-meal': draft().days[ui.day || 0].meals.push(P.meal('snack')); render(); break;
      case 'plan-del-meal': draft().days[ui.day || 0].meals.splice(+el.getAttribute('data-i'), 1); render(); break;
      case 'plan-add-item': draft().days[ui.day || 0].meals[+el.getAttribute('data-i')].items.push(P.item()); render(); break;
      case 'plan-del-item': draft().days[ui.day || 0].meals[+el.getAttribute('data-i')].items.splice(+el.getAttribute('data-j'), 1); render(); break;
      case 'plan-share': { var pl1 = (p && p.plans || []).filter(function (x) { return x.id === pid; })[0]; if (pl1) shareSheet(p, pl1); break; }
      case 'plan-print': location.hash = '#/report/' + id + '/' + pid; break;
      case 'plan-to-template': {
        var d0 = P.clone(ui.draft); d0.id = N.uid('t');
        if (!d0.title) d0.title = (N.t('new_plan_title') + ' ' + N.fmtDate(N.todayISO()));
        S.data.templates = (S.data.templates || []).concat([d0]); N.save(); N.toast(N.t('templated'));
        break;
      }
      case 'tpl-apply': {
        var tpl = (S.data.templates || []).filter(function (x) { return x.id === el.getAttribute('data-tid'); })[0];
        if (!tpl) break;
        var ps = V.helpers.allPatients();
        if (!ps.length) { N.toast(N.t('empty_patients')); break; }
        U.sheet(U.sheetHead(N.t('apply'), N.t('select_patient')) + '<div class="stack">' + ps.map(function (pp2) {
          return '<div class="item" data-act="tpl-apply-to" data-id="' + pp2.id + '" data-tid="' + tpl.id + '"><div class="avatar">' + N.esc(V.helpers.initial(pp2.name)) + '</div><div class="grow"><div class="it-name">' + N.esc(pp2.name) + '</div></div><span class="chip tq">' + N.t('apply') + '</span></div>';
        }).join('') + '</div>');
        break;
      }
      case 'tpl-apply-to': {
        var tpl2 = (S.data.templates || []).filter(function (x) { return x.id === el.getAttribute('data-tid'); })[0];
        var p2 = N.patient(id);
        if (tpl2 && p2) { var cp = P.clone(tpl2); cp.id = N.uid('pl'); cp.start = N.todayISO(); p2.plans = p2.plans || []; p2.plans.push(cp); N.save(); close(); N.toast(N.t('template_applied')); location.hash = '#/p/' + p2.id + '/plan'; }
        break;
      }
      case 'tpl-view': {
        var tpl3 = (S.data.templates || []).filter(function (x) { return x.id === el.getAttribute('data-tid'); })[0];
        if (tpl3) U.sheet(U.sheetHead(tpl3.title || N.t('new_plan_title'), (tpl3.days || []).length + ' ' + N.t('days')) + P.view(tpl3));
        break;
      }
      case 'tpl-del':
        tomb(el.getAttribute('data-tid'));
        S.data.templates = (S.data.templates || []).filter(function (x) { return x.id !== el.getAttribute('data-tid'); });
        after(N.t('deleted'));
        break;
      case 'open-report': location.hash = '#/report/' + id; break;
      case 'print': window.print(); break;
      case 'copy-link': {
        var box = document.getElementById('sharebox');
        if (box) { box.select(); box.setSelectionRange(0, 99999); try { document.execCommand('copy'); } catch (err) {} if (navigator.clipboard) navigator.clipboard.writeText(box.value).catch(function () {}); N.toast(N.t('copied')); }
        break;
      }
      case 'sync-start':
        U.sheet(U.sheetHead(N.t('sync_start'), N.t('sync_off_text')) + '<div class="center" style="padding:16px 0"><span class="chip tq">' + N.t('sync_joining') + '</span></div>');
        SY.startNew().then(function (ok) {
          close(); render();
          if (ok) { N.toast(N.t('sync_on')); SY.refreshDevices(); } else N.toast(N.t('sync_offline'));
        });
        break;
      case 'sync-join':
        U.sheet(U.sheetHead(N.t('sync_join'), N.t('sync_join_hint')) +
          '<form id="jsync" class="stack"><div class="field"><label>' + N.t('sync_code') + '</label>' +
          '<input name="k" autocomplete="off" autocapitalize="characters" inputmode="text" style="direction:ltr;letter-spacing:4px;text-align:center;font-size:20px;font-weight:700" placeholder="XXXX-XXXX"></div>' +
          '<button class="btn primary block" type="submit">' + N.t('sync_join_go') + '</button></form>');
        document.getElementById('jsync').addEventListener('submit', function (e) {
          e.preventDefault();
          var k = new FormData(e.target).get('k');
          U.sheet(U.sheetHead(N.t('sync_join'), '') + '<div class="center" style="padding:16px 0"><span class="chip tq">' + N.t('sync_joining') + '</span></div>');
          SY.pairWith(k).then(function (r) {
            close(); render();
            if (r.ok) { N.toast(N.t('sync_done')); SY.refreshDevices(); return; }
            N.toast(r.err === 'code_expired' ? N.t('sync_code_expired') : r.err === 'code_used' ? N.t('sync_code_used') : N.t('sync_bad'));
          });
        });
        break;
      case 'auth-open':
        ui.authMode = el.getAttribute('data-m') || 'in';
        location.hash = '#/auth'; render();
        break;
      case 'auth-mode':
        ui.authMode = el.getAttribute('data-m') || 'in';
        render();
        break;
      case 'issue-code': {
        var pidc = el.getAttribute('data-id');
        U.sheet(U.sheetHead(N.t('sub_code'), N.t('code_note')) + '<div class="stack">' +
          '<div class="item" data-act="code-make" data-id="' + pidc + '" data-kind="trial" data-days="2"><div class="grow"><div class="it-name">' + N.t('code_kind_trial') + '</div><div class="tiny">' + N.t('code_days') + ': 2</div></div><span class="chip tq">' + N.t('open') + '</span></div>' +
          [30, 90, 180].map(function (d) {
            return '<div class="item" data-act="code-make" data-id="' + pidc + '" data-kind="paid" data-days="' + d + '"><div class="grow"><div class="it-name">' + N.t('code_kind_paid') + ' — ' + d + ' ' + N.t('day') + '</div><div class="tiny">' + N.t('code_expired_note') + '</div></div><span class="chip">' + N.t('open') + '</span></div>';
          }).join('') + '</div>');
        break;
      }
      case 'code-make': {
        var pid3 = el.getAttribute('data-id'), kind = el.getAttribute('data-kind'), days = Number(el.getAttribute('data-days') || 30);
        U.sheet(U.sheetHead(N.t('sub_code'), '') + '<div class="center" style="padding:16px 0"><span class="chip tq">' + N.t('sync_joining') + '</span></div>');
        CL.issueCode(pid3, days, kind).then(function (r) {
          if (!r.ok) { close(); N.toast(N.t('auth_bad')); return; }
          U.sheet(U.sheetHead(N.t('sub_code'), N.t('code_note')) +
            '<input id="codebox" readonly value="' + N.esc(r.code) + '" style="direction:ltr;text-align:center;letter-spacing:6px;font-size:22px;font-weight:700">' +
            '<div class="tiny" style="margin-top:8px">' + (r.kind === 'trial' ? N.t('code_kind_trial') : N.t('code_kind_paid')) + ' · ' + r.days + ' ' + N.t('day') + ' · ' + N.t('ends') + ' ' + r.ends + '</div>' +
            '<div class="row" style="gap:8px;margin-top:10px"><button class="btn primary grow" data-act="code-copy">' + N.t('code_copy') + '</button></div>');
        });
        break;
      }
      case 'code-copy': {
        var cb = document.getElementById('codebox');
        if (cb) { cb.select(); try { document.execCommand('copy'); } catch (e9) {} if (navigator.clipboard) navigator.clipboard.writeText(cb.value).catch(function () {}); N.toast(N.t('copied')); }
        break;
      }
      case 'invite-new':
        U.sheet(U.sheetHead(N.t('invite_title'), N.t('invite_hint')) +
          '<form id="invf" class="stack"><div class="field"><label>' + N.t('invite_email') + '</label>' +
          '<input name="email" type="email" dir="ltr" style="text-align:start"></div>' +
          '<div class="field"><label>' + N.t('invite_role') + '</label><select name="role">' +
          '<option value="practitioner">' + N.t('role_practitioner') + '</option>' +
          '<option value="patient">' + N.t('role_patient') + '</option></select></div>' +
          '<button class="btn primary block" type="submit">' + N.t('invite_make') + '</button></form>');
        document.getElementById('invf').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var f = new FormData(ev.target);
          CL.createInvite(String(f.get('email') || ''), String(f.get('role') || 'practitioner')).then(function (r) {
            if (!r.ok) { N.toast(N.t('invite_bad')); return; }
            var link = location.origin + location.pathname + '#/join/' + r.token;
            U.sheet(U.sheetHead(N.t('invite_link'), N.t('invite_hint')) +
              '<input id="invitebox" readonly value="' + N.esc(link) + '" style="direction:ltr;font-size:12px">' +
              '<div class="row" style="gap:8px;margin-top:10px">' +
              '<button class="btn primary grow" data-act="invite-copy">' + N.t('invite_copy') + '</button></div>');
          });
        });
        break;
      case 'invite-copy': {
        var ib = document.getElementById('invitebox');
        if (ib) { ib.select(); try { document.execCommand('copy'); } catch (e3) {} if (navigator.clipboard) navigator.clipboard.writeText(ib.value).catch(function () {}); N.toast(N.t('copied')); }
        break;
      }
      case 'team-patients': {
        var mid = el.getAttribute('data-id');
        CL.memberAccess(mid).then(function (have) {
          U.sheet(U.sheetHead(N.t('team_pick'), N.t('team_assigned')) +
            '<div class="stack">' + (S.data.patients || []).map(function (p) {
              var on = have.indexOf(p.id) >= 0;
              return '<label class="item" style="gap:10px"><input type="checkbox" data-pid="' + p.id + '"' + (on ? ' checked' : '') + '>' +
                '<div class="grow"><div class="it-name">' + N.esc(p.name) + '</div></div></label>';
            }).join('') + '</div>' +
            '<button class="btn primary block" style="margin-top:10px" data-act="team-save" data-id="' + mid + '">' + N.t('save') + '</button>' +
            '<div class="tiny" style="margin-top:8px">' + N.t('team_all_note') + '</div>');
        });
        break;
      }
      case 'team-save': {
        var id2 = el.getAttribute('data-id');
        var boxes = document.querySelectorAll('#sheet input[data-pid]');
        var ids = [];
        for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) ids.push(boxes[i].getAttribute('data-pid'));
        CL.setMemberPatients(id2, ids).then(function (r) {
          close();
          N.toast(r.ok ? N.t('saved') : N.t('auth_bad'));
          CL.team().then(function () { render(); });
        });
        break;
      }
      case 'team-remove':
        CL.removeMember(el.getAttribute('data-id')).then(function (ok) {
          N.toast(ok ? N.t('team_removed') : N.t('auth_bad'));
          CL.team().then(function () { render(); });
        });
        break;
      case 'audit-apply': {
        var ps = document.getElementById('audit-patient'), pf = document.getElementById('audit-from'), pt = document.getElementById('audit-to');
        ui.audit = { patient: ps ? ps.value : '', from: pf ? pf.value : '', to: pt ? pt.value : '' };
        ui.auditAt = 0; ui.auditRows = null; render();
        break;
      }
      case 'audit-export': {
        var rows = ui.auditRows || [];
        var head = 'at,action,patient,actor,role,before,after\n';
        var csv = head + rows.map(function (a) {
          var pn = (N.S.data.patients || []).filter(function (p) { return p.id === a.patient_id; })[0];
          return [a.at, a.action, (pn ? pn.name : a.patient_id || ''), a.actor_email || '', a.role || '',
            '"' + JSON.stringify(a.before || {}).replace(/"/g, '""') + '"',
            '"' + JSON.stringify(a.after || {}).replace(/"/g, '""') + '"'].join(',');
        }).join('\n');
        var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
        var aa = document.createElement('a'); aa.href = URL.createObjectURL(blob);
        aa.download = 'nova-audit-' + N.todayISO() + '.csv'; document.body.appendChild(aa); aa.click(); aa.remove();
        N.toast(N.t('audit_exported'));
        break;
      }
      case 'join-accept': acceptPendingInvite(el.getAttribute('data-t')); break;
      case 'join-signin':
        try { localStorage.setItem('nova.invite', el.getAttribute('data-t') || ''); } catch (e4) {}
        ui.authMode = 'in'; location.hash = '#/auth'; render();
        break;
      case 'role-switch': {
        var CL2 = window.NOVA_CLOUD;
        if (!CL2 || !CL2.st.on) break;
        U.sheet(U.sheetHead(N.t('role_switch'), '') + '<div class="stack">' +
          (CL2.st.roles || []).map(function (r) {
            var on = (CL2.st.activeRole || 'practitioner') === r;
            return '<div class="item" data-act="role-set" data-r="' + r + '"><div class="grow"><div class="it-name">' +
              (r === 'patient' ? N.t('role_patient') : N.t('role_practitioner')) + '</div></div>' +
              (on ? '<span class="chip em">' + N.t('auth_on') + '</span>' : '<span class="chip">' + N.t('open') + '</span>') + '</div>';
          }).join('') + '</div>');
        break;
      }
      case 'role-set': {
        var role = el.getAttribute('data-r');
        U.sheet(U.sheetHead(N.t('role_switch'), '') + '<div class="center" style="padding:16px 0"><span class="chip tq">' + N.t('sync_joining') + '</span></div>');
        CL.setRole(role).then(function (ok) {
          close();
          if (!ok) { N.toast(N.t('auth_bad')); render(); return; }
          N.toast(N.t('role_switched'));
          CL.pull().then(function (doc) { if (doc) { S.data = doc; N.save(); } render(); });
        });
        break;
      }
      case 'auth-out':
        if (CL) CL.signOut();
        render();
        break;
      case 'sync-code': syncCodeSheet(); break;
      case 'sync-now': SY.pull().then(function (ok) { render(); N.toast(ok ? N.t('sync_done') : N.t('sync_offline')); }); break;
      case 'sync-off': SY.stop().then(function () { render(); }); render(); break;
      case 'sync-revoke':
        SY.revoke(el.getAttribute('data-id')).then(function (ok) {
          if (ok) N.toast(N.t('sync_revoked')); else N.toast(N.t('sync_offline'));
          SY.refreshDevices().then(function () { render(); });
        });
        break;
      case 'sync-copy': {
        var box2 = document.getElementById('syncbox');
        if (box2) { box2.select(); try { document.execCommand('copy'); } catch (e2) {} if (navigator.clipboard) navigator.clipboard.writeText(box2.value).catch(function () {}); N.toast(N.t('sync_saved')); }
        break;
      }
      case 'export': exportData(); break;
      case 'import': importData(); break;
      case 'load-demo': demoData(); break;
      case 'change-pin': pinSheet(); break;
      case 'edit-profile': profileSheet(); break;
      case 'lock': N.endSession(); ui.unlocked = false; location.hash = '#/lock'; render(); break;
      case 'pin-digit': ui.pin += el.getAttribute('data-d'); ui.pinErr = ''; render(); break;
      case 'pin-del': ui.pin = ui.pin.slice(0, -1); ui.pinErr = ''; render(); break;
      case 'pin-ok': doPin(); break;
      case 'pin-forgot': U.sheet(U.sheetHead(N.t('pin'), N.t('data_local_note')) + '<div class="tiny">' + N.t('restore_warn') + '</div><div class="row" style="gap:8px;margin-top:12px"><button class="btn primary grow" data-act="import">' + N.t('import') + '</button><button class="btn ghost" data-act="sheet-close">' + N.t('close') + '</button></div>'); break;
      default: break;
    }
  });

  function doAuth(e) {
    e.preventDefault();
    var f = new FormData(e.target);
    var email = String(f.get('email') || '').trim().toLowerCase();
    var pass = String(f.get('pass') || '');
    var mode = ui.authMode || 'in';
    if (!email || pass.length < 6) { N.toast(N.t('auth_bad')); return; }
    U.sheet(U.sheetHead(mode === 'in' ? N.t('auth_signin') : N.t('auth_signup'), '') + '<div class="center" style="padding:16px 0"><span class="chip tq">' + N.t('sync_joining') + '</span></div>');
    var p = mode === 'in' ? CL.signIn(email, pass) : CL.signUp(email, pass, String(f.get('clinic') || '').trim());
    p.then(function (r) {
      close();
      if (!r.ok) {
        N.toast(r.err === 'email_not_confirmed' ? N.t('auth_not_confirmed') : (r.err === 'network' ? N.t('auth_net') : N.t('auth_bad')));
        return;
      }
      if (r.needsConfirm) { N.toast(N.t('auth_confirm_sent')); ui.authMode = 'in'; render(); return; }
      ui.authEmail = email;
      if (SY && SY.st.on) SY.stop();          /* the account is the way in now */
      CL.pull().then(function (doc) {
        if (doc) {
          var done = false;
          try { done = localStorage.getItem('nova.clinic.migrated') === '1'; } catch (e7) {}
          S.data = done ? doc : (SY ? SY.merge(S.data, doc) : doc);
          N.save();
        }
        CL.push();
        try { localStorage.setItem('nova.clinic.migrated', '1'); } catch (e8) {}
        location.hash = '#/settings'; render();
        N.toast(N.t('auth_welcome'));
      });
    });
  }

  function doJoin(e) {
    e.preventDefault();
    var token = e.target.querySelector('button[type=submit]').getAttribute('data-t') || '';
    var f = new FormData(e.target);
    var email = String(f.get('email') || '').trim().toLowerCase();
    var pass = String(f.get('pass') || '');
    if (!email || pass.length < 6) { N.toast(N.t('auth_bad')); return; }
    try { localStorage.setItem('nova.invite', token); } catch (err) {}
    U.sheet(U.sheetHead(N.t('join_title'), '') + '<div class="center" style="padding:16px 0"><span class="chip tq">' + N.t('sync_joining') + '</span></div>');
    CL.signUp(email, pass, '').then(function (r) {
      close();
      if (!r.ok) { N.toast(r.err === 'network' ? N.t('auth_net') : N.t('auth_bad')); return; }
      if (r.needsConfirm) { N.toast(N.t('auth_confirm_sent')); ui.authMode = 'in'; location.hash = '#/auth'; render(); return; }
      acceptPendingInvite(token);
    });
  }

  function acceptPendingInvite(token) {
    if (!token || !CL || !CL.st.on) return;
    CL.acceptInvite(token).then(function (r) {
      if (r && r.ok) {
        try { localStorage.removeItem('nova.invite'); } catch (e) {}
        N.toast(N.t('join_ok'));
        CL.whoami().then(function () {
          CL.pull().then(function (doc) { if (doc) { S.data = doc; N.save(); } location.hash = '#/patients'; render(); });
        });
      } else {
        N.toast(r && r.why === 'invite_other_email' ? N.t('join_other') : N.t('join_bad'));
        render();
      }
    });
  }

  function doPin() {
    var pin = ui.pin;
    if (pin.length < 4) { ui.pinErr = N.t('set_pin_sub'); render(); return; }
    if (!S.data.profile.pin) {
      if (ui.pinMode !== 'repeat') { ui.pinMode = 'repeat'; ui.pinFirst = pin; ui.pin = ''; ui.pinErr = ''; render(); return; }
      if (pin !== ui.pinFirst) { ui.pinErr = N.t('pin_mismatch'); ui.pin = ''; ui.pinMode = 'create'; ui.pinFirst = null; render(); return; }
      N.setPin(pin).then(function () {
        ui.pinMode = 'create'; ui.pin = ''; ui.pinErr = ''; ui.unlocked = true; N.startSession();
        location.hash = '#/dash'; render(); N.toast(N.t('saved'));
      });
      return;
    }
    N.checkPin(pin).then(function (ok) {
      ui.pin = '';
      if (ok) { ui.pinErr = ''; ui.unlocked = true; N.startSession(); location.hash = '#/dash'; render(); }
      else { ui.pinErr = N.t('wrong_pin'); render(); }
    });
  }

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-act') === 'search') {
      ui.q = el.value;
      var pos = el.selectionStart;
      var app = document.getElementById('app');
      app.innerHTML = V.patients();
      var again = app.querySelector('[data-act="search"]');
      if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) {} }
      return;
    }
    var f = el.getAttribute && el.getAttribute('data-f');
    if (f) { P.setPath(draft(), f, el.value); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
    if (e.key === 'Enter' && document.getElementById('lockbox') && /pin-digit/.test('')) { /* noop */ }
  });

  render();
  if (SY && SY.st.on) setTimeout(function () { SY.pull(true); }, 700);
  if (CL && CL.st.on && SY && SY.st.on) SY.stop();
  if (CL && CL.st.on) {
    var pend = null; try { pend = localStorage.getItem('nova.invite'); } catch (e) {}
    if (pend) setTimeout(function () { acceptPendingInvite(pend); }, 1200);
  }
  if (CL && CL.st.on) setTimeout(function () {
    CL.pull().then(function (doc) {
      if (!doc) return;
      var done = false;
      try { done = localStorage.getItem('nova.clinic.migrated') === '1'; } catch (e5) {}
      var next;
      if (done) {
        next = doc;                       /* the account is the source of truth once the device has migrated */
      } else {
        next = SY ? SY.merge(S.data, doc) : doc;
        CL.push();
        try { localStorage.setItem('nova.clinic.migrated', '1'); } catch (e6) {}
      }
      if (JSON.stringify(next) !== JSON.stringify(S.data)) { S.data = next; N.save(); render(); }
    });
  }, 500);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && SY && SY.st.on) SY.pull(true); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
