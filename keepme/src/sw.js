/* KeepMe service worker: offline shell, creature reminders, push-ready. */
const SHELL='snapgap-shell-v5';
const FILES=['./','index.html','app.js','core.js','store.js','langs.js','sprites.js','native.js','config.js','pack-index.json','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('snapgap-shell')&&k!==SHELL).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET' || u.origin!==location.origin) return;
  // network first so updates land right away; cache as fallback for offline
  e.respondWith(fetch(e.request).then(r=>{ const copy=r.clone(); if(r.ok) caches.open(SHELL).then(c=>c.put(e.request,copy)); return r; }).catch(()=>caches.match(e.request)));
});
async function snapshot(){ try{ const c=await caches.open('snapgap-state'); const r=await c.match('/__snapgap_state'); return r? r.json(): null; }catch(e){ return null; } }
async function markShown(s){ const c=await caches.open('snapgap-state'); s.shown=s.date; await c.put('/__snapgap_state', new Response(JSON.stringify(s),{headers:{'content-type':'application/json'}})); }
function dkey(d){ const m=d.getMonth()+1, dd=d.getDate(); return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(dd<10?'0':'')+dd; }
/* Chrome / Android installed app: checks about hourly even when KeepMe is closed. */
self.addEventListener('periodicsync',e=>{
  if(e.tag!=='snapgap-check') return;
  e.waitUntil((async()=>{
    const s=await snapshot(); if(!s || !s.open || !s.open.length) return;
    const now=new Date(); if(s.date!==dkey(now) || s.shown===s.date || now.getHours()<s.remindHour) return;
    const wins=await clients.matchAll({type:'window'}); if(wins.some(w=>w.visibilityState==='visible')) return;
    await self.registration.showNotification(s.name, {body:s.line, tag:'reminder-'+s.date, icon:'icons/icon-192.png', badge:'icons/icon-192.png', data:{url:s.url}});
    await markShown(s);
  })());
});
/* Server push (Firebase Cloud Messaging or any Web Push sender): payload {title, body, url} */
self.addEventListener('push',e=>{
  let d={}; try{ d=e.data? e.data.json(): {}; }catch(err){ d={body: e.data && e.data.text()}; }
  e.waitUntil(self.registration.showNotification(d.title||'KeepMe', {body:d.body||'', icon:'icons/icon-192.png', badge:'icons/icon-192.png', data:{url:d.url||'./#/student'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'./#/student';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{ for(const w of ws){ if('focus' in w){ w.navigate && w.navigate(url); return w.focus(); } } return clients.openWindow(url); }));
});
