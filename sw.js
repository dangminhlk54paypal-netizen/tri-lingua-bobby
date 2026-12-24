// Hai chỗ __…__ được vite.config.ts điền lúc build: mã phiên bản và danh sách JS/CSS/font.
const CACHE_NAME = 'trilingua-bobby-offline-d9443df154';
const BUILD_ASSETS = ["./assets/be-vietnam-pro-latin-400-normal-PpnXBOrz.woff2", "./assets/be-vietnam-pro-latin-500-normal-B6LVzGNe.woff2", "./assets/be-vietnam-pro-latin-600-normal-BZDkUTrt.woff2", "./assets/be-vietnam-pro-latin-700-normal-DlW1Zbsh.woff2", "./assets/be-vietnam-pro-latin-ext-400-normal-CiZNW1ec.woff2", "./assets/be-vietnam-pro-latin-ext-500-normal-h0Fp6aX0.woff2", "./assets/be-vietnam-pro-latin-ext-600-normal-BNd8euf0.woff2", "./assets/be-vietnam-pro-latin-ext-700-normal-C8_gqRu2.woff2", "./assets/be-vietnam-pro-vietnamese-400-normal-CRcqvyg1.woff2", "./assets/be-vietnam-pro-vietnamese-500-normal-DREgrEoJ.woff2", "./assets/be-vietnam-pro-vietnamese-600-normal-nyU-ZL2p.woff2", "./assets/be-vietnam-pro-vietnamese-700-normal-Csr0PCuG.woff2", "./assets/index-C-kmsGwI.css", "./assets/index-CMN-bvwv.js", "./assets/pack-de-C8M1YERh.js", "./assets/pack-en-VBcx1KI8.js", "./assets/pack-zh-CgWQIVfY.js", "./assets/reading-pedagogy-CKwZNxUz.js", "./assets/vendor-BC02enqb.js", "./assets/vendor-DLrkldJ_.css"];
// Tài liệu PDF đã mở được giữ riêng, không bị xoá khi app lên phiên bản mới.
const LIBRARY_CACHE = 'trilingua-bobby-library';
// Server trả "Vary: Origin" còn thẻ <script crossorigin> gửi kèm Origin: không bỏ qua Vary thì
// tệp có trong bộ đệm vẫn không khớp và app trắng trang khi offline.
const MATCH = { ignoreVary: true };
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './data/de_lexicon.json',
  './data/de_vi.json',
  './data/de_ex_fix.json',
  './data/de_ex_vi.json',
  './data/en_lexicon.json',
  './data/en_vi.json',
  './data/en_ex_vi.json',
  './data/zh_ex_fix.json',
  './data/zh_ex_vi.json',
  './data/zh_lexicon.json',
  './data/zh_vi.json',
  './data/zh_hanzi_bank.json',
  './data/zh_strokes.json',
  './data/zh_extra_pinyin.json',
  './data/de_sentences.json',
  './data/en_sentences.json',
  './data/zh_sentences.json',
];

self.addEventListener('install', (event) => {
  // 'reload': bỏ qua bộ đệm HTTP của trình duyệt, để bản mới không bị trộn tệp cũ
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll([...CORE_ASSETS, ...BUILD_ASSETS].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('trilingua-bobby-') && k !== CACHE_NAME && k !== LIBRARY_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigation so updates show immediately on F5, falling back to cache offline
  if (request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname === '/') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request, MATCH).then((c) => c || caches.match('./index.html', MATCH)))
    );
    return;
  }

  // PDF tham khảo: lấy từ bộ đệm nếu có; việc lưu do nút "Lưu offline" trong app quyết định
  if (url.pathname.includes('/tai-lieu/')) {
    event.respondWith(caches.match(request.url, MATCH).then((cached) => cached || fetch(request)));
    return;
  }

  // Cache-first for static assets, self-hosted fonts & offline JSON banks
  event.respondWith(
    caches.match(request, MATCH).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
