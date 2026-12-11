const CACHE='man-of-steel-v5-0-0-staging-30';
const CACHE_PREFIX='man-of-steel-';
const SHELL=['./','./index.html','./src/styles.css','./src/domain-utils.js','./src/workout-domain.js','./src/analytics-domain.js','./src/profile-storage.js','./src/form-coach.js','./src/training-goals.js','./src/timers.js','./src/exercise-library.js','./src/analytics-ui.js','./src/app.js','./src/forge-fire.js','./src/startup.js','./manifest.webmanifest','./icon.svg','./forge-touch-180.png','./apple-touch-icon.png','./apple-touch-icon-precomposed.png','./icon-192.png','./icon-512.png','./forge-touch-180.png?v=3','./apple-touch-icon-precomposed.png?v=3','./manifest.webmanifest?v=3','./forge-icon-192.png','./forge-icon-512.png'];

// Keep in step with GUIDE_PHOTOS; the build checks that every published guide is covered.
const GUIDE_SLUGS=["bench-press","shoulder-press","bicep-curl","goblet-squat","romanian-deadlift","split-squat","lateral-raise","bent-over-row","chest-fly","skull-crusher","hammer-curl","incline-press","single-arm-row","reverse-fly","tricep-extension","push-up","plank","glute-bridge","calf-raise","dead-bug","sumo-squat","reverse-lunge","farmers-carry","dumbbell-floor-press","resistance-band-row","resistance-band-overhead-press","resistance-band-curl","resistance-band-lateral-raise","bodyweight-squat","bodyweight-reverse-lunge","kettlebell-romanian-deadlift","treadmill-walk","stationary-bike","walking"];
const GUIDE_FILES=GUIDE_SLUGS.map(slug=>'./src/exercise-images/'+slug+'-sheet.jpg');
const scopeUrl=path=>new URL(path,self.registration.scope).href;
const GUIDE_URLS=new Set(GUIDE_FILES.map(scopeUrl));
const SHELL_URLS=new Set(SHELL.map(scopeUrl));
const isJpeg=response=>response.ok&&/^image\/jpeg(?:\s*;|\s*$)/i.test(response.headers.get('content-type')||'');

async function fetchGuide(cache,request){
  const response=await fetch(request);
  if(isJpeg(response)){
    try{await cache.put(request,response.clone());}catch{/* storage quota must not hide the online image */}
  }
  return response;
}

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(SHELL);
  // Optional assets must not prevent the workout log from opening offline.
  // Limit simultaneous downloads on phones. A failed photo is retried on first use online.
  const photos=[...GUIDE_URLS];
  for(let i=0;i<photos.length;i+=6){
    await Promise.allSettled(photos.slice(i,i+6).map(url=>fetchGuide(cache,new Request(url,{cache:'reload'}))));
  }
  await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));

self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  if(url.pathname===new URL('./version.json',self.registration.scope).pathname){
    event.respondWith(fetch(request,{cache:'no-store'}));
    return;
  }
  if(GUIDE_URLS.has(url.href)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      return await cache.match(request)||await fetchGuide(cache,request);
    })().catch(()=>Response.error()));
    return;
  }
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const navigation=request.mode==='navigate';
    try{
      const response=navigation?await fetch(request,{cache:'no-store'}):await fetch(request);
      if(response.ok&&(navigation||SHELL_URLS.has(url.href))){
        try{await cache.put(navigation?'./index.html':request,response.clone());}catch{/* use the network response */}
      }
      return response;
    }catch{
      return await cache.match(navigation?'./index.html':request)||Response.error();
    }
  })());
});
