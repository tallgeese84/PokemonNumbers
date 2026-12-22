const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../sw.js'),'utf8');
const scope='https://tallgeese84.github.io/PokemonNumbers/';
function harness(){
 const events={},saved=new Map(),network=[],precache=[];
 const key=x=>new URL(typeof x==='string'?x:x.url,scope).href;
 const cache={match:async x=>saved.get(key(x))?.clone(),put:async(x,r)=>saved.set(key(x),r.clone()),addAll:async xs=>precache.push(...xs)};
 const ctx={URL,Response,AbortController,setTimeout,clearTimeout,caches:{open:async()=>cache},fetch:async(req)=>{network.push(key(req));return new Response('downloaded');},self:{registration:{scope},addEventListener:(type,fn)=>events[type]=fn,skipWaiting:async()=>{ctx.activated=true;}}};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 return {ctx,events,saved,network,precache,key,request(path,mode='cors'){let response;events.fetch({request:{method:'GET',url:key(path),mode},respondWith:p=>response=p});return response;}};
}
test('cached phonics, pictures and versioned scripts play without any network request',async()=>{
 const h=harness();h.ctx.fetch=()=>assert.fail('cached resource waited for the network');
 for(const path of ['assets/phonemes/recorded-v82/a.wav','assets/everyday/a-apple.png','reading-ui.js?v=97']){
  h.saved.set(h.key(path),new Response('saved '+path));
  assert.equal(await (await h.request(path)).text(),'saved '+path);
 }
});
test('a new sound downloads once and subsequent taps reuse the saved bytes',async()=>{
 const h=harness(),path='assets/phonemes/recorded-v82/qu.wav';
 assert.equal(await (await h.request(path)).text(),'downloaded');
 assert.equal(await (await h.request(path)).text(),'downloaded');
 assert.deepEqual(h.network,[h.key(path)]);
});
test('the home page checks for updates while media remains cached',async()=>{
 const h=harness();h.saved.set(h.key('index.html'),new Response('old home'));
 assert.equal(await (await h.request('index.html','navigate')).text(),'downloaded');
 assert.equal(h.network.length,1);
 assert.equal(await h.saved.get(h.key('index.html')).text(),'downloaded');
});
test('the saved home page remains available when offline',async()=>{
 const h=harness();h.saved.set(h.key('index.html'),new Response('offline home'));
 h.ctx.fetch=async()=>{throw new Error('offline');};
 assert.equal(await (await h.request('index.html','navigate')).text(),'offline home');
});
test('installing this cache fix reuses existing downloads and refreshes entry pages',async()=>{
 const h=harness();const paths=vm.runInContext('CORE',h.ctx);
 for(const path of paths)h.saved.set(h.key(path),new Response('already saved'));
 let work;h.events.install({waitUntil:p=>work=p});await work;
 assert.deepEqual(h.precache.sort(),['./','./index.html','./manifest.json'].sort());
 assert.equal(h.ctx.activated,true);
});
test('activating clears retired and superseded app files but keeps art, entry pages and current files',async()=>{
 const h=harness(),deleted=[];const paths=vm.runInContext('CORE',h.ctx);
 const keys=['assets/fox.glb?v=97','fox-model.js?v=97','fox-ui.js?v=97','assets/shark.glb?v=102','shark-model.js?v=102','assets/home/shark-v102.png','assets/orca.glb?v=103','assets/fox.glb?v=103','index.html','','?parent=1','assets/everyday/a-apple.png','assets/everyday/a-apple.png?x=1','https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',...paths];
 h.ctx.caches={keys:async()=>[CACHE_NAME()],delete:async()=>{},open:async()=>({keys:async()=>keys.map(k=>({url:h.key(k)})),delete:async r=>{deleted.push(r.url);return true;}})};
 function CACHE_NAME(){return vm.runInContext('CACHE',h.ctx);}
 h.ctx.self.clients={claim:async()=>{}};let work;h.events.activate({waitUntil:p=>work=p});await work;
 assert.deepEqual(deleted.sort(),['assets/fox.glb?v=97','fox-model.js?v=97','fox-ui.js?v=97','assets/shark.glb?v=102','shark-model.js?v=102','assets/home/shark-v102.png'].map(h.key).sort(),'old copies and the retired shark go; saved buddies stay');
 for(const f of ['buddies.js','fox-model.js','sea-model.js','rigged-model.js','buddy-world.js','buddy-stage.js','fox-ui.js'])assert.ok(paths.some(p=>p.startsWith('./'+f+'?v=')),f+' is saved for offline use');
 assert.ok(!paths.some(p=>/shark-model|assets\/shark\.glb|shark(-shut|-open)?-v10[0-2]/.test(p)),'the retired v100–v102 shark files are no longer saved');
 assert.ok(!paths.some(p=>/\.glb/.test(p)),'no 3D model is downloaded at install');
});
test('a 3D buddy or sea friend is saved the first time it is opened, then works offline',async()=>{
 const h=harness(),lazy=Array.from(vm.runInContext('LAZY',h.ctx),p=>p.replace(/\?v=\d+$/,''));
 const SEA=require('../sea-friends.js'),fs=require('fs'),path=require('path');
 assert.deepEqual(lazy.filter(p=>!p.includes('/sea/')).sort(),['./assets/fox.glb','./assets/hammerhead.glb','./assets/orca.glb','./assets/whiteshark.glb']);
 const sea=SEA.FRIENDS.filter(f=>f.model);assert.deepEqual(lazy.filter(p=>p.includes('/sea/')).sort(),sea.map(f=>'./'+f.model.replace(/\?v=\d+$/,'')).sort(),'every sea friend model is saved on first use');
 const core=vm.runInContext('CORE',h.ctx);for(const f of sea){assert.ok(core.includes('./'+f.pic),f.pic+' works offline');assert.ok(fs.existsSync(path.join(__dirname,'..',f.pic)));assert.ok(fs.existsSync(path.join(__dirname,'..',f.model.split('?')[0])));}
 assert.equal(await (await h.request('assets/orca.glb?v=103')).text(),'downloaded');
 h.ctx.fetch=()=>assert.fail('a saved buddy waited for the network');
 assert.equal(await (await h.request('assets/orca.glb?v=103')).text(),'downloaded');
});

test('a hanging website cannot hold a saved app on the startup screen',async()=>{
 const h=harness();let aborted=false;
 h.saved.set(h.key('index.html'),new Response('ready'));
 h.ctx.fetch=(_req,options)=>new Promise(()=>{
   options.signal.addEventListener('abort',()=>{aborted=true;});
 });
 // Shorten the real deadline for this test, but verify the installed limit.
 let delay;
 h.ctx.setTimeout=(fn,ms)=>{delay=ms;return setTimeout(fn,5);};
 for(const rel of ['index.html','./','index.html?launch=1']){
   aborted=false;
   assert.equal(await (await h.request(rel,'navigate')).text(),'ready');
   assert.ok(delay<=750);assert.equal(aborted,true);
 }
});
test('the home page still opens when caching a fresh response fails',async()=>{
 const h=harness(),cache=await h.ctx.caches.open();
 cache.put=async()=>{throw Error('full');};
 assert.equal(await (await h.request('index.html','navigate')).text(),'downloaded');
 h.ctx.caches.open=async()=>{throw Error('unavailable');};
 assert.equal(await (await h.request('index.html','navigate')).text(),'downloaded');
});
test('a missing sound does not prevent the lessons and controls from installing',async()=>{
 const h=harness(),cache=await h.ctx.caches.open(),attempts=[];
 const sound='./assets/phonemes/recorded-v82/a.wav';
 cache.keys=async()=>[];
 cache.add=async key=>{attempts.push(key);if(key===sound)throw Error('media offline');};
 let task;
 h.events.install({waitUntil:p=>task=p});await task;
 assert(h.ctx.activated);assert(!h.precache.includes(sound));
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 for(const [,path] of html.matchAll(/<(?:script[^>]* src|link rel="stylesheet" href)="([^"]+)"/g))
   assert.ok(h.precache.includes('./'+path),path+' is required to launch');
 h.events.message({data:'save-offline-lessons',waitUntil:p=>task=p});await task;
 assert(attempts.includes(sound));assert(attempts.includes('./assets/phonemes/recorded-v82/qu.wav'));
});
test('the independent update page stays outside the app navigation handler and never resets data',()=>{
 const h=harness(),html=fs.readFileSync(require('node:path').join(__dirname,'../start.html'),'utf8');
 assert.equal(h.request('start.html','navigate'),undefined);
 assert.match(html,/register\('\.\/sw\.js'/);
 assert.match(html,/href="\.\/index\.html"/);
 assert.doesNotMatch(html,/localStorage|indexedDB|unregister\(|caches\.delete/);
});
