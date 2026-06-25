'use strict';

// Sube la versión al cambiar archivos del shell para forzar una recarga limpia.
var CACHE_VERSION = 'emergencia-ve-v6';

var APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icon.svg'
];

// Instala: cachea el app shell.
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      return cache.addAll(APP_SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

// Activa: limpia cachés de versiones anteriores.
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (claves) {
      return Promise.all(
        claves.filter(function (k) { return k !== CACHE_VERSION; })
          .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// Estrategia única: stale-while-revalidate para todo el mismo origen.
// Sirve la copia cacheada al instante (rápido y offline) y, si hay red,
// actualiza la caché en segundo plano para la próxima carga. Así los
// cambios en app.js / styles.css / data.json se propagan sin tener que
// subir la versión a mano.
self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_VERSION).then(function (cache) {
      return cache.match(req).then(function (cacheada) {
        var red = fetch(req).then(function (resp) {
          if (resp && resp.ok && resp.type === 'basic') {
            cache.put(req, resp.clone());
          }
          return resp;
        }).catch(function () {
          // Sin conexión: usa la caché; para navegaciones, el index.
          return cacheada || (req.mode === 'navigate'
            ? cache.match('./index.html')
            : undefined);
        });
        // Devuelve la caché de inmediato si existe; si no, espera la red.
        return cacheada || red;
      });
    })
  );
});
