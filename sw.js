/* Chromium Accent service worker v1.19.0.
   Fix for the old-logo / stale-UI trap: HTML, manifest and
   icons are NETWORK-FIRST (cache only as offline fallback),
   cache name bumped, old caches purged on activate,
   skipWaiting + clients.claim so the new worker takes over
   immediately. Cross-origin (Supabase/CDN) never intercepted. */
var CACHE_NAME = "chromium-accent-v1.19.0";
var APP_SHELL = ["./","index.html","manifest.webmanifest?v=1190",
  "icon-192.png?v=1190","icon-512.png?v=1190","icon-512-maskable.png?v=1190"];
self.addEventListener("install",function(event){
  event.waitUntil(caches.open(CACHE_NAME).then(function(cache){
    return Promise.all(APP_SHELL.map(function(path){
      return fetch(path,{cache:"reload"}).then(function(r){ if(r&&r.ok) return cache.put(path,r); }).catch(function(){});
    }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate",function(event){
  event.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(k){ if(k!==CACHE_NAME) return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch",function(event){
  var request=event.request;
  if(request.method!=="GET") return;
  var url=new URL(request.url);
  if(url.origin!==self.location.origin) return;
  /* Network-first for everything same-origin (page, manifest,
     icons, sw): never serve a stale logo/UI when online. */
  event.respondWith(fetch(request,{cache:"no-cache"}).then(function(response){
    if(response&&response.ok){ var copy=response.clone();
      caches.open(CACHE_NAME).then(function(c){ c.put(request,copy); }); }
    return response;
  }).catch(function(){
    return caches.match(request,{ignoreSearch:true}).then(function(hit){
      return hit||caches.match("index.html").then(function(h){
        return h||new Response("",{status:504,statusText:"Offline"}); });
    });
  }));
});
