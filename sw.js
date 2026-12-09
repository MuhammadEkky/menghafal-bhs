const CACHE='hafalan-korea-v7';
const REM_CACHE='hk-rem';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','english-data.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==REM_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  const sameOrigin=u.origin===location.origin;
  const fonts=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(!sameOrigin&&!fonts)return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net;
  }).catch(()=>fetch(r)));
});

/* ---------- pengingat belajar ---------- */
const pad=n=>String(n).padStart(2,'0');
const REM_URL=()=>new URL('reminder.json',self.registration.scope).href;
async function remCheck(){
  const c=await caches.open(REM_CACHE);
  const res=await c.match(REM_URL());
  if(!res)return;
  const s=await res.json();
  const d=new Date(),t=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const hm=pad(d.getHours())+':'+pad(d.getMinutes());
  if(!s.on||s.study===t||s.sent===t||hm<s.time)return;
  await self.registration.showNotification('Waktunya belajar Korea',{
    body:'Luangkan 10 menit untuk hafalan Korea hari ini.',
    icon:'icon-192.png',badge:'icon-192.png',tag:'hk-reminder',data:{url:'./'}
  });
  s.sent=t;
  await c.put(REM_URL(),new Response(JSON.stringify(s),{headers:{'Content-Type':'application/json'}}));
}
self.addEventListener('periodicsync',e=>{if(e.tag==='hk-reminder')e.waitUntil(remCheck().catch(()=>{}))});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const w of list){if(w.url.startsWith(self.registration.scope)&&'focus'in w)return w.focus()}
    return clients.openWindow(url);
  }));
});
