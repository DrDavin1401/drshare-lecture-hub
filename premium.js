/* ==========================================================================
   Premium (paid) content — access codes.
   Learners pay the host outside the app (KHQR / ABA / Wing / PayPal) and receive a code.
   Only SHA-256 hashes of codes are published (access-codes.js); the app never sees money.
   This is a "soft lock": it keeps casual visitors out but cannot stop a determined person
   who knows the file URL, or one code being shared. Use private/unlisted video hosting or an
   online backend when you need hard protection.
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, icon = App.icon, C = window.CALC;
  var ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no I, L, O, 0, 1 (easy to misread)

  App.premiumCfg = function () { return App.db.premium || {}; };
  App.premiumOn = function () { return !!App.premiumCfg().enabled; };
  App.normCode = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  App.codeHash = function (c) { return C.sha256('dls1|' + App.normCode(c)); };
  App.makeCode = function () {
    var out = '', buf = new Uint8Array(64), i = 0, n = 0;
    while (out.length < 12) {
      if (i >= n) { crypto.getRandomValues(buf); i = 0; n = buf.length; }
      var v = buf[i++]; if (v < 248) out += ALPHA[v % 31];     // 248 = 31 × 8: no modulo bias
    }
    return out.slice(0, 4) + '-' + out.slice(4, 8) + '-' + out.slice(8, 12);
  };
  App.lockPreview = function () { try { return sessionStorage.getItem('dls_lockprev') === '1'; } catch (e) { return false; } };

  /* hashes the app will accept: published file + codes made in this browser's Admin */
  App.knownCodes = function () {
    return (window.ACCESS_CODES || []).map(function (c) { return { h: c.h, scope: c.s, exp: c.e || '', d: c.d || 0 }; })
      .concat((App.db.codes || []).map(function (c) { return { h: c.hash, scope: c.scope, exp: c.exp || '', d: c.days || 0 }; }))
      .concat(App.memberKnown ? App.memberKnown() : []);   /* student accounts (accounts.js) */
  };
  function expired(exp) { return exp && new Date(exp + 'T23:59:59').getTime() < Date.now(); }

  App.isPremium = function (l) {
    if (!App.premiumOn()) return false;
    var s = App.db.series.filter(function (x) { return x.id === l.series; })[0];
    return !!(l.premium || (s && s.premium));
  };
  function activeUnlocks() {
    var known = {}; App.knownCodes().forEach(function (c) { known[c.h] = c; });
    return App.user.unlocks.filter(function (u) { return known[u.h] && !u.off && !expired(u.exp || known[u.h].exp); });   // revoked or expired codes stop working
  }
  function hasScope(scopes) {
    if (App.isAdmin() && !App.lockPreview()) return true;
    return activeUnlocks().some(function (u) { return scopes.indexOf(u.scope) >= 0; });
  }
  App.hasAccess = function (l) { return !App.isPremium(l) || hasScope(['all', 's:' + l.series, 'l:' + l.id]); };
  App.hasAllAccess = function () { return hasScope(['all']); };
  App.activeUnlocks = activeUnlocks;
  App.searchText = function (l) { return App.loc(l) + ' ' + (l.summary || '') + (App.hasAccess(l) ? ' ' + (l.keyPoints || []).join(' ') : ''); };

  App.redeem = function (code) {
    if (App.normCode(code).length < 8) return { ok: false, msg: 'Please type the full code.' };
    var hh = App.codeHash(code), f = App.knownCodes().filter(function (c) { return c.h === hh; })[0];
    if (!f) return { ok: false, msg: 'Code not recognised. Check for typing mistakes, or ask Dr. Davin.' };
    if (expired(f.exp)) return { ok: false, msg: 'This code has expired.' };
    if (!App.user.unlocks.some(function (u) { return u.h === hh; })) App.user.unlocks.push({ h: hh, scope: f.scope, date: new Date().toISOString(), exp: f.d ? C.addDays(App.today(), f.d) : '' });
    App.saveUser(); return { ok: true, scope: f.scope };
  };
  App.scopeLabel = function (s) {
    if (s === 'all') return t('allPremium');
    var id = s.slice(2);
    if (s.indexOf('s:') === 0) { var se = App.db.series.filter(function (x) { return x.id === id; })[0]; return t('series') + ': ' + (se ? App.loc(se) : id); }
    var l = App.db.lectures.filter(function (x) { return x.id === id; })[0]; return t('lecture') + ': ' + (l ? App.loc(l) : id);
  };

  /* ---------- unlock card (price, how to buy, code box) ---------- */
  App.unlockCard = function (l) {
    var P = App.premiumCfg(), s = App.db.settings, what = l ? App.loc(l) : t('premium');
    var msg = h('p', { class: 'bad small', role: 'alert' });
    var inp = h('input', { type: 'text', placeholder: 'XXXX-XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': t('accessCode') });
    function go() { var r = App.redeem(inp.value); if (!r.ok) { msg.textContent = r.msg; return; } App.toast(t('unlocked'), 'ok'); App.render(); }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    var buy = 'Hello ' + s.hostName + ', I would like an access code for: ' + what + '. My name: ______ (payment receipt attached).';
    var how = (P.how || '').split('\n').filter(function (x) { return x.trim(); });
    return h('section', { class: 'card unlock' },
      h('div', { class: 'row wrap' }, icon('lock', 28), h('h2', { style: { margin: 0 } }, t('premium')), P.price ? h('span', { class: 'price' }, P.price) : null),
      h('p', { class: 'muted' }, what),
      how.length ? h('div', { class: 'how' }, h('h4', null, t('howToBuy')), how.map(function (x) { return h('p', null, x); })) : null,
      h('div', { class: 'row wrap' },
        P.qr ? h('img', { class: 'qr', src: P.qr, alt: 'Payment QR code' }) : null,
        h('div', { class: 'col' },
          h('a', { class: 'btn primary', href: '#/register' }, icon('award', 18), t('register')),
          P.contact ? h('a', { class: 'btn accent', href: P.contact, target: '_blank', rel: 'noopener' }, icon('send', 18), t('messageToBuy')) : h('span', { class: 'muted small' }, '[Add your Telegram / Facebook link in Admin → Premium]'),
          h('button', { class: 'btn ghost', type: 'button', onclick: function () { App.copy(buy); } }, icon('copy', 16), t('copyMessage')))),
      h('h4', null, t('enterCode')),
      h('div', { class: 'row wrap' }, inp, h('button', { class: 'btn primary', type: 'button', onclick: go }, icon('check', 18), t('unlock'))),
      msg, h('p', { class: 'muted small' }, t('payNote')),
      h('p', { class: 'muted small' }, t('haveAccount') + ' ', h('a', { href: '#/signin' }, t('signIn'))));
  };

  /* ---------- locked lecture page (no video, key points, slides or infographic are rendered) ---------- */
  App.lockedLecture = function (l, ser) {
    var U = App.ui, root = h('div', { class: 'page narrow' });
    root.appendChild(h('nav', { class: 'crumbs' }, h('a', { href: '#/lectures' }, t('lectures')), icon('chevr', 14), ser ? h('a', { href: '#/lectures?series=' + ser.id }, App.loc(ser)) : null));
    root.appendChild(h('div', { class: 'locked-head' }, U.thumb(l)));
    root.appendChild(h('div', { class: 'row wrap' }, U.badge(t('premium'), 'gold'), U.badge(App.topicName(U.lecTopic(l)), 'soft'), U.badge(App.levelName(l.level)), l.min ? U.badge(l.min + ' ' + t('minutes')) : null));
    root.appendChild(h('h1', null, App.loc(l))); root.appendChild(h('p', { class: 'lead2' }, l.summary || ''));
    var ch = l.chapters || [];
    root.appendChild(h('div', { class: 'card' }, h('h3', null, t('premiumInside')),
      h('p', { class: 'muted' }, (l.keyPoints || []).length + ' ' + t('keyPointsInside') + (l.slides ? ' · ' + t('slides') : '') + (l.infographic ? ' · ' + t('infographic') : '') + (l.quizTopic ? ' · ' + t('quickQuiz') : '')),
      ch.length ? h('ul', { class: 'plain' }, ch.map(function (c) { return h('li', null, icon('lock', 14), ' ', c.label); })) : null));
    root.appendChild(App.unlockCard(l));
    return root;
  };

  /* ---------- "My unlocked content" + code box for the Me page ---------- */
  App.premiumCard = function () {
    if (!App.premiumOn()) return null;
    var list = activeUnlocks(), msg = h('p', { class: 'bad small' }), inp = h('input', { type: 'text', placeholder: 'XXXX-XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': t('accessCode') });
    function go() { var r = App.redeem(inp.value); if (!r.ok) { msg.textContent = r.msg; return; } App.toast(t('unlocked'), 'ok'); App.render(); }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    var known = {}; App.knownCodes().forEach(function (c) { known[c.h] = c; });
    var acct = App.memberCard ? App.memberCard() : null;
    return h('div', null, acct, h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h3', null, t('premiumAccess')), h('a', { class: 'link', href: '#/unlock' }, t('howToBuy'), icon('chevr', 16))),
      h('div', { class: 'row wrap' }, inp, h('button', { class: 'btn primary', type: 'button', onclick: go }, t('unlock'))), msg,
      list.length ? h('ul', { class: 'plain' }, list.map(function (u) { var k = known[u.h]; return h('li', null, icon('check', 14), ' ', App.scopeLabel(u.scope), (u.exp || (k && k.exp)) ? h('small', { class: 'muted' }, ' · ' + t('expires') + ' ' + App.fmtDate(u.exp || k.exp)) : null); })) : h('p', { class: 'muted small' }, t('noUnlocks'))));
  };

  /* ---------- #/unlock : buy + enter code + catalogue ---------- */
  App.route(/^\/unlock$/, function () {
    var U = App.ui, root = h('div', { class: 'page narrow' });
    root.appendChild(h('h1', null, t('premiumAccess')));
    if (!App.premiumOn()) { root.appendChild(h('div', { class: 'card muted center' }, t('noResults'))); return root; }
    root.appendChild(App.unlockCard(null));
    var prem = App.publishedLectures().filter(App.isPremium);
    if (prem.length) { root.appendChild(U.head(t('premium'))); root.appendChild(h('div', { class: 'grid2' }, prem.map(U.lectureCard))); }
    var mine = App.premiumCard(); if (mine) root.appendChild(mine);
    return root;
  });
})();
