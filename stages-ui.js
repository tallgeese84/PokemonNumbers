/* Independent, replayable learning paths. Only a live tracker question earns evidence. */
function createStages(){
 'use strict';
 const G=PokeStages,$=id=>document.getElementById(id);
 const root=document.createElement('div');root.id='scr-stages';root.className='screen';
 $('scr-quiz').after(root);screens.stages=root.id;
 const state=()=>G.status(adventure.tracker.sessions);
 const bar=n=>'<span class="sg-track" aria-hidden="true"><i style="width:'+Math.round(n*100)+'%"></i></span>';
 const safe=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const timer=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
 let subject='english',level=1,run=null,pad=null,page='';
 const stop=()=>{reading.stopStageSounds();shutUp();};
 const sound=()=>{audio();if(!soundOn)$('soundBtn').click();stop();};
 function leave(){
  if(!page)return;
  pad?.destroy();pad=null;stop();run=null;page='';root.replaceChildren();
 }
 function save(s){
  const {sessions,sessionId}=adventure.tracker;
  if(Object.keys(s.cleared).length&&JSON.stringify(sessions[sessionId].learningState?.goals?.state?.cleared)!==JSON.stringify(s.cleared)){
   adventure.recordState('goals',{version:1,cleared:s.cleared});
  }
 }
 const today=$('todayBtn');
 function paintToday(s){
  const dp=adventure.dailyStatus(),p=G.todayPlan(s,dp);
  const done=p.kind==='done',reading=p.kind==='together';
  const title=done?'All done!':p.ms||dp.index>0||dp.complete?'Continue':'Start today';
  const label=done?'See my progress':reading?p.title:p.skill.title;
  const note=done?'':reading||p.skill.cards[0].adult?'Together':'Solo';
  $('todayTitle').textContent=title;
  $('todayNext').textContent=label+(note?' · '+note:'');
  const minutes=Math.floor(p.ms/60000),target=p.total/60000;
  $('todayTime').textContent=minutes+' / '+target+' min';
  $('todayProgress').setAttribute('aria-valuenow',minutes);
  $('todayProgress').setAttribute('aria-valuemax',target);
  $('todayMeter').style.setProperty('--earned',100*p.ms/p.total+'%');
  today.dataset.day=s.day;today.disabled=false;
 }
 today.onclick=async()=>{
  audio();sndTap();shutUp();await profileReady;
  if(mode!=='home'||$('app').inert)return;
  const p=G.todayPlan(state(),adventure.dailyStatus());
  if(p.kind==='together'){adventure.resumeTogether();return;}
  adventure.cancelMission();mode='stages';show('stages');
  if(p.kind==='done'){subject='english';map();root.querySelector('.sg-plan')?.scrollIntoView?.({block:'center'});}
  else start(p.skill.id,true);
 };
 function home(){
  const s=state();save(s);
  paintToday(s);
  focusTraining.renderGate();
  const box=$('stageChoices');
  box.innerHTML=Object.entries(s.paths).map(([id,path])=>
   '<button type="button" data-track="'+id+'"><b>'+G.subjects[id]+' <span aria-hidden="true">›</span></b>'+
   '<small>'+(path.complete?'All stages cleared':('Stage '+path.current.level+' of 4'))+'</small>'+
   '<span class="sg-steps">'+path.list.map(st=>bar(st.progress)).join('')+'</span></button>').join('');
 }
 $('stageChoices').onclick=async e=>{
  const id=e.target.closest('[data-track]')?.dataset.track;if(!id)return;
  audio();sndTap();shutUp();await profileReady;
  if(mode!=='practice')return;
  adventure.cancelMission();mode='stages';subject=id;show('stages');map();
 };
 function panel(content){
  root.innerHTML=content;
  $('questionListen').hidden=true;
  window.scrollTo(0,0);
  root.querySelector('[tabindex="-1"]')?.focus({preventScroll:true});
 }
 function daily(s){
  return '<section class="sg-plan"><h3>Today’s practice</h3><p>30 minutes in two or three sittings. Reading together counts here too.</p>'+
   '<div>'+Object.entries(G.plan).map(([id,[name,min]])=>{
    const ms=s.time[id],done=ms>=min*60000;
    return '<button data-area="'+id+'"><b>'+name+'</b>'+bar(ms/(min*60000))+'<small>'+(done?'✓ ':'')+timer(ms)+' / '+min+' min</small></button>';
   }).join('')+'</div></section>';
 }
 function rule(s){
  return s.sample?(s.sample===1?'Do one on your own on each of two days.':'Get '+s.sample+' different examples right in a row on each of two days.'):
   'Show each item on your own on two different days.';
 }
 function map(showLevel,keepPosition=false){
  const y=window.scrollY;
  leave();adventure.section('stages');page='map';
  const s=state();save(s);
  const path=s.paths[subject];level=showLevel||path.current.level;
  const selected=path.list[level-1],next=G.recommend(s,subject);
  const nav=Object.entries(G.subjects).map(([id,label])=>'<button data-track="'+id+'" aria-pressed="'+(id===subject)+'">'+label+'</button>').join('');
  const trail=path.list.map(st=>
   '<button data-level="'+st.level+'" aria-pressed="'+(level===st.level)+'" aria-label="Stage '+st.level+': '+st.title+
   (st.locked?', locked':st.complete?', cleared':', open')+'"><strong>'+st.level+'</strong><small>'+
   (st.complete?'✓ Done':st.locked?'Locked':'Open')+'</small>'+bar(st.progress)+'</button>').join('');
  panel('<div class="sg-tabs">'+nav+'</div><nav class="sg-trail" aria-label="Stages">'+trail+'</nav>'+
   '<section class="sg-box"><span class="sg-tag">Stage '+level+' of 4 · '+
   (selected.locked?'Locked':selected.complete?'Cleared':selected.n+' of '+selected.items.length+' skills cleared')+'</span>'+
   '<h2 tabindex="-1">'+selected.title+'</h2>'+
   (selected.locked?'<p>Clear stage '+path.current.level+' first. You can look ahead here.</p><button class="sg-primary" data-level="'+path.current.level+'">Go to stage '+path.current.level+'</button>':
    selected.complete?'<p>Pick a skill to practise again.</p>':
    '<p>Clear every skill to '+(level===4?'finish this path.':'open stage '+(level+1)+'.')+' Only first tries without help count.</p>'+
    (next.waiting?'<p class="sg-wait">Time for a break. Check again tomorrow.</p>':
     '<button class="sg-primary" data-skill="'+next.id+'">Continue · '+next.title+' →</button>'))+
   '<div class="sg-items">'+selected.items.map(x=>
    '<button data-skill="'+x.id+'" '+(selected.locked?'disabled':'')+'><span><b>'+x.title+'</b>'+
    (!selected.locked?'<small>'+x.label+(x.waiting&&!x.label.includes('tomorrow')?' · check tomorrow':'')+'</small>'+bar(x.progress):'')+
    '</span><em>'+(selected.locked?'Locked':x.clear?'✓ Review':x.waiting?'Practise':x.cards[0].adult?'Together':'Solo')+'</em></button>'
   ).join('')+'</div></section>'+daily(s));
  if(keepPosition)window.scrollTo(0,y);
 }
 function start(id,guided=false){
  const s=state(),skill=s.skills[id];
  if(!skill||s.paths[skill.subject].list[skill.level-1].locked)return;
  subject=skill.subject;level=skill.level;
  run={skill,guided,...G.round(skill),at:0,score:0};
  question();
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||!root.contains(b))return;
  const d=b.dataset;
  if(d.track){subject=d.track;map();}
  else if(d.level)map(Number(d.level));
  else if(d.skill)start(d.skill);
  else if(d.area)start(G.recommend(state(),d.area==='maths'?'maths':'english',d.area).id);
  else if(d.map)map(d.map==='here'?level:undefined);
 });
 function journal(host){
  const s=state(),box=document.createElement('details');box.dataset.k='stages';
  box.innerHTML='<summary>Learning path · English &amp; maths</summary>'+
   '<p>All-time progress. Each skill needs first tries without hints on two different days. Together activities need your observation. A missed or helped item can be checked again another day. Time and stars do not open stages.</p>'+
   Object.entries(s.paths).map(([id,path])=>'<h3>'+G.subjects[id]+' · '+(path.complete?'Complete':'Stage '+path.current.level+' of 4')+'</h3>'+
    path.list.map(g=>'<p><b>'+g.level+'. '+g.title+(g.locked?' · locked':g.complete?' · cleared':'')+'</b></p><ul>'+
     g.items.map(x=>'<li>'+x.title+' — '+(g.locked?'later':x.clear?'cleared '+safe(s.cleared[x.id]):x.label+
     (x.waiting&&!x.label.includes('tomorrow')?' · check tomorrow':'')+'<br><small>'+rule(x)+'</small>')+'</li>').join('')+'</ul>').join('')).join('')+
   '<p>Today · '+Object.entries(G.plan).map(([id,[label,min]])=>label+' '+timer(s.time[id])+' / '+min+' min').join(' · ')+'</p>';
  host.prepend(box);
 }
 function refresh(){
  if(mode==='home'||mode==='practice')home();
  else if(mode==='stages'&&page==='map')map(level,true);
 }
 function trigger(){
  return mode==='stages'&&page==='question'&&!!run&&adventure.tracker.question()===run.q&&!adventure.isPaused();
 }
 function speak(text){sound();say(text,true);}
 function play(card,model=false){
  if(!trigger())return;
  sound();
  const parts=model?card.modelParts:card.parts;
  if(parts)reading.playStageSounds(parts);
  else {
   const message=model?card.model:(card.listen||card.prompt+(card.equation?' '+card.face:''));
   say((card.equation?message.replace(/\?/g,' what '):message).replace(/−/g,' minus ').replace(/\+/g,' plus ').replace(/=/g,' equals '),true);
  }
 }
 const header=()=>'<div class="sg-round"><button data-map="here">‹ Stages</button><span>'+
  G.subjects[subject]+' · '+level+' · '+(run.at+1)+' / '+run.cards.length+'</span></div>';
 function activity(c){
  if(c.retell)return '<div class="sg-book" id="sgBook">'+safe(c.face)+'</div><button id="sgRetell" class="sg-primary">Close story &amp; retell</button>';
  if(c.equation){
   return '<div class="sg-rows">'+run.cards.map((v,i)=>'<div class="'+(i===run.at?'sg-now':'')+'" '+
    (i===run.at?'aria-current="step"':'')+'>'+v.face.replace('?',i<run.at?v.answer:'<span>?</span>')+'</div>').join('')+'</div>';
  }
  if(!c.face)return '';
  return '<div class="sg-face '+(c.pattern?'sg-pattern':c.face.length>8?'sg-text':'')+'">'+safe(c.face)+'</div>';
 }
 const listenBtn=label=>'<button id="sgListen" class="sg-listen">'+PokeVisuals.icon('listen')+' '+label+'</button>';
 function question(){
  if(!run||mode!=='stages')return;
  if(!adventure.beforeQuestion())return;
  stop();page='question';const {skill,cards,at}=run,c=cards[at];
  const ref=adventure.begin(G.meta(skill,c));if(!ref)return map(level);
  const q=run.q=adventure.tracker.question();
  const keySize=c.options?.length||0;
  panel(header()+'<section class="sg-box sg-task"><span class="sg-tag">'+(run.practice?'Practice · ':'')+skill.title+'</span>'+
   '<h2 id="sgPrompt" tabindex="-1">'+c.prompt+'</h2>'+activity(c)+
   '<div class="sg-listening">'+listenBtn(c.parts?'Play sounds':c.listen?'Listen':'Hear question')+'</div>'+
   (c.listen||c.parts?'<details class="sg-script"><summary>'+(c.dictate||c.parts?'Show prompt · counts as help':'Grown-up: read the prompt')+'</summary>'+safe(c.listen||c.parts.join(' · '))+'</details>':'')+
   (c.write?'<div id="sgPad"></div>':'')+
   '<div id="sgFeedback" role="status"></div>'+
   (c.adult?'<div id="sgAdult" '+(c.retell?'hidden':'')+'><p>Grown-up check'+(c.criteria?' · '+c.criteria:'')+'</p><div class="sg-marks">'+
    '<button data-result="independent">On my own</button><button data-result="helped">With help</button><button data-result="not-yet">Not yet</button></div></div>':
    '<div id="sgKeys" class="'+(keySize>3?'sg-keys':'sg-choose')+'">'+c.options.map(x=>'<button data-answer="'+x+'">'+x+'</button>').join('')+'</div>')+
   '<button id="sgHelp">Show me</button><p class="sg-rule">'+rule(skill)+'</p></section>');
  let heard=!(c.listen||c.parts);
  $('sgListen').onclick=()=>{if(trigger()){heard=true;play(c);}};
  if(c.write)writing(q,ref);
  if(c.retell)$('sgRetell').onclick=()=>{
   if(!trigger())return;
   $('sgBook').textContent=c.retell;$('sgPrompt').textContent='Retell the story. Then answer.';
   $('sgRetell').remove();$('sgAdult').hidden=false;$('sgListen').onclick=()=>{if(trigger())speak(c.retell);};
  };
  const hint=worked=>{
   if(!trigger())return;
   adventure.help(worked?'model':'hint');
   heard=true;
   $('sgFeedback').textContent=(worked?c.model:c.hint||'Try again.')+'  ·  Practice';
   const mark=root.querySelector('[data-result="independent"]');if(mark)mark.disabled=true;
   if(worked)play(c,true);
  };
  $('sgHelp').onclick=()=>hint(true);
  const script=root.querySelector('.sg-script');
  if(script)script.querySelector('summary').onclick=e=>{
   if(!trigger()){e.preventDefault();return;}
   if(script.open)return;
   heard=true;
   if(c.dictate||c.parts){
    adventure.help('printed prompt');
    root.querySelector('[data-result="independent"]').disabled=true;
   }
  };
  function promptFirst(){
   if(heard)return false;
   $('sgFeedback').textContent='Listen first.';heard=true;play(c);return true;
  }
  root.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
   if(!trigger()||run.q!==q||promptFirst())return;
   const val=b.dataset.answer,ok=val===c.answer;
   adventure.respond(val,ok);
   if(ok)finish();
   else{sndOops();b.disabled=true;hint(q.responses.length>=2);}
  });
  root.querySelectorAll('[data-result]').forEach(b=>b.onclick=()=>{
   if(!trigger()||run.q!==q||(b.dataset.result==='independent'&&promptFirst()))return;
   if(pad){
    pad.finish();
    if(b.dataset.result!=='not-yet'&&q.writingSurface==='tablet'&&!pad.hasInk){
     $('sgFeedback').textContent='Write in the box first, or choose Paper.';return;
    }
    if(q.writingSurface==='tablet')q.writingSample=pad.snapshot();
   }
   if(adventure.observe(b.dataset.result))finish();
  });
 }
 function writing(q,ref){
  $('sgPad').innerHTML='<div class="sg-surfaces"><button id="sgTablet">Tablet</button><button id="sgPaper">Paper</button></div>'+
   '<div id="sgInk"><canvas aria-label="Free writing area"></canvas><div class="sg-tools"><button id="sgUndo">Undo</button><button id="sgClear">Clear</button><label><input type="checkbox" id="sgPen"> Pen only</label></div></div>';
  pad=PokeWritingPad.create($('sgInk').querySelector('canvas'),{
   active:()=>trigger()&&q.writingSurface==='tablet',onInteract:()=>adventure.tracker.interact(),
   onPenOnly:v=>{$('sgPen').checked=v;},onChange:()=>{$('sgUndo').disabled=$('sgClear').disabled=!pad.hasInk;}
  });
  function surface(name){
   pad.finish();q.writingSurface=name;adventure.tracker.changed(ref.sid);
   $('sgInk').hidden=name!=='tablet';
   $('sgTablet').setAttribute('aria-pressed',name==='tablet');$('sgPaper').setAttribute('aria-pressed',name==='paper');
   $('sgUndo').disabled=$('sgClear').disabled=!pad.hasInk;
   if(name==='tablet')pad.render();
  }
  $('sgPen').onchange=()=>pad.setPenOnly($('sgPen').checked);
  $('sgUndo').onclick=()=>pad.undo();$('sgClear').onclick=()=>pad.clear();
  $('sgTablet').onclick=()=>surface('tablet');$('sgPaper').onclick=()=>surface('paper');
  $('sgTablet').disabled=!pad.supported;surface(pad.supported?'tablet':'paper');
 }
 function finish(){
  if(!run||page!=='question'||!run.q.completedAt)return;
  page='result';pad?.destroy();pad=null;stop();
  const {q,skill,at,cards}=run,c=cards[at],good=PokeLearning.independent(q);
  const s=state();save(s);
  const path=s.paths[subject],wasCleared=skill.clear,now=s.skills[skill.id];
  const skillWon=!wasCleared&&now.clear,stageWon=skillWon&&path.list[level-1].complete;
  if(good){run.score++;addStar(1);}
  const last=at===cards.length-1||skillWon;
  const message=stageWon?(level===4?G.subjects[subject]+' path cleared!':'Stage '+(level+1)+' is open!'):
   skillWon?'Skill cleared!':good?'Well done!':'Good practice!';
  const homeAfterRound=run.guided&&last;
  const next=G.recommend(s,subject);
  const prompt=homeAfterRound?'Back home':stageWon?'See my stages':next.waiting?'See my stages':path.complete?'Review my stages':'Next · '+next.title;
  panel(header()+'<section class="sg-box sg-result" role="status"><div class="sg-badge" aria-hidden="true">'+
   (stageWon?'★':good?'✓':'↻')+'</div><h2 tabindex="-1">'+message+'</h2>'+
   (c.equation?'<div class="sg-text">'+c.face.replace('?',c.answer)+'</div>':'')+
   (!good?'<p>Try this one again another day.</p>':'')+
   '<h3>'+skill.title+'</h3>'+bar(now.progress)+'<p>'+now.label+(now.waiting&&!now.label.includes('tomorrow')?' · check tomorrow':'')+'</p>'+
   (last?'<p>'+run.score+' / '+(at+1)+' on your own in this round</p>':'')+
   '<button class="sg-primary" id="sgNext">'+(last?prompt:'Next →')+'</button>'+
   (last&&!stageWon&&!homeAfterRound?'<button data-map="here">Back to stages</button>':'')+'</section>');
  $('sgNext').onclick=()=>{
   if(mode!=='stages'||page!=='result'||adventure.isPaused())return;
   if(homeAfterRound||s.day!==PokeLearning.dayKey(Date.now())){$('backBtn').click();return;}
   if(!last){run.at++;question();}
   else if(stageWon||path.complete||next.waiting)map();
   else start(next.id);
  };
 }
 return {leave,refresh,home,journal};
}
