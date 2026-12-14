'use strict';
const CACHE='ghostgram-shell-v12-4';
const SHELL=[
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/ghostgram.svg',
  '/v3.css?v=3',
  '/v3.js?v=3',
  '/v4.css?v=5',
  '/v4.js?v=5',
  '/v12.css?v=12',
  '/v12.js?v=12'
];
self.addEventListener('install',event=>{
  event.waitUntil(
    caches.open(CACHE)
      .then(cache=>cache.addAll(SHELL))
      .then(()=>self.skipWaiting())
  );
});
self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/')||url.pathname.startsWith('/media/')||url.pathname.startsWith('/socket.io/'))return;
  if(request.mode==='navigate'){
    event.respondWith(
      fetch(request).then(response=>{
        if(response.ok){
          const copy=response.clone();
          caches.open(CACHE).then(cache=>cache.put('/index.html',copy));
        }
        return response;
      }).catch(()=>caches.match('/index.html'))
    );
    return;
  }
  event.respondWith(
    caches.match(request).then(cached=>cached||fetch(request).then(response=>{
      if(response.ok){
        const copy=response.clone();
        caches.open(CACHE).then(cache=>cache.put(request,copy));
      }
      return response;
    }))
  );
});
