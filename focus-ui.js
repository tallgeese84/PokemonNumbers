/* Focus training on screen, with Buddy (the fox or an orca, Jonah's choice: buddies.js) as the coach: a short path
   of stones for each round that Buddy runs or swims along towards the treat Jonah picked, Buddy's reminders when his
   eyes wander or taps get rushed, a chomp and bonus shells (leaves) for a focused round, a "Fox says" / "Orca says"
   movement break between rounds, "learn first,
   then play" (on unless a grown-up turns it off), and keeping the tablet awake. Rules are in focus-core.js. */
function createFocus(){
 'use strict';
 const F=PokeFocus,L=PokeLearning,$=id=>document.getElementById(id),KEY='pokemath_focus_v1',SET='pokemath_focus_settings';
 /* The chosen buddy's pictures, words and treats (the default orca until Jonah chooses). */
 const BU=()=>{try{return fox.buddy();}catch(e){return PokeBuddies.get('');}};
 const SHUT=()=>BU().shut,OPEN=()=>BU().open,TR=id=>PokeBuddies.look(BU(),F.treat(id));
 const PLAYS=['gamesBtn','teamBtn'];   // Buddy (the pet) is always open
 const LEAVE=['home','practice','games','team','cards','badges','dive'];
 let settings={awake:true,rounds:true,firstThen:true,treat:'fish',v:2};
 try{const saved=JSON.parse(localStorage.getItem(SET)||'null');if(saved){const m=F.migrateSettings(saved);settings={...settings,...m.settings};if(m.changed)localStorage.setItem(SET,JSON.stringify(settings));}}catch(e){}
 let state=F.fresh();
 try{state=F.merge(state,JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){}
 let round=null,breakOpen=false,startAfterBreak=false,q=null,wrongAt=[],cuesQ=0,rushedQ=false,lastCue=0;
 const today=()=>L.dayKey(Date.now());
 const speak=(t,i=true)=>{try{say(t,i);}catch(e){}};
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const reduceMotion=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
 /* Buddy's mouth: swap the open and shut pictures a few times. */
 function chomp(img,times=3,gap=170,done){
  if(!img){done&&done();return;}let k=0;clearInterval(img._chomp);
  if(reduceMotion()){img.src=SHUT();done&&setTimeout(done,300);return;}
  const shut=SHUT(),open=OPEN();img._chomp=setInterval(()=>{img.src=k%2?shut:open;if(++k>=times*2){clearInterval(img._chomp);img.src=shut;done&&done();}},gap);
 }
 PokeBuddies.LIST.forEach(b=>[b.shut,b.open].forEach(u=>{const i=new Image();i.src=u;}));   // ready before the first chomp
 /* Pictures already on screen follow the buddy Jonah has now. */
 const pics=()=>document.querySelectorAll('img.buddy-pic').forEach(i=>{if(i.getAttribute('src')!==SHUT())i.src=SHUT();});
 const finishedToday=()=>(state.rounds||[]).filter(r=>r.day===today()&&r.complete).length;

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
 bar.innerHTML='<span class="focus-track" id="focusTrack"><span class="focus-stones" id="focusStones"></span><img class="stone-fox buddy-pic" id="focusShark" alt="" src="'+SHUT()+'"></span><span class="focus-left" id="focusLeft"></span>';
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
   s.append(d);
  }
  // the treat Jonah picked waits at the end of the path
  const t=TR(round.treat),goal=document.createElement('span');goal.className='stone goal'+(round.done>=round.target?' near':'');goal.textContent=t.emoji;goal.id='focusGoal';s.append(goal);
  // Buddy swims (or runs) to the stone of the question he is on, and to the treat after the last one
  const sh=$('focusShark');if(!grow)pics();const at=s.children[Math.min(round.done,round.target)];
  sh.classList.toggle('instant',!grow);
  sh.style.left=(at.offsetLeft+at.offsetWidth/2)+'px';
  const left=round.target-round.done;$('focusLeft').textContent=left>0?left+' more':'';
  bar.setAttribute('aria-label','Focus path: '+round.done+' of '+round.target+' done. Buddy is '+BU().going+' to the '+t.label.toLowerCase()+'.');
 }
 /* Buddy swims in with the reminder and "talks" it. */
 function showCue(text,kind){
  cue.innerHTML='<img class="cue-shark" alt="" src="'+SHUT()+'"><span class="cue-text"></span>';cue.querySelector('.cue-text').textContent=text;
  cue.className='focus-cue '+kind;cue.hidden=false;void cue.offsetWidth;cue.classList.add('in');
  chomp(cue.querySelector('.cue-shark'),4,200);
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
  if(!round){round=newRound(cur);}
  renderBar();
 }
 function newRound(cur){const r=F.start(state,{now:Date.now(),day:today(),section:cur.section});r.treat=F.treat(settings.treat).id;return r;}
 function onRespond(cur,correct){
  if(!round||!F.counts(cur)||round.done>=round.target)return;   // path already full: the break is about to open
  const now=Date.now();
  if(!correct){
   wrongAt.push(now);
   if(!rushedQ&&wrongAt.length>=2&&now-wrongAt[wrongAt.length-2]<F.RUSH_MS){rushedQ=true;round.rushed++;showCue(BU().slow+' Look first, then tap.','rush');speak(BU().slow+' Look first, then tap.');}
   return;
  }
  round.done++;renderBar(true);
  if(round.done>=round.target){
   // Buddy reaches the treat and chomps it, then the break opens
   setTimeout(()=>{const g=$('focusGoal');if(g)g.classList.add('eaten');chomp($('focusShark'),3,160);},650);
   setTimeout(()=>{if(round&&round.done>=round.target)end(false);},1900);
  }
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
  showCue('Eyes on your question!','drift');speak('Jonah! Eyes on your question.');
 },1000);

 /* ---------- end of a round: well done, a movement break, then choose ---------- */
 const brk=document.createElement('div');brk.id='focusBreak';brk.className='adventure-modal focus-break';brk.hidden=true;
 brk.innerHTML='<div class="adventure-dialog focus-dialog" role="dialog" aria-modal="true" aria-labelledby="focusBreakTitle">'+
  '<div class="focus-hero-wrap"><img class="focus-hero buddy-pic" id="focusHero" src="'+SHUT()+'" alt="" width="140" height="104"><span class="focus-hero-treat" id="focusHeroTreat"></span></div><h2 id="focusBreakTitle"></h2><p id="focusBreakText"></p><p id="focusRemaining"></p><p class="focus-shells" id="focusShells" hidden></p>'+
  '<div class="focus-move" id="focusMove" hidden><div class="focus-move-label">Move break</div><div class="focus-move-text" id="focusMoveText"></div><div class="focus-move-dots" id="focusMoveDots"></div></div>'+
  '<div class="focus-next" id="focusActions" hidden><p class="focus-pick" id="focusPick">Another round? Pick Buddy’s treat:</p><div class="focus-treats" id="focusTreats"></div><div class="focus-row"><button class="btn secondary focus-home" id="focusDone" aria-label="All done, go home">'+(()=>{try{return PokeVisuals.icon('home');}catch(e){return '';}})()+'</button><button class="btn icon focus-listen-inline" id="focusListen" aria-label="Hear it again">'+(()=>{try{return PokeVisuals.icon('listen');}catch(e){return '';}})()+'</button></div></div></div>';
 document.body.append(brk);
 function end(left){
  const out=F.finish(state,round,{now:Date.now(),left});
  round=null;renderBar();
  if(out.ignored)return;
  state=out.state;save();
  out.shells=F.shellsFor(out.round);
  if(out.shells){try{fox.earn(out.shells);}catch(e){}}
  if(!left)openBreak(out);
 }
 /* The four treats as big buttons; picking one is also "go". */
 function treatButtons(box,onPick){
  box.innerHTML=F.TREATS.map(x=>TR(x.id)).map(t=>'<button class="btn focus-treat'+(t.id===settings.treat?' last':'')+'" data-treat="'+esc(t.id)+'" aria-label="'+esc(t.label)+'"><span class="tr-e" aria-hidden="true">'+t.emoji+'</span><span class="tr-l">'+esc(t.label)+'</span></button>').join('');
  box.querySelectorAll('[data-treat]').forEach(b=>b.onclick=()=>{settings.treat=b.dataset.treat;saveSettings();onPick(TR(settings.treat));});
 }
 function openBreak(out){
  breakOpen=true;brk.hidden=false;adventure.refreshPause();startAfterBreak=!!adventure.tracker?.question();
  pics();const r=out.round,next=F.length(state),t=TR(r.treat),c=BU().cur;
  $('focusBreakTitle').textContent=r.focused?'Focus star! ★':'Round done!';
  $('focusBreakText').textContent='Buddy ate the '+t.label.toLowerCase()+'! '+(out.change>0?'You kept your eyes on it. Your next path is longer: '+next+' stones!':r.focused?'You kept your eyes on it!':'Next time, eyes on the question the whole way.');
  $('focusShells').hidden=!out.shells;$('focusShells').textContent=out.shells?c.emoji+' +'+out.shells+' '+c.many+' for Buddy':'';
  speak('Buddy ate the '+t.label.toLowerCase()+'! '+(out.change>0?'Focus star! You earned a longer path.':r.focused?'Focus star! Buddy gets '+out.shells+' '+c.many+'.':'Round done!'));
  // the treat sits by Buddy's mouth and goes in three chomps
  const ht=$('focusHeroTreat');ht.textContent=t.emoji;ht.className='focus-hero-treat';
  setTimeout(()=>{ht.classList.add('eaten');chomp($('focusHero'),3,170);},500);
  $('focusMove').hidden=true;$('focusActions').hidden=true;
  const moves=F.moveBreak(Math.random,{says:BU().says,tail:BU().tail});let i=0;
  const dots=$('focusMoveDots');dots.replaceChildren(...moves.map(()=>document.createElement('span')));
  clearTimeout(openBreak.t);
  const step=()=>{
   if(!breakOpen)return;
   if(i>=moves.length){
    $('focusMove').hidden=true;$('focusActions').hidden=false;
    $('focusPick').textContent=startAfterBreak?'Another round of '+F.length(state)+'? Pick Buddy’s treat:':'Pick Buddy’s treat for next time:';
    treatButtons($('focusTreats'),tr=>{closeBreak(true);speak('Buddy wants the '+tr.label.toLowerCase()+'. Here we go. Eyes on the question.');});
    $('focusTreats').querySelector('.last')?.focus();
    breakSaid=startAfterBreak?'Want another round? Tap the treat you want Buddy to eat. Or tap the house to stop.':'Tap the treat Buddy should eat next time. Or tap the house to stop.';speak(breakSaid);return;
   }
   const m=moves[i];$('focusMove').hidden=false;$('focusMoveText').textContent=m.text;
   $('focusMove').classList.toggle('trick',!m.fox);
   [...dots.children].forEach((d,k)=>d.className=k<i?'on':k===i?'now':'');
   speak(m.text);
   i++;openBreak.t=setTimeout(()=>{
    const who=BU().says.replace(/ says$/,'');
    if(!m.fox){$('focusMoveText').textContent=who+' didn’t say! Did you stay still?';speak(who+' did not say! Did you stay still?');openBreak.t=setTimeout(step,3500);}
    else step();
   },m.fox?6000:3500);
  };
  openBreak.t=setTimeout(step,2600);
 }
 function closeBreak(again){
  clearTimeout(openBreak.t);breakOpen=false;brk.hidden=true;
  if(again&&startAfterBreak&&settings.rounds){const cur=adventure.tracker?.question();if(F.counts(cur)){round=newRound(cur);q=cur;wrongAt=[];cuesQ=0;rushedQ=false;adventure.tracker.resume();}}
  startAfterBreak=false;adventure.refreshPause();renderBar();
 }
 let breakSaid='';$('focusListen').onclick=()=>{if(breakSaid)speak(breakSaid);};
 $('focusDone').onclick=()=>{closeBreak(false);try{shutUp();}catch(e){}$('backBtn').click();};

 /* ---------- learn first, then play, with Buddy explaining it out loud ----------
    Jonah cannot read yet, so everything here is spoken, shown with a small moving demo of the path, and
    can be heard again with the speaker button. The first time, Buddy introduces himself step by step. */
 const INTRO='pokemath_buddy_intro_v1',ico=n=>{try{return PokeVisuals.icon(n);}catch(e){return '';}};
 const gate=document.createElement('div');gate.id='focusGate';gate.className='adventure-modal focus-break';gate.hidden=true;
 gate.innerHTML='<div class="adventure-dialog focus-dialog" role="dialog" aria-modal="true" aria-labelledby="focusGateTitle">'+
  '<button class="btn icon focus-listen" id="focusGateListen" aria-label="Hear it again">'+ico('listen')+'</button>'+
  '<div class="focus-hero-wrap"><img class="focus-hero buddy-pic" id="focusGateHero" src="'+SHUT()+'" alt="" width="140" height="104"><span class="focus-hero-treat" id="focusGateBubble" hidden></span></div>'+
  '<h2 id="focusGateTitle">Help Buddy swim to his treat!</h2><p id="focusGateText"></p>'+
  '<div class="focus-demo" aria-hidden="true"><span class="focus-track"><span class="focus-stones" id="focusDemoStones"></span><img class="stone-fox buddy-pic" id="focusDemoShark" alt="" src="'+SHUT()+'"></span></div>'+
  '<div class="focus-next"><div class="focus-treats" id="focusGateTreats" hidden></div><button class="btn secondary focus-home" id="focusGateBack" aria-label="Back home">'+ico('home')+'</button></div></div>';
 document.body.append(gate);
 // Finishing the guided reading sitting is also a full lesson, even though
 // adult observations are deliberately outside the solo focus score.
 let soloDay='',soloAnswers=0;
 const locked=()=>settings.firstThen&&settings.rounds&&!adventure.parentDone()&&!(soloDay===today()&&soloAnswers>=4)&&!F.earnedPlay(state,today())&&!adventure.dailyStatus().complete;
 let tour=0,lastSaid='',demoTimer=0;
 const tell=t=>{lastSaid=t;speak(t);};
 function demoSetup(emoji){
  const s=$('focusDemoStones');s.replaceChildren();
  for(let i=0;i<5;i++){const d=document.createElement('span');d.className='stone';s.append(d);}
  const g=document.createElement('span');g.className='stone goal';g.textContent=emoji;s.append(g);demoAt(0,true);
 }
 function demoAt(i,instant){
  const s=$('focusDemoStones'),sh=$('focusDemoShark'),at=s.children[i];if(!at)return;
  [...s.children].forEach((c,k)=>{if(!c.classList.contains('goal'))c.className='stone'+(k<i?' done':'')+(k===i?' now':'');});
  sh.classList.toggle('instant',!!instant);sh.style.left=(at.offsetLeft+at.offsetWidth/2)+'px';
 }
 function demoSwim(done){clearInterval(demoTimer);let i=0;demoAt(0,true);demoTimer=setInterval(()=>{i++;demoAt(i);if(i>=5){clearInterval(demoTimer);done&&done();}},650);}
 function demoChomp(){const g=$('focusDemoStones').lastChild;chomp($('focusDemoShark'),3,160);setTimeout(()=>g&&g.classList.add('eaten'),250);}
 /* Speak each step, then move on after roughly the time it takes to say it. */
 function narrate(steps,done){
  clearTimeout(tour);let i=0;
  const next=()=>{if(gate.hidden)return;if(i>=steps.length){done&&done();return;}
   const st=steps[i++];$('focusGateText').textContent=st.text;tell(st.text);try{st.act&&st.act();}catch(e){}
   tour=setTimeout(next,(st.ms||0)+1000+st.text.split(/\s+/).length*390);};
  next();
 }
 function showTreats(){
  const box=$('focusGateTreats');box.hidden=false;
  treatButtons(box,tr=>{
   try{localStorage.setItem(INTRO,'1');}catch(e){}
   clearTimeout(tour);box.hidden=true;demoSetup(tr.emoji);
   tell('Buddy wants the '+tr.label.toLowerCase()+'! Each answer moves him one stone.');
   demoSwim(()=>demoChomp());chomp($('focusGateHero'),3,170);
   setTimeout(()=>{if(gate.hidden)return;gate.hidden=true;$('homeSoundQuestBtn')?.click();},4600);
  });
  box.querySelector('.last')?.focus();
 }
 /* The first time, Jonah chooses his buddy (fox or orca) before Buddy explains the path. */
 function openGate(intro){try{fox.ensureChosen(()=>openGateNow(intro));}catch(e){openGateNow(intro);}}
 function openGateNow(intro){
  const b=BU(),go=b.go;
  gate.hidden=false;$('focusGateTreats').hidden=true;$('focusGateBubble').hidden=true;pics();
  $('focusGateTitle').textContent='Help Buddy '+go+' to his treat!';
  demoSetup(TR(settings.treat).emoji);
  const steps=intro?[
   {text:'Hi Jonah! I am Buddy, your '+b.noun+'.',act:()=>chomp($('focusGateHero'),2,180)},
   {text:'When you answer a question, I '+go+' one stone.',act:()=>demoSwim(),ms:1800},
   {text:'At the end, I eat my treat. Chomp!',act:()=>demoChomp()},
   {text:'If your eyes wander, I '+go+' over and say: eyes on your question!',act:()=>{const b=$('focusGateBubble');b.textContent='👀';b.className='focus-hero-treat look';b.hidden=false;chomp($('focusGateHero'),3,200);}},
   {text:'Finish the stones, and I get '+b.cur.many+'. Then the games open!',act:()=>{const e=$('focusGateBubble');e.textContent=b.cur.emoji;e.className='focus-hero-treat look';e.hidden=false;}},
   {text:'Now tap the treat you want me to eat!',act:()=>{$('focusGateBubble').hidden=true;showTreats();}}
  ]:[
   {text:'First, help Buddy '+go+' to his treat. Then the games open!',act:()=>demoSwim(()=>demoChomp()),ms:800},
   {text:'Tap the treat you want Buddy to eat!',act:showTreats}
  ];
  narrate(steps);
 }
 const introSeen=()=>{try{return localStorage.getItem(INTRO)==='1';}catch(e){return true;}};
 document.addEventListener('click',ev=>{
  const b=ev.target.closest&&ev.target.closest(PLAYS.map(id=>'#'+id).join(','));
  if(!b||!locked())return;
  ev.preventDefault();ev.stopImmediatePropagation();
  openGate(!introSeen());
 },true);
 $('focusGateBack').onclick=()=>{clearTimeout(tour);clearInterval(demoTimer);gate.hidden=true;try{shutUp();}catch(e){}};
 $('focusGateListen').onclick=()=>{if(lastSaid)speak(lastSaid);};
 function renderGate(count){if(Number.isInteger(count)){soloDay=today();soloAnswers=count;}const l=locked();for(const id of PLAYS)$(id)?.classList.toggle('focus-locked',l);}

 /* ---------- grown-ups ---------- */
 const panel=document.createElement('details');panel.className='parent-settings focus-panel';panel.id='focusPanel';
 panel.innerHTML='<summary>Focus &amp; screen</summary><div class="parent-settings-content">'+
  '<label class="focus-toggle"><input type="checkbox" id="focusAwake"> Keep the screen on while the app is in use</label><p class="muted" id="focusAwakeStatus"></p>'+
  '<label class="focus-toggle"><input type="checkbox" id="focusRounds"> Focus rounds in lessons (path of stones, reminders, movement break)</label>'+
  '<label class="focus-toggle"><input type="checkbox" id="focusFirst"> Learn first, then play: Games and My Pokémon open after four solo answers, a focus round or the reading routine each day (Buddy is always open)</label>'+
  '<button class="btn secondary" id="focusIntroAgain">Play Buddy’s spoken introduction for Jonah</button><div id="focusStats"></div></div>';
 $('learningDashboard').before(panel);
 panel.addEventListener('toggle',()=>{if(panel.open)renderPanel();});
 $('focusAwake').onchange=e=>{settings.awake=e.target.checked;saveSettings();if(settings.awake)awake.touch();else awake.release();renderStatus();};
 $('focusRounds').onchange=e=>{settings.rounds=e.target.checked;saveSettings();if(!settings.rounds&&round){round=null;}renderBar();renderGate();};
 $('focusFirst').onchange=e=>{settings.firstThen=e.target.checked;saveSettings();renderGate();};
 $('focusIntroAgain').onclick=()=>{try{localStorage.removeItem(INTRO);}catch(e){}$('ppClose')?.click();openGate(true);};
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
  $('focusStats').innerHTML='<table><tbody>'+
   `<tr><td>Round length now</td><td><b>${s.length} questions</b> · step ${s.step} of ${s.steps}${s.next?` · ${s.toNext} more focused round${s.toNext===1?'':'s'} to reach ${s.next}`:''}</td></tr>`+
   `<tr><td>Today</td><td><b>${s.today.complete}</b> finished · ${s.today.focused} focused</td></tr>`+
   `<tr><td>Last 7 days</td><td><b>${w.complete}</b> finished on ${w.days} day${w.days===1?'':'s'} · ${w.focused} focused · ${w.left} left part-way</td></tr>`+
   `<tr><td>Reminders per round</td><td>${w.cues===null?'—':esc(w.cues)} <small>(25 s without a response)</small></td></tr>`+
   `<tr><td>Rushed taps per round</td><td>${w.rushed===null?'—':esc(w.rushed)}</td></tr></tbody></table>`+
   '<p class="muted">A round is focused when he finishes it with at most one reminder and no more than one burst of rushed taps. Two focused rounds in a row add length (4 → 5 → 6 → 8 → 10 → 12); two unfocused or unfinished rounds take one step back. Correct answers are not part of it: this measures staying with the task. Each focused round also gives Buddy '+F.FOCUS_SHELLS+' shells, and Jonah picks the treat Buddy swims to.</p>';
 }
 return {get state(){return state;},get round(){return round;},get settings(){return settings;},awake,renderGate,finishedToday};
}
