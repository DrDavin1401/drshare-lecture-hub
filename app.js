/* ==========================================================================
   App shell: header, sidebar, bottom tabs, footer, preferences, boot
   ========================================================================== */
(function () {
  'use strict';
  var App = window.App, h = App.h, t = App.t, icon = App.icon;

  var NAV = [['home', '/home', 'home'], ['lectures', '/lectures', 'book'], ['practice', '/practice', 'target'], ['tools', '/tools', 'calc'], ['me', '/me', 'user']];
  var MORE = [['live', '/live', 'radio'], ['resources', '/resources', 'folder'], ['ai', '/ai', 'sparkle'], ['register', '/register', 'award'], ['ask', '/ask', 'msg'], ['about', '/about', 'info']];
  var AREA = { home: 'home', '': 'home', lectures: 'lectures', lecture: 'lectures', practice: 'practice', quiz: 'practice', cases: 'practice', case: 'practice', flash: 'practice', tools: 'tools', tool: 'tools', me: 'me', live: 'live', resources: 'resources', ai: 'ai', register: 'register', ask: 'ask', about: 'about', admin: 'admin' };

  App.applyPrefs = function () {
    var u = App.user, th = u.theme === 'auto' ? (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : u.theme;
    document.documentElement.lang = App.lang();
    document.documentElement.setAttribute('data-theme', th);
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', th === 'dark' ? '#0A3F9E' : '#0A4FC4');
  };

  // language picker (English / Khmer / French), used in the header and on the Me page
  App.langSelect = function (cls) {
    return h('label', { class: 'langwrap ' + (cls || '') }, icon('globe', 18), h('select', { class: 'langsel-input', 'aria-label': t('language'), value: App.lang(), onchange: function (e) {
      App.user.lang = e.target.value; App.saveUser(); App.applyPrefs(); App.buildShell(); App.render();
    } }, App.LANGS.map(function (x) { return h('option', { value: x[0] }, x[1]); })));
  };

  /* the name of the book / course / topic shown under the app name (Admin > Settings). Empty = hidden. */
  App.bookName = function () { var v = App.db.settings.bookName; return (v === undefined ? 'Pulmonology Lecture Book' : String(v)).trim(); };

  App.buildShell = function () {
    var s = App.db.settings, u = App.user, app = document.getElementById('app');
    var view = document.getElementById('view') || h('main', { id: 'view', tabindex: '-1' });
    var q = h('input', { type: 'search', placeholder: t('search'), 'aria-label': t('search') });
    var header = h('header', { class: 'topbar' },
      h('a', { class: 'brand', href: '#/home' }, h('span', { class: 'logo-chip' }, h('img', { src: 'media/logo.png', alt: '', width: 60, height: 40 })), h('span', { class: 'names' }, h('span', { class: 'name' }, s.appName), App.bookName() ? h('small', { class: 'book' }, icon('book', 13), h('span', null, App.bookName())) : null)),
      h('form', { class: 'searchbox', role: 'search', onsubmit: function (e) { e.preventDefault(); App.go('/search?q=' + encodeURIComponent(q.value.trim())); } }, icon('search', 18), q),
      h('span', { class: 'spacer' }),
      h('div', { class: 'top-actions' },
        App.langSelect('langsel'),
        h('button', { class: 'icon-btn', 'aria-label': t('theme'), onclick: function () { var dark = document.documentElement.getAttribute('data-theme') === 'dark'; u.theme = dark ? 'light' : 'dark'; App.saveUser(); App.applyPrefs(); App.buildShell(); } }, icon(document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon', 20)),
        App.deferredInstall ? h('button', { class: 'btn accent sm', onclick: function () { App.deferredInstall.prompt(); App.deferredInstall = null; App.buildShell(); } }, icon('download', 16), t('install')) : null));

    function link(x, cls) { return h('a', { href: '#' + x[1], 'data-nav': x[0], class: cls || '' }, icon(x[2], 22), h('span', null, t(x[0]))); }
    var side = h('nav', { class: 'sidebar', 'aria-label': 'Main' }, NAV.slice(0, 4).map(function (x) { return link(x); }), h('hr'), MORE.map(function (x) { return link(x); }), h('hr'), link(NAV[4]), link(['admin', '/admin', 'lock']));
    var tabs = h('nav', { class: 'tabbar', 'aria-label': 'Main' }, NAV.map(function (x) { return link(x); }));
    var footer = h('footer', { class: 'footer' },
      h('p', null, t('disclaimer')),
      h('p', null, h('b', null, 'SAVE • SHARE • FOLLOW ' + s.channel)),
      h('p', null, h('a', { href: '#/about' }, s.hostName + ' · ' + t('hostRole')), h('a', { href: '#/ask' }, t('ask')), h('a', { href: '#/selftest' }, t('selfTest')), h('a', { href: '#/admin' }, t('admin'))));
    var skip = h('a', { class: 'skip', href: '#', onclick: function (e) { e.preventDefault(); view.focus(); } }, 'Skip to content');
    app.replaceChildren(skip, header, h('div', { class: 'layout' }, side, h('div', { class: 'content' }, view, footer)), tabs);
    App.markNav();
  };

  App.markNav = function () {
    var area = AREA[App.parse().path.split('/')[1] || ''] || '';
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === area); if (a.getAttribute('data-nav') === area) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  };
  App.afterRender = function () {
    App.markNav();
    var v = document.getElementById('view'), h1 = v && v.querySelector('h1');
    var name = App.db.settings.appName;
    document.title = h1 && h1.textContent !== name ? h1.textContent + ' · ' + name : name;
  };

  /* ---------- boot ---------- */
  if (App.db.guide) Object.keys(App.db.guide).forEach(function (k) { if (window.GUIDE[k]) { Object.keys(window.GUIDE[k]).forEach(function (x) { delete window.GUIDE[k][x]; }); Object.assign(window.GUIDE[k], App.db.guide[k]); } });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.deferredInstall = e; App.buildShell(); });
  window.addEventListener('hashchange', App.render);
  if (window.matchMedia) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (App.user.theme === 'auto') App.applyPrefs(); }); } catch (e) {} }
  App.applyPrefs(); App.buildShell(); App.render();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
