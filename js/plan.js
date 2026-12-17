/* Nova Clinic — nutrition plans: model, editor, templates, client share links */
window.NOVA_PLAN = (function () {
  'use strict';
  var N = window.NOVA;

  var SLOTS = [
    { k: 'breakfast', def: '08:00' },
    { k: 'snack', def: '11:00' },
    { k: 'lunch', def: '14:00' },
    { k: 'snack', def: '17:00' },
    { k: 'dinner', def: '20:00' }
  ];

  function item() { return { food: '', portion: '', sub: '' }; }
  function meal(slot) { return { slot: slot || 'breakfast', time: '', items: [item()], note: '' }; }
  function day(n) { return { name: '', meals: SLOTS.slice(0, 4).map(function (s) { return meal(s.k); }) }; }
  function newPlan(title) {
    var d = day();
    d.name = N.t('day') + ' 1';
    return { id: N.uid('pl'), title: title || '', start: N.todayISO(), days: [d], notes: '', created: new Date().toISOString() };
  }
  function dayName(d, i) { return d.name || (N.t('day') + ' ' + (i + 1)); }
  function slotLabel(k) { return N.t(k === 'breakfast' ? 'breakfast' : k === 'lunch' ? 'lunch' : k === 'dinner' ? 'dinner' : 'snack'); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function countItems(p) {
    var n = 0; (p.days || []).forEach(function (d) { (d.meals || []).forEach(function (m) { n += (m.items || []).filter(function (i) { return i.food && i.food.trim(); }).length; }); });
    return n;
  }

  function setPath(obj, path, val) {
    var parts = path.split('.'), o = obj;
    for (var i = 0; i < parts.length - 1; i++) { var k = parts[i]; if (o[k] == null) o[k] = (parts[i + 1] === '' || /^\d+$/.test(parts[i + 1])) ? [] : {}; o = o[k]; }
    o[parts[parts.length - 1]] = val;
  }

  /* ---------- editor ---------- */
  function editor(plan, di, opts) {
    opts = opts || {};
    var d = plan.days[di] || plan.days[0];
    if (!d) return '';
    var html = '';
    html += '<div class="field" style="margin-bottom:12px"><label>' + N.t('plan_name') + '</label>' +
      '<input data-f="title" value="' + N.esc(plan.title) + '" placeholder="' + N.esc(N.t('new_plan_title')) + '"></div>';
    html += '<div class="daybar" style="margin-bottom:12px">' + plan.days.map(function (dd, i) {
      return '<button type="button" data-act="plan-day" data-i="' + i + '" class="' + (i === di ? 'on' : '') + '">' + N.esc(dayName(dd, i)) + '</button>';
    }).join('') + '<button type="button" class="btn sm" data-act="plan-add-day" style="flex:0 0 auto">+ ' + N.t('add_day') + '</button></div>';

    html += (d.meals || []).map(function (m, mi) {
      return '<div class="meal" style="margin-bottom:9px">' +
        '<div class="meal-head"><span class="meal-slot">' + slotLabel(m.slot) + '</span>' +
        '<div class="row" style="gap:6px">' +
        '<input data-f="days.' + di + '.meals.' + mi + '.time" value="' + N.esc(m.time || '') + '" placeholder="--:--" style="width:74px;padding:6px 8px;font-size:12.5px;text-align:center">' +
        '<button type="button" class="btn sm ghost" data-act="plan-del-meal" data-i="' + mi + '" style="color:var(--bad);padding:6px 9px">' + window.NOVA_UI.icon('trash') + '</button>' +
        '</div></div>' +
        (m.items || []).map(function (it, ii) {
          var base = 'days.' + di + '.meals.' + mi + '.items.' + ii;
          return '<div class="pitem">' +
            '<input data-f="' + base + '.food" value="' + N.esc(it.food || '') + '" placeholder="' + N.t('food') + '">' +
            '<input data-f="' + base + '.portion" value="' + N.esc(it.portion || '') + '" placeholder="' + N.t('portion') + '">' +
            '<input class="sub" data-f="' + base + '.sub" value="' + N.esc(it.sub || '') + '" placeholder="' + N.t('substitute') + '">' +
            '<button type="button" class="del" data-act="plan-del-item" data-i="' + mi + '" data-j="' + ii + '">×</button>' +
            '</div>';
        }).join('') +
        '<button type="button" class="btn sm ghost" data-act="plan-add-item" data-i="' + mi + '" style="margin-top:2px">+ ' + N.t('add_item') + '</button>' +
        '</div>';
    }).join('');

    html += '<div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn sm" data-act="plan-add-meal">+ ' + N.t('add_meal') + '</button>' +
      '<button type="button" class="btn sm ghost" data-act="plan-del-day" data-i="' + di + '" style="color:var(--bad)">' + N.t('delete') + ' ' + N.t('day') + '</button></div>';

    html += '<div class="field" style="margin-top:12px"><label>' + N.t('notes') + '</label>' +
      '<textarea data-f="notes" placeholder="' + N.esc(N.t('notes_ph')) + '">' + N.esc(plan.notes || '') + '</textarea></div>';
    return html;
  }

  /* ---------- read-only plan view ---------- */
  function view(plan, compact) {
    var html = '';
    (plan.days || []).forEach(function (d, i) {
      html += '<div class="card" style="margin-bottom:10px">' +
        '<div class="row between" style="margin-bottom:8px"><div class="h3">' + N.esc(dayName(d, i)) + '</div>' +
        '<span class="chip tq">' + (function(){ var c = (d.meals || []).reduce(function (a, m) { return a + (m.items || []).filter(function (x) { return x.food && x.food.trim(); }).length; }, 0); return c + ' ' + N.pl(c, 'item'); })() + '</span></div>';
      (d.meals || []).forEach(function (m) {
        var items = (m.items || []).filter(function (x) { return x.food && x.food.trim(); });
        if (!items.length) return;
        html += '<div style="margin-bottom:9px"><div class="row" style="gap:7px"><span class="meal-slot">' + slotLabel(m.slot) + '</span>' +
          (m.time ? '<span class="meal-time">' + N.esc(m.time) + '</span>' : '') + '</div>';
        items.forEach(function (it) {
          html += '<div style="padding:4px 0 4px 0;border-bottom:1px solid var(--line-2)">' +
            '<div style="font-size:14px"><b style="font-weight:700">' + N.esc(it.food) + '</b>' +
            (it.portion ? ' <span class="muted" style="font-size:12.5px">· ' + N.esc(it.portion) + '</span>' : '') + '</div>' +
            (it.sub ? '<div class="tiny" style="margin-top:1px">' + N.t('substitute') + ': ' + N.esc(it.sub) + '</div>' : '') +
            '</div>';
        });
        html += '</div>';
      });
      html += '</div>';
    });
    if (plan.notes) html += '<div class="card tight"><div class="tiny" style="white-space:pre-wrap">' + N.esc(plan.notes) + '</div></div>';
    return html;
  }

  /* ---------- share link ---------- */
  function b64u(bytes) {
    var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(str) {
    var s = String(str).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function pack(obj) {
    var json = JSON.stringify(obj), bytes = new TextEncoder().encode(json);
    if (window.CompressionStream) {
      return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw')))
        .arrayBuffer().then(function (ab) { return 'z' + b64u(new Uint8Array(ab)); })
        .catch(function () { return 'j' + b64u(bytes); });
    }
    return Promise.resolve('j' + b64u(bytes));
  }
  function unpack(str) {
    var kind = str.charAt(0), body = str.slice(1), bytes = unb64u(body);
    if (kind === 'z' && window.DecompressionStream) {
      return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')))
        .arrayBuffer().then(function (ab) { return JSON.parse(new TextDecoder().decode(new Uint8Array(ab))); });
    }
    return Promise.resolve(JSON.parse(new TextDecoder().decode(bytes)));
  }
  function shareLink(patient, plan) {
    var payload = {
      n: patient.name || '',
      t: plan.title || '',
      s: plan.start || '',
      d: (plan.days || []).map(function (d, i) {
        return { n: dayName(d, i), m: (d.meals || []).map(function (m) {
          return { s: m.slot, t: m.time || '', i: (m.items || []).filter(function (x) { return x.food && x.food.trim(); }).map(function (x) { return [x.food, x.portion || '', x.sub || '']; }) };
        }) };
      }),
      o: plan.notes || '',
      c: N.S.data.profile.name || '', p: N.S.data.profile.phone || '', w: 1
    };
    return pack(payload).then(function (code) {
      return location.origin + location.pathname + '#/share/' + code;
    });
  }
  function expand(payload) {
    return {
      name: payload.n || '', title: payload.t || '', start: payload.s || '', notes: payload.o || '',
      days: (payload.d || []).map(function (d) {
        return { name: d.n, meals: (d.m || []).map(function (m) {
          return { slot: m.s, time: m.t, items: (m.i || []).map(function (a) { return { food: a[0], portion: a[1], sub: a[2] }; }) };
        }) };
      })
    };
  }

  return { SLOTS: SLOTS, item: item, meal: meal, day: day, newPlan: newPlan, dayName: dayName, slotLabel: slotLabel,
    clone: clone, countItems: countItems, setPath: setPath, editor: editor, view: view, shareLink: shareLink, expand: expand, unpack: unpack };
})();
