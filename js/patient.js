/* Nova — the patient's app. Sign in with the code from the clinic, see today's
   plan, log weight and a photo of what you ate, watch progress, talk to her. */
(function () {
  'use strict';
  var BASE = 'https://yldcivkctyndbgkdydab.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlsZGNpdmtjdHluZGJna2R5ZGFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4NDI0NjEsImV4cCI6MjExMjQxODQ2MX0.OCh6g6u7azmvy4qBo-iTLjde3u6c7WtHIqw0zHT2snk';
  var LS = 'nova.patient';
  var S = { token: '', refresh: '', exp: 0, code: '', home: null, tab: 'home', msgs: null, meas: null, busy: false };
  var T = {
    hi: 'أهلاً', code_title: 'كود الاشتراك', code_hint: 'اكتبي الكود اللي د. أمنية بعتته لك',
    code_go: 'دخول', code_bad: 'الكود مش صح أو الاشتراك خلص — كلمي د. أمنية',
    days_left: 'فاضل', day: 'يوم', ends: 'اشتراكك لحد', expired: 'اشتراكك خلص',
    expired_hint: 'كلمي د. أمنية تجدده لك', today: 'خطة النهاردة', no_plan: 'لسه مفيش خطة — د. أمنية بتحضرها',
    no_plan_hint: 'هتلاقيها هنا أول ما تجهز',
    breakfast: 'الفطار', lunch: 'الغدا', dinner: 'العشا', snack: 'سناك',
    log: 'تسجيل قياس', weight: 'وزنك النهاردة', waist: 'الوسط', photo: 'صورة أكل',
    save: 'حفظ', saved: 'اتسجل', progress: 'تقدمك', msgs: 'رسايل', send: 'إرسال',
    msg_ph: 'اكتبي رسالة لد. أمنية', no_msgs: 'لسه مفيش رسايل', start_w: 'ابدئي بوزنك',
    kg: 'كجم', cm: 'سم', home: 'النهاردة', logt: 'تسجيل', progt: 'تقدمي', msgt: 'رسايل',
    out: 'خروج', photo_note: 'صوّري طبقك وهاتقدّر لك السعرات، والصورة بتوصل لد. أمنية مع القياس', take: 'صوّري', retake: 'تغيير الصورة',
    analyzing: 'بص في الصورة…', meal_kcal: 'سعرة', meal_est: 'تقدير تقريبي', meal_portion: 'الحصة',
    meal_hint: 'الرقم تقدير مش قياس — ظبطي الحصة لو الطبق مختلف',
    meal_wrong: 'مش الأكل ده؟ صوّري تاني', meal_err: 'مش عارفة أحلل الصورة دلوقتي، ممكن تسجلي الوزن من غيرها',
    meal_p: 'بروتين', meal_c: 'كارب', meal_f: 'دهون', meal_again: 'تحليل صورة تانية'
  };
  var FOOD = {
    'كشرى': 'koshari', 'كشري': 'koshari', 'فول': 'ful', 'طعمية': 'taameya', 'فلافل': 'taameya',
    'ملوخية': 'molokhia', 'كبسة': 'koshari', 'أرز': 'koshari', 'رز': 'koshari', 'فراخ': 'chicken',
    'دجاج': 'chicken', 'شيش': 'chicken', 'سلطة': 'salad', 'فتوش': 'salad', 'زبادي': 'yogurt',
    'لبن': 'yogurt', 'لبنة': 'yogurt', 'ورق عنب': 'mahshi', 'محشي': 'mahshi'
  };
  var VISION = 'https://nova-vision.menomone313.workers.dev/meal';

  function pic(name) {
    var f = String(name || '');
    for (var k in FOOD) if (f.indexOf(k) >= 0) return 'assets/food/' + FOOD[k] + '.jpg';
    return 'assets/food/salad.jpg';
  }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('on'); setTimeout(function () { t.classList.remove('on'); }, 2600); }

  function keep() { try { localStorage.setItem(LS, JSON.stringify({ token: S.token, refresh: S.refresh, exp: S.exp, code: S.code })); } catch (e) {} }
  function load() { try { var o = JSON.parse(localStorage.getItem(LS) || 'null'); if (o && o.token) { S.token = o.token; S.refresh = o.refresh; S.exp = o.exp; S.code = o.code || ''; } } catch (e) {} }

  function api(path, opts) {
    opts = opts || {};
    var h = { apikey: KEY, 'content-type': 'application/json' };
    if (S.token) h.authorization = 'Bearer ' + S.token;
    return fetch(BASE + path, { method: opts.method || 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) { return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} return { status: r.status, json: j }; }); });
  }
  function auth(path, body) {
    return fetch(BASE + path, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} return { status: r.status, json: j }; }); });
  }

  var MAIL = '@nova-patient.app';
  function canon(s) {
    var c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return c.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : c;
  }
  function signIn(code) {
    var full = canon(code);
    var c = full.replace(/-/g, '');
    if (c.length < 6) return Promise.resolve(false);
    var email = c.toLowerCase() + MAIL;
    S.code = full;
    return auth('/auth/v1/token?grant_type=password', { email: email, password: c }).then(function (r) {
      if (r.status === 200 && r.json && r.json.access_token) { adopt(r.json); return claim(full); }
      return auth('/auth/v1/signup', { email: email, password: c, data: { role: 'patient' } }).then(function (r2) {
        if (r2.status < 300 && r2.json && r2.json.access_token) { adopt(r2.json); return claim(full); }
        return false;
      });
    });
  }
  function adopt(j) { S.token = j.access_token; S.refresh = j.refresh_token || ''; S.exp = Date.now() + (Number(j.expires_in || 3600) * 1000); keep(); }
  function claim(code) {
    return api('/rest/v1/rpc/patient_claim', { method: 'POST', body: { p_code: code } }).then(function (r) {
      if (r.status < 300 && r.json && r.json.ok) return true;
      S.token = ''; keep();
      return false;
    });
  }
  function refresh() {
    if (!S.refresh) return Promise.resolve(false);
    return auth('/auth/v1/token?grant_type=refresh_token', { refresh_token: S.refresh }).then(function (r) {
      if (r.status === 200 && r.json && r.json.access_token) { adopt(r.json); return true; }
      return false;
    });
  }
  function ensure() { return (S.exp && Date.now() < S.exp - 60000) ? Promise.resolve(true) : refresh(); }

  function home() {
    return ensure().then(function () {
      return api('/rest/v1/rpc/patient_home', { method: 'POST', body: {} }).then(function (r) {
        if (r.status < 300 && r.json && r.json.ok) { S.home = r.json; return true; }
        S.home = null; return false;
      });
    });
  }
  function messages() {
    return api('/rest/v1/messages?select=id,sender,body,at&order=at.asc&limit=100').then(function (r) {
      S.msgs = (r.status === 200 && r.json) ? r.json : [];
      return S.msgs;
    });
  }
  function measurements() {
    return api('/rest/v1/measurements?select=id,date,w,waist,fat,updated_at,kcal,protein_g,carbs_g,fat_g,meal_note&deleted=eq.false&order=updated_at.desc&limit=40').then(function (r) {
      S.meas = (r.status === 200 && r.json) ? r.json : [];
      return S.meas;
    });
  }
  function saveWeight(w, waist, photo) {
    if (!S.home) return Promise.resolve(false);
    var pid = S.home.patient.id, org = S.home.org;
    var row = { id: 'm_' + Math.random().toString(36).slice(2, 10), org_id: org, patient_id: pid, date: new Date().toISOString().slice(0, 10), w: w, waist: waist, deleted: false, updated_at: new Date().toISOString() };
    var meal = mealValues();
    if (meal) { row.kcal = meal.kcal; row.protein_g = meal.protein; row.carbs_g = meal.carbs; row.fat_g = meal.fat; row.meal_note = meal.note; }
    return api('/rest/v1/measurements?on_conflict=org_id,id', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: [row] })
      .then(function (r) {
        if (r.status >= 300) return false;
        if (!photo) return true;
        return api('/rest/v1/messages', { method: 'POST', headers: { prefer: 'return=minimal' }, body: [{ id: 'g_' + Math.random().toString(36).slice(2, 10), org_id: org, patient_id: pid, sender: 'patient', body: mealCaption(), photo: photo }] }).then(function (r2) { return r2.status < 300; });
      });
  }
  function send(text) {
    if (!S.home || !text) return Promise.resolve(false);
    return api('/rest/v1/messages', { method: 'POST', headers: { prefer: 'return=minimal' }, body: [{ id: 'g_' + Math.random().toString(36).slice(2, 10), org_id: S.home.org, patient_id: S.home.patient.id, sender: 'patient', body: text }] }).then(function (r) { return r.status < 300; });
  }

  function mealValues() {
    if (!S.meal || !S.meal.base || S.meal.base.error) return null;
    var b = S.meal.base, m = S.meal.mult || 1, t = b.totals || {};
    var names = (b.dishes || []).map(function (d) { return d.name; }).filter(Boolean).slice(0, 4).join('، ');
    return {
      kcal: Math.round((t.kcal || 0) * m), protein: Math.round((t.protein || 0) * m),
      carbs: Math.round((t.carbs || 0) * m), fat: Math.round((t.fat || 0) * m),
      note: (names ? names + ' · ' : '') + 'تقدير' + (m !== 1 ? ' ×' + m : '')
    };
  }
  function mealCaption() {
    var v = mealValues();
    if (!v) return 'صورة الأكل';
    return 'صورة الأكل — ' + v.kcal + ' سعرة (تقدير) · بروتين ' + v.protein + ' · كارب ' + v.carbs + ' · دهون ' + v.fat;
  }
  function analyze(file) {
    return new Promise(function (resolve) {
      var rd = new FileReader();
      rd.onload = function () {
        var img = new Image();
        img.onload = function () {
          var c = document.createElement('canvas'), sc = Math.min(1, 900 / Math.max(img.width, img.height));
          c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          var data = c.toDataURL('image/jpeg', 0.72);
          S.photo = data;
          var body = { image: data, mime: 'image/jpeg', deviceId: (S.code || 'nova').replace(/[^A-Za-z0-9_-]/g, '') };
          fetch(VISION, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
            .then(function (r) { return r.json(); })
            .then(function (j) { resolve(j && typeof j === 'object' ? j : { ok: false }); })
            .catch(function () { resolve({ ok: false }); });
        };
        img.onerror = function () { resolve({ ok: false }); };
        img.src = rd.result;
      };
      rd.onerror = function () { resolve({ ok: false }); };
      rd.readAsDataURL(file);
    });
  }
  function mealCard() {
    var el = $('mealcard');
    if (!el) return;
    var r = S.meal;
    if (!r) { el.innerHTML = ''; return; }
    if (r.loading) { el.innerHTML = '<div class="card"><div class="tiny">' + T.analyzing + '</div></div>'; return; }
    var j = r.base || {};
    if (!j.ok || j.error || !j.totals) {
      el.innerHTML = '<div class="card"><div class="tiny">' + T.meal_err + '</div></div>';
      return;
    }
    var m = r.mult || 1, t = j.totals;
    var k = Math.round((t.kcal || 0) * m), pr = Math.round((t.protein || 0) * m), cb = Math.round((t.carbs || 0) * m), ft = Math.round((t.fat || 0) * m);
    var opts = [0.5, 1, 1.5, 2].map(function (v) {
      return '<button type="button" class="chip' + (v === m ? ' em' : '') + '" data-act="mult" data-v="' + v + '">' + (v === 0.5 ? 'نص' : v === 1 ? 'الحصة' : v === 1.5 ? '×١٫٥' : '×٢') + '</button>';
    }).join(' ');
    var dishes = (j.dishes || []).map(function (d) {
      return '<div class="prog-row"><span class="tiny">' + esc(d.name) + (d.portion ? ' · ' + esc(d.portion) : '') + '</span><span class="grow"></span><span class="tiny">' + Math.round((d.kcal || 0) * m) + '</span></div>';
    }).join('');
    el.innerHTML = '<div class="card">' +
      '<div class="row between" style="margin-bottom:6px"><div class="tiny">' + T.meal_kcal + '</div><span class="chip tq">' + T.meal_est + '</span></div>' +
      '<div style="font-size:30px;font-weight:700;color:var(--ink);line-height:1.1">≈ ' + k + ' <span style="font-size:13px;color:var(--muted)">' + T.meal_kcal + '</span></div>' +
      '<div class="tiny" style="margin-top:2px">' + T.meal_hint + '</div>' +
      '<div class="row" style="gap:6px;margin:8px 0 10px"><span class="chip">' + T.meal_p + ' ' + pr + 'غ</span><span class="chip">' + T.meal_c + ' ' + cb + 'غ</span><span class="chip">' + T.meal_f + ' ' + ft + 'غ</span></div>' +
      dishes + '<div class="tiny" style="margin-top:8px">' + T.meal_portion + ': ' + opts + '</div>' +
      '<button type="button" class="ghost-btn" style="margin-top:10px" data-act="repick">' + T.meal_wrong + '</button>' +
      '</div>';
  }

  /* ---------- views ---------- */
  function vLogin() {
    return '<div style="padding-top:34px;text-align:center">' +
      '<div style="font-size:30px;letter-spacing:6px;color:var(--ink);font-weight:700">NOVA</div>' +
      '<div style="font-size:12px;color:var(--muted);margin-bottom:26px">برنامجك مع د. أمنية</div></div>' +
      '<div class="card"><div class="h3" style="margin-bottom:4px">' + T.code_title + '</div>' +
      '<div class="tiny" style="margin-bottom:14px">' + T.code_hint + '</div>' +
      '<form id="codeform"><input class="code-in" name="code" autocapitalize="characters" autocomplete="one-time-code" placeholder="XXXX-XXXX" dir="ltr">' +
      '<button class="big-btn" type="submit" style="margin-top:14px">' + T.code_go + '</button></form></div>';
  }

  function vHome() {
    var h = S.home;
    if (!h) return '<div class="card"><div class="tiny">' + T.code_bad + '</div></div>';
    var left = Number(h.days_left || 0);
    var out = '<div class="p-top"><div><div class="p-hello">' + T.hi + '</div><div class="p-name">' + esc(h.patient.name) + '</div></div>' +
      '<button class="icon-btn" data-act="out" aria-label="' + T.out + '">⏻</button></div>';
    out += '<div class="sub-bar"><span class="tiny">' + (left > 0 ? T.days_left + ' ' + left + ' ' + T.day : T.expired) + '</span>' +
      '<span class="tiny">' + (h.ends ? T.ends + ' ' + esc(h.ends) : '') + '</span></div>';
    if (left <= 0) out += '<div class="card" style="border-color:rgba(248,113,113,.4)"><div class="tiny">' + T.expired_hint + '</div></div>';
    out += '<div class="card"><div class="row between" style="margin-bottom:10px"><div class="h3">' + T.today + '</div>' +
      (h.plan ? '<span class="chip tq">' + esc(h.plan.title || '') + '</span>' : '') + '</div>';
    if (!h.plan) {
      out += '<div class="tiny">' + T.no_plan + '</div><div class="tiny" style="opacity:.7;margin-top:6px">' + T.no_plan_hint + '</div>';
    } else {
      var days = h.plan.days || [];
      var d = days[Math.floor((new Date().getDate()) % Math.max(1, days.length))] || days[0] || { meals: [] };
      out += (d.meals || []).map(function (m) {
        var items = (m.items || []).filter(function (i) { return i.food && String(i.food).trim(); });
        if (!items.length) return '';
        var first = items[0];
        return '<div class="meal"><img src="' + pic(first.food) + '" alt="">' +
          '<div class="grow"><div class="mi">' + T[m.slot || 'snack'] + (m.time ? ' · ' + esc(m.time) : '') + '</div>' +
          items.map(function (i) {
            return '<div class="mp">' + esc(i.food) + (i.portion ? ' — ' + esc(i.portion) : '') +
              (i.sub ? '<span style="opacity:.65"> · بديل: ' + esc(i.sub) + '</span>' : '') + '</div>';
          }).join('') + '</div></div>';
      }).join('');
      if (!out.match(/class="meal"/)) out += '<div class="tiny">' + T.no_plan + '</div>';
    }
    out += '</div>';
    out += '<button class="big-btn" data-act="log">' + T.log + '</button>';
    out += '<button class="ghost-btn" data-act="tab" data-t="msgs">' + T.msgs + '</button>';
    return out;
  }

  function vLog() {
    return '<div class="p-top"><div class="p-name">' + T.log + '</div></div>' +
      '<div class="card"><form id="logform" class="stack">' +
      '<div class="field"><label>' + T.weight + ' (' + T.kg + ')</label><input name="w" inputmode="decimal" autofocus></div>' +
      '<div class="field"><label>' + T.waist + ' (' + T.cm + ')</label><input name="waist" inputmode="decimal"></div>' +
      '<div class="field"><label>' + T.photo + '</label><input id="photoin" type="file" accept="image/*" capture="environment" name="photo">' +
      '<div class="tiny" style="margin-top:6px">' + T.photo_note + '</div></div><div id="mealcard"></div>' +
      '<button class="big-btn" type="submit">' + T.save + '</button></form></div>';
  }

  function vProgress() {
    var rows = S.meas || [];
    if (!rows.length) return '<div class="p-top"><div class="p-name">' + T.progress + '</div></div><div class="card"><div class="tiny">' + T.start_w + '</div></div>';
    var first = rows[rows.length - 1], last = rows[0];
    var diff = (last.w != null && first.w != null) ? (Number(last.w) - Number(first.w)) : null;
    var out = '<div class="p-top"><div class="p-name">' + T.progress + '</div></div><div class="card">';
    out += '<div class="row between" style="margin-bottom:8px"><div><div class="tiny">' + T.progress + '</div><div style="font-size:26px;font-weight:700;color:var(--ink)">' + (last.w != null ? last.w + ' ' + T.kg : '—') + '</div></div>' +
      (diff != null ? '<span class="chip ' + (diff < 0 ? 'em' : 'tq') + '">' + (diff > 0 ? '+' : '') + Math.round(diff * 10) / 10 + ' ' + T.kg + '</span>' : '') + '</div>';
    out += rows.slice(0, 12).map(function (m) {
      return '<div class="prog-row"><span class="tiny">' + esc(m.date || '') + '</span><span class="grow"></span><span class="tiny">' + (m.w != null ? m.w + ' ' + T.kg : '—') + '</span></div>';
    }).join('');
    return out + '</div>';
  }

  function vMsgs() {
    var list = S.msgs;
    var out = '<div class="p-top"><div class="p-name">' + T.msgs + '</div></div>';
    if (!list) return out + '<div class="card"><div class="tiny">...</div></div>';
    if (!list.length) out += '<div class="card"><div class="tiny">' + T.no_msgs + '</div></div>';
    else out += '<div class="card">' + list.map(function (m) {
      var mine = m.sender === 'patient';
      return '<div class="msg ' + (mine ? 'me' : 'her') + '">' + esc(m.body) + '<span class="t">' + (m.at ? new Date(m.at).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '') + '</span></div>';
    }).join('') + '</div>';
    out += '<div class="card" style="padding:8px"><form id="msgform" class="row" style="gap:8px">' +
      '<input name="t" class="grow" placeholder="' + T.msg_ph + '" style="border-radius:14px">' +
      '<button class="btn primary" type="submit">' + T.send + '</button></form></div>';
    return out;
  }

  function tabs() {
    function ic(p) { return '<svg viewBox="0 0 24 24">' + p + '</svg>'; }
    var items = [['home', T.home, '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>'],
      ['log', T.logt, '<path d="M12 5v14M5 12h14"/>'],
      ['progress', T.progt, '<path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 3.5-4 3 2.5L20 7"/>'],
      ['msgs', T.msgt, '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z"/>']];
    return '<div class="p-tabs">' + items.map(function (i) {
      return '<button data-act="tab" data-t="' + i[0] + '" class="' + (S.tab === i[0] ? 'on' : '') + '">' + ic(i[2]) + '<span>' + i[1] + '</span></button>';
    }).join('') + '</div>';
  }

  function render() {
    var app = $('app');
    if (!S.token) { app.innerHTML = vLogin(); bind(); return; }
    var body = S.tab === 'log' ? vLog() : S.tab === 'progress' ? vProgress() : S.tab === 'msgs' ? vMsgs() : vHome();
    app.innerHTML = body + tabs();
    bind();
    if (S.tab === 'log') mealCard();
  }

  function bind() {
    var cf = $('codeform');
    if (cf) cf.addEventListener('submit', function (e) {
      e.preventDefault();
      var c = new FormData(e.target).get('code');
      toast('...');
      signIn(c).then(function (ok) {
        if (!ok) { toast(T.code_bad); return; }
        home().then(function () { S.tab = 'home'; render(); });
      });
    });
    var lf = $('logform');
    if (lf) lf.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(e.target), w = f.get('w'), waist = f.get('waist');
      var done = function (photo) {
        saveWeight(w ? Number(w) : null, waist ? Number(waist) : null, photo).then(function (ok) {
          toast(ok ? T.saved : T.code_bad);
          if (ok) { measurements().then(function () { S.tab = 'progress'; render(); }); }
        });
      };
      done(S.photo || null);
    });
    var pi = $('photoin');
    if (pi) pi.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      S.meal = { loading: true, mult: 1 }; mealCard();
      analyze(file).then(function (j) { S.meal = { base: j, mult: 1 }; mealCard(); });
    });
    var mf = $('msgform');
    if (mf) mf.addEventListener('submit', function (e) {
      e.preventDefault();
      var t = new FormData(e.target).get('t');
      send(String(t || '').trim()).then(function (ok) { if (ok) messages().then(function () { render(); }); });
    });
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var a = el.getAttribute('data-act');
    if (a === 'tab') {
      S.tab = el.getAttribute('data-t');
      render();
      if (S.tab === 'progress') measurements().then(function () { render(); });
      if (S.tab === 'msgs') messages().then(function () { render(); });
      if (S.tab === 'home') home().then(function () { render(); });
    }
    if (a === 'log') { S.tab = 'log'; render(); }
    if (a === 'out') { S.token = ''; S.refresh = ''; S.exp = 0; keep(); S.home = null; render(); }
    if (a === 'mult') { if (S.meal) { S.meal.mult = Number(el.getAttribute('data-v')) || 1; mealCard(); } }
    if (a === 'repick') { var pi2 = $('photoin'); if (pi2) pi2.click(); }
  });

  load();
  if (S.token) {
    home().then(function (ok) { if (!ok) { S.token = ''; keep(); } render(); });
  } else render();
})();
