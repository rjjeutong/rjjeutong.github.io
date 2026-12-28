/* Games home page service worker. Bump CACHE_NAME on every deploy.
 * Scope is the whole site, so this worker only touches the home page's own
 * files and leaves every game folder alone. */
'use strict';

var CACHE_NAME = 'games-home-v11';
var ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png'
];
var NETWORK_TIMEOUT_MS = 2500;

function isOurs(pathname) {
  return pathname === '/' || pathname === '/index.html' || pathname === '/manifest.webmanifest' || pathname.indexOf('/icons/') === 0;
}

/* GitHub Pages tells browsers to keep files for ten minutes. Always ask the
 * server again (a cheap 304 when nothing changed) so a new build is never
 * hidden behind a stale HTTP cache. */
function freshFetch(url) {
  return fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        return Promise.all(ASSETS.map(function (url) {
          return freshFetch(url).then(function (res) {
            if (!res || !res.ok) throw new Error('precache failed: ' + url);
            return cache.put(url, res);
          });
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME && k.indexOf('games-home-') === 0; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!isOurs(url.pathname)) return;
  var isPage = url.pathname === '/' || url.pathname === '/index.html';
  event.respondWith(isPage ? networkFirst(req) : cacheFirst(req));
});

function networkFirst(req) {
  var net = freshFetch(req.url).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
    }
    return res;
  });
  var timeout = new Promise(function (resolve) { setTimeout(resolve, NETWORK_TIMEOUT_MS, null); });
  return Promise.race([net.catch(function () { return null; }), timeout]).then(function (res) {
    if (res) return res;
    return caches.match(req)
      .then(function (cached) { return cached || caches.match('/index.html'); })
      .then(function (cached) { return cached || net; });
  });
}

function cacheFirst(req) {
  return caches.match(req).then(function (cached) {
    if (cached) return cached;
    return fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    });
  });
}
