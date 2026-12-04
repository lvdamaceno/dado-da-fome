// Service worker: guarda o app para funcionar offline.
// Troque o número da versão ao publicar mudanças para atualizar o cache.
const CACHE = 'dado-da-fome-v3';
const ASSETS = ['./', 'index.html', 'style.css', 'config.json', 'app.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/favicon.svg', 'icons/favicon-32.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Rede primeiro (sempre pega a versão nova), cache como reserva offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});
