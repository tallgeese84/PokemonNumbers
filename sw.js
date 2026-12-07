// PokéMath v105: the big orca is replaced by a hammerhead and a great white shark; the 3D buddies are saved the first time they are opened.
const CACHE = 'pokemath-v97';
const CORE = ['./assets/everyday/a-apple.png','./assets/everyday/b-ball.png','./assets/everyday/c-cup.png','./assets/everyday/d-dog.png','./assets/everyday/e-egg.png','./assets/everyday/f-fish.png','./assets/everyday/g-gate.png','./assets/everyday/h-hat.png','./assets/everyday/i-insect.png','./assets/everyday/j-jug.png','./assets/everyday/k-kite.png','./assets/everyday/l-lamp.png','./assets/everyday/m-map.png','./assets/everyday/n-net.png','./assets/everyday/o-octopus.png','./assets/everyday/p-pen.png','./assets/everyday/q-quilt.png','./assets/everyday/r-rug.png','./assets/everyday/s-sun.png','./assets/everyday/t-tap.png','./assets/everyday/u-umbrella.png','./assets/everyday/v-van.png','./assets/everyday/w-web.png','./assets/everyday/x-box.png','./assets/everyday/y-yo-yo.png','./assets/everyday/z-zip.png','./voice-feedback.js?v=97','./everyday-alphabet.js?v=97','./letter-memory.js?v=97.3','./voice-answer.js?v=97','./letter-formation.js?v=97','./alphabet-tracing.js?v=97','./alphabet-tracing.css?v=97','./large-type.css?v=97','./writing-pad.js?v=97','./adult-reading.js?v=97.3','./grownup-gate.js?v=97','./nightly-priority-core.js?v=97.3','./nightly-plan.js?v=97.3','./keep-awake.js?v=99','./focus-core.js?v=103','./focus-ui.js?v=104','./focus.css?v=101','./theme-blue.css?v=97','./collection.js?v=97','./collection.css?v=97',"./reading-daily.js?v=97","./assets/phonemes/recorded-v82/a.wav","./assets/phonemes/recorded-v82/e.wav","./assets/phonemes/recorded-v82/i.wav","./assets/phonemes/recorded-v82/o.wav","./assets/phonemes/recorded-v82/u.wav","./assets/phonemes/recorded-v82/b.wav","./assets/phonemes/recorded-v82/d.wav","./assets/phonemes/recorded-v82/f.wav","./assets/phonemes/recorded-v82/g.wav","./assets/phonemes/recorded-v82/h.wav","./assets/phonemes/recorded-v82/j.wav","./assets/phonemes/recorded-v82/l.wav","./assets/phonemes/recorded-v82/m.wav","./assets/phonemes/recorded-v82/n.wav","./assets/phonemes/recorded-v82/p.wav","./assets/phonemes/recorded-v82/r.wav","./assets/phonemes/recorded-v82/s.wav","./assets/phonemes/recorded-v82/t.wav","./assets/phonemes/recorded-v82/v.wav","./assets/phonemes/recorded-v82/w.wav","./assets/phonemes/recorded-v82/y.wav","./assets/phonemes/recorded-v82/z.wav","./assets/phonemes/recorded-v82/sh.wav","./assets/phonemes/recorded-v82/ch.wav","./assets/phonemes/recorded-v82/ng.wav","./assets/phonemes/recorded-v82/qu.wav","./assets/phonemes/recorded-v82/x.wav","./assets/phonemes/recorded-v82/k.wav","./assets/phonemes/recorded-v82/LICENSE.txt","./assets/home/fox-v103.png","./assets/home/fox-shut-v103.png","./assets/home/fox-open-v103.png","./assets/home/orca-v103.png","./assets/home/orca-shut-v103.png","./assets/home/orca-open-v103.png","./assets/home/hammerhead-v105.png","./assets/home/hammerhead-shut-v105.png","./assets/home/hammerhead-open-v105.png","./assets/home/shark-v105.png","./assets/home/shark-shut-v105.png","./assets/home/shark-open-v105.png", "./assets/home/games-v80.png", "./reading-buddies.js?v=97", "./assets/sound-buddies/359.png", "./assets/sound-buddies/1.png", "./assets/sound-buddies/10.png", "./assets/sound-buddies/50.png", "./assets/sound-buddies/239.png", "./assets/sound-buddies/653.png", "./assets/sound-buddies/92.png", "./assets/sound-buddies/116.png", "./assets/sound-buddies/174.png", "./assets/sound-buddies/39.png", "./assets/sound-buddies/109.png", "./assets/sound-buddies/131.png", "./assets/sound-buddies/151.png", "./assets/sound-buddies/29.png", "./assets/sound-buddies/43.png", "./assets/sound-buddies/25.png", "./assets/sound-buddies/195.png", "./assets/sound-buddies/447.png", "./assets/sound-buddies/27.png", "./assets/sound-buddies/175.png", "./assets/sound-buddies/197.png", "./assets/sound-buddies/37.png", "./assets/sound-buddies/194.png", "./assets/sound-buddies/178.png", "./assets/sound-buddies/835.png", "./assets/sound-buddies/41.png",'./assets/phonemes/female-v81/a.wav','./assets/phonemes/female-v81/e.wav','./assets/phonemes/female-v81/i.wav','./assets/phonemes/female-v81/o.wav','./assets/phonemes/female-v81/u.wav','./assets/phonemes/female-v81/uu.wav','./assets/phonemes/female-v81/ee.wav','./assets/phonemes/female-v81/oo.wav','./assets/phonemes/female-v81/ay.wav','./assets/phonemes/female-v81/oh.wav','./assets/phonemes/female-v81/eye.wav','./assets/phonemes/female-v81/ow.wav','./assets/phonemes/female-v81/oy.wav','./assets/phonemes/female-v81/aw.wav','./assets/phonemes/female-v81/ar.wav','./assets/phonemes/female-v81/or.wav','./assets/phonemes/female-v81/er.wav','./assets/phonemes/female-v81/ear.wav','./assets/phonemes/female-v81/air.wav','./assets/phonemes/female-v81/b.wav','./assets/phonemes/female-v81/d.wav','./assets/phonemes/female-v81/f.wav','./assets/phonemes/female-v81/g.wav','./assets/phonemes/female-v81/h.wav','./assets/phonemes/female-v81/j.wav','./assets/phonemes/female-v81/k.wav','./assets/phonemes/female-v81/l.wav','./assets/phonemes/female-v81/m.wav','./assets/phonemes/female-v81/n.wav','./assets/phonemes/female-v81/p.wav','./assets/phonemes/female-v81/r.wav','./assets/phonemes/female-v81/s.wav','./assets/phonemes/female-v81/t.wav','./assets/phonemes/female-v81/v.wav','./assets/phonemes/female-v81/w.wav','./assets/phonemes/female-v81/y.wav','./assets/phonemes/female-v81/z.wav','./assets/phonemes/female-v81/sh.wav','./assets/phonemes/female-v81/ch.wav','./assets/phonemes/female-v81/th.wav','./assets/phonemes/female-v81/dh.wav','./assets/phonemes/female-v81/ng.wav','./assets/phonemes/female-v81/zh.wav','./math-tutor.js?v=97',"./reading-phonics.js?v=97","./reading-art.js?v=97","./reading-tutor.js?v=97","./reading-art.css?v=97","./assets/reading/atlas-1.webp","./assets/reading/atlas-2.webp","./assets/reading/atlas-3.webp","./assets/reading/atlas-4.webp","./assets/reading/atlas-5.webp","./assets/reading/atlas-6.webp","./assets/reading/atlas-7.webp",'./drive-mirror.js?v=97','./foundations.js?v=97','./foundation-ui.js?v=97','./foundations.css?v=97','./reading-data.js?v=97','./reading-core.js?v=98','./reading-assess.js?v=97','./reading-ui.js?v=97','./reading.css?v=97','./math-path-core.js?v=98','./math-path-ui.js?v=97','./math-path.css?v=97','./buddies.js?v=105','./fox-core.js?v=104','./fox-ui.js?v=105','./fox-model.js?v=104','./sea-model.js?v=104','./rigged-model.js?v=105','./buddy-world.js?v=104','./buddy-stage.js?v=105','./fox.css?v=104','./assets/vendor/three-r128.min.js?v=97','./assets/vendor/three-GLTFLoader-r128.js?v=97','./assets/vendor/three-SkeletonUtils-r128.js?v=97','./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./learning-core.js?v=105','./adventure.js?v=105','./adventure.css?v=97','./visuals.js?v=97','./visuals.css?v=100','./assets/meadow.svg','./assets/jonah-avatar.webp','./assets/pokemon-catalog.js?v=97'];
// The 3D buddies are big and only the chosen one is used: each is saved the first time it is opened, not at install.
const LAZY = ['./assets/fox.glb?v=103','./assets/orca.glb?v=103','./assets/hammerhead.glb?v=105','./assets/whiteshark.glb?v=105'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // A worker-only update must not download all 26 illustrations again.
  // Refresh the entry pages, but reuse unchanged, already-saved resources.
  const missing=await Promise.all(CORE.map(async path=>
    ['./','./index.html','./manifest.json'].includes(path)||!await cache.match(path)?path:null));
  await cache.addAll(missing.filter(Boolean));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // CacheStorage is shared with every app on this origin. Never remove their caches.
  for(const key of await caches.keys())if(/^pokemath-v\d+(?:-reading-path)?$/.test(key) && key!==CACHE)await caches.delete(key);
  // Inside this app's own cache, drop files a release has retired (the old shark model) or replaced
  // with a newer ?v= copy. Shared Pokémon art, entry pages and unversioned media all stay.
  try{
    const cache=await caches.open(CACHE),scope=new URL(self.registration.scope);
    const keep=new Set(),plain=new Set();
    for(const path of [...CORE,...LAZY]){const u=new URL(path,scope);keep.add(u.href);if(!u.search)plain.add(u.pathname);}
    for(const req of await cache.keys()){
      const u=new URL(req.url),rel=u.pathname.slice(scope.pathname.length);
      if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname)||rel===''||rel==='index.html'||keep.has(u.href)||plain.has(u.pathname))continue;
      await cache.delete(req);
    }
  }catch(_){}
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url),scope=new URL(self.registration.scope);
  if(req.method!=='GET')return;
  const app=url.origin===scope.origin && url.pathname.startsWith(scope.pathname) &&
    [...CORE,...LAZY].some(path=>new URL(path,scope).pathname===url.pathname);
  const art=url.origin==='https://raw.githubusercontent.com' && url.pathname.startsWith('/PokeAPI/sprites/master/') && /\.(png|svg|gif)$/.test(url.pathname);
  // In particular Firebase, auth, and all other API requests bypass caches entirely.
  if(!app && !art)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    // Media and versioned code are immutable within this cache release.
    // Do not make a sound wait for a slow network when its bytes are here.
    // Entry pages still check online so future app releases are discovered.
    const entry=app&&(req.mode==='navigate'||['', 'index.html', 'manifest.json'].includes(url.pathname.slice(scope.pathname.length)));
    if(art||(app&&!entry)){const hit=await cache.match(req);if(hit)return hit;}
    try{
      const response=await fetch(req,{cache:'no-cache'});
      if(response.ok || response.type==='opaque')await cache.put(req,response.clone());
      if(!response.ok && response.type!=='opaque' && app){const hit=await cache.match(req);if(hit)return hit;}
      return response;
    }catch(error){
      return (await cache.match(req)) || (req.mode==='navigate' ? await cache.match(new URL('index.html',scope)) : null) || Response.error();
    }
  })());
});
