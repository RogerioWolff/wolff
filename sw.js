// Com internet usa a versão nova; sem internet usa a cópia salva
const CACHE='wolff-v1',ARQ=['./','app.js','manifest.json','icons/180.png','icons/192.png','icons/512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARQ)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(location.origin))return;
 e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res})
 .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./'))))});
