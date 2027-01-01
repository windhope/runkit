/* 런킷 서비스 워커 (PWA 오프라인 껍데기 + 마지막 데이터 캐시)
 *
 * - 앱 껍데기(HTML · 아이콘 · 옷 일러스트)는 캐시 우선 → 두 번째 방문부터 즉시 열림
 * - 데이터(data/races.json, data/updates.json)와 페이지 이동은 네트워크 우선
 *   → 서버의 JSON만 바꿔 올리면 다음 방문에 바로 새 내용이 뜬다. (오프라인이면 캐시로 열림)
 * - Open-Meteo 등 외부 요청은 가로채지 않는다.
 *
 * 정적 파일을 크게 바꿔 배포할 때는 CACHE 이름의 버전(v1 → v2)을 올려 주세요.
 */
var CACHE = 'runkit-v10';

var SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon-180.png',
  './outfits/f_1_super.webp',
  './outfits/f_2_freezing.webp',
  './outfits/f_3_cold.webp',
  './outfits/f_4_cool.webp',
  './outfits/f_5_mild.webp',
  './outfits/f_6_warm.webp',
  './outfits/f_7_hot.webp',
  './outfits/m_1_super.webp',
  './outfits/m_2_freezing.webp',
  './outfits/m_3_cold.webp',
  './outfits/m_4_cool.webp',
  './outfits/m_5_mild.webp',
  './outfits/m_6_warm.webp',
  './outfits/m_7_hot.webp'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? Promise.resolve() : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; /* Open-Meteo 등 외부 API는 브라우저가 직접 호출 */

  var isData = url.pathname.indexOf('/data/') !== -1 && url.pathname.slice(-5) === '.json';
  var isPage = req.mode === 'navigate';

  if (isData || isPage) {
    /* 네트워크 우선 → 실패하면 캐시 (오프라인에서도 마지막으로 받은 데이터로 열림) */
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          var key = isData ? (url.origin + url.pathname) : new URL('./index.html', self.location.href).href;
          caches.open(CACHE).then(function (c) { c.put(key, copy); });
        }
        return res;
      }).catch(function () {
        if (isData) {
          return caches.match(url.origin + url.pathname).then(function (hit) {
            return hit || new Response('[]', { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
          });
        }
        return caches.match(new URL('./index.html', self.location.href).href).then(function (hit) {
          return hit || caches.match('./') || Response.error();
        });
      })
    );
    return;
  }

  /* 그 밖의 정적 파일: 캐시 우선, 없으면 네트워크 */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(req);
    })
  );
});
