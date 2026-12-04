const VERSION='tylka-app-20261204-country-terminology-6';
const SHELL=[
 './','./index.html','./emblem-logo.svg','./about.html','./account.html','./add-record.html','./admin.html','./archive.html','./area-records.html','./parish-directory.html','./profile.html','./search.html','./user-directory.html','./location-registry.html',
 './styles.css?v=20261203-site-vertical-margin-1','./header-layout-fix.css?v=20261204-unified-page-width-1',
 './supabase-config.js','./script.js?v=20261120-header-add-record-1','./site-accessibility.js?v=20261204-shared-shell-1','./site-ui.js?v=20261204-shared-shell-1','./site-editor.js?v=20261204-shared-shell-1',
 './language.js?v=20261204-country-terminology-2','./thumbnail-tools.js?v=20261116-site-audit-cache-1','./coverage-map.js?v=20261204-country-terminology-3',
 './archive.js?v=20261204-country-terminology-3','./archive.js?v=20261204-country-terminology-3','./account.js?v=20261203-site-audit-1','./admin.js?v=20261203-owner-editor-fix-1',
 './about.js?v=20261201-about-editor-visible-1','./area-records.js?v=20261130-geneteka-area-8','./parish-directory.js?v=20261204-country-terminology-2','./search.js?v=20261204-country-terminology-3','./profile.js?v=20261201-cache-refresh-2','./user-directory.js?v=20261201-public-admin-badge-1',
 './pwa-register.js?v=20261204-shared-shell-1','./pwa-register.js?v=20261204-shared-shell-1',
'./brand-seal.svg','./icon.svg','./manifest.webmanifest'
];
const EXTERNAL_SHELL=['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(VERSION);
  // Cache shell resources independently: one missing or temporarily unavailable
  // file must not prevent the updated service worker from installing.
  const shellResults=await Promise.allSettled(SHELL.map(async path=>{
   const url=new URL(path,self.registration.scope).href;
   const response=await fetch(url,{cache:'reload'});
   if(!response.ok)throw new Error('HTTP '+response.status+' for '+url);
   await cache.put(url,response);
  }));
  shellResults.forEach((result,index)=>{
   if(result.status==='rejected')console.warn('Archiwum offline cache skipped:',SHELL[index],result.reason);
  });
  await Promise.allSettled(EXTERNAL_SHELL.map(async url=>{
   const response=await fetch(url,{mode:'cors',cache:'reload'});
   if(response.ok)await cache.put(url,response);
  }));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==VERSION).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin){
  if(EXTERNAL_SHELL.includes(request.url)){
   event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
    if(response.ok)caches.open(VERSION).then(cache=>cache.put(request,response.clone()));
    return response;
   })));
  }
  return;
 }
 if(url.pathname.includes('/rest/')||url.pathname.includes('/auth/')||url.pathname.includes('/storage/'))return;
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).then(response=>{
   if(response.ok){const copy=response.clone();caches.open(VERSION).then(cache=>cache.put(request,copy));}
   return response;
  }).catch(async()=>{
   const cached=await caches.match(request);
   return cached||caches.match(new URL('./index.html',self.registration.scope));
  }));
  return;
 }
 event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
  if(response.ok){const copy=response.clone();caches.open(VERSION).then(cache=>cache.put(request,copy));}
  return response;
 })));
});