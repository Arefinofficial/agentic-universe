/* ============================================================
   Service worker — makes the app installable and lets the
   shell load fast (and at all, briefly, when the network
   drops). Deliberately minimal:

   - Cache-first for the app shell: this file's own origin
     only (index.html, the manifest, the icons).
   - Everything cross-origin is left completely alone — most
     importantly the Supabase API / realtime / storage calls,
     which must ALWAYS go to the network and are never cached.
   - Bump CACHE_NAME when the shell files change, so phones
     pick up the new version instead of serving the old one.
   ============================================================ */
var CACHE_NAME = "agentic-universe-v1.8.0-anim";
var APP_SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-512-maskable.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(APP_SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          if (key !== CACHE_NAME) return caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url = new URL(request.url);
  // Same origin only. Supabase (…supabase.co), the CDN copy of
  // supabase-js, and anything else off-origin: not intercepted,
  // not cached — the browser talks to the network directly.
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then(function (hit) {
      if (hit) return hit;
      return fetch(request)
        .then(function (response) {
          // Cache a copy of good shell responses for next time.
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, copy);
            });
          }
          return response;
        })
        .catch(function () {
          // Offline: page navigations fall back to the cached
          // app shell; anything else just fails quietly.
          if (request.mode === "navigate") return caches.match("index.html");
          return new Response("", { status: 504, statusText: "Offline" });
        });
    })
  );
});
