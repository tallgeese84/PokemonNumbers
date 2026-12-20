/* Shark Academy · Focus Dive. Play is optional and independent of the school clock. */
function createFocusDive(){
 'use strict';
 const $=id=>document.getElementById(id),icon=PokeVisuals.icon;
 const root=$('scr-dive'),launch=$('diveBtn'),panel=$('focusPanel');
 screens.dive=root.id;
 const sea=name=>'assets/sea/'+name+'.png';
 const shark='assets/home/shark-v105.png';
 const games=[
  {name:'Fin Freeze',pic:shark,rule:'Wiggle your fingers. When the shark stops, rest your hands.',n:4},
  {name:'Pearl Patrol',pic:sea('hermitcrab'),rule:'Wait for the pearl. Tap it once. Let the crabs go by.',n:9},
  {name:'Reef Echo',pic:sea('octopus'),rule:'Watch the lights. Then tap the same animals in order.',n:3},
  {name:'Tide Turn',pic:sea('seaturtle'),rule:'Look at the big arrow. Tap the way it points.',n:6},
  {name:'Bubble Bay',pic:sea('jellyfish'),rule:'Rest your hands. Breathe gently with the bubble, or just watch.',n:3}
 ];
 const today=()=>PokeLearning.dayKey(Date.now());
 const img=src=>'<img src="'+src+'" alt="" draggable="false">';
 const shell='<svg aria-hidden="true" viewBox="0 0 60 54" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path fill="currentColor" fill-opacity=".18" d="M19 44Q-3 29 6 18Q7 9 17 10Q23 1 30 6Q39 1 44 10Q55 9 55 21Q62 31 41 44L39 50H21Z"/><path d="M30 42V11M24 41L15 17M36 41L45 17M20 44H40"/></svg>';
 const wave='<svg viewBox="0 0 640 130" preserveAspectRatio="none" aria-hidden="true" class="dv-floor"><path fill="#40cad1" d="M0 24Q80 86 210 55T443 67T640 10V130H0Z"/><path fill="#199bb6" d="M0 61Q105 43 200 76T401 80T640 55V130H0Z"/><path fill="#197da7" d="M0 64Q83 128 245 98T455 99T640 62V130H0Z"/></svg>';
 const stats=document.createElement('div');stats.id='diveStats';
 panel.querySelector('.parent-settings-content').prepend(stats);
 let game=-1,full=false,phase='off',index=0,results,trial,coach='',task,serial=0,paused=false;
 // Store one compact result per completed game in the existing learning history.
 function logs(){
  return Object.values(adventure.tracker?.sessions||{}).flatMap(s=>s.learningState?.focusDive?.state?.entries||[])
   .filter(x=>x&&games[x.game]&&typeof x.day==='string').sort((a,b)=>a.at-b.at);
 }
 function resumeIndex(){
  const last=logs().filter(e=>e.full&&e.day===today()).at(-1);
  return last&&last.game<games.length-1?last.game+1:0;
 }
 function saveGame(){
  const t=adventure.tracker,s=t.sessions[t.sessionId],previous=s.learningState?.focusDive?.state?.entries||[];
  const entry={day:today(),at:Date.now(),game,full,...results};
  adventure.recordState('focusDive',{entries:[...previous.slice(-49),entry]});
 }
 function report(){
  const all=logs(),week=all.filter(e=>e.day>=PokeLearning.shiftDay(today(),-6)&&e.day<=today());
  const total=k=>week.reduce((n,r)=>n+(Number(r[k])||0),0);
  const row=(label,a,b)=>'<tr><td>'+label+'</td><td>'+(total(b)?total(a)+' / '+total(b):'—')+'</td></tr>';
  stats.innerHTML='<h3>Focus Dive · last 7 days</h3><p>'+week.filter(r=>r.full&&r.game===4).length+
   ' full dives finished · '+week.length+' games played</p><table><tbody>'+
   row('Pearls collected','hits','pearls')+row('Crabs left alone','waits','crabs')+
   row('Patterns copied on first try','echoes','patterns')+row('Opposite arrows on first try','turns','opposites')+
   '</tbody></table><p class="muted">Only taps in finished games are counted. Movement and breathing are unscored. Play does not change lesson time. Try it away from the screen: wiggle your fingers, say “freeze”, then relax together.</p>';
 }
 panel.addEventListener('toggle',()=>{if(panel.open)report();});
 const button=(id,label,inside,cls='')=>'<button type="button" id="'+id+'" class="'+cls+'" aria-label="'+label+'">'+inside+'</button>';
 const action=(text,fn)=>{
  const area=$('dvAction');
  area.innerHTML=button('dvGo',text,icon('play')+'<span>'+text+'</span>','dv-main');
  $('dvGo').onclick=fn;
 };
 const scene=(inside,cls='')=>'<div class="dv-water '+cls+'">'+wave+'<div class="dv-content">'+inside+'</div></div>';
 function stop(){
  clearTimeout(task);serial++;shutUp();
 }
 function later(ms,fn){
  const n=serial;clearTimeout(task);
  task=setTimeout(()=>{if(n===serial&&!paused&&mode==='dive'&&!document.hidden)fn();},ms);
 }
 function tell(text){
  coach=text;
  if(soundOn&&mode==='dive'&&!document.hidden)say(text,true);
 }
 function bell(frequency){if(soundOn)blip(frequency,0,.38,'sine',.065);}
 function header(text,playing){
  return '<header class="dv-top"><h1 tabindex="-1">'+text+'</h1>'+
   button('dvHear','Hear it again',icon('listen'))+
   (playing?button('dvPause','Pause game',icon('pause')):'')+'</header>';
 }
 function bind(){
  $('dvHear').onclick=()=>{
   if(!soundOn)$('soundBtn').click();
   if(phase==='play'&&!paused){
    if(game===2&&trial)trial.first=false;
    if(game===1&&index<games[1].n){present();return;}
    repeat();
   }else tell(coach);
  };
  if($('dvPause'))$('dvPause').onclick=pause;
  root.querySelector('h1').focus({preventScroll:true});window.scrollTo(0,0);
 }
 function menu(){
  stop();game=-1;paused=false;phase='menu';const resume=resumeIndex();
  const title=resume?'Continue dive':'Play all five';
  root.innerHTML=header('Focus Dive')+scene('<div class="dv-hero">'+img(shark)+'</div>'+
   '<div id="dvAction"></div>','dv-lagoon')+
   '<div class="dv-pick">Pick one game</div><div class="dv-choice">'+
    games.map((g,i)=>button('dvPick'+i,g.name,img(g.pic)+'<strong>'+g.name+'</strong>','dv-game')).join('')+
   '</div>';
  action(title,()=>start(resume,true));
  if(!resume)$('dvAction').insertAdjacentHTML('beforeend','<small class="dv-time">About 3 minutes</small>');
  games.forEach((g,i)=>$('dvPick'+i).onclick=()=>start(i,false));
  bind();
  tell('Ready, Jonah? Tap the blue button to '+(resume?'continue your dive.':'play all five.')+' Or pick one sea friend.');
 }
 function leave(){
  if(phase==='off')return;
  stop();paused=false;game=-1;phase='off';root.replaceChildren();
 }
 launch.onclick=()=>{
  audio();adventure.cancelMission();mode='dive';show('dive');menu();
 };
 function playFrame(){
  const g=games[game];
  root.innerHTML=header(g.name,true)+'<div class="dv-trip">'+
   (full?'<span>Game '+(game+1)+' of 5</span>':'')+'<div id="dvPips"></div></div>'+
   scene('<div id="dvBoard"></div>','dv-stage')+
   '<p id="dvMessage" role="status"></p><div id="dvAction"></div>'+
   '<button type="button" class="dv-exit" id="dvMenu">All games</button>';
  $('dvMenu').onclick=menu;bind();pips();
 }
 function pips(){
  $('dvPips').setAttribute('aria-label',index+' of '+games[game].n+' turns done');
  $('dvPips').innerHTML=Array.from({length:games[game].n},(_,i)=>'<i class="'+(i<index?'filled':i===index?'current':'')+'"></i>').join('');
 }
 function cue(line,voice=''){
  $('dvMessage').textContent=line;
  if(voice)tell(voice);
 }
 function board(html){
  $('dvBoard').innerHTML=html;
 }
 function start(which,together){
  full=together;game=which;index=0;results={};trial=null;
  if(game===1){
   // Begin with a go trial. Mix in exactly four waits with varying gaps.
   const bag=[1,1,1,1,0,0,0,0];
   for(let i=bag.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[bag[k],bag[i]]=[bag[i],bag[k]];}
   trial={bag:[1,...bag]};
  }
  present();
 }
 function present(){
  stop();phase='ready';paused=false;playFrame();
  const g=games[game];
  board('<div class="dv-preview">'+img(g.pic)+'</div>');
  cue(g.rule,g.name+'. '+g.rule+' Tap play.');
  action('Play',()=>{phase='play';repeat();});
 }
 function pause(){
  if(paused||!['ready','play'].includes(phase))return;
  if(phase==='play'&&game===2&&trial)trial.first=false;
  stop();paused=true;
  root.innerHTML=header(games[game].name)+scene('<div class="dv-preview">'+img(games[game].pic)+'</div>','dv-stage')+
   '<p id="dvMessage">Take a break</p><div id="dvAction"></div>';
  coach='Tap resume when you are ready.';bind();
  action('Resume',()=>{
   paused=false;
   if(phase==='ready'){present();return;}
   playFrame();repeat();
  });
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='dive'){pause();stop();}});
 window.addEventListener('pagehide',()=>{if(mode==='dive'){pause();stop();}});
 function repeat(){
  stop();$('dvAction').replaceChildren();
  if(index>=games[game].n){finish();return;}
  [freeze,pearl,echo,turn,breathe][game]();
 }
 function completeCycle(ms){
  // Movement and breathing are unscored. Let the whole rest finish
  // before advancing, so pause/resume cannot cut it short.
  later(ms,()=>{index++;pips();repeat();});
 }
 function progress(delay=850){
  index++;pips();
  if(game===2||game===3)trial=null;
  later(delay,repeat);
 }
 function finish(){
  stop();phase='won';saveGame();
  const next=full&&game<games.length-1,final=full&&!next;
  const title=final?'Dive complete!':'Nice work, Jonah!';
  root.innerHTML=header(title)+scene('<div class="dv-prize">'+img(shark)+
    '<div class="dv-shells">'+shell.repeat(full?game+1:1)+'</div></div>','dv-stage')+
    '<p id="dvMessage">'+(next?'Next: '+games[game+1].name:final?'Five games together':'You finished '+games[game].name)+'</p>'+
    '<div id="dvAction"></div>';
  action(next?'Next game':final?'Home':'All games',next?()=>start(game+1,true):final?()=>$('backBtn').click():menu);
  bind();
  tell(next?'You got a shell! Tap next for '+games[game+1].name+'.':final?'Five shells! Let your shoulders relax. Your dive is done.':'You got a shell! Choose a game or go home.');
 }
 // Move, then intentionally rest. No inference about what the child did.
 function freeze(){
  const move=['Wiggle your fingers','Flap your fins','Roll your shoulders','Wiggle your fingers'][index];
  board('<div class="dv-swim">'+img(shark)+'</div><b class="dv-sign">Move</b>');
  cue(move,move+'.');
  later(4200+Math.random()*2000,()=>{
   board('<div class="dv-still">'+img(shark)+'</div><b class="dv-sign dv-rest">'+icon('pause')+' Freeze</b>');
   cue('Rest your hands','Freeze. Rest your hands.');
   completeCycle(3100+index*600);
  });
 }
 // Each target is a single generous touch zone. Holding still on every
 // trial isn't a win: the journal also shows the number of pearls caught.
 function pearl(){
  const go=trial.bag[index];
  const token=go?'<span class="dv-pearl"></span>':img(games[1].pic);
  board(button('dvCatch',go?'Pearl':'Crab',token,'dv-catch'));
  const target=$('dvCatch');
  cue('Tap pearls only',index===0?'Tap the pearl.':'');
  let settled=false;
  function resolve(tap){
   if(settled)return;settled=true;clearTimeout(task);target.disabled=true;
   const seen=go?'pearls':'crabs',score=go?'hits':'waits';
   results[seen]=(results[seen]||0)+1;
   if(!!go===tap){
    results[score]=(results[score]||0)+1;
    target.classList.add('dv-yes');cue(go?'Pearl found!':'Good waiting!');
    if(go)bell(590);
   }else{
    cue(go?'Tap the pearl':'Let the crab go',go?'Tap the pearl.':'Let the crab go.');
   }
   progress(!!go===tap?850:1950);
  }
  target.onclick=()=>resolve(true);
  later(index===0?4300:2700+Math.random()*650,()=>resolve(false));
 }
 const animals=['clownfish','octopus','seaturtle'],names=['Clownfish','Octopus','Turtle'];
 const light=i=>bell([330,440,554][i]);
 function echo(){
  if(!trial){
   const length=2+Math.min(2,results.echoes||0);
   const notes=[];
   while(notes.length<length){
    const next=Math.floor(Math.random()*3);
    notes.push(next===notes.at(-1)?(next+1+Math.floor(Math.random()*2))%3:next);
   }
   trial={notes,first:true,misses:0};
  }
  const {notes}=trial;
  board('<div class="dv-friends">'+animals.map((a,i)=>button('dvFish'+i,names[i],img(sea(a)),'dv-fish')).join('')+
   '</div><div class="dv-slots">'+notes.map(()=>'<i></i>').join('')+'</div>');
  const fish=animals.map((a,i)=>$('dvFish'+i)),slots=[...root.querySelectorAll('.dv-slots i')];
  fish.forEach(b=>b.disabled=true);
  let pos=0;
  cue('Watch the lights','Watch.');
  function flash(){
   if(pos===notes.length){
    pos=0;
    if(trial.misses>=2){
     slots.forEach((slot,k)=>{slot.innerHTML=img(sea(animals[notes[k]]));});
     fish[notes[pos]].classList.add('dv-lit');
     cue('Follow the glow','Let’s do it together. Follow the glow.');
    }else cue('Your turn','Your turn.');
    fish.forEach((b,i)=>{b.disabled=false;b.onclick=()=>choose(i);});return;
   }
   const i=notes[pos++];fish[i].classList.add('dv-lit');light(i);
   later(810,()=>{fish[i].classList.remove('dv-lit');later(380,flash);});
  }
  function choose(i){
   if(i!==notes[pos]){
    fish.forEach(b=>b.disabled=true);trial.first=false;trial.misses++;
    cue('Let’s watch again','Let’s watch again.');
    later(1900,repeat);return;
   }
   light(i);slots[pos++].innerHTML=img(sea(animals[i]));
   fish[i].classList.remove('dv-lit');
   if(trial.misses>=2&&pos<notes.length)fish[notes[pos]].classList.add('dv-lit');
   if(pos===notes.length){
    fish.forEach(b=>b.disabled=true);
    results.patterns=(results.patterns||0)+1;
    if(trial.first)results.echoes=(results.echoes||0)+1;
    cue('You matched it!','You matched it.');progress(1750);
   }
  }
  later(1200,flash);
 }
 const arrow=right=>'<svg viewBox="0 0 100 74" aria-hidden="true" class="dv-arrow'+(right?'':' dv-left')+'"><path fill="currentColor" stroke="currentColor" stroke-width="8" stroke-linejoin="round" d="M10 28H58V8L91 37 58 66V46H10Z"/></svg>';
 function turn(){
  if(!trial)trial={right:Math.random()<.5,first:true};
  const opposite=[false,false,true,true,false,true][index],want=trial.right!==opposite;
  const word=opposite?'Other way':'Same way';
  board('<div class="dv-rule '+(opposite?'dv-other':'')+'">'+img(games[3].pic)+word+'<span class="dv-demo">'+arrow(true)+arrow(!opposite)+'</span></div>'+
   '<div class="dv-compass">'+arrow(trial.right)+'</div>'+
   '<div class="dv-turns">'+[false,true].map(right=>button(right?'dvRight':'dvLeft',right?'Right':'Left',arrow(right),'dv-direction')).join('')+'</div>');
  cue(opposite?'Point the other way':'Follow the arrow',opposite?'Switch! Tap the other way.':'Tap the same way.');
  const left=$('dvLeft'),right=$('dvRight');
  function choose(side){
   if(side!==want){
    trial.first=false;
    (side?right:left).disabled=true;
    (want?right:left).classList.add('dv-lit');
    cue('Try the glowing arrow','Try the glowing arrow.');return;
   }
   left.disabled=right.disabled=true;
   if(opposite){
    results.opposites=(results.opposites||0)+1;
    if(trial.first)results.turns=(results.turns||0)+1;
   }
   (want?right:left).classList.add('dv-lit');bell(480);cue('Good turn!');progress(1200);
  }
  left.onclick=()=>choose(false);right.onclick=()=>choose(true);
 }
 function breathe(){
  board('<div class="dv-bubble">'+img(games[4].pic)+'</div>');
  cue('Breathe in gently','Breathe in gently.');
  later(3000,()=>{
   root.querySelector('.dv-bubble').classList.add('dv-quiet');
   cue('Slowly out','Slowly out.');
   completeCycle(4200);
  });
 }
 return {leave};
}
