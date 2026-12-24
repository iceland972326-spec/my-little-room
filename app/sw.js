/* Isolated scope: /app/ only. No personal data or third-party API responses cached. */
const PREFIX='my-little-room-app-shell-';
const CACHE=PREFIX+'v0.9.18';
const base=self.registration.scope;
const entry=new URL('index.html',base).href;
const assetNames=['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','manifest-v918.webmanifest','icon-180-v918.png','icon-192-v918.png','icon-512-v918.png'];
const assets=assetNames.map(p=>new URL(p,base).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll([entry,...assets].map(url=>new Request(url,{cache:'reload'})));
    // First install activates immediately; updates wait for old app windows to close.
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith(PREFIX)&&key!==CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin!==self.location.origin)return;
  if(req.mode==='navigate'&&(u.pathname===new URL(base).pathname||u.pathname===new URL(entry).pathname)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      // Prefer the latest published page; never force an in-progress session to reload.
      try{
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),8000);
        let response;
        try{response=await fetch(entry,{cache:'no-store',signal:controller.signal})} finally {clearTimeout(timer)}
        if(response.ok&&(response.headers.get('content-type')||'').includes('text/html')){
          try{await cache.put(entry,response.clone())}catch(e){console.warn('Room offline cache refresh failed',e)}
          return response;
        }
      }catch(e){}
      return (await cache.match(entry))||new Response('首次使用需要網路連線。請連上網路後再開啟小房間。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    })());return;
  }
  if(assets.includes(u.href)){
    event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(req))||fetch(req)})());
  }
});
