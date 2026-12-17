/* Nova Clinic — offline shell */
const CACHE = 'nova-clinic-v3';
const SHELL = ['./','index.html','css/app.css?v=3','js/core.js?v=3','js/ui.js?v=3','js/plan.js?v=3','js/views.js?v=3','js/app.js?v=3','manifest.webmanifest','icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(()=>self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, {ignoreSearch:true}).then(hit => hit || fetch(r).then(res => {
    const copy = res.clone(); caches.open(CACHE).then(c=>c.put(r, copy)); return res;
  }).catch(() => caches.match('index.html'))));
});
