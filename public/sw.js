/* Escuadron 1947 - service worker
   Precache de todos los assets con un VERSION unico (lo escribe tools/version.mjs
   antes de cada deploy), network-first para html/js/css y cache-first para
   fuentes e iconos. Se actualiza solo: skipWaiting + clients.claim. */

const VERSION = 'c47ac4fb705e';
const ASSETS = ["css/style.css","fonts/PressStart2P.woff2","icons/apple-touch-icon-180.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","index.html","js/audio.js","js/bosses.js","js/config.js","js/enemies.js","js/game.js","js/hud.js","js/input.js","js/intro.js","js/kaneda.js","js/main.js","js/menus.js","js/player.js","js/pwa.js","js/ranking.js","js/render.js","js/scenery.js","js/share.js","js/songs.js","js/sprites.js","manifest.webmanifest"];

const CACHE = 'esc1947-' + VERSION;
const CORE = ['./'].concat((Array.isArray(ASSETS) ? ASSETS : []).map(a => './' + a));

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.allSettled(CORE.map(u => c.add(new Request(u, {cache: 'reload'}))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys())
      if (k.startsWith('esc1947-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
    for (const c of await self.clients.matchAll({type: 'window'}))
      c.postMessage({type: 'sw:activate', version: VERSION});
  })());
});

const inmutable = p => p.includes('/fonts/') || p.includes('/icons/');
/* las respuestas del ranking nunca se cachean */
const SIN_CACHE = p => p.startsWith('/top') || p.startsWith('/start') || p.startsWith('/level') || p.startsWith('/submit');

async function serve(req, url) {
  if(SIN_CACHE(url.pathname))return fetch(req);
  const cache = await caches.open(CACHE);
  if (inmutable(url.pathname)) {
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  }
  try {
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, {ignoreSearch: true});
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const idx = await cache.match('./index.html');
      if (idx) return idx;
    }
    throw err;
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(serve(req, url));
});
