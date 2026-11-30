/* Service Worker de "Mi centro de control"
   - Funciona sin conexión: guarda la app la primera vez que se abre.
   - Pensado para GitHub Pages en /La-app/
   - Los datos personales de la app se almacenan en el dispositivo.
*/

const VERSION = 'v3';
const CACHE = 'mi-centro-' + VERSION;

const ARCHIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-48.png',
  'icons/icon-72.png',
  'icons/icon-96.png',
  'icons/icon-128.png',
  'icons/icon-144.png',
  'icons/icon-152.png',
  'icons/icon-192.png',
  'icons/icon-256.png',
  'icons/icon-384.png',
  'icons/icon-512.png',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png',
  'icons/icon-monochrome-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon.png'
];

const FUENTES = ['fonts.googleapis.com', 'fonts.gstatic.com'];

const SIN_CONEXION = () =>
  new Response('Sin conexión', {
    status: 503,
    statusText: 'Sin conexión',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache =>
        Promise.all(
          ARCHIVOS.map(url =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(claves =>
        Promise.all(
          claves
            .filter(c => c.startsWith('mi-centro-') && c !== CACHE)
            .map(c => caches.delete(c))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

function guardar(request, response) {
  if (response && (response.ok || response.type === 'opaque')) {
    const copia = response.clone();
    caches.open(CACHE)
      .then(c => c.put(request, copia))
      .catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const mismoOrigen = url.origin === self.location.origin;
  const esFuente = FUENTES.includes(url.hostname);

  if (!mismoOrigen === false && !esFuente) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('index.html').then(guardada => {
        const red = fetch(request)
          .then(r => {
            if (r && r.ok) guardar(new Request('index.html'), r);
            return r;
          })
          .catch(() => null);

        if (guardada) {
          event.waitUntil(red);
          return guardada;
        }

        return red.then(r => r || caches.match('./'))
          .then(r => r || SIN_CONEXION());
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: mismoOrigen }).then(guardada => {
      const red = fetch(request)
        .then(r => guardar(request, r))
        .catch(() => null);

      if (guardada) {
        event.waitUntil(red);
        return guardada;
      }

      return red.then(r => r || SIN_CONEXION());
    })
  );
});
