// Só mostra um aviso quando falta internet. Nada do acervo fica guardado no
// aparelho, e a versão nova do site aparece assim que é publicada.
const CACHE = 'offline-v1';
const PAGINA = '/offline.html';

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(PAGINA, { cache: 'reload' }))));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((nomes) =>
    Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n)))));
});

self.addEventListener('fetch', (ev) => {
  if (ev.request.mode !== 'navigate') return;
  ev.respondWith(fetch(ev.request).catch(() => caches.match(PAGINA)));
});
