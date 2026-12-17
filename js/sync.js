/* Nova Clinic — cross-device sync (pairing key, no secret in the bundle) */
window.NOVA_SYNC = (function () {
  'use strict';
  var N = window.NOVA, S = N.S;
  var EP = 'https://yldcivkctyndbgkdydab.supabase.co/functions/v1/clinic-sync';
  var LS = 'nova.clinic.sync';
  var st = { key: '', rev: 0, last: 0, on: false, busy: false, err: '', msg: '' };

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(LS) || 'null');
      if (o && o.key) { st.key = o.key; st.rev = o.rev || 0; st.last = o.last || 0; st.on = !!o.on; }
    } catch (e) {}
  }
  function keep() { try { localStorage.setItem(LS, JSON.stringify({ key: st.key, rev: st.rev, last: st.last, on: st.on })); } catch (e) {} }

  function genKey() {
    var a = new Uint8Array(20), out = '';
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
    for (var i = 0; i < a.length; i++) out += ('0' + a[i].toString(36)).slice(-2);
    return out.toUpperCase().replace(/(.{5})(?=.)/g, '$1-');
  }

  function payload() {
    var d = JSON.parse(JSON.stringify(S.data));
    if (d.profile) delete d.profile.pin;
    return d;
  }

  function api(op, data) {
    return fetch(EP, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-key': st.key },
      body: JSON.stringify({ op: op, rev: st.rev, data: data })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, json: j }; });
    });
  }

  /* ---------- merge: newest doc wins, records union by id, tombstones respected ---------- */
  function merge(a, b) {
    if (!b) return a;
    var newer = ((b.savedAt || 0) > (a.savedAt || 0)) ? b : a;
    var older = (newer === b) ? a : b;
    var out = JSON.parse(JSON.stringify(newer));
    var tomb = {};
    [older.tomb || {}, newer.tomb || {}].forEach(function (t) { Object.keys(t).forEach(function (k) { tomb[k] = Math.max(tomb[k] || 0, t[k]); }); });
    out.tomb = tomb;
    var byId = {};
    (newer.patients || []).forEach(function (p) { byId[p.id] = p; });
    (older.patients || []).forEach(function (p) { if (!byId[p.id]) byId[p.id] = p; });
    out.patients = Object.keys(byId).map(function (k) { return byId[k]; }).filter(function (p) { return !tomb[p.id]; });
    out.patients.forEach(function (p) {
      var o = (older.patients || []).filter(function (x) { return x.id === p.id; })[0];
      if (!o) return;
      ['measurements', 'plans', 'followups'].forEach(function (k) {
        var seen = {}, arr = [];
        (p[k] || []).forEach(function (x) { if (!seen[x.id]) { seen[x.id] = 1; arr.push(x); } });
        (o[k] || []).forEach(function (x) { if (!seen[x.id]) { seen[x.id] = 1; arr.push(x); } });
        p[k] = arr.filter(function (x) { return !tomb[x.id]; });
      });
    });
    var t = {};
    (newer.templates || []).forEach(function (x) { t[x.id] = x; });
    (older.templates || []).forEach(function (x) { if (!t[x.id]) t[x.id] = x; });
    out.templates = Object.keys(t).map(function (k) { return t[k]; }).filter(function (x) { return !tomb[x.id]; });
    out.savedAt = Math.max(a.savedAt || 0, b.savedAt || 0);
    out.profile = out.profile || {};
    if (a.profile && a.profile.pin) out.profile.pin = a.profile.pin;
    return out;
  }

  /* ---------- operations ---------- */
  function pull(silent) {
    if (!st.on || !st.key) return Promise.resolve(false);
    return api('pull', null).then(function (r) {
      if (r.status === 200) {
        if (r.json.data) {
          var merged = merge(S.data, r.json.data);
          if (JSON.stringify(merged) !== JSON.stringify(S.data)) {
            S.data = merged; N.save(); N.render();
            if (!silent) N.toast(N.t('sync_done'));
          }
        }
        st.rev = r.json.rev || 0; st.last = Date.now(); st.err = ''; keep();
        return true;
      }
      st.err = (r.json && (r.json.error || r.json.message)) || ('HTTP ' + r.status);
      keep();
      return false;
    }).catch(function (e) { st.err = 'network'; return false; });
  }

  function pushOnce() {
    return api('push', payload()).then(function (r) {
      if (r.status === 200) { st.rev = r.json.rev; st.last = Date.now(); st.err = ''; keep(); return true; }
      if (r.status === 409) {
        var merged = merge(S.data, r.json.data);
        S.data = merged; N.save(); N.render();
        st.rev = r.json.rev || 0; keep();
        return api('push', payload()).then(function (r2) {
          if (r2.status === 200) { st.rev = r2.json.rev; st.last = Date.now(); st.err = ''; keep(); return true; }
          st.err = 'conflict'; return false;
        });
      }
      st.err = (r.json && (r.json.error || r.json.message)) || ('HTTP ' + r.status);
      keep();
      return false;
    }).catch(function () { st.err = 'network'; return false; });
  }

  var tmr = null;
  function push() {
    if (!st.on || !st.key) return;
    clearTimeout(tmr);
    tmr = setTimeout(function () {
      if (st.busy) return;
      st.busy = true;
      pushOnce().then(function () { st.busy = false; if (st.err) N.toast(N.t('sync_offline')); });
    }, 1200);
  }

  function startNew() {
    st.key = genKey(); st.rev = 0; st.on = true; keep();
    return api('pair', payload()).then(function (r) {
      if (r.status === 200) { st.last = Date.now(); keep(); return true; }
      st.err = (r.json && r.json.error) || ('HTTP ' + r.status); st.on = false; keep(); return false;
    }).catch(function () { st.err = 'network'; st.on = false; keep(); return false; });
  }

  function joinWith(key) {
    st.key = String(key || '').trim().toUpperCase(); st.on = true; st.rev = 0;
    return api('pull', null).then(function (r) {
      if (r.status === 200) {
        if (r.json.data) { S.data = merge(S.data, r.json.data); N.save(); }
        st.rev = r.json.rev || 0; st.last = Date.now(); st.err = ''; keep();
        N.render();
        return pushOnce();
      }
      st.on = false; keep();
      st.err = r.status === 401 ? 'unknown' : ((r.json && r.json.error) || ('HTTP ' + r.status));
      return false;
    }).catch(function () { st.on = false; st.err = 'network'; keep(); return false; });
  }

  function stop() { st.on = false; st.key = ''; st.rev = 0; st.last = 0; keep(); }

  return { st: st, load: load, pull: pull, push: push, startNew: startNew, joinWith: joinWith, stop: stop, merge: merge, genKey: genKey };
})();
