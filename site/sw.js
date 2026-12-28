const CACHE='donn-radio-v3';
self.addEventListener('install',e=>{e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==self.location.origin)return;
 if(e.request.mode==='navigate'||url.pathname==='/'||url.pathname.endsWith('.html')||url.pathname==='/sw.js'||url.pathname.endsWith('.webmanifest')){
   e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>caches.match('/index.html')));return;
 }
 e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{
   if(res.ok&&(url.pathname.startsWith('/_expo/')||url.pathname.startsWith('/assets/')||url.pathname.startsWith('/icons/'))){
     const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});
   }
   return res;
 })));
});
