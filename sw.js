const PREFIX = 'mutfak-canavari-';
const CACHE = PREFIX + 'v1.2.0';
const FILES = ['./','./index.html','./style.css','./catalog.js','./game.js','./manifest.webmanifest','./assets/ferhat.png','./assets/distractors.png','./assets/icon.png','./assets/icon-512.png','./assets/audio/ferhat-cheer.wav',...['sofa','armchair','wardrobe','dresser'].map(name=>'./assets/obstacles/'+name+'.png'),...Array.from({length:8},(_,i)=>Array.from({length:4},(_,j)=>'./assets/products/catalog-'+i+'-'+j+'.png')).flat()];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===self.location.origin)e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:e.request.mode==='navigate'})).then(c=>c||fetch(e.request)));});
