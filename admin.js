/* ==========================================================================
   Admin / CMS for the host. Forms only — no code. Data lives in this browser
   (localStorage). Password protection is client-side only (see Setup tab).
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, icon = App.icon, U = App.ui, C = window.CALC;

  /* ---------- auth ---------- */
  function sha(s) {
    if (window.crypto && crypto.subtle) return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
    return Promise.resolve('w' + App.hash(s) + App.hash(s + '#'));
  }
  function gate() {
    var has = App.LS.get('dls_admin_hash', null), pw = h('input', { type: 'password', autocomplete: has ? 'current-password' : 'new-password', placeholder: t('password'), required: true }), pw2 = h('input', { type: 'password', placeholder: 'Repeat password', required: true });
    var msg = h('p', { class: 'bad small' });
    var form = h('form', { class: 'card form narrow-card', onsubmit: function (e) {
      e.preventDefault(); msg.textContent = '';
      if (!has) {
        if (pw.value.length < 6) { msg.textContent = 'Use at least 6 characters.'; return; }
        if (pw.value !== pw2.value) { msg.textContent = 'Passwords do not match.'; return; }
        sha(pw.value).then(function (hh) { App.LS.set('dls_admin_hash', hh); sessionStorage.setItem('dls_admin', '1'); App.buildShell(); App.render(); });
      } else sha(pw.value).then(function (hh) { if (hh === has) { sessionStorage.setItem('dls_admin', '1'); App.buildShell(); App.render(); } else msg.textContent = 'Wrong password.'; });
    } }, h('div', { class: 'row' }, icon('lock', 24), h('h2', null, has ? t('adminLogin') : t('setPassword'))), pw, has ? null : pw2, msg,
      h('button', { class: 'btn primary', type: 'submit' }, has ? t('signIn') : t('save')),
      h('p', { class: 'muted small' }, 'This protects the editing screen in this browser only. For multi-device editing and real security, connect an online backend (Setup tab).'));
    return h('div', { class: 'page narrow' }, h('h1', null, t('admin')), form);
  }

  /* ---------- schemas ---------- */
  function opts(arr) { return arr.map(function (x) { return Array.isArray(x) ? x : [x, x]; }); }
  var TOPIC_OPTS = function () { return Object.keys(window.TOPICS).map(function (k) { return [k, App.topicName(k)]; }); };
  var SERIES_OPTS = function () { return App.db.series.map(function (s) { return [s.id, App.loc(s)]; }); };
  function lines(k) { return { k: k, type: 'lines', get: function (i) { return (i[k] || []).join('\n'); }, set: function (i, v) { i[k] = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); } }; }
  function toLocal(iso) { var d = new Date(iso); if (isNaN(d)) return ''; var p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }

  var PREM_FIELD = { k: 'premium', label: 'Access', type: 'select', opts: function () { return [['', 'Free'], ['1', 'Premium (needs an access code)']]; }, get: function (i) { return i.premium ? '1' : ''; }, set: function (i, v) { i.premium = v === '1'; } };
  var SCHEMAS = {
    lectures: {
      label: 'Lectures', title: function (x) { return App.loc(x) || x.id; }, sub: function (x) { var s = U.seriesOf(x.series); return (s ? App.loc(s) : '—') + ' · ' + x.type; },
      blank: function () { return { id: App.uid('l'), series: App.db.series[0] ? App.db.series[0].id : '', status: 'draft', date: App.today(), title_en: '', title_km: '', summary: '', level: 'student', lang: 'EN', type: 'video', min: null, video: { kind: 'none', src: '' }, captions: null, chapters: [], keyPoints: [], slides: null, cover: null, infographic: null, refs: [], quizTopic: null, related: [] }; },
      fields: [
        { k: 'title_en', label: 'Title (English)', type: 'text' }, { k: 'title_km', label: 'Title (Khmer)', type: 'text' }, { k: 'title_fr', label: 'Title (French)', type: 'text' },
        { k: 'series', label: 'Series', type: 'select', opts: SERIES_OPTS }, { k: 'status', label: 'Status', type: 'select', opts: function () { return [['published', 'Published'], ['draft', 'Draft']]; } },
        { k: 'type', label: 'Type', type: 'select', opts: function () { return opts(['video', 'infographic', 'slides', 'audio']); } }, { k: 'level', label: 'Level', type: 'select', opts: function () { return [['student', 'Student'], ['resident', 'Resident'], ['gp', 'GP / Nurse']]; } },
        { k: 'lang', label: 'Language', type: 'select', opts: function () { return opts(['EN', 'KM', 'EN+KM']); } }, { k: 'min', label: 'Duration (minutes)', type: 'number' }, { k: 'date', label: 'Date', type: 'text', hint: 'YYYY-MM-DD' },
        { k: 'summary', label: 'Summary', type: 'textarea' }, PREM_FIELD,
        { k: '_vk', label: 'Video source', type: 'select', opts: function () { return [['none', 'None'], ['file', 'File in media/ folder'], ['youtube', 'YouTube link'], ['facebook', 'Facebook video link'], ['vimeo', 'Vimeo link'], ['url', 'Direct .mp4 link']]; }, get: function (i) { return (i.video || {}).kind || 'none'; }, set: function (i, v) { i.video = i.video || {}; i.video.kind = v; } },
        { k: '_vs', label: 'Video link, file path or upload', type: 'source', accept: 'video/*', hint: 'YouTube, Vimeo or Facebook link, a path like media/my_lecture.mp4, or upload a video file (kept on this device).', get: function (i) { return (i.video || {}).src || ''; }, set: function (i, v) { i.video = i.video || {}; i.video.src = v.trim(); } },
        { k: 'cover', label: 'Cover picture (optional)', type: 'image', hint: 'Leave it empty and a cover is made for you from the title, topic and type (see the preview on top).' },
        { k: 'infographic', label: 'Infographic / image', type: 'image' }, { k: 'slides', label: 'Slides or PDF (path, link or upload)', type: 'source', accept: '.pdf,.ppt,.pptx,.key' },
        Object.assign(lines('keyPoints'), { label: 'Key points (one per line)' }),
        { k: 'chapters', label: 'Chapters (one per line: m:ss | label)', type: 'lines', get: function (i) { return (i.chapters || []).map(function (c) { return Math.floor(c.t / 60) + ':' + ('0' + (c.t % 60)).slice(-2) + ' | ' + c.label; }).join('\n'); }, set: function (i, v) { i.chapters = v.split('\n').map(function (x) { var m = x.match(/^\s*(\d+):(\d{1,2})\s*\|\s*(.+)$/); return m ? { t: (+m[1]) * 60 + (+m[2]), label: m[3].trim() } : null; }).filter(Boolean); } },
        Object.assign(lines('refs'), { label: 'References (one per line: guideline, version, page)' }),
        { k: 'attachments', label: 'Files, PDFs, videos and links shown on the lecture', type: 'attachments' },
        { k: 'quizTopic', label: 'Quick-quiz topic', type: 'select', opts: function () { return [['', '— none —']].concat(TOPIC_OPTS()); }, get: function (i) { return i.quizTopic || ''; }, set: function (i, v) { i.quizTopic = v || null; } },
        { k: 'quizId', label: 'Lecture quiz (build it in the Quizzes tab)', type: 'select', opts: function () { return [['', '— none —']].concat(App.db.quizzes.map(function (z) { return [z.id, App.loc(z)]; })); }, get: function (i) { return i.quizId || ''; }, set: function (i, v) { i.quizId = v || null; } },
        { k: 'related', label: 'Related lecture ids (comma-separated)', type: 'text', get: function (i) { return (i.related || []).join(', '); }, set: function (i, v) { i.related = v.split(',').map(function (x) { return x.trim(); }).filter(Boolean); } },
        { k: 'vtt', label: 'English captions (paste WebVTT text, optional)', type: 'textarea' }
      ]
    },
    series: {
      label: 'Series', title: function (x) { return App.loc(x); }, sub: function (x) { return App.topicName(x.topic); },
      blank: function () { return { id: App.uid('s'), topic: 'copd', title_en: '', title_km: '', blurb: '', level: 'student' }; },
      fields: [{ k: 'title_en', label: 'Title (English)', type: 'text' }, { k: 'title_km', label: 'Title (Khmer)', type: 'text' }, { k: 'title_fr', label: 'Title (French)', type: 'text' }, { k: 'topic', label: 'Topic', type: 'select', opts: TOPIC_OPTS }, { k: 'level', label: 'Level', type: 'select', opts: function () { return [['student', 'Student'], ['resident', 'Resident'], ['gp', 'GP / Nurse']]; } }, { k: 'blurb', label: 'Short description', type: 'textarea' }, PREM_FIELD]
    },
    questions: {
      label: 'Questions', title: function (x) { return x.q; }, sub: function (x) { return App.topicName(x.topic) + ' · level ' + x.lvl; },
      blank: function () { return { id: App.uid('q'), topic: 'copd', lvl: 1, q: '', o: ['', '', '', ''], a: 0, why: '', ref: '' }; },
      post: function (x) { x.o = x.o.map(function (s) { return (s || '').trim(); }); while (x.o.length && !x.o[x.o.length - 1]) x.o.pop(); x.lvl = +x.lvl || 1; x.a = +x.a || 0; if (x.o.length < 2) throw new Error('Enter at least two options.'); if (x.a >= x.o.length) throw new Error('The correct answer points to an empty option.'); },
      fields: [{ k: 'topic', label: 'Topic', type: 'select', opts: TOPIC_OPTS }, { k: 'lvl', label: 'Difficulty (1–3)', type: 'select', opts: function () { return [['1', '1 · easy'], ['2', '2 · medium'], ['3', '3 · hard']]; } }, { k: 'q', label: 'Question', type: 'textarea' }]
        .concat([0, 1, 2, 3, 4].map(function (n) { return { k: '_o' + n, label: 'Option ' + 'ABCDE'[n] + (n === 4 ? ' (optional)' : ''), type: 'text', get: function (i) { return (i.o || [])[n] || ''; }, set: function (i, v) { i.o = i.o || []; i.o[n] = v; } }; }))
        .concat([{ k: 'a', label: 'Correct answer', type: 'select', opts: function () { return opts(['A', 'B', 'C', 'D', 'E']).map(function (x, i) { return [String(i), x[1]]; }); } }, { k: 'why', label: 'Explanation', type: 'textarea' }, { k: 'ref', label: 'Reference (guideline, version, page)', type: 'text' }, { k: 'quiz', label: 'Part of quiz set (optional)', type: 'select', opts: function () { return [['', '— none —']].concat(App.db.quizzes.map(function (z) { return [z.id, App.loc(z)]; })); }, get: function (i) { return i.quiz || ''; }, set: function (i, v) { if (v) i.quiz = v; else delete i.quiz; } }])
    },
    cards: {
      label: 'Flashcards', title: function (x) { return x.f; }, sub: function (x) { return App.topicName(x.deck); },
      blank: function () { return { id: App.uid('f'), deck: 'copd', f: '', b: '' }; },
      fields: [{ k: 'deck', label: 'Deck', type: 'select', opts: TOPIC_OPTS }, { k: 'f', label: 'Front', type: 'textarea' }, { k: 'b', label: 'Back', type: 'textarea' }]
    },
    live: {
      label: 'Live sessions', title: function (x) { return x.title; }, sub: function (x) { return App.fmtDate(x.at) + ' · ' + x.platform; },
      blank: function () { var d = new Date(); d.setDate(d.getDate() + 7); d.setHours(20, 0, 0, 0); return { id: App.uid('lv'), title: '', at: d.toISOString(), platform: 'Facebook Live', link: '', note: '', status: 'published' }; },
      fields: [{ k: 'title', label: 'Title', type: 'text' }, { k: 'at', label: 'Date and time (your local time)', type: 'datetime', get: function (i) { return toLocal(i.at); }, set: function (i, v) { var d = new Date(v); if (!isNaN(d)) i.at = d.toISOString(); } }, { k: 'platform', label: 'Platform', type: 'select', opts: function () { return opts(['Facebook Live', 'Zoom', 'Telegram', 'YouTube Live', 'Google Meet']); } }, { k: 'link', label: 'Join link', type: 'text' }, { k: 'note', label: 'Note', type: 'textarea' }, { k: 'status', label: 'Status', type: 'select', opts: function () { return [['published', 'Published'], ['draft', 'Draft']]; } }]
    },
    resources: {
      label: 'Resources', title: function (x) { return x.title; }, sub: function (x) { return x.kind + ' · ' + App.topicName(x.topic); },
      blank: function () { return { id: App.uid('r'), title: '', kind: 'infographic', file: '', topic: 'copd' }; },
      fields: [{ k: 'title', label: 'Title', type: 'text' }, { k: 'kind', label: 'Kind', type: 'select', opts: function () { return opts(['infographic', 'slides', 'pdf', 'video', 'audio', 'file', 'link']); } }, { k: 'topic', label: 'Topic', type: 'select', opts: TOPIC_OPTS }, { k: 'file', label: 'File, PDF or video (path, link or upload)', type: 'source' }, PREM_FIELD]
    },
    faq: {
      label: 'FAQ', title: function (x) { return x.q; }, sub: function (x) { return x.a.slice(0, 60); },
      blank: function () { return { id: App.uid('fq'), q: '', a: '' }; },
      fields: [{ k: 'q', label: 'Question', type: 'text' }, { k: 'a', label: 'Answer', type: 'textarea' }]
    },
    aitools: {
      label: 'AI tools', title: function (x) { return x.name; }, sub: function (x) { return x.url; },
      blank: function () { return { id: App.uid('ai'), name: '', url: 'https://', note: '' }; },
      fields: [{ k: 'name', label: 'Name', type: 'text' }, { k: 'url', label: 'Link', type: 'text' }, { k: 'note', label: 'What it is good for', type: 'textarea' }]
    },
    plans: {
      label: 'Plans', title: function (x) { return App.loc(x, 'name') || x.id; },
      sub: function (x) { return (x.price || '') + ' · ' + (x.days ? x.days + ' days' : 'lifetime') + ' · ' + App.scopeLabel(x.scope); },
      blank: function () { return { id: App.uid('pl'), name_en: '', name_km: '', name_fr: '', price: '', scope: 'all', days: 30, status: 'published' }; },
      post: function (x) { if (!(x.name_en || '').trim()) throw new Error('Enter a plan name.'); x.days = Math.max(0, Math.floor(+x.days) || 0); },
      fields: [{ k: 'name_en', label: 'Plan name (English)', type: 'text' }, { k: 'name_km', label: 'Plan name (Khmer)', type: 'text' }, { k: 'name_fr', label: 'Plan name (French)', type: 'text' },
        { k: 'price', label: 'Price text shown to learners (e.g. $9 / 36,000 ៛)', type: 'text' },
        { k: 'scope', label: 'What it unlocks', type: 'select', opts: function () { return [['all', 'All premium content']].concat(App.db.series.map(function (s) { return ['s:' + s.id, 'Series: ' + App.loc(s)]; })).concat(App.db.lectures.map(function (l) { return ['l:' + l.id, 'Lecture: ' + App.loc(l)]; })); } },
        { k: 'days', label: 'Valid for how many days after first use (0 = lifetime)', type: 'number' }, { k: 'status', label: 'Status', type: 'select', opts: function () { return [['published', 'Published'], ['draft', 'Draft (hidden)']]; } }]
    },    quizzes: {
      label: 'Quizzes', title: function (x) { return App.loc(x) || x.id; },
      sub: function (x) { return App.db.questions.filter(function (q) { return q.quiz === x.id; }).length + ' questions · pass mark ' + (x.pass || 70) + '%'; },
      blank: function () { return { id: App.uid('qz'), title_en: '', title_km: '', title_fr: '', topic: 'copd', lecture: '', pass: 70, status: 'published' }; },
      post: function (x) { if (!(x.title_en || '').trim()) throw new Error('Enter a quiz title.'); x.pass = Math.min(100, Math.max(1, Math.round(+x.pass) || 70)); },
      after: function (x, qs) {
        App.db.questions = App.db.questions.filter(function (q) { return q.quiz !== x.id; }).concat((qs || []).map(function (q) { return Object.assign({}, q, { quiz: x.id, topic: x.topic }); }));
        App.db.lectures.forEach(function (l) { if (x.lecture && l.id === x.lecture) l.quizId = x.id; else if (l.quizId === x.id) l.quizId = null; });
        App.saveDb();
      },
      onDelete: function (x) { App.db.questions = App.db.questions.filter(function (q) { return q.quiz !== x.id; }); App.db.lectures.forEach(function (l) { if (l.quizId === x.id) l.quizId = null; }); },
      fields: [{ k: 'title_en', label: 'Quiz title (English)', type: 'text' }, { k: 'title_km', label: 'Title (Khmer)', type: 'text' }, { k: 'title_fr', label: 'Title (French)', type: 'text' },
        { k: 'topic', label: 'Topic', type: 'select', opts: TOPIC_OPTS },
        { k: 'lecture', label: 'Show on this lecture', type: 'select', opts: function () { return [['', '— no lecture —']].concat(App.db.lectures.map(function (l) { return [l.id, App.loc(l)]; })); } },
        { k: 'pass', label: 'Pass mark (%)', type: 'number' }, { k: 'status', label: 'Status', type: 'select', opts: function () { return [['published', 'Published'], ['draft', 'Draft']]; } },
        { k: '_qs', label: 'Questions', type: 'quizqs', get: function (i) { return App.db.questions.filter(function (q) { return q.quiz === i.id; }); }, set: function (i, v) { i._qs = v; } }]
    },
    prompts: {
      label: 'Prompts', title: function (x) { return x.title; }, sub: function (x) { return (x.text || '').slice(0, 70); },
      blank: function () { return { id: App.uid('pr'), title: '', text: '' }; },
      fields: [{ k: 'title', label: 'Title', type: 'text' }, { k: 'text', label: 'Prompt text (use [TOPIC] for parts the learner fills in)', type: 'textarea' }]
    }
  };

  /* ---------- form builder ---------- */
  // A file source: a path in media/, a web link, or an upload kept on this device (idb:…)
  function sourceControl(val, o) {
    o = o || {}; var cur = val || '';
    var txt = h('input', { type: 'text', placeholder: o.ph || 'media/file.pdf   or   https://…', value: /^data:/.test(cur) ? '' : cur }), note = h('small', { class: 'muted' });
    function noteFor(v) { return /^idb:/.test(v) ? '✔ Uploaded on this device. Only you can see it. To share it with everyone, put the file in the media/ folder and use its path.' : /^data:/.test(v) ? 'Embedded image.' : ''; }
    note.textContent = noteFor(cur);
    var up = h('input', { type: 'file', accept: o.accept || '', hidden: true, onchange: function (e) {
      var f = e.target.files[0]; if (!f) return;
      if (f.size > 200 * 1024 * 1024) { App.toast('That file is over 200 MB. Use a YouTube or Google Drive link, or the media/ folder.', 'bad'); return; }
      App.saveLocalFile(f).then(function (r) {
        cur = r.src; txt.value = r.src; note.textContent = '✔ Uploaded “' + r.name + '” (' + App.fmtSize(r.size) + ') on this device. To share it with everyone, put the file in the media/ folder and use its path.';
        if (o.onUpload) o.onUpload(r); App.toast(t('saved'), 'ok');
      }).catch(function (err) { App.toast('Upload failed: ' + (err && err.message || err), 'bad'); });
    } });
    txt.addEventListener('input', function () { cur = txt.value; note.textContent = noteFor(cur); });
    return { el: h('div', { class: 'col', style: { width: '100%' } }, h('div', { class: 'src-row' }, txt, h('label', { class: 'btn ghost sm' }, icon('plus', 14), 'Upload', up)), note), get: function () { return cur.trim(); } };
  }
  function control(f, item) {
    var val = f.get ? f.get(item) : item[f.k], el, getter;
    if (f.type === 'select') {
      var o = f.opts(); el = h('select', { value: val == null ? '' : String(val) }, o.map(function (x) { return h('option', { value: x[0] }, x[1]); })); getter = function () { return el.value; };
    } else if (f.type === 'textarea' || f.type === 'lines') { el = h('textarea', { rows: f.type === 'lines' ? 5 : 3 }); el.value = val == null ? '' : val; getter = function () { return el.value; }; }
    else if (f.type === 'number') { el = h('input', { type: 'number', step: 'any', value: val == null ? '' : val }); getter = function () { return el.value === '' ? null : Number(el.value); }; }
    else if (f.type === 'datetime') { el = h('input', { type: 'datetime-local', value: val || '' }); getter = function () { return el.value; }; }
    else if (f.type === 'image') {
      var cur = val || '', txt = h('input', { type: 'text', placeholder: 'media/…  or  https://…', value: /^data:/.test(cur) ? '' : cur }), note = h('small', { class: 'muted' }, /^data:/.test(cur) ? 'Uploaded file (' + Math.round(cur.length * 0.75 / 1024) + ' KB)' : '');
      var up = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: function (e) {
        var file = e.target.files[0]; if (!file) return;
        if (file.size > 1.5 * 1024 * 1024) { App.toast('Image is over 1.5 MB. Put big files in the media/ folder instead.', 'bad'); return; }
        var r = new FileReader(); r.onload = function () { cur = r.result; txt.value = ''; note.textContent = 'Uploaded ' + file.name + ' (' + Math.round(file.size / 1024) + ' KB)'; }; r.readAsDataURL(file);
      } });
      txt.addEventListener('input', function () { cur = txt.value; note.textContent = ''; });
      el = h('div', { class: 'row wrap' }, txt, h('label', { class: 'btn ghost sm' }, icon('plus', 14), 'Upload', up), note); getter = function () { return cur; };
    } else if (f.type === 'source') {
      var sc = sourceControl(val, { accept: f.accept, ph: f.ph }); el = sc.el; getter = sc.get;
    } else if (f.type === 'attachments') {
      var list = h('div'), rows = [];
      var addRow = function (a) {
        a = a || { kind: 'auto', title: '', src: '' };
        var kindSel = h('select', { 'aria-label': 'Type', value: a.kind || 'auto' }, [['auto', 'Auto-detect'], ['pdf', 'PDF'], ['video', 'Video'], ['audio', 'Audio'], ['file', 'File'], ['link', 'Link'], ['image', 'Image']].map(function (o) { return h('option', { value: o[0] }, o[1]); }));
        var title = h('input', { type: 'text', placeholder: 'Title shown to learners', value: a.title || '' }), size = a.size || 0;
        var src = sourceControl(a.src, { accept: '.pdf,video/*,audio/*,image/*,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip', onUpload: function (r) { kindSel.value = r.kind === 'link' ? 'auto' : r.kind; size = r.size; if (!title.value) title.value = r.name; } });
        var rec = { get: function () { var s = src.get(); return s ? { kind: kindSel.value, title: title.value.trim(), src: s, size: size || undefined } : null; } };
        var row = h('div', { class: 'att-edit' }, h('div', { class: 'src-row' }, kindSel, title, h('button', { class: 'icon-btn danger', type: 'button', 'aria-label': 'Remove this item', onclick: function () { rows.splice(rows.indexOf(rec), 1); row.remove(); } }, icon('trash', 16))), src.el);
        rows.push(rec); list.appendChild(row);
      };
      (val || []).forEach(function (a) { addRow(a); });
      el = h('div', null, list, h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { addRow(); } }, icon('plus', 14), 'Add a file, PDF, video or link'));
      getter = function () { return rows.map(function (r) { return r.get(); }).filter(Boolean); };
    } else if (f.type === 'quizqs') {
      var qlist = h('div'), qrows = [], csvBox = h('textarea', { rows: 5, placeholder: 'question,A,B,C,D,E,correct,explanation,topic,difficulty,reference' }), csvWrap = h('div', { class: 'att-edit', hidden: true });
      var renum = function () { qrows.forEach(function (r, i) { r.num.textContent = 'Question ' + (i + 1); }); };
      var addQ = function (qq) {
        qq = qq || { q: '', o: ['', '', '', ''], a: 0, why: '', ref: '' };
        var r = { id: qq.id, lvl: qq.lvl || 1, num: h('b', null, ''), qt: h('textarea', { rows: 2, placeholder: 'Type the question' }), why: h('input', { type: 'text', placeholder: 'Explanation shown after answering', value: qq.why || '' }), ref: h('input', { type: 'text', placeholder: 'Reference (optional)', value: qq.ref || '' }) };
        r.qt.value = qq.q || '';
        r.opts = [0, 1, 2, 3, 4].map(function (i) { return h('input', { type: 'text', 'aria-label': 'Option ' + 'ABCDE'[i], placeholder: 'Option ' + 'ABCDE'[i] + (i > 1 ? ' (optional)' : ''), value: (qq.o || [])[i] || '' }); });
        r.ans = h('select', { 'aria-label': 'Correct answer', value: String(qq.a || 0) }, 'ABCDE'.split('').map(function (l, i) { return h('option', { value: String(i) }, 'Correct answer: ' + l); }));
        r.box = h('div', { class: 'att-edit' }, h('div', { class: 'src-row' }, r.num, h('span', { class: 'grow' }), h('button', { class: 'icon-btn danger', type: 'button', 'aria-label': 'Remove this question', onclick: function () { qrows.splice(qrows.indexOf(r), 1); r.box.remove(); renum(); } }, icon('trash', 16))), r.qt, h('div', { class: 'fields' }, r.opts), r.ans, r.why, r.ref);
        qrows.push(r); qlist.appendChild(r.box); renum();
      };
      (val || []).forEach(function (qq) { addQ(qq); });
      var importCsv = function () {
        var rows = parseCSV(csvBox.value.trim()).filter(function (x) { return x.length > 6; }), n = 0;
        if (rows.length && /^question$/i.test(rows[0][0].trim())) rows.shift();
        rows.forEach(function (x) { var o = x.slice(1, 6).map(function (s) { return s.trim(); }); while (o.length && !o[o.length - 1]) o.pop(); var a = 'ABCDE'.indexOf((x[6] || '').trim().toUpperCase()); if (!x[0].trim() || o.length < 2 || a < 0 || a >= o.length) return; addQ({ q: x[0].trim(), o: o, a: a, why: (x[7] || '').trim(), ref: (x[10] || '').trim() }); n++; });
        App.toast(n + ' question' + (n === 1 ? '' : 's') + ' added', n ? 'ok' : 'bad'); if (n) { csvBox.value = ''; csvWrap.hidden = true; }
      };
      csvWrap.append(h('p', { class: 'muted small' }, 'Paste rows: question, A, B, C, D, E, correct (A–E), explanation, topic, difficulty, reference.'), csvBox, h('button', { class: 'btn primary sm', type: 'button', onclick: importCsv }, 'Add these questions'));
      el = h('div', null, qlist, h('div', { class: 'row wrap' }, h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { addQ(); } }, icon('plus', 14), 'Add a question'), h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { csvWrap.hidden = !csvWrap.hidden; } }, icon('file', 14), 'Paste from CSV')), csvWrap);
      getter = function () {
        var out = [];
        qrows.forEach(function (r, idx) {
          var o = r.opts.map(function (x) { return x.value.trim(); }); while (o.length && !o[o.length - 1]) o.pop();
          var text = r.qt.value.trim(); if (!text && !o.length) return;
          if (!text) throw new Error('Question ' + (idx + 1) + ': type the question.');
          if (o.length < 2) throw new Error('Question ' + (idx + 1) + ': enter at least two options.');
          var a = +r.ans.value; if (a >= o.length || !o[a]) throw new Error('Question ' + (idx + 1) + ': the correct answer points to an empty option.');
          out.push({ id: r.id || App.uid('q'), lvl: r.lvl, q: text, o: o, a: a, why: r.why.value.trim(), ref: r.ref.value.trim() });
        });
        return out;
      };
    } else { el = h('input', { type: 'text', value: val == null ? '' : val }); getter = function () { return el.value; }; }
    var multi = f.type === 'source' || f.type === 'attachments' || f.type === 'quizqs';
    return { el: h(multi ? 'div' : 'label', { class: 'fld' + (multi || f.type === 'textarea' || f.type === 'lines' || f.type === 'image' ? ' wide' : '') }, h('span', null, f.label), el, f.hint ? h('small', { class: 'muted' }, f.hint) : null), get: getter };
  }
  function editor(coll, item, isNew, done) {
    var S = SCHEMAS[coll], work = App.clone(item), ctrls = S.fields.map(function (f) { return [f, control(f, work)]; });
    var m, prevBox = null;
    if (coll === 'lectures') {                       // live preview of the cover while the lecture is typed
      var holder = h('div', { class: 'cover-holder' });
      prevBox = { el: h('div', { class: 'fld wide cover-prev' }, h('span', null, 'Cover preview'), holder, h('small', { class: 'muted' }, 'Made automatically from the title, topic and type. Add your own picture in “Cover picture” below if you prefer.')) };
      var refreshCover = function () {
        var d = App.clone(work); try { ctrls.forEach(function (c) { var f = c[0], v = c[1].get(); if (f.set) f.set(d, v); else d[f.k] = v; }); } catch (e) { /* half-typed value: keep the last preview */ }
        if (!(d.title_en || '').trim()) d.title_en = 'Your lecture title';
        holder.replaceChildren(U.thumb(d));
      };
      var later = function () { setTimeout(refreshCover, 350); setTimeout(refreshCover, 1400); };
      setTimeout(function () { var f = document.querySelector('.cover-prev'); if (f && f.closest('form')) { f.closest('form').addEventListener('input', later); f.closest('form').addEventListener('change', later); } refreshCover(); }, 0);
    }
    var form = h('form', { class: 'form', onsubmit: function (e) {
      e.preventDefault();
      try {
        ctrls.forEach(function (c) { var f = c[0], v = c[1].get(); if (f.set) f.set(work, v); else work[f.k] = v; });
        if (S.post) S.post(work);
        if (coll === 'lectures' && !(work.title_en || '').trim()) throw new Error('Enter a title.');
      } catch (err) { App.toast(err.message, 'bad'); return; }
      var qsNew = work._qs; delete work._qs;                      // questions typed inside a quiz are saved separately
      var arr = App.db[coll], idx = arr.findIndex(function (x) { return x.id === work.id; });
      if (idx >= 0) arr[idx] = work; else arr.push(work);
      if (S.after) S.after(work, qsNew);
      App.saveDb(); m.close(); App.toast(t('saved'), 'ok'); done();
    } }, h('h2', null, (isNew ? t('add') : t('edit')) + ' — ' + S.label), h('div', { class: 'fields' }, (prevBox ? [prevBox.el] : []).concat(ctrls.map(function (c) { return c[1].el; }))),
      h('div', { class: 'row end' }, h('button', { class: 'btn ghost', type: 'button', onclick: function () { m.close(); } }, t('cancel')), h('button', { class: 'btn primary', type: 'submit' }, t('save'))));
    m = App.modal(form, { wide: true });
  }
  function moveItem(coll, id, d, done) { var a = App.db[coll], i = a.findIndex(function (x) { return x.id === id; }), j = i + d; if (i < 0 || j < 0 || j >= a.length) return; var x = a[i]; a[i] = a[j]; a[j] = x; App.saveDb(); done(); }

  function listPanel(coll, rerender) {
    var S = SCHEMAS[coll], list = App.db[coll], box = h('div');
    box.appendChild(h('div', { class: 'row between' }, h('h2', null, S.label + ' (' + list.length + ')'), h('button', { class: 'btn primary', onclick: function () { editor(coll, S.blank(), true, rerender); } }, icon('plus', 16), t('add'))));
    var rows = list.map(function (x, i) {
      return h('tr', null,
        h('td', { class: 'grow' }, h('b', { class: 'clamp1' }, S.title(x)), h('small', { class: 'muted' }, S.sub(x))),
        h('td', null, x.status ? U.badge(x.status === 'draft' ? t('draft') : t('publish'), x.status === 'draft' ? 'warn' : 'ok') : null),
        h('td', { class: 'actions' },
          h('button', { class: 'icon-btn', 'aria-label': 'Move up', disabled: i === 0, onclick: function () { moveItem(coll, x.id, -1, rerender); } }, icon('chevd', 16, 'flip')),
          h('button', { class: 'icon-btn', 'aria-label': 'Move down', disabled: i === list.length - 1, onclick: function () { moveItem(coll, x.id, 1, rerender); } }, icon('chevd', 16)),
          x.status ? h('button', { class: 'btn ghost sm', onclick: function () { x.status = x.status === 'draft' ? 'published' : 'draft'; App.saveDb(); rerender(); } }, x.status === 'draft' ? 'Publish' : 'Unpublish') : null,
          h('button', { class: 'icon-btn', 'aria-label': t('edit'), onclick: function () { editor(coll, x, false, rerender); } }, icon('edit', 16)),
          h('button', { class: 'icon-btn danger', 'aria-label': t('delete'), onclick: function () { App.confirm('Delete “' + S.title(x).slice(0, 60) + '”?', function () { if (S.onDelete) S.onDelete(x); App.db[coll] = App.db[coll].filter(function (y) { return y.id !== x.id; }); App.saveDb(); rerender(); }); } }, icon('trash', 16))));
    });
    box.appendChild(h('div', { class: 'card tablecard' }, list.length ? h('table', { class: 'table admin' }, h('tbody', null, rows)) : h('p', { class: 'muted' }, t('noResults'))));
    return box;
  }

  /* ---------- panels ---------- */
  function dash(rerender) {
    var box = h('div'), lecs = App.db.lectures, pub = lecs.filter(function (l) { return l.status !== 'draft'; });
    var unans = App.db.inbox.filter(function (x) { return !x.answer; }).length, tot = U.totals();
    box.appendChild(h('div', { class: 'card' }, h('h3', null, 'Quick add'), h('div', { class: 'row wrap' },
      h('button', { class: 'btn primary', onclick: function () { editor('lectures', Object.assign(SCHEMAS.lectures.blank(), { type: 'video', video: { kind: 'youtube', src: '' } }), true, rerender); } }, icon('play', 16), 'Video lecture'),
      h('button', { class: 'btn primary', onclick: function () { editor('resources', Object.assign(SCHEMAS.resources.blank(), { kind: 'pdf' }), true, rerender); } }, icon('file', 16), 'PDF'),
      h('button', { class: 'btn primary', onclick: function () { editor('quizzes', SCHEMAS.quizzes.blank(), true, rerender); } }, icon('target', 16), 'Quiz'),
      h('button', { class: 'btn ghost', onclick: function () { editor('resources', Object.assign(SCHEMAS.resources.blank(), { kind: 'file' }), true, rerender); } }, icon('clip2', 16), 'File'),
      h('button', { class: 'btn ghost', onclick: function () { editor('lectures', SCHEMAS.lectures.blank(), true, rerender); } }, icon('book', 16), 'Lecture'),
      h('button', { class: 'btn ghost', onclick: function () { editor('questions', SCHEMAS.questions.blank(), true, rerender); } }, icon('msg', 16), 'Question'))));
    box.appendChild(h('div', { class: 'stats' }, h('div', { class: 'stat' }, h('b', null, pub.length + '/' + lecs.length), h('span', null, 'Lectures published')), h('div', { class: 'stat' }, h('b', null, App.db.questions.length), h('span', null, 'Questions')), h('div', { class: 'stat' }, h('b', null, App.db.resources.length), h('span', null, 'Resources')), h('div', { class: 'stat' }, h('b', null, unans), h('span', null, 'Unanswered questions'))));
    box.appendChild(h('div', { class: 'card' }, h('h3', null, 'Views and completion'), h('p', { class: 'muted small' }, 'Counts from this browser only. Multi-viewer analytics need the online backend.'),
      h('table', { class: 'table' }, h('thead', null, h('tr', null, ['Lecture', 'Views', 'Completed'].map(function (x) { return h('th', null, x); }))), h('tbody', null, lecs.map(function (l) { return h('tr', null, h('td', null, App.loc(l)), h('td', null, App.user.views[l.id] || 0), h('td', null, (App.user.progress[l.id] || {}).done ? 'Yes' : '—')); })))));
    var hard = App.db.questions.map(function (q) { var s = App.user.qStats[q.id]; return s && s.seen ? { q: q, p: Math.round(s.ok / s.seen * 100), n: s.seen } : null; }).filter(Boolean).sort(function (a, b) { return a.p - b.p; }).slice(0, 5);
    var hist = App.user.quizHistory, avg = hist.length ? Math.round(hist.reduce(function (a, x) { return a + x.score / x.total * 100; }, 0) / hist.length) : null;
    box.appendChild(h('div', { class: 'card' }, h('h3', null, 'Quiz results (this browser)'), h('p', null, 'Attempts: ' + hist.length + (avg != null ? ' · average score ' + avg + '%' : '') + ' · answers ' + tot.seen + ' · accuracy ' + tot.pct + '%'),
      hard.length ? h('div', null, h('b', null, 'Hardest questions'), h('ul', null, hard.map(function (x) { return h('li', null, x.p + '% (' + x.n + ') — ' + x.q.q); }))) : null));
    var todo = [];
    lecs.forEach(function (l) { if (l.type === 'video' && (!l.video || l.video.kind === 'none')) todo.push('Lecture “' + App.loc(l) + '” has no video yet.'); if (!(l.refs || []).length && l.status !== 'draft') todo.push('Lecture “' + App.loc(l) + '” has no references.'); });
    Object.keys(window.GUIDE).forEach(function (k) { if (window.GUIDE[k].status === 'verify') todo.push('Guideline data “' + k + '” is waiting for your verification (Guidelines tab).'); });
    if (App.db.settings.hospital.indexOf('[') === 0) todo.push('Add hospital / clinic name, photo and contact links in Settings.');
    box.appendChild(h('div', { class: 'card' }, h('h3', null, 'Still needs your content or review (' + todo.length + ')'), todo.length ? h('ul', null, todo.slice(0, 14).map(function (x) { return h('li', null, x); })) : h('p', null, 'All set.')));
    return box;
  }
  function inbox(rerender) {
    var box = h('div'), list = App.db.inbox.slice().reverse();
    box.appendChild(h('h2', null, 'Ask the Doctor inbox (' + list.length + ')'));
    if (!list.length) box.appendChild(h('div', { class: 'card muted center' }, t('noResults')));
    list.forEach(function (x) {
      var ans = h('textarea', { rows: 3, placeholder: 'Your answer…' }); ans.value = x.answer || '';
      box.appendChild(h('div', { class: 'card' }, h('div', { class: 'row between' }, h('b', null, (x.name || 'Anonymous') + ' · ' + App.topicName(x.topic)), h('small', { class: 'muted' }, App.fmtDate(x.date))), h('p', null, x.q), ans,
        h('div', { class: 'row wrap' }, h('button', { class: 'btn primary sm', onclick: function () { x.answer = ans.value; App.saveDb(); App.toast(t('saved'), 'ok'); } }, t('save')),
          h('button', { class: 'btn accent sm', onclick: function () { if (!ans.value.trim()) { App.toast('Write an answer first.', 'bad'); return; } x.answer = ans.value; x.published = true; App.db.faq.push({ id: App.uid('fq'), q: x.q, a: ans.value }); App.saveDb(); App.toast('Published to FAQ', 'ok'); rerender(); } }, 'Publish to FAQ'),
          h('button', { class: 'btn danger sm', onclick: function () { App.db.inbox = App.db.inbox.filter(function (y) { return y.id !== x.id; }); App.saveDb(); rerender(); } }, t('delete')))));
    });
    return box;
  }
  function settings() {
    var S = [['appName', 'App name'], ['bookName', 'Book / topic name (shown under the app name; type any other name, empty hides it)'], ['tagline', 'Tagline'], ['hostName', 'Host name'], ['hostRole', 'Host title'], ['channel', 'Channel / sign-off'], ['hospital', 'Hospital / clinic'], ['bio', 'Biography', 'textarea'], ['photo', 'Host photo (≤1.5 MB)', 'image'], ['facebook', 'Facebook page link'], ['telegram', 'Telegram link'], ['youtube', 'YouTube link'], ['email', 'Contact email'], ['certNote', 'Certificate footer note']];
    var work = App.clone(App.db.settings); if (work.bookName === undefined) work.bookName = App.bookName();
    var ctr = S.map(function (s) { var f = { k: s[0], label: s[1], type: s[2] || 'text' }; return [s[0], control(f, work)]; });
    var pw = h('input', { type: 'password', placeholder: 'New admin password (min 6)' });
    return h('div', null, h('h2', null, 'Settings'), h('form', { class: 'card form', onsubmit: function (e) {
      e.preventDefault(); ctr.forEach(function (c) { work[c[0]] = c[1].get(); }); App.db.settings = work; App.saveDb(); App.buildShell(); App.toast(t('saved'), 'ok');
    } }, h('div', { class: 'fields' }, ctr.map(function (c) { return c[1].el; })), h('button', { class: 'btn primary', type: 'submit' }, t('save'))),
      h('div', { class: 'card form' }, h('h3', null, 'Change admin password'), pw, h('button', { class: 'btn ghost', onclick: function () { if (pw.value.length < 6) { App.toast('Use at least 6 characters.', 'bad'); return; } sha(pw.value).then(function (hh) { App.LS.set('dls_admin_hash', hh); pw.value = ''; App.toast(t('saved'), 'ok'); }); } }, t('save'))));
  }
  function guidelines(rerender) {
    var box = h('div'), G = window.GUIDE;
    box.appendChild(h('h2', null, 'Guideline source of truth'));
    box.appendChild(h('div', { class: 'card tint' }, 'The calculators read every cut-off and treatment line from this data. Check each item against the full report, edit the JSON if needed, then mark it verified. Items marked “verify” show a warning badge to learners.'));
    Object.keys(G).forEach(function (k) {
      var g = G[k], ta = h('textarea', { rows: 8, spellcheck: false }); ta.value = JSON.stringify(g, null, 2);
      var st = h('select', { value: g.status || 'ok' }, h('option', { value: 'verify' }, 'Source to be verified'), h('option', { value: 'ok' }, 'Verified'));
      box.appendChild(h('details', { class: 'card' }, h('summary', null, h('b', null, k + ' — ' + g.version), ' ', g.status === 'verify' ? U.badge(t('verifyBadge'), 'warn') : U.badge('verified', 'ok')),
        h('label', { class: 'fld' }, h('span', null, 'Status'), st), ta,
        h('button', { class: 'btn primary sm', onclick: function () {
          try { var o = JSON.parse(ta.value); o.status = st.value; Object.keys(g).forEach(function (x) { delete g[x]; }); Object.assign(g, o); App.db.guide = App.db.guide || {}; App.db.guide[k] = o; App.saveDb(); App.toast(t('saved'), 'ok'); rerender(); } catch (e) { App.toast('Invalid JSON: ' + e.message, 'bad'); }
        } }, t('save'))));
    });
    return box;
  }
  function parseCSV(s) {
    var rows = [], row = [], cur = '', q = false, i, c;
    for (i = 0; i < s.length; i++) {
      c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (c !== '\r') cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); } return rows;
  }
  function dataPanel(rerender) {
    var box = h('div');
    box.appendChild(h('h2', null, 'Data'));
    box.appendChild(h('div', { class: 'card' }, h('h3', null, 'Backup'), h('div', { class: 'row wrap' },
      h('button', { class: 'btn primary', onclick: function () { App.download('lecture-hub-backup.json', JSON.stringify({ db: App.db, user: App.user }, null, 1), 'application/json'); } }, icon('download', 16), 'Export everything (JSON)'),
      h('label', { class: 'btn ghost' }, icon('plus', 16), 'Import backup', h('input', { type: 'file', hidden: true, accept: 'application/json', onchange: function (e) {
        var f = e.target.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var o = JSON.parse(r.result); if (!o.db || !o.db.lectures) throw 0; App.db = o.db; App.saveDb(); if (o.user) { App.user = Object.assign(App.clone(App.defUser), o.user); App.saveUser(); } App.toast(t('saved'), 'ok'); rerender(); } catch (x) { App.toast('Not a valid backup file.', 'bad'); } }; r.readAsText(f);
      } })),
      h('button', { class: 'btn danger', onclick: function () { App.confirm('Replace all content with the sample content? Your own lectures and questions will be lost (export first).', function () { App.LS.del('dls_db'); App.db = App.clone(window.SEED); App.saveDb(); App.toast('Sample content restored', 'ok'); rerender(); }, 'Reset'); } }, 'Reset to sample content'))));
    var ta = h('textarea', { rows: 6, placeholder: 'question,A,B,C,D,E,correct,explanation,topic,difficulty,reference' }), res = h('p', { class: 'muted small' });
    box.appendChild(h('div', { class: 'card form' }, h('h3', null, 'Bulk-import questions (CSV)'),
      h('p', { class: 'muted' }, 'Columns: question, A, B, C, D, E, correct (A–E), explanation, topic, difficulty (1–3), reference. First row = header.'),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn ghost sm', onclick: function () { App.download('questions-template.csv', 'question,A,B,C,D,E,correct,explanation,topic,difficulty,reference\r\n"Example: which test confirms COPD?","Spirometry","Chest X-ray","ABG","Peak flow",,A,"Post-bronchodilator FEV1/FVC <0.70 confirms obstruction.",copd,1,"GOLD 2027"\r\n', 'text/csv'); } }, 'Download template'),
        h('label', { class: 'btn ghost sm' }, 'Load .csv file', h('input', { type: 'file', hidden: true, accept: '.csv,text/csv', onchange: function (e) { var f = e.target.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { ta.value = r.result; }; r.readAsText(f); } }))),
      ta, res, h('button', { class: 'btn primary', onclick: function () {
        var rows = parseCSV(ta.value.trim()).filter(function (r) { return r.length > 6; }), n = 0, bad = 0;
        if (rows.length && /^question$/i.test(rows[0][0].trim())) rows.shift();
        rows.forEach(function (r) {
          var o = r.slice(1, 6).map(function (x) { return x.trim(); }), a = 'ABCDE'.indexOf((r[6] || '').trim().toUpperCase());
          while (o.length && !o[o.length - 1]) o.pop();
          var topic = (r[8] || '').trim().toLowerCase();
          if (!r[0].trim() || o.length < 2 || a < 0 || a >= o.length) { bad++; return; }
          App.db.questions.push({ id: App.uid('q'), topic: window.TOPICS[topic] ? topic : 'copd', lvl: Math.min(3, Math.max(1, +r[9] || 1)), q: r[0].trim(), o: o, a: a, why: (r[7] || '').trim(), ref: (r[10] || '').trim() }); n++;
        });
        App.saveDb(); res.textContent = 'Imported ' + n + ' question' + (n === 1 ? '' : 's') + (bad ? ', skipped ' + bad + ' invalid row(s).' : '.'); App.toast(res.textContent, n ? 'ok' : 'bad');
      } }, 'Import')));
    return box;
  }
  function setup() {
    return h('div', null, h('h2', null, 'Setup & hosting'),
      h('div', { class: 'card' }, h('h3', null, '1 · Share it as a link (free)'), h('ol', null, h('li', null, 'Copy this whole folder (index.html, the .js and .css files, icons/, media/) to a static host: Netlify Drop (drag & drop the folder), Vercel, or GitHub Pages.'), h('li', null, 'You get a link such as https://your-name.netlify.app. Open it on a phone and choose “Add to Home screen” — it installs like an app.'), h('li', null, 'For video, paste YouTube / Facebook links in Admin → Lectures; large MP4 files make the folder heavy.'))),
      h('div', { class: 'card' }, h('h3', null, '2 · What is stored where'), h('p', null, 'Everything you edit here is saved in this browser. To publish edits to everyone, export a backup and ask your developer (or Claude) to bake it into data.js, or connect an online database.')),
      h('div', { class: 'card' }, h('h3', null, '3 · Optional online backend'), h('p', null, 'For learner sign-in, shared analytics, an online Ask-the-Doctor inbox and real admin security, connect Supabase or Firebase. Not included in this first version.')));
  }

  /* ---------- premium: price, what is locked, access codes ---------- */
  function csvq(s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; }
  function codesCSV(list) {
    var rows = [['code', 'scope', 'label', 'created', 'expires', 'redeemed_on_this_device']];
    list.forEach(function (c) { rows.push([c.plain, App.scopeLabel(c.scope), c.label, c.created.slice(0, 10), c.exp, App.user.unlocks.some(function (u) { return u.h === c.hash; }) ? 'yes' : '']); });
    return rows.map(function (r) { return r.map(csvq).join(','); }).join('\r\n');
  }
  function premiumPanel(rerender) {
    var P = App.db.premium, box = h('div');
    box.appendChild(h('h2', null, 'Premium (paid) lectures'));
    box.appendChild(h('div', { class: 'card tint' },
      h('p', null, h('b', null, 'How you earn: '), 'learners pay you outside the app (ABA, KHQR, Wing, PayPal…). You send them an access code. The app never handles money, cards or bank details.'),
      h('p', { class: 'muted small' }, 'This is a soft lock. It keeps casual visitors out, but someone who knows a file address, or a code shared with friends, can still get in. For hard protection use private/unlisted video hosting or an online backend.')));

    /* 1 · price and how to buy */
    var work = App.clone(P), fields = [
      { k: 'enabled', label: 'Premium features', type: 'select', opts: function () { return [['1', 'On'], ['', 'Off (everything is free)']]; }, get: function (i) { return i.enabled ? '1' : ''; }, set: function (i, v) { i.enabled = v === '1'; } },
      { k: 'price', label: 'Price text shown to learners', type: 'text' },
      { k: 'contact', label: 'Link where learners message you to buy (Telegram / Facebook / WhatsApp)', type: 'text' },
      { k: 'methods', label: 'How learners can pay (one per line, e.g. ABA: 000 123 456 — NAME)', type: 'textarea' },
      { k: 'how', label: 'How to get access (one step per line)', type: 'textarea' },
      { k: 'qr', label: 'Payment QR image (your own KHQR / ABA / Wing QR)', type: 'image' }
    ], ctr = fields.map(function (f) { return [f, control(f, work)]; });
    box.appendChild(h('form', { class: 'card form', onsubmit: function (e) {
      e.preventDefault(); ctr.forEach(function (c) { var v = c[1].get(); if (c[0].set) c[0].set(work, v); else work[c[0].k] = v; });
      App.db.premium = work; App.saveDb(); App.toast(t('saved'), 'ok'); rerender();
    } }, h('h3', null, '1 · Price and how to buy'), h('div', { class: 'fields' }, ctr.map(function (c) { return c[1].el; })), h('button', { class: 'btn primary', type: 'submit' }, t('save'))));

    /* 2 · what is locked */
    var lock = h('div', { class: 'card' }, h('h3', null, '2 · Choose what is premium'), h('p', { class: 'muted small' }, 'Tick a whole series, or single lectures. Ticked resources need an “All premium content” code.'));
    function tick(item, label, sub) {
      var cb = h('input', { type: 'checkbox', checked: !!item.premium, onchange: function () { item.premium = cb.checked; App.saveDb(); } });
      return h('label', { class: 'check' + (sub ? ' sub' : '') }, cb, h('span', null, label));
    }
    App.db.series.forEach(function (s) {
      lock.appendChild(tick(s, 'Series: ' + App.loc(s) + ' (all its lectures)'));
      App.db.lectures.filter(function (l) { return l.series === s.id; }).forEach(function (l) { lock.appendChild(tick(l, App.loc(l) + (l.status === 'draft' ? ' (draft)' : ''), true)); });
    });
    lock.appendChild(h('h4', null, 'Resources')); App.db.resources.forEach(function (r) { lock.appendChild(tick(r, r.title, true)); });
    var pv = h('input', { type: 'checkbox', checked: App.lockPreview(), onchange: function () { try { if (pv.checked) sessionStorage.setItem('dls_lockprev', '1'); else sessionStorage.removeItem('dls_lockprev'); } catch (e) {} App.toast(pv.checked ? 'Preview on: premium content is locked for you too.' : 'Preview off.', 'ok'); } });
    lock.appendChild(h('hr')); lock.appendChild(h('label', { class: 'check' }, pv, h('span', null, 'Preview as a learner (lock premium content for me too while I am signed in)')));
    box.appendChild(lock);

    /* 3 · generate codes */
    var opt = [['all', 'All premium content']].concat(App.db.series.map(function (s) { return ['s:' + s.id, 'Series: ' + App.loc(s)]; })).concat(App.db.lectures.map(function (l) { return ['l:' + l.id, 'Lecture: ' + App.loc(l)]; }));
    var scope = h('select', null, opt.map(function (o) { return h('option', { value: o[0] }, o[1]); })), qty = h('input', { type: 'number', min: 1, max: 200, value: 10 }),
      lab = h('input', { type: 'text', placeholder: 'e.g. Batch Dec 2026, or a buyer name' }), exp = h('input', { type: 'date' }), days = h('input', { type: 'number', min: 0, placeholder: 'e.g. 30 (blank = no time limit)' });
    box.appendChild(h('div', { class: 'card form' }, h('h3', null, '3 · Make access codes'),
      h('div', { class: 'fields' }, h('label', { class: 'fld' }, h('span', null, 'Unlocks'), scope), h('label', { class: 'fld' }, h('span', null, 'How many codes (1–200)'), qty), h('label', { class: 'fld' }, h('span', null, 'Label (for your records)'), lab), h('label', { class: 'fld' }, h('span', null, 'Expires on (optional)'), exp), h('label', { class: 'fld' }, h('span', null, 'Or: valid for this many days after first use'), days)),
      h('button', { class: 'btn accent', type: 'button', onclick: function () {
        var n = Math.max(1, Math.min(200, Math.floor(+qty.value) || 1)), made = [];
        for (var i = 0; i < n; i++) { var code = App.makeCode(); made.push({ id: App.uid('cd'), hash: App.codeHash(code), plain: code, scope: scope.value, label: lab.value.trim(), created: new Date().toISOString(), exp: exp.value || '', days: Math.max(0, Math.floor(+days.value) || 0), published: false }); }
        App.db.codes = App.db.codes.concat(made); App.saveDb();
        var ta = h('textarea', { rows: Math.min(14, n + 1), readonly: true }); ta.value = made.map(function (c) { return c.plain; }).join('\n');
        var m = App.modal(h('div', { class: 'form' }, h('h2', null, n + ' code' + (n === 1 ? '' : 's') + ' ready'), h('p', { class: 'muted' }, 'Send one code to each buyer after they pay. Codes are kept in the table below.'), ta,
          h('div', { class: 'row wrap end' }, h('button', { class: 'btn ghost', onclick: function () { App.copy(ta.value); } }, icon('copy', 16), 'Copy all'), h('button', { class: 'btn primary', onclick: function () { App.download('access-codes-' + App.today() + '.csv', codesCSV(made), 'text/csv'); } }, icon('download', 16), 'Download CSV'))),
          { onClose: rerender });
      } }, icon('plus', 16), 'Make codes'),
      h('p', { class: 'muted small' }, 'Codes look like K7MQ-2XPA-9TRC. They are stored here as readable text for you, and published only as one-way hashes.')));

    /* 4 · codes table */
    var list = App.db.codes.slice().reverse();
    var tb = h('div', { class: 'card tablecard' });
    if (!list.length) tb.appendChild(h('p', { class: 'muted' }, 'No codes yet.'));
    else tb.appendChild(h('table', { class: 'table admin' }, h('thead', null, h('tr', null, ['Code', 'Unlocks', 'Label', 'Expires', ''].map(function (x) { return h('th', null, x); }))), h('tbody', null, list.map(function (c) {
      var used = App.user.unlocks.some(function (u) { return u.h === c.hash; });
      return h('tr', null, h('td', null, h('code', null, c.plain), used ? h('span', null, ' ', U.badge('used here', 'ok')) : null), h('td', null, App.scopeLabel(c.scope) + (c.days ? ' · ' + c.days + ' days' : '')), h('td', null, c.label || '—'), h('td', null, c.exp || '—'),
        h('td', { class: 'actions' }, h('button', { class: 'icon-btn', 'aria-label': 'Copy code', onclick: function () { App.copy(c.plain); } }, icon('copy', 16)),
          h('button', { class: 'icon-btn danger', 'aria-label': 'Revoke code', onclick: function () { App.confirm('Revoke code ' + c.plain + '? After you publish the updated access-codes.js, nobody can use it any more.', function () { App.db.codes = App.db.codes.filter(function (x) { return x.id !== c.id; }); App.saveDb(); rerender(); }, 'Revoke'); } }, icon('trash', 16))));
    }))));
    box.appendChild(h('h3', null, '4 · Your codes (' + list.length + ')')); box.appendChild(tb);

    /* 5 · publish */
    box.appendChild(h('div', { class: 'card' }, h('h3', null, '5 · Publish the codes so buyers can use them'),
      h('ol', null, h('li', null, 'Click “Download access-codes.js” (it holds only one-way hashes, never the real codes).'), h('li', null, 'Replace the file access-codes.js in your hosted folder with it and upload again (Netlify: drag the folder in once more).'), h('li', null, 'Send each buyer their code. They type it on the lock screen. It stays unlocked on their device.'), h('li', null, 'To revoke a code: delete it above, download a fresh access-codes.js, and re-upload.')),
      h('div', { class: 'row wrap' },
        h('button', { class: 'btn primary', onclick: function () {
          var arr = App.db.codes.map(function (c) { return { h: c.hash, s: c.scope, e: c.exp || '', d: c.days || 0 }; });
          App.db.codes.forEach(function (c) { c.published = true; }); App.saveDb();
          App.download('access-codes.js', '/* Premium access codes: SHA-256 hashes only, safe to publish. Generated ' + App.today() + ' */\nwindow.ACCESS_CODES = ' + JSON.stringify(arr) + ';\n', 'text/javascript');
        } }, icon('download', 16), 'Download access-codes.js'),
        h('button', { class: 'btn ghost', onclick: function () { App.download('sales-sheet.csv', codesCSV(App.db.codes), 'text/csv'); } }, icon('file', 16), 'Download sales sheet (CSV)')),
      h('p', { class: 'muted small' }, 'The downloaded file replaces the shipped one, so the sample code for the sample lecture stops working. Learners must be online once when they enter a code, and expiry uses the device clock.')));
    return box;
  }

  /* ---------- uploaded files manager ---------- */
  function filesPanel(rerender) {
    var box = h('div'), holder = h('div', { class: 'card tablecard' }, h('p', { class: 'muted' }, 'Loading…'));
    box.appendChild(h('h2', null, 'Files uploaded on this device'));
    box.appendChild(h('div', { class: 'card tint' }, h('p', null, 'Files you upload in the lecture and resource forms are kept in this browser only. Other people cannot see them.'),
      h('p', null, h('b', null, 'To publish a file for everyone: '), 'click Download here, copy the file into the app\'s media folder, and use its path (for example media/my-guide.pdf) as the file source. Then upload the app folder again.'),
      h('p', { class: 'muted small' }, 'For videos, a YouTube or Google Drive link is lighter than a file.')));
    box.appendChild(holder);
    var dbText = JSON.stringify(App.db);
    App.idb.list().then(function (list) {
      if (!list.length) { holder.replaceChildren(h('p', { class: 'muted' }, 'Nothing uploaded yet.')); return; }
      list.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      holder.replaceChildren(h('table', { class: 'table admin' }, h('thead', null, h('tr', null, ['File', 'Type', 'Size', 'Used', ''].map(function (x) { return h('th', null, x); }))), h('tbody', null, list.map(function (r) {
        var used = dbText.indexOf(r.id) >= 0;
        return h('tr', null, h('td', null, h('b', { class: 'clamp1' }, r.name), h('small', { class: 'muted' }, App.fmtDate(r.date))), h('td', null, r.type || '—'), h('td', null, App.fmtSize(r.size)), h('td', null, used ? U.badge('in use', 'ok') : U.badge('not used', 'warn')),
          h('td', { class: 'actions' },
            h('button', { class: 'btn ghost sm', onclick: function () { var u = URL.createObjectURL(r.blob), a = h('a', { href: u, download: r.name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); } }, icon('download', 14), 'Download'),
            h('button', { class: 'icon-btn danger', 'aria-label': 'Delete file', onclick: function () { App.confirm('Delete “' + r.name + '” from this device?' + (used ? ' It is still used by a lecture or resource.' : ''), function () { App.idb.del(r.id).then(rerender); }); } }, icon('trash', 16))));
      }))));
    }).catch(function () { holder.replaceChildren(h('p', { class: 'muted' }, 'Browser storage is not available here.')); });
    return box;
  }

  /* ---------- registrations: who registered, who paid, which access code they got ---------- */
  var REG_STATUS = [['pending', 'Waiting for payment'], ['paid', 'Paid'], ['sent', 'Code sent'], ['refused', 'Refused']];
  function planOf(id) { return App.db.plans.filter(function (p) { return p.id === id; })[0]; }
  function siteUrl() { return location.origin + location.pathname; }
  function replyMsg(r) {
    var p = planOf(r.plan) || {};
    return 'Hello ' + r.name + ', thank you! Your payment for "' + (p.name_en || 'the app') + '" is confirmed (request ' + r.req + ').\nYour access code: ' + r.code + '\nHow to use it: open ' + siteUrl() + '#/unlock , type the code and tap Unlock. ' +
      (p.days ? 'It stays valid for ' + p.days + ' days from the first time you use it.' : 'It has no time limit.') + '\n— ' + App.db.settings.hostName;
  }
  function poolFor(p) { return App.db.codes.filter(function (c) { return c.plan === p.id && !c.assigned; }); }
  function assignCode(r) {
    var p = planOf(r.plan); if (!p) { App.toast('Choose a plan first.', 'bad'); return null; }
    if (r.code) return r.code;
    var pool = poolFor(p).sort(function (a, b) { return (b.published ? 1 : 0) - (a.published ? 1 : 0); });
    if (!pool.length) { App.toast('No unused codes for this plan. Make codes in the pool below, publish them, then assign.', 'bad'); return null; }
    var c = pool[0]; c.assigned = r.id; r.code = c.plain; r.codeId = c.id; if (r.status === 'pending') r.status = 'paid'; App.saveDb();
    if (!c.published) App.toast('This code is not published yet. Download access-codes.js (Premium tab) and upload the site before the buyer uses it.', 'bad');
    return c.plain;
  }
  function openReg(reg, isNew, rerender) {
    var work = App.clone(reg), m;
    var fields = [
      { k: 'req', label: 'Request code (from the learner\'s message)', type: 'text' }, { k: 'name', label: 'Name', type: 'text' }, { k: 'contact', label: 'Phone / Telegram', type: 'text' }, { k: 'email', label: 'Email', type: 'text' },
      { k: 'plan', label: 'Plan', type: 'select', opts: function () { return App.db.plans.map(function (p) { return [p.id, p.name_en + (p.price ? ' (' + p.price + ')' : '')]; }); } },
      { k: 'status', label: 'Status', type: 'select', opts: function () { return REG_STATUS; } },
      { k: 'amount', label: 'Amount received', type: 'number' }, { k: 'cur', label: 'Currency', type: 'select', opts: function () { return opts(['USD', 'KHR', 'EUR', 'THB', 'VND']); } },
      { k: 'method', label: 'Paid by', type: 'text' }, { k: 'ref', label: 'Transaction / reference', type: 'text' }, { k: 'paidOn', label: 'Date paid', type: 'text', hint: 'YYYY-MM-DD' }, { k: 'note', label: 'Note', type: 'textarea' }
    ], ctrls = fields.map(function (f) { return [f, control(f, work)]; });
    var codeEl = h('code', { class: 'big-code' }, work.code || '— not assigned yet —');
    function setCtl(k, v) { ctrls.forEach(function (c) { if (c[0].k === k) { var s = c[1].el.querySelector('select,input,textarea'); if (s) s.value = v; } }); }
    function collect() { ctrls.forEach(function (c) { var v = c[1].get(); if (c[0].set) c[0].set(work, v); else work[c[0].k] = v; }); }
    function save(close) {
      collect(); if (!(work.name || '').trim()) { App.toast('Enter the name.', 'bad'); return false; }
      if (work.status === 'paid' && !work.paidOn) work.paidOn = App.today();
      var arr = App.db.registrations, i = arr.findIndex(function (x) { return x.id === work.id; }); if (i >= 0) arr[i] = work; else arr.push(work);
      App.saveDb(); if (close) { m.close(); rerender(); } return true;
    }
    var form = h('form', { class: 'form', onsubmit: function (e) { e.preventDefault(); if (save(true)) App.toast(t('saved'), 'ok'); } },
      h('h2', null, (isNew ? 'Add registration' : 'Registration ' + (work.req || ''))), h('div', { class: 'fields' }, ctrls.map(function (c) { return c[1].el; })),
      h('div', { class: 'card inner' }, h('b', null, 'Access code'), h('div', null, codeEl),
        h('div', { class: 'row wrap' },
          h('button', { class: 'btn accent sm', type: 'button', onclick: function () { collect(); if (!(work.name || '').trim()) { App.toast('Enter the name first.', 'bad'); return; } if (!save(false)) return; var c = assignCode(work); if (c) { setCtl('status', work.status); codeEl.textContent = c; save(false); } } }, icon('award', 16), 'Assign a code from the pool'),
          h('button', { class: 'btn primary sm', type: 'button', onclick: function () { collect(); if (!work.code) { App.toast('Assign a code first.', 'bad'); return; } work.status = 'sent'; setCtl('status', 'sent'); save(false); App.copy(replyMsg(work)); App.toast('Reply copied. Paste it to ' + work.name + '.', 'ok'); } }, icon('copy', 16), 'Copy reply to the buyer'))),
      h('div', { class: 'row end' }, h('button', { class: 'btn ghost', type: 'button', onclick: function () { m.close(); } }, t('cancel')), h('button', { class: 'btn primary', type: 'submit' }, t('save'))));
    m = App.modal(form, { wide: true });
  }
  function regPanel(rerender) {
    var box = h('div'), regs = App.db.registrations.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    box.appendChild(h('h2', null, 'Registrations and payments'));
    box.appendChild(h('div', { class: 'card tint' }, h('p', null, h('b', null, 'How it works: '), 'a learner opens Register & pay, picks a plan and sends you the request message with the payment receipt. Paste that message below, check the payment, assign an access code and copy the reply.'),
      h('p', { class: 'muted small' }, 'The app never receives money or sees receipts. This list lives in this browser only: export the CSV to keep a record.')));

    // totals
    var paid = regs.filter(function (r) { return r.status === 'paid' || r.status === 'sent'; }), tot = {};
    paid.forEach(function (r) { var c = r.cur || 'USD'; tot[c] = (tot[c] || 0) + (+r.amount || 0); });
    box.appendChild(h('div', { class: 'stats' }, h('div', { class: 'stat' }, h('b', null, regs.filter(function (r) { return r.status === 'pending'; }).length), h('span', null, 'Waiting for payment')),
      h('div', { class: 'stat' }, h('b', null, paid.length), h('span', null, 'Paid')), h('div', { class: 'stat' }, h('b', null, regs.filter(function (r) { return r.code; }).length), h('span', null, 'Codes given')),
      h('div', { class: 'stat' }, h('b', null, Object.keys(tot).length ? Object.keys(tot).map(function (k) { return tot[k] + ' ' + k; }).join(' + ') : '0'), h('span', null, 'Received'))));

    // paste a request
    var ta = h('textarea', { rows: 5, placeholder: 'Paste the learner\'s request message here (it starts with “Registration request REG-…”)' });
    box.appendChild(h('div', { class: 'card form' }, h('h3', null, '1 · Add a registration'), ta, h('div', { class: 'row wrap' },
      h('button', { class: 'btn primary', type: 'button', onclick: function () {
        var r = C.parseRequest(ta.value); if (!r.req && !r.name) { App.toast('I could not read a request in that text.', 'bad'); return; }
        var dup = r.req && App.db.registrations.filter(function (x) { return x.req === r.req; })[0]; if (dup) { openReg(dup, false, rerender); return; }
        var plan = planOf(r.planId) || App.db.plans.filter(function (p) { return p.name_en === r.planName || App.loc(p, 'name') === r.planName; })[0] || App.db.plans[0];
        openReg({ id: App.uid('rg'), req: r.req, name: r.name, contact: r.contact, email: r.email, plan: plan ? plan.id : '', status: 'pending', amount: null, cur: 'USD', method: r.method, ref: r.ref, paidOn: '', note: '', code: '', date: new Date().toISOString() }, true, rerender);
      } }, icon('send', 16), 'Read the message'),
      h('button', { class: 'btn ghost', type: 'button', onclick: function () { openReg({ id: App.uid('rg'), req: '', name: '', contact: '', email: '', plan: App.db.plans[0] ? App.db.plans[0].id : '', status: 'pending', amount: null, cur: 'USD', method: '', ref: '', paidOn: '', note: '', code: '', date: new Date().toISOString() }, true, rerender); } }, icon('plus', 16), 'Add by hand'))));

    // ledger
    var tb = h('div', { class: 'card tablecard' });
    if (!regs.length) tb.appendChild(h('p', { class: 'muted' }, 'No registrations yet.'));
    else tb.appendChild(h('table', { class: 'table admin' }, h('thead', null, h('tr', null, ['Date', 'Request', 'Name', 'Plan', 'Status', 'Paid', 'Code', ''].map(function (x) { return h('th', null, x); }))), h('tbody', null, regs.map(function (r) {
      var p = planOf(r.plan) || {}, st = REG_STATUS.filter(function (x) { return x[0] === r.status; })[0];
      return h('tr', null, h('td', null, App.fmtDate(r.date)), h('td', null, h('code', null, r.req || '—')), h('td', null, h('b', null, r.name), h('br'), h('small', { class: 'muted' }, r.contact || '')), h('td', null, p.name_en || '—'),
        h('td', null, U.badge(st ? st[1] : r.status, r.status === 'paid' || r.status === 'sent' ? 'ok' : r.status === 'refused' ? 'warn' : '')), h('td', null, r.amount ? r.amount + ' ' + (r.cur || '') : '—'), h('td', null, r.code ? h('code', null, r.code) : '—'),
        h('td', { class: 'actions' }, h('button', { class: 'icon-btn', 'aria-label': t('edit'), onclick: function () { openReg(r, false, rerender); } }, icon('edit', 16)),
          r.code ? h('button', { class: 'icon-btn', 'aria-label': 'Copy reply', onclick: function () { App.copy(replyMsg(r)); } }, icon('copy', 16)) : null,
          h('button', { class: 'icon-btn danger', 'aria-label': t('delete'), onclick: function () { App.confirm('Delete the registration of “' + r.name + '”? Its code stays in the pool as used.', function () { App.db.registrations = App.db.registrations.filter(function (x) { return x.id !== r.id; }); App.saveDb(); rerender(); }); } }, icon('trash', 16))));
    }))));
    box.appendChild(h('h3', null, '2 · Ledger (' + regs.length + ')')); box.appendChild(tb);
    box.appendChild(h('div', { class: 'row wrap' }, h('button', { class: 'btn ghost', onclick: function () {
      var rows = [['date', 'request', 'name', 'contact', 'email', 'plan', 'status', 'amount', 'currency', 'method', 'reference', 'paid_on', 'code', 'note']];
      regs.forEach(function (r) { rows.push([r.date.slice(0, 10), r.req, r.name, r.contact, r.email, (planOf(r.plan) || {}).name_en || '', r.status, r.amount || '', r.cur || '', r.method, r.ref, r.paidOn, r.code || '', r.note]); });
      App.download('registrations.csv', rows.map(function (x) { return x.map(csvq).join(','); }).join('\r\n'), 'text/csv');
    } }, icon('download', 16), 'Export ledger (CSV)')));

    // code pool
    var pool = h('div', { class: 'card' }, h('h3', null, '3 · Code pool (ready codes to hand out)'),
      h('p', { class: 'muted small' }, 'Make a batch of codes for each plan ahead of time, publish them once (Premium tab → Download access-codes.js, then upload the site), and assign one to each buyer as payments arrive. No new upload is needed per sale.'));
    App.db.plans.forEach(function (p) {
      var free = poolFor(p), pub = free.filter(function (c) { return c.published; }).length;
      pool.appendChild(h('div', { class: 'prog-row' }, h('div', { class: 'grow' }, h('b', null, p.name_en), h('div', { class: 'muted small' }, free.length + ' unused (' + pub + ' published)')),
        h('button', { class: 'btn ghost sm', type: 'button', onclick: function () {
          for (var i = 0; i < 10; i++) { var code = App.makeCode(); App.db.codes.push({ id: App.uid('cd'), hash: App.codeHash(code), plain: code, scope: p.scope, label: 'Pool — ' + p.name_en, created: new Date().toISOString(), exp: '', days: p.days || 0, plan: p.id, published: false }); }
          App.saveDb(); App.toast('10 codes made. Now publish them (Premium tab → Download access-codes.js).', 'ok'); rerender();
        } }, icon('plus', 14), 'Make 10 codes')));
    });
    pool.appendChild(h('a', { class: 'btn primary sm', href: '#/admin/premium' }, icon('download', 16), 'Go to Premium → download access-codes.js'));
    box.appendChild(pool);
    return box;
  }

  var TABS = [['dash', 'Dashboard'], ['lectures', 'Lectures'], ['series', 'Series'], ['quizzes', 'Quizzes'], ['questions', 'Questions'], ['cards', 'Flashcards'], ['live', 'Live'], ['resources', 'Resources'], ['files', 'Files'], ['aitools', 'AI tools'], ['prompts', 'Prompts'], ['registrations', 'Registrations'], ['accounts', 'Accounts'], ['plans', 'Plans'], ['premium', 'Premium'], ['faq', 'FAQ'], ['inbox', 'Inbox'], ['guide', 'Guidelines'], ['settings', 'Settings'], ['data', 'Data'], ['setup', 'Setup']];
  App.route(/^\/admin(?:\/(\w+))?$/, function (m) {
    if (!App.isAdmin()) return gate();
    var tab = m[1] || 'dash', root = h('div', { class: 'page' }), body = h('div');
    function rerender() { var y = window.scrollY; draw(); window.scrollTo(0, y); }
    function draw() {
      var content;
      if (tab === 'dash') content = dash(rerender); else if (tab === 'premium') content = premiumPanel(rerender); else if (tab === 'files') content = filesPanel(rerender); else if (tab === 'registrations') content = regPanel(rerender); else if (tab === 'accounts') content = App.accountsPanel(rerender); else if (tab === 'inbox') content = inbox(rerender); else if (tab === 'settings') content = settings(); else if (tab === 'guide') content = guidelines(rerender); else if (tab === 'data') content = dataPanel(rerender); else if (tab === 'setup') content = setup(); else if (SCHEMAS[tab]) content = listPanel(tab, rerender); else content = dash();
      body.replaceChildren(content);
    }
    root.appendChild(h('div', { class: 'row between' }, h('h1', null, t('admin')), h('button', { class: 'btn ghost', onclick: function () { sessionStorage.removeItem('dls_admin'); App.buildShell(); App.go('/home'); } }, icon('lock', 16), t('signOut'))));
    root.appendChild(h('div', { class: 'chips tabs' }, TABS.map(function (x) { return h('a', { class: 'chip' + (x[0] === tab ? ' on' : ''), href: '#/admin/' + x[0] }, x[1]); })));
    root.appendChild(body); draw();
    return root;
  });
  App.route(/^\/admin\/cases$/, function () { return h('div', { class: 'page' }, h('p', null, 'Cases are edited in data.js for now.'), h('a', { class: 'btn primary', href: '#/admin/dash' }, 'Back')); });
})();
