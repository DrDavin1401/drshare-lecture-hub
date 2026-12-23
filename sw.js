/* Service worker: network-first for the app files (so edits show up), cached fallback when offline.
   Videos and other large media are not cached (they would exceed browser quotas and break seeking). */
var CACHE = 'lecture-hub-v16';
var SHELL = ['./', 'index.html', 'styles.css', 'data.js', 'calc.js', 'ui.js', 'views.js', 'practice.js', 'premium.js', 'files.js', 'register.js', 'members.js', 'accounts.js', 'access-codes.js', 'tools-ui.js', 'chestxray.js', 'xray-photos.js', 'admin.js', 'app.js', 'media/host.jpg', 'media/logo.png', 'media/copd_captions.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (/\.(mp4|webm|mp3|wav|pptx)$/i.test(url.pathname) || req.headers.get('range')) return;
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () { return caches.match(req).then(function (r) { return r || caches.match('index.html'); }); }));
});
