/* Hors ligne : cache d'abord, mise à jour en arrière-plan. Aucune donnée personnelle ne passe ici. */
const V='copilote-v3',F=['./','index.html','coffre.js','recettes.js','plan.js','app.js','onest.woff2','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('copilote-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(V).then(c=>c.match(r,{ignoreSearch:true}).then(h=>h||fetch(r))))});
