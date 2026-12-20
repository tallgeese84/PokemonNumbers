/* Run the five games against their actual DOM, with a controllable clock. */
const {test}=require('node:test'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom'),fs=require('node:fs');
const C=require('../learning-core.js');
function setup(t){
 const dom=new JSDOM('<button id="diveBtn"></button><button id="soundBtn"></button><button id="backBtn"></button><section id="scr-dive"></section><details id="focusPanel"><div class="parent-settings-content"></div></details>',{runScripts:'outside-only',pretendToBeVisual:true});
 t.after(()=>dom.window.close());
 const w=dom.window,d=w.document,$=id=>d.getElementById(id),tap=id=>{assert($(id),'missing '+id);$(id).click();};
 let now=Date.parse('2026-12-20T09:00:00'),id=0,tasks=new Map(),hidden=false;
 const next=()=>{
  const pair=[...tasks.entries()].sort((a,b)=>a[1].time-b[1].time)[0];
  assert(pair,'no scheduled action: '+d.getElementById('scr-dive').textContent);
  const [key,job]=pair;tasks.delete(key);now=job.time;job.fn();
 };
 Object.defineProperty(d,'hidden',{get:()=>hidden});
 const hide=b=>{hidden=b;d.dispatchEvent(new w.Event('visibilitychange'));};
 const spoken=[],tracker=new C.Tracker({now:()=>now});
 Object.assign(w,{mode:'home',screens:{},soundOn:false,scrollTo(){},shutUp(){},say:s=>spoken.push(s),audio(){},blip(){},
  PokeVisuals:{icon:s=>'<svg>'+s+'</svg>'},PokeLearning:C,show:n=>tracker.setSection(n),adventure:{tracker,cancelMission(){},
   recordState(domain,state){const s=tracker.sessions[tracker.sessionId];s.learningState||={};s.learningState[domain]={state};}},
  setTimeout(fn,ms){tasks.set(++id,{fn,time:now+ms});return id;},clearTimeout:k=>tasks.delete(k)});
 w.Date.now=()=>now;
 const instance=w.eval(fs.readFileSync(require.resolve('../focus-dive.js'),'utf8')+'\ncreateFocusDive()');
 $('soundBtn').onclick=()=>{w.soundOn=!w.soundOn;};
 $('backBtn').onclick=()=>{w.mode='home';instance.leave();};
 const entries=()=>tracker.sessions[tracker.sessionId].learningState?.focusDive?.state.entries||[];
 return {w,d,$,tap,next,hide,tasks,entries,spoken,tracker};
}
test('optional dive: pause, resume, switch rules, finish and review without lesson credit',t=>{
 const {w,d,$,tap,next,hide,tasks,entries,spoken,tracker}=setup(t);
 tap('diveBtn');assert.equal(d.querySelectorAll('.dv-game').length,5);
 tap('dvGo');tap('dvGo');
 next();assert.match($('dvMessage').textContent,/Rest/);
 hide(true);assert.equal(tasks.size,0);hide(false);
 assert.match($('dvGo').textContent,/Resume/);tap('dvGo');
 for(let i=0;i<4;i++){
  assert(d.querySelector('.dv-swim'));
  next();assert.equal($('dvMessage').textContent,'Rest your hands');next();
 }
 assert.equal(entries().length,1);assert.equal(spoken.length,0);
 tap('backBtn');tap('diveBtn');assert.match($('dvGo').textContent,/Continue/);
 tap('dvGo');tap('dvGo');
 let early=true;
 for(let i=0;i<9;i++){
  const pearl=!!d.querySelector('.dv-pearl');
  if(pearl||early){tap('dvCatch');if(!pearl)early=false;}else next();
  next();
 }
 assert.equal(entries()[1].hits,5);assert.equal(entries()[1].waits,3);
 tap('dvGo');tap('dvGo');
 function observe(){
  const pattern=[];
  while($('dvFish0').disabled){
   next();const lit=d.querySelector('.dv-fish.dv-lit');if(lit)pattern.push(lit.id);
  }
  return pattern;
 }
 const seq=observe();assert.equal(seq.length,2);tap(seq[0]==='dvFish0'?'dvFish1':'dvFish0');next();
 assert.deepEqual(observe(),seq);
 tap(seq[0]==='dvFish0'?'dvFish1':'dvFish0');next();
 while($('dvFish0').disabled)next();
 for(const id of seq){assert($(id).classList.contains('dv-lit'));tap(id);}
 next();
 observe().forEach(tap);next();
 const longer=observe();assert.equal(longer.length,3);longer.forEach(tap);next();
 assert.equal(entries()[2].echoes,2);assert.equal(entries()[2].patterns,3);
 tap('dvGo');tap('dvGo');
 for(let i=0;i<6;i++){
  const opposite=!!d.querySelector('.dv-other'),left=!!d.querySelector('.dv-compass .dv-left');
  const correct=left!==opposite?'dvLeft':'dvRight';
  if(i===2){tap(correct==='dvLeft'?'dvRight':'dvLeft');assert($(correct).classList.contains('dv-lit'));}
  tap(correct);next();
 }
 assert.equal(entries()[3].opposites,3);assert.equal(entries()[3].turns,2);
 tap('dvGo');tap('dvGo');
 for(let i=0;i<6;i++)next();
 assert.equal(entries().length,5);assert.equal(d.querySelectorAll('.dv-shells svg').length,5);
 assert.equal(tasks.size,0);
 tap('dvGo');assert.equal(w.mode,'home');
 assert.equal(Object.keys(tracker.sessions[tracker.sessionId].questions).length,0);
 $('focusPanel').open=true;$('focusPanel').dispatchEvent(new w.Event('toggle'));
 assert.match($('diveStats').textContent,/3 \/ 4/);
});
test('single game has spoken guidance, cancels on exit and never advances the guided dive',t=>{
 const {w,tap,$,next,tasks,entries,spoken}=setup(t);
 w.soundOn=true;tap('diveBtn');tap('dvPick4');assert.match(spoken.at(-1),/breathe/i);
 tap('dvGo');next();tap('dvPause');assert.equal(tasks.size,0);tap('dvGo');
 for(let i=0;i<3;i++){
  assert.match($('dvMessage').textContent,/Breathe in/);next();
  assert.match($('dvMessage').textContent,/Slowly out/);next();
 }
 assert.equal(entries()[0].full,false);
 tap('dvGo');assert.match($('dvGo').textContent,/Play all/);
 tap('dvPick2');tap('dvGo');next();tap('backBtn');
 assert.equal(tasks.size,0);assert.equal(entries().length,1);
});
