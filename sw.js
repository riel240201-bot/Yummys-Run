const CACHE='yummys-run-v7'; // naikkan nomor ini setiap kali game diperbarui
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png',
  'spr/f0.png','spr/f1.png','spr/f2.png','spr/f3.png','spr/f4.png','spr/bidan-run.png',
  'spr/f0p.png','spr/f1p.png','spr/f2p.png','spr/f3p.png','spr/f4p.png',
  'prod/p0.png','prod/p1.png','prod/p2.png','prod/p3.png','prod/p4.png','prod/p5.png','audio/bgm.mp3','img/sura-baya.png','img/loading-screen.png'];

self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});

// Safari asks for audio in byte ranges; answer those from the cached file so music works offline too.
async function ranged(req,res){
  const range=req.headers.get('range');if(!range||!res)return res;
  const buf=await res.arrayBuffer(),m=/bytes=(\d*)-(\d*)/.exec(range);if(!m)return res;
  const size=buf.byteLength,start=m[1]?+m[1]:size-(+m[2]),end=m[1]&&m[2]?+m[2]:size-1;
  return new Response(buf.slice(start,end+1),{status:206,statusText:'Partial Content',headers:{
    'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  const isFont=/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if(url.origin!==location.origin&&!isFont)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=await cache.match(req,{ignoreSearch:true,ignoreVary:true})||(req.mode==='navigate'?await cache.match('index.html'):null);
    if(hit)return req.headers.has('range')?ranged(req,hit.clone()):hit;
    try{const res=await fetch(req);if(res&&(res.ok||res.type==='opaque')&&!req.headers.has('range'))cache.put(req,res.clone());return res;}
    catch(err){return hit||Response.error();}
  })());
});
