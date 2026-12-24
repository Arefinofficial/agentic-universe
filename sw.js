/* ============================================================
   Service worker — makes the app installable and lets the
   shell load fast (and at all, briefly, when the network
   drops). Deliberately minimal:

   - Network-first for the page itself (navigations and
     index.html): a phone must never be pinned to an old UI
     by its cache. The cached copy is only the offline
     fallback. (v1.17.0: cache-first here + an
     HTTP-cached shell could serve a weeks-old UI forever.)
   - Cache-first only for static assets (manifest, icons).
   - Everything cross-origin is left completely alone — most
     importantly the Supabase API / realtime / storage calls,
     which must ALWAYS go to the network and are never cached.
   - Bump CACHE_NAME when the shell files change, so phones
     pick up the new version instead of serving the old one.
   ============================================================ */
var CACHE_NAME = "chromium-accent-v1.18.1";
var APP_SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-512-maskable.png",
  "logo-black.png",
  "logo-white.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        /* cache:"reload" bypasses the HTTP cache — GitHub Pages
           sends max-age=600, and caching that stale copy under
           the new CACHE_NAME was part of the old-UI trap. */
        return Promise.all(APP_SHELL.map(function (path) {
          return fetch(path, { cache: "reload" }).then(function (response) {
            if (response && response.ok) return cache.put(path, response);
          });
        }));
      })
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

  var isPage = request.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("/index.html");

  if (isPage) {
    // Network-first: always try for the newest UI; the cache
    // is only there so the app still opens offline.
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put("index.html", copy);
            });
          }
          return response;
        })
        .catch(function () {
          return caches.match("index.html").then(function (hit) {
            return hit || new Response("", { status: 504, statusText: "Offline" });
          });
        })
    );
    return;
  }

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
          return new Response("", { status: 504, statusText: "Offline" });
        });
    })
  );
});
