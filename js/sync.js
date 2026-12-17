/* Nova Clinic — cross-device sync
   One-time pairing code -> long-lived per-device token.
   The device keeps only its own token; nothing here can mint another one. */
window.NOVA_SYNC = (function () {
  'use strict';
  var N = window.NOVA, S = N.S;
  var EP = 'https://yldcivkctyndbgkdydab.supabase.co/functions/v1/clinic-sync';
  var LS = 'nova.clinic.sync';
  var st = {
    dev: '', rev: 0, last: 0, on: false, busy: false, err: '', needPair: false,
    legacy: '', devices: [], devicesAt: 0, self: '', code: '', codeExp: 0
  };

  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(LS) || 'null');
      if (!o) return;
      if (o.dev) { st.dev = o.dev; st.rev = o.rev || 0; st.last = o.last || 0; st.on = !!o.on; }
      else if (o.legacy || o.key) { st.legacy = o.legacy || o.key; st.on = true; }
    } catch (e) {}
  }
  function keep() {
    try {
      localStorage.setItem(LS, JSON.stringify({
        v: 2, dev: st.dev, rev: st.rev, last: st.last, on: st.on, legacy: st.legacy || ''
      }));
    } catch (e) {}
  }
  function forget() { try { localStorage.removeItem(LS); } catch (e) {} }

  function deviceName() {
    var ua = navigator.userAgent || '';
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/iPad/.test(ua)) return 'iPad';
    if (/Android/.test(ua)) return 'Android';
    if (/Macintosh|Mac OS X/.test(ua)) return 'Mac';
    if (/Windows/.test(ua)) return 'Windows';
    return 'Browser';
  }

  function api(op, body, hdr) {
    var h = { 'content-type': 'application/json' };
    if (st.dev) h['x-device'] = st.dev;
    if (st.legacy) h['x-legacy'] = st.legacy;
    if (hdr) for (var k in hdr) h[k] = hdr[k];
    var payload = { op: op, rev: st.rev, name: deviceName() };
    if (body) for (var b in body) payload[b] = body[b];
    return fetch(EP, { method: 'POST', headers: h, body: JSON.stringify(payload) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, json: j }; });
      });
  }

  /* a dead or revoked token: keep every byte of local data, ask for a new pairing */
  function killed(r) {
    if (r.status !== 401) return false;
    var e = (r.json && r.json.error) || '';
    if (e === 'code_used' || e === 'code_expired') return false;
    st.on = false; st.dev = ''; st.rev = 0; st.needPair = true;
    st.err = e === 'device_revoked' ? 'revoked' : 'pair';
    st.devices = []; st.self = '';
    forget();
    return true;
  }

  /* old builds paired with a shared key: swap it for a device token, once, silently */
  var readying = null;
  function migrate() {
    if (!st.legacy) return Promise.resolve(true);
    return api('pull', null, { 'x-legacy': st.legacy }).then(function (r) {
      if (r.status === 200 && r.json.device) {
        st.dev = r.json.device; st.rev = r.json.rev || 0; st.legacy = '';
        st.on = true; st.last = Date.now(); st.err = ''; st.needPair = false;
        keep();
        if (r.json.data) {
          var m = merge(S.data, r.json.data);
          if (JSON.stringify(m) !== JSON.stringify(S.data)) { S.data = m; N.save(); N.render(); }
        }
        return true;
      }
      return false;
    }).catch(function () { return false; });
  }
  function ready() {
    if (!readying) readying = migrate().then(function (ok) { readying = null; return ok; });
    return readying;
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

  function payload() {
    var d = JSON.parse(JSON.stringify(S.data));
    if (d.profile) delete d.profile.pin;   /* the PIN never leaves this device */
    return d;
  }

  /* ---------- operations ---------- */
  function pull(silent) {
    if (!st.on) return Promise.resolve(false);
    return ready().then(function (ok) {
      if (!ok || !st.dev) return false;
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
        if (killed(r)) { if (!silent) N.toast(N.t('sync_need_pair')); N.render(); return false; }
        st.err = (r.json && (r.json.error || r.json.message)) || ('HTTP ' + r.status);
        keep();
        return false;
      }).catch(function () { st.err = 'network'; return false; });
    });
  }

  function pushOnce() {
    return api('push', { data: payload() }).then(function (r) {
      if (r.status === 200) { st.rev = r.json.rev; st.last = Date.now(); st.err = ''; keep(); return true; }
      if (r.status === 409) {
        var merged = merge(S.data, r.json.data);
        S.data = merged; N.save(); N.render();
        st.rev = r.json.rev || 0; keep();
        return api('push', { data: payload() }).then(function (r2) {
          if (r2.status === 200) { st.rev = r2.json.rev; st.last = Date.now(); st.err = ''; keep(); return true; }
          st.err = 'conflict'; return false;
        });
      }
      if (killed(r)) { N.toast(N.t('sync_need_pair')); N.render(); return false; }
      st.err = (r.json && (r.json.error || r.json.message)) || ('HTTP ' + r.status);
      keep();
      return false;
    }).catch(function () { st.err = 'network'; return false; });
  }

  var tmr = null;
  function push() {
    if (!st.on) return;
    clearTimeout(tmr);
    tmr = setTimeout(function () {
      if (st.busy) return;
      st.busy = true;
      ready().then(function (ok) {
        if (!ok || !st.dev) { st.busy = false; return; }
        pushOnce().then(function () { st.busy = false; if (st.err && st.err !== 'pair' && st.err !== 'revoked') N.toast(N.t('sync_offline')); });
      });
    }, 1200);
  }

  /* first device on a brand new account */
  function startNew() {
    st.needPair = false; st.err = '';
    return api('create', { data: payload() }).then(function (r) {
      if (r.status === 200 && r.json.device) {
        st.dev = r.json.device; st.rev = r.json.rev || 0; st.on = true;
        st.last = Date.now(); st.legacy = ''; keep();
        return true;
      }
      st.err = (r.json && r.json.error) || ('HTTP ' + r.status);
      return false;
    }).catch(function () { st.err = 'network'; return false; });
  }

  /* a second device: redeem a one-time code */
  /* the code is shown as XXXX-XXXX; accept it typed with or without the dash */
  function canon(s) {
    var c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return c.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : c;
  }

  function pairWith(code) {
    var c = canon(code);
    if (c.length < 6) return Promise.resolve({ ok: false, err: 'short' });
    st.needPair = false; st.err = '';
    var hadDev = st.dev;
    st.dev = ''; st.legacy = '';
    return api('pair', null, { 'x-pair': c }).then(function (r) {
      if (r.status === 200 && r.json.device) {
        st.dev = r.json.device; st.rev = r.json.rev || 0; st.on = true;
        st.last = Date.now(); st.legacy = ''; keep();
        if (r.json.data) { S.data = merge(S.data, r.json.data); N.save(); N.render(); }
        return pushOnce().then(function () { return { ok: true }; });
      }
      st.dev = hadDev; st.rev = hadDev ? st.rev : 0;
      var e = (r.json && r.json.error) || ('HTTP ' + r.status);
      if (r.status === 401) { st.err = e; return { ok: false, err: e }; }
      st.err = e;
      return { ok: false, err: e };
    }).catch(function () { st.dev = hadDev; st.err = 'network'; return { ok: false, err: 'network' }; });
  }

  /* ask the server for a one-time code to type on the other device */
  function makeCode() {
    return api('code', null).then(function (r) {
      if (r.status === 200) {
        st.code = r.json.code; st.codeExp = new Date(r.json.expires).getTime();
        return { ok: true, code: st.code, expires: st.codeExp };
      }
      if (killed(r)) { N.render(); return { ok: false, err: st.err }; }
      return { ok: false, err: (r.json && r.json.error) || ('HTTP ' + r.status) };
    }).catch(function () { return { ok: false, err: 'network' }; });
  }

  function devices() {
    if (!st.on) return Promise.resolve([]);
    return ready().then(function (ok) {
      if (!ok || !st.dev) return [];
      return api('devices', null).then(function (r) {
        if (r.status === 200 && r.json.devices) {
          st.devices = r.json.devices; st.devicesAt = Date.now();
          var me = st.devices.filter(function (d) { return d.self; })[0];
          if (me) st.self = me.id;
          return st.devices;
        }
        if (killed(r)) N.render();
        return st.devices;
      }).catch(function () { return st.devices; });
    });
  }

  /* refresh the list and repaint only when it actually changed */
  function refreshDevices() {
    var before = JSON.stringify(st.devices);
    return devices().then(function (list) {
      if (JSON.stringify(list) !== before) N.render();
      return list;
    });
  }

  function revoke(id) {
    return api('revoke', { device: String(id || '') }).then(function (r) {
      if (r.status === 200) {
        st.devices = st.devices.map(function (d) { return d.id === id ? { id: d.id, name: d.name, created: d.created, last_seen: d.last_seen, revoked: true, self: d.self } : d; });
        return true;
      }
      if (killed(r)) N.render();
      return false;
    }).catch(function () { return false; });
  }

  /* turn sync off on this device and kill its token on the server */
  function stop() {
    var old = st.dev;
    st.on = false; st.dev = ''; st.rev = 0; st.last = 0; st.devices = [];
    st.self = ''; st.err = ''; st.needPair = false; st.code = ''; st.codeExp = 0;
    forget();
    if (!old) return Promise.resolve();
    return fetch(EP, { method: 'POST', headers: { 'content-type': 'application/json', 'x-device': old }, body: JSON.stringify({ op: 'devices' }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var me = (j.devices || []).filter(function (d) { return d.self; })[0];
        if (!me) return;
        return fetch(EP, { method: 'POST', headers: { 'content-type': 'application/json', 'x-device': old }, body: JSON.stringify({ op: 'revoke', device: me.id }) });
      }).catch(function () {});
  }

  return {
    st: st, load: load, pull: pull, push: push, startNew: startNew,
    pairWith: pairWith, joinWith: pairWith, makeCode: makeCode,
    devices: devices, refreshDevices: refreshDevices, revoke: revoke,
    stop: stop, merge: merge
  };
})();
