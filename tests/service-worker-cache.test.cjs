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
 const ctx={URL,Response,caches:{open:async()=>cache},fetch:async(req)=>{network.push(key(req));return new Response('downloaded');},self:{registration:{scope},addEventListener:(type,fn)=>events[type]=fn,skipWaiting:async()=>{ctx.activated=true;}}};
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
 const keys=['assets/fox.glb?v=97','fox-model.js?v=97','fox-ui.js?v=97','index.html','','?parent=1','assets/everyday/a-apple.png','assets/everyday/a-apple.png?x=1','https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',...paths];
 h.ctx.caches={keys:async()=>[CACHE_NAME()],delete:async()=>{},open:async()=>({keys:async()=>keys.map(k=>({url:h.key(k)})),delete:async r=>{deleted.push(r.url);return true;}})};
 function CACHE_NAME(){return vm.runInContext('CACHE',h.ctx);}
 h.ctx.self.clients={claim:async()=>{}};let work;h.events.activate({waitUntil:p=>work=p});await work;
 assert.deepEqual(deleted.sort(),[h.key('assets/fox.glb?v=97'),h.key('fox-model.js?v=97'),h.key('fox-ui.js?v=97')].sort());
 assert.ok(paths.some(p=>/^\.\/assets\/shark\.glb\?v=\d+$/.test(p))&&paths.some(p=>/^\.\/shark-model\.js\?v=\d+$/.test(p)),'the shark model and its loader are saved for offline use');
 assert.ok(!paths.some(p=>/fox\.glb|fox-model|fox-v80/.test(p)),'the retired fox files are no longer saved');
});
