/* Focus training on screen: a short path of stones for each round, a gentle reminder when his eyes
   wander, a "slow down" when taps get rushed, a Shark-says movement break between rounds, an optional
   "learn first, then play" rule, and keeping the tablet awake. Rules are in focus-core.js. */
function createFocus(){
 'use strict';
 const F=PokeFocus,L=PokeLearning,$=id=>document.getElementById(id),KEY='pokemath_focus_v1',SET='pokemath_focus_settings';
 const FOX='assets/home/shark-v100.png',PLAYS=['gamesBtn','teamBtn','foxBtn'];
 const LEAVE=['home','games','team','cards','badges'];
 let settings={awake:true,rounds:true,firstThen:false};
 try{settings={...settings,...JSON.parse(localStorage.getItem(SET)||'{}')};}catch(e){}
 let state=F.fresh();
 try{state=F.merge(state,JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){}
 let round=null,breakOpen=false,startAfterBreak=false,q=null,wrongAt=[],cuesQ=0,rushedQ=false,lastCue=0;
 const today=()=>L.dayKey(Date.now());
 const speak=(t,i=true)=>{try{say(t,i);}catch(e){}};

 /* ---------- keep the screen awake ---------- */
 const awake=PokeKeepAwake.create({enabled:()=>settings.awake,onChange:()=>renderStatus()});
 awake.start();

 /* ---------- saving ---------- */
 function save(){
  try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}
  // A short copy travels with the learning history, so other devices and the nightly review see it.
  try{adventure.recordState('focus',{...state,rounds:state.rounds.slice(-20)});}catch(e){}
 }
 function saveSettings(){try{localStorage.setItem(SET,JSON.stringify(settings));}catch(e){}}
 adventure.ready?.then?.(()=>{
  let best=null;
  for(const s of Object.values(adventure.tracker?.sessions||{})){const f=s.learningState?.focus;if(f?.state&&(!best||f.updatedAt>best.updatedAt))best=f;}
  if(best)state=F.merge(state,best.state);
  renderGate();
 });

 /* ---------- the path of stones ---------- */
 const bar=document.createElement('div');bar.id='focusBar';bar.className='focus-bar';bar.hidden=true;bar.setAttribute('role','status');
 bar.innerHTML='<span class="focus-stones" id="focusStones"></span><span class="focus-left" id="focusLeft"></span>';
 $('backBtn').after(bar);
 const cue=document.createElement('div');cue.id='focusCue';cue.className='focus-cue';cue.hidden=true;cue.setAttribute('aria-live','assertive');
 document.body.append(cue);
 function renderBar(grow){
  const on=!!round&&settings.rounds&&mode!=='home';
  bar.hidden=!on;document.body.classList.toggle('focus-on',on);
  if(!on)return;
  const s=$('focusStones');s.replaceChildren();
  for(let i=0;i<round.target;i++){
   const d=document.createElement('span');d.className='stone'+(i<round.done?' done':'')+(i===round.done?' now':'')+(grow&&i===round.done-1?' pop':'');
   if(i===Math.min(round.done,round.target-1)){const img=new Image();img.src=FOX;img.alt='';img.className='stone-fox';d.append(img);}
   s.append(d);
  }
  const left=round.target-round.done;$('focusLeft').textContent=left>0?left+' more':'';
  bar.setAttribute('aria-label','Focus path: '+round.done+' of '+round.target+' done');
 }
 function showCue(text,kind){
  cue.textContent=text;cue.className='focus-cue '+kind;cue.hidden=false;
  bar.classList.remove('nudge');void bar.offsetWidth;bar.classList.add('nudge');
  clearTimeout(showCue.t);showCue.t=setTimeout(()=>{cue.hidden=true;},4500);
 }

 /* ---------- following the questions ---------- */
 const ob=adventure.begin,or=adventure.respond,os=adventure.section;
 adventure.begin=function(meta,ref){
  const r=ob.call(adventure,meta,ref);
  try{onBegin();}catch(e){}
  return r;
 };
 adventure.respond=function(value,correct){
  const cur=adventure.tracker?.question();
  or.call(adventure,value,correct);
  try{onRespond(cur,correct);}catch(e){}
 };
 adventure.section=function(name){
  if(round&&LEAVE.includes(name))end(true);
  if(breakOpen&&LEAVE.includes(name))closeBreak(false);
  os.call(adventure,name);
  renderBar();if(name==='home')renderGate();
 };
 function onBegin(){
  const cur=adventure.tracker?.question();
  if(!settings.rounds||!F.counts(cur))return;
  if(q!==cur){q=cur;wrongAt=[];cuesQ=0;rushedQ=false;}
  if(breakOpen){startAfterBreak=true;return;}
  if(!round){round=F.start(state,{now:Date.now(),day:today(),section:cur.section});}
  renderBar();
 }
 function onRespond(cur,correct){
  if(!round||!F.counts(cur)||round.done>=round.target)return;   // path already full: the break is about to open
  const now=Date.now();
  if(!correct){
   wrongAt.push(now);
   if(!rushedQ&&wrongAt.length>=2&&now-wrongAt[wrongAt.length-2]<F.RUSH_MS){rushedQ=true;round.rushed++;showCue('Slow down. Look first, then tap.','rush');speak('Slow down. Look first, then tap.');}
   return;
  }
  round.done++;renderBar(true);
  if(round.done>=round.target)setTimeout(()=>{if(round&&round.done>=round.target)end(false);},1300);
 }
 /* Eyes wandered: no tap for a while on a question he should be answering. */
 setInterval(()=>{
  if(!round||breakOpen||!settings.rounds||mode==='home'||document.hidden)return;
  const t=adventure.tracker,cur=t?.question();
  if(!cur||!F.counts(cur)||adventure.isPaused())return;
  if(window.speechSynthesis?.speaking)return;          // still listening to the question
  const now=Date.now();
  if(now-t.lastInteraction<F.DRIFT_MS||now-lastCue<F.DRIFT_MS||cuesQ>=F.MAX_CUES_PER_QUESTION)return;
  cuesQ++;round.cues++;lastCue=now;
  showCue('Eyes back on your question!','drift');speak('Jonah, eyes back on your question.');
 },1000);

 /* ---------- end of a round: well done, a movement break, then choose ---------- */
 const brk=document.createElement('div');brk.id='focusBreak';brk.className='adventure-modal focus-break';brk.hidden=true;
 brk.innerHTML='<div class="adventure-dialog focus-dialog" role="dialog" aria-modal="true" aria-labelledby="focusBreakTitle">'+
  '<img class="focus-hero" src="'+FOX+'" alt="" width="112" height="88"><h2 id="focusBreakTitle"></h2><p id="focusBreakText"></p>'+
  '<div class="focus-move" id="focusMove" hidden><div class="focus-move-label">Move break</div><div class="focus-move-text" id="focusMoveText"></div><div class="focus-move-dots" id="focusMoveDots"></div></div>'+
  '<div class="focus-actions" id="focusActions" hidden><button class="btn" id="focusAgain"></button><button class="btn secondary" id="focusDone">All done</button></div></div>';
 document.body.append(brk);
 function end(left){
  const out=F.finish(state,round,{now:Date.now(),left});
  round=null;renderBar();
  if(out.ignored)return;
  state=out.state;save();
  if(!left)openBreak(out);
 }
 function openBreak(out){
  breakOpen=true;brk.hidden=false;startAfterBreak=!!adventure.tracker?.question();
  const r=out.round,next=F.length(state);
  $('focusBreakTitle').textContent=r.focused?'Focus star! ★':'Round done!';
  $('focusBreakText').textContent=out.change>0?'You kept your eyes on it. Your next path is longer: '+next+' stones!':r.focused?'You kept your eyes on it!':'You finished. Next time, eyes on the question the whole way.';
  speak(out.change>0?'Focus star! You earned a longer path.':r.focused?'Focus star! You kept your eyes on it.':'Round done!');
  $('focusMove').hidden=true;$('focusActions').hidden=true;
  const moves=F.moveBreak();let i=0;
  const dots=$('focusMoveDots');dots.replaceChildren(...moves.map(()=>document.createElement('span')));
  clearTimeout(openBreak.t);
  const step=()=>{
   if(!breakOpen)return;
   if(i>=moves.length){
    $('focusMove').hidden=true;$('focusActions').hidden=false;
    $('focusAgain').textContent='Another round ('+F.length(state)+')';$('focusAgain').focus();
    speak('Ready for another round?');return;
   }
   const m=moves[i];$('focusMove').hidden=false;$('focusMoveText').textContent=m.text;
   $('focusMove').classList.toggle('trick',!m.fox);
   [...dots.children].forEach((d,k)=>d.className=k<i?'on':k===i?'now':'');
   speak(m.text);
   i++;openBreak.t=setTimeout(()=>{
    if(!m.fox){$('focusMoveText').textContent='Shark didn’t say! Did you stay still?';speak('Shark did not say! Did you stay still?');openBreak.t=setTimeout(step,3500);}
    else step();
   },m.fox?6000:3500);
  };
  openBreak.t=setTimeout(step,2600);
 }
 function closeBreak(again){
  clearTimeout(openBreak.t);breakOpen=false;brk.hidden=true;
  if(again&&startAfterBreak&&settings.rounds){const cur=adventure.tracker?.question();if(F.counts(cur)){round=F.start(state,{now:Date.now(),day:today(),section:cur.section});q=cur;wrongAt=[];cuesQ=0;rushedQ=false;adventure.tracker.resume();}}
  startAfterBreak=false;renderBar();
 }
 $('focusAgain').onclick=()=>{closeBreak(true);speak('Here we go. Eyes on the question.');};
 $('focusDone').onclick=()=>{closeBreak(false);try{shutUp();}catch(e){}$('backBtn').click();};

 /* ---------- learn first, then play (optional, grown-ups choose) ---------- */
 const gate=document.createElement('div');gate.id='focusGate';gate.className='adventure-modal focus-break';gate.hidden=true;
 gate.innerHTML='<div class="adventure-dialog focus-dialog" role="dialog" aria-modal="true" aria-labelledby="focusGateTitle"><img class="focus-hero" src="'+FOX+'" alt="" width="112" height="88"><h2 id="focusGateTitle">First a focus round, then play!</h2><p>Finish one path of stones and the games open for today.</p><div class="focus-actions"><button class="btn" id="focusGateGo">Start Sound quest</button><button class="btn secondary" id="focusGateBack">Back</button></div></div>';
 document.body.append(gate);
 const locked=()=>settings.firstThen&&settings.rounds&&!F.earnedPlay(state,today());
 document.addEventListener('click',ev=>{
  const b=ev.target.closest&&ev.target.closest(PLAYS.map(id=>'#'+id).join(','));
  if(!b||!locked())return;
  ev.preventDefault();ev.stopImmediatePropagation();
  gate.hidden=false;$('focusGateGo').focus();speak('First a focus round, then play!');
 },true);
 $('focusGateGo').onclick=()=>{gate.hidden=true;$('homeSoundQuestBtn')?.click();};
 $('focusGateBack').onclick=()=>{gate.hidden=true;};
 function renderGate(){const l=locked();for(const id of PLAYS)$(id)?.classList.toggle('focus-locked',l);}

 /* ---------- grown-ups ---------- */
 const panel=document.createElement('details');panel.className='parent-settings focus-panel';panel.id='focusPanel';
 panel.innerHTML='<summary>Focus &amp; screen</summary><div class="parent-settings-content">'+
  '<label class="focus-toggle"><input type="checkbox" id="focusAwake"> Keep the screen on while the app is in use</label><p class="muted" id="focusAwakeStatus"></p>'+
  '<label class="focus-toggle"><input type="checkbox" id="focusRounds"> Focus rounds in lessons (path of stones, reminders, movement break)</label>'+
  '<label class="focus-toggle"><input type="checkbox" id="focusFirst"> Learn first, then play: Games, My Pokémon and Shark open after one finished round each day</label>'+
  '<div id="focusStats"></div></div>';
 $('learningDashboard').before(panel);
 panel.addEventListener('toggle',()=>{if(panel.open)renderPanel();});
 $('focusAwake').onchange=e=>{settings.awake=e.target.checked;saveSettings();if(settings.awake)awake.touch();else awake.release();renderStatus();};
 $('focusRounds').onchange=e=>{settings.rounds=e.target.checked;saveSettings();if(!settings.rounds&&round){round=null;}renderBar();renderGate();};
 $('focusFirst').onchange=e=>{settings.firstThen=e.target.checked;saveSettings();renderGate();};
 function renderStatus(){
  const el=$('focusAwakeStatus');if(!el)return;
  const s=settings.awake?awake.status:'off';
  el.textContent={on:'On now. It lets go after 10 minutes without a tap, so a forgotten tablet still sleeps.',
   ready:'Turns on with the next tap in the app.',
   off:'Off. The tablet locks on its usual timer.',
   blocked:'This tablet refused. On an iPad opened from the Home Screen this needs iPadOS 18.4 or later; or set Settings › Display & Brightness › Auto-Lock to a longer time.',
   error:'The tablet did not allow it just now. It tries again on the next tap.',
   unsupported:'This browser cannot keep the screen on. Update the tablet, or set a longer Auto-Lock time in its settings.'}[s]||'';
 }
 function renderPanel(){
  $('focusAwake').checked=settings.awake;$('focusRounds').checked=settings.rounds;$('focusFirst').checked=settings.firstThen;renderStatus();
  const t=today(),s=F.summary(state,t,L.shiftDay(t,-6)),w=s.week;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  $('focusStats').innerHTML='<table><tbody>'+
   `<tr><td>Round length now</td><td><b>${s.length} questions</b> · step ${s.step} of ${s.steps}${s.next?` · ${s.toNext} more focused round${s.toNext===1?'':'s'} to reach ${s.next}`:''}</td></tr>`+
   `<tr><td>Today</td><td><b>${s.today.complete}</b> finished · ${s.today.focused} focused</td></tr>`+
   `<tr><td>Last 7 days</td><td><b>${w.complete}</b> finished on ${w.days} day${w.days===1?'':'s'} · ${w.focused} focused · ${w.left} left part-way</td></tr>`+
   `<tr><td>Reminders per round</td><td>${w.cues===null?'—':esc(w.cues)} <small>(eyes wandered 25 s)</small></td></tr>`+
   `<tr><td>Rushed taps per round</td><td>${w.rushed===null?'—':esc(w.rushed)}</td></tr></tbody></table>`+
   '<p class="muted">A round is focused when he finishes it with at most one reminder and no more than one burst of rushed taps. Two focused rounds in a row add length (4 → 5 → 6 → 8 → 10 → 12); two unfocused or unfinished rounds take one step back. Correct answers are not part of it: this measures staying with the task.</p>';
 }
 return {get state(){return state;},get round(){return round;},get settings(){return settings;},awake,renderGate};
}
