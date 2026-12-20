/* Real app DOM integration with a synthetic learner and no external traffic. */
const {JSDOM,VirtualConsole,requestInterceptor}=require('jsdom'),assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const C=require('../learning-core.js');
let now=Date.parse('2026-10-11T15:00:00Z');const day=C.dayKey(now);
const question=(stage,id,ms)=>({id,section:'read',skill:stage,kind:'hunt',item:'g:s',route:1,range:1,day,dailyVersion:1,dailyDay:day,dailyCycle:0,dailyStage:stage,startedAt:now-600000+Number(id),completedAt:now-599000+Number(id),activeMs:ms,activeByDay:{[day]:ms},responses:[{correct:true}],teach:false,helped:false});
const old={id:'sittings-synthetic',rev:1,days:{},questions:{1:question('sounds','1',120000),2:question('sounds','2',0),3:question('words','3',239000),4:question('words','4',0)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){const start=Date.now();while(Date.now()-start<10000){if(fn())return;await sleep(20);}throw Error('Timeout: '+label);}
(async()=>{
 const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{const url=req.url.split('?')[0],file=path.resolve(root,'.'+decodeURIComponent(url==='/'?'/index.html':url));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':'text/css');fs.createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const BASE=`http://127.0.0.1:${server.address().port}/`;
 const errors=[];let saved;
 async function load(){
  const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Not implemented|getContext|scrollTo|HTMLMediaElement/.test(e.message))errors.push(e.message);});
  const dom=await JSDOM.fromURL(BASE,{runScripts:'dangerously',resources:{interceptors:[requestInterceptor(request=>request.url.startsWith(BASE)?undefined:new Response('',{status:403}))]},pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
   w.Date.now=()=>now;w.TextEncoder=TextEncoder;w.AbortController=AbortController;w.AbortSignal=AbortSignal;
   const ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):()=>{},set:()=>true});w.HTMLCanvasElement.prototype.getContext=()=>ctx;
   w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.scrollTo=()=>{};w.confirm=()=>true;w.alert=()=>{};
   for(const [k,v] of Object.entries(saved||{pokemath_learning_v1:JSON.stringify({sessions:{[old.id]:old}}),cubs_caught:'25,151,382',cubs_pbuddy:'151',cubs_shiny:'151',cubs_sound:'off',pokemath_focus_settings:JSON.stringify({firstThen:false,v:2})}))w.localStorage.setItem(k,v);
   w.fetch=async(u,o)=>{if(!String(new URL(u,BASE)).startsWith(BASE))throw Error('External requests disabled in test');return fetch(new URL(u,BASE),o);};
  }});
  await until(()=>dom.window.eval('typeof adventure!=="undefined"'),'app boot');await dom.window.eval('adventure.ready');await until(()=>dom.window.eval('collectionReady'),'collection');return dom;
 }
 let dom=await load(),w=dom.window,d=w.document,$=id=>d.getElementById(id),click=el=>{assert(el,'button exists');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 // "Learn first, then play" (on by default since v101) has its own coverage; this flow opens the games directly.
 // Rewards have their own regression coverage; keep the collection fixed while checking saved data across reloads.
 w.eval('addStar=()=>{}');
 const practise=()=>{click($('practiceBtn'));assert($('scr-practice').classList.contains('on'));assert.equal(w.eval('adventure.tracker.current'),null);};
 // Every lesson is one tap from Practise; browsing must not start the clock.
 const timeLeft=()=>$('todayTime').textContent;
 const advance=ms=>{now+=ms;w.eval('adventure.tracker.tick();adventure.render()');};
 assert.equal(timeLeft(),'34:01 left today');
 const mathStartStatus=w.eval('JSON.stringify(adventure.dailyStatus())');
 for(const [id,go] of [['homeCountBtn','count'],['homeAddBtn','add'],['homeSubBtn','sub']]){
  practise();const button=$(id);assert.equal(button.closest('.screen').id,'scr-practice');
  assert.equal(button.hidden,false);assert.notEqual(w.getComputedStyle(button).display,'none');
  click(button);await until(()=>w.eval('adventure.tracker.question()')?.section===go,'direct '+go+' lesson');
  assert.equal(w.eval('mode'),go);assert($('scr-quiz').classList.contains('on'));
  assert.notEqual($('parentPanel').style.display,'flex');assert($('adultReady').hidden);
  assert($('qtext').textContent.trim(),'original lesson prompt is rendered');
  const expected=w.eval('adventure.tracker.question().expected');
  assert([...d.querySelectorAll('#pad button')].some(b=>Number(b.textContent)===expected),'original answer pad includes the answer');
  if(go==='sub'){
    advance(3000);assert.equal(timeLeft(),'33:58 left today');
    const rows=()=>[...d.querySelectorAll('#bubbles .sub-row')];
    const tap=n=>click([...d.querySelectorAll('#pad button')].find(b=>b.textContent===String(n)));
    const a=w.eval('q.a'),b=w.eval('q.b');
    assert.equal(rows().length,4);assert.equal(rows()[0].textContent,a+'−'+b+'=?');
    const id=w.eval('adventure.tracker.question().id');
    const wrong=expected===0 ? 1 : 0;
    tap(wrong);
    assert.equal($('quizSpeech').textContent,b+' + ? = '+a);
    assert(!$('bubbles').querySelector('img,.obj,.tenframe,button'));
    click($('backBtn'));click(button);
    assert.equal(w.eval('adventure.tracker.question().id'),id);
    assert.equal($('quizSpeech').textContent,b+' + ? = '+a);
    tap(wrong);
    assert.equal($('quizSpeech').textContent,b+' + '+expected+' = '+a);
    assert(!$('bubbles').querySelector('img,.obj,.tenframe,button'));
    await until(()=>!$('pad').classList.contains('locked'),'retry');
    const task=w.eval('adventure.tracker.question()');
    tap(expected);
    assert.equal(C.independent(task),false);assert.equal(task.helped,true);
    await until(()=>w.eval('adventure.tracker.question()')?.kind==='subtractionRow','row two');
    assert.equal(rows()[0].lastChild.textContent,String(expected));
    assert.equal(rows()[1].getAttribute('aria-current'),'step');
    const next=w.eval('adventure.tracker.question()');
    tap(next.expected);assert(C.independent(next));
  }
  click($('backBtn'));assert.equal(w.eval('mode'),'home');
 }
 // An unfinished sheet with a two-digit answer also covers zero, editing,
 // keyboard input, accidental double submits and the break between rounds.
 w.eval("savePending('sub',{a:20,b:7,n:13,x:20,index:0,rows:[{a:20,b:7},{a:10,b:10},{a:15,b:6},{a:12,b:4}]})");
 practise();click($('homeSubBtn'));
 const press=key=>d.body.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true}));
 const keypad=label=>click($('pad').querySelector('[aria-label="'+label+'"]'));
 keypad('1');keypad('2');keypad('Erase a digit');keypad('3');
 assert.equal(w.eval('adventure.tracker.question().responses.length'),0);
 keypad('Check answer');keypad('Check answer');
 await until(()=>w.eval('adventure.tracker.question()')?.expected===0,'zero row');
 assert.equal(d.querySelectorAll('.sub-row.solved').length,1);
 for(const n of [0,9,8]){
   assert.equal(w.eval('adventure.tracker.question().expected'),n);
   press(String(n));press('Enter');
   if(n!==8)await until(()=>w.eval('adventure.tracker.question()'),'new row after keypress');
 }
 assert.equal(d.querySelectorAll('.sub-row.solved').length,4);
 await until(()=>!$('focusBreak').hidden && w.eval('adventure.tracker.question()'),'next sheet prepared behind the break');
 const beforeBreak=timeLeft();assert.equal($('focusRemaining').textContent,beforeBreak);advance(4000);assert.equal(timeLeft(),beforeBreak,'movement breaks pause an already prepared question');
 press('1');assert.equal(w.eval('adventure.tracker.question().responses.length'),0);
 click($('focusDone'));assert.equal(w.eval('mode'),'home');
 practise();click($('homeMathWriteBtn'));assert.equal(w.eval('mode'),'trace');assert($('traceCanvas'));click($('backBtn'));
 practise();click($('homeMathPathBtn'));assert.equal(w.eval('mode'),'path');assert(d.querySelector('.mp-gyms'));click($('backBtn'));
 practise();click($('gamesBtn'));click($('gamesNext'));click($('backBtn'));
 for(const id of ['homeCountBtn','homeAddBtn','homeSubBtn']){assert.equal($(id).hidden,false);assert.notEqual(w.getComputedStyle($(id)).display,'none');}
 assert.equal(w.eval('JSON.stringify(adventure.dailyStatus())'),mathStartStatus,'maths does not complete or change reading stages');
 assert.equal(w.localStorage.getItem('cubs_caught'),'25,151,382');
 assert.equal(w.localStorage.getItem('cubs_pbuddy'),'151');
 assert.equal(w.localStorage.getItem('cubs_shiny'),'151');
 assert.equal(w.eval('adventure.tracker.sessions["sittings-synthetic"].rev'),old.rev);
 console.log('Direct counting, addition, subtraction, number writing and maths path verified; saved reading and rewards retained.');
 const start=async()=>{practise();$('togetherProgress').open=true;click($('startAdventure'));await until(()=>!$('adultReady').hidden,'adult preparation');assert.equal(w.eval('adventure.tracker.current'),null);click($('adultReadyStart'));await until(()=>w.eval('adventure.tracker.question()')?.observer==='grown-up','adult task');};
 const observe=async(outcome='independent')=>{const id=w.eval('adventure.tracker.question().id');click(d.querySelector('[data-outcome="'+outcome+'"]'));await until(()=>w.eval('adventure.tracker.current')===null,'observation saved');click(d.querySelector('#rdActions .read-next'));await until(()=>w.eval('adventure.tracker.question()')?.id!==id&&w.eval('adventure.tracker.question()'),'next task');};
 const draw=()=>{const canvas=d.querySelector('.adult-writing-canvas');assert(canvas);canvas.getBoundingClientRect=()=>({left:0,top:0,width:400,height:250});for(const [name,x,y] of [['pointerdown',100,70],['pointermove',130,170],['pointerup',180,170]]){const e=new w.Event(name,{bubbles:true,cancelable:true});Object.assign(e,{pointerId:1,pointerType:'pen',button:0,clientX:x,clientY:y});canvas.dispatchEvent(e);}};
 const finishPart=async()=>{assert.equal(w.eval('adventure.tracker.question().kind'),'adultStageEnd');click(d.querySelector('#rdActions .read-next'));await sleep(40);};
 assert.equal(w.eval('adventure.dailyStatus().stage.id'),'sounds','old choice routine does not count as an adult observation');
 assert.match($('startAdventure').textContent,/grown-up/);await start();
 assert.equal(w.eval('adventure.tracker.question().dailyVersion'),2);assert.equal(d.querySelectorAll('#rdOptions [data-outcome]').length,3);
 // Help is sticky even when the observer clicks the unaided button afterward.
 const ref=w.eval('JSON.parse(JSON.stringify(adventure.tracker.current))');click(d.querySelector('#rdActions .read-help'));await observe('independent');
 assert.equal(w.eval('adventure.tracker.sessions["'+ref.sid+'"].questions["'+ref.qid+'"].adultOutcome'),'helped');
 await observe('not-yet');while(w.eval('adventure.tracker.question().kind')!=='adultStageEnd')await observe();await finishPart();await until(()=>w.eval('adventure.tracker.question()')?.dailyStage==='words','word stage');
 assert.equal(w.eval('adventure.dailyStatus().stages[0].independent'),10);
 while(w.eval('adventure.tracker.question().kind')!=='adultStageEnd')await observe('helped');
 await finishPart();await until(()=>!$('readingBreak').hidden,'midpoint break');
 const minutes=w.eval('adventure.dailyStatus().creditedMs');now+=3000;w.eval('adventure.tracker.tick()');assert.equal(w.eval('adventure.dailyStatus().creditedMs'),minutes);
 const savedTime=timeLeft();assert.equal($('breakRemaining').textContent,savedTime);
 click($('readingBreakHome'));assert.equal(w.eval('mode'),'home');assert.match($('startAdventure').textContent,/Finish reading together/);
 w.dispatchEvent(new w.Event('pagehide'));saved=Object.fromEntries(Array.from({length:w.localStorage.length},(_,i)=>{const k=w.localStorage.key(i);return [k,w.localStorage.getItem(k)];}));dom.window.close();
 dom=await load();w=dom.window;d=w.document;$=id=>d.getElementById(id);w.eval('addStar=()=>{}');
 assert.equal(w.eval('adventure.dailyStatus().cycle'),0);assert.equal(w.eval('adventure.dailyStatus().stage.id'),'writing');assert.equal(w.eval('adventure.dailyStatus().creditedMs'),minutes);
 assert.equal(timeLeft(),savedTime,'practice totals survive a reload');
 assert.equal($('todayTitle').textContent,'Continue');
 click($('todayBtn'));await until(()=>w.eval('adventure.tracker.question()')?.soloVersion===1,'Continue stays solo when an adult sitting is partway done');
 assert(!$('sgAdult')&&$('adultReady').hidden);
 click($('backBtn'));await start();assert.equal(w.eval('adventure.tracker.question()').dailyStage,'writing','optional together session still resumes');
 assert($('adultReady').hidden);assert.equal(w.eval('adventure.tracker.question().writingMode'),'copy');
 assert.equal(w.eval('adventure.tracker.question().writingSurface'),'tablet');
 click(d.querySelector('[data-outcome="independent"]'));assert(w.eval('adventure.tracker.current'),'a blank pad cannot be marked as written');assert.match($('rdFeedback').textContent,/writing in the box/);
 click($('adventurePause'));assert.equal($('adventureIdle').hidden,false);const active=w.eval('adventure.tracker.question().activeMs');now+=3000;w.eval('adventure.tracker.tick()');assert.equal(w.eval('adventure.tracker.question().activeMs'),active);
 draw();assert.equal(w.eval('adventure.tracker.question().writingSample.strokes.length'),0,'paused drawing is ignored');
 click($('adventureResume'));now+=1000;w.eval('adventure.tracker.tick()');assert(w.eval('adventure.tracker.question().activeMs')>active);
 draw();assert.equal(w.eval('adventure.tracker.question().writingSample.strokes.length'),1);assert(d.querySelector('.adult-pen-option input').checked);
 const copyRef=w.eval('JSON.parse(JSON.stringify(adventure.tracker.current))');
 await observe();assert.equal(w.eval('adventure.tracker.question().writingMode'),'memory');assert.equal(d.querySelector('.adult-letter').textContent,'?');
 assert.equal(w.eval('adventure.tracker.question().writingSample.strokes.length'),0,'memory turn starts with a blank pad');
 assert.equal(w.eval('adventure.tracker.sessions["'+copyRef.sid+'"].questions["'+copyRef.qid+'"].writingSample.strokes.length'),1,'copy sample stays in history');
 const memoryRef=w.eval('JSON.parse(JSON.stringify(adventure.tracker.current))');
 click([...d.querySelectorAll('#rdActions button')].find(b=>b.textContent==='Show the letter'));draw();await observe('independent');
 assert.equal(w.eval('adventure.tracker.sessions["'+memoryRef.sid+'"].questions["'+memoryRef.qid+'"].adultOutcome'),'helped','revealing the model prevents an unaided mark');
 click(d.querySelector('[aria-label="Write on paper"]'));assert.equal(w.eval('adventure.tracker.question().writingSurface'),'paper');assert.equal(d.querySelector('.adult-writing-pad').hidden,true);await observe('helped');
 while(w.eval('adventure.tracker.question().kind')!=='adultStageEnd')await observe('not-yet');
 await finishPart();await until(()=>w.eval('adventure.tracker.question()')?.dailyStage==='story','supported reading');
 while(w.eval('adventure.tracker.question().kind')!=='adultStageEnd')await observe('helped');
 await finishPart();await until(()=>!$('adventureGoal').hidden,'completion');assert(w.eval('adventure.dailyStatus().complete'));
 assert.match($('goalMessage').textContent,/left today/,'reading complete is different from a full day');
 click($('adventureFinish'));
 assert.equal(w.eval('adventure.dailyStatus().cycle'),0);assert(w.eval('adventure.dailyStatus().ms')<720000,'adult may finish below the pacing guide');
 assert.equal(w.localStorage.getItem('cubs_caught'),'25,151,382');assert.equal(w.localStorage.getItem('cubs_pbuddy'),'151');assert.equal(w.localStorage.getItem('cubs_shiny'),'151');
 assert.equal(w.eval('adventure.tracker.sessions["sittings-synthetic"].rev'),old.rev,'old history unchanged');
 click($('todayBtn'));await until(()=>w.eval('adventure.tracker.question()')?.section==='goals','next guided lesson');
 assert.equal(w.PokeStages.skills[w.eval('adventure.tracker.question().skill')].bucket,'maths');
 click($('backBtn'));
 now=Date.parse('2026-10-12T15:00:00Z');assert.equal(w.eval('adventure.dailyStatus().stage.id'),'sounds');assert.equal(w.eval('adventure.dailyStatus().creditedMs'),0);
 // The actual alphabet screen mounts the same tested stylus component. It
 // records guided tracing only, and never changes the next adult sitting.
 const nextStage=w.eval('adventure.dailyStatus().stage.id');w.eval('reading.openLetters()');
 assert.equal(d.querySelectorAll('.alphabet-trace-button').length,26);click(d.querySelector('[aria-label="Trace A and a"]'));
 assert(d.querySelector('.trace-board'));assert.equal($('rdPrompt').textContent,'Trace A');click(d.querySelector('[aria-label="Trace lowercase a"]'));
 assert.equal($('rdPrompt').textContent,'Trace a');const board=d.querySelector('.trace-board');board.getBoundingClientRect=()=>({left:0,top:0,width:400,height:440});
 const traceEvent=(name,p)=>{const e=new w.Event(name,{bubbles:true,cancelable:true});Object.assign(e,{pointerId:3,pointerType:'pen',button:0,clientX:p.x,clientY:p.y});board.dispatchEvent(e);};
 for(const stroke of w.PokeLetterFormation.DATA.a){traceEvent('pointerdown',stroke.points[0]);for(let i=6;i<stroke.points.length;i+=6)traceEvent('pointermove',stroke.points[i]);traceEvent('pointerup',stroke.points.at(-1));}
 assert.match(d.querySelector('.trace-status').textContent,/You traced a/);
 const traceRecords=w.eval('Object.values(adventure.tracker.sessions).flatMap(s=>Object.values(s.questions)).filter(q=>q.kind==="alphabetTrace")');assert.equal(traceRecords.length,1);assert.equal(traceRecords[0].teach,true);assert.equal(traceRecords[0].letterCase,'lower');assert.equal(traceRecords[0].responses.length,0);assert.equal(w.PokeLearning.independent(traceRecords[0]),false);
 click(d.querySelector('[aria-label="Next letter"]'));assert.equal($('rdPrompt').textContent,'Trace b');assert(d.querySelector('.trace-pen-lock input').checked);click(d.querySelector('[aria-label="Back to Pokémon A to Z"]'));assert.equal(d.querySelector('.trace-board'),null);
 assert.equal(w.eval('adventure.dailyStatus().stage.id'),nextStage);assert.equal(w.localStorage.getItem('cubs_caught'),'25,151,382');assert.equal(w.eval('adventure.tracker.sessions["sittings-synthetic"].rev'),old.rev);
 // A separate alphabet chart uses 26 real image files, keeping the same trace guides.
 click($('backBtn'));practise();click($('everydayAlphabetBtn'));assert.equal($('rdTitle').textContent,'Everyday A–Z');
 const illustrations=[...d.querySelectorAll('.everyday-picture')];assert.equal(illustrations.length,26);assert.equal(new Set(illustrations.map(i=>i.src)).size,26);
 for(const img of illustrations)assert(fs.existsSync(path.join(root,new URL(img.src).pathname)),'illustration exists: '+img.alt);
 assert.equal(d.querySelector('[data-letter="o"] .buddy-card-name').textContent,'octopus');assert.match(d.querySelector('[data-letter="x"]').textContent,/x at the end/);
 assert.equal(d.querySelectorAll('.alphabet-hearing button').length,78);
 click(d.querySelector('[aria-label="Trace Q and q"]'));assert.match($('rdRoute').textContent,/Everyday/);assert.match(d.querySelector('.trace-heading img').src,/q-quilt/);
 click(d.querySelector('[aria-label="Back to Everyday A to Z"]'));assert.equal(d.querySelectorAll('.everyday-picture').length,26);
 // Exercise the actual app with synthetic microphone/recognition APIs. This
 // verifies wiring, not how accurately a browser understands a real child.
 w.Blob=Blob;w.indexedDB=new (require('fake-indexeddb').IDBFactory)();w.URL.createObjectURL=()=> 'blob:test-answer';w.URL.revokeObjectURL=()=>{};
 w.HTMLMediaElement.prototype.pause=function(){};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();let stopped=0,recognized='';
 Object.defineProperty(w.navigator,'mediaDevices',{value:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped++;}}]})}});
 w.MediaRecorder=class{static isTypeSupported=()=>true;constructor(){this.state='inactive';this.mimeType='audio/webm';}start(){this.state='recording';}stop(){this.state='inactive';this.ondataavailable({data:new Blob(['test voice'],{type:'audio/webm'})});queueMicrotask(()=>this.onstop());}};
 w.SpeechRecognition=class{start(){this.onaudiostart?.();}stop(){const r=Object.assign([{transcript:recognized,confidence:.96}],{isFinal:true});this.onresult?.({results:[r]});this.onend?.();}abort(){}};
 click(d.querySelector('[aria-label="Play say the letters"]'));await until(()=>w.eval('adventure.tracker.question()')?.kind==='letterVoicePractice','voice game');
 let vq=w.eval('adventure.tracker.question()');assert.equal(vq.letterSkill,'name');assert.equal(vq.observer,undefined);
 const toggle=d.querySelector('.voice-settings input');toggle.checked=true;toggle.dispatchEvent(new w.Event('change'));assert.equal(w.localStorage.getItem('pokemath_auto_letter_names_v1'),'on');
 recognized=vq.letter==='m'?'n':'m';click(d.querySelector('.voice-tap'));await until(()=>d.querySelector('.voice-answer').classList.contains('is-recording'),'microphone recording');now+=700;click(d.querySelector('.voice-tap'));
 await until(()=>vq.voiceFeedback,'automatic correction');assert.equal(vq.voiceFeedback.verdict,'different');assert(vq.helped);assert.equal(vq.adultOutcome,undefined);assert(d.querySelector('.adult-memory-model'));assert(vq.voiceAnswer.saved);assert(stopped>0);
 click(d.querySelector('[aria-label="Next letter practice"]'));await until(()=>w.eval('adventure.tracker.question()')?.id!==vq.id,'next voice turn');
 vq=w.eval('adventure.tracker.question()');recognized=vq.letter;click(d.querySelector('.voice-tap'));await until(()=>d.querySelector('.voice-answer').classList.contains('is-recording'),'second recording');now+=700;click(d.querySelector('.voice-tap'));await until(()=>vq.voiceFeedback,'matching name');assert.equal(vq.voiceFeedback.verdict,'match');assert.equal(vq.adultOutcome,undefined);
 click($('backBtn'));practise();click($('everydayAlphabetBtn'));click(d.querySelector('[aria-label="Play find the sound"]'));await until(()=>w.eval('adventure.tracker.question()')?.kind==='everydaySoundPick','sound game');
 const sq=w.eval('adventure.tracker.question()');click([...d.querySelectorAll('#rdOptions button')].find(b=>b.dataset.letter!==sq.expected));assert(sq.helped);assert.match($('rdFeedback').textContent,/This sound goes with/);assert(d.querySelector('#rdOptions .tutor-guided'));assert.equal(sq.adultOutcome,undefined);
 assert.equal(w.eval('adventure.dailyStatus().stage.id'),nextStage);assert.equal(w.localStorage.getItem('cubs_caught'),'25,151,382');
 assert.deepEqual(errors,[]);w.close();server.close();console.log('PASS: adult start, all four stages, stylus writing, blank memory pad, saved ink, honest helped/not-yet outcomes, paper option, midpoint break, reload/resume, pause, completion without forced minutes, next day, old history and Pokémon preserved, all 26 alphabet choices, uppercase/lowercase tracing, pen lock across letters and guided-only trace records.');
})().catch(e=>{console.error(e);process.exit(1);});
