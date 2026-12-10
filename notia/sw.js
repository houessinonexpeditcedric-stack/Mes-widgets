/* Excellentia Campus — service worker : affiche les notifications push. Aucune mise en cache. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('fetch',()=>{}); // requis par certains navigateurs pour proposer l'installation ; aucune mise en cache
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch(_){}
  e.waitUntil(self.registration.showNotification(d.title||'Excellentia Campus',{
    body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||'notif',renotify:true,vibrate:[150,80,150],
    data:{url:'./#go-'+String(d.lien||'messages').replace(/[^a-z0-9_-]/gi,'')}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const u=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if('focus' in c){if(c.navigate)c.navigate(u);return c.focus()}}
    return self.clients.openWindow(u)}));
});
