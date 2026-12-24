// Shark Academy v132 · Chinese workbook Parts 1 and 2, including offline stroke guides.
const CACHE = 'pokemath-v97';
const CORE = ['./family/chinese.js?v=132','./family/pinyin.js?v=132','./family/class.css?v=132','./family/writer.js?v=132','./family/early.js?v=132','./family/hanzi.js?v=132','./family/hanzi-ink.js?v=132','./assets/everyday/a-apple.png','./assets/everyday/b-ball.png','./assets/everyday/c-cup.png','./assets/everyday/d-dog.png','./assets/everyday/e-egg.png','./assets/everyday/f-fish.png','./assets/everyday/g-gate.png','./assets/everyday/h-hat.png','./assets/everyday/i-insect.png','./assets/everyday/j-jug.png','./assets/everyday/k-kite.png','./assets/everyday/l-lamp.png','./assets/everyday/m-map.png','./assets/everyday/n-net.png','./assets/everyday/o-octopus.png','./assets/everyday/p-pen.png','./assets/everyday/q-quilt.png','./assets/everyday/r-rug.png','./assets/everyday/s-sun.png','./assets/everyday/t-tap.png','./assets/everyday/u-umbrella.png','./assets/everyday/v-van.png','./assets/everyday/w-web.png','./assets/everyday/x-box.png','./assets/everyday/y-yo-yo.png','./assets/everyday/z-zip.png','./voice-feedback.js?v=97','./everyday-alphabet.js?v=97','./letter-memory.js?v=97.3','./voice-answer.js?v=97','./letter-formation.js?v=97','./alphabet-tracing.js?v=97','./alphabet-tracing.css?v=97','./large-type.css?v=97','./writing-pad.js?v=97','./adult-reading.js?v=97.3','./grownup-gate.js?v=97','./nightly-priority-core.js?v=120','./nightly-plan.js?v=97.3','./keep-awake.js?v=99','./focus-core.js?v=103','./focus-ui.js?v=126','./focus-dive.js?v=123','./focus-dive.css?v=123','./focus.css?v=101','./theme-blue.css?v=97','./collection.js?v=97','./collection.css?v=97',"./reading-daily.js?v=97","./assets/phonemes/recorded-v82/a.wav","./assets/phonemes/recorded-v82/e.wav","./assets/phonemes/recorded-v82/i.wav","./assets/phonemes/recorded-v82/o.wav","./assets/phonemes/recorded-v82/u.wav","./assets/phonemes/recorded-v82/b.wav","./assets/phonemes/recorded-v82/d.wav","./assets/phonemes/recorded-v82/f.wav","./assets/phonemes/recorded-v82/g.wav","./assets/phonemes/recorded-v82/h.wav","./assets/phonemes/recorded-v82/j.wav","./assets/phonemes/recorded-v82/l.wav","./assets/phonemes/recorded-v82/m.wav","./assets/phonemes/recorded-v82/n.wav","./assets/phonemes/recorded-v82/p.wav","./assets/phonemes/recorded-v82/r.wav","./assets/phonemes/recorded-v82/s.wav","./assets/phonemes/recorded-v82/t.wav","./assets/phonemes/recorded-v82/v.wav","./assets/phonemes/recorded-v82/w.wav","./assets/phonemes/recorded-v82/y.wav","./assets/phonemes/recorded-v82/z.wav","./assets/phonemes/recorded-v82/sh.wav","./assets/phonemes/recorded-v82/ch.wav","./assets/phonemes/recorded-v82/ng.wav","./assets/phonemes/recorded-v82/qu.wav","./assets/phonemes/recorded-v82/x.wav","./assets/phonemes/recorded-v82/k.wav","./assets/phonemes/recorded-v82/LICENSE.txt","./assets/home/fox-v103.png","./assets/home/fox-shut-v103.png","./assets/home/fox-open-v103.png","./assets/home/orca-v103.png","./assets/home/orca-shut-v103.png","./assets/home/orca-open-v103.png","./assets/home/hammerhead-v105.png","./assets/home/hammerhead-shut-v105.png","./assets/home/hammerhead-open-v105.png","./assets/home/shark-v105.png","./assets/home/shark-shut-v105.png","./assets/home/shark-open-v105.png","./assets/sea/clownfish.png","./assets/sea/seahorse.png","./assets/sea/angelfish.png","./assets/sea/hermitcrab.png","./assets/sea/jellyfish.png","./assets/sea/koi.png","./assets/sea/salmon.png","./assets/sea/mantisshrimp.png","./assets/sea/flapjack.png","./assets/sea/anglerfish.png","./assets/sea/bigjelly.png","./assets/sea/octopus.png","./assets/sea/seaturtle.png","./assets/sea/stingray.png","./assets/sea/dolphin.png","./assets/sea/humpback.png", "./assets/home/games-v80.png", "./reading-buddies.js?v=97", "./assets/sound-buddies/359.png", "./assets/sound-buddies/1.png", "./assets/sound-buddies/10.png", "./assets/sound-buddies/50.png", "./assets/sound-buddies/239.png", "./assets/sound-buddies/653.png", "./assets/sound-buddies/92.png", "./assets/sound-buddies/116.png", "./assets/sound-buddies/174.png", "./assets/sound-buddies/39.png", "./assets/sound-buddies/109.png", "./assets/sound-buddies/131.png", "./assets/sound-buddies/151.png", "./assets/sound-buddies/29.png", "./assets/sound-buddies/43.png", "./assets/sound-buddies/25.png", "./assets/sound-buddies/195.png", "./assets/sound-buddies/447.png", "./assets/sound-buddies/27.png", "./assets/sound-buddies/175.png", "./assets/sound-buddies/197.png", "./assets/sound-buddies/37.png", "./assets/sound-buddies/194.png", "./assets/sound-buddies/178.png", "./assets/sound-buddies/835.png", "./assets/sound-buddies/41.png",'./assets/phonemes/female-v81/a.wav','./assets/phonemes/female-v81/e.wav','./assets/phonemes/female-v81/i.wav','./assets/phonemes/female-v81/o.wav','./assets/phonemes/female-v81/u.wav','./assets/phonemes/female-v81/uu.wav','./assets/phonemes/female-v81/ee.wav','./assets/phonemes/female-v81/oo.wav','./assets/phonemes/female-v81/ay.wav','./assets/phonemes/female-v81/oh.wav','./assets/phonemes/female-v81/eye.wav','./assets/phonemes/female-v81/ow.wav','./assets/phonemes/female-v81/oy.wav','./assets/phonemes/female-v81/aw.wav','./assets/phonemes/female-v81/ar.wav','./assets/phonemes/female-v81/or.wav','./assets/phonemes/female-v81/er.wav','./assets/phonemes/female-v81/ear.wav','./assets/phonemes/female-v81/air.wav','./assets/phonemes/female-v81/b.wav','./assets/phonemes/female-v81/d.wav','./assets/phonemes/female-v81/f.wav','./assets/phonemes/female-v81/g.wav','./assets/phonemes/female-v81/h.wav','./assets/phonemes/female-v81/j.wav','./assets/phonemes/female-v81/k.wav','./assets/phonemes/female-v81/l.wav','./assets/phonemes/female-v81/m.wav','./assets/phonemes/female-v81/n.wav','./assets/phonemes/female-v81/p.wav','./assets/phonemes/female-v81/r.wav','./assets/phonemes/female-v81/s.wav','./assets/phonemes/female-v81/t.wav','./assets/phonemes/female-v81/v.wav','./assets/phonemes/female-v81/w.wav','./assets/phonemes/female-v81/y.wav','./assets/phonemes/female-v81/z.wav','./assets/phonemes/female-v81/sh.wav','./assets/phonemes/female-v81/ch.wav','./assets/phonemes/female-v81/th.wav','./assets/phonemes/female-v81/dh.wav','./assets/phonemes/female-v81/ng.wav','./assets/phonemes/female-v81/zh.wav','./math-tutor.js?v=97',"./reading-phonics.js?v=97","./reading-art.js?v=97","./reading-tutor.js?v=97","./reading-art.css?v=97","./assets/reading/atlas-1.webp","./assets/reading/atlas-2.webp","./assets/reading/atlas-3.webp","./assets/reading/atlas-4.webp","./assets/reading/atlas-5.webp","./assets/reading/atlas-6.webp","./assets/reading/atlas-7.webp",'./drive-mirror.js?v=132','./foundations.js?v=120','./foundation-ui.js?v=122','./foundations.css?v=97','./reading-data.js?v=97','./reading-core.js?v=98','./reading-assess.js?v=97','./reading-ui.js?v=122','./reading.css?v=97','./math-path-core.js?v=114','./math-path-ui.js?v=122','./math-path.css?v=97','./buddies.js?v=113','./sea-friends.js?v=110','./fox-core.js?v=110','./fox-ui.js?v=116','./fox-model.js?v=104','./sea-model.js?v=113','./rigged-model.js?v=113','./sea-friend-model.js?v=110','./buddy-world.js?v=111','./buddy-stage.js?v=113','./fox.css?v=110','./assets/vendor/three-r128.min.js?v=97','./assets/vendor/three-GLTFLoader-r128.js?v=97','./assets/vendor/three-SkeletonUtils-r128.js?v=97','./','./index.html','./manifest.json','./assets/home/shark-fin.svg','./assets/home/shark-192.png','./assets/home/shark-512.png','./learning-storage.js?v=127','./learning-recovery.js?v=131','./learning-core.js?v=132','./solo-lessons.js?v=118','./workbook-core.js?v=129','./workbook-ui.js?v=129','./stages-core.js?v=131','./stages-ui.js?v=132','./stages.css?v=130','./home.css?v=118','./subtraction.js?v=114','./adventure.js?v=132','./adventure.css?v=97','./visuals.js?v=123','./visuals.css?v=114','./assets/meadow.svg','./assets/jonah-avatar.webp','./assets/pokemon-catalog.js?v=97'];
// The 3D buddies are big and only the chosen one is used: each is saved the first time it is opened, not at install.
const LAZY = ['./assets/fox.glb?v=103','./assets/orca.glb?v=103','./assets/hammerhead.glb?v=105','./assets/whiteshark.glb?v=105','./assets/sea/clownfish.glb?v=110','./assets/sea/seahorse.glb?v=110','./assets/sea/angelfish.glb?v=110','./assets/sea/hermitcrab.glb?v=110','./assets/sea/jellyfish.glb?v=110','./assets/sea/koi.glb?v=110','./assets/sea/salmon.glb?v=110','./assets/sea/mantisshrimp.glb?v=110','./assets/sea/flapjack.glb?v=110','./assets/sea/anglerfish.glb?v=110','./assets/sea/bigjelly.glb?v=110','./assets/sea/octopus.glb?v=110','./assets/sea/seaturtle.glb?v=110','./assets/sea/stingray.glb?v=110','./assets/sea/dolphin.glb?v=110','./assets/sea/humpback.glb?v=110'];
// A missing recording or a large illustration must not block a startup fix.
// Save the entry pages together with every script and stylesheet they need.
const SHELL=CORE.filter(p=>['./','./index.html','./manifest.json'].includes(p)||/\.(js|css|svg)(?:\?|$)/.test(p));
const MEDIA=CORE.filter(p=>!SHELL.includes(p));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  const missing=await Promise.all(SHELL.map(async path=>
    ['./','./index.html','./manifest.json'].includes(path)||!await cache.match(path)?path:null));
  await cache.addAll(missing.filter(Boolean));
  await self.skipWaiting();
})()));
// Run only after activation. Warm up in small batches and retry missing items
// on a later visit. A failed fetch never removes a previously saved file.
let warming;
async function saveMedia(){
  const cache=await caches.open(CACHE);
  const saved=new Set((await cache.keys()).map(r=>r.url));
  const todo=MEDIA.filter(p=>!saved.has(new URL(p,self.registration.scope).href));
  for(let i=0;i<todo.length;i+=4){
    await Promise.allSettled(todo.slice(i,i+4).map(p=>cache.add(p)));
  }
}
self.addEventListener('message',event=>{
  if(event.data!=='save-offline-lessons')return;
  warming ||= saveMedia().catch(()=>{}).finally(()=>{warming=null;});
  event.waitUntil(warming);
});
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
let resources;
async function fromCache(cache,key){
  try{return await cache?.match(key);}catch(_){return undefined;}
}
async function getResource(req,url,app,scopeURL){
  let cache;
  try{cache=await caches.open(CACHE);}catch(_){}
  const path=url.pathname.slice(scopeURL.pathname.length);
  const entry=app&&['','index.html','manifest.json'].includes(path);
  let hit=await fromCache(cache,req);
  // An installed icon can use the directory, index.html, or a launch query.
  if(!hit&&entry&&path!=='manifest.json'){
    hit=await fromCache(cache,new URL('index.html',scopeURL).href)||await fromCache(cache,scopeURL.href);
  }
  if(hit&&!entry)return hit;
  const update=async signal=>{
    try{
      const response=await fetch(req,{cache:'no-cache',signal});
      if(!response.ok&&response.type!=='opaque')return hit||response;
      // A working network response is still usable if Cache Storage is full.
      if(cache){
        try{await cache.put(req,response.clone());}catch(_){}
      }
      return response;
    }catch(_){return hit||Response.error();}
  };
  if(!hit)return update();
  // Bound the entire refresh, including a response that stalls after headers.
  // An ordinary connection still gets the current page on the first visit.
  const controller=new AbortController();
  let timer;
  try{
    return await Promise.race([update(controller.signal),new Promise(resolve=>{
      timer=setTimeout(()=>{resolve(hit);controller.abort();},500);
    })]);
  }finally{clearTimeout(timer);}
}
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url),scopeURL=new URL(self.registration.scope);
  resources ||= new Set([...CORE,...LAZY].map(path=>new URL(path,scopeURL).pathname));
  const app=url.origin===scopeURL.origin&&resources.has(url.pathname);
  const art=url.origin==='https://raw.githubusercontent.com'&&url.pathname.startsWith('/PokeAPI/sprites/master/')&&/\.(png|svg|gif)$/.test(url.pathname);
  // Never intercept cloud sync, another app, or the independent startup page.
  if(app||art)event.respondWith(getResource(req,url,app,scopeURL));
});
