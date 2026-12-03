/* Notification display/click handling only. No caching, polling or Web Push. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const data=event.notification.data||{};
 let url;
 try{url=new URL(data.url||'/auctions',self.location.origin);if(url.origin!==self.location.origin||url.pathname!=='/auctions')return;}catch{return;}
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const window=windows.find(client=>new URL(client.url).origin===self.location.origin);
  if(window){await window.navigate(url.href);await window.focus();}else await self.clients.openWindow(url.href);
  if(typeof data.id==='string'&&!data.id.startsWith('system-test-')){
   await fetch('/api/notifications',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'read',id:data.id})}).catch(()=>{});
  }
 })());
});
