/* ==========================================================================
   Views: Home, Lectures, Lecture player, Search, Live, Resources, Ask, About
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, icon = App.icon;
  var U = App.ui = {};

  /* ---------- shared pieces ---------- */
  U.badge = function (txt, cls) { return h('span', { class: 'badge ' + (cls || '') }, txt); };
  U.head = function (title, href, label) {
    return h('div', { class: 'sec-head' }, h('h2', null, title), href ? h('a', { class: 'link', href: href }, label || t('seeAll'), icon('chevr', 16)) : null);
  };
  U.seriesOf = function (id) { return App.db.series.filter(function (s) { return s.id === id; })[0]; };
  U.lecTopic = function (l) { var s = U.seriesOf(l.series); return (s && s.topic) || l.quizTopic || 'copd'; };
  U.prog = function (l) { return App.user.progress[l.id] || {}; };
  U.typeIcon = function (type) { return { video: 'play', infographic: 'image', slides: 'file', audio: 'mic' }[type] || 'book'; };
  /* ---------- covers: every lecture gets a designed cover (topic colour, title, icon) unless a picture was added ---------- */
  function seedOf(s) { var n = 7; s = String(s || ''); for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) >>> 0; return n; }
  function artSvg(sd) {
    var p = sd % 4, g = '';
    if (p === 0) { [46, 78, 112, 150].forEach(function (r) { g += '<circle cx="268" cy="38" r="' + r + '"/>'; }); }
    else if (p === 1) { for (var i = 0; i < 10; i++) g += '<path d="M' + (i * 46 - 60) + ' 200L' + (i * 46 + 100) + ' -20" stroke-width="14" stroke-opacity=".07"/>'; }
    else if (p === 2) { for (var x = 196; x < 316; x += 16) for (var y = 14; y < 170; y += 16) g += '<circle cx="' + x + '" cy="' + y + '" r="2.3" fill="#fff" fill-opacity=".2" stroke="none"/>'; }
    else { [0, 22, 44].forEach(function (o, k) { g += '<path d="M0 ' + (96 + o) + 'C60 ' + (66 + o) + ' 100 ' + (126 + o) + ' 160 ' + (96 + o) + 'S260 ' + (66 + o) + ' 320 ' + (96 + o) + '" stroke-opacity="' + (0.16 - k * 0.04) + '"/>'; }); }
    return '<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2">' + g + '</g></svg>';
  }
  U.coverArt = function (l, tp, locked) {
    var title = (App.loc(l) || '').trim(), n = title.length, sz = n > 70 ? 'xs' : n > 46 ? 's' : n > 28 ? 'm' : 'l';
    var art = h('div', { class: 'cov-art' }); art.innerHTML = artSvg(seedOf(l.id || l.title_en));
    return h('div', { class: 'cov' }, art,
      locked ? null : (l.type === 'video' ? h('div', { class: 'cov-play' }, icon('play', 22)) : h('div', { class: 'cov-wm' }, icon(App.TOPIC_ICON[tp] || 'lungs', 120))),
      h('div', { class: 'cov-text' }, h('span', { class: 'cov-tag' }, App.topicName(tp)), h('div', { class: 'cov-title ' + sz }, title || '…')),
      h('div', { class: 'cov-brand' }, 'Dr.', h('b', null, 'Share'), h('i', null, '.')));
  };
  U.thumb = function (l) {
    var tp = U.lecTopic(l), hue = App.TOPIC_HUE[tp] || 190, sd = seedOf(l.id || l.title_en);
    var th = h('div', { class: 'thumb' });
    var prem = App.isPremium && App.isPremium(l), locked = prem && !App.hasAccess(l), pic = l.cover || l.infographic;
    if (!locked && pic) { th.style.background = 'linear-gradient(135deg, hsl(' + hue + ' 55% 26%), hsl(' + (hue + 24) + ' 65% 15%))'; th.appendChild(h('img', { src: pic, alt: '', loading: 'lazy' })); }
    else {
      th.classList.add('cover-auto'); if (locked) th.classList.add('locked');
      th.style.background = 'radial-gradient(circle at 86% 12%, hsla(' + (hue + 12) + ',90%,66%,.38), transparent 58%), linear-gradient(' + (118 + sd % 5 * 11) + 'deg, hsl(' + hue + ' 70% 32%) 0%, hsl(' + (hue + 28) + ' 76% 20%) 62%, hsl(' + (hue + 46) + ' 70% 14%) 100%)';
      th.appendChild(U.coverArt(l, tp, locked));
      th.appendChild(locked ? h('div', { class: 'thumb-ic lock-ic' }, icon('lock', 40)) : h('div', { class: 'thumb-ic cov-small' }, icon(l.type === 'video' ? 'play' : (App.TOPIC_ICON[tp] || 'lungs'), 40)));
    }
    if (prem) th.appendChild(h('span', { class: 'lock-flag' }, icon(locked ? 'lock' : 'check', 12), t('premium')));
    th.appendChild(h('span', { class: 'chip-type' }, icon(U.typeIcon(l.type), 14), t(l.type === 'video' ? 'video' : l.type === 'infographic' ? 'infographic' : l.type === 'slides' ? 'slides' : 'audio')));
    if (l.min) th.appendChild(h('span', { class: 'dur' }, (l.min % 1 ? l.min.toFixed(1) : l.min) + ' ' + t('minutes')));
    if (U.prog(l).done) th.appendChild(h('span', { class: 'done-tick', title: t('done') }, icon('check', 14)));
    if (l.status === 'draft') th.appendChild(h('span', { class: 'draft-flag' }, t('draft')));
    return th;
  };  U.lectureCard = function (l) {
    return h('a', { class: 'lec-card', href: '#/lecture/' + l.id },
      U.thumb(l),
      h('div', { class: 'lec-body' },
        h('div', { class: 'meta' }, App.topicName(U.lecTopic(l)), ' · ', App.levelName(l.level)),
        h('h3', null, App.loc(l)),
        h('p', { class: 'muted clamp2' }, l.summary || '')));
  };
  U.seriesProgress = function (s) {
    var ls = App.publishedLectures().filter(function (l) { return l.series === s.id; });
    var done = ls.filter(function (l) { return U.prog(l).done; }).length;
    return { total: ls.length, done: done, pct: ls.length ? Math.round(done / ls.length * 100) : 0 };
  };
  U.seriesCard = function (s) {
    var p = U.seriesProgress(s), hue = App.TOPIC_HUE[s.topic] || 190;
    return h('a', { class: 'series-card', href: '#/lectures?series=' + s.id, style: { '--hue': hue } },
      h('div', { class: 'series-ic' }, icon(App.TOPIC_ICON[s.topic] || 'lungs', 26)),
      h('div', { class: 'series-body' },
        h('h3', null, App.loc(s)),
        h('p', { class: 'muted clamp2' }, s.blurb || ''),
        p.total ? h('div', null, h('div', { class: 'bar' }, h('i', { style: { width: p.pct + '%' } })), h('small', { class: 'muted' }, p.done + '/' + p.total + ' ' + t('lecturesCount')))
          : U.badge(t('comingSoon'), 'soft')));
  };
  U.verify = function (status) { return status === 'verify' ? U.badge(t('verifyBadge'), 'warn') : null; };
  U.countdown = function (iso) {
    var el = h('span', { class: 'cd' }), end = new Date(iso).getTime();
    function tick() {
      var d = end - Date.now();
      if (d <= 0) { el.textContent = d > -3600e3 ? t('live2') : ''; return; }
      var s = Math.floor(d / 1000), days = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
      el.textContent = (days ? days + 'd ' : '') + ('0' + hh).slice(-2) + ':' + ('0' + mm).slice(-2) + ':' + ('0' + ss).slice(-2);
    }
    tick(); var id = setInterval(tick, 1000); App.onLeave(function () { clearInterval(id); });
    return el;
  };
  U.ics = function (ev) {
    function z(d) { return new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    var s = App.db.settings, end = new Date(new Date(ev.at).getTime() + 3600e3);
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dr.Share//Lecture Hub//EN', 'BEGIN:VEVENT', 'UID:' + ev.id + '@lecture-hub', 'DTSTAMP:' + z(new Date()), 'DTSTART:' + z(ev.at), 'DTEND:' + z(end),
      'SUMMARY:' + ev.title.replace(/[,;]/g, ' '), 'DESCRIPTION:' + ((ev.platform || '') + ' — ' + (s.hostName || '')).replace(/[,;]/g, ' '), ev.link ? 'URL:' + ev.link : '', 'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Live session starts in 30 minutes', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean);
    App.download('live-session.ics', lines.join('\r\n'), 'text/calendar');
  };
  /* host photo and association logo: values set in Admin → Settings win, otherwise the files shipped in media/ */
  U.avatar = function (size) {
    var s = App.db.settings, src = s.photo || 'media/host.jpg';
    return h('div', { class: 'avatar', style: { width: size + 'px', height: size + 'px' } },
      h('img', { src: src, alt: s.hostName, onerror: function () { this.replaceWith(icon('lungs', Math.round(size * 0.5))); } }));
  };
  /* the host's own Dr.Share logo (the Lecture Hub logo: lungs, graduation cap and open book), shown under the name on Home and About */
  U.logoBadge = function () {
    var s = App.db.settings, name = s.channel || 'Dr.Share', dot = name.indexOf('.');
    return h('div', { class: 'logo-badge' }, h('span', { class: 'logo-chip big' }, h('img', { src: 'media/logo.png', alt: '', width: 66, height: 44 })),
      h('span', { class: 'wm' }, dot > 0 ? [name.slice(0, dot + 1), h('b', null, name.slice(dot + 1)), h('i', null, '.')] : name));
  };
  U.dailyQuestion = function () {
    var qs = App.db.questions; if (!qs.length) return null;
    var day = Math.floor(Date.now() / 864e5), q = qs[day % qs.length];
    return q;
  };
  U.share = function (title, url) {
    if (navigator.share) navigator.share({ title: title, url: url }).catch(function () {});
    else App.copy(url);
  };

  /* ---------- HOME ---------- */
  App.route(/^\/(home)?$/, function () {
    var s = App.db.settings, lecs = App.publishedLectures(), root = h('div', { class: 'page' });
    // hero
    root.appendChild(h('section', { class: 'hero' },
      h('div', { class: 'hero-text' },
        h('p', { class: 'eyebrow' }, s.channel, ' · ', t('hostRole')),
        h('h1', null, s.appName),
        App.bookName() ? h('p', { class: 'hero-book' }, icon('book', 16), h('span', null, App.bookName())) : null,
        h('p', { class: 'lead' }, s.tagline),
        h('div', { class: 'row wrap' },
          h('a', { class: 'btn accent lg', href: '#/lectures' }, icon('play', 18), t('startLearning')),
          h('a', { class: 'btn ghost-light lg', href: '#/live' }, icon('radio', 18), t('joinLive')))),
      h('div', { class: 'hero-host' }, U.avatar(120),
        h('div', { class: 'nameplate' }, h('strong', null, s.hostName), h('span', null, t('hostRole')), U.logoBadge()))));

    // continue + daily question
    var cont = null, last = lecs.filter(function (l) { return l.id === App.user.lastLecture; })[0];
    if (last) {
      var pr = U.prog(last), pct = pr.pos && last.min ? Math.min(100, Math.round(pr.pos / (last.min * 60) * 100)) : 0;
      cont = h('div', { class: 'card' }, h('h3', null, t('continue')),
        h('a', { class: 'continue', href: '#/lecture/' + last.id }, U.thumb(last), h('div', null, h('strong', null, App.loc(last)), h('div', { class: 'bar' }, h('i', { style: { width: pct + '%' } })), h('small', { class: 'muted' }, pr.pos ? t('resumeFrom') + ' ' + App.fmtTime(pr.pos) : ''))));
    } else if (lecs.length) {
      var first = lecs[0];
      cont = h('div', { class: 'card' }, h('h3', null, t('startLearning')), h('a', { class: 'continue', href: '#/lecture/' + first.id }, U.thumb(first), h('div', null, h('strong', null, App.loc(first)), h('p', { class: 'muted clamp2' }, first.summary))));
    }
    var dq = U.dailyQuestion(), dqCard = null;
    if (dq) {
      var saved = App.user.daily && App.user.daily.date === App.today() && App.user.daily.qid === dq.id ? App.user.daily : null, fb = h('div', { class: 'fb' });
      var optsEl = h('div', { class: 'opts' });
      var showFb = function (ch) {
        Array.prototype.forEach.call(optsEl.children, function (b, i) { b.disabled = true; b.classList.toggle('right', i === dq.a); b.classList.toggle('wrong', i === ch && ch !== dq.a); });
        fb.replaceChildren(h('strong', { class: ch === dq.a ? 'ok' : 'bad' }, ch === dq.a ? t('correct') : t('wrong')), ' ', dq.why);
      };
      dq.o.forEach(function (o, i) {
        optsEl.appendChild(h('button', { class: 'opt', onclick: function () {
          App.user.daily = { date: App.today(), qid: dq.id, ch: i };
          var st = App.user.qStats[dq.id] || (App.user.qStats[dq.id] = { seen: 0, ok: 0 }); st.seen++; if (i === dq.a) st.ok++;
          App.touch(); App.saveUser(); showFb(i);
        } }, h('b', null, 'ABCDE'[i]), h('span', null, o)));
      });
      dqCard = h('div', { class: 'card', id: 'daily' }, h('div', { class: 'row between' }, h('h3', null, t('dailyQ')), U.badge(App.topicName(dq.topic), 'soft')), h('p', { class: 'q' }, dq.q), optsEl, fb);
      if (saved) showFb(saved.ch);
    }
    root.appendChild(h('div', { class: 'grid2' }, cont, dqCard));

    // upcoming live
    var now = Date.now(), lives = App.db.live.filter(function (x) { return x.status !== 'draft'; }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    var nextLive = lives.filter(function (x) { return new Date(x.at).getTime() > now - 3600e3; })[0];
    if (nextLive) root.appendChild(h('div', { class: 'card live-strip' }, icon('radio', 26, 'pulse-ic'), h('div', { class: 'grow' }, h('small', { class: 'muted' }, t('upcoming')), h('h3', null, nextLive.title), h('div', { class: 'muted' }, App.fmtDate(nextLive.at) + ' · ' + new Date(nextLive.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + nextLive.platform)), h('div', { class: 'cd-wrap' }, h('small', { class: 'muted' }, t('startsIn')), U.countdown(nextLive.at)), h('a', { class: 'btn primary', href: '#/live' }, t('join'))));

    // new lectures
    var newest = lecs.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 8);
    var shelf = h('div', { class: 'shelf', tabindex: '0' }, newest.map(U.lectureCard));
    function nudge(d) { shelf.scrollBy({ left: d * Math.max(260, shelf.clientWidth * 0.8), behavior: 'smooth' }); }
    root.appendChild(h('div', { class: 'sec-head' }, h('h2', null, t('newLectures')), h('div', { class: 'row' },
      h('button', { class: 'shelf-btn prev', type: 'button', 'aria-label': t('back'), onclick: function () { nudge(-1); } }, icon('chevr', 18)),
      h('button', { class: 'shelf-btn', type: 'button', 'aria-label': t('next'), onclick: function () { nudge(1); } }, icon('chevr', 18)),
      h('a', { class: 'link', href: '#/lectures' }, t('seeAll'), icon('chevr', 16)))));
    root.appendChild(shelf);

    // featured series
    var ser = App.db.series.filter(function (x) { return U.seriesProgress(x).total; }).slice(0, 4);
    root.appendChild(U.head(t('featured'), '#/lectures'));
    root.appendChild(h('div', { class: 'grid2' }, ser.map(U.seriesCard)));

    // tools shortcut
    root.appendChild(U.head(t('tools'), '#/tools'));
    root.appendChild(h('div', { class: 'tool-chips' }, App.toolList().slice(0, 4).map(function (tl) {
      return h('a', { class: 'tool-chip', href: '#/tool/' + tl.id }, icon(tl.icon, 22), h('span', null, tl.name()));
    })));
    root.appendChild(h('p', { class: 'muted small center' }, t('sampleNotice')));
    return root;
  });

  /* ---------- LECTURE LIBRARY ---------- */
  App.route(/^\/lectures$/, function (m, q) {
    var lecs = App.publishedLectures(), root = h('div', { class: 'page' });
    root.appendChild(h('h1', null, t('lectures')));
    var topics = []; App.db.series.forEach(function (s) { if (lecs.some(function (l) { return l.series === s.id; }) && topics.indexOf(s.topic) < 0) topics.push(s.topic); });
    function go(patch) { var n = Object.assign({}, q, patch), qs = []; for (var k in n) if (n[k]) qs.push(k + '=' + encodeURIComponent(n[k])); App.go('/lectures' + (qs.length ? '?' + qs.join('&') : '')); }
    root.appendChild(h('div', { class: 'row wrap filters' },
      h('div', { class: 'chips' }, h('button', { class: 'chip' + (!q.topic ? ' on' : ''), onclick: function () { go({ topic: '', series: '' }); } }, t('all')),
        topics.map(function (tp) { return h('button', { class: 'chip' + (q.topic === tp ? ' on' : ''), onclick: function () { go({ topic: tp, series: '' }); } }, App.topicName(tp)); })),
      h('div', { class: 'row wrap' },
        h('select', { 'aria-label': t('level'), value: q.level || '', onchange: function (e) { go({ level: e.target.value }); } }, h('option', { value: '' }, t('level') + ': ' + t('all')), ['student', 'resident', 'gp'].map(function (x) { return h('option', { value: x }, App.levelName(x)); })),
        h('select', { 'aria-label': t('type'), value: q.type || '', onchange: function (e) { go({ type: e.target.value }); } }, h('option', { value: '' }, t('type') + ': ' + t('all')), ['video', 'infographic', 'slides', 'audio'].map(function (x) { return h('option', { value: x }, t(x === 'video' ? 'video' : x === 'infographic' ? 'infographic' : x === 'slides' ? 'slides' : 'audio')); })),
        h('input', { type: 'search', placeholder: t('search'), value: q.q || '', 'aria-label': t('search'), onchange: function (e) { go({ q: e.target.value.trim() }); } }))));
    var list = lecs.filter(function (l) {
      var s = U.seriesOf(l.series);
      if (q.series && l.series !== q.series) return false;
      if (q.topic && (!s || s.topic !== q.topic)) return false;
      if (q.level && l.level !== q.level) return false;
      if (q.type && l.type !== q.type) return false;
      if (q.q && App.searchText(l).toLowerCase().indexOf(q.q.toLowerCase()) < 0) return false;
      return true;
    });
    if (!q.series && !q.topic && !q.level && !q.type && !q.q) {
      root.appendChild(U.head(t('featured')));
      root.appendChild(h('div', { class: 'grid3' }, App.db.series.map(U.seriesCard)));
      root.appendChild(U.head(t('lectures')));
    } else if (q.series) {
      var sr = U.seriesOf(q.series); if (sr) root.appendChild(h('div', { class: 'card tint' }, h('h2', null, App.loc(sr)), h('p', { class: 'muted' }, sr.blurb)));
    }
    root.appendChild(list.length ? h('div', { class: 'grid3' }, list.map(U.lectureCard)) : h('div', { class: 'card center muted' }, t('noResults')));
    return root;
  });

  /* ---------- LECTURE PAGE ---------- */
  function parseVTT(txt) {
    var cues = [];
    (txt || '').replace(/\r/g, '').split(/\n\n+/).forEach(function (b) {
      var lines = b.split('\n'), i = 0; while (i < lines.length && lines[i].indexOf('-->') < 0) i++;
      if (i >= lines.length) return;
      var m = lines[i].match(/(\d+):(\d+):(\d+)[.,](\d+)\s*-->/); if (!m) return;
      cues.push({ t: (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000, text: lines.slice(i + 1).join(' ') });
    });
    return cues;
  }
  function ytId(u) { var m = String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : null; }

  App.route(/^\/lecture\/([\w-]+)$/, function (m) {
    var l = App.db.lectures.filter(function (x) { return x.id === m[1]; })[0];
    if (!l) return h('div', { class: 'card center' }, h('h2', null, t('noResults')), h('a', { class: 'btn primary', href: '#/lectures' }, t('lectures')));
    var ser = U.seriesOf(l.series), root = h('div', { class: 'page' });
    if (!App.hasAccess(l)) return App.lockedLecture(l, ser);   // premium and not unlocked: nothing of the content is rendered
    App.user.views[l.id] = (App.user.views[l.id] || 0) + 1; App.user.lastLecture = l.id; App.saveUser();
    var pr = App.user.progress[l.id] || (App.user.progress[l.id] = {});
    var video = null, seek = function () {}, cues = [], cueEls = [];
    var v = l.video || { kind: 'none' };

    /* player */
    var stage = h('div', { class: 'player' });
    if (v.kind === 'file' || v.kind === 'url') {
      video = h('video', { controls: true, playsinline: true, preload: 'metadata' });
      App.setSrc(video, 'src', v.src);
      var capText = l.vtt || (l.captions && window['CAPTIONS_' + l.captions]);
      if (capText) {
        var url = URL.createObjectURL(new Blob([capText], { type: 'text/vtt' })); App.onLeave(function () { URL.revokeObjectURL(url); });
        video.appendChild(h('track', { kind: 'captions', label: 'English', srclang: 'en', src: url, default: true }));
        cues = parseVTT(capText);
      }
      video.addEventListener('loadedmetadata', function () { if (pr.pos > 5 && pr.pos < video.duration - 5 && !pr.done) video.currentTime = pr.pos; });
      var lastSave = 0;
      video.addEventListener('timeupdate', function () {
        var now = Date.now();
        if (now - lastSave > 4000) { lastSave = now; pr.pos = Math.floor(video.currentTime); App.saveUser(); }
        if (video.duration && video.currentTime / video.duration > 0.92 && !pr.done) complete(true);
        if (cueEls.length) highlight(video.currentTime);
      });
      video.addEventListener('pause', function () { pr.pos = Math.floor(video.currentTime); App.saveUser(); });
      video.addEventListener('play', function () { App.touch(); });
      video.addEventListener('ended', function () { complete(true); });
      video.addEventListener('error', function () { stage.appendChild(h('div', { class: 'player-msg' }, icon('alert', 22), ' Video file not found: ' + v.src + '. Add it in Admin → Lectures.')); });
      seek = function (sec) { video.currentTime = sec; video.play().catch(function () {}); };
      stage.appendChild(video);
      App.onLeave(function () { try { video.pause(); } catch (e) {} });
    } else if (v.kind === 'youtube' && ytId(v.src)) {
      var ifr = h('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + ytId(v.src), title: App.loc(l), allow: 'accelerometer; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, loading: 'lazy' });
      seek = function (sec) { ifr.src = 'https://www.youtube-nocookie.com/embed/' + ytId(v.src) + '?start=' + Math.floor(sec) + '&autoplay=1'; };
      stage.appendChild(ifr);
    } else if (v.kind === 'facebook' && v.src) {
      stage.appendChild(h('iframe', { src: 'https://www.facebook.com/plugins/video.php?show_text=false&width=560&href=' + encodeURIComponent(v.src), title: App.loc(l), allow: 'encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, loading: 'lazy' }));
    } else if (v.kind === 'vimeo' && /vimeo\.com\/(\d+)/.test(v.src)) {
      stage.appendChild(h('iframe', { src: 'https://player.vimeo.com/video/' + v.src.match(/vimeo\.com\/(\d+)/)[1], title: App.loc(l), allow: 'fullscreen; picture-in-picture', allowfullscreen: true, loading: 'lazy' }));
    } else if (l.infographic && l.type !== 'video') {
      stage.className = 'player img'; stage.appendChild(h('img', { src: l.infographic, alt: App.loc(l), onclick: function () { App.zoom(l.infographic, App.loc(l)); } }));
    } else {
      stage.className = 'player empty';
      stage.appendChild(h('div', { class: 'player-msg' }, icon('lungs', 40), h('strong', null, t('comingSoon')), h('span', { class: 'muted' }, '[paste link] — add the video in Admin → Lectures')));
    }
    var ctl = null;
    if (video) {
      ctl = h('div', { class: 'row wrap player-ctl' },
        h('label', { class: 'inline' }, h('span', null, 'Speed'), h('select', { onchange: function (e) { video.playbackRate = +e.target.value; } }, [0.75, 1, 1.25, 1.5, 2].map(function (s) { return h('option', { value: s, selected: s === 1 }, s + '×'); }))),
        document.pictureInPictureEnabled ? h('button', { class: 'btn ghost sm', onclick: function () { (document.pictureInPictureElement ? document.exitPictureInPicture() : video.requestPictureInPicture()).catch(function () {}); } }, 'PiP') : null,
        cues.length ? h('span', { class: 'muted small' }, 'CC: English') : h('span', { class: 'muted small' }, 'Captions: not added yet'));
    }

    /* actions */
    var doneBtn = h('button', { class: 'btn ' + (pr.done ? 'ok' : 'primary'), onclick: function () { complete(!pr.done); } });
    var bmBtn = h('button', { class: 'btn ghost', onclick: function () {
      var i = App.user.bookmarks.indexOf(l.id); if (i >= 0) App.user.bookmarks.splice(i, 1); else App.user.bookmarks.push(l.id); App.saveUser(); paintBtns();
    } });
    function paintBtns() {
      doneBtn.replaceChildren(icon('check', 18), pr.done ? t('done') : t('markDone')); doneBtn.className = 'btn ' + (pr.done ? 'ok' : 'primary');
      var on = App.user.bookmarks.indexOf(l.id) >= 0; bmBtn.replaceChildren(icon('bookmark', 18), on ? t('saved') : t('bookmark')); bmBtn.className = 'btn ' + (on ? 'accent' : 'ghost');
    }
    function complete(flag) {
      var was = pr.done; pr.done = flag; pr.t = Date.now(); App.saveUser(); paintBtns();
      if (flag && !was) {
        App.touch(); App.toast(t('done') + ' ✓', 'ok');
        if (ser) { var sp = U.seriesProgress(ser); if (sp.total && sp.done === sp.total) App.toast(t('getCert') + ' → ' + t('me'), 'ok'); }
      }
    }
    paintBtns();

    /* header */
    root.appendChild(h('nav', { class: 'crumbs' }, h('a', { href: '#/lectures' }, t('lectures')), icon('chevr', 14), ser ? h('a', { href: '#/lectures?series=' + ser.id }, App.loc(ser)) : null));
    var grid = h('div', { class: 'lec-grid' }), main = h('div', { class: 'main' }), side = h('aside', { class: 'side' });
    main.appendChild(stage); if (ctl) main.appendChild(ctl);
    main.appendChild(h('div', { class: 'lec-title' },
      h('div', { class: 'row wrap' }, U.badge(App.topicName(U.lecTopic(l)), 'soft'), U.badge(App.levelName(l.level)), U.badge(l.lang || 'EN'), l.min ? U.badge(l.min + ' ' + t('minutes')) : null, l.status === 'draft' ? U.badge(t('draft'), 'warn') : null),
      h('h1', null, App.loc(l)), h('p', { class: 'lead2' }, l.summary || '')));
    main.appendChild(h('div', { class: 'row wrap' }, doneBtn, bmBtn,
      h('button', { class: 'btn ghost', onclick: function () { U.share(App.loc(l), location.href); } }, icon('share', 18), t('share')),
      h('button', { class: 'btn ghost', onclick: function () {
        var n = App.user.notes[l.id] || '';
        App.download((l.id) + '-notes.txt', App.loc(l) + '\n' + (ser ? App.loc(ser) : '') + '\n\n' + t('keyPoints') + ':\n' + (l.keyPoints || []).map(function (k, i) { return (i + 1) + '. ' + k; }).join('\n') + '\n\n' + t('references') + ':\n' + (l.refs || []).join('\n') + '\n\n' + t('notes') + ':\n' + n + '\n\n' + t('disclaimer'));
      } }, icon('download', 18), t('download'))));

    if ((l.keyPoints || []).length) main.appendChild(h('section', { class: 'card keypoints' }, h('h2', null, t('keyPoints')), h('ol', null, l.keyPoints.map(function (k) { return h('li', null, k); })), h('div', { class: 'tipbox' }, h('b', null, 'QUICK TIP'), ' ', t('disclaimer'))));
    if (l.infographic && (v.kind !== 'none' || l.type === 'video')) main.appendChild(h('section', { class: 'card' }, h('h2', null, t('infographic')), h('img', { class: 'infog', src: l.infographic, alt: App.loc(l), loading: 'lazy', onclick: function () { App.zoom(l.infographic, App.loc(l)); } })));
    if (l.slides) main.appendChild(h('section', { class: 'card row between' }, h('div', null, h('h2', null, t('slides')), h('p', { class: 'muted' }, App.srcName(l.slides))), App.fileActions({ kind: 'auto', title: App.srcName(l.slides), src: l.slides })));
    var lz = l.quizId ? App.db.quizzes.filter(function (z) { return z.id === l.quizId && z.status !== 'draft'; })[0] : null;
    if (lz) {
      var zc = App.db.questions.filter(function (x) { return x.quiz === lz.id; }).length;
      main.appendChild(h('section', { class: 'card' }, h('h2', null, icon('target', 20), ' ', t('lectureQuiz')), h('p', { class: 'muted' }, App.loc(lz) + ' · ' + zc + ' ' + t('questionsCount') + ' · ' + t('passMark') + ' ' + (lz.pass || 70) + '%'),
        h('div', { class: 'row wrap' }, h('a', { class: 'btn accent', href: '#/quiz?quiz=' + lz.id + '&go=1' }, icon('target', 18), t('takeQuiz')), h('a', { class: 'btn ghost', href: '#/quiz?quiz=' + lz.id + '&mode=exam&go=1' }, icon('clock', 18), t('examMode')))));
    } else if (l.quizTopic) main.appendChild(h('section', { class: 'card row between' }, h('div', null, h('h2', null, t('quickQuiz')), h('p', { class: 'muted' }, '5 · ' + App.topicName(l.quizTopic))), h('a', { class: 'btn accent', href: '#/quiz?topic=' + l.quizTopic + '&n=5&go=1' }, icon('target', 18), t('start'))));
    if ((l.attachments || []).length) main.appendChild(App.attachmentsCard(l));
    main.appendChild(App.aiBar(l));
    var notes = h('textarea', { rows: 5, placeholder: t('notes') + '…', 'aria-label': t('notes') }); notes.value = App.user.notes[l.id] || '';
    var nt; notes.addEventListener('input', function () { clearTimeout(nt); nt = setTimeout(function () { App.user.notes[l.id] = notes.value; App.saveUser(); }, 400); });
    main.appendChild(h('section', { class: 'card' }, h('h2', null, t('notes')), notes));
    if ((l.refs || []).length) main.appendChild(h('section', { class: 'card' }, h('h2', null, t('references')), h('ul', { class: 'refs' }, l.refs.map(function (r) { return h('li', null, r); }))));
    var rel = (l.related || []).map(function (id) { return App.db.lectures.filter(function (x) { return x.id === id && (x.status !== 'draft' || App.isAdmin()); })[0]; }).filter(Boolean);
    if (rel.length) { main.appendChild(U.head(t('related'))); main.appendChild(h('div', { class: 'grid2' }, rel.map(U.lectureCard))); }

    /* side: chapters + transcript */
    var chs = (l.chapters || []);
    side.appendChild(h('section', { class: 'card' }, h('h3', null, t('chapters')),
      chs.length ? h('ul', { class: 'chapters' }, chs.map(function (c) { return h('li', null, h('button', { onclick: function () { seek(c.t); }, disabled: v.kind !== 'file' && v.kind !== 'url' && v.kind !== 'youtube' }, h('time', null, App.fmtTime(c.t)), h('span', null, c.label))); })) : h('p', { class: 'muted' }, t('chaptersEmpty'))));
    if (cues.length) {
      var tl = h('div', { class: 'tr-list' });
      cues.forEach(function (c, i) { var b = h('button', { class: 'cue', onclick: function () { seek(c.t); } }, h('time', null, App.fmtTime(c.t)), h('span', null, c.text)); cueEls.push(b); tl.appendChild(b); });
      var srch = h('input', { type: 'search', placeholder: t('search'), 'aria-label': t('transcript'), oninput: function (e) { var q = e.target.value.toLowerCase(); cueEls.forEach(function (b, i) { b.hidden = q && cues[i].text.toLowerCase().indexOf(q) < 0; }); } });
      side.appendChild(h('section', { class: 'card' }, h('h3', null, t('transcript')), srch, tl));
    }
    var activeCue = -1;
    function highlight(time) {
      var idx = -1; for (var i = 0; i < cues.length; i++) { if (cues[i].t <= time) idx = i; else break; }
      if (idx !== activeCue) { if (activeCue >= 0) cueEls[activeCue].classList.remove('on'); if (idx >= 0) { cueEls[idx].classList.add('on'); var par = cueEls[idx].parentNode, top = cueEls[idx].offsetTop - par.offsetTop; if (par.scrollHeight > par.clientHeight) par.scrollTop = Math.max(0, top - 60); } activeCue = idx; }
    }
    grid.appendChild(main); grid.appendChild(side); root.appendChild(grid);
    return root;
  });

  /* ---------- SEARCH ---------- */
  App.route(/^\/search$/, function (m, q) {
    var s = (q.q || '').toLowerCase(), root = h('div', { class: 'page' });
    root.appendChild(h('h1', null, t('search')));
    root.appendChild(h('input', { type: 'search', class: 'big-search', value: q.q || '', placeholder: t('search'), onchange: function (e) { App.go('/search?q=' + encodeURIComponent(e.target.value)); } }));
    if (!s) return root;
    var lec = App.publishedLectures().filter(function (l) { return App.searchText(l).toLowerCase().indexOf(s) >= 0; });
    var qs = App.db.questions.filter(function (x) { return (x.q + ' ' + x.o.join(' ') + ' ' + x.why).toLowerCase().indexOf(s) >= 0; });
    var tools = App.toolList().filter(function (x) { return (x.name() + ' ' + x.desc()).toLowerCase().indexOf(s) >= 0; });
    var res = App.db.resources.filter(function (x) { return x.title.toLowerCase().indexOf(s) >= 0; });
    var fq = App.db.faq.filter(function (x) { return (x.q + x.a).toLowerCase().indexOf(s) >= 0; });
    if (!(lec.length + qs.length + tools.length + res.length + fq.length)) root.appendChild(h('div', { class: 'card center muted' }, t('noResults')));
    if (lec.length) { root.appendChild(U.head(t('lectures'))); root.appendChild(h('div', { class: 'grid3' }, lec.map(U.lectureCard))); }
    if (tools.length) { root.appendChild(U.head(t('tools'))); root.appendChild(h('div', { class: 'tool-chips' }, tools.map(function (tl) { return h('a', { class: 'tool-chip', href: '#/tool/' + tl.id }, icon(tl.icon, 22), h('span', null, tl.name())); }))); }
    if (qs.length) root.appendChild(h('div', { class: 'card' }, h('h3', null, t('quiz') + ' (' + qs.length + ')'), h('ul', { class: 'plain' }, qs.slice(0, 8).map(function (x) { return h('li', null, x.q); })), h('a', { class: 'btn accent', href: '#/quiz' }, t('start'))));
    if (res.length) { root.appendChild(U.head(t('resources'))); root.appendChild(h('div', { class: 'card' }, h('ul', { class: 'plain' }, res.map(function (x) { return h('li', null, h('a', { href: x.file }, x.title)); })))); }
    if (fq.length) root.appendChild(h('div', { class: 'card' }, h('h3', null, t('faq')), fq.map(function (x) { return h('p', null, h('b', null, x.q), h('br'), x.a); })));
    return root;
  });

  /* ---------- LIVE ---------- */
  App.route(/^\/live$/, function () {
    var root = h('div', { class: 'page' }), now = Date.now();
    root.appendChild(h('h1', null, t('live')));
    var lives = App.db.live.filter(function (x) { return x.status !== 'draft' || App.isAdmin(); }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    var up = lives.filter(function (x) { return new Date(x.at).getTime() > now - 3600e3; }), past = lives.filter(function (x) { return new Date(x.at).getTime() <= now - 3600e3; });
    root.appendChild(U.head(t('upcoming')));
    if (!up.length) root.appendChild(h('div', { class: 'card center muted' }, t('noResults')));
    up.forEach(function (ev) {
      var d = new Date(ev.at);
      root.appendChild(h('div', { class: 'card live-card' },
        h('div', { class: 'date-tile' }, h('b', null, d.getDate()), h('span', null, d.toLocaleDateString(App.locale(), { month: 'short' }))),
        h('div', { class: 'grow' }, h('h3', null, ev.title), h('p', { class: 'muted' }, d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + ev.platform), ev.note ? h('p', null, ev.note) : null,
          h('div', { class: 'row wrap' }, h('div', { class: 'cd-wrap' }, h('small', { class: 'muted' }, t('startsIn')), U.countdown(ev.at)),
            ev.link ? h('a', { class: 'btn accent', href: ev.link, target: '_blank', rel: 'noopener' }, icon('radio', 18), t('join')) : h('button', { class: 'btn ghost', disabled: true }, t('join') + ' — [paste link]'),
            h('button', { class: 'btn ghost', onclick: function () { U.ics(ev); } }, icon('cal', 18), t('addToCal'))))));
    });
    if (past.length) {
      root.appendChild(U.head(t('replay')));
      root.appendChild(h('div', { class: 'card' }, h('ul', { class: 'plain' }, past.reverse().map(function (ev) { return h('li', null, h('b', null, ev.title), ' — ', App.fmtDate(ev.at), ev.link ? h('span', null, ' · ', h('a', { href: ev.link, target: '_blank', rel: 'noopener' }, t('replay'))) : null); }))));
    }
    return root;
  });

  /* ---------- RESOURCES ---------- */
  App.route(/^\/resources$/, function (m, q) {
    var root = h('div', { class: 'page' }), kinds = ['infographic', 'slides', 'pdf', 'video', 'audio', 'file', 'link'];
    function kindLabel(k) { return { infographic: t('infographic'), slides: t('slides'), pdf: 'PDF', video: t('video'), audio: t('audio'), file: 'Files', link: 'Links' }[k] || k; }
    root.appendChild(h('h1', null, t('resources')));
    function go(p) { var n = Object.assign({}, q, p), qs = []; for (var k in n) if (n[k]) qs.push(k + '=' + encodeURIComponent(n[k])); App.go('/resources' + (qs.length ? '?' + qs.join('&') : '')); }
    root.appendChild(h('div', { class: 'row wrap filters' }, h('div', { class: 'chips' }, h('button', { class: 'chip' + (!q.kind ? ' on' : ''), onclick: function () { go({ kind: '' }); } }, t('all')), kinds.map(function (k) { return h('button', { class: 'chip' + (q.kind === k ? ' on' : ''), onclick: function () { go({ kind: k }); } }, kindLabel(k)); })),
      h('select', { 'aria-label': t('topic'), value: q.topic || '', onchange: function (e) { go({ topic: e.target.value }); } }, h('option', { value: '' }, t('topic') + ': ' + t('all')), Object.keys(window.TOPICS).map(function (k) { return h('option', { value: k }, App.topicName(k)); }))));
    var list = App.db.resources.filter(function (r) { return (!q.kind || r.kind === q.kind) && (!q.topic || r.topic === q.topic); });
    function resImg(r) { var im = h('img', { alt: r.title, loading: 'lazy' }); App.setSrc(im, 'src', r.file); im.addEventListener('click', function () { App.resolveSrc(r.file).then(function (u) { App.zoom(u, r.title); }); }); return im; }
    var grid = h('div', { class: 'grid3' });
    list.forEach(function (r) {
      if (r.premium && App.premiumOn() && !App.hasAllAccess()) {
        grid.appendChild(h('div', { class: 'card res-card' }, h('div', { class: 'res-ic' }, icon('lock', 34)), h('div', { class: 'meta' }, U.badge(t('premium'), 'gold')), h('h3', null, r.title), h('p', { class: 'muted small' }, t('needAllCode')), h('a', { class: 'btn accent sm', href: '#/unlock' }, icon('lock', 16), t('unlock'))));
        return;
      }
      var isImg = /\.(png|jpe?g|webp|gif|svg)$/i.test(r.file) || /^data:image/.test(r.file), abs = /^https?:/.test(r.file) ? r.file : new URL(r.file, location.href).href;
      grid.appendChild(h('div', { class: 'card res-card' },
        isImg ? resImg(r) : h('div', { class: 'res-ic' }, icon(App.fileIcon(window.CALC.fileKind(r.file, r.kind === 'infographic' || r.kind === 'slides' ? 'auto' : r.kind)), 34)),
        h('div', { class: 'meta' }, U.badge(App.topicName(r.topic), 'soft')),
        h('h3', null, r.title),
        h('div', { class: 'row wrap' },
          isImg ? (function () { var a = h('a', { class: 'btn primary sm', download: '', target: /^https?:/.test(r.file) ? '_blank' : null }, icon('download', 16), t('download')); App.setSrc(a, 'href', r.file); return a; })()
            : App.fileActions({ kind: r.kind === 'infographic' || r.kind === 'slides' ? 'auto' : r.kind, title: r.title, src: r.file }),
          /^idb:/.test(r.file) ? null : h('button', { class: 'btn ghost sm', onclick: function () { U.share(r.title, abs); } }, icon('share', 16), t('share'))),
        h('div', { class: 'row wrap share-row' },
          h('a', { class: 'link small', href: 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(abs), target: '_blank', rel: 'noopener' }, 'Facebook'),
          h('a', { class: 'link small', href: 'https://t.me/share/url?url=' + encodeURIComponent(abs) + '&text=' + encodeURIComponent(r.title), target: '_blank', rel: 'noopener' }, 'Telegram'),
          h('a', { class: 'link small', href: 'https://wa.me/?text=' + encodeURIComponent(r.title + ' ' + abs), target: '_blank', rel: 'noopener' }, 'WhatsApp'),
          h('button', { class: 'link small', onclick: function () { App.copy(abs); } }, t('copyResult')))));
    });
    root.appendChild(list.length ? grid : h('div', { class: 'card center muted' }, t('noResults')));
    return root;
  });

  /* ---------- ASK THE DOCTOR ---------- */
  App.route(/^\/ask$/, function () {
    var root = h('div', { class: 'page narrow' }), s = App.db.settings;
    root.appendChild(h('h1', null, t('ask')));
    root.appendChild(h('div', { class: 'card tint' }, icon('alert', 20), ' ', t('noPatientData')));
    var nm = h('input', { type: 'text', placeholder: t('yourName'), value: App.user.name || '' });
    var tp = h('select', null, Object.keys(window.TOPICS).map(function (k) { return h('option', { value: k }, App.topicName(k)); }));
    var q = h('textarea', { rows: 5, placeholder: t('askPlaceholder'), required: true });
    var chk = h('input', { type: 'checkbox', id: 'nopt' });
    var form = h('form', { class: 'card form', onsubmit: function (e) {
      e.preventDefault();
      if (!q.value.trim()) return;
      if (!chk.checked) { App.toast(t('noPatientData'), 'bad'); return; }
      App.db.inbox.push({ id: App.uid('q'), name: nm.value.trim(), topic: tp.value, q: q.value.trim(), date: new Date().toISOString(), answer: '', published: false });
      App.saveDb(); q.value = ''; App.toast(t('sent'), 'ok');
    } },
      h('label', null, t('yourName'), nm), h('label', null, t('topic'), tp), h('label', null, t('ask'), q),
      h('label', { class: 'check' }, chk, h('span', null, t('noPatientData'))),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn primary', type: 'submit' }, icon('send', 18), t('send')),
        s.email ? h('a', { class: 'btn ghost', href: 'mailto:' + s.email + '?subject=' + encodeURIComponent('Question for ' + s.hostName) }, 'Email') : null),
      h('p', { class: 'muted small' }, 'Questions are stored on this device until the app is connected to an online inbox (see Admin → Setup).'));
    root.appendChild(form);
    var faqs = App.db.faq;
    root.appendChild(U.head(t('faq')));
    root.appendChild(h('div', { class: 'card' }, faqs.map(function (f) { return h('details', null, h('summary', null, f.q), h('p', null, f.a)); })));
    return root;
  });

  /* ---------- ABOUT ---------- */
  App.route(/^\/about$/, function () {
    var s = App.db.settings, root = h('div', { class: 'page narrow' });
    root.appendChild(h('div', { class: 'card about-hero' }, U.avatar(140), h('div', null, h('h1', null, s.hostName), h('p', { class: 'lead2' }, t('hostRole')), h('p', { class: 'muted' }, icon('hosp', 16), ' ', s.hospital), U.logoBadge())));
    root.appendChild(h('div', { class: 'card' }, h('h2', null, t('biography')), h('p', null, s.bio)));
    root.appendChild(h('div', { class: 'card' }, h('h2', null, t('lectures')), h('div', { class: 'chips' }, Object.keys(window.TOPICS).filter(function (k) { return App.db.series.some(function (x) { return x.topic === k; }); }).map(function (k) { return h('a', { class: 'chip', href: '#/lectures?topic=' + k }, App.topicName(k)); }))));
    var links = [['facebook', 'Facebook'], ['telegram', 'Telegram'], ['youtube', 'YouTube']].filter(function (x) { return s[x[0]]; });
    root.appendChild(h('div', { class: 'card' }, h('h2', null, t('contact')), links.length || s.email ? h('div', { class: 'row wrap' }, links.map(function (x) { return h('a', { class: 'btn ghost', href: s[x[0]], target: '_blank', rel: 'noopener' }, icon('ext', 16), x[1]); }), s.email ? h('a', { class: 'btn ghost', href: 'mailto:' + s.email }, 'Email') : null) : h('p', { class: 'muted' }, '[Add Facebook / Telegram / YouTube / email in Admin → Settings]'), h('a', { class: 'btn primary', style: { marginTop: '12px' }, href: '#/ask' }, icon('msg', 18), t('ask'))));
    return root;
  });
})();
