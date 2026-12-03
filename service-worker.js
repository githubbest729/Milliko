/* ==========================================================
   Milli Centh — Service Worker
   - Precache the app shell
   - Navigation: network-first (timeout) → cache → offline.html
   - Static assets / JSON / images: stale-while-revalidate
   - Versioned cache cleanup on activate
   All URLs resolve against the SW scope, so this works under
   /Milliko/ on GitHub Pages and on a root custom domain.
   ========================================================== */

const VERSION = 'v1.0.0';
const PRECACHE = `mc-precache-${VERSION}`;
const RUNTIME = `mc-runtime-${VERSION}`;
const CACHE_PREFIX = 'mc-';
const NAV_TIMEOUT_MS = 4000;

// Optional legacy fallback (see cache-polyfill.js)
if (typeof Cache !== 'undefined' && !Cache.prototype.addAll) {
  try { importScripts('cache-polyfill.js'); } catch (e) { /* ignore */ }
}

const SCOPE = self.registration ? self.registration.scope : new URL('./', self.location).href;
const url = (path) => new URL(path, SCOPE).href;

// Critical: install fails if these cannot be cached.
const CORE_ASSETS = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'sw-register.js',
  'manifest.webmanifest'
].map(url);

// Best effort: cached if present, ignored if missing (files are added in later phases / by the asset generator).
const OPTIONAL_ASSETS = [
  'offline.html',
  'loading.html',
  '404.html',
  'config.json',
  'data/portfolio.json',
  'data/feature-flags.json',
  'js/config.js',
  'js/workers/data-worker.js',
  'favicon.ico',
  'apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png',
  'icons/favicon-32x32.png',
  'assets/images/miliko.png'
].map(url);

const OFFLINE_URL = url('offline.html');
const INDEX_URL = url('index.html');

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    await cache.addAll(CORE_ASSETS.map((u) => new Request(u, { cache: 'reload' })));
    await Promise.allSettled(OPTIONAL_ASSETS.map(async (u) => {
      const res = await fetch(new Request(u, { cache: 'reload' }));
      if (res.ok) await cache.put(u, res);
    }));
    // Do NOT skipWaiting automatically: the page offers a "Refresh" toast instead.
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([PRECACHE, RUNTIME]);
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(CACHE_PREFIX) && !keep.has(n)).map((n) => caches.delete(n)));
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.enable(); } catch (e) { /* ignore */ }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const type = event.data && event.data.type;
  if (type === 'SKIP_WAITING') self.skipWaiting();
  if (type === 'GET_VERSION' && event.ports[0]) event.ports[0].postMessage({ version: VERSION });
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const reqUrl = new URL(request.url);
  if (!/^https?:$/.test(reqUrl.protocol)) return;

  // Page navigations
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(event));
    return;
  }

  const sameOrigin = reqUrl.origin === self.location.origin;
  const isHeroFallback = reqUrl.hostname === 'raw.githubusercontent.com';

  if (sameOrigin || isHeroFallback) {
    event.respondWith(staleWhileRevalidate(event, request));
  }
  // Everything else (analytics, third-party): let the browser handle it.
});

async function handleNavigation(event) {
  const cache = await caches.open(PRECACHE);
  try {
    const preload = event.preloadResponse ? await event.preloadResponse : null;
    if (preload) return preload;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), NAV_TIMEOUT_MS);
    const res = await fetch(event.request, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok && new URL(event.request.url).origin === self.location.origin) {
      const copy = res.clone();
      event.waitUntil(caches.open(RUNTIME).then((c) => c.put(event.request, copy)));
    }
    return res;
  } catch (err) {
    const runtime = await caches.open(RUNTIME);
    return (
      (await runtime.match(event.request, { ignoreSearch: true })) ||
      (await cache.match(event.request, { ignoreSearch: true })) ||
      (await cache.match(INDEX_URL)) ||
      (await cache.match(OFFLINE_URL)) ||
      new Response('<h1>Offline</h1><p>Please reconnect and try again.</p>', {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      })
    );
  }
}

async function staleWhileRevalidate(event, request) {
  const precache = await caches.open(PRECACHE);
  const runtime = await caches.open(RUNTIME);
  const cached = (await runtime.match(request)) || (await precache.match(request, { ignoreSearch: true }));

  const network = fetch(request)
    .then((res) => {
      // Cache OK same-origin responses and opaque/CORS image responses
      if (res && (res.ok || res.type === 'opaque')) runtime.put(request, res.clone());
      return res;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  const fresh = await network;
  if (fresh) return fresh;
  return new Response('', { status: 504, statusText: 'Offline and not cached' });
}
