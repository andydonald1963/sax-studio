/* Sax Studio service worker.
   The cache name follows the build number. Bump VERSION with each
   release so a tablet picks up the new copy the next time it is online. */
const VERSION = '44';
const CACHE = 'sax-studio-v' + VERSION;
const BASE = new URL('.', self.location).href;

const PRECACHE = [
  './',
  'index.html',
  'README.md',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/icon-192-maskable.png',
  'icons/icon-192.png',
  'icons/icon-512-maskable.png',
  'icons/icon-512.png',
  'manifest.webmanifest',
  'smooth.js',
  'sw.js',
  'practice/CREDITS.md',
  'practice/README.md',
  'practice/app.js',
  'practice/bridge.js',
  'practice/cover-sax-duotone.jpg',
  'practice/cover.jpg',
  'practice/fonts.css',
  'practice/help.js',
  'practice/index.html',
  'practice/lib/Tone.js',
  'practice/lib/vexflow.js',
  'practice/licences/OFL-archivo-narrow.txt',
  'practice/licences/OFL-barlow-condensed.txt',
  'practice/licences/OFL-eb-garamond.txt',
  'practice/licences/OFL-league-gothic.txt',
  'practice/licences/OFL-libre-franklin.txt',
  'practice/licences/OFL-news-cycle.txt',
  'practice/licences/OFL-playfair-display.txt',
  'practice/licences/SALAMANDER_LICENSE.txt',
  'practice/licences/TONE_LICENSE.txt',
  'practice/licences/VCSL_LICENSE.txt',
  'practice/licences/VEXFLOW_LICENSE.txt',
  'practice/longtones.js',
  'practice/samples-drums.js',
  'practice/samples-nv_soft.js',
  'practice/samples-nv_strong.js',
  'practice/samples-piano.js',
  'practice/samples-vib.js',
  'practice/intonation.js',
  'practice/scale-playlist.js',
  'practice/tempo-game.js',
  'practice/style.css',
  'shell.css',
  'shell.js',
  'transcribe/CREDITS.md',
  'transcribe/README.md',
  'transcribe/app.js',
  'transcribe/bridge.js',
  'transcribe/combined.css',
  'transcribe/cover-sax-duotone.jpg',
  'transcribe/draft.js',
  'transcribe/fonts.css',
  'transcribe/help.js',
  'transcribe/icu-plan.js',
  'transcribe/icu.js',
  'transcribe/index.html',
  'transcribe/lib/vexflow.js',
  'transcribe/licences/OFL-archivo-narrow.txt',
  'transcribe/licences/OFL-barlow-condensed.txt',
  'transcribe/licences/OFL-eb-garamond.txt',
  'transcribe/licences/OFL-league-gothic.txt',
  'transcribe/licences/OFL-libre-franklin.txt',
  'transcribe/licences/OFL-news-cycle.txt',
  'transcribe/licences/OFL-playfair-display.txt',
  'transcribe/licences/VEXFLOW_LICENSE.txt',
  'transcribe/stretch.js',
  'transcribe/style.css',
  'transcribe/takes.js'
];

function urlFor(path) {
  return new URL(path, BASE).href;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PRECACHE.map(urlFor));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith('sax-studio-') && k !== CACHE)
        .map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const exact = await cache.match(req);
    if (exact) return exact;
    const bare = await cache.match(req, { ignoreSearch: true });
    if (bare) return bare;
    try {
      return await fetch(req);
    } catch (err) {
      if (req.mode === 'navigate') {
        const fallback = (await cache.match(urlFor('index.html'))) || (await cache.match(urlFor('./')));
        if (fallback) return fallback;
      }
      throw err;
    }
  })());
});
