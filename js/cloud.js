/* Nova Clinic — NOVA CORE client: accounts, session, per-organization data.
   The publishable key below is public by design; every read and write is
   decided by row-level security and the signed-in user's own token. */
window.NOVA_CLOUD = (function () {
  'use strict';
  var N = window.NOVA;
  var BASE = 'https://yldcivkctyndbgkdydab.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlsZGNpdmtjdHluZGJna2R5ZGFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4NDI0NjEsImV4cCI6MjExMjQxODQ2MX0.OCh6g6u7azmvy4qBo-iTLjde3u6c7WtHIqw0zHT2snk';
  var LS = 'nova.clinic.auth';
  var st = { token: '', refresh: '', exp: 0, email: '', user: '', org: '', role: '', roles: [], activeRole: '',
    on: false, err: '', busy: false, audit: {}, auditAt: {}, members: [], team: null, owner: false, teamAt: 0,
    msgs: {}, msgsAt: {} };

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(LS) || 'null');
      if (o && o.token) {
        st.token = o.token; st.refresh = o.refresh || ''; st.exp = o.exp || 0;
        st.email = o.email || ''; st.user = o.user || ''; st.org = o.org || ''; st.role = o.role || '';
        st.on = !!o.on;
      }
    } catch (e) {}
    takeHash();
  }
  function keep() {
    try {
      localStorage.setItem(LS, JSON.stringify({
        token: st.token, refresh: st.refresh, exp: st.exp, email: st.email,
        user: st.user, org: st.org, role: st.role, on: st.on
      }));
    } catch (e) {}
  }
  function clear() {
    st.token = ''; st.refresh = ''; st.exp = 0; st.email = ''; st.user = ''; st.org = ''; st.role = ''; st.on = false;
    try { localStorage.removeItem(LS); } catch (e) {}
  }

  /* the confirmation link comes back as #access_token=...&refresh_token=...&type=signup */
  function takeHash() {
    var h = location.hash || '';
    if (h.indexOf('access_token=') < 0) return false;
    var q = {};
    h.replace(/^#\/?/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('='); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1));
    });
    if (!q.access_token) return false;
    st.token = q.access_token; st.refresh = q.refresh_token || '';
    st.exp = Date.now() + (Number(q.expires_in || 3600) * 1000);
    st.on = true;
    try { history.replaceState(null, '', location.pathname + location.search + '#/dash'); } catch (e) {}
    return true;
  }

  function req(path, opts) {
    opts = opts || {};
    var h = { 'apikey': KEY, 'content-type': 'application/json' };
    if (st.token) h['authorization'] = 'Bearer ' + st.token;
    for (var k in (opts.headers || {})) h[k] = opts.headers[k];
    return fetch(BASE + path, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = { raw: t }; }
          return { status: r.status, json: j };
        });
      });
  }

  function authPost(path, body) {
    return fetch(BASE + path, { method: 'POST', headers: { 'apikey': KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) { j = { msg: t }; } return { status: r.status, json: j }; }); });
  }

  function adopt(j) {
    st.token = j.access_token; st.refresh = j.refresh_token || st.refresh;
    st.exp = Date.now() + (Number(j.expires_in || 3600) * 1000);
    st.on = true;
    if (j.user) { st.user = j.user.id; st.email = j.user.email || st.email; }
    return whoami();
  }

  function whoami() {
    if (!st.token) return Promise.resolve(false);
    var q = '/rest/v1/members?select=org_id,role,roles,active_role,email' + (st.user ? '&user_id=eq.' + st.user : '');
    return req(q).then(function (r) {
      if (r.status === 200 && r.json && r.json.length) {
        st.org = r.json[0].org_id; st.role = r.json[0].role || 'practitioner';
        st.roles = r.json[0].roles || [st.role];
        st.activeRole = r.json[0].active_role || st.role;
        if (r.json[0].email) st.email = r.json[0].email;
        keep();
        return isOwner().then(function () { return true; });
      }
      if (r.status === 401) { clear(); return false; }
      return false;
    }).catch(function () { return false; });
  }

  function signUp(email, pass, orgName) {
    st.err = '';
    return authPost('/auth/v1/signup', { email: email, password: pass, data: { role: 'practitioner', org: orgName || '' } })
      .then(function (r) {
        if (r.status >= 400) { st.err = (r.json && (r.json.error_code || r.json.msg)) || ('HTTP ' + r.status); return { ok: false, err: st.err }; }
        if (r.json && r.json.access_token) {
          return adopt(r.json).then(function () { return { ok: true, session: true }; });
        }
        return { ok: true, session: false, needsConfirm: true };
      }).catch(function () { st.err = 'network'; return { ok: false, err: 'network' }; });
  }

  function signIn(email, pass) {
    st.err = '';
    return authPost('/auth/v1/token?grant_type=password', { email: email, password: pass })
      .then(function (r) {
        if (r.status >= 400) {
          var c = (r.json && r.json.error_code) || '';
          st.err = c || ('HTTP ' + r.status);
          return { ok: false, err: st.err };
        }
        return adopt(r.json).then(function (ok) { return ok ? { ok: true } : { ok: false, err: 'no_org' }; });
      }).catch(function () { st.err = 'network'; return { ok: false, err: 'network' }; });
  }

  function refresh() {
    if (!st.refresh) return Promise.resolve(false);
    return authPost('/auth/v1/token?grant_type=refresh_token', { refresh_token: st.refresh })
      .then(function (r) {
        if (r.status >= 400) { clear(); return false; }
        return adopt(r.json).then(function (ok) { return ok; });
      }).catch(function () { return false; });
  }

  function ensure() {
    if (!st.token) return Promise.resolve(false);
    if (st.exp && Date.now() < st.exp - 60000) return Promise.resolve(true);
    return refresh();
  }

  function signOut() { clear(); }

  /* ---------- data ---------- */
  function rows(path) {
    return req(path).then(function (r) {
      if (r.status === 200 && r.json) return r.json;
      if (r.status === 401) st.err = 'auth';
      return [];
    }).catch(function () { return []; });
  }

  function loadAll() {
    if (!st.token) return Promise.resolve(null);
    return ensure().then(function (ok) {
      if (!ok) return null;
      return Promise.all([
        rows('/rest/v1/patients?select=*&deleted=eq.false&order=created_at'),
        rows('/rest/v1/measurements?select=*&deleted=eq.false&order=date'),
        rows('/rest/v1/plans?select=*&deleted=eq.false&order=updated_at'),
        rows('/rest/v1/followups?select=*&deleted=eq.false&order=date'),
        rows('/rest/v1/templates?select=*&deleted=eq.false&order=updated_at')
      ]).then(function (a) {
        var doc = { v: 1, profile: (N.S.data && N.S.data.profile) || {}, savedAt: Date.now(), patients: [], templates: [] };
        var byId = {};
        (a[0] || []).forEach(function (r) {
          var p = {
            id: r.id, name: r.name, phone: r.phone || '', sex: r.sex || 'f',
            height: r.height == null ? null : Number(r.height), birth: r.birth || '',
            goal: r.goal || '', target: r.target == null ? null : Number(r.target),
            nextVisit: r.next_visit || null,
            conditions: r.conditions || [], meds: r.meds || [], allergies: r.allergies || [],
            note: r.note || '', measurements: [], plans: [], followups: []
          };
          byId[r.id] = p; doc.patients.push(p);
        });
        (a[1] || []).forEach(function (r) {
          var p = byId[r.patient_id]; if (!p) return;
          p.measurements.push({ id: r.id, date: r.date, w: num(r.w), fat: num(r.fat), muscle: num(r.muscle), visceral: num(r.visceral), water: num(r.water), bmr: num(r.bmr), waist: num(r.waist), hip: num(r.hip), arm: num(r.arm), thigh: num(r.thigh), note: r.note || '', kcal: num(r.kcal), protein_g: num(r.protein_g), carbs_g: num(r.carbs_g), fat_g: num(r.fat_g), meal_note: r.meal_note || '' });
        });
        (a[2] || []).forEach(function (r) {
          var p = byId[r.patient_id]; if (!p) return;
          p.plans.push({ id: r.id, title: r.title || '', start: r.start || '', notes: r.notes || '', days: r.days || [] });
        });
        (a[3] || []).forEach(function (r) {
          var p = byId[r.patient_id]; if (!p) return;
          p.followups.push({ id: r.id, date: r.date, mode: r.mode, status: r.status, weight: r.weight, note: r.note, next: r.next });
        });
        (a[4] || []).forEach(function (r) { doc.templates.push({ id: r.id, title: r.title || '', days: r.days || [] }); });
        return doc;
      });
    });
  }
  function num(v) { return v == null ? null : Number(v); }

  function upsert(table, list, onConflict) {
    if (!list.length) return Promise.resolve(true);
    return req('/rest/v1/' + table + '?on_conflict=' + (onConflict || 'org_id,id'), {
      method: 'POST', headers: { 'prefer': 'resolution=merge-duplicates,return=minimal' }, body: list
    }).then(function (r) { return r.status < 300; }).catch(function () { return false; });
  }

  /* every row in a bulk write must carry the same keys */
  function norm(list, keys) {
    return list.map(function (o) {
      var r = {};
      keys.forEach(function (k) { r[k] = (o[k] === undefined) ? null : o[k]; });
      return r;
    });
  }
  var K_PAT = ['id','org_id','name','phone','sex','height','birth','goal','target','next_visit','conditions','meds','allergies','note','deleted','updated_at'];
  var K_MEA = ['id','org_id','patient_id','date','w','fat','muscle','visceral','water','bmr','waist','hip','arm','thigh','note','kcal','protein_g','carbs_g','fat_g','meal_note','deleted','updated_at'];
  var K_PLAN = ['id','org_id','patient_id','title','start','notes','days','deleted','updated_at'];
  var K_FOL = ['id','org_id','patient_id','date','mode','status','weight','note','next','deleted','updated_at'];
  var K_TPL = ['id','org_id','title','days','deleted','updated_at'];

  /* write the whole document back, only touching rows that changed */
  function saveDoc(doc, prev) {
    if (!st.token || !st.org) return Promise.resolve(false);
    var org = st.org, P = [], M = [], PL = [], F = [], T = [];
    (doc.patients || []).forEach(function (p) {
      P.push({ id: p.id, org_id: org, name: p.name, phone: p.phone || null, sex: p.sex || null,
        height: p.height == null ? null : p.height, birth: p.birth || null, goal: p.goal || null,
        target: p.target == null ? null : p.target, next_visit: p.nextVisit || null,
        conditions: p.conditions || [], meds: p.meds || [], allergies: p.allergies || [],
        note: p.note || null, deleted: false, updated_at: new Date().toISOString() });
      (p.measurements || []).forEach(function (m) {
        M.push({ id: m.id, org_id: org, patient_id: p.id, date: m.date || null, w: m.w, fat: m.fat, muscle: m.muscle,
          visceral: m.visceral, water: m.water, bmr: m.bmr, waist: m.waist, hip: m.hip, arm: m.arm, thigh: m.thigh,
          note: m.note || null, deleted: false, updated_at: new Date().toISOString() });
      });
      (p.plans || []).forEach(function (pl) {
        PL.push({ id: pl.id, org_id: org, patient_id: p.id, title: pl.title || null, start: pl.start || null,
          notes: pl.notes || null, days: pl.days || [], deleted: false, updated_at: new Date().toISOString() });
      });
      (p.followups || []).forEach(function (f) {
        F.push({ id: f.id, org_id: org, patient_id: p.id, date: f.date || null, mode: f.mode || null,
          status: f.status || null, weight: f.weight == null ? null : String(f.weight), note: f.note || null,
          next: f.next || null, deleted: false, updated_at: new Date().toISOString() });
      });
    });
    (doc.templates || []).forEach(function (t) {
      T.push({ id: t.id, org_id: org, title: t.title || null, days: t.days || [], deleted: false, updated_at: new Date().toISOString() });
    });

    /* rows that disappeared since the last load become tombstones, not silent losses */
    var gone = { patients: [], measurements: [], plans: [], followups: [], templates: [] };
    if (prev) {
      var now = { p: {}, m: {}, pl: {}, f: {}, t: {} };
      (doc.patients || []).forEach(function (p) {
        now.p[p.id] = 1;
        (p.measurements || []).forEach(function (m) { now.m[m.id] = 1; });
        (p.plans || []).forEach(function (x) { now.pl[x.id] = 1; });
        (p.followups || []).forEach(function (x) { now.f[x.id] = 1; });
      });
      (doc.templates || []).forEach(function (x) { now.t[x.id] = 1; });
      (prev.patients || []).forEach(function (p) {
        if (!now.p[p.id]) gone.patients.push(p.id);
        (p.measurements || []).forEach(function (m) { if (!now.m[m.id]) gone.measurements.push(m.id); });
        (p.plans || []).forEach(function (x) { if (!now.pl[x.id]) gone.plans.push(x.id); });
        (p.followups || []).forEach(function (x) { if (!now.f[x.id]) gone.followups.push(x.id); });
      });
      (prev.templates || []).forEach(function (x) { if (!now.t[x.id]) gone.templates.push(x.id); });
    }

    function kill(table, ids) {
      if (!ids.length) return Promise.resolve(true);
      var q = ids.map(function (i) { return '"' + i + '"'; }).join(',');
      return req('/rest/v1/' + table + '?id=in.(' + encodeURIComponent(q) + ')', {
        method: 'PATCH', headers: { 'prefer': 'return=minimal' }, body: { deleted: true }
      }).then(function (r) { return r.status < 300; }).catch(function () { return false; });
    }

    return upsert('patients', norm(P, K_PAT)).then(function () { return upsert('measurements', norm(M, K_MEA)); })
      .then(function () { return upsert('plans', norm(PL, K_PLAN)); })
      .then(function () { return upsert('followups', norm(F, K_FOL)); })
      .then(function () { return upsert('templates', norm(T, K_TPL)); })
      .then(function () { return kill('measurements', gone.measurements); })
      .then(function () { return kill('plans', gone.plans); })
      .then(function () { return kill('followups', gone.followups); })
      .then(function () { return kill('templates', gone.templates); })
      .then(function () { return kill('patients', gone.patients); });
  }

  /* pull the organization's data and remember the snapshot deletions are measured against */
  function pull() {
    return loadAll().then(function (d) { if (d) st.snap = JSON.stringify(d); return d; });
  }

  var tmr = null;
  function push() {
    if (!st.on) return;
    clearTimeout(tmr);
    tmr = setTimeout(function () {
      var prev = null;
      try { prev = JSON.parse(st.snap || 'null'); } catch (e) { prev = null; }
      saveDoc(N.S.data, prev).then(function (ok) { if (ok) st.snap = JSON.stringify(N.S.data); });
    }, 1200);
  }

  /* ---------- audit trail (read only: the client cannot write or change these rows) ---------- */
  function loadAudit(patientId) {
    if (!st.on || !patientId) return Promise.resolve([]);
    var before = JSON.stringify(st.audit[patientId] || null);
    return req('/rest/v1/audit?select=id,action,actor_email,role,at,before,after&patient_id=eq.' +
      encodeURIComponent(patientId) + '&order=at.desc&limit=40').then(function (r) {
      var list = (r.status === 200 && r.json) ? r.json : [];
      st.audit[patientId] = list; st.auditAt[patientId] = Date.now();
      return { list: list, changed: JSON.stringify(list) !== before };
    }).catch(function () { return { list: st.audit[patientId] || [], changed: false }; });
  }

  function setRole(role) {
    return req('/rest/v1/rpc/set_active_role', { method: 'POST', body: { p_role: role } }).then(function (r) {
      if (r.status >= 300) return false;
      st.activeRole = (typeof r.json === 'string') ? r.json : role;
      keep();
      return true;
    }).catch(function () { return false; });
  }

  function members() {
    return req('/rest/v1/members?select=user_id,email,role,roles,active_role,created').then(function (r) {
      if (r.status === 200 && r.json) st.members = r.json;
      return st.members;
    }).catch(function () { return st.members; });
  }

  function rpc(fn, body) {
    return req('/rest/v1/rpc/' + fn, { method: 'POST', body: body || {} }).then(function (r) {
      return { status: r.status, json: r.json };
    }).catch(function () { return { status: 0, json: null }; });
  }

  function team() {
    return rpc('team').then(function (r) {
      if (r.status < 300 && r.json) { st.team = r.json; st.teamAt = Date.now(); }
      return st.team || [];
    });
  }

  function isOwner() {
    return rpc('is_owner').then(function (r) {
      st.owner = (r.status < 300 && r.json === true);
      return st.owner;
    });
  }

  function createInvite(email, role) {
    return rpc('create_invite', { p_email: email || '', p_role: role || 'practitioner' }).then(function (r) {
      if (r.status < 300 && r.json && r.json.ok) return { ok: true, token: r.json.token };
      return { ok: false, err: (r.json && (r.json.message || r.json.error)) || ('HTTP ' + r.status) };
    });
  }

  function acceptInvite(token) {
    return rpc('accept_invite', { p_token: String(token || '') }).then(function (r) {
      if (r.status < 300 && r.json) return r.json;
      return { ok: false, why: (r.json && r.json.message) || ('HTTP ' + r.status) };
    });
  }

  function removeMember(id) {
    return rpc('remove_member', { p_member: id }).then(function (r) {
      return r.status < 300 && r.json === true;
    });
  }

  function setMemberPatients(id, ids) {
    return rpc('set_member_patients', { p_member: id, p_patients: ids || [] }).then(function (r) {
      if (r.status < 300) return { ok: true, n: r.json };
      return { ok: false, err: (r.json && r.json.message) || ('HTTP ' + r.status) };
    });
  }

  function patientMessages(pid) {
    return req('/rest/v1/messages?select=id,sender,body,at,photo&patient_id=eq.' + encodeURIComponent(pid) + '&order=at.asc&limit=100').then(function (r) {
      var list = (r.status === 200 && r.json) ? r.json : [];
      st.msgs[pid] = list; st.msgsAt[pid] = Date.now();
      return list;
    }).catch(function () { return st.msgs[pid] || []; });
  }

  function sendMessage(pid, body) {
    if (!st.org) return Promise.resolve(false);
    return req('/rest/v1/messages', { method: 'POST', headers: { prefer: 'return=minimal' }, body: [{
      id: 'c_' + Math.random().toString(36).slice(2, 10), org_id: st.org, patient_id: pid,
      sender: 'clinic', body: String(body || ''), seen_clinic: true
    }] }).then(function (r) { return r.status < 300; }).catch(function () { return false; });
  }

  function issueCode(pid, days, kind, planId) {
    return rpc('issue_code', { p_patient: pid, p_days: days, p_plan: planId || null, p_kind: kind || 'paid' }).then(function (r) {
      if (r.status < 300 && r.json && r.json.ok) return r.json;
      return { ok: false, err: (r.json && r.json.message) || ('HTTP ' + r.status) };
    });
  }

  function memberAccess(id) {
    return req('/rest/v1/patient_access?select=patient_id&member_id=eq.' + encodeURIComponent(id)).then(function (r) {
      return (r.status === 200 && r.json) ? r.json.map(function (x) { return x.patient_id; }) : [];
    }).catch(function () { return []; });
  }

  function auditAll(f) {
    f = f || {};
    var q = '/rest/v1/audit?select=id,action,actor_email,role,at,before,after,patient_id&order=at.desc&limit=200';
    if (f.patient) q += '&patient_id=eq.' + encodeURIComponent(f.patient);
    if (f.from) q += '&at=gte.' + encodeURIComponent(f.from + 'T00:00:00');
    if (f.to) q += '&at=lte.' + encodeURIComponent(f.to + 'T23:59:59');
    return req(q).then(function (r) { return (r.status === 200 && r.json) ? r.json : []; }).catch(function () { return []; });
  }

  return { st: st, load: load, whoami: whoami, loadAudit: loadAudit, setRole: setRole, members: members,
    team: team, isOwner: isOwner, createInvite: createInvite, acceptInvite: acceptInvite,
    removeMember: removeMember, setMemberPatients: setMemberPatients, auditAll: auditAll, memberAccess: memberAccess,
    patientMessages: patientMessages, sendMessage: sendMessage, issueCode: issueCode, signUp: signUp, signIn: signIn, signOut: signOut,
    refresh: refresh, ensure: ensure, loadAll: loadAll, saveDoc: saveDoc, takeHash: takeHash, clear: clear,
    pull: pull, push: push };
})();
