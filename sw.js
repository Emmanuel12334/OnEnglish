const V='ingles-f35308ffa5',F=["./", "cuenta.js", "datos/conceptos.json", "datos/fotos.json", "datos/temas.json", "datos/viejo.json", "datos/voces.json", "fotos.html", "icono-180.png", "icono-192.png", "icono-512.png", "img/d0.webp", "img/d1.webp", "img/d10.webp", "img/d11.webp", "img/d12.webp", "img/d13.webp", "img/d14.webp", "img/d15.webp", "img/d16.webp", "img/d17.webp", "img/d18.webp", "img/d19.webp", "img/d2.webp", "img/d20.webp", "img/d3.webp", "img/d4.webp", "img/d5.webp", "img/d6.webp", "img/d7.webp", "img/d8.webp", "img/d9.webp", "manifest.webmanifest", "voz/modelo.json", "voz/motor.js", "voz/motor.wasm", "voz/oido.js", "voz/toma.js"];
// La versión nueva espera hasta que la persona toca «Actualizar» (la primera vez entra sola)
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(V);await c.addAll(F.map(u=>new Request(u,{cache:'reload'})));if(!await caches.has('avisa'))self.skipWaiting()})()));
self.addEventListener('message',e=>{if(e.data==='ya')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{await caches.open('avisa');for(const x of await caches.keys())if(x.startsWith('ingles-')&&x!==V)await caches.delete(x);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 // las fotos y las voces se guardan al usarlas, para tenerlas sin internet
 if(u.origin===location.origin&&u.pathname.includes('/audio/'))return e.respondWith(caches.open('voces').then(async c=>{const h=await c.match(u.href);if(h)return h;const r=await fetch(u.href);if(r.status===200)c.put(u.href,r.clone()).catch(()=>{});return r}));
 if(u.hostname==='thumb.wikimedia.org')return e.respondWith(caches.open('fotos').then(async c=>{const h=await c.match(u.href);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(u.href,r.clone()).catch(()=>{});return r}));
 if(u.origin!==location.origin)return;
 if(e.request.mode==='navigate'&&/\/(index\.html)?$/.test(u.pathname))return e.respondWith(caches.open(V).then(c=>c.match('./')).then(r=>r||fetch(e.request)));
 e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
