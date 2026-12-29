// 網頁本體：有網路時一律拿最新版，沒網路才用快取
const SHELL='decision-shell-d4277053',MEDIA='decision-media-v1',FONT='decision-fonts-v1';
const CORE=['./','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/favicon-32.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('decision-shell-')&&x!==SHELL).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// 音檔拖曳時瀏覽器只要一小段，從快取切給它
async function part(req,res){
  const m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');
  if(!m||(!m[1]&&!m[2]))return res;
  const b=await res.blob(),n=b.size,s=m[1]?+m[1]:Math.max(0,n-m[2]),e=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;
  if(s>=n||s>e)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${n}`}});
  return new Response(b.slice(s,e+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${s}-${e}/${n}`,'Content-Length':String(e-s+1),'Accept-Ranges':'bytes'}});
}
async function page(req){
  const c=await caches.open(SHELL);
  try{const r=await fetch(req);if(r.ok)await c.put('./',r.clone());return r}catch(err){return await c.match('./')||Response.error()}
}
async function media(req){
  const hit=await(await caches.open(MEDIA)).match(req.url);
  return hit?part(req,hit):fetch(req);
}
async function font(req){
  const c=await caches.open(FONT),hit=await c.match(req);if(hit)return hit;
  const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r;
}
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(q.mode==='navigate'&&u.origin===location.origin&&!/\.pdf$/.test(u.pathname))return e.respondWith(page(q));
  if(u.origin===location.origin){
    if(/\/(audio|notes|images)\//.test(u.pathname))return e.respondWith(media(q));
    return e.respondWith(caches.open(SHELL).then(c=>c.match(q)).then(h=>h||fetch(q)));
  }
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(font(q));
});
