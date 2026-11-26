const CACHE_NAME = 'ruqyah-book-v10';
const PROTECTED_AUDIO_PREFIX = 'mushaf_offline_reciter_v1_';

const CORE_PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/art/icon-holy-quran.webp',
  '/art/icon-mas-ashiq.webp',
  '/art/icon-ruqyah-shariah.webp',
  '/art/icon-adhkar-morning.webp',
  '/art/icon-adhkar-evening.webp',
  '/art/icon-ghareeb-mosuli.webp',
  '/art/icon-hizb-nawawi.webp',
  '/art/icon-nawawi-40.webp',
  '/art/icon-sakinah.webp',
  '/art/cover-hizb-nawawi.webp',
  '/art/cover-nawawi-40.webp',
  '/art/cover-sakinah.webp',
  '/art/plate-hizb-fortress.webp',
  '/art/plate-hizb-khazain.webp',
  '/art/plate-hadith-niyyah.webp',
  '/art/plate-hadith-iman.webp',
  '/art/plate-hadith-akhlaq.webp',
  '/art/plate-hadith-dhikr.webp',
  '/art/plate-hadith-rahmah.webp',
  '/art/plate-sakinah-fath.webp',
  '/art/plate-sakinah-inshirah.webp',
  '/art/plate-evening-serenity.webp',
  '/art/plate-prophetic-shifa.webp',
  '/art/fortress-shield.webp',
  '/art/mihrab-dua.webp',
  '/art/rawdah-madinah.webp',
  '/art/quranic-light.webp',
  '/art/back-cover.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(CORE_PRECACHE_ASSETS.map((u) => cache.add(u)))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) => k !== CACHE_NAME && !k.startsWith(PROTECTED_AUDIO_PREFIX)
            )
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isNavigation =
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html');

  // Network-first for HTML navigation so APK updates & Vercel deploys take effect immediately
  if (isNavigation) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
