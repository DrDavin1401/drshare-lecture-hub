/* ==========================================================================
   Practice: quiz bank, clinical cases, flashcards · My Learning · certificate · self-test
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, icon = App.icon, U = App.ui;

  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function acc(id) { var s = App.user.qStats[id]; return s && s.seen ? s.ok / s.seen : null; }
  function qTopics() { var o = {}; App.db.questions.forEach(function (q) { o[q.topic] = 1; }); return Object.keys(o); }
  U.mastery = function () {
    return qTopics().map(function (tp) {
      var seen = 0, ok = 0; App.db.questions.forEach(function (q) { if (q.topic === tp) { var s = App.user.qStats[q.id]; if (s) { seen += s.seen; ok += s.ok; } } });
      return { topic: tp, seen: seen, pct: seen ? Math.round(ok / seen * 100) : 0 };
    });
  };
  U.totals = function () {
    var seen = 0, ok = 0; for (var k in App.user.qStats) { seen += App.user.qStats[k].seen; ok += App.user.qStats[k].ok; }
    return { seen: seen, ok: ok, pct: seen ? Math.round(ok / seen * 100) : 0 };
  };
  function statTile(v, label) { return h('div', { class: 'stat' }, h('b', null, v), h('span', null, label)); }

  /* ---------- PRACTICE HUB ---------- */
  App.route(/^\/practice$/, function () {
    var root = h('div', { class: 'page' }), tot = U.totals();
    root.appendChild(h('h1', null, t('practice')));
    root.appendChild(h('div', { class: 'grid3' },
      h('a', { class: 'card hub-card', href: '#/quiz' }, icon('target', 30), h('h3', null, t('quiz')), h('p', { class: 'muted' }, App.db.questions.length + ' MCQ · ' + t('explanation')), h('span', { class: 'link' }, t('start'), icon('chevr', 16))),
      h('a', { class: 'card hub-card', href: '#/cases' }, icon('clip', 30), h('h3', null, t('cases')), h('p', { class: 'muted' }, App.db.cases.length + ' ' + t('cases').toLowerCase()), h('span', { class: 'link' }, t('start'), icon('chevr', 16))),
      h('a', { class: 'card hub-card', href: '#/flash' }, icon('layers', 30), h('h3', null, t('flash')), h('p', { class: 'muted' }, App.db.cards.length + ' ' + t('flash').toLowerCase()), h('span', { class: 'link' }, t('start'), icon('chevr', 16)))));
    root.appendChild(h('div', { class: 'stats' }, statTile(tot.seen, t('attempts')), statTile(tot.pct + '%', t('correct')), statTile(App.user.streak.count || 0, t('streak')), statTile(App.user.quizHistory.length, t('quiz'))));
    root.appendChild(h('div', { class: 'grid2' }, historyCard(), masteryCard()));
    return root;
  });
  function historyCard() {
    var hist = App.user.quizHistory.slice(-12);
    return h('div', { class: 'card' }, h('h3', null, t('history')), App.lineChart(hist.map(function (x) { return x.total ? x.score / x.total * 100 : 0; }), { label: t('history') }), hist.length ? null : h('p', { class: 'muted small' }, '—'));
  }
  function masteryCard() {
    var ms = U.mastery(), tried = ms.filter(function (x) { return x.seen; });
    return h('div', { class: 'card' }, h('h3', null, t('masteryByTopic')),
      ms.length >= 3 ? App.radar(ms.map(function (x) { return App.topicName(x.topic); }), ms.map(function (x) { return x.pct; })) : null,
      h('div', { class: 'mastery' }, ms.map(function (x) { return h('div', { class: 'mrow' }, h('span', null, App.topicName(x.topic)), h('div', { class: 'bar' }, h('i', { style: { width: x.pct + '%' } })), h('small', null, x.seen ? x.pct + '%' : '—')); })), tried.length ? null : h('p', { class: 'muted small' }, '—'));
  }
  U.historyCard = historyCard; U.masteryCard = masteryCard;

  /* ---------- QUIZ ---------- */
  App.route(/^\/quiz$/, function (m, q) {
    var root = h('div', { class: 'page narrow' }), body = h('div');
    root.appendChild(h('h1', null, t('quiz'))); root.appendChild(body);
    function setup() {
      var topics = qTopics();
      var tp = h('select', { value: q.topic || 'all' }, h('option', { value: 'all' }, t('allTopics')), topics.map(function (x) { return h('option', { value: x }, App.topicName(x) + ' (' + App.db.questions.filter(function (z) { return z.topic === x; }).length + ')'); }));
      var nn = h('select', { value: q.n || '10' }, ['5', '10', '20', 'all'].map(function (x) { return h('option', { value: x }, x === 'all' ? t('all') : x); }));
      var zs = App.db.quizzes.filter(function (z) { return z.status !== 'draft'; });
      var qz = h('select', { value: q.quiz || '' }, h('option', { value: '' }, '— ' + t('allTopics') + ' —'), zs.map(function (z) { return h('option', { value: z.id }, App.loc(z) + ' (' + App.db.questions.filter(function (x) { return x.quiz === z.id; }).length + ')'); }));
      var mode = q.mode || 'practice';
      var modes = [['practice', t('practiceMode')], ['exam', t('examMode')], ['weak', t('weakMode')], ['daily', t('dailyMode')]];
      var radios = modes.map(function (x) { return h('label', { class: 'radio-card' }, h('input', { type: 'radio', name: 'mode', value: x[0], checked: x[0] === mode }), h('span', null, x[1])); });
      body.replaceChildren(h('div', { class: 'card form' },
        zs.length ? h('label', null, t('quizSet'), qz) : null, h('label', null, t('topic'), tp), h('label', null, t('questionsN'), nn),
        h('div', { class: 'radios' }, radios),
        h('button', { class: 'btn accent lg', onclick: function () {
          var chosen = (root.querySelector('input[name=mode]:checked') || {}).value || 'practice';
          run({ topic: tp.value, n: nn.value, mode: chosen, quiz: qz.value });
        } }, icon('play', 18), t('start'))));
    }
    function run(o, preset) {
      var list;
      if (preset) list = preset;
      else {
        if (o.quiz) o.n = 'all';                                  // a named quiz always uses all of its questions
        var pool = App.db.questions.filter(function (x) { return o.quiz ? x.quiz === o.quiz : (o.topic === 'all' || x.topic === o.topic); });
        if (o.mode === 'daily') { var d = U.dailyQuestion(); pool = d ? [d] : []; }
        else if (o.mode === 'weak') { pool = pool.slice().sort(function (a, b) { var x = acc(a.id), y = acc(b.id); return (x == null ? 0.5 : x) - (y == null ? 0.5 : y); }).slice(0, o.n === 'all' ? 999 : +o.n); }
        else { pool = shuffle(pool); if (o.n !== 'all') pool = pool.slice(0, +o.n); }
        list = pool;
      }
      if (!list.length) { body.replaceChildren(h('div', { class: 'card center muted' }, t('noResults'), h('div', null, h('button', { class: 'btn ghost', onclick: setup }, t('back'))))); return; }
      var S = { items: list.map(function (qq) { return { q: qq, order: shuffle(qq.o.map(function (_, i) { return i; })), pick: null, counted: false }; }), i: 0, exam: o.mode === 'exam', o: o, t0: Date.now() };
      var limit = S.exam ? list.length * 90 : 0, timerEl = h('span', { class: 'timer' }), tid = null;
      if (S.exam) { timerEl.textContent = App.fmtTime(limit); tid = setInterval(function () { var left = limit - Math.floor((Date.now() - S.t0) / 1000); timerEl.textContent = App.fmtTime(left); if (left <= 0) { clearInterval(tid); finish(); } }, 500); App.onLeave(function () { clearInterval(tid); }); }
      function count(it) {
        if (it.counted || it.pick == null) return; it.counted = true;
        var st = App.user.qStats[it.q.id] || (App.user.qStats[it.q.id] = { seen: 0, ok: 0 }); st.seen++; if (it.pick === it.q.a) st.ok++; App.saveUser();
      }
      function draw() {
        var it = S.items[S.i], n = S.items.length, q0 = it.q, locked = !S.exam && it.pick != null;
        var opts = h('div', { class: 'opts' });
        it.order.forEach(function (oi, disp) {
          var cls = 'opt'; if (locked) { if (oi === q0.a) cls += ' right'; else if (oi === it.pick) cls += ' wrong'; } else if (S.exam && it.pick === oi) cls += ' sel';
          opts.appendChild(h('button', { class: cls, disabled: locked, onclick: function () {
            it.pick = oi; if (!S.exam) { count(it); App.touch(); } draw();
          } }, h('b', null, 'ABCDE'[disp]), h('span', null, q0.o[oi])));
        });
        var fb = null;
        if (locked) fb = h('div', { class: 'fb' }, h('strong', { class: it.pick === q0.a ? 'ok' : 'bad' }, it.pick === q0.a ? t('correct') : t('wrong')), ' ', q0.why, q0.ref ? h('div', { class: 'muted small' }, t('sourceLabel') + ': ' + q0.ref) : null);
        var nav = h('div', { class: 'row between' },
          S.exam ? h('button', { class: 'btn ghost', disabled: S.i === 0, onclick: function () { S.i--; draw(); } }, icon('left', 18), t('back')) : h('span'),
          S.i < n - 1 ? h('button', { class: 'btn primary', disabled: !S.exam && it.pick == null, onclick: function () { S.i++; draw(); } }, t('next'), icon('right', 18))
            : h('button', { class: 'btn accent', disabled: !S.exam && it.pick == null, onclick: function () { if (S.exam && S.items.some(function (x) { return x.pick == null; })) App.confirm(t('finish') + '? (' + S.items.filter(function (x) { return x.pick == null; }).length + ' —)', finish, t('finish')); else finish(); } }, t('finish'), icon('check', 18)));
        body.replaceChildren(h('div', { class: 'card' },
          h('div', { class: 'row between' }, h('small', { class: 'muted' }, (S.i + 1) + ' / ' + n), U.badge(App.topicName(q0.topic), 'soft'), S.exam ? timerEl : null),
          h('div', { class: 'bar' }, h('i', { style: { width: ((S.i + (locked ? 1 : 0)) / n * 100) + '%' } })),
          h('p', { class: 'q' }, q0.q), opts, fb, nav,
          S.exam ? h('div', { class: 'dots' }, S.items.map(function (x, k) { return h('button', { class: 'dot' + (x.pick != null ? ' filled' : '') + (k === S.i ? ' cur' : ''), 'aria-label': 'Q' + (k + 1), onclick: function () { S.i = k; draw(); } }, k + 1); })) : null));
      }
      function finish() {
        clearInterval(tid);
        S.items.forEach(count);
        var score = S.items.filter(function (x) { return x.pick === x.q.a; }).length, total = S.items.length;
        var wrong = S.items.filter(function (x) { return x.pick !== x.q.a; });
        App.user.quizHistory.push({ date: new Date().toISOString(), topic: o.topic, quiz: o.quiz || '', mode: o.mode, score: score, total: total, wrong: wrong.map(function (x) { return x.q.id; }) });
        App.touch(); App.saveUser();
        var pct = Math.round(score / total * 100), byTopic = {};
        S.items.forEach(function (x) { var b = byTopic[x.q.topic] || (byTopic[x.q.topic] = { ok: 0, n: 0 }); b.n++; if (x.pick === x.q.a) b.ok++; });
        body.replaceChildren(
          h('div', { class: 'card center result' }, h('div', { class: 'ring', style: { '--p': pct } }, h('b', null, pct + '%')), h('h2', null, t('score') + ': ' + score + ' / ' + total),
            o.quiz ? (function () { var zq = App.db.quizzes.filter(function (z) { return z.id === o.quiz; })[0], pass = zq ? (zq.pass || 70) : 70; return h('p', { class: pct >= pass ? 'ok' : 'bad', style: { fontWeight: 700 } }, (pct >= pass ? t('passed') : t('notPassed')) + ' — ' + t('passMark') + ' ' + pass + '%'); })() : null,
            h('div', { class: 'row wrap center-row' },
              wrong.length ? h('button', { class: 'btn accent', onclick: function () { run(o, wrong.map(function (x) { return x.q; })); } }, icon('target', 18), t('reviewWrong') + ' (' + wrong.length + ')') : null,
              h('button', { class: 'btn primary', onclick: function () { run(o); } }, icon('play', 18), t('retry')),
              h('button', { class: 'btn ghost', onclick: setup }, t('quiz')))),
          h('div', { class: 'card' }, h('h3', null, t('masteryByTopic')), h('div', { class: 'mastery' }, Object.keys(byTopic).map(function (k) { var b = byTopic[k]; return h('div', { class: 'mrow' }, h('span', null, App.topicName(k)), h('div', { class: 'bar' }, h('i', { style: { width: Math.round(b.ok / b.n * 100) + '%' } })), h('small', null, b.ok + '/' + b.n)); }))),
          wrong.length ? h('div', { class: 'card' }, h('h3', null, t('reviewWrong')), wrong.map(function (x) {
            return h('details', null, h('summary', null, x.q.q), h('p', null, h('b', null, t('correct') + ': '), x.q.o[x.q.a]), x.pick != null ? h('p', null, h('b', null, t('wrong') + ': '), x.q.o[x.pick]) : null, h('p', { class: 'muted' }, x.q.why));
          })) : null);
      }
      draw();
    }
    if (q.go) run({ topic: q.topic || 'all', n: q.n || '10', mode: q.mode || 'practice', quiz: q.quiz || '' }); else setup();
    return root;
  });

  /* ---------- CASES ---------- */
  App.route(/^\/cases$/, function () {
    var root = h('div', { class: 'page' });
    root.appendChild(h('h1', null, t('cases')));
    root.appendChild(h('div', { class: 'card tint' }, icon('alert', 20), ' ', 'Cases are teaching scenarios. Patient details are fictional / de-identified.'));
    root.appendChild(h('div', { class: 'grid3' }, App.db.cases.map(function (c) {
      var d = App.user.casesDone[c.id];
      return h('a', { class: 'card hub-card', href: '#/case/' + c.id }, icon(App.TOPIC_ICON[c.topic] || 'clip', 30), h('div', { class: 'row wrap' }, U.badge(App.topicName(c.topic), 'soft'), U.badge(App.levelName(c.level)), d ? U.badge(d.score + '/' + d.total, 'ok') : null), h('h3', null, c.title), h('p', { class: 'muted clamp2' }, c.intro), h('span', { class: 'link' }, t('start'), icon('chevr', 16)));
    })));
    return root;
  });
  App.route(/^\/case\/([\w-]+)$/, function (m) {
    var c = App.db.cases.filter(function (x) { return x.id === m[1]; })[0];
    if (!c) return h('div', { class: 'card center' }, h('a', { class: 'btn primary', href: '#/cases' }, t('cases')));
    var root = h('div', { class: 'page narrow' }), body = h('div'), i = 0, score = 0, picked = null, reveals = [];
    root.appendChild(h('nav', { class: 'crumbs' }, h('a', { href: '#/cases' }, t('cases')), icon('chevr', 14), c.title));
    root.appendChild(h('h1', null, c.title)); root.appendChild(body);
    function draw() {
      if (i >= c.steps.length) return end();
      var st = c.steps[i], opts = h('div', { class: 'opts' });
      var order = st._order || (st._order = shuffle(st.o.map(function (_, k) { return k; })));
      order.forEach(function (oi, d) {
        var cls = 'opt'; if (picked != null) { if (oi === st.a) cls += ' right'; else if (oi === picked) cls += ' wrong'; }
        opts.appendChild(h('button', { class: cls, disabled: picked != null, onclick: function () { picked = oi; if (oi === st.a) score++; App.touch(); draw(); } }, h('b', null, 'ABCDE'[d]), h('span', null, st.o[oi])));
      });
      body.replaceChildren(h('div', { class: 'card' },
        h('div', { class: 'bar' }, h('i', { style: { width: (i / c.steps.length * 100) + '%' } })),
        h('div', { class: 'case-intro' }, h('small', { class: 'muted' }, 'Patient'), h('p', null, c.intro)),
        reveals.map(function (r) { return h('div', { class: 'tipbox' }, h('b', null, 'FINDINGS'), ' ', r); }),
        h('small', { class: 'muted' }, (i + 1) + ' / ' + c.steps.length), h('p', { class: 'q' }, st.q), opts,
        picked != null ? h('div', { class: 'fb' }, h('strong', { class: picked === st.a ? 'ok' : 'bad' }, picked === st.a ? t('correct') : t('wrong')), ' ', st.fb) : null,
        picked != null ? h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: function () { if (st.reveal) reveals.push(st.reveal); picked = null; i++; draw(); } }, i === c.steps.length - 1 ? t('finish') : t('next'), icon('right', 18))) : null));
    }
    function end() {
      App.user.casesDone[c.id] = { score: score, total: c.steps.length, date: new Date().toISOString() }; App.saveUser();
      body.replaceChildren(h('div', { class: 'card center result' }, h('h2', null, t('score') + ': ' + score + ' / ' + c.steps.length)),
        h('div', { class: 'card' }, h('h3', null, 'Teaching points'), h('ul', null, c.teach.map(function (x) { return h('li', null, x); }))),
        h('div', { class: 'row wrap' }, h('button', { class: 'btn ghost', onclick: function () { i = 0; score = 0; picked = null; reveals = []; c.steps.forEach(function (s) { delete s._order; }); draw(); } }, t('retry')), h('a', { class: 'btn primary', href: '#/cases' }, t('cases'))),
        h('p', { class: 'muted small' }, t('disclaimer')));
    }
    draw(); return root;
  });

  /* ---------- FLASHCARDS (simple Leitner spaced repetition) ---------- */
  var INTERVALS = [0, 1, 3, 7, 14, 30];
  function dueCards(deck) {
    var today = App.today();
    return App.db.cards.filter(function (c) { return (deck === 'all' || c.deck === deck) && (!App.user.flash[c.id] || App.user.flash[c.id].due <= today); });
  }
  App.route(/^\/flash$/, function (m, q) {
    var root = h('div', { class: 'page narrow' }), body = h('div');
    root.appendChild(h('h1', null, t('flash'))); root.appendChild(body);
    function menu() {
      var decks = {}; App.db.cards.forEach(function (c) { decks[c.deck] = 1; });
      body.replaceChildren(h('div', { class: 'grid2' }, ['all'].concat(Object.keys(decks)).map(function (d) {
        var due = dueCards(d).length;
        return h('button', { class: 'card hub-card left', onclick: function () { study(d); } }, icon('layers', 28), h('h3', null, d === 'all' ? t('allTopics') : App.topicName(d)), h('p', { class: 'muted' }, due + ' ' + t('dueToday')), h('span', { class: 'link' }, t('start'), icon('chevr', 16)));
      })));
    }
    function study(deck) {
      var queue = shuffle(dueCards(deck)), shown = false;
      function draw() {
        if (!queue.length) { body.replaceChildren(h('div', { class: 'card center' }, icon('checkc', 40), h('h2', null, '0 ' + t('cardsLeft')), h('button', { class: 'btn primary', onclick: menu }, t('flash')))); return; }
        var c = queue[0];
        body.replaceChildren(h('div', { class: 'card flashcard' },
          h('div', { class: 'row between' }, U.badge(App.topicName(c.deck), 'soft'), h('small', { class: 'muted' }, queue.length + ' ' + t('cardsLeft'))),
          h('div', { class: 'fc-face' }, h('p', { class: 'fc-front' }, c.f), shown ? h('p', { class: 'fc-back' }, c.b) : null),
          shown ? h('div', { class: 'row wrap center-row' }, [['again', 'bad'], ['hard', 'ghost'], ['good', 'primary'], ['easy', 'ok']].map(function (x) { return h('button', { class: 'btn ' + x[1], onclick: function () { rate(c, x[0]); } }, t(x[0])); }))
            : h('div', { class: 'row center-row' }, h('button', { class: 'btn accent', onclick: function () { shown = true; draw(); } }, t('showAnswer')))));
      }
      function rate(c, r) {
        var st = App.user.flash[c.id] || { box: 0 };
        if (r === 'again') st.box = 0; else if (r === 'hard') st.box = Math.max(1, st.box); else if (r === 'good') st.box = Math.min(5, st.box + 1); else st.box = Math.min(5, st.box + 2);
        var d = new Date(); d.setDate(d.getDate() + INTERVALS[st.box]); st.due = r === 'again' ? App.today() : d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
        App.user.flash[c.id] = st; App.touch(); App.saveUser();
        queue.shift(); if (r === 'again') queue.push(c); shown = false; draw();
      }
      draw();
    }
    if (q.deck) study(q.deck); else menu();
    return root;
  });

  /* ---------- CERTIFICATE ---------- */
  var LUNGS = 'M12 3v9 M12 7c-1.5 1-3 1.2-4 1.2 M9.2 8C6.2 8 3 13 3 17.5 3 19.5 4.5 20.2 6 20.2c2 0 3.2-1.5 3.2-3.7Z M14.8 8C17.8 8 21 13 21 17.5c0 2-1.5 2.7-3 2.7-2 0-3.2-1.5-3.2-3.7Z';
  function drawCert(cv, cert) {
    var W = 1600, H = 1130, ctx = cv.getContext('2d'), s = App.db.settings;
    cv.width = W; cv.height = H;
    var FONT = '"Roboto Condensed", "Kh Ang TaPenh", "Noto Sans Khmer", "Khmer UI", "Segoe UI", sans-serif';
    ctx.fillStyle = '#FBFAF6'; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 16; ctx.strokeStyle = '#0B1F3A'; ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.lineWidth = 4; ctx.strokeStyle = '#14B8A6'; ctx.strokeRect(62, 62, W - 124, H - 124);
    ctx.fillStyle = '#0B1F3A'; ctx.fillRect(34, 34, W - 68, 190);
    ctx.save(); ctx.translate(120, 76); ctx.scale(5, 5); ctx.strokeStyle = '#2DD4BF'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(new Path2D(LUNGS)); ctx.restore();
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left'; ctx.font = '700 54px ' + FONT; ctx.fillText(s.appName, 270, 128);
    ctx.fillStyle = '#FACC15'; ctx.font = '500 30px ' + FONT; ctx.fillText(s.channel + '  ·  ' + s.hostName + ', ' + s.hostRole, 270, 180);
    ctx.textAlign = 'center'; ctx.fillStyle = '#0B1F3A'; ctx.font = '700 64px ' + FONT; try { ctx.letterSpacing = '8px'; } catch (e) {}
    ctx.fillText('CERTIFICATE OF COMPLETION', W / 2, 340); try { ctx.letterSpacing = '0px'; } catch (e) {}
    ctx.fillStyle = '#4B5B70'; ctx.font = '400 32px ' + FONT; ctx.fillText('This is to certify that', W / 2, 420);
    var nm = cert.name, fs = 110; ctx.fillStyle = '#0B7A70';
    do { ctx.font = '700 ' + fs + 'px ' + FONT; fs -= 4; } while (ctx.measureText(nm).width > W - 300 && fs > 40);
    ctx.fillText(nm, W / 2, 545);
    ctx.strokeStyle = '#F97316'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(W / 2 - 220, 580); ctx.lineTo(W / 2 + 220, 580); ctx.stroke();
    ctx.fillStyle = '#4B5B70'; ctx.font = '400 32px ' + FONT; ctx.fillText('has successfully completed the lecture series', W / 2, 650);
    var ft = 64, title = cert.series; ctx.fillStyle = '#0B1F3A';
    do { ctx.font = '700 ' + ft + 'px ' + FONT; ft -= 3; } while (ctx.measureText(title).width > W - 300 && ft > 30);
    ctx.fillText(title, W / 2, 740);
    ctx.fillStyle = '#4B5B70'; ctx.font = '400 30px ' + FONT; ctx.fillText(cert.n + ' lecture' + (cert.n === 1 ? '' : 's') + '  ·  ' + App.fmtDate(cert.date), W / 2, 800);
    ctx.strokeStyle = '#0B1F3A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(240, 925); ctx.lineTo(640, 925); ctx.stroke();
    ctx.fillStyle = '#0B1F3A'; ctx.font = '700 32px ' + FONT; ctx.fillText(s.hostName, 440, 967); ctx.fillStyle = '#4B5B70'; ctx.font = '400 26px ' + FONT; ctx.fillText(s.hostRole, 440, 1003);
    ctx.textAlign = 'right'; ctx.fillStyle = '#0B1F3A'; ctx.font = '600 28px ' + FONT; ctx.fillText('Verification ID: ' + cert.code, W - 240, 967);
    ctx.fillStyle = '#4B5B70'; ctx.font = '400 24px ' + FONT; ctx.fillText(s.certNote, W - 240, 1003);
    ctx.textAlign = 'center'; ctx.fillStyle = '#7B8AA0'; ctx.font = '400 22px ' + FONT; ctx.fillText('SAVE  •  SHARE  •  FOLLOW  ' + s.channel, W / 2, 1046);
  }
  function showCert(cert) {
    var cv = h('canvas', { class: 'cert-canvas' }); drawCert(cv, cert);
    var m = App.modal(h('div', null, h('h2', null, t('certificates')), cv, h('div', { class: 'row wrap end', style: { marginTop: '12px' } },
      h('button', { class: 'btn primary', onclick: function () { var a = h('a', { href: cv.toDataURL('image/png'), download: 'certificate-' + cert.code + '.png' }); document.body.appendChild(a); a.click(); a.remove(); } }, icon('download', 18), t('download') + ' PNG'),
      h('button', { class: 'btn ghost', onclick: function () {
        var w = window.open('', '_blank'); if (!w) { App.toast('Allow pop-ups, or use Download.', 'bad'); return; }
        w.document.write('<title>Certificate</title><style>@page{size:landscape;margin:0}body{margin:0}img{width:100%}</style><img src="' + cv.toDataURL('image/png') + '" onload="print()">'); w.document.close();
      } }, icon('file', 18), t('print')))), { wide: true });
    return m;
  }
  function issueCert(ser) {
    function go() {
      var p = U.seriesProgress(ser), code = App.hash(App.user.name + '|' + ser.id + '|' + App.today()),
        cert = { id: App.uid('c'), seriesId: ser.id, series: App.loc(ser), name: App.user.name, date: new Date().toISOString(), n: p.total, code: code };
      App.user.certs = App.user.certs.filter(function (c) { return c.seriesId !== ser.id; }); App.user.certs.push(cert); App.saveUser(); showCert(cert);
    }
    if (App.user.name) { go(); return; }
    var nm = h('input', { type: 'text', placeholder: t('yourName') }), m;
    m = App.modal(h('form', { class: 'form', onsubmit: function (e) { e.preventDefault(); if (!nm.value.trim()) return; App.user.name = nm.value.trim(); App.saveUser(); m.close(); go(); } }, h('h2', null, t('yourName')), nm, h('button', { class: 'btn primary', type: 'submit' }, t('getCert'))));
  }

  /* ---------- MY LEARNING ---------- */
  App.route(/^\/me$/, function () {
    var root = h('div', { class: 'page' }), u = App.user, lecs = App.publishedLectures(), tot = U.totals();
    root.appendChild(h('h1', null, t('me')));
    var nm = h('input', { type: 'text', value: u.name, placeholder: t('yourName'), onchange: function (e) { u.name = e.target.value.trim(); App.saveUser(); App.toast(t('saved'), 'ok'); } });
    root.appendChild(h('div', { class: 'card row wrap between' }, h('label', { class: 'grow' }, t('yourName'), nm),
      h('div', { class: 'row wrap' },
        App.langSelect('me-lang'),
        h('button', { class: 'btn ghost', onclick: function () { u.theme = (u.theme === 'dark' ? 'light' : 'dark'); App.saveUser(); App.applyPrefs(); App.render(); } }, icon(u.theme === 'dark' ? 'sun' : 'moon', 18), t('theme')))));
    var done = lecs.filter(function (l) { return (u.progress[l.id] || {}).done; }).length;
    root.appendChild(h('div', { class: 'stats' }, statTile(done + '/' + lecs.length, t('lectures')), statTile(tot.seen, t('attempts')), statTile(tot.pct + '%', t('correct')), statTile(u.streak.count || 0, t('streak'))));

    var prem = App.premiumCard(); if (prem) root.appendChild(prem);
    // series progress + certificates
    root.appendChild(U.head(t('progress')));
    var box = h('div', { class: 'card' });
    App.db.series.filter(function (s) { return U.seriesProgress(s).total; }).forEach(function (s) {
      var p = U.seriesProgress(s), cert = u.certs.filter(function (c) { return c.seriesId === s.id; })[0];
      box.appendChild(h('div', { class: 'prog-row' }, h('div', { class: 'grow' }, h('b', null, App.loc(s)), h('div', { class: 'bar' }, h('i', { style: { width: p.pct + '%' } })), h('small', { class: 'muted' }, p.done + '/' + p.total)),
        cert ? h('button', { class: 'btn ghost sm', onclick: function () { showCert(cert); } }, icon('award', 16), t('certificates'))
          : (p.done === p.total ? h('button', { class: 'btn accent sm', onclick: function () { issueCert(s); } }, icon('award', 16), t('getCert')) : null)));
    });
    root.appendChild(box);

    // badges
    var done10 = tot.seen >= 10, badges = [
      ['First lecture', done >= 1, 'play'], ['10 answers', done10, 'target'], ['80% accuracy', tot.seen >= 20 && tot.pct >= 80, 'check'], ['3-day streak', u.streak.count >= 3, 'flame'],
      ['Case solved', Object.keys(u.casesDone).length >= 1, 'clip'], ['Certified', u.certs.length >= 1, 'award']];
    root.appendChild(U.head(t('badges')));
    root.appendChild(h('div', { class: 'badges' }, badges.map(function (b) { return h('div', { class: 'badge-tile' + (b[1] ? ' on' : '') }, icon(b[2], 26), h('span', null, b[0])); })));

    root.appendChild(h('div', { class: 'grid2' }, historyCard(), masteryCard()));

    var bms = u.bookmarks.map(function (id) { return lecs.filter(function (l) { return l.id === id; })[0]; }).filter(Boolean);
    if (bms.length) { root.appendChild(U.head(t('bookmark'))); root.appendChild(h('div', { class: 'grid3' }, bms.map(U.lectureCard))); }
    var nts = Object.keys(u.notes).filter(function (k) { return u.notes[k] && u.notes[k].trim(); });
    if (nts.length) {
      root.appendChild(U.head(t('notes')));
      root.appendChild(h('div', { class: 'card' }, nts.map(function (k) { var l = App.db.lectures.filter(function (x) { return x.id === k; })[0]; return l ? h('div', { class: 'note-row' }, h('a', { href: '#/lecture/' + k }, h('b', null, App.loc(l))), h('p', { class: 'muted clamp2' }, u.notes[k])) : null; })));
    }
    root.appendChild(h('div', { class: 'card' }, h('h3', null, 'My data (this device)'),
      h('div', { class: 'row wrap' },
        h('button', { class: 'btn ghost', onclick: function () { App.download('my-learning.json', JSON.stringify(u, null, 1), 'application/json'); } }, icon('download', 16), 'Export'),
        h('label', { class: 'btn ghost' }, icon('plus', 16), 'Import', h('input', { type: 'file', accept: 'application/json', hidden: true, onchange: function (e) {
          var f = e.target.files[0]; if (!f) return; var r = new FileReader();
          r.onload = function () { try { var o = JSON.parse(r.result); if (!o || typeof o !== 'object' || !o.progress) throw 0; App.user = Object.assign(App.clone(App.defUser), o); App.saveUser(); App.applyPrefs(); App.render(); App.toast(t('saved'), 'ok'); } catch (x) { App.toast('Not a valid file', 'bad'); } }; r.readAsText(f);
        } })),
        h('button', { class: 'btn danger', onclick: function () { App.confirm('Reset all my progress on this device?', function () { App.user = App.clone(App.defUser); App.saveUser(); App.applyPrefs(); App.buildShell(); App.render(); }, 'Reset'); } }, icon('trash', 16), t('reset'))),
      h('p', { class: 'muted small' }, 'Progress is stored in this browser. Sign-in sync needs the optional online backend (Admin → Setup).')));
    return root;
  });

  /* ---------- SELF-TEST ---------- */
  App.route(/^\/selftest$/, function () {
    var root = h('div', { class: 'page narrow' }), pass = 0, rows = [];
    window.CALC.TESTS.forEach(function (x) {
      var ok = false, err = ''; try { ok = !!x[1](); } catch (e) { err = String(e); }
      if (ok) pass++; rows.push(h('tr', { class: ok ? 'okrow' : 'badrow' }, h('td', null, ok ? 'PASS' : 'FAIL'), h('td', null, x[0], err ? ' — ' + err : '')));
    });
    root.appendChild(h('h1', null, t('selfTest')));
    root.appendChild(h('div', { class: 'card ' + (pass === window.CALC.TESTS.length ? 'tint' : '') }, h('h2', { id: 'selftest-summary' }, pass + ' / ' + window.CALC.TESTS.length + ' passed'), h('table', { class: 'table' }, h('tbody', null, rows))));
    return root;
  });
})();
