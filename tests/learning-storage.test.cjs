const {test} = require('node:test');
const assert = require('node:assert/strict');
const {IDBFactory} = require('fake-indexeddb');
const create = require('../learning-storage.js');
const KEY='pokemath_learning_v1', CHINESE='family.huawen.v1.jonah';
const session=(id,rev)=>({id,rev,days:{},questions:{q:{id:'q',activeMs:100*rev,writingSample:{strokes:[[1,2,3]]}}}});
const fixture=()=>({sessions:{a:session('a',2),b:session('b',3)},dirty:['b'],goalShown:{first:true},breakShown:{later:true},lastSync:12,bonusDay:null});
function device(){
  const keys=new Map([[KEY,JSON.stringify(fixture())],[CHINESE,'{"v":1,"at":4}'],['cubs_caught','1,2'],['mochi_state','keep'],['hq_learning','keep']]);
  const win={indexedDB:new IDBFactory(),localStorage:{
    getItem:k=>keys.get(k)??null,
    setItem(k,v){if(win.full)throw new DOMException('Quota exceeded','QuotaExceededError');keys.set(k,v);},
    removeItem:k=>keys.delete(k)
  }};
  return {win,keys};
}
test('a full browser can move a large journal and restart with every record and pending revision',async()=>{
  const {win,keys}=device(),old=fixture();
  old.sessions.a.questions.q.sample='书'.repeat(1500000);
  keys.set(KEY,JSON.stringify(old));win.full=true;
  const storage=create(win),moved=await storage.migrate();
  assert.equal(moved.moved,true);assert.deepEqual(moved.data,old);
  assert(!keys.has(KEY));assert.equal(keys.get(CHINESE),'{"v":1,"at":4}');
  assert.equal(keys.get('cubs_caught'),'1,2');assert.equal(keys.get('mochi_state'),'keep');assert.equal(keys.get('hq_learning'),'keep');
  old.sessions.b=session('b',4);old.sessions.c=session('c',1);old.dirty=['b','c'];
  await storage.saveJournal(old);
  const fresh=create(win),saved=await fresh.loadJournal();
  assert.deepEqual(saved,old);
  saved.dirty=[];saved.lastSync=88;
  await fresh.saveJournal(saved);
  assert.deepEqual(await create(win).loadJournal(),saved);
});
test('failure or invalid history leaves the original untouched',async()=>{
  const {win,keys}=device(),raw=keys.get(KEY);
  win.indexedDB=undefined;
  await assert.rejects(create(win).migrate());
  assert.equal(keys.get(KEY),raw);
  const single=create(win),data=await single.loadJournal();
  assert.deepEqual(data,fixture());assert.equal(await single.saveJournal(data),'local');
  keys.set(KEY,'{broken');const corrupt=create(win);
  await corrupt.loadJournal();await assert.rejects(corrupt.saveJournal(data));
  assert.equal(keys.get(KEY),'{broken');
});
test('another tab writing during the copy keeps its newer local snapshot',async()=>{
  const {win,keys}=device(),storage=create(win),newer=fixture();
  const copying=storage.migrate();
  newer.sessions.b=session('b',7);keys.set(KEY,JSON.stringify(newer));
  assert.equal((await copying).moved,false);
  assert.deepEqual(JSON.parse(keys.get(KEY)),newer);
  assert.deepEqual(await create(win).loadJournal(),newer);
});
test('a stale tab cannot roll back a newer lesson or erase an unrelated session',async()=>{
  const {win}=device(),a=create(win),b=create(win);
  const left=await a.loadJournal(),right=await b.loadJournal();
  left.sessions.b=session('b',9);left.lastSync=66;await a.saveJournal(left);
  right.sessions.b=session('b',4);right.sessions.c=session('c',1);right.dirty=[];await b.saveJournal(right);
  const after=await create(win).loadJournal();
  assert.equal(after.sessions.b.rev,9);assert.equal(after.sessions.c.rev,1);assert.equal(after.lastSync,66);assert.deepEqual(after.dirty,['b']);
});
test('Chinese answers, time, repetitions and position survive an entirely full Web Storage area',async()=>{
  const {win,keys}=device(),s=create(win);
  win.full=true;
  const old=JSON.parse(keys.get(CHINESE)),work={v:1,at:5,savedAt:7,unit:'J1',step:1,batch:3,focus:'三',chars:{'三':{n:3}},history:[{topic:'三',first:false}],days:{today:{ms:289000,attempts:27}}};
  assert.equal(await s.saveChinese(work),'database');
  assert.deepEqual(JSON.parse(keys.get(CHINESE)),old);
  assert.deepEqual(await create(win).loadChinese(old),work);
  const later=structuredClone(work);later.days.today.ms+=4000;later.savedAt++;
  await s.saveChinese(later);await s.saveChinese(work);
  assert.deepEqual(await create(win).loadChinese(old),later);
  assert.deepEqual(await create(win).loadChinese({...old,at:10}),{...old,at:10});
});
test('Chinese only reports failure when both stores fail and can retry',async()=>{
  const {win,keys}=device();win.indexedDB=undefined;win.full=true;
  const s=create(win),work={v:1,at:30,savedAt:42,step:1};
  await assert.rejects(s.saveChinese(work));
  win.full=false;assert.equal(await s.saveChinese(work),'local');
  assert.deepEqual(JSON.parse(keys.get(CHINESE)),work);
});
test('a transaction abort after a write request cannot release the old copy',async()=>{
  const {win,keys}=device(),original=keys.get(KEY),open=win.indexedDB.open.bind(win.indexedDB);
  win.indexedDB.open=(...args)=>{
    const req=open(...args);
    req.addEventListener('success',()=>{
      const db=req.result,transaction=db.transaction.bind(db);
      db.transaction=(names,mode)=>{
        const tx=transaction(names,mode);
        if (mode==='readwrite') queueMicrotask(()=>tx.abort());
        return tx;
      };
    });
    return req;
  };
  await assert.rejects(create(win).migrate());
  assert.equal(keys.get(KEY),original);
});
