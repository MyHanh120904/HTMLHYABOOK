/* Service worker: cài đặt như app và mở được khi mất mạng */
const CACHE = "vhulib-v16";
const FILES = [
  "./", "./index.html", "./css/style.css", "./js/config.js", "./js/data.js", "./js/store.js", "./js/app.js", "./manifest.json",
  "./assets/img/logo-vhu.png", "./assets/img/logo-vhu-tron.png", "./assets/img/icon-192.png", "./assets/img/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/* Ưu tiên mạng; mất mạng thì dùng bản lưu. Không đụng tới API Firebase và bản app/. */
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/app/")) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html")))
  );
});
