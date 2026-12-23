/* ==========================================================================
   Core: storage, i18n, DOM helper, icons, toasts/modals, router, charts
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App = { routes: [], leaveFns: [], state: {}, views: {} };

  /* ---------- storage ---------- */
  var LS = App.LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var clone = App.clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  App.db = LS.get('dls_db', null) || clone(window.SEED);
  ['settings', 'series', 'lectures', 'questions', 'cases', 'cards', 'live', 'resources', 'faq', 'inbox', 'codes', 'premium', 'aitools', 'prompts', 'quizzes', 'plans', 'registrations', 'members', 'membersRemoved'].forEach(function (k) {
    if (App.db[k] == null) App.db[k] = clone(window.SEED[k]);
  });
  if (App.db.premium && App.db.premium.methods === undefined) App.db.premium.methods = window.SEED.premium.methods;
  if (App.db.premium && !App.db.premium.qr && window.SEED.premium.qr) App.db.premium.qr = window.SEED.premium.qr;   // the host's payment QR ships with the app until they upload another
  App.saveDb = function () { if (!LS.set('dls_db', App.db)) App.toast('Storage is full. Export your data from Admin → Data.', 'bad'); };
  // old default wording that was never edited moves to the new default wording (anything the host typed is left alone)
  (function () { var s = App.db.settings, old = { tagline: 'Learn Pulmonology. Practise Smarter.', bookName: 'Pulmonology Lecture Book' }, now = window.SEED.settings, changed = false; Object.keys(old).forEach(function (k) { if (s[k] === old[k] && now[k] && now[k] !== old[k]) { s[k] = now[k]; changed = true; } }); if (changed) App.saveDb(); })();
  // When the app ships new sample content, add the new items (never overwrite or delete the host's own edits).
  if ((App.db.version || 1) < (window.SEED.version || 1)) {
    ['series', 'lectures', 'questions', 'cards', 'cases', 'resources', 'live', 'faq', 'aitools', 'prompts', 'quizzes', 'plans'].forEach(function (k) {
      var have = {}; App.db[k].forEach(function (x) { have[x.id] = x; });
      (window.SEED[k] || []).forEach(function (x) {
        var mine = have[x.id];
        if (!mine) { App.db[k].push(clone(x)); return; }
        // existing items: only fill in fields the host has never had (French titles, quiz links); never overwrite edits
        ['title_fr', 'quiz', 'quizId'].forEach(function (f) { if (x[f] !== undefined && mine[f] === undefined) mine[f] = x[f]; });
      });
    });
    App.db.version = window.SEED.version; App.saveDb();
  }

  var defUser = { name: '', lang: 'en', theme: 'auto', progress: {}, bookmarks: [], notes: {}, quizHistory: [], qStats: {}, flash: {}, streak: { last: '', count: 0 }, certs: [], casesDone: {}, views: {}, lastLecture: '', unlocks: [], requests: [] };
  App.user = Object.assign(clone(defUser), LS.get('dls_user', {}));
  App.saveUser = function () { LS.set('dls_user', App.user); };
  App.defUser = defUser;

  /* ---------- i18n ---------- */
  App.LANGS = [['en', 'English'], ['km', 'ខ្មែរ'], ['fr', 'Français']];
  App.lang = function () { var l = App.user.lang; return l === 'km' || l === 'fr' ? l : 'en'; };
  App.locale = function () { return { km: 'km-KH', fr: 'fr-FR', en: 'en-GB' }[App.lang()]; };
  App.t = function (k) { var L = window.I18N, l = L[App.lang()]; return (l && l[k]) || L.en[k] || k; };
  App.loc = function (o, f) { f = f || 'title'; var lg = App.lang(); if (lg !== 'en' && o[f + '_' + lg]) return o[f + '_' + lg]; return o[f + '_en'] || o[f] || ''; };
  App.topicName = function (id) { var t = window.TOPICS[id]; return t ? t[App.lang()] || t.en : (id || ''); };
  App.levelName = function (id) { return App.t({ student: 'student', resident: 'resident', gp: 'gp' }[id] || 'all'); };

  /* ---------- DOM helper ---------- */
  var PROPS = { value: 1, checked: 1, disabled: 1, selected: 1, readOnly: 1, indeterminate: 1 };
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    if (c.nodeType) { el.appendChild(c); return; }
    el.appendChild(document.createTextNode(String(c)));
  }
  // Make replaceChildren() tolerate arrays, null/false and strings (the native one stringifies them).
  var nativeReplace = Element.prototype.replaceChildren;
  Element.prototype.replaceChildren = function () {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < arguments.length; i++) add(frag, arguments[i]);
    nativeReplace.call(this, frag);
  };
  var h = App.h = function (tag, attrs) {
    var el = document.createElement(tag), later = null;
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (PROPS[k]) { if (k === 'value' && tag === 'select') later = v; else el[k] = v; }
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    if (later != null) el.value = later;
    return el;
  };
  var NS = 'http://www.w3.org/2000/svg';
  var svg = App.svg = function (tag, attrs) {
    var el = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; if (Array.isArray(c)) c.forEach(function (x) { el.appendChild(x); }); else if (c.nodeType) el.appendChild(c); else el.appendChild(document.createTextNode(String(c))); }
    return el;
  };
  App.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  App.uid = function (p) { return (p || 'x') + '-' + Math.random().toString(36).slice(2, 8); };

  /* ---------- icons (Lucide-style line icons) ---------- */
  var ICONS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><path d="M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M16 14h.01M12 18h.01M8 18h.01M16 18h.01"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    radio: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    msg: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkc: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    left: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    steth: '<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
    lungs: '<path d="M12 3v9"/><path d="M12 7c-1.5 1-3 1.2-4 1.2"/><path d="M9.2 8C6.200 8 3 13 3 17.500 3 19.500 4.500 20.200 6 20.200c2 0 3.200-1.500 3.200-3.700Z"/><path d="M14.800 8C17.800 8 21 13 21 17.500c0 2-1.500 2.700-3 2.700-2 0-3.200-1.500-3.200-3.700Z"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    sliders: '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    cal: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>',
    drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    chevr: '<path d="m9 18 6-6-6-6"/>',
    chevd: '<path d="m6 9 6 6 6-6"/>',
    clip: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    scale: '<path d="M12 3v18"/><path d="m5 8 7-5 7 5"/><path d="M3 14c0 1.7 1.8 3 4 3s4-1.3 4-3l-4-6z"/><path d="M13 14c0 1.7 1.8 3 4 3s4-1.3 4-3l-4-6z"/>',
    menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
    sparkle: '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
    clip2: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    hosp: '<path d="M12 6v4"/><path d="M14 8h-4"/><path d="M14 22v-4a2 2 0 0 0-4 0v4"/><path d="M18 10h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2"/><path d="M18 22V6a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16"/>'
  };
  App.icon = function (name, size, cls) {
    var s = size || 20;
    return h('span', { class: 'ic ' + (cls || ''), 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || ICONS.info) + '</svg>' });
  };
  App.TOPIC_ICON = { copd: 'lungs', asthma: 'wind', abg: 'drop', spiro: 'pulse', inhal: 'wind', pneumonia: 'steth', tb: 'lungs', sepsis: 'pulse', physio: 'lungs', history: 'book' };
  App.TOPIC_HUE = { copd: 174, asthma: 205, abg: 28, spiro: 262, inhal: 190, pneumonia: 345, tb: 150, sepsis: 8, physio: 215, history: 40 };

  /* ---------- utilities ---------- */
  App.today = function (off) { var d = new Date(); if (off) d.setDate(d.getDate() + off); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  App.fmtDate = function (iso) { try { return new Date(iso).toLocaleDateString(App.locale(), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return iso; } };
  App.fmtTime = function (sec) { sec = Math.max(0, Math.floor(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + ('0' + s).slice(-2); };
  App.touch = function () {
    var s = App.user.streak, t = App.today();
    if (s.last === t) return;
    s.count = (s.last === App.today(-1)) ? s.count + 1 : 1; s.last = t; App.saveUser();
  };
  App.download = function (name, text, mime) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  App.copy = function (text) {
    var done = function () { App.toast(App.t('copied'), 'ok'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fb); else fb();
    function fb() { var ta = h('textarea', { style: { position: 'fixed', opacity: 0 } }); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
  };
  App.onLeave = function (fn) { App.leaveFns.push(fn); };
  App.hash = function (s) { var x = 5381; for (var i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return Math.abs(x).toString(36).toUpperCase().padStart(7, '0').slice(0, 7); };
  App.publishedLectures = function () { return App.db.lectures.filter(function (l) { return l.status !== 'draft' || App.isAdmin(); }); };
  App.isAdmin = function () { try { return sessionStorage.getItem('dls_admin') === '1'; } catch (e) { return false; } };
  App.mediaURL = function (p) { return p; };

  /* ---------- toasts & modals ---------- */
  App.toast = function (msg, kind) {
    var box = document.getElementById('toasts'); if (!box) return;
    var el = h('div', { class: 'toast ' + (kind || ''), role: 'status' }, msg); box.appendChild(el);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); }, 3000);
  };
  App.modal = function (content, opts) {
    opts = opts || {};
    var prev = document.activeElement;
    var overlay = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true' });
    var close = function () { overlay.remove(); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); if (opts.onClose) opts.onClose(); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    var box = h('div', { class: 'modal' + (opts.wide ? ' wide' : '') },
      h('button', { class: 'icon-btn modal-x', 'aria-label': App.t('close'), onclick: close }, App.icon('x', 20)), content);
    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    var f = box.querySelector('input,textarea,select,button.primary'); if (f) f.focus();
    return { close: close, box: box };
  };
  App.confirm = function (msg, onOk, okLabel) {
    var m = App.modal(h('div', null, h('p', { style: { margin: '4px 0 18px', fontSize: '1.05rem' } }, msg),
      h('div', { class: 'row end' }, h('button', { class: 'btn ghost', onclick: function () { m.close(); } }, App.t('cancel')),
        h('button', { class: 'btn danger', onclick: function () { m.close(); onOk(); } }, okLabel || App.t('delete')))));
  };
  App.zoom = function (src, title) {
    App.modal(h('div', { class: 'zoombox' }, h('img', { src: src, alt: title || '' }), h('div', { class: 'row end', style: { marginTop: '10px' } },
      h('a', { class: 'btn ghost', href: src, download: '' }, App.icon('download', 18), App.t('download')))), { wide: true });
  };

  /* ---------- router ---------- */
  App.route = function (re, fn) { App.routes.push([re, fn]); };
  App.go = function (p) { location.hash = '#' + p; };
  App.parse = function () {
    var s = location.hash.replace(/^#/, '') || '/home', q = {}, i = s.indexOf('?');
    if (i >= 0) { new URLSearchParams(s.slice(i + 1)).forEach(function (v, k) { q[k] = v; }); s = s.slice(0, i); }
    return { path: s, q: q };
  };
  App.render = function () {
    App.leaveFns.splice(0).forEach(function (f) { try { f(); } catch (e) {} });
    var r = App.parse(), view = document.getElementById('view'), node = null, i, m;
    for (i = 0; i < App.routes.length; i++) {
      m = r.path.match(App.routes[i][0]);
      if (m) {
        try { node = App.routes[i][1](m, r.q); }
        catch (e) { console.error(e); node = h('div', { class: 'card' }, h('h2', null, 'Something went wrong'), h('p', { class: 'muted' }, String(e && e.message || e))); }
        break;
      }
    }
    if (!node) node = h('div', { class: 'card center' }, h('h2', null, '404'), h('a', { class: 'btn primary', href: '#/home' }, App.t('home')));
    view.replaceChildren(node);
    window.scrollTo(0, 0);
    if (App.afterRender) App.afterRender(r);
  };

  /* ---------- charts (SVG) ---------- */
  App.lineChart = function (vals, opts) {
    opts = opts || {}; var W = opts.w || 520, H = opts.h || 160, pad = 28;
    var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': opts.label || 'chart' });
    [0, 50, 100].forEach(function (g) {
      var y = H - pad - (H - pad * 1.6) * g / 100;
      s.appendChild(svg('line', { x1: pad, x2: W - 8, y1: y, y2: y, class: 'grid' }));
      s.appendChild(svg('text', { x: 4, y: y + 4, class: 'axis' }, g + '%'));
    });
    if (!vals.length) { s.appendChild(svg('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', class: 'axis' }, '—')); return s; }
    var n = vals.length, pts = vals.map(function (v, i) { return [pad + (n === 1 ? (W - pad - 8) / 2 : i * (W - pad - 16) / (n - 1)), H - pad - (H - pad * 1.6) * v / 100]; });
    s.appendChild(svg('polyline', { points: pts.map(function (p) { return p.join(','); }).join(' '), class: 'line' }));
    pts.forEach(function (p, i) { s.appendChild(svg('circle', { cx: p[0], cy: p[1], r: 4, class: 'dot' }, svg('title', null, Math.round(vals[i]) + '%'))); });
    return s;
  };
  App.radar = function (labels, vals) {
    var S = 260, c = S / 2, R = 86, n = labels.length;
    var s = svg('svg', { viewBox: '0 0 ' + S + ' ' + S, class: 'chart radar', role: 'img', 'aria-label': 'Mastery by topic' });
    if (n < 3) { s.appendChild(svg('text', { x: c, y: c, 'text-anchor': 'middle', class: 'axis' }, '—')); return s; }
    function pt(i, f) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * R * f, c + Math.sin(a) * R * f]; }
    [0.33, 0.66, 1].forEach(function (f) { s.appendChild(svg('polygon', { points: labels.map(function (_, i) { return pt(i, f).join(','); }).join(' '), class: 'grid-poly' })); });
    labels.forEach(function (l, i) { var p = pt(i, 1), q = pt(i, 1.2); s.appendChild(svg('line', { x1: c, y1: c, x2: p[0], y2: p[1], class: 'grid' })); s.appendChild(svg('text', { x: q[0], y: q[1] + 4, 'text-anchor': Math.abs(q[0] - c) < 6 ? 'middle' : (q[0] > c ? 'start' : 'end'), class: 'axis' }, l)); });
    s.appendChild(svg('polygon', { points: vals.map(function (v, i) { return pt(i, Math.max(0.04, v / 100)).join(','); }).join(' '), class: 'radar-area' }));
    return s;
  };
})();
