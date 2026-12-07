/* Focus rounds: pure rules, no screen code (the screen is focus-ui.js).
   A round is a short, finite run of questions shown as a path of stones. Its length is earned:
   two focused rounds in a row add a stone, two unfocused or unfinished rounds in a row take one away.
   "Focused" is about attention, not about being right: the round was finished, he needed at most one
   reminder to come back to the question, and he did not rush taps more than once. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PokeFocus=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const LENGTHS=[4,5,6,8,10,12];           // questions per round, step by step
const DRIFT_MS=25000;                     // no tap for this long on a question: gentle reminder (the app pauses at 60 s)
const RUSH_MS=1500;                       // two wrong taps this close together on one question: "slow down"
const MAX_CUES_PER_QUESTION=2;
const COUNTED=['count','add','sub','path','read','foundation','hide','abacus','line','zap','tower'];
/* Questions he answers himself count; teaching steps, grown-up-marked reading and checks do not. */
const counts=q=>!!q&&COUNTED.includes(q.section)&&!q.teach&&q.observer!=='grown-up'&&!q.placement&&!q.check&&!['checked','placed','advance','placement'].includes(q.skill);
const clampStep=s=>Math.max(0,Math.min(LENGTHS.length-1,s|0));
function fresh(){return {v:1,step:0,ok:0,miss:0,rounds:[],updatedAt:0};}
function length(state){return LENGTHS[clampStep(state?.step)];}
function start(state,{now,day,section}){return {at:now,day,section,target:length(state),done:0,cues:0,rushed:0};}
const isFocused=r=>r.done>=r.target&&r.cues<=1&&r.rushed<=1;
/* Close a round. A round left before any answer is ignored; leaving part-way counts as unfinished. */
function finish(state,round,{now,left=false}={}){
  const r={...round,end:now,left:!!left,complete:round.done>=round.target};
  r.focused=!r.left&&isFocused(r);
  if(!r.complete&&r.done===0)return {state,round:r,change:0,ignored:true};
  let step=clampStep(state.step),ok=state.ok|0,miss=state.miss|0,change=0;
  if(r.focused){ok++;miss=0;if(ok>=2&&step<LENGTHS.length-1){step++;ok=0;change=1;}}
  else{ok=0;miss++;if(miss>=2&&step>0){step--;miss=0;change=-1;}}
  return {state:{...state,v:1,step,ok,miss,rounds:[...(state.rounds||[]),r].slice(-60),updatedAt:now},round:r,change};
}
const avg=xs=>xs.length?Math.round(10*xs.reduce((a,b)=>a+b,0)/xs.length)/10:null;
/* For the grown-ups panel. `since` is the first day of the 7-day window (YYYY-MM-DD). */
function summary(state,today,since){
  const rs=state.rounds||[],td=rs.filter(r=>r.day===today),wk=rs.filter(r=>r.day>=since&&r.day<=today);
  return {length:length(state),step:clampStep(state.step)+1,steps:LENGTHS.length,next:LENGTHS[clampStep(state.step)+1]||null,toNext:Math.max(0,2-(state.ok|0)),
    today:{started:td.length,complete:td.filter(r=>r.complete).length,focused:td.filter(r=>r.focused).length},
    week:{started:wk.length,complete:wk.filter(r=>r.complete).length,focused:wk.filter(r=>r.focused).length,left:wk.filter(r=>r.left).length,
      cues:avg(wk.filter(r=>r.complete).map(r=>r.cues)),rushed:avg(wk.filter(r=>r.complete).map(r=>r.rushed)),days:new Set(wk.map(r=>r.day)).size}};
}
/* "Learn first, then play": one finished round today opens the games. */
const earnedPlay=(state,today)=>(state.rounds||[]).some(r=>r.day===today&&r.complete);
/* Two devices: keep the newer ladder position and every round seen on either. */
function merge(a,b){
  a={...fresh(),...(a||{})};b={...fresh(),...(b||{})};
  const newer=(a.updatedAt||0)>=(b.updatedAt||0)?a:b,seen=new Map();
  for(const r of [...(a.rounds||[]),...(b.rounds||[])])if(r&&Number.isFinite(r.at))seen.set(r.at,r);
  return {v:1,step:clampStep(newer.step),ok:newer.ok|0,miss:newer.miss|0,rounds:[...seen.values()].sort((x,y)=>x.at-y.at).slice(-60),updatedAt:Math.max(a.updatedAt||0,b.updatedAt||0)};
}
/* Short "Fox says" / "Orca says" movement break between rounds: listening, moving and one trick where he must stay still. */
const MOVES=['jump three times','touch your toes','stand on one foot','reach up high like a tall tree','wiggle like TAIL','march on the spot','clap two times','spin around once'];
const TRICKS=['wave your hands','touch your nose','hop like a bunny'];
function moveBreak(rnd=Math.random,who={says:'Buddy says',tail:'a fish tail'}){
  const pool=MOVES.map(m=>m.replace('TAIL',who.tail)),pick=()=>pool.splice(Math.floor(rnd()*pool.length),1)[0];
  const say=[pick(),pick()],trick=TRICKS[Math.floor(rnd()*TRICKS.length)];
  return [{text:who.says+': '+say[0]+'!',fox:true},{text:who.says+': '+say[1]+'!',fox:true},{text:trick[0].toUpperCase()+trick.slice(1)+'!',fox:false},{text:who.says+': sit down and take one big breath.',fox:true}];
}
/* Buddy's treat is the goal at the end of every path (the fox sees berries and a rice ball in place of shrimp and squid): Jonah picks his treat before a round. */
const TREATS=[{id:'fish',emoji:'🐟',label:'Fish'},{id:'shrimp',emoji:'🦐',label:'Shrimp'},{id:'squid',emoji:'🦑',label:'Squid'},{id:'cake',emoji:'🍰',label:'Cake'}];
const treat=id=>TREATS.find(t=>t.id===id)||TREATS[0];
/* A focused round also earns Buddy shells: this rewards staying with the task, not right answers. */
const FOCUS_SHELLS=3;
const shellsFor=r=>!!r&&r.focused&&!r.left?FOCUS_SHELLS:0;
/* Settings saved before v101 get "learn first, then play" switched on once; later choices are kept. */
function migrateSettings(s){s={...(s||{})};if(!(s.v>=2)){s.firstThen=true;s.v=2;return {settings:s,changed:true};}return {settings:s,changed:false};}
return {LENGTHS,DRIFT_MS,RUSH_MS,MAX_CUES_PER_QUESTION,COUNTED,counts,fresh,length,start,isFocused,finish,summary,earnedPlay,merge,moveBreak,TREATS,treat,FOCUS_SHELLS,shellsFor,migrateSettings};
});
