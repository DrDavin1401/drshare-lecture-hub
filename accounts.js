/* ==========================================================================
   Student accounts (username + password) for premium content.
   The host makes an account in Admin → Accounts after payment, sends the login to the student,
   downloads members.js and publishes it. members.js holds only a salted PBKDF2 check value per
   account (no password, no name). Signing in unlocks the plan's content on that device, with the
   same expiry rules as access codes. Like codes, this is a "soft lock" (see premium.js).
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, icon = App.icon, C = window.CALC, U = App.ui;
  var ITER = 150000, enc = new TextEncoder();
  var LIVE_URL = 'https://drdavin1401.github.io/drshare-lecture-hub/';

  /* ---------- helpers ---------- */
  function b64(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function normUser(u) { return String(u || '').trim().toLowerCase().replace(/\s+/g, ''); }
  function normPass(p) { return String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }     // passwords are made like codes: case and dashes do not matter
  function userId(u) { return C.sha256('dls-m1|' + normUser(u)); }
  function randomSalt() { var a = new Uint8Array(16); crypto.getRandomValues(a); return a; }
  function derive(pass, salt) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('https'));
    return crypto.subtle.importKey('raw', enc.encode(normPass(pass)), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: ITER }, k, 256); })
      .then(b64);
  }
  function expired(exp) { return exp && new Date(exp + 'T23:59:59').getTime() < Date.now(); }
  function siteUrl() { return (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) ? LIVE_URL : location.origin + location.pathname; }
  function planOf(id) { return (App.db.plans || []).filter(function (p) { return p.id === id; })[0]; }

  /* every account the app knows: published members.js (minus ones the host removed) + accounts made in this browser's Admin */
  function entries() {
    var gone = {}, out = {};
    (App.db.membersRemoved || []).forEach(function (id) { gone[id] = 1; });
    ((window.MEMBERS && window.MEMBERS.users) || []).forEach(function (u) { if (!gone[u.id]) out[u.id] = { id: u.id, s: u.s, v: u.v, sc: u.sc, d: u.d || 0, e: u.e || '', published: true, fromFile: true }; });
    (App.db.members || []).forEach(function (m) { out[m.id] = m; });
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  /* used by premium.js: these join the list of hashes that can unlock content */
  App.memberKnown = function () { return entries().map(function (m) { return { h: 'm:' + m.id, scope: m.sc, exp: m.e || '', d: m.d || 0 }; }); };

  /* ---------- student side ---------- */
  App.memberSignIn = function (username, password) {
    var id = userId(username);
    if (normUser(username).length < 3 || normPass(password).length < 8) return Promise.resolve({ ok: false, msg: t('loginWrong') });
    var m = entries().filter(function (x) { return x.id === id; })[0];
    if (!m) return Promise.resolve({ ok: false, msg: t('loginWrong') });
    return derive(password, unb64(m.s)).then(function (v) {
      if (v !== m.v) return { ok: false, msg: t('loginWrong') };
      if (expired(m.e)) return { ok: false, msg: t('loginExpired') };
      var hh = 'm:' + id, have = App.user.unlocks.filter(function (u) { return u.h === hh; })[0];
      if (have) { have.scope = m.sc; have.off = false; }                       // signing in again never restarts the "days from first use" clock
      else App.user.unlocks.push({ h: hh, scope: m.sc, date: new Date().toISOString(), exp: m.d ? C.addDays(App.today(), m.d) : '', via: 'account' });
      App.user.member = { id: id, name: String(username).trim() };
      App.saveUser();
      return { ok: true, member: m };
    });
  };
  App.memberSignOut = function () {
    App.user.unlocks.forEach(function (u) { if (String(u.h).indexOf('m:') === 0) u.off = true; });
    App.user.member = null; App.saveUser();
  };
  App.memberUnlocks = function () { return App.activeUnlocks().filter(function (u) { return String(u.h).indexOf('m:') === 0; }); };

  /* a small card for the Me page / unlock page */
  App.memberCard = function () {
    var me = App.user.member;
    if (me) return h('div', { class: 'card row wrap between' }, h('div', null, h('small', { class: 'muted' }, t('signedInAs')), h('div', null, h('b', null, me.name))),
      h('div', { class: 'row wrap' }, h('a', { class: 'btn ghost sm', href: '#/signin' }, icon('lock', 16), t('account')), h('button', { class: 'btn ghost sm', type: 'button', onclick: function () { App.memberSignOut(); App.toast(t('signedOutDone'), 'ok'); App.buildShell(); App.render(); } }, t('signOut'))));
    return h('div', { class: 'card row wrap between' }, h('span', null, t('haveAccount')), h('a', { class: 'btn primary sm', href: '#/signin' }, icon('lock', 16), t('signIn')));
  };

  App.route(/^\/signin$/, function () {
    var root = h('div', { class: 'page narrow' }), me = App.user.member;
    root.appendChild(h('h1', null, me ? t('account') : t('signIn')));
    if (me) {
      var mine = App.memberUnlocks(), known = {}; App.memberKnown().forEach(function (c) { known[c.h] = c; });
      root.appendChild(h('div', { class: 'card' }, h('small', { class: 'muted' }, t('signedInAs')), h('h2', { style: { margin: '2px 0 8px' } }, me.name),
        mine.length ? h('ul', { class: 'plain' }, mine.map(function (u) { var k = known[u.h]; return h('li', null, icon('check', 14), ' ', App.scopeLabel(u.scope), (u.exp || (k && k.exp)) ? h('small', { class: 'muted' }, ' · ' + t('expires') + ' ' + App.fmtDate(u.exp || k.exp)) : null); }))
          : h('p', { class: 'bad small' }, t('loginExpired')),
        h('div', { class: 'row wrap' }, h('a', { class: 'btn primary', href: '#/lectures' }, icon('play', 18), t('lectures')),
          h('button', { class: 'btn ghost', type: 'button', onclick: function () { App.memberSignOut(); App.toast(t('signedOutDone'), 'ok'); App.buildShell(); App.render(); } }, t('signOut')))));
      return root;
    }
    var user = h('input', { type: 'text', autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', required: true, 'aria-label': t('username') });
    var pass = h('input', { type: 'password', autocomplete: 'current-password', autocapitalize: 'characters', spellcheck: 'false', required: true, 'aria-label': t('password') });
    var msg = h('p', { class: 'bad small', role: 'alert' }), btn = h('button', { class: 'btn primary lg', type: 'submit' }, icon('lock', 18), t('signIn'));
    root.appendChild(h('form', { class: 'card form narrow-card', onsubmit: function (e) {
      e.preventDefault(); msg.textContent = ''; btn.disabled = true;
      App.memberSignIn(user.value, pass.value).then(function (r) {
        btn.disabled = false; if (!r.ok) { msg.textContent = r.msg; return; }
        App.toast(t('unlocked'), 'ok'); App.buildShell(); App.go('/me');
      }).catch(function () { btn.disabled = false; msg.textContent = t('loginNeedsHttps'); });
    } }, h('div', { class: 'row' }, icon('lock', 24), h('h2', { style: { margin: 0 } }, t('accountSignIn'))),
      h('label', { class: 'fld' }, h('span', null, t('username')), user), h('label', { class: 'fld' }, h('span', null, t('password')), pass), msg, btn,
      h('p', { class: 'muted small' }, t('loginHint'))));
    root.appendChild(h('div', { class: 'card muted small' }, h('a', { href: '#/register' }, t('registerPay')), ' · ', h('a', { href: '#/unlock' }, t('enterCode'))));
    return root;
  });

  /* ---------- host side: Admin → Accounts ---------- */
  var lastMade = null;       // { name, username, password, plan } shown once; never saved anywhere
  function loginMsg(r) {
    var p = r.plan;
    return 'Hello ' + r.name + ', your ' + App.db.settings.appName + ' account is ready.\nWebsite: ' + siteUrl() + '#/signin\nUsername: ' + r.username + '\nPassword: ' + r.password + '\n' +
      (p ? 'Plan: ' + p.name_en + (p.days ? ' — valid for ' + p.days + ' days from your first sign-in.' : ' — no time limit.') + '\n' : '') +
      'Please keep this private and do not share it.\n— ' + App.db.settings.hostName;
  }
  function suggest(name) { var s = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12); return (s || 'student') + String(Math.floor(10 + Math.random() * 90)); }
  function buildFile() {
    var users = entries().map(function (m) { var o = { id: m.id, s: m.s, v: m.v, sc: m.sc }; if (m.d) o.d = m.d; if (m.e) o.e = m.e; return o; });
    return '/* Student accounts: salted PBKDF2 check values only (no passwords, no names). Generated ' + App.today() + ' */\nwindow.MEMBERS = ' + JSON.stringify({ v: 1, users: users }) + ';\n';
  }
  function localRecord(m) {                 // make an editable copy of an account that only exists in the published file
    var mine = (App.db.members || []).filter(function (x) { return x.id === m.id; })[0];
    if (mine) return mine;
    mine = { id: m.id, s: m.s, v: m.v, sc: m.sc, d: m.d || 0, e: m.e || '', name: '(from the published file)', username: '', plan: '', created: '', published: true };
    App.db.members.push(mine); return mine;
  }

  App.accountsPanel = function (rerender) {
    var box = h('div'), list = entries();
    box.appendChild(h('h2', null, 'Student accounts'));
    box.appendChild(h('div', { class: 'card tint' }, h('p', null, h('b', null, 'How it works: '), 'after a student pays, create their account here, send them the login message, then publish. They open the site, tap Sign in, and the plan\'s lectures unlock on their phone for as many days as the plan says (counted from their first sign-in).'),
      h('p', { class: 'muted small' }, 'Passwords are made by the app and shown only once (the app keeps only a one-way check value). Use the same computer and browser each time, and keep an Admin → Data backup. It is a soft lock, like access codes.')));

    if (lastMade) {
      var made = lastMade, ta = h('textarea', { rows: 8, readonly: true, 'aria-label': 'Login message' }); ta.value = loginMsg(made);
      box.appendChild(h('div', { class: 'card tint' }, h('h3', null, made.reset ? 'New password for ' + made.name : 'Account created for ' + made.name),
        h('p', { class: 'bad small' }, 'Copy this message now. The password is shown only this once.'), ta,
        h('div', { class: 'row wrap' }, h('button', { class: 'btn primary', type: 'button', onclick: function () { App.copy(ta.value); App.toast('Login message copied. Paste it to ' + made.name + '.', 'ok'); } }, icon('copy', 16), 'Copy login message'),
          h('button', { class: 'btn ghost', type: 'button', onclick: function () { lastMade = null; rerender(); } }, 'Done, hide it')),
        h('p', { class: 'muted small' }, 'This account works for students only after you download members.js below and publish it.')));
    }

    // 1 · create
    var plans = App.db.plans || [];
    var nameIn = h('input', { type: 'text', placeholder: 'Student name (only you see it)', 'aria-label': 'Student name' }), userIn = h('input', { type: 'text', autocapitalize: 'none', spellcheck: 'false', placeholder: 'username', 'aria-label': 'Username' }), touched = false;
    var planSel = h('select', { 'aria-label': 'Plan' }, plans.map(function (p) { return h('option', { value: p.id }, p.name_en + (p.days ? ' (' + p.days + ' days)' : ' (lifetime)')); }));
    nameIn.addEventListener('input', function () { if (!touched) userIn.value = nameIn.value.trim() ? suggest(nameIn.value) : ''; });
    userIn.addEventListener('input', function () { touched = true; });
    function create() {
      var plan = planOf(planSel.value), name = nameIn.value.trim(), uname = normUser(userIn.value);
      if (!plan) { App.toast('Choose a plan first (Admin → Plans).', 'bad'); return; }
      if (!name) { App.toast('Enter the student\'s name.', 'bad'); return; }
      if (!/^[a-z0-9._-]{3,30}$/.test(uname)) { App.toast('Username: 3 to 30 letters, digits, dot, dash or underscore.', 'bad'); return; }
      var id = userId(uname); if (entries().some(function (m) { return m.id === id; })) { App.toast('That username is already used. Choose another.', 'bad'); return; }
      var pw = App.makeCode(), salt = randomSalt();
      derive(pw, salt).then(function (v) {
        App.db.membersRemoved = (App.db.membersRemoved || []).filter(function (x) { return x !== id; });
        App.db.members.push({ id: id, s: b64(salt), v: v, sc: plan.scope, d: plan.days || 0, e: '', name: name, username: uname, plan: plan.id, created: new Date().toISOString(), published: false });
        App.saveDb(); lastMade = { name: name, username: uname, password: pw, plan: plan }; rerender();
      }).catch(function () { App.toast('Accounts need a secure page (https). Open the live site address.', 'bad'); });
    }
    box.appendChild(h('div', { class: 'card form' }, h('h3', null, '1 · Create an account'),
      h('div', { class: 'fields' }, h('label', { class: 'fld' }, h('span', null, 'Student name'), nameIn), h('label', { class: 'fld' }, h('span', null, 'Plan'), planSel), h('label', { class: 'fld wide' }, h('span', null, 'Username'), userIn)),
      h('button', { class: 'btn primary', type: 'button', onclick: create }, icon('plus', 16), 'Create account and password')));

    // 2 · list
    var tb = h('div', { class: 'card tablecard' });
    if (!list.length) tb.appendChild(h('p', { class: 'muted' }, 'No accounts yet.'));
    else tb.appendChild(h('table', { class: 'table admin' }, h('thead', null, h('tr', null, ['Student', 'Username', 'Plan', 'Ends on', 'Status', ''].map(function (x) { return h('th', null, x); }))), h('tbody', null, list.map(function (m) {
      var p = planOf(m.plan), endIn = h('input', { type: 'date', value: m.e || '', 'aria-label': 'Ends on', onchange: function (e) { var r = localRecord(m); r.e = e.target.value; r.published = false; App.saveDb(); rerender(); } });
      return h('tr', null, h('td', null, h('b', null, m.name || '—'), m.created ? h('br') : null, m.created ? h('small', { class: 'muted' }, App.fmtDate(m.created)) : null),
        h('td', null, m.username ? h('code', null, m.username) : h('small', { class: 'muted' }, 'id ' + m.id.slice(0, 6))), h('td', null, p ? p.name_en : App.scopeLabel(m.sc) + (m.d ? ' · ' + m.d + ' days' : '')), h('td', null, endIn),
        h('td', null, m.published ? U.badge('published', 'ok') : U.badge('not published', 'warn'), expired(m.e) ? U.badge('ended', 'warn') : null),
        h('td', { class: 'actions' },
          m.username ? h('button', { class: 'icon-btn', 'aria-label': 'New password', title: 'New password', onclick: function () {
            var pw = App.makeCode(), salt = randomSalt();
            derive(pw, salt).then(function (v) { var r = localRecord(m); r.s = b64(salt); r.v = v; r.published = false; App.saveDb(); lastMade = { name: m.name, username: m.username, password: pw, plan: p, reset: true }; rerender(); });
          } }, icon('lock', 16)) : null,
          h('button', { class: 'icon-btn danger', 'aria-label': 'Remove account', title: 'Remove account', onclick: function () {
            App.confirm('Remove the account of “' + (m.name || m.username || 'this student') + '”? After you publish the new members.js they can no longer unlock content.', function () {
              App.db.members = (App.db.members || []).filter(function (x) { return x.id !== m.id; });
              if (m.published || m.fromFile || ((window.MEMBERS && window.MEMBERS.users) || []).some(function (u) { return u.id === m.id; })) { App.db.membersRemoved = App.db.membersRemoved || []; if (App.db.membersRemoved.indexOf(m.id) < 0) App.db.membersRemoved.push(m.id); }
              App.saveDb(); rerender();
            }, 'Remove');
          } }, icon('trash', 16))));
    }))));
    box.appendChild(h('h3', null, '2 · Accounts (' + list.length + ')')); box.appendChild(tb);

    // 3 · publish
    box.appendChild(h('div', { class: 'card' }, h('h3', null, '3 · Publish the accounts so students can sign in'),
      h('ol', null, h('li', null, 'Click “Download members.js”. It holds only salted check values, no passwords and no names.'),
        h('li', null, 'Put it in the app folder (Lecture App Online) in place of the old members.js and run Publish to GitHub, or tell Claude “publish members”.'),
        h('li', null, 'Send each student their login message. They open the site, tap Sign in, and the lectures unlock.'),
        h('li', null, 'To stop someone: remove the account above, download a fresh members.js and publish again.')),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn primary', type: 'button', onclick: function () {
        (App.db.members || []).forEach(function (m) { m.published = true; }); App.saveDb();
        App.download('members.js', buildFile(), 'text/javascript'); rerender();
      } }, icon('download', 16), 'Download members.js')),
      h('p', { class: 'muted small' }, 'The new file replaces the old one completely, so always download it from the computer where you made the accounts. Accounts already in the published file are kept unless you remove them.')));
    return box;
  };
})();
