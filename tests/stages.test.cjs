const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../stages-core.js'),C=require('../learning-core.js'),P=require('../reading-phonics.js');
function inZone(t,zone){
 const original=process.env.TZ;
 t.after(()=>{if(original===undefined)delete process.env.TZ;else process.env.TZ=original;});
 process.env.TZ=zone;
}
function learner(){
 let now=Date.parse('2026-11-02T18:00:00Z');
 const t=new C.Tracker({now:()=>now});
 function mark(id,index=0,outcome='independent'){
  const skill=G.skills[id],c=skill.cards[index];
  t.begin(G.meta(skill,c));const q=t.question();now+=900;
  if(outcome==='model')t.help('answer');
  if(outcome==='leave')return q;
  if(c.adult)t.observe(outcome==='model'?'independent':outcome);
  else{
   if(outcome==='wrong')t.answer('wrong',false);
   t.answer(c.answer,true);
  }
  return q;
 }
 return {t,mark,day:()=>C.dayKey(now),next:()=>{now+=86400000;},get:()=>G.status(t.sessions,C.dayKey(now))};
}
test('the playable paths cover both alphabets, all sounds, legal number rows and recorded phonemes',()=>{
 const all=Object.values(G.skills),cards=all.flatMap(s=>s.cards);
 const az='abcdefghijklmnopqrstuvwxyz';
 for(const form of ['upper','lower']){
  assert.equal(cards.filter(c=>c.letterSkill==='name'&&c.letterCase===form).map(c=>c.letter).sort().join(''),az);
 }
 assert.equal(cards.filter(c=>c.letterSkill==='sound').map(c=>c.letter).sort().join(''),az);
 for(const s of all){
  assert.equal(new Set(s.cards.map(c=>c.key)).size,s.cards.length,s.id);
  for(const c of s.cards){
   for(const part of [...c.parts||[],...c.modelParts||[]])for(const key of P.clipKeys(part))assert(P.clips.includes(key),key);
   if(!c.adult)assert((c.tiles||[c.answer]).every(x=>c.options.includes(x)),c.face);
   if(c.equation){
    const [a,op,b,equals,total]=c.face.replace('?',c.answer).split(' ');
    assert.equal(equals,'=');
    assert.equal(op==='+'?Number(a)+Number(b):Number(a)-Number(b),Number(total),c.face);
    assert(Math.max(+a,+b,+total)<=(s.level===2?5:10));
   }
  }
 }
});
test('complete both paths using real rounds, without granting a second day by replaying or skipping a skill',()=>{
 const l=learner();
 for(const subject of ['maths','english']){
  for(let i=0;i<4;i++){
   const check=()=>l.get().paths[subject];
   for(let day=1;day<=2;day++){
    const path=check();assert.equal(path.current.level,i+1);assert(!path.complete);
    assert(path.list.slice(i+1).every(g=>g.locked));
    for(const item of path.current.items){
     let skill=l.get().skills[item.id],guard=0;
     while(!skill.waiting&&!skill.clear){
      const round=G.round(skill);
      assert(round.cards.length>0&&round.cards.length<=4,skill.id);
      for(const c of round.cards){
       assert(!c.adult,'cannot require an observer: '+skill.id);
       l.mark(skill.id,skill.cards.indexOf(c));
      }
      skill=l.get().skills[item.id];
      assert(++guard<=10,item.id);
     }
     if(day===1){
      assert.equal(skill.clear,false,skill.id);
      l.mark(skill.id);
      assert(!l.get().skills[item.id].clear);
     }
    }
    if(day===1)assert.equal(check().current.level,i+1);
    else assert(check().list[i].complete);
    l.next();
   }
   if(subject==='maths')assert.equal(l.get().paths.english.current.level,1);
  }
  assert(l.get().paths[subject].complete);
 }
 const final=l.get(),recent={recent:{learningState:{goals:{state:{version:1,cleared:final.cleared}}}}};
 assert(G.status(recent,l.day()).paths.english.complete);
 assert(!G.status(recent,'2026-10-01').paths.english.complete,'future mastery does not leak into yesterday');
});
test('a help tap, abandoned or incorrect answer cannot turn into unaided evidence after a fresh launch that day',()=>{
 const l=learner();
 const a=l.mark('name',0,'model');assert.equal(a.adultOutcome,'helped');
 l.mark('name');
 const c=l.mark('compare10',0,'wrong');l.mark('compare10',0);
 const h=l.mark('names1',0,'leave');l.t.help('reveal');l.mark('names1');
 l.next();l.mark('name');l.mark('compare10');l.mark('names1');
 const s=G.status(JSON.parse(JSON.stringify(l.t.sessions)),l.day());
 assert(!s.skills.name.clear);
 assert.equal(s.skills.compare10.byItem[c.goalItem].length,1);
 assert.equal(s.skills.names1.byItem[h.goalItem].length,1);
 l.next();l.mark('name');assert(l.get().skills.name.clear);
});
test('matching independent maths and adult letter history transfers, never pictures, models, tracing or guesses',()=>{
 const l=learner();
 for(let d=0;d<2;d++){
  for(const [a,b] of [[5,1],[5,2],[3,2],[4,1]]){
   const meta={section:'sub',skill:'sub',format:'result',expected:a-b,a,b};
   l.t.begin({...meta,support:'pictures'});l.t.answer(a-b,true);
   l.t.begin({...meta,support:'numbers',manual:true});l.t.answer(a-b,true);
  }
  const m={section:'read',letterRecallVersion:1,letterSkill:'name',letterCase:'lower',kind:'adultLetterRecall',observer:'grown-up'};
  l.t.begin({...m,letter:'s'});l.t.observe('independent');
  l.t.begin({...m,letter:'a',letterCase:undefined,kind:'letterModel',teach:true});l.t.answer('a',true);
  l.t.begin({...m,letter:'a'});l.t.observe('independent');
  l.next();
 }
 assert(!l.get().skills.sub5.clear);
 assert.equal(l.get().skills.names1.byItem['s:lower'].length,2);
 assert.equal(l.get().skills.names1.byItem['a:lower'],undefined);
 for(let d=0;d<2;d++){
  for(const [a,b] of [[5,1],[5,2],[3,2],[4,1]]){
   l.t.begin({section:'sub',skill:'sub',format:'result',support:'numbers',expected:a-b,a,b});
   l.t.answer(a-b,true);
  }
  l.next();
 }
 assert(l.get().skills.sub5.clear);assert(!l.get().skills.sub10.clear);
 assert(l.get().paths.maths.list[1].locked,'the rest of stage one is still needed');
});
test('daily plan splits active work across midnight and does not count passive taps or double-count daily reading',()=>{
 let now=Date.parse('2026-12-09T23:59:59');
 const t=new C.Tracker({now:()=>now});
 t.begin({section:'read',dailyVersion:2,dailyStage:'words',kind:'adultBlend'});
 now+=3500;t.observe('independent');t.setSection('home');
 now+=4000;t.tick();
 t.begin(G.meta(G.skills.read20,G.skills.read20.cards[0]));now+=2500;t.observe('independent');
 t.begin({section:'cards'});now+=3000;t.tick();
 assert.equal(G.status(t.sessions,'2026-12-09').time.words,1000);
 assert.deepEqual(G.status(t.sessions,'2026-12-10').time,{sounds:0,words:2500,writing:0,reading:0,maths:2500});
});

test('a saved morning and afternoon make one Singapore day after a cold start or repeated sync',t=>{
 inZone(t,'Asia/Singapore');
 const day='2026-12-18',old='2026-12-17',at=hour=>Date.parse(day+'T'+hour+'+08:00');
 const morning=at('09:00:00'),afternoon=at('15:00:00');
 const early={id:'early',build:118,rev:2,startedAt:morning,updatedAt:at('14:01:00'),
  days:{[old]:{practiceMs:1199000,sections:{read:1199000}},[day]:{practiceMs:1000,sections:{read:1000}}},
  questions:{
   a:{section:'read',startedAt:morning,day:old,activeMs:1198000,completedAt:morning+1198000},
   b:{section:'read',startedAt:at('13:59:59'),completedAt:at('14:00:01'),day:old,activeMs:2000,activeByDay:{[old]:1000,[day]:1000}}}};
 const late={id:'late',build:118,rev:1,startedAt:afternoon,updatedAt:afternoon+600000,
  days:{[day]:{practiceMs:600000,sections:{sub:600000}}},
  questions:{c:{section:'sub',startedAt:afternoon,day,activeMs:600000,activeByDay:{[day]:600000}}}};
 const saved={early,late},before=JSON.stringify(saved),now=at('17:00:00');
 const tracker=new C.Tracker({now:()=>now,sessions:{early}});
 const plan=(ss,d=day)=>G.todayPlan(G.status(ss,d));
 assert.equal(plan(tracker.sessions).remaining,600000);
 assert.equal(plan(tracker.sessions).skill.subject,'maths');
 tracker.merge(saved);tracker.merge(structuredClone(saved));
 const reopened=JSON.parse(JSON.stringify(tracker.sessions));
 assert.equal(plan(reopened).kind,'done');
 assert.equal(plan(reopened,old).ms,0);
 assert.equal(C.summarize(reopened,day).practiceMs,1800000);
 assert.deepEqual(C.summarize(reopened,day).sections,{read:1200000,sub:600000});
 assert.equal(JSON.stringify(saved),before,'reading history does not edit raw sync records');
});

test('resuming a pre-update question does not lose, double or move its old seconds',ctx=>{
 inZone(ctx,'Asia/Singapore');
 let now=Date.parse('2026-12-18T15:30:00+08:00');
 const startedAt=Date.parse('2026-12-18T08:30:00+08:00');
 const s={id:'s',build:118,rev:1,startedAt,days:{},questions:{a:{section:'sub',startedAt,day:'2026-12-17',activeMs:3000,activeByDay:{'2026-12-17':3000}}}};
 const t=new C.Tracker({now:()=>now,sessions:{s}});
 t.begin({section:'sub'},{sid:'s',qid:'a'});now+=2000;t.answer(2,true);
 assert.equal(G.status(t.sessions,'2026-12-18').time.maths,5000);
 assert.equal(G.status(t.sessions,'2026-12-17').time.maths,0);
});

for(const [zone,cutoff] of [
 ['Asia/Singapore','2026-12-18T06:00:00Z'], // Chicago midnight
 ['America/Chicago','2026-12-18T16:00:00Z'], // Singapore midnight
 ['Asia/Kathmandu','2026-12-18T00:00:00Z'], // UTC midnight
 ['America/New_York','2026-03-08T07:00:00Z'], // spring forward
 ['America/New_York','2026-11-01T06:00:00Z'] // fall back
])test('the timer ignores a non-midnight boundary in '+zone+' at '+cutoff,ctx=>{
 inZone(ctx,zone);
 let now=Date.parse(cutoff)-1000;
 const t=new C.Tracker({now:()=>now});
 const day=C.dayKey(now);
 t.begin({section:'sub'});now+=2000;t.tick();
 assert.equal(C.dayKey(now),day);
 assert.equal(G.status(t.sessions,day).time.maths,2000);
 assert.equal(C.summarize(t.sessions,day).practiceMs,2000);
 now=Date.parse(day+'T23:59:59');t.resume();now+=2500;t.tick();
 assert.equal(G.status(t.sessions,day).time.maths,3000);
 assert.equal(G.status(t.sessions,C.shiftDay(day,1)).time.maths,1500);
});

test('changing device zones without a reload keeps earned local dates through a restart and sync',ctx=>{
 inZone(ctx,'Asia/Singapore');
 let now=Date.parse('2026-12-18T01:00:00Z');
 const t=new C.Tracker({now:()=>now});
 const skill=G.skills.solo_names1,card=skill.cards[0];
 t.begin(G.meta(skill,card));now+=2000;t.answer(card.answer,true);
 assert.equal(C.dayKey(now),'2026-12-18');
 process.env.TZ='Asia/Kathmandu';
 assert.equal(C.dayKey(now),'2026-12-18');
 assert.equal(G.status(t.sessions,C.dayKey(now)).time.sounds,2000);
 process.env.TZ='America/Chicago';
 assert.equal(C.dayKey(now),'2026-12-17','same instant, new local date');
 assert.equal(C.ZONE,'America/Chicago');
 t.begin({section:'sub'});now+=3000;t.answer(2,true);
 const saved=JSON.parse(JSON.stringify(t.sessions)),fresh=new C.Tracker({now:()=>now,sessions:saved});
 fresh.merge(t.sessions);
 const here=G.status(fresh.sessions,'2026-12-17'),there=G.status(fresh.sessions,'2026-12-18');
 assert.equal(here.time.maths,3000);assert.equal(here.time.sounds,0);assert.equal(here.soloCount,0);
 assert.equal(there.time.sounds,2000);assert.equal(there.soloCount,1);
 assert.deepEqual(there.skills[skill.id].byItem[card.key],['2026-12-18']);
});

test('v119 Singapore midnight does not split a local morning on upgrade',ctx=>{
 inZone(ctx,'America/Chicago');
 const start=Date.parse('2026-12-18T15:59:59Z'),day='2026-12-18',split={[day]:1000,'2026-12-19':2000};
 const s={id:'old',build:119,zone:'Asia/Singapore',startedAt:start,updatedAt:start+3000,rev:4,
  days:{[day]:{practiceMs:1000},'2026-12-19':{practiceMs:2000}},
  questions:{a:{section:'read',startedAt:start,completedAt:start+3000,day,activeMs:3000,activeByDay:split}}};
 assert.equal(G.status({s},day).time.reading,3000);
 assert.equal(C.summarize({s},day).practiceMs,3000);
 assert.equal(G.status({s},'2026-12-19').time.reading,0);
 assert.equal(s.questions.a.activeByDay[day],1000);
});

test('daily clock counts each subject once and never lets extra practice replace the other',()=>{
 const state=G.status(),next=()=>G.todayPlan(state),min=60000;
 const reading={complete:false,stage:{label:'Writing'}};
 const first=G.todayPlan(state,reading);
 assert.equal(first.kind,'skill');assert.equal(first.skill.id,'sub5');
 assert.equal(first.remaining,30*min);
 state.time.sounds=1000;assert.equal(next().skill.bucket,'maths');
 state.time={sounds:8*min,words:0,reading:0,writing:0,maths:4*min};
 assert.equal(next().remaining,18*min,'work in a single English area still counts toward English');
 state.time.maths=30*min;
 assert.equal(next().maths,20*min);assert.equal(next().remaining,2*min);
 assert.equal(next().skill.subject,'english');assert.notEqual(next().skill.bucket,'sounds');
 assert.equal(next().skill.id,'solo_readCvc');
 state.time={sounds:0,words:0,reading:22*min,writing:0,maths:20*min-1};
 const last=G.todayPlan(state,reading);
 assert.equal(last.english,10*min);
 assert.equal(last.remaining,1);
 assert.equal(last.skill.subject,'maths','do not send him back to an unfinished reading routine after the English time goal');
 state.time.maths++;
 assert.equal(next().kind,'done');assert.equal(next().remaining,0);
 assert.equal(G.todayPlan(state,reading).kind,'done');
 assert(!state.paths.english.complete,'time alone never clears a stage');
});

test('lesson timer excludes passive viewing and the grown-up check-in, but counts active number games',()=>{
 const day='2026-12-09',questions=[
   {section:'read',dailyStage:'sounds',kind:'adultStageEnd'},
   {section:'read',kind:'adultPracticeMore'},{section:'fox'},{section:'team'},
   {section:'read',kind:'letterModel',activeMs:0},
   ...['hide','tower','zap'].map(section=>({section}))
 ].map(q=>({day,activeMs:3000,...q}));
 const time=G.practiceTime({session:{questions}},day);
 assert.equal(time.maths,9000);
 assert.equal(G.dailyProgress(time).english,0);
});

test('each playable solo card has a solvable answer, supported audio and illustrations, and no observed marks',()=>{
 const Solo=require('../solo-lessons.js'),Art=require('../reading-art.js'),F=require('../letter-formation.js');
 for(const item of Object.values(G.skills).filter(x=>!x.solo)){
  for(const c of item.cards){
   const meta=G.meta(item,c),context=item.id+' '+c.key;
   assert(!c.adult&&!meta.observer,context);
   const choices=Solo.choices(c,()=>.16);
   assert(choices.length>=2,context);
   if(!c.tiles)assert.equal(choices.filter(v=>v===c.answer).length,1,context);
   else{
    const left=[...choices];
    for(const v of c.tiles){
     assert(left.includes(v),context);
     if(!c.keypad)left.splice(left.indexOf(v),1);
    }
    assert.equal(c.tiles.join(' '),meta.expected);
   }
   if(c.pictures)for(const x of c.options)assert(Art.has(x),x);
   if(c.trace)assert(F.DATA[c.trace],context);
   if(item.id.startsWith('solo_sounds'))assert(!choices.includes('c')||!choices.includes('k'),'same sound');
  }
 }
});
test('observed and solo evidence are separate while either full clearance opens a skill',()=>{
 const l=learner();
 for(let i=0;i<2;i++){
  for(const [k] of G.skills.solo_names1.cards.entries())l.mark('solo_names1',k);
  l.mark('name');
  l.mark('solo_listen',0,'wrong');
  l.mark('solo_listen',1,'model');
  l.mark('solo_listen',2);
  l.next();
 }
 const s=l.get(),items=s.paths.english.list[0].items;
 assert(s.skills.solo_names1.clear);assert(!s.skills.names1.clear);
 assert(s.skills.name.clear);assert(!s.skills.solo_name.clear);
 assert(items.find(x=>x.id==='solo_name').clear);
 assert(!s.skills.solo_listen.clear);assert(!s.skills.listen.clear);
 assert(!s.cleared.solo_name&&!s.cleared.names1);
});

test('spoken feedback splits at local midnight without reopening answers or losing saved time',ctx=>{
 inZone(ctx,'Asia/Kathmandu');
 let now=Date.parse('2026-12-19T23:59:55');
 const t=new C.Tracker({now:()=>now}),ref=t.begin({section:'sub'},null,true),q=t.question();
 const prompt=t.playback();now+=1500;prompt.start();now+=1000;prompt.end();
 now+=1500;t.answer(3,true);
 const voice=t.playback(ref);
 now+=250;voice.start();now+=2350;voice.end();now+=2500;t.tick();
 assert.equal(q.firstResponseMs,2500);assert.equal(q.activeMs,2500);assert.equal(q.responses.length,1);
 assert.equal(t.question(),null);assert.equal(t.timedQuestion(),null);
 const saved=JSON.parse(JSON.stringify(t.sessions));
 const restored=new C.Tracker({sessions:saved,now:()=>now});restored.merge(t.sessions);
 for(const [day,ms] of [['2026-12-19',3250],['2026-12-20',1600]]){
  assert.equal(G.status(restored.sessions,day).time.maths,ms);
  assert.equal(C.summarize(restored.sessions,day).practiceMs,ms);
 }
});

test('pause, background and stale speech events never charge a later turn',()=>{
 let now=Date.parse("2026-12-19T12:00:00");
 const t=new C.Tracker({now:()=>now}),day=C.dayKey(now);
 for(const pause of [p=>t.setBlocked(p),p=>t.setVisible(!p)]){
  const ref=t.begin({section:'sub'});t.answer(4,true);
  const voice=t.playback(ref),queued=t.playback(ref);
  voice.start();now+=600;pause(true);now+=3000;pause(false);queued.start();now+=1200;t.tick();
  const next=t.begin({section:'read'});now+=750;t.answer('a',true);
  const fresh=t.playback(next);fresh.start();now+=500;voice.end();queued.end();now+=500;fresh.end();
 }
 const progress=G.dailyProgress(G.practiceTime(t.sessions,day));
 assert.equal(progress.maths,1200);
 assert.equal(progress.english,3500);
});

test('daily previews use separate maths levels, retain independent clears and do not unlock the map',()=>{
 const l=learner();
 for(let d=0;d<2;d++){
  for(let i=0;i<4;i++){
   l.mark('add5',i);
   l.mark('sub5',i,i===1?'model':'independent');
   l.mark('solo_count30',i); // easier sequences only
  }
  l.next();
 }
 const before=l.get();
 assert(before.skills.solo_count30.clear);
 assert(!before.skills.next30.clear);
 assert(before.paths.maths.list[1].locked);
 const pick=()=>{const s=l.get();s.time.reading=600000;return G.todayPlan(s).skill;};
 assert.equal(pick().id,'sub5');
 l.mark('sub5',0,'wrong');assert.equal(pick().id,'add10');
 l.mark('add10');assert.equal(pick().id,'next30');
 const cards=G.round(pick()).cards;
 assert(cards.every(c=>+c.answer>20&&+c.answer<=30));
 assert(cards.some(c=>c.face.trim().endsWith('29   ?')));
 for(let d=0;d<2;d++){
  for(let i=0;i<4;i++)l.mark('next30',i);
  l.next();
  assert.equal(l.get().skills.next30.clear,d===1);
 }
 assert.equal(G.mathsFocus(l.get())[2].skill.id,'next50');
 assert(!l.get().skills.sub5.clear);
});
