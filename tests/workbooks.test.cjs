const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../stages-core.js'),C=require('../learning-core.js'),W=require('../workbook-core.js');
const Art=require('../reading-art.js'),Solo=require('../solo-lessons.js');

test('every workbook item can be solved, illustrated and scored without an adult',()=>{
 for(const item of Object.values(W.lessons)){
  assert(item.cards.length>=2*item.sample);
  for(const c of item.cards){
   const label=item.id+' / '+c.key,meta=G.meta(item,c);
   assert.equal(meta.workbook,item.book);
   assert.equal(meta.soloVersion,1);
   assert.equal(meta.expected,c.answer);
   if(c.art)assert(Art.has(c.art),label);
   const choices=Solo.choices(c,()=>.5);
   assert.equal(new Set(choices).size,choices.length,label);
   if(c.frame){
    assert.equal(c.frame.replace('_',c.tiles[0]).replace('_',c.tiles[1]),c.solution,label);
    assert.equal(choices.length,4);
   }
   if(c.storySum){
    assert(c.a<=Number(item.id.slice(4))&&c.a>c.b&&c.b>0,label);
    assert.equal(c.tiles.slice(2).join(''),String(c.a-c.b),label);
   }
   if(c.clock?.mode==='set'){
    assert.equal(+c.tiles[0],c.clock.h);
    assert.equal(+c.tiles[1]%12*5,c.clock.m);
   }
  }
 }
});
test('time wraps around noon, midnight and the calendar boundary',()=>{
 assert.equal(W.words(11,45),'quarter to 12');
 assert.equal(W.words(12,45),'quarter to 1');
 assert.equal(W.digital(12,5),'12:05');
 const at=(id,key)=>W.lessons[id].cards.find(c=>c.key===key).answer;
 assert.equal(at('daysWeek','Monday-1'),'Sunday');
 assert.equal(at('monthsYear','December1'),'January');
 assert.equal(at('clock_am','3'),'12:00 p.m.');
 assert.equal(at('clock_am','6'),'12:00 a.m.');
});
test('practice is credited once; two different days of unaided answers advance only that book',()=>{
 let now=Date.parse('2026-11-12T12:00:00');
 const t=new C.Tracker({now:()=>now});
 const state=()=>G.status(t.sessions,C.dayKey(now));
 const solve=(id,n,help=false)=>{
  const s=G.skills[id],c=s.cards[n];
  t.begin(G.meta(s,c));if(help)t.help('model');
  now+=2000;t.answer(c.answer,true);
 };
 solve('take10',0,true);solve('pair_has',0);solve('clock_hours',0);
 assert.equal(G.dailyProgress(state().time).ms,6000);
 assert.equal(state().time.maths,4000);
 assert.equal(state().time.reading,2000);
 assert.equal(W.pick(state(),'time').id,'dayParts');
 assert.equal(state().skills.take10.progress,0);
 for(let d=0;d<2;d++){
  for(let n=1;n<=3;n++)solve('take10',n);
  if(!d){
   for(let n=4;n<=6;n++)solve('take10',n);
   assert(!state().skills.take10.clear);
   now+=86400000;
  }
 }
 assert.equal(W.pick(state(),'take').id,'take20');
 assert(!state().skills.sub5.clear);
 assert(!state().skills.pair_has.clear);
 assert.equal(G.dailyProgress(state().time).ms,6000);
});
