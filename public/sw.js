// Offline-first service worker (SPEC S13).
// The build stamps VERSION below (scripts/precache.mjs), so every release changes this file
// and the browser installs the new worker. On install it downloads every file in
// /precache.json (code, audio, icons) into a cache named after the version; requests are
// served from the cache first. The new worker waits until the game is back on its start
// screen (the page sends SKIP_WAITING), so a release never swaps files under a running
// mission. Progress lives in IndexedDB, which this worker never touches.
const VERSION = "dev";
const PREFIX = "rani-heroes-";
const CACHE = PREFIX + VERSION;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const res = await fetch("/precache.json", { cache: "no-store" });
      const { files } = await res.json();
      const cache = await caches.open(CACHE);
      // Add in small batches so one slow file does not stall everything.
      for (let i = 0; i < files.length; i += 20) {
        await cache.addAll(files.slice(i, i + 20).map((f) => new Request(f, { cache: "reload" })));
      }
      // The very first install has no page to disturb: take over at once.
      if (!self.registration.active) await self.skipWaiting();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    (async () => {
      const url = new URL(req.url);
      const hit = await caches.match(url.pathname, { cacheName: CACHE, ignoreSearch: true });
      if (hit) return hit;
      try {
        return await fetch(req);
      } catch (err) {
        // Offline navigation to a page we do not have: fall back to the app shell.
        if (req.mode === "navigate") {
          const shell = await caches.match("/", { cacheName: CACHE });
          if (shell) return shell;
        }
        throw err;
      }
    })(),
  );
});
