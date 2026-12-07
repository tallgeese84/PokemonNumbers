const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../focus-core.js'),K=require('../keep-awake.js');

const play=(state,{done,target=F.length(state),cues=0,rushed=0,left=false,day='2026-12-03',at})=>{
  const r={...F.start(state,{now:at??(state.rounds.length+1)*1000,day,section:'add'}),target,done,cues,rushed};
  return F.finish(state,r,{now:(at??(state.rounds.length+1)*1000)+500,left});
};

test('only questions he answers himself count towards a round',()=>{
  assert.equal(F.counts({section:'add'}),true);
  assert.equal(F.counts({section:'read',kind:'hunt'}),true);
  assert.equal(F.counts({section:'read',teach:true}),false,'teaching steps');
  assert.equal(F.counts({section:'read',observer:'grown-up'}),false,'grown-up marked reading');
  assert.equal(F.counts({section:'read',placement:true}),false,'the English check');
  assert.equal(F.counts({section:'read',skill:'placement',kind:'vocab'}),false,'the English check as recorded');
  assert.equal(F.counts({section:'path',skill:'checked'}),false);
  assert.equal(F.counts({section:'team'}),false);assert.equal(F.counts(null),false);
});
test('a round is focused when finished with at most one reminder and one rushed burst; right answers are not the test',()=>{
  assert.equal(F.isFocused({target:4,done:4,cues:1,rushed:1}),true);
  assert.equal(F.isFocused({target:4,done:4,cues:2,rushed:0}),false);
  assert.equal(F.isFocused({target:4,done:4,cues:0,rushed:2}),false);
  assert.equal(F.isFocused({target:4,done:3,cues:0,rushed:0}),false);
});
test('round length is earned: two focused rounds in a row add a stone, two misses take one away',()=>{
  let s=F.fresh();assert.equal(F.length(s),4);
  let out=play(s,{done:4});s=out.state;assert.equal(out.change,0);assert.equal(F.length(s),4);
  out=play(s,{done:4});s=out.state;assert.equal(out.change,1);assert.equal(F.length(s),5);
  // a focused round then an unfocused one resets the count
  s=play(s,{done:5}).state;s=play(s,{done:5,cues:3}).state;s=play(s,{done:5}).state;assert.equal(F.length(s),5);
  s=play(s,{done:5}).state;assert.equal(F.length(s),6);
  // two unfocused or unfinished rounds in a row step back
  out=play(s,{done:6,cues:2});s=out.state;assert.equal(out.change,0);
  out=play(s,{done:2,left:true});s=out.state;assert.equal(out.change,-1);assert.equal(F.length(s),5);
  // never below the first step, never above the last
  let lo=F.fresh();for(let i=0;i<6;i++)lo=play(lo,{done:1,left:true}).state;assert.equal(F.length(lo),4);
  let hi=F.fresh();for(let i=0;i<30;i++)hi=play(hi,{done:F.length(hi)}).state;assert.equal(F.length(hi),12);
});
test('leaving before the first answer is ignored; leaving part-way counts as unfinished',()=>{
  const s=F.fresh(),a=play(s,{done:0,left:true});assert.equal(a.ignored,true);assert.equal(a.state,s);
  const b=play(s,{done:2,left:true});assert.equal(b.round.complete,false);assert.equal(b.round.focused,false);assert.equal(b.state.miss,1);
  // a full round is never "focused" if he left at the very end before it closed
  assert.equal(play(s,{done:4,left:true}).round.focused,false);
});
test('summary for grown-ups and the learn-first rule',()=>{
  let s=F.fresh();
  s=play(s,{done:4,day:'2026-12-01',cues:1}).state;s=play(s,{done:4,day:'2026-12-03',cues:3,rushed:1}).state;s=play(s,{done:1,left:true,day:'2026-12-03'}).state;
  const m=F.summary(s,'2026-12-03','2026-11-27');
  assert.deepEqual(m.today,{started:2,complete:1,focused:0});
  assert.equal(m.week.complete,2);assert.equal(m.week.focused,1);assert.equal(m.week.left,1);assert.equal(m.week.cues,2);assert.equal(m.week.days,2);
  assert.equal(m.length,4);assert.equal(m.next,5);
  assert.equal(F.earnedPlay(s,'2026-12-03'),true,'one finished round today opens play, focused or not');
  assert.equal(F.earnedPlay(s,'2026-12-02'),false);
});
test('two devices merge: newer ladder position wins and rounds from both are kept',()=>{
  const a={...F.fresh(),step:2,updatedAt:10,rounds:[{at:1,day:'d'},{at:3,day:'d'}]},b={...F.fresh(),step:1,updatedAt:5,rounds:[{at:2,day:'d'},{at:3,day:'d'}]};
  const m=F.merge(a,b);assert.equal(m.step,2);assert.deepEqual(m.rounds.map(r=>r.at),[1,2,3]);
  assert.deepEqual(F.merge(null,undefined),{...F.fresh(),v:1});
});
test('the movement break has listening, moving and exactly one stay-still trick',()=>{
  for(const who of [{says:'Fox says',tail:'a fox tail'},{says:'Orca says',tail:'an orca tail'}])
  for(let i=0;i<50;i++){const b=F.moveBreak(Math.random,who);assert.equal(b.length,4);assert.equal(b.filter(x=>!x.fox).length,1);
    assert.ok(b.filter(x=>x.fox).every(x=>x.text.startsWith(who.says)),'the chosen buddy gives the moves');assert.ok(!b.find(x=>!x.fox).text.includes(' says'));
    assert.ok(b.every(x=>!/TAIL|[Ss]hark/.test(x.text)));assert.notEqual(b[0].text,b[1].text);}
  assert.ok(F.moveBreak().every(x=>!x.fox||x.text.startsWith('Buddy says')));
});

/* ---------- keeping the screen awake ---------- */
function fakes(opts={}){
  const listeners={},doc={visibilityState:'visible',addEventListener:(n,f)=>{(listeners[n]||=[]).push(f);},removeEventListener(){}};
  let clock=0,requests=0;const locks=[];
  const nav=opts.none?{}:{wakeLock:{request:async type=>{requests++;if(opts.deny)throw Object.assign(new Error('no'),{name:'NotAllowedError'});
    const l={type,released:false,ev:{},release(){if(this.released)return;this.released=true;(this.ev.release||[]).forEach(f=>f());},addEventListener(n,f){(this.ev[n]||=[]).push(f);}};locks.push(l);return l;}}};
  const win={setInterval:()=>1,clearInterval(){}};
  return {doc,nav,win,listeners,locks,get requests(){return requests;},tick:ms=>{clock+=ms;},now:()=>clock,fire:n=>(listeners[n]||[]).forEach(f=>f())};
}
const settle=()=>new Promise(r=>setTimeout(r,0));
test('keeps the screen on after a tap, lets go after 10 idle minutes, and comes back on the next tap',async()=>{
  const f=fakes();let enabled=true;const k=K.create({nav:f.nav,doc:f.doc,win:f.win,now:f.now,enabled:()=>enabled});
  k.start();await settle();assert.equal(k.active,true);assert.equal(k.status,'on');
  f.tick(9*60000);k.check();assert.equal(k.active,true,'still on before 10 minutes');
  f.tick(61000);k.check();assert.equal(k.active,false,'lets go so a forgotten tablet can sleep');assert.equal(f.locks[0].released,true);
  f.fire('pointerdown');await settle();assert.equal(k.active,true,'the next tap asks again');
  // the system drops the lock when the app is hidden; coming back asks again
  f.doc.visibilityState='hidden';f.locks.at(-1).release();f.fire('visibilitychange');assert.equal(k.active,false);
  f.doc.visibilityState='visible';f.fire('visibilitychange');await settle();assert.equal(k.active,true);
  // grown-up turns it off
  enabled=false;k.check();assert.equal(k.active,false);f.fire('pointerdown');await settle();assert.equal(k.active,false);
});
test('reports when the tablet cannot or will not keep the screen on',async()=>{
  const none=fakes({none:true}),k1=K.create({nav:none.nav,doc:none.doc,win:none.win,now:none.now});k1.start();await settle();assert.equal(k1.status,'unsupported');assert.equal(k1.active,false);
  const deny=fakes({deny:true}),k2=K.create({nav:deny.nav,doc:deny.doc,win:deny.win,now:deny.now});k2.start();await settle();assert.equal(k2.status,'blocked');
  // a refused request does not repeat until the next tap
  const n=deny.requests;deny.fire('visibilitychange');await settle();deny.fire('pointerdown');await settle();assert.ok(deny.requests>=n);
});
test('does not ask twice while a request is still waiting',async()=>{
  const f=fakes(),k=K.create({nav:f.nav,doc:f.doc,win:f.win,now:f.now});
  k.start();f.fire('pointerdown');f.fire('pointerdown');await settle();assert.equal(f.requests,1);assert.equal(f.locks.length,1);
});
test('Buddy coaches: four treats, bonus shells only for focused finished rounds, learn-first switched on once',()=>{
  const F=require('../focus-core.js');
  assert.deepEqual(F.TREATS.map(t=>t.id),['fish','shrimp','squid','cake']);
  assert.equal(F.treat('squid').emoji,'🦑');assert.equal(F.treat('nope').id,'fish');
  assert.equal(F.shellsFor({focused:true,left:false}),3);assert.equal(F.shellsFor({focused:false}),0);assert.equal(F.shellsFor({focused:true,left:true}),0);assert.equal(F.shellsFor(null),0);
  let m=F.migrateSettings({awake:true,rounds:true,firstThen:false});assert.equal(m.changed,true);assert.equal(m.settings.firstThen,true);assert.equal(m.settings.v,2);
  m=F.migrateSettings({...m.settings,firstThen:false});assert.equal(m.changed,false);assert.equal(m.settings.firstThen,false,'a grown-up turning it off later is kept');
  const st=F.fresh(),r=F.start(st,{now:1,day:'2026-12-07',section:'add'});r.done=r.target;const out=F.finish(st,r,{now:2});assert.equal(F.shellsFor(out.round),3);
});
