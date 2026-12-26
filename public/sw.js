/**
 * Guarda o app no aparelho na primeira visita. Depois, abre sempre a cópia guardada
 * e busca a versão nova em segundo plano: ela aparece na próxima vez que abrir.
 */
const CACHE = 'sorteador-de-bingo';
const PAGE = './';
const FILES = [PAGE, 'manifest.webmanifest', 'icone-192.png', 'icone-512.png'];

async function saveAll() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES);
  await globalThis.skipWaiting();
}

async function update(key) {
  const response = await fetch(key, { cache: 'no-cache' });
  if (response.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(key, response.clone());
  }
  return response;
}

async function ignoreFailure(promise) {
  try {
    await promise;
  } catch {
    // Sem internet não há o que atualizar.
  }
}

async function respond(key, fresh) {
  const saved = await caches.match(key);
  return saved ?? fresh;
}

globalThis.addEventListener('install', (event) => {
  event.waitUntil(saveAll());
});

globalThis.addEventListener('activate', (event) => {
  event.waitUntil(globalThis.clients.claim());
});

globalThis.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== globalThis.location.origin) return;
  const key = request.mode === 'navigate' ? PAGE : request.url;
  const fresh = update(key);
  event.respondWith(respond(key, fresh));
  event.waitUntil(ignoreFailure(fresh));
});
