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
 const needsChinese=()=>!adventure.parentDone()&&window.FamilyChinese&&!FamilyChinese.completed();
 function dayPlan(s){
  const p=G.todayPlan(s);
  if(adventure.parentDone(s.day))return {...p,kind:'done',remaining:0};
  if(needsChinese()){
   const round=G.workbookRound(s,FamilyChinese.bookPrompts());
   if(round)return {...p,kind:'hanzi',round};
  }
  return p;
 }
 function paintToday(s){
  const p=dayPlan(s),cn=p.kind==='done'&&needsChinese(),done=p.kind==='done'&&!cn;
  $('todayTitle').textContent=done?'All done!':p.ms||s.soloCount?'Continue':adventure.checkingHistory?'Today’s practice':'Start today';
  $('todayNext').textContent=p.kind==='hanzi'?'Chinese workbook · Round '+p.round.number:cn?'Chinese · 写字':done?'See my progress':G.subjects[p.skill.subject]+' · '+p.skill.title;
  adventure.paintClock(p);
  today.dataset.day=s.day;today.disabled=false;
 }
 function nextDaily(){
  const p=dayPlan(state());
  if(p.kind==='hanzi'){
   if(mode==='stages')$('backBtn').click();
   return FamilyChinese.openRound(p.round,()=>{
    if(mode==='home'&&!$('app').inert&&p.day===PokeLearning.dayKey(Date.now()))nextDaily();
   });
  }
  if(p.kind==='done'){
   if(mode==='stages')$('backBtn').click();
   if(needsChinese())FamilyChinese.open();
   return;
  }
  if(mode==='home'){adventure.cancelMission();mode='stages';show('stages');}
  start(p.skill.id,true);
 }
 today.onclick=async()=>{
  audio();sndTap();shutUp();await profileReady;
  if(mode!=='home'||$('app').inert)return;
  const p=dayPlan(state());
  if(p.kind!=='done'||needsChinese())return nextDaily();
  adventure.cancelMission();mode='stages';show('stages');
  subject='english';map();root.querySelector('.sg-plan')?.scrollIntoView?.({block:'center'});
 };
 function home(){
  const s=state();save(s);
  paintToday(s);
  focusTraining.renderGate(s.soloCount);
  const box=$('stageChoices');
  if(mode==='practice')$('wbShelf').innerHTML='<h2>My workbooks</h2><div>'+
   Object.entries(SharkBooks.books).map(([id,b])=>'<button type="button" data-book="'+id+'">'+b.name+
    '<small>'+SharkBooks.pick(s,id).title+' ›</small></button>').join('')+
    '<button type="button" data-book="hanzi">Chinese workbook<small lang="zh-Hans">写汉字 · Parts 1 &amp; 2 · 64 characters ›</small></button></div>';
  box.innerHTML=Object.entries(s.paths).map(([id,path])=>
   '<button type="button" data-track="'+id+'"><b>'+G.subjects[id]+' <span aria-hidden="true">›</span></b>'+
   '<small>'+(path.complete?'All stages cleared':('Stage '+path.current.level+' of 4'))+'</small>'+
   '<span class="sg-steps">'+path.list.map(st=>bar(st.progress)).join('')+'</span></button>').join('');
 }
 let shelf='';
 $('wbShelf').onclick=async e=>{
  const id=e.target.closest('[data-book]')?.dataset.book;if(!id)return;
  audio();sndTap();shutUp();await profileReady;
  if(mode!=='practice')return;
  if(id==='hanzi')return FamilyChinese.openBook();
  adventure.cancelMission();mode='stages';show('stages');book(id);
 };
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
 function planRows(s){
  return Object.entries(G.plan).map(([id,[name,min]])=>[id,[name,s.time.previousSplit?(id==='maths'?10:2*min):min]]);
 }
 function daily(s){
  if(adventure.parentDone(s.day))return '<section class="sg-plan"><h3>All done for today!</h3><p>Any more practice today is optional.</p></section>';
  const p=G.dailyProgress(s.time);
  return '<section class="sg-plan"><h3>Today’s practice</h3><p>'+p.mathsTarget/60000+' minutes of maths, '+p.englishTarget/60000+' of English and 10 of Chinese. Short Chinese workbook rounds are included. Reading together counts. The English times below are a guide.</p>'+
   '<div>'+planRows(s).map(([id,[name,min]])=>{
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
  const optional=selected.items.filter(item=>item.observed).map(item=>s.skills[item.observed]);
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
    '</span><em>'+(selected.locked?'Locked':x.clear?'✓ Review':x.waiting?'Practise':'Play')+'</em></button>'
   ).join('')+'</div>'+
   (!selected.locked&&optional.length?'<details class="sg-observe"><summary>Optional · With a grown-up</summary>'+
    '<p>Listen or watch, then mark the attempt. These checks are separate from solo answers.</p><div class="sg-items">'+
    optional.map(x=>'<button data-skill="'+x.id+'"><span>'+x.title+'<small>'+x.label+(x.waiting&&!x.label.includes('tomorrow')?' · check tomorrow':'')+'</small></span><em>Together</em></button>').join('')+'</div></details>':'')+
    '</section>'+daily(s));
  if(keepPosition)window.scrollTo(0,y);
 }
 function book(id){
  leave();adventure.section('stages');page='book';shelf=id;
  const s=state(),next=SharkBooks.pick(s,id),name=SharkBooks.books[id].name;
  panel('<div class="sg-round"><button data-books="all">‹ Practise</button></div>'+
   '<section class="sg-box wb-toc"><h2 tabindex="-1">'+safe(name)+'</h2>'+
   '<button class="sg-primary" data-lesson="'+next.id+'">Play · '+safe(next.title)+' →</button>'+
   SharkBooks.tracks(s,id).map(({group,items,current})=>
    '<h3>'+({dial:'Clocks',calendar:'Days & months',take:'Story levels',write:'Word pairs'}[group])+'</h3>'+
    '<div class="sg-items">'+items.map(x=>'<button data-lesson="'+x.id+'"><span>'+safe(x.title)+
     '<small>'+safe(x.label)+'</small>'+bar(x.progress)+'</span><em>'+
     (x.clear?'✓ Review':x===current?'Play':'Try')+'</em></button>').join('')+'</div>').join('')+'</section>');
 }
 function start(id,guided=false){
  const s=state(),stored=s.skills[id];
  if(!stored)return;
  const step=s.paths[stored.subject].list[stored.level-1];
  // A guided preview may go beyond the map only for the planner's pick.
  const selected=stored.book&&page==='book'&&stored.book===shelf;
  const skill=guided?dayPlan(s).skill:stored.solo||selected?stored:step.items.find(x=>x.id===id);
  if(!skill||skill.id!==id||(!guided&&!selected&&step.locked))return;
  if(guided&&skill.cards[0].adult)return;
  subject=skill.subject;level=skill.level;
  run={skill,guided,...G.round(skill),at:0,score:0};
  // Leave room for every English activity even with long thinking time.
  if(guided&&subject==='english')run.cards=run.cards.slice(0,2);
  question();
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||!root.contains(b))return;
  const d=b.dataset;
  if(d.books){mode='practice';show('practice');}
  else if(d.book)book(d.book);
  else if(d.lesson)start(d.lesson);
  else if(d.track){subject=d.track;map();}
  else if(d.level)map(Number(d.level));
  else if(d.skill)start(d.skill);
  else if(d.area)start(G.recommend(state(),d.area==='maths'?'maths':'english',d.area).id);
  else if(d.map)map(d.map==='here'?level:undefined);
 });
 function journal(host){
  const s=state(),box=document.createElement('details');box.dataset.k='stages';
  box.innerHTML='<summary>Learning path · English &amp; maths</summary>'+
   '<h3>Daily maths</h3><p>Short rounds can preview a skill before its stage is open.</p><ul>'+
   G.mathsFocus(s).map(({skill,ms})=>'<li>'+skill.title+' · '+timer(ms)+' today — '+skill.label+'</li>').join('')+'</ul>'+
   '<h3>Workbooks</h3><ul><li>Chinese workbook · '+FamilyChinese.bookPrompts()+' exercises today</li>'+Object.entries(SharkBooks.books).map(([id,b])=>
    SharkBooks.tracks(s,id).map(({current,group})=>'<li>'+b.name+' · '+safe(current.title)+' · '+
     timer(s.bookTime[group])+' today — '+safe(current.label)+'</li>').join('')).join('')+'</ul>'+
   '<p>All-time progress. Each skill needs first tries without hints on two different days. Solo tasks check taps, spelling and word order. Tracing is guided practice. Reading aloud, speech and free handwriting are optional observations; solo answers never mark those checks. A missed or helped item can be checked again another day. Time and stars do not open stages.</p>'+
   Object.entries(s.paths).map(([id,path])=>'<h3>'+G.subjects[id]+' · '+(path.complete?'Complete':'Stage '+path.current.level+' of 4')+'</h3>'+
    path.list.map(g=>'<p><b>'+g.level+'. '+g.title+(g.locked?' · locked':g.complete?' · cleared':'')+'</b></p><ul>'+
     g.items.map(x=>'<li>'+x.title+' — '+(g.locked?'later':x.clear?'cleared '+safe(s.cleared[x.via||x.id])+(x.via?' together':''):x.label+
     (x.waiting&&!x.label.includes('tomorrow')?' · check tomorrow':'')+'<br><small>'+rule(x)+'</small>'+(x.observed?'<br><small>Observed · '+s.skills[x.observed].title+': '+s.skills[x.observed].label+'</small>':''))+'</li>').join('')+'</ul>').join('')).join('')+
   '<p>Today · '+planRows(s).map(([id,[label,min]])=>label+' '+timer(s.time[id])+' / '+min+' min').join(' · ')+'</p>';
  host.prepend(box);
 }
 function refresh(){
  if(mode==='home'||mode==='practice')home();
  else if(mode==='stages'&&page==='map')map(level,true);
  else if(mode==='stages'&&page==='book')book(shelf);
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
 const header=()=>'<div class="sg-round">'+(run.guided?'<span class="sg-dots" aria-hidden="true">'+
  run.cards.map((_,i)=>'<i class="'+(i<run.at?'past':i===run.at?'now':'')+'"></i>').join('')+'</span>':run.skill.book?
   '<button data-book="'+run.skill.book+'">‹ Workbook</button>':'<button data-map="here">‹ Stages</button>')+'<span>'+
  (run.guided||run.skill.book?run.skill.title:G.subjects[subject]+' · '+level)+' · '+(run.at+1)+' / '+run.cards.length+'</span></div>';
 function activity(c){
  if(c.visualCue)return BookView.activity(c);
  if(c.retell)return '<div class="sg-book" id="sgBook">'+safe(c.face)+'</div><button id="sgRetell" class="sg-primary">Close story &amp; retell</button>';
  if(c.equation){
   return '<div class="sg-rows">'+run.cards.map((v,i)=>'<div class="'+(i===run.at?'sg-now':'')+'" '+
    (i===run.at?'aria-current="step"':'')+'>'+v.face.replace('?',i<run.at?v.answer:'<span>?</span>')+'</div>').join('')+'</div>';
  }
  if(!c.face)return '';
  if(c.passage)return '<div class="sg-book">'+safe(c.face)+'</div>';
  return '<div class="sg-face '+(c.pattern?'sg-pattern':c.face.length>8?'sg-text':'')+'">'+safe(c.face)+'</div>';
 }
 const listenBtn=label=>'<button id="sgListen" class="sg-listen">'+PokeVisuals.icon('listen')+' '+label+'</button>';
 function question(){
  if(!run||mode!=='stages')return;
  if(!adventure.beforeQuestion())return;
  stop();page='question';const {skill,cards,at}=run,c=cards[at];
  const meta=G.meta(skill,c);
  if(run.guided)meta.dailyRound=run.roundId??=adventure.tracker.sessionId+':'+Date.now();
  const ref=adventure.begin(meta);if(!ref)return map(level);
  run.ref=ref;
  const q=run.q=adventure.tracker.question();
  if(!c.adult)return soloQuestion(c,q);
  panel(header()+'<section class="sg-box sg-task"><span class="sg-tag">'+(run.practice?'Practice · ':'')+skill.title+'</span>'+
   '<h2 id="sgPrompt" tabindex="-1">'+c.prompt+'</h2>'+activity(c)+
   '<div class="sg-listening">'+listenBtn(c.parts?'Play sounds':c.listen?'Listen':'Hear question')+'</div>'+
   (c.listen||c.parts?'<details class="sg-script"><summary>'+(c.dictate||c.parts?'Show prompt · counts as help':'Grown-up: read the prompt')+'</summary>'+safe(c.listen||c.parts.join(' · '))+'</details>':'')+
   (c.write?'<div id="sgPad"></div>':'')+
   '<div id="sgFeedback" role="status"></div>'+
   '<div id="sgAdult" '+(c.retell?'hidden':'')+'><p>Grown-up check'+(c.criteria?' · '+c.criteria:'')+'</p><div class="sg-marks">'+
    '<button data-result="independent">On my own</button><button data-result="helped">With help</button><button data-result="not-yet">Not yet</button></div></div>'+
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
 // In a solo task the app, never the learner, judges the answer. A
 // wrong tile is recorded immediately, even if he later fixes the word.
 const spokenMath=text=>text.replace(/−/g,' minus ').replace(/\+/g,' plus ').replace(/=/g,' equals ').replace(/\?/g,' what ');
 function soloQuestion(c,q){
  const options=PokeSolo.choices(c),tiles=c.tiles||[c.answer],picked=[];
  const group=c.pictures?'sg-pics':c.textRows?'sg-lines':c.sentence?'sg-words':
   c.keypad||options.length>3?'sg-keys':'sg-choose';
  const letter=c.name&&PokeReadingData.LETTER_NAME[c.name];
  const instruction=letter?'Tap the letter '+letter+'.':
   c.readOptions?c.listen+' '+options.join(', or '):c.listen||
   (c.equation?spokenMath(c.face):c.pattern?'What comes next? '+c.face.replace('?','').trim().split(/\s+/).join(', '):
    c.prompt);
  const slots=c.visualCue?'<div id="wbStep" aria-live="polite"></div>':c.tiles?'<div id="sgSlots" class="'+(c.sentence?'sg-sentence':'')+'" aria-label="Your answer">'+
   tiles.map(()=>'<span></span>').join('')+'</div>':'';
  panel(header()+'<section class="sg-box sg-task sg-solo'+(c.visualCue?' wb-task':'')+'">'+
   '<h2 id="sgPrompt" tabindex="-1">'+safe(c.prompt)+'</h2>'+activity(c)+
   '<div class="sg-listening">'+listenBtn('Listen')+'<button id="sgHelp"><b aria-hidden="true">?</b> Show me</button></div>'+
   '<div id="sgFeedback" role="status"></div>'+slots+
   '<div id="sgKeys" class="'+group+'"></div></section>');
  const live=()=>trigger()&&run.q===q;
  let cued=false;
  const msg=$('sgFeedback');
  const silent=()=>{
   if(!live())return;
   if(!c.visualCue&&(c.parts||c.name||c.listen)){
    const cue=c.parts?c.parts.join(' · '):c.name?c.name.toUpperCase():c.listen;
    msg.textContent=cue;
    // A printed clue can give away an audio-only question.
    if(!q.helped)adventure.help('visual prompt instead of audio');
   }
  };
  function replay(explicit){
   if(!live())return;
   if(explicit&&!soundOn){$('soundBtn').click();return;}
   if(explicit)audio();
   stop();
   if(!soundOn){
    if(!c.visualCue&&(c.parts||c.name||c.listen)){
     $('sgListen').classList.add('sg-play-cue');
     $('sgListen').setAttribute('aria-label','Turn sound on and listen');
    }
    return;
   }
   cued=true;
   $('sgListen').classList.remove('sg-play-cue');
   $('sgListen').removeAttribute('aria-label');
   reading.stageCue(picked.length&&c.visualCue?BookView.instruction(c,picked.length):instruction,c.parts,silent);
  }
  $('sgListen').onclick=()=>replay(true);
  const buttons=options.map(value=>{
   const b=document.createElement('button');b.type='button';b.dataset.answer=value;
   if(c.pictures){
    b.setAttribute('aria-label',value);
    if(!PokeReadingArt.paint(b,value))b.textContent=value;
   }else {
    b.textContent=value;
    if(group==='sg-choose')b.classList.add(value.length<3?'sg-glyph':'sg-long');
   }
   b.onclick=()=>tap(b);
   $('sgKeys').append(b);return b;
  });
  if(c.visualCue)BookView.setup(c);
  function guide(model){
   if(!live())return;
   adventure.help(model?'model':'hint');
   const want=tiles[picked.length];
   if(c.storySum)BookView.help(c,picked,live);
   const hint=c.visualCue?BookView.hint(c,picked):c.hint;
   if(model){
    const right=buttons.find(b=>b.dataset.answer===want&&!b.disabled);
    right?.classList.add('sg-guide');
    msg.textContent=c.tiles?'Next: '+want:c.model;
    const clue=c.name?letter:c.tiles?(c.keypad||c.sentence||c.pictures?want:PokeReadingData.LETTER_NAME[want.toLowerCase()]):spokenMath(c.model);
    if(soundOn){
     stop();
     reading.stageCue(c.modelParts?'Listen. Tap the green one.':clue+'. Tap the green one.',c.modelParts);
    }
   }else{
    msg.textContent=hint||'Try again.';
    if(soundOn){
     stop();
     reading.stageCue(hint?spokenMath(hint):'Try again. '+instruction,c.parts);
    }
   }
  }
  $('sgHelp').onclick=()=>guide(true);
  function tap(b){
   if(!live()||b.disabled||b.hidden)return;
   if(!c.visualCue&&!cued&&(c.parts||c.name||c.listen)&&!q.helped){replay(true);return;}
   const val=b.dataset.answer;
   if(val!==tiles[picked.length]){
    adventure.respond([...picked,val].join(' '),false);
    sndOops();b.disabled=true;b.classList.add('sg-miss');
    guide(q.responses.length>=2||options.length===2);
    return;
   }
   picked.push(val);
   if(c.frame){b.disabled=true;b.classList.add('sg-picked');}
   if(c.tiles&&!c.visualCue){
    const slot=$('sgSlots').children[picked.length-1];
    if(!c.pictures||!PokeReadingArt.paint(slot,val))slot.textContent=val;
    slot.classList.add('filled');
    if(!c.keypad){b.disabled=true;b.classList.add('sg-picked');}
   }
   if(picked.length===tiles.length){
    adventure.respond(picked.join(' '),true);finish();return;
   }
   msg.textContent='';
   for(const key of buttons){
    key.classList.remove('sg-guide','sg-miss');
    key.disabled=key.classList.contains('sg-picked');
   }
   sndTap();
   if(c.visualCue){
    const cue=BookView.update(c,picked);
    if(soundOn&&cue)reading.stageCue(cue);
   }
  }
  run.replay=()=>replay(false);
  replay(false);
 }
 function pauseSolo(){
  if(mode==='stages'&&run?.q?.soloVersion===1)stop();
 }
 function resumeSolo(){
  if(mode==='stages'&&page==='question'&&soundOn)run?.replay?.();
 }
 $('soundBtn').addEventListener('click',()=>{if(soundOn)resumeSolo();else pauseSolo();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseSolo();});

 // One next action at each boundary. Re-read the plan before advancing
 // so another session finishing a subject can't send him back into it.
 function soloResult(c,s,good,last,message){
  const {guided,skill,q}=run,p=dayPlan(s),done=guided&&!p.remaining;
  const change=guided&&(last||p[subject]>=p[subject+'Target']);
  const cn=done&&needsChinese(),workbookNext=change&&p.kind==='hanzi';
  const label=!guided&&skill.book&&last?'Workbook':cn?'Chinese →':done?'Home':workbookNext?'Chinese workbook':change?'Next · '+G.subjects[p.skill.subject]:'Next';
  const answer=c.equation?c.face.replace('?',c.answer):c.keypad?c.tiles.join(''):c.tiles&&!c.sentence&&!c.pictures?
   c.tiles.join(''):c.answer;
  const title=cn?'English and maths done!':done?'All done for today!':good?message:'You got it!';
  const model=c.visualCue?BookView.result(c):c.pictures&&!c.tiles?'<div id="sgMatch"></div>':'';
  const line=c.solution||(c.pictures&&c.tiles?c.tiles.join(' → '):answer);
  const trace=c.trace&&!done;
  panel(header()+'<section class="sg-box sg-result sg-solo" role="status">'+
   '<div class="sg-badge" aria-hidden="true">'+(done?'★':'✓')+'</div>'+
   '<h2 tabindex="-1">'+title+'</h2>'+model+
   '<div class="sg-solution">'+safe(line)+'</div>'+
   '<button class="sg-primary" id="sgNext">'+label+(done?'': ' →')+'</button>'+
   (trace?'<button id="sgTrace">Trace '+safe(c.trace)+'</button>':'')+
   '</section>');
  if(c.frame)PokeReadingArt.paint($('wbArt'),c.art,{count:c.count});
  else if(model&&!c.visualCue)PokeReadingArt.paint($('sgMatch'),c.answer);
  const go=()=>{
   if(mode!=='stages'||page!=='result'||!run||run.q!==q||adventure.isPaused())return;
   pad?.destroy();pad=null;stop();
   if(s.day!==PokeLearning.dayKey(Date.now())){$('backBtn').click();return;}
   if(guided){
    const current=G.dailyProgress(state().time);
    if(adventure.parentDone()||change||current[subject]>=current[subject+'Target'])return nextDaily();
   }
   if(!last){run.at++;question();return;}
   if(skill.book)return book(skill.book);
   const path=s.paths[subject],next=G.recommend(s,subject);
   if(path.list[level-1].complete||next.waiting)map();else start(next.id);
  };
  $('sgNext').onclick=go;
  const confirm=c.visualCue?c.model.replace(/[.]$/,''):c.name?'The letter '+PokeReadingData.LETTER_NAME[c.name]:
   c.equation?spokenMath(answer):c.modelParts?'':c.pictures&&!c.tiles?c.answer:c.tiles?c.model:answer;
  if(soundOn)reading.stageCue(cn?'Well done, Jonah! Tap the blue arrow for Chinese.':done?'Well done, Jonah! All done for today.':
   (confirm?confirm+'. ':'')+(good?'Well done! ':'You got it! ')+(workbookNext?'Chinese workbook is next. ':change?G.subjects[p.skill.subject]+' is next. ':'')+
   'Tap the blue arrow.'+(trace?' Or trace the letter.':''),null,null,run.ref);
  if(trace&&$('sgTrace'))$('sgTrace').onclick=()=>{
   if(page!=='result'||adventure.isPaused()||run?.q!==q)return;
   stop();
   // A trace is a fresh guided activity. The spelling check above is
   // final and can never be changed by the trace or its demonstration.
   const letter=c.trace;
   const ref=adventure.begin({section:'goals',skill:skill.id,level:skill.level,range:skill.level,kind:'guidedTrace',
    teach:true,format:'trace',support:'trace-guide',task:letter,letter});
   const task=adventure.tracker.question();
   panel(header()+'<section class="sg-box sg-task sg-tracing"><h2 tabindex="-1">Trace '+letter+'</h2>'+
    '<div id="sgTraceBoard"></div><button class="sg-primary" id="sgNext">Next →</button></section>');
   const leaveTrace=()=>{
    if(mode!=='stages'||run?.q!==q||adventure.isPaused()||adventure.tracker.question()!==task)return;
    adventure.section('stages');go();
   };
   pad=PokeAlphabetTracing.create($('sgTraceBoard'),letter,{
    active:()=>adventure.tracker.question()===task&&!adventure.isPaused(),
    onInteract:()=>adventure.tracker.interact(),onDemonstrate:()=>adventure.help('stroke demo'),
    onComplete:()=>{
     if(adventure.tracker.question()!==task||adventure.isPaused())return;
     adventure.respond(letter,true);pad.destroy();pad=null;
     $('sgTraceBoard').innerHTML='<div class="sg-solution">'+letter+' ✓</div>';
     $('sgNext').onclick=go;say('Great tracing! Tap the blue arrow.',true,ref);
    }
   });
   $('sgNext').onclick=leaveTrace;
   say('Start at the green dot. Follow the arrows.',true);
  };
 }
 // The last few seconds may be earned while the answer is read aloud.
 // Update in place without replaying the voice or recording another answer.
 function updateResult(p){
  if(page!=='result'||!run?.guided||!root.querySelector('.sg-result.sg-solo'))return;
  const next=$('sgNext');
  if(p.english>=p.englishTarget&&p.maths>=p.mathsTarget){
   const label=p.remaining?'Chinese →':'Home';
   if(next.textContent===label)return;
   root.querySelector('.sg-result h2').textContent=p.remaining?'English and maths done!':'All done for today!';
   root.querySelector('.sg-badge').textContent='★';
   next.textContent=label;
   $('sgTrace')?.remove();
  }else if(p[subject]>=p[subject+'Target']){
   const label=dayPlan(state()).kind==='hanzi'?'Chinese workbook →':'Next · '+G.subjects[subject==='english'?'maths':'english']+' →';
   if(next.textContent!==label)next.textContent=label;
  }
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
  const skillWon=!wasCleared&&now.clear,stageWon=skillWon&&path.list[level-1].items.some(x=>x.id===skill.id||x.observed===skill.id)&&path.list[level-1].complete&&(!skill.solo||!s.skills[skill.solo].clear);
  if(good){run.score++;addStar(1);}
  const last=at===cards.length-1||skillWon;
  const message=stageWon?(level===4?G.subjects[subject]+' path cleared!':'Stage '+(level+1)+' is open!'):
   skillWon?'Skill cleared!':good?'Well done!':'Good practice!';
  if(!c.adult)return soloResult(c,s,good,last,message);
  const next=G.recommend(s,subject);
  const prompt=stageWon?'See my stages':next.waiting?'See my stages':path.complete?'Review my stages':'Next · '+next.title;
  panel(header()+'<section class="sg-box sg-result" role="status"><div class="sg-badge" aria-hidden="true">'+
   (stageWon?'★':good?'✓':'↻')+'</div><h2 tabindex="-1">'+message+'</h2>'+
   (c.equation?'<div class="sg-text">'+c.face.replace('?',c.answer)+'</div>':'')+
   (!good?'<p>Try this one again another day.</p>':'')+
   '<h3>'+skill.title+'</h3>'+bar(now.progress)+'<p>'+now.label+(now.waiting&&!now.label.includes('tomorrow')?' · check tomorrow':'')+'</p>'+
   (last?'<p>'+run.score+' / '+(at+1)+' on your own in this round</p>':'')+
   '<button class="sg-primary" id="sgNext">'+(last?prompt:'Next →')+'</button>'+
   (last&&!stageWon?'<button data-map="here">Back to stages</button>':'')+'</section>');
  $('sgNext').onclick=()=>{
   if(mode!=='stages'||page!=='result'||adventure.isPaused())return;
   if(s.day!==PokeLearning.dayKey(Date.now())){$('backBtn').click();return;}
   if(!last){run.at++;question();}
   else if(stageWon||path.complete||next.waiting)map();
   else start(next.id);
  };
 }
 return {leave,refresh,home,journal,pauseSolo,resumeSolo,updateResult};
}
