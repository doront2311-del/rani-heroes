// Offline: the page is network-first (updates arrive), code and recordings are cache-first.
// Progress lives in IndexedDB, never in this cache, so an update never erases it.
const CACHE = "rani-heroes-v3";
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(["/", "/audio/manifest.json", "/manifest.webmanifest"]);
    const m = await (await fetch("/audio/manifest.json")).json();
    const files = (Array.isArray(m) ? m : Object.keys(m)).map((k) => `/audio/${k}.mp3`);
    for (let i = 0; i < files.length; i += 20) await Promise.allSettled(files.slice(i, i + 20).map((f) => c.add(f)));
    self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.mode === "navigate" || url.pathname === "/audio/manifest.json") {
    e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match("/"))));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  })));
});
