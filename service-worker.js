// service-worker.js: 오프라인 지원을 위한 앱 셸 캐시.
// 네트워크 우선(network-first)이라 온라인일 때는 항상 최신 파일을 쓰고,
// 오프라인일 때만 캐시로 대체한다. 배포 후 낡은 파일이 고정되지 않는다.

const CACHE = 'periodic-table-v1';

const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './data/elements.js',
  './data/i18n.js',
  './data/reactions.js',
  './data/reactions-en.js',
  './data/timeline.js',
  './data/updates.js',
  './js/app.js',
  './js/detail.js',
  './js/filters.js',
  './js/i18n.js',
  './js/quiz.js',
  './js/reactions.js',
  './js/search.js',
  './js/storage.js',
  './js/table.js',
  './js/timeline.js',
  './js/trends.js',
  './js/url-state.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS))
  );
});

// 새 버전이 준비되면 페이지가 사용자 확인 후 SKIP_WAITING을 보낸다.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
        }
        return Response.error();
      })
  );
});
