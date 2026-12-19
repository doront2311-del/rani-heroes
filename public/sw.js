// Offline-first service worker.
// On install it downloads every file listed in /precache.json (code, audio, icons)
// into a cache named after the build version. Requests are served from the cache first.
// A new build has a new version: the new worker fills its own cache, then deletes old ones.
// Progress lives in IndexedDB, which this worker never touches.
const PREFIX = "rani-heroes-";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const res = await fetch("/precache.json", { cache: "no-store" });
      const { version, files } = await res.json();
      const cache = await caches.open(PREFIX + version);
      // Add in small batches so one slow file does not stall everything.
      for (let i = 0; i < files.length; i += 20) {
        await cache.addAll(files.slice(i, i + 20));
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const res = await fetch("/precache.json", { cache: "no-store" }).catch(() => null);
      const current = res ? PREFIX + (await res.json()).version : null;
      if (current) {
        for (const key of await caches.keys()) {
          if (key.startsWith(PREFIX) && key !== current) await caches.delete(key);
        }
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
      const hit = await caches.match(url.pathname, { ignoreSearch: true });
      if (hit) return hit;
      try {
        return await fetch(req);
      } catch (err) {
        // Offline navigation to a page we do not have: fall back to the app shell.
        if (req.mode === "navigate") {
          const shell = await caches.match("/");
          if (shell) return shell;
        }
        throw err;
      }
    })(),
  );
});
