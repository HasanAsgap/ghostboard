/* GhostBoard service worker — app-shell cache, optional by design.
 *
 * The app works fully without this file (open index.html straight from
 * disk). When served over HTTP(S), the service worker caches the shell
 * so the board opens offline. It never blocks the page: if registration
 * fails, app.js catches it and carries on. Cache version is bumped
 * manually when the shell changes.
 */

'use strict';

var CACHE = 'ghostboard-v2';
var SHELL = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'price-check.js',
  'sync-packet.js',
  'qr.js',
  'manifest.webmanifest',
  'icon.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(SHELL);
    }).catch(function () { /* cache is best-effort only */ })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE;
      }).map(function (k) {
        return caches.delete(k);
      }));
    })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then(function (hit) {
      return hit || fetch(event.request);
    }).catch(function () {
      /* Offline and not cached: only a navigation may fall back to the
       * app shell. Serving index.html as a script or stylesheet would
       * make the browser parse HTML as JS ("Unexpected token '<'"). */
      if (event.request.mode === 'navigate') return caches.match('index.html');
      return Response.error();
    })
  );
});
