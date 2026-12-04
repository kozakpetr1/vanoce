'use strict';

/* =========================================================
   Service worker – Dopis Ježíškovi
   Strategie: síť napřed (aby byla vždy nejnovější verze),
   při výpadku nebo pomalé síti se použije uložená kopie.
   Při změně seznamu souborů zvyšte VERSION.
   ========================================================= */

const VERSION = 'v1';
const CACHE = `jeziskovo-prani-${VERSION}`;
const NETWORK_TIMEOUT_MS = 3000;

const PRECACHE = [
  './',
  'index.html',
  'style.css',
  'script.js',
  'site.webmanifest',
  'favicon.svg',
  'favicon.ico',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'fonts/lora-latin.woff2',
  'fonts/lora-latin-ext.woff2',
  'fonts/lora-italic-latin.woff2',
  'fonts/lora-italic-latin-ext.woff2',
  'fonts/great-vibes-latin.woff2',
  'fonts/great-vibes-latin-ext.woff2',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('jeziskovo-prani-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS);
    fetch(request).then(
      response => { clearTimeout(timer); resolve(response); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const isNavigation = request.mode === 'navigate';

  try {
    const response = await fetchWithTimeout(request);
    // ukládáme jen úspěšné odpovědi z vlastního webu
    if (response.ok && response.type === 'basic') {
      const key = isNavigation ? 'index.html' : request;
      cache.put(key, response.clone());
    }
    return response;
  } catch {
    const cached = isNavigation
      ? await cache.match('index.html')
      : await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    return new Response('Jste offline a tento soubor zatím není uložený.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(request));
});
