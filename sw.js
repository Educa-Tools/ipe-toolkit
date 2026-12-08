/* Esplora · copia sin conexión de las herramientas.
   Con red: siempre la versión nueva de la web, y se guarda una copia.
   Sin red: se abre la última copia guardada en este dispositivo.
   Solo guarda archivos de esta web; no guarda nada del alumnado. */
var CACHE = 'esplora-sin-conexion-v1';
var BASICOS = [
  'fuentes/fuentes.css',
  'fuentes/fraunces-normal-latin.woff2',
  'fuentes/fraunces-normal-latin-ext.woff2',
  'fuentes/fraunces-cursiva-latin.woff2',
  'fuentes/fraunces-cursiva-latin-ext.woff2',
  'fuentes/inter-normal-latin.woff2',
  'fuentes/inter-normal-latin-ext.woff2',
  'marca/simbolo-oliva.svg',
  'marca/logo-horizontal-oliva.svg',
  'marca/logo-horizontal-crema.svg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(BASICOS); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (claves) {
    return Promise.all(claves.filter(function (k) {
      return k.indexOf('esplora-sin-conexion-') === 0 && k !== CACHE;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* Cada herramienta pide que se guarde ella misma (y, si las usa, sus librerías). */
self.addEventListener('message', function (e) {
  var lista = e.data && e.data.guardar;
  if (!Array.isArray(lista)) return;
  var propias = lista.filter(function (u) {
    try { return new URL(u, self.location).origin === self.location.origin; } catch (x) { return false; }
  });
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(propias.map(function (u) { return c.add(u).catch(function () {}); }));
  }));
});

self.addEventListener('fetch', function (e) {
  var pet = e.request;
  if (pet.method !== 'GET' || new URL(pet.url).origin !== self.location.origin) return;
  e.respondWith(fetch(pet).then(function (resp) {
    if (resp.ok) {
      var copia = resp.clone();
      caches.open(CACHE).then(function (c) { c.put(pet, copia); });
    }
    return resp;
  }).catch(function () {
    return caches.match(pet, { ignoreSearch: true }).then(function (r) {
      return r || Response.error();
    });
  }));
});
