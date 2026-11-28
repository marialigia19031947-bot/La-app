// Modo sin conexión: guarda la app y la fuente retro la primera vez que se abre.
const CACHE = 'mi-centro-v1';
const ARCHIVOS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // Tipos de cambio: siempre de internet (nunca se guardan)
  if (u.hostname === 'open.er-api.com') return;
  // La app y la fuente: primero lo guardado, y se actualiza en segundo plano
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => {
    const red = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)); } return res; }).catch(() => hit);
    return hit || red;
  }));
});
