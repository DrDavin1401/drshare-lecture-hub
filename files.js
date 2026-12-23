/* ==========================================================================
   Files, PDFs, videos and AI helpers
   - Attachments on lectures and resources: PDF viewer, video player, audio, files, links
   - Sources can be a path in media/, a web link (YouTube, Vimeo, Facebook, Google Drive, any URL)
     or a file uploaded from this device (kept in this browser's IndexedDB, "idb:" sources)
   - Ask-AI buttons + AI Tools page: build a prompt from a lecture and open ChatGPT / Claude / Gemini
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, icon = App.icon, C = window.CALC;

  /* ---------- local uploads (IndexedDB) ---------- */
  var IDB = App.idb = {
    db: null,
    open: function () {
      return new Promise(function (res, rej) {
        if (IDB.db) return res(IDB.db);
        try {
          var rq = indexedDB.open('dls_files', 1);
          rq.onupgradeneeded = function () { rq.result.createObjectStore('files', { keyPath: 'id' }); };
          rq.onsuccess = function () { IDB.db = rq.result; res(IDB.db); };
          rq.onerror = function () { rej(rq.error || new Error('Browser storage is not available.')); };
        } catch (e) { rej(e); }
      });
    },
    tx: function (mode, fn) {
      return IDB.open().then(function (db) {
        return new Promise(function (res, rej) {
          var tx = db.transaction('files', mode), rq = fn(tx.objectStore('files'));
          tx.oncomplete = function () { res(rq && rq.result); }; tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error || new Error('Storage is full.')); };
        });
      });
    },
    put: function (rec) { return IDB.tx('readwrite', function (s) { return s.put(rec); }); },
    get: function (id) { return IDB.tx('readonly', function (s) { return s.get(id); }); },
    del: function (id) { return IDB.tx('readwrite', function (s) { return s.delete(id); }); },
    list: function () { return IDB.tx('readonly', function (s) { return s.getAll(); }); }
  };
  App.fmtSize = function (n) { n = +n || 0; return n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; };
  App.kindOfUpload = function (file) {
    var k = C.fileKind(file.name);
    if (k === 'file' || k === 'link') { var ty = file.type || ''; if (/^video\//.test(ty)) return 'video'; if (/^audio\//.test(ty)) return 'audio'; if (/^image\//.test(ty)) return 'image'; if (ty === 'application/pdf') return 'pdf'; }
    return k;
  };
  App.saveLocalFile = function (file) {
    var id = 'idb:' + App.uid('f');
    return IDB.put({ id: id, name: file.name, type: file.type, size: file.size, blob: file, date: new Date().toISOString() })
      .then(function () { return { src: id, name: file.name, size: file.size, type: file.type, kind: App.kindOfUpload(file) }; });
  };
  var urls = {};
  App.resolveSrc = function (src) {
    if (!/^idb:/.test(src || '')) return Promise.resolve(src);
    if (urls[src]) return Promise.resolve(urls[src]);
    return IDB.get(src).then(function (rec) {
      if (!rec) throw new Error(t('fileMissing'));
      urls[src] = URL.createObjectURL(rec.blob); return urls[src];
    });
  };
  App.setSrc = function (el, attr, src) {
    if (!src) return;
    if (!/^idb:/.test(src)) { el.setAttribute(attr, src); return; }
    App.resolveSrc(src).then(function (u) { el.setAttribute(attr, u); }).catch(function (e) { el.classList.add('missing'); el.setAttribute('title', e.message); });
  };
  App.srcName = function (src) { return /^idb:/.test(src || '') ? 'Uploaded file' : String(src || '').split('?')[0].split('/').pop(); };

  /* ---------- players ---------- */
  App.playerNode = function (src, title) {
    var s = String(src || ''), yt = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/), vm = s.match(/vimeo\.com\/(\d+)/), dr = C.driveInfo(s);
    if (yt) return h('iframe', { class: 'embed', src: 'https://www.youtube-nocookie.com/embed/' + yt[1], title: title || '', allow: 'encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true });
    if (vm) return h('iframe', { class: 'embed', src: 'https://player.vimeo.com/video/' + vm[1], title: title || '', allow: 'fullscreen; picture-in-picture', allowfullscreen: true });
    if (/facebook\.com|fb\.watch/.test(s)) return h('iframe', { class: 'embed', src: 'https://www.facebook.com/plugins/video.php?show_text=false&width=560&href=' + encodeURIComponent(s), title: title || '', allow: 'encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true });
    if (dr) return h('iframe', { class: 'embed', src: dr.preview, title: title || '', allow: 'autoplay; fullscreen', allowfullscreen: true });
    var v = h('video', { class: 'embed', controls: true, playsinline: true, preload: 'metadata' }); App.setSrc(v, 'src', s); return v;
  };

  /* ---------- buttons for one file / link / video ---------- */
  App.fileKindLabel = function (k) { return { pdf: 'PDF', video: t('video'), audio: t('audio'), image: t('infographic'), link: 'Link', drive: 'Google Drive', file: 'File' }[k] || 'File'; };
  App.fileIcon = function (k) { return { pdf: 'file', video: 'play', audio: 'mic', image: 'image', link: 'ext', drive: 'folder', file: 'download' }[k] || 'file'; };
  App.fileActions = function (item) {
    var s = item.src || '', k = C.fileKind(s, item.kind), row = h('div', { class: 'row wrap' }), ext = /^https?:/.test(s), dr = C.driveInfo(s);
    function viewer(node) { App.modal(h('div', null, h('h3', { style: { margin: '0 40px 10px 0' } }, item.title || App.srcName(s)), node), { wide: true }); }
    function dl(label, cls) {
      var a = h('a', { class: 'btn ' + (cls || 'ghost') + ' sm', rel: 'noopener' }, icon('download', 16), label || t('download'));
      if (dr) { a.href = dr.download; a.target = '_blank'; } else if (ext) { a.href = s; a.target = '_blank'; } else { a.setAttribute('download', item.title || App.srcName(s)); App.setSrc(a, 'href', s); }
      return a;
    }
    if (k === 'pdf') {
      row.appendChild(h('button', { class: 'btn primary sm', type: 'button', onclick: function () { var f = h('iframe', { class: 'pdf-frame', title: item.title || 'PDF' }); App.setSrc(f, 'src', s); viewer(f); } }, icon('file', 16), t('view')));
      row.appendChild(dl());
    } else if (k === 'video') {
      row.appendChild(h('button', { class: 'btn primary sm', type: 'button', onclick: function () { viewer(App.playerNode(s, item.title)); } }, icon('play', 16), t('watch')));
      if (!ext || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(s)) row.appendChild(dl());
    } else if (k === 'audio') {
      var au = h('audio', { controls: true, preload: 'none', class: 'audio' }); App.setSrc(au, 'src', s); row.appendChild(au);
    } else if (k === 'image') {
      row.appendChild(h('button', { class: 'btn primary sm', type: 'button', onclick: function () { var im = h('img', { alt: item.title || '', style: { width: '100%', maxHeight: '75vh', objectFit: 'contain' } }); App.setSrc(im, 'src', s); viewer(im); } }, icon('image', 16), t('view')));
      row.appendChild(dl());
    } else if (k === 'drive') {
      row.appendChild(h('button', { class: 'btn primary sm', type: 'button', onclick: function () { viewer(h('iframe', { class: 'pdf-frame', src: dr ? dr.preview : s, title: item.title || '' })); } }, icon('folder', 16), t('view')));
      row.appendChild(h('a', { class: 'btn ghost sm', href: s, target: '_blank', rel: 'noopener' }, icon('ext', 16), t('openLink')));
    } else if (k === 'link') {
      row.appendChild(h('a', { class: 'btn primary sm', href: s, target: '_blank', rel: 'noopener' }, icon('ext', 16), t('openLink')));
    } else row.appendChild(dl(t('download'), 'primary'));
    return row;
  };

  /* ---------- the "Files & downloads" card on a lecture ---------- */
  App.attachmentsCard = function (l) {
    var box = h('section', { class: 'card' }, h('h2', null, icon('clip2', 20), ' ', t('attachments')));
    (l.attachments || []).forEach(function (a) {
      var k = C.fileKind(a.src, a.kind);
      box.appendChild(h('div', { class: 'attach-row' }, h('span', { class: 'attach-ic' }, icon(App.fileIcon(k), 20)),
        h('div', { class: 'grow' }, h('b', null, a.title || App.srcName(a.src)), h('div', { class: 'muted small' }, App.fileKindLabel(k) + (a.size ? ' · ' + App.fmtSize(a.size) : '') + (/^idb:/.test(a.src) ? ' · ' + t('onlyThisDevice') : ''))),
        App.fileActions(a)));
    });
    return box;
  };

  /* ---------- Ask-AI ---------- */
  var enc = encodeURIComponent;
  var TARGETS = [
    { id: 'chatgpt', name: 'ChatGPT', open: function (p) { return 'https://chatgpt.com/?q=' + enc(p); }, prefill: true },
    { id: 'claude', name: 'Claude', open: function (p) { return 'https://claude.ai/new?q=' + enc(p); }, prefill: true },
    { id: 'gemini', name: 'Gemini', open: function () { return 'https://gemini.google.com/app'; }, prefill: false },
    { id: 'perplexity', name: 'Perplexity', open: function (p) { return 'https://www.perplexity.ai/search?q=' + enc(p); }, prefill: true }
  ];
  App.aiTargets = TARGETS;
  App.sendToAi = function (target, prompt) {
    var url = target.open(prompt.length > 1800 ? prompt.slice(0, 1800) : prompt);
    App.copy(prompt);                                        // always copy: the full text is on the clipboard even if the site drops the pre-filled box
    App.toast(target.prefill ? t('promptCopied') : t('promptCopied') + ' (' + target.name + ')', 'ok');
    try { window.open(url, '_blank', 'noopener'); } catch (e) {}
  };
  function aiControls(getPrompt, withTask) {
    var task = withTask ? h('select', { 'aria-label': t('aiTask') }, C.AI_TASKS.map(function (x) { return h('option', { value: x.id }, x.label); })) : null;
    var btns = TARGETS.map(function (tg) { return h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { App.sendToAi(tg, getPrompt(task ? task.value : 'explain')); } }, icon('sparkle', 16), tg.name); });
    btns.push(h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { App.copy(getPrompt(task ? task.value : 'explain')); } }, icon('copy', 16), t('copyPrompt')));
    return { task: task, row: h('div', { class: 'row wrap' }, btns) };
  }
  App.aiBar = function (l) {
    var ser = App.db.series.filter(function (s) { return s.id === l.series; })[0];
    var ctl = aiControls(function (taskId) { return C.buildAiPrompt(l, taskId, 6000, ser ? App.loc(ser) : ''); }, true);
    return h('section', { class: 'card ai-bar' }, h('h2', null, icon('sparkle', 20), ' ', t('askAi')),
      h('label', { class: 'fld' }, h('span', null, t('aiTask')), ctl.task), h('div', null, h('small', { class: 'muted' }, t('openIn') + ':')), ctl.row,
      h('p', { class: 'muted small' }, t('aiNote')));
  };

  /* ---------- #/ai : study helper, tools, prompt library ---------- */
  App.route(/^\/ai$/, function () {
    var root = h('div', { class: 'page' }), lecs = App.publishedLectures().filter(App.hasAccess);
    root.appendChild(h('h1', null, t('aiTools')));
    root.appendChild(h('div', { class: 'card tint' }, icon('alert', 18), ' ', t('aiNote')));

    var sel = h('select', { 'aria-label': t('chooseLecture') }, lecs.map(function (l) { return h('option', { value: l.id }, App.loc(l)); }));
    var preview = h('textarea', { rows: 9, readonly: true, 'aria-label': 'Prompt' });
    var ctl;
    function lec() { return lecs.filter(function (l) { return l.id === sel.value; })[0]; }
    function prompt(taskId) { var l = lec(); if (!l) return ''; var ser = App.db.series.filter(function (s) { return s.id === l.series; })[0]; return C.buildAiPrompt(l, taskId, 6000, ser ? App.loc(ser) : ''); }
    ctl = aiControls(prompt, true);
    function refresh() { preview.value = prompt(ctl.task.value); }
    sel.addEventListener('change', refresh); ctl.task.addEventListener('change', refresh);
    root.appendChild(h('section', { class: 'card form' }, h('h2', null, icon('sparkle', 20), ' ', t('studyHelper')),
      h('div', { class: 'fields' }, h('label', { class: 'fld' }, h('span', null, t('chooseLecture')), sel), h('label', { class: 'fld' }, h('span', null, t('aiTask')), ctl.task)),
      preview, h('div', null, h('small', { class: 'muted' }, t('openIn') + ':')), ctl.row));
    refresh();

    root.appendChild(App.ui.head(t('aiToolsList')));
    root.appendChild(h('div', { class: 'grid3' }, App.db.aitools.map(function (a) {
      return h('div', { class: 'card hub-card' }, icon('sparkle', 26), h('h3', null, a.name), h('p', { class: 'muted' }, a.note || ''), h('a', { class: 'btn primary sm', href: a.url, target: '_blank', rel: 'noopener' }, icon('ext', 16), t('openLink')));
    })));
    root.appendChild(h('div', { class: 'tipbox' }, h('b', null, 'QUICK TIP'), ' To chat with a PDF or slide deck, upload it to NotebookLM (or attach it in ChatGPT, Claude or Gemini) and then ask your questions about that file.'));

    root.appendChild(App.ui.head(t('promptLibrary')));
    root.appendChild(h('div', { class: 'card' }, App.db.prompts.map(function (p) {
      return h('details', null, h('summary', null, p.title), h('p', { class: 'prompt-text' }, p.text), h('div', { class: 'row wrap' },
        h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { App.copy(p.text); } }, icon('copy', 16), t('copyPrompt')),
        TARGETS.filter(function (x) { return x.prefill; }).slice(0, 2).map(function (tg) { return h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { App.sendToAi(tg, p.text); } }, icon('sparkle', 16), tg.name); })));
    })));
    return root;
  });
})();
