const CACHE_NAME = 'kaix-v8-phantom';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png'
];

// インストール処理：指定ファイルをキャッシュ
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // 重要なファイルをキャッシュ
      return cache.addAll(ASSETS);
    })
  );
  // 新しいSWを即座に有効化（待機状態にしない）
  self.skipWaiting();
});

// アクティベート処理：古いキャッシュ（Ver.7以前）を削除
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('Old cache removed:', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  // ページをコントロール下に置く
  return self.clients.claim();
});

// フェッチ処理：キャッシュ優先、無ければネットワーク
self.addEventListener('fetch', (event) => {
  // POSTメソッドなどはキャッシュしない
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // キャッシュがあればそれを返す
      if (cachedResponse) {
        return cachedResponse;
      }
      // 無ければネットワークに取りに行く
      return fetch(event.request).then((response) => {
        // レスポンスが正しいか確認
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        // 今後オフラインで使えるように、取得したものをキャッシュに入れる
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return response;
      });
    })
  );
});
