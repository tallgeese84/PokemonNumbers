/* Browser integration. No email credentials or child data are shipped in the repository. */
function createAdventure() {
  'use strict';
  const C=PokeLearning, $=id=>document.getElementById(id);
  const KEY='pokemath_learning_v1', SETTINGS='pokemath_learning_settings';
  let mirror=null, saveSequence=0, checkingHistory=false, recentRequest=null;
  let tracker, dirty=new Set(), savedAt=0, syncing=false, lastSync=0, syncMessage='Cloud sync is off';
  let settings={goalMinutes:12,bonusEnabled:false}, goalShown={}, breakShown={}, bonusDay=null, modal=false, loaded=false;
  const mission={enabled:false,day:null,cycle:0};
  const plans={}; let leaseId=crypto.randomUUID(), leaseOwned=true;
  const timer=document.createElement('div'); timer.id='adventureTimer'; timer.className='adventure-timer';
  timer.innerHTML='<div class="adventure-ring" id="adventureRing" role="progressbar" aria-label="Reading together" aria-valuemin="0"></div><span id="adventureState"></span>';
  $('homeProgress').append(timer);
  const pause=document.createElement('button');
  pause.id='adventurePause';pause.className='btn icon';pause.type='button';
  pause.setAttribute('aria-label','Pause practice');pause.innerHTML=PokeVisuals.icon('pause');
  document.querySelector('.topbar').append(pause);
  const missionButton=document.createElement('button');missionButton.id='startAdventure';missionButton.className='widebtn';missionButton.innerHTML=PokeVisuals.icon('read')+'<span>Let’s read</span>';missionButton.setAttribute('aria-label','Start reading with a grown-up');
  document.getElementById('missionSlot').append(missionButton);
  function dailyStatus(){
    const day=today();
    return PokeAdultReading.progress(tracker?.sessions||{},day,mission.enabled&&mission.day===day?mission.cycle:undefined);
  }
  function enableMission(){
    const p=dailyStatus();mission.enabled=true;mission.day=p.day;mission.cycle=p.cycle+(p.complete?1:0);
  }
  missionButton.onclick=async()=>{
    audio();shutUp();await ready;
    $('adultSchoolLetters').value=(settings.adultLetters||[]).join(' ');
    $('adultReadyError').textContent='';adultReady.hidden=false;modal=true;
    tracker.setBlocked(true);render();$('adultReadyStart').focus();
  };
  function routeMission(){
    if(!mission.enabled)return false;
    if(mission.day!==today()){mission.day=today();mission.cycle=PokeAdultReading.progress(tracker?.sessions||{},today()).cycle;}
    const status=dailyStatus();
    if(status.complete){celebrate();return true;}
    reading.startDailyBlock(status,()=>{if(mission.enabled)newQuestion();});return true;
  }

  const adultReady=document.createElement('div');adultReady.id='adultReady';adultReady.className='adventure-modal';adultReady.hidden=true;
  adultReady.innerHTML='<div class="adventure-dialog adult-ready-dialog" role="dialog" aria-modal="true" aria-labelledby="adultReadyTitle"><p class="adult-eyebrow">Jonah + a grown-up</p><h2 id="adultReadyTitle">Let’s learn together</h2><p>Use your tablet and stylus, or paper and pencil. Sit beside Jonah, model when needed, then let him try.</p><ol class="adult-ready-steps"><li><b>4 min</b> Remember letter names and sounds</li><li><b>3 min</b> Blend and build simple words</li><li><b>2 min</b> Write letters on the tablet</li><li><b>3 min</b> Read a few words together</li></ol><p>Listen before helping. You will mark <b>on his own</b>, <b>with help</b>, or <b>not yet</b>. Keep it short and encouraging; you can pause anytime.</p><details><summary>Match the letters taught at school</summary><label for="adultSchoolLetters">Optional: 2–6 lowercase letters, separated by spaces</label><input id="adultSchoolLetters" type="text" autocomplete="off" spellcheck="false" maxlength="30" placeholder="s a t"><small>Leave blank to review names and sounds in small sets, building toward all 26 letters. Use Hold to talk to record an answer, or just listen to him. Changes apply when a new routine starts; a saved routine keeps its letters.</small></details><p id="adultReadyError" role="status"></p><button class="btn" id="adultReadyStart">I’m here · start together</button><button class="btn secondary" id="adultReadyCancel">Come back later</button></div>';
  document.body.append(adultReady);
  $('adultReadyStart').onclick=()=>{
    const value=$('adultSchoolLetters').value.trim(),letters=PokeAdultReading.normalizeLetters(value),tokens=value.toLowerCase().split(/[\s,]+/).filter(Boolean);
    if(value&&(letters.length<2||tokens.length>6||tokens.some(g=>!letters.includes(g)))){$('adultReadyError').textContent='Enter 2–6 single letters, like s a t, or leave this blank.';return;}
    settings.adultLetters=letters;saveSettings();adultReady.hidden=true;modal=false;tracker.setBlocked(blocked());enableMission();render();newQuestion();
  };
  $('adultReadyCancel').onclick=()=>{adultReady.hidden=true;modal=false;tracker.setBlocked(blocked());render();(mode==='practice'?missionButton:$('backBtn')).focus();};
  const idle=document.createElement('div');idle.id='adventureIdle';idle.className='adventure-modal';idle.hidden=true;
  idle.innerHTML='<div class="adventure-dialog" role="dialog" aria-modal="true" aria-labelledby="idleTitle"><h2 id="idleTitle">Paused</h2><p id="idleRemaining"></p><button class="btn" id="adventureResume" aria-label="Keep playing">'+PokeVisuals.icon('play')+'<span>Play</span></button><button class="btn secondary" id="adventureRest" aria-label="Finish and go home">'+PokeVisuals.icon('home')+'<span>Home</span></button></div>';
  document.body.append(idle);
  const readingBreak=document.createElement('div');readingBreak.id='readingBreak';readingBreak.className='adventure-modal';readingBreak.hidden=true;
  readingBreak.innerHTML='<div class="adventure-dialog reading-break-dialog" role="dialog" aria-modal="true" aria-labelledby="readingBreakTitle"><div class="adventure-hero" aria-hidden="true">☁️</div><h2 id="readingBreakTitle">A good place to rest</h2><p>Sounds and words are done! Your writing and reading are saved for later today.</p><p id="breakRemaining"></p><button class="btn" id="readingBreakHome">Take a break</button><button class="btn secondary" id="readingBreakContinue">Keep reading</button></div>';
  document.body.append(readingBreak);
  const goal=document.createElement('div');goal.id='adventureGoal';goal.className='adventure-modal';goal.hidden=true;
  goal.innerHTML='<div class="adventure-dialog goal-dialog" role="dialog" aria-modal="true" aria-labelledby="goalTitle"><div class="goal-sparkles" aria-hidden="true">★</div><img class="goal-shark" src="assets/home/shark-v105.png" alt=""><h2 id="goalTitle">You did it!</h2><p id="goalMessage"></p><button class="btn" id="adventureFinish" aria-label="Go home after reading">'+PokeVisuals.icon('home')+'<span>Home</span></button><button class="btn secondary" id="adventureBonus" aria-label="Play three bonus minutes" hidden>'+PokeVisuals.icon('play')+'<span>+3 min</span></button></div>';
  document.body.append(goal);
  const dashboard=document.createElement('section');dashboard.id='learningDashboard';dashboard.className='learning-dashboard';
  dashboard.innerHTML='<h2>Learning journal</h2><p class="muted">Small steps, seen over time · New day at midnight on this device</p><p>Start today is independent: 20 minutes of maths, 10 of English and 10 of Chinese across short rounds. Practise → Reading with a grown-up is optional. That 12-minute guide counts towards English, and its observations stay separate from the solo checks.</p><div hidden><select id="goalMinutes"><option value="12">12 minutes</option></select><input id="enableBonus" type="checkbox"></div><div class="journal-controls"><label>View <select id="journalPeriod"><option value="today">Today</option><option value="yesterday">Yesterday</option><option value="week">Last 7 days</option></select></label><button class="btn" id="exportLearning">Export history</button><button class="btn" id="exportDailyReport">Save daily report</button></div><div id="journalBody"></div><p id="journalSync" class="muted"></p><p class="muted">The clock counts questions, thinking time and spoken feedback. It stops when feedback ends and pauses after 60 seconds of inactivity, during rewards, in other tabs and in parent settings. Paper work can continue during a pause; do not add extra work just to fill the timer. Adult observations are saved separately from app-choice answers.</p><hr></section>';
  document.querySelector('#parentPanel .parent-head').after(dashboard);
  const deviceStatus=document.createElement('p');
  deviceStatus.id='journalDevice';deviceStatus.className='muted';deviceStatus.setAttribute('role','status');
  $('journalSync').before(deviceStatus);
  const recovery=document.createElement('section');
  recovery.id='historyRecovery';
  recovery.innerHTML='<div class="journal-controls"><button class="btn" id="restoreHistory" type="button">Restore history</button><input id="historyFile" type="file" accept=".json,application/json,text/plain" hidden><button class="btn secondary" id="parentDay" type="button">Mark today complete</button></div><p id="daySummary" class="muted"></p><p id="recoveryMsg" role="status"></p>';
  dashboard.querySelector('h2').after(recovery);
  $('restoreHistory').onclick=()=>$('historyFile').click();
  $('historyFile').onchange=async event=>{
    const file=event.target.files[0];event.target.value='';
    if(!file)return;
    $('restoreHistory').disabled=true;
    $('recoveryMsg').textContent='Checking the history file…';
    try{
      if(file.size>24*1024*1024)throw Error('size');
      const result=await importHistory(await file.text());
      $('recoveryMsg').textContent=result.saved?
        'History restored. '+result.added.toLocaleString()+' new or updated sessions. '+(parentDone()?'Today is complete.':''):
        'History opened but could not be saved here. Keep this file and this screen open.';
    }catch(e){$('recoveryMsg').textContent='Could not restore this file. Choose a Shark Academy learning history for Jonah (.json).';}
    finally{$('restoreHistory').disabled=false;}
  };
  $('parentDay').onclick=async()=>{
    const day=today(),prev=SharkRecovery.confirmation(tracker.sessions,day);
    setParentNote({day,done:!prev?.done,source:'parent',at:Math.max(Date.now(),(prev?.at||0)+1)});
    refreshHistory();
    $('recoveryMsg').textContent=await save()?
      (parentDone()?'Today is complete. No extra minutes or scores were added.':'Parent confirmation removed. Recorded practice is unchanged.'):
      'Could not save the change on this device. Keep this page open.';
  };
  // The optional 12-minute reading checklist is under Practise.
  const path=document.createElement('ol');path.id='dailyReadingPath';path.className='daily-reading-path';path.setAttribute('aria-label','Today’s reading path');
  for(const [i,stage] of PokeAdultReading.STAGES.entries()){
    const li=document.createElement('li');li.dataset.stage=stage.id;
    li.innerHTML='<span class="daily-step-number">'+(i+1)+'</span><span><b>'+stage.label+'</b><small>About '+stage.minutes+' min</small></span><span class="daily-step-status"></span>';path.append(li);
  }
  const nextNote=document.createElement('p');nextNote.id='dailyReadingNext';nextNote.className='daily-reading-note';
  $('homeProgress').after(nextNote,path);

  const fmt=ms=>`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
  const mins=ms=>(ms/60000).toFixed(1);
  const pct=x=>x===null?'—':Math.round(x*100)+'%';
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const today=()=>C.dayKey(Date.now());
  const goalMs=()=>720000;
  const parentOpen=()=>$('parentPanel').style.display==='flex';
  // The focus round's movement break and the learn-first prompt pause the question timer too.
  const focusModal=()=>['focusBreak','focusGate','foxNap','buddyPick'].some(id=>{const e=$(id);return !!e&&!e.hidden;});
  const blocked=()=>parentOpen() || modal || !$('adventureIdle').hidden || rewardPending() || !leaseOwned || focusModal();
  function snapshot(){
    return {sessions:tracker.sessions,dirty:[...dirty],lastSync,goalShown,breakShown,bonusDay};
  }
  async function save() {
    if(!tracker)return false;
    const attempt=++saveSequence;
    // The optional Drive backup still runs if browser storage is unavailable.
    mirror?.schedule();
    try {
      const result=await SharkStorage.saveJournal(snapshot());
      if(attempt===saveSequence){
        savedAt=Date.now();
        deviceStatus.textContent=SharkStorage.damaged?'Earlier history could not be fully read. Keep this tab open and export history.':
          'Saved on this device · '+(result==='database'?'IndexedDB':'browser storage');
      }
      return true;
    } catch(e) {
      if(attempt===saveSequence)deviceStatus.textContent='Could not save the journal on this device. Keep this tab open and export history.';
      return false;
    }
  }
  function parentDone(day=today()){
    return !!SharkRecovery.confirmation(tracker?.sessions,day)?.done;
  }
  function setParentNote(note){
    const prev=SharkRecovery.confirmation(tracker.sessions,note.day);
    if(prev&&prev.at>=note.at)return;
    const prior=tracker.sessions[tracker.sessionId].learningState?.parentDays?.state||{};
    recordState('parentDays',{...prior,[note.day]:note});
  }
  function rememberChinese(){
    if(!loaded||!window.FamilyChinese)return;
    const d=today(),c=FamilyChinese.cloud().days[d];
    if(!c||(!c.ms&&!c.attempts&&!c.writes))return;
    const past=tracker.sessions[tracker.sessionId].learningState?.chineseDays?.state||{};
    recordState('chineseDays',{...past,[d]:c});
  }
  window.addEventListener('jonah:chinese',rememberChinese);
  document.addEventListener('huawen:return',rememberChinese);
  function acceptChinese(data){
    if(!window.FamilyChinese||!data)return;
    const before=FamilyChinese.remaining();
    FamilyChinese.accept(data);
    if(!loaded||before===FamilyChinese.remaining())return;
    rememberChinese();
    if(mode==='home')stages.home();
  }
  function refreshHistory(){
    base=null;
    SharkRecovery.recoverChinese(window.FamilyChinese,tracker.sessions);
    stages.refresh();render();
    if(parentOpen())journal();
  }
  async function importHistory(text){
    await ready;
    const book=SharkRecovery.parse(text);
    // Merge higher revisions only. An imported snapshot is not a queue of
    // outstanding uploads and must not replace newer data on other devices.
    const added=Object.entries(book.sessions).filter(([id,s])=>
      !tracker.sessions[id]||tracker.sessions[id].rev<s.rev).length;
    tracker.merge(book.sessions);
    if(book.chinese)window.FamilyChinese?.accept(book.chinese);
    if(book.note)setParentNote(book.note);
    refreshHistory();rememberChinese();
    const saved=await save();
    return {added,saved};
  }
  function mergeJournal(v,fromDatabase=false){
    if(!tracker)return;
    tracker.merge(v.sessions);base=null;
    SharkRecovery.recoverChinese(window.FamilyChinese,v.sessions);
    if(fromDatabase){
      for(const [id,incoming] of Object.entries(v.sessions)){
        if(tracker.sessions[id]?.rev===incoming.rev) dirty.delete(id);
      }
    }
    for(const id of v.dirty||[])dirty.add(id);
    goalShown={...goalShown,...v.goalShown};breakShown={...breakShown,...v.breakShown};
    lastSync=Math.max(lastSync,v.lastSync||0);
    if(loaded&&mode==='home')stages.home();
  }
  async function restoreJournal(raw){
    await ready;
    const data=SharkStorage.parseLegacy(raw);
    for(const [id,session] of Object.entries(data.sessions)){
      if(!tracker.sessions[id]||tracker.sessions[id].rev<session.rev)dirty.add(id);
    }
    mergeJournal(data);
    if(!await save())throw Error('Journal restoration not saved');
  }
  function saveSettings(){try{localStorage.setItem(SETTINGS,JSON.stringify(settings));}catch(e){syncMessage='Settings could not be saved on this device.';}render();}
  function updateLease() {
    if(document.hidden){leaseOwned=false;return;}
    try {
      const lease=JSON.parse(localStorage.getItem('pokemath_timer_lease')||'null');
      leaseOwned=!lease || lease.id===leaseId || Date.now()-lease.at>3500;
      if(leaseOwned)localStorage.setItem('pokemath_timer_lease',JSON.stringify({id:leaseId,at:Date.now()}));
    }catch(e){leaseOwned=true;}
  }
  function releaseLease(){try{const l=JSON.parse(localStorage.getItem('pokemath_timer_lease')||'null');if(l?.id===leaseId)localStorage.removeItem('pokemath_timer_lease');}catch(e){}}
  const ready=(async()=>{
    $('app').inert=true;
    $('todayTitle').textContent='Getting ready…';
    $('todayNext').textContent='Checking your saved work';
    $('todayTime').textContent='Checking today’s work…';
    const [data]=await Promise.all([SharkStorage.loadJournal(),window.FamilyChinese?.ready]);
    try{settings={...settings,...JSON.parse(localStorage.getItem(SETTINGS)||'{}')};}catch(e){}
    settings.goalMinutes=12;settings.bonusEnabled=false;settings.dailyReadingVersion=PokeAdultReading.VERSION;
    try{localStorage.setItem(SETTINGS,JSON.stringify(settings));}catch(e){}
    goalShown=data.goalShown || {};breakShown=data.breakShown || {};bonusDay=data.bonusDay || null;lastSync=data.lastSync || 0;
    dirty=new Set(data.dirty || []);
    tracker=new C.Tracker({id:()=>crypto.randomUUID(),sessions:data.sessions || {},onChange:sid=>dirty.add(sid)});
    // A fresh page has its own session ID. Completed events are never counted twice on upload.
    tracker.sessions[tracker.sessionId].deviceId=await deviceId();
    SharkRecovery.recoverChinese(window.FamilyChinese,tracker.sessions);
    const cfg=await getSyncCfg();
    // Local data is ready. A slow family sync must never hold the app inert.
    // Show a neutral label instead of reporting a reset during this first read.
    if(cfg&&navigator.onLine!==false&&needsHistory()){
      checkingHistory=true;
      readRecent(cfg).then(ok=>{
        checkingHistory=false;
        if(!ok)syncMessage='Some saved work could not be checked. Retry sync or restore a history file.';
        base=null;
        render();
        if(mode==='home'||mode==='practice')stages.home();
        if(parentOpen())journal();
      });
    }
    tracker.lastTick=Date.now();
    $('goalMinutes').value=String(settings.goalMinutes);$('enableBonus').checked=settings.bonusEnabled;
    SharkStorage.listen(v=>mergeJournal(v,true));
    loaded=true;updateLease();rememberChinese();render();
    if(typeof reading!=='undefined')recordState('reading',PokeReadingCore.withSessions(reading.state,tracker.sessions));
    if(typeof mathPath!=='undefined')recordState('math',PokeMathPath.withSessions(mathPath.state,tracker.sessions));
    mirror=PokeMirror.mount(()=>({sessions:tracker.sessions,settings,lastCloudSyncAt:lastSync}));
    window.JonahNightly?.mount(report=>recordState('nightlyPlan',report));
  })();
  async function deviceId(){let d=await store.get('pokemath_device');if(!d){d=crypto.randomUUID();await store.set('pokemath_device',d);}return d;}
  function plan(section, skill=section) {
    const key=section+':'+skill;
    const p=C.planFor(section,skill,tracker?.sessions || {});
    const cap=typeof capOverride!=='undefined' && capOverride[section];
    if(cap && (section!=='sub' || [5,10,20].includes(cap)))p.range=Math.min(cap,p.range);
    return plans[key]=p;
  }
  function begin(meta, pendingRef) {
    if(!loaded)return null;
    tracker.setSection(meta.section);
    const p=meta.section==='goals'?null:plans[meta.section+':'+meta.skill] || plan(meta.section,meta.skill);
    const manual=meta.section==='add' && picMode!=='auto';
    const ref=tracker.begin({...meta,level:['foundation','path','read','goals'].includes(meta.section)?(meta.level??0):p.level,manual,echo:!!meta.echo},pendingRef,meta.soloVersion===1&&soundOn);
    tracker.setBlocked(blocked());save();render();return ref;
  }
  function recordState(domain,state){if(!tracker)return;const snapshot=JSON.parse(JSON.stringify(state));const slot=tracker.sessions[tracker.sessionId];slot.learningState||={};if(JSON.stringify(slot.learningState[domain]?.state)===JSON.stringify(snapshot))return;slot.learningState[domain]={updatedAt:Date.now(),state:snapshot};tracker.changed();save();}
  // Listening is exposure, not a response or measured question time.
  function recordListening(meta){
    if(!loaded||!tracker)return;
    const at=Date.now(),id=tracker.id();
    tracker.sessions[tracker.sessionId].questions[id]={...meta,id,startedAt:at,completedAt:at,day:C.dayKey(at),activeMs:0,responses:[],helps:[],helped:false,teach:true};
    tracker.changed();save();
  }
  function playback(ref){
    return tracker?.playback(ref,started=>{
      if(!started)save();
      render();
    });
  }
  function respond(value,correct) {if(!loaded)return;tracker.answer(value,correct);save();render();}
  function help(kind){tracker?.help(kind);save();}
  function observe(outcome){if(!loaded)return null;const result=tracker.observe(outcome);save();render();return result;}
  function section(name){base=null;if(['home','practice','games','team','cards','badges'].includes(name))mission.enabled=false;tracker?.setSection(name);save();render();}
  function celebrate() {
    if(modal || !mission.enabled || !dailyStatus().complete || tracker.current || blocked() || !speechIdle())return false;
    const key=today()+':adult92:'+dailyStatus().cycle;if(goalShown[key])return false;
    goalShown[key]=true;modal=true;save();
    $('goalTitle').textContent='Reading together done!';
    $('goalMessage').textContent=clockLabel(clockProgress());
    $('adventureBonus').hidden=true;
    goal.hidden=false;tracker.setBlocked(true);$('adventureFinish').focus();
    sndGood();say('Amazing effort, '+(childName || 'Jonah')+'! You kept thinking and trying. You completed today’s reading!');
    for(let i=0;i<4;i++)setTimeout(()=>burst([innerWidth*(0.2+i*0.2),innerHeight*0.35],15),i*160);
    return true;
  }
  function offerReadingBreak(){
    const status=dailyStatus(),key=today()+':adult92:'+status.cycle;
    if(!mission.enabled||!PokeAdultReading.sitting(status).breakReady||breakShown[key]||tracker.current||blocked()||!speechIdle())return false;
    breakShown[key]=true;modal=true;readingBreak.hidden=false;tracker.setBlocked(true);save();render();$('readingBreakHome').focus();
    say('Sounds and words are done. Take a break, or keep reading. Your next part is saved.');return true;
  }
  function beforeQuestion(){if(!loaded||modal)return false;if(mission.enabled&&dailyStatus().complete){celebrate();return false;}if(offerReadingBreak())return false;return true;}
  function refreshPause(){
    tracker?.setBlocked(blocked());
    if(loaded)render();
  }
  function render() {
    $('app').inert=parentOpen() || modal || !idle.hidden;
    const dp=dailyStatus(),ms=dp.creditedMs,target=goalMs();
    const sitting=PokeAdultReading.sitting(dp);
    const label=dp.complete?'Read together again':sitting.part===2?'Finish reading together':dp.ms>0?'Keep reading together':'Read with a grown-up';
    missionButton.querySelector('span').textContent=label;
    missionButton.setAttribute('aria-label',dp.complete?'Read with a grown-up again':dp.ms>0?'Continue reading with a grown-up':'Start reading with a grown-up');
    nextNote.textContent=dp.complete?'Today’s session together is done. Come back tomorrow, or practise together again.':(sitting.part===1?'Grown-up + Jonah. First sitting: letter names, sounds and words.':'Second sitting: writing and reading together.')+' Next: '+dp.stage.label+' · '+(sitting.remainingMs?'about '+Math.ceil(sitting.remainingMs/60000)+' min of reading left.':'finish the last task.');
    for(const [i,li] of [...path.children].entries()){
      const stage=dp.stages[i];li.classList.toggle('complete',stage.complete);li.classList.toggle('current',dp.index===i);
      li.querySelector('.daily-step-status').textContent=stage.complete?'✓':dp.index===i?'Next':'';
      li.querySelector('small').textContent=stage.complete?'Done':stage.ms>=stage.target?'Finish this part together':'About '+Math.ceil((stage.target-stage.ms)/60000)+' min left';
      if(dp.index===i)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
    }

    $('adventureRing').style.setProperty('--progress',Math.min(100,ms/target*100)+'%');
    $('adventureRing').setAttribute('aria-valuenow',Math.floor(ms/1000));$('adventureRing').setAttribute('aria-valuemax',target/1000);
    $('adventureRing').setAttribute('aria-valuetext',fmt(ms)+' of '+fmt(target));
    $('adventureState').textContent=dp.complete?'Reading together done!':'Reading guide · '+fmt(ms)+' / '+fmt(target);
    pause.disabled=!tracker?.timedQuestion();
    if(loaded)paintClock(clockProgress());
  }

  const clock=$('todayProgress'),meter=$('todayMeter');
  const clockLabel=p=>p.remaining?fmt(Math.ceil(p.remaining/1000)*1000)+' left today':'All done for today!';
  // The tracker already knows when the tab, focus round or question is paused.
  // Only recompute the underlying totals when the day, question, or history
  // changes. On live ticks add just this question's new active milliseconds.
  let base=null,calendar={day:today(),zone:C.ZONE};
  function clockProgress(){
    const day=today(),zone=C.ZONE,q=tracker.timedQuestion(),active=PokeStages.activeToday(q,day);
    if(!base||base.day!==day||base.zone!==zone||base.q!==q||base.kind!==q?.kind){
      base={day,zone,q,kind:q?.kind,time:PokeStages.practiceTime(tracker.sessions,day),active};
    }
    const time={...base.time},area=q&&PokeStages.bucket(q);
    if(area)time[area]+=active-base.active;
    return PokeStages.dailyProgress(time);
  }
  function paintClock(p){
    const hw=window.FamilyChinese;
    if(hw){const left=hw.remaining();p={...p,total:p.total+hw.target,ms:p.ms+hw.target-left,remaining:p.remaining+left};hw.repaint();}
    const confirmed=parentDone();
    if(confirmed)p={...p,remaining:0};
    const done=!p.remaining,label=clockLabel(p);
    const text=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
    const subject=(id,value,target)=>{
      const full=value>=target;
      $(id).parentElement.classList.toggle('met',full);
      text($(id),confirmed&&!full?'✓':Math.floor(value/60000)+'/'+target/60000+' min'+(full?' ✓':''));
    };
    subject('englishTime',p.english,p.englishTarget);
    subject('mathsTime',p.maths,p.mathsTarget);
    if(confirmed){
      for(const id of ['englishTime','mathsTime','chineseTime'])$(id).parentElement.classList.add('met');
      if(!hw?.completed())text($('chineseTime'),'✓');
    }
    text($('todayTime'),checkingHistory&&!done&&!p.ms&&mode==='home'?'Checking time…':label);
    clock.classList.toggle('day-complete',done);
    meter.style.setProperty('--earned',100*(done?p.total:p.ms)/p.total+'%');
    meter.setAttribute('aria-valuenow',Math.floor((done?p.total:p.ms)/1000));
    meter.setAttribute('aria-valuemax',p.total/1000);
    meter.setAttribute('aria-valuetext',confirmed?'Complete · confirmed by a grown-up':label);
    const q=tracker?.timedQuestion(),area=q&&PokeStages.bucket(q);
    const finished=area==='maths'?p.maths===p.mathsTarget:area&&p.english===p.englishTarget;
    const hint=done?'All done for today!':!leaseOwned&&area?'Paused · another tab is active':
      finished&&p.english===p.englishTarget&&p.maths===p.mathsTarget?'Chinese next':finished?(area==='maths'?'Maths done · English next':'English done · Maths next'):'';
    text($('dayNotice'),hint);
    if(mode==='stages')stages.updateResult(p);
    if($('focusRemaining')&&!$('focusBreak').hidden)text($('focusRemaining'),label);
    if(!idle.hidden)text($('idleRemaining'),label);
    if(!readingBreak.hidden)text($('breakRemaining'),label);
    if(!goal.hidden)text($('goalMessage'),label);
  }
  const journalOpen={};   // which journal sections are open; the long daily report starts closed
  function journal() {
    if(!loaded)return;
    const day=$('journalPeriod').value==='yesterday'?C.shiftDay(today(),-1):today(),weekly=$('journalPeriod').value==='week';
    const from=weekly?C.shiftDay(day,-6):day;
    const s=C.summarize(tracker.sessions,from,day);
    const week=C.summarize(tracker.sessions,C.shiftDay(day,-6),day), prev=C.summarize(tracker.sessions,C.shiftDay(day,-13),C.shiftDay(day,-7));
    const priorDays=C.summarize(tracker.sessions,C.shiftDay(day,-7),C.shiftDay(day,-1));
    const g=PokeAdultReading.guidance(tracker.sessions,day), comparisons=C.comparisons(week,prev);
    const days=Array.from({length:7},(_,i)=>{const date=C.shiftDay(day,i-6);return {date,ms:C.summarize(tracker.sessions,date,date).practiceMs};});
    const progress=clockProgress();
    const confirmed=parentDone(),chinese=window.FamilyChinese;
    $('parentDay').textContent=confirmed?'Undo confirmation':'Mark today complete';
    $('daySummary').textContent=(confirmed?'Today was confirmed by a grown-up. ':'')+
      'Recorded today · English '+fmt(progress.english)+' · Maths '+fmt(progress.maths)+
      (chinese?' · Chinese '+fmt(chinese.target-chinese.remaining()):'')+
      '. A parent confirmation changes today’s checklist only. It adds no practice time, answers or skill credit.';
    const chartMax=Math.max(progress.total,...days.map(d=>d.ms),1);
    const bars=days.map(d=>{const label=new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'UTC'}).format(new Date(d.date+'T12:00:00Z'));return `<div class="journal-day${d.date===day?' today':''}" aria-label="${d.date}: ${mins(d.ms)} active minutes"><b>${mins(d.ms)}</b><div class="bar-track" aria-hidden="true"><span class="bar-fill" style="height:${d.ms/chartMax*100}%"></span></div><span>${d.date===day?'Today':label}</span></div>`;}).join('');
    const chart=`<div class="journal-chart"><header><strong>Last 7 days</strong><span>Active minutes per day</span></header><div class="journal-week">${bars}</div></div>`;
    const rows=Object.entries(s.sections).map(([key,ms])=>`<div class="journal-bar"><span>${esc(C.LABELS[key] || key)}</span><meter min="0" max="${Math.max(s.practiceMs,1)}" value="${ms}"></meter><b>${mins(ms)} min</b></div>`).join('');
    const adultChecks=C.allQuestions(tracker.sessions).filter(q=>q.observer==='grown-up'&&q.adultOutcome&&q.day>=from&&q.day<=day);
    const adultRows=[['Letter names',q=>q.kind==='adultLetterRecall'&&q.letterSkill==='name'],['Letter sounds',q=>q.kind==='adultSound'||(q.kind==='adultLetterRecall'&&q.letterSkill==='sound')],['Blending',q=>q.kind==='adultBlend'],['Copying letters',q=>q.writingMode==='copy'],['Writing from memory',q=>q.writingMode==='memory'],['Reading aloud',q=>q.kind==='adultRead']].map(([label,matches])=>{const qs=adultChecks.filter(matches);return '<tr><td>'+label+'</td>'+['independent','helped','not-yet'].map(outcome=>'<td>'+qs.filter(q=>q.adultOutcome===outcome).length+'</td>').join('')+'</tr>';}).join('');
    const adultSummary='<h3>What you observed together</h3><p>For the selected dates. These observations are separate from app-choice accuracy; copying and writing from memory are different skills.</p><div class="journal-table"><table><thead><tr><th>Practice</th><th>On his own</th><th>With help</th><th>Not yet</th></tr></thead><tbody>'+adultRows+'</tbody></table></div>';
    const groups=Object.values(s.groups).map(x=>`<tr><td>${esc(C.LABELS[x.section])}<small>${esc(x.skill)} · ${x.section==='goals'?'stage ':'≤'}${esc(x.range)} · ${esc(x.support)} · ${esc(x.format)}</small></td><td>${x.independent}/${x.n}<small>${pct(x.accuracy)}</small></td><td>${x.helped}</td><td>${x.medianMs===null?'—':(x.medianMs/1000).toFixed(1)+'s'}</td></tr>`).join('');
    const trends=comparisons.map(x=>`<li>${esc(C.LABELS[x.section])} · ${esc(x.skill)} · ${x.section==='goals'?'stage ':'≤'}${esc(x.range)} · ${esc(x.support)} · ${esc(x.format)}: ${x.accuracyChange===null?'Too little data (need ≥5 attempts in each week)':(x.accuracyChange>=0?'+':'')+Math.round(x.accuracyChange*100)+' percentage points'}; n=${x.n} / ${x.previousN}.${x.timeChange===null?'':' Typical independent response '+(x.timeChange>=0?'+':'')+(x.timeChange/1000).toFixed(1)+'s.'}</li>`).join('');
    const changes=[...new Set(C.allQuestions(tracker.sessions).map(q=>q.section+':'+q.skill))].filter(key=>!key.startsWith('goals:')).flatMap(key=>{const [section,skill]=key.split(':');return (section==='foundation'?PokeFoundations.plan(skill,tracker.sessions):C.planFor(section,skill,tracker.sessions)).changes.map(c=>({...c,section,skill}));}).filter(c=>C.dayKey(c.at)>=from && C.dayKey(c.at)<=day);
    // Rebuilding must not undo what the grown-up opened or closed, or jump the page.
    const box=$('parentPanel').querySelector('.ppbox'),scroll=box?box.scrollTop:0;
    $('journalBody').querySelectorAll('details[data-k]').forEach(d=>{journalOpen[d.dataset.k]=d.open;});
    $('journalBody').innerHTML=`<p>Today · English <strong>${fmt(progress.english)} / ${fmt(progress.englishTarget)}</strong> · Maths <strong>${fmt(progress.maths)} / ${fmt(progress.mathsTarget)}</strong></p><div class="journal-stats"><div><b>${mins(s.practiceMs)}</b><span>active minutes</span></div><div><b>${s.attempted}</b><span>questions attempted</span></div><div><b>${pct(s.accuracy)}</b><span>app-choice accuracy</span></div></div><p>${s.completed} completed · ${s.teaching} teaching steps · ${s.helped} helped · ${s.started-s.completed} unfinished. Foreground: ${mins(s.foregroundMs)} min; collection: ${mins(s.collectionMs)} min.</p><p class="muted">Previous 7 days: ${(priorDays.practiceMs/60000/7).toFixed(1)} active min/day, ${pct(priorDays.accuracy)} independent (${priorDays.attempted} attempts). Unsynced activity may be missing.</p>${adultSummary}${chart}<h3>Where the time went</h3>${rows || '<p>No active practice recorded in this period.</p>'}<div class="journal-table"><table><thead><tr><th>Skill and task</th><th>Independent</th><th>Help</th><th>Median response</th></tr></thead><tbody>${groups}</tbody></table></div><p class="muted">Independent = correct first response with no extra help. Built-in pictures, beads and number-line support are shown above and are compared separately. App tracing records guided completion. Free writing is observed by the grown-up and is shown separately above.</p><h3>Last 7 days vs previous 7</h3><ul>${trends || '<li>Too little data for a comparison yet.</li>'}</ul><p>Later-day checks: ${s.retention.independent}/${s.retention.checked} independent. Matched early/late sessions: ${s.fatigue.sessions}${s.fatigue.sessions?', '+pct(s.fatigue.early)+' → '+pct(s.fatigue.late):''}.</p><h3>Difficulty changes</h3><ul>${changes.map(c=>`<li>${esc(C.LABELS[c.section])} (${esc(c.skill)}): step ${c.from+1} → ${c.to+1}. ${esc(c.reason)}.</li>`).join('') || '<li>No confirmed changes in this period.</li>'}</ul><div class="journal-next"><h3>Next practice</h3><p>${esc(g.focus)}</p><p>${esc(g.duration)}</p><p><b>With real objects:</b> ${esc(g.offline)}</p></div><details><summary>Recent first-response mistakes</summary><ul>${s.mistakes.slice(-10).map(m=>`<li>${esc(C.LABELS[m.section])} (${esc(m.skill)}, ${esc(m.format)}): ${m.task?esc(m.task):[m.a,m.b].join(', ')}; answered ${esc(m.first)}, expected ${m.expected}.</li>`).join('') || '<li>None recorded.</li>'}</ul></details>`;
    stages.journal($('journalBody'));
    const report=document.createElement('details');report.dataset.k='report';const title=document.createElement('summary');title.textContent='Daily progress report · '+day;const body=document.createElement('div');body.className='daily-report';report.append(title,body);
    // The long text report is only built when someone opens it.
    const fill=()=>{if(report.open&&!body.textContent)body.textContent=(PokeStages.report(tracker.sessions,day)+'\n\n'+PokeAdultReading.report(tracker.sessions,day)+'\n\nEarlier app routine:\n'+PokeReadingDaily.report(tracker.sessions,day)+'\n\n'+PokeFoundations.dailyReport(tracker.sessions,day,lastSync,dirty.size>0)+'\n\n'+PokeReadingCore.report(tracker.sessions,PokeReadingCore.withSessions(reading.state,tracker.sessions),day)+'\n\n'+PokeMathPath.report(tracker.sessions,PokeMathPath.withSessions(mathPath.state,tracker.sessions),day));};report.addEventListener('toggle',fill);$('journalBody').prepend(report);
    $('journalBody').querySelectorAll('details[data-k]').forEach(d=>{d.open=!!journalOpen[d.dataset.k];d.addEventListener('toggle',()=>{journalOpen[d.dataset.k]=d.open;});});fill();
    if(box)box.scrollTop=scroll;
    $('journalSync').textContent=syncMessage+(lastSync?' · last confirmed upload '+new Date(lastSync).toLocaleString('en-US',{timeZone:C.ZONE}):'')+ (dirty.size?' · local changes waiting to sync':'');
  }
  function needsHistory(){
    if(parentDone())return false;
    const p=PokeStages.dailyProgress(PokeStages.practiceTime(tracker.sessions,today()));
    return !p.ms||(!p.remaining&&window.FamilyChinese?.remaining());
  }
  function readRecent(cfg){
    if(!recentRequest)recentRequest=fetchRecent(cfg).finally(()=>{recentRequest=null;});
    return recentRequest;
  }
  async function fetchRecent(cfg){
    try{
      const pending=await SharkRecovery.recent(cfg);
      tracker.merge(pending.sessions);base=null;
      acceptChinese(pending.chinese);
      SharkRecovery.recoverChinese(window.FamilyChinese,pending.sessions);
      if(loaded){rememberChinese();save();}
      return !pending.unavailable;
    }catch(_){return false;}
  }
  async function sync(cfg) {
    if(syncing || !loaded || !cfg)return;syncing=true;save();let changedRemote=false;
    try {
      const root=cfg.url.replace(/\/+$/,'')+'/fam/'+encodeURIComponent(cfg.code)+'/pokemathAnalytics';
      const upload={};const revisions={};
      for(const id of dirty)if(tracker.sessions[id]){upload['sessions/'+id]=structuredClone(tracker.sessions[id]);revisions[id]=tracker.sessions[id].rev;}
      upload['devices/'+await deviceId()]={lastSeenAt:Date.now(),build:129,zone:C.ZONE,sessionId:tracker.sessionId};
      const r=await fetch(root+'.json',{method:'PATCH',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(upload),signal:AbortSignal.timeout(15000)});
      if(!r.ok)throw new Error('upload');
      for(const [id,rev] of Object.entries(revisions))if(tracker.sessions[id]?.rev===rev)dirty.delete(id);
      lastSync=Date.now();save();
      const params=new URLSearchParams({orderBy:JSON.stringify('$key'),startAt:JSON.stringify(String(Date.now()-90*86400000))});
      const read=await fetch(root+'/sessions.json?'+params,{cache:'no-store',signal:AbortSignal.timeout(15000)});
      if(!read.ok)throw new Error('download');
      const before=JSON.stringify(Object.entries(tracker.sessions).map(([id,x])=>[id,x.rev]));tracker.merge(await read.json());base=null;SharkRecovery.recoverChinese(window.FamilyChinese,tracker.sessions);changedRemote=before!==JSON.stringify(Object.entries(tracker.sessions).map(([id,x])=>[id,x.rev]));syncMessage='Learning history synced';save();
    }catch(e){
      syncMessage='Learning history not fully synced. Check the connection and Firebase family rules.';
      if(navigator.onLine!==false&&needsHistory()){
        const before=Object.values(tracker.sessions).map(s=>s.rev).join(',');
        await readRecent(cfg);
        changedRemote=before!==Object.values(tracker.sessions).map(s=>s.rev).join(',');
      }
    }
    finally{syncing=false;render();if(changedRemote)stages.refresh();if(parentOpen()){if(changedRemote)journal();else $('journalSync').textContent=syncMessage+(lastSync?' · last confirmed upload '+new Date(lastSync).toLocaleString('en-US',{timeZone:C.ZONE}):'')+(dirty.size?' · local changes waiting to sync':'');}}
  }
  pause.onclick=()=>{stages.pauseSolo();tracker.tick();tracker.idle=true;idle.hidden=false;tracker.setBlocked(true);$('adventureResume').focus();render();};
  $('adventureResume').onclick=()=>{idle.hidden=true;tracker.resume();tracker.setBlocked(blocked());render();stages.resumeSolo();};
  function home(){modal=false;goal.hidden=true;idle.hidden=true;readingBreak.hidden=true;shutUp();reading.leave();if(typeof mathPath!=='undefined')mathPath.leave();if(typeof fox!=='undefined')fox.leave();stopZap();stopRace();lnStopLoop();abStopLoop();stopHide();mode='home';show('home');renderBuddyHome();tracker?.setBlocked(false);save();}
  $('adventureRest').onclick=home;$('adventureFinish').onclick=home;
  $('readingBreakHome').onclick=home;
  $('readingBreakContinue').onclick=()=>{shutUp();readingBreak.hidden=true;modal=false;tracker.resume();tracker.setBlocked(blocked());save();render();};
  $('adventureBonus').onclick=()=>{bonusDay=today();modal=false;goal.hidden=true;tracker.resume();tracker.setBlocked(false);save();render();};
  $('goalMinutes').onchange=()=>{settings.goalMinutes=Number($('goalMinutes').value);saveSettings();};
  $('enableBonus').onchange=()=>{settings.bonusEnabled=$('enableBonus').checked;saveSettings();};
  $('journalPeriod').onchange=journal;
  $('exportDailyReport').onclick=()=>{const day=$('journalPeriod').value==='yesterday'?C.shiftDay(today(),-1):today();const blob=new Blob([(PokeStages.report(tracker.sessions,day)+'\n\n'+PokeAdultReading.report(tracker.sessions,day)+'\n\nEarlier app routine:\n'+PokeReadingDaily.report(tracker.sessions,day)+'\n\n'+PokeFoundations.dailyReport(tracker.sessions,day,lastSync,dirty.size>0)+'\n\n'+PokeReadingCore.report(tracker.sessions,PokeReadingCore.withSessions(reading.state,tracker.sessions),day)+'\n\n'+PokeMathPath.report(tracker.sessions,PokeMathPath.withSessions(mathPath.state,tracker.sessions),day))],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='jonah-daily-report-'+day+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
  $('exportLearning').onclick=()=>{save();const blob=new Blob([JSON.stringify({...PokeMirror.backup({sessions:tracker.sessions,settings,lastCloudSyncAt:lastSync})},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='pokemath-learning-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
  document.addEventListener('pointerdown',ev=>{if(!blocked() && ev.target.closest('.screen.on'))tracker?.interact();},true);
  document.addEventListener('pointermove',ev=>{if(ev.buttons && !blocked() && ev.target.closest('canvas'))tracker?.interact();},true);
  document.addEventListener('keydown',ev=>{if(!blocked() && ev.target.closest('.screen.on'))tracker?.interact();},true);
  document.addEventListener('visibilitychange',()=>{tracker?.setVisible(!document.hidden);if(document.hidden){releaseLease();save();}else{updateLease();refreshPause();if(loaded&&mode==='home')stages.home();getSyncCfg().then(sync);}});
  window.addEventListener('pagehide',()=>{tracker?.setVisible(false);releaseLease();save();});
  window.addEventListener('pageshow',ev=>{if(ev.persisted&&!document.hidden){tracker?.setVisible(true);updateLease();refreshPause();if(loaded&&mode==='home')stages.home();}});
  window.addEventListener('online',()=>getSyncCfg().then(sync));
  // Older tabs still publish full snapshots. Current tabs exchange only changed IDs.
  window.addEventListener('storage',ev=>{
    if(ev.key===KEY && ev.newValue){try{mergeJournal(JSON.parse(ev.newValue));}catch(e){}}
  });
  setInterval(()=>{
    if(!loaded)return;updateLease();tracker.setBlocked(blocked());tracker.tick();
    const zone=C.ZONE;
    if(!document.hidden && (calendar.day!==today()||calendar.zone!==zone)){
      calendar={day:today(),zone};
      base=null;
      stages.refresh();
      if(parentOpen())journal();
      window.JonahNightly?.refresh();
    }
    if(tracker.idle && tracker.current && !document.hidden && !blocked()){stages.pauseSolo();idle.hidden=false;tracker.setBlocked(true);$('adventureResume').focus();}
    celebrate();render();if(Date.now()-savedAt>=5000)save();
  },1000);
  setInterval(()=>getSyncCfg().then(sync),30000);
  return {ready,snapshot,restoreJournal,get checkingHistory(){return checkingHistory;},parentDone,acceptChinese,dailyStatus,refreshPause,paintClock,plan,begin,playback,respond,observe,get adultLetters(){return settings.adultLetters||[];},recordState,recordListening,help,section,routeMission,cancelMission:()=>{mission.enabled=false;},beforeQuestion,render,journal,sync,get tracker(){return tracker;},isPaused:()=>blocked() || tracker?.idle || document.hidden};
}
