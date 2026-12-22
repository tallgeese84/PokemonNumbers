const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../learning-recovery.js');
const C=require('../learning-core.js');
const G=require('../stages-core.js');

const day='2026-09-10',now=Date.parse(day+'T12:00:00');
const note={day,at:now,source:'parent',done:true};
function book(){
  const q=(id,section,minutes)=>({id,section,day,startedAt:now,activeMs:minutes*60000});
  return {app:'PokéMath learning',version:1,child:'Jonah',sessions:{
    sample:{id:'sample',build:123,rev:3,localDays:true,days:{},questions:{a:q('a','read',20),b:q('b','add',10)}}
  }};
}
const parse=b=>R.parse(JSON.stringify(b),now);
test('a restored day keeps the goals it earned before a change of schedule',()=>{
  const data=book(),t=new C.Tracker({now:()=>now});
  data.parentConfirmation=note;
  const restored=parse(data);
  t.merge(restored.sessions);t.merge(parse(data).sessions);
  const p=G.dailyProgress(G.practiceTime(t.sessions,day));
  assert.equal(p.remaining,0);assert.equal(p.englishTarget,20*60000);assert.equal(p.mathsTarget,10*60000);
  assert.equal(C.allQuestions(t.sessions).length,2);
  assert.equal(G.dailyProgress(G.practiceTime(t.sessions,'2026-09-11')).remaining,30*60000);
  assert.deepEqual(restored.note,note);assert.equal(restored.chinese,undefined);
  assert.deepEqual(data.sessions,restored.sessions);
});
test('a restore never rolls a newer session back',()=>{
  const b=book(),incoming=parse(b),t=new C.Tracker({now:()=>now});
  b.sessions.sample.rev++;b.sessions.sample.questions.a.activeMs++;
  t.merge(b.sessions);t.merge(incoming.sessions);
  assert.equal(t.sessions.sample.rev,4);
  assert.equal(t.sessions.sample.questions.a.activeMs,1200001);
});
test('another child, invalid revisions, malformed dates and unsafe keys are refused',()=>{
  const b=book();
  assert.throws(()=>parse({...b,child:'Someone else'}));
  assert.throws(()=>parse({...b,parentConfirmation:{...note,day:'2026-02-31'}}));
  assert.throws(()=>parse({...b,parentConfirmation:{...note,at:now+3600000}}));
  assert.throws(()=>parse({...b,['__proto__']:{}}));
  b.sessions.sample.rev=-1;assert.throws(()=>parse(b));
  b.sessions.sample.rev=1;b.sessions.sample.questions.a.id='b';assert.throws(()=>parse(b));
});
test('only the most recent dated confirmation applies, including undo',()=>{
  const entry=value=>({learningState:{parentDays:{state:{[day]:value}}}});
  const sessions={first:entry(note)};
  assert.equal(R.confirmation(sessions,day).done,true);
  assert.equal(R.confirmation(sessions,'2026-09-11'),undefined);
  const undo=entry({...note,at:now+1,done:false});
  assert.equal(R.confirmation({undo,...sessions},day).done,false);
  assert.equal(R.confirmation({...sessions,undo},day).done,false);
  assert.equal(R.confirmation({fake:entry({...note,source:'test'})},day),undefined);
});
test('Chinese daily snapshots use maxima, never a sum or invented answers',()=>{
  const entry=c=>({learningState:{chineseDays:{state:{[day]:c}}}});
  const sessions={first:entry({ms:120000,writes:4}),later:entry({ms:145000,writes:3,first:-2})};
  let days={},calls=0;
  const hw={cloud:()=>({days}),accept:x=>{calls++;days=x.days;}};
  R.recoverChinese(hw,sessions);R.recoverChinese(hw,sessions);
  assert.deepEqual(days,{[day]:{ms:145000,writes:4}});assert.equal(calls,1);
  const exportData={...book(),chinese:{v:1,student:'Jonah',days,characters:{},skills:{}}};
  assert.deepEqual(parse(exportData).chinese.days,days);
  exportData.chinese.student='Someone else';assert.equal(parse(exportData).chinese,undefined);
});
test('recent records can be recovered before any upload if one subject is unavailable',async()=>{
  const seen=[];
  const cfg={url:'https://example.invalid/',code:'test lesson'};
  const records=book().sessions;
  const request=async(url,options)=>{
    seen.push(new URL(url));assert.equal(options.method||'GET','GET');
    assert.equal(options.cache,'no-store');
    return {ok:url.includes('sessions.json'),json:async()=>records};
  };
  const res=await R.recent(cfg,{now,request});
  assert.deepEqual(res.sessions,records);assert.equal(res.chinese,undefined);assert(res.unavailable);
  assert.equal(seen.length,2);assert.equal(seen[0].pathname,'/fam/test%20lesson/pokemathAnalytics/sessions.json');
  assert.equal(JSON.parse(seen[0].searchParams.get('startAt')),String(now-2*86400000));
  assert.equal(seen[1].pathname,'/fam/test%20lesson/pokemath/huawen.json');
  const other=await R.recent(cfg,{now,request:async url=>{
    if(url.includes('sessions.json'))throw Error('offline');
    return {ok:true,json:async()=>({v:1,kid:'jonah'})};
  }});
  assert(other.unavailable);assert.deepEqual(other.sessions,{});assert.equal(other.chinese.kid,'jonah');
});

test('an unavailable family server never holds up local startup or blocks the home controls',async()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'../adventure.js'),'utf8');
  const boot=source.slice(source.indexOf('  const ready=(async()=>'),source.indexOf('  async function deviceId('));
  let release;
  const delayed=new Promise(resolve=>release=resolve);
  const dom={app:{inert:false},todayTitle:{},todayNext:{},todayTime:{},goalMinutes:{},enableBonus:{}};
  const context={
    $:id=>dom[id],window:{},navigator:{onLine:true},localStorage:{getItem:()=>null,setItem(){}},
    SharkStorage:{loadJournal:async()=>({sessions:{}}),listen(){}},SharkRecovery:{recoverChinese(){}},
    C,crypto:globalThis.crypto,PokeAdultReading:{VERSION:1},PokeMirror:{mount(){}},
    settings:{},SETTINGS:'local',deviceId:async()=>'local',
    getSyncCfg:async()=>({url:'https://example.invalid'}),needsHistory:()=>true,
    readRecent:()=>delayed,mergeJournal(){},rememberChinese(){},updateLease(){},
    render(){dom.app.inert=false;},parentOpen:()=>false,mode:'home',stages:{home(){dom.refreshed=true;}}
  };
  vm.createContext(context);
  const ready=vm.runInContext(boot+'\nready',context);
  let timer;
  try{
    await Promise.race([ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('network blocked boot')),1000);})]);
    assert.equal(context.loaded,true);assert.equal(context.checkingHistory,true);
    assert.equal(dom.app.inert,false);
    release(true);await new Promise(r=>setImmediate(r));
    assert.equal(context.checkingHistory,false);assert.equal(dom.refreshed,true);
  }finally{clearTimeout(timer);release(true);}
});
