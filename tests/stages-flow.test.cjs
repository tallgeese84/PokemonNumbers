/* Real app DOM integration with a synthetic learner and no external traffic. */
const {JSDOM,VirtualConsole,requestInterceptor}=require('jsdom'),assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const C=require('../learning-core.js');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){const start=Date.now();while(Date.now()-start<10000){if(fn())return;await sleep(20);}throw Error('Timeout: '+label);}
const test=require('node:test');
test('stage map, writing, help, saved answers, recheck and a real unlock in the app',async t=>{
 process.env.TZ='Asia/Singapore';
 let now=Date.parse('2026-10-11T04:59:54Z');
 const G=require('../stages-core.js');
 const prev={};
 for(const item of G.tracks.maths[0].skills.slice(1))prev[item.id]=C.dayKey(now);
 const old={id:'goals-old',rev:1,days:{},questions:{},learningState:{goals:{state:{version:1,cleared:prev}}}};
 const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{const url=req.url.split('?')[0],file=path.resolve(root,'.'+decodeURIComponent(url==='/'?'/index.html':url));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':'text/css');fs.createReadStream(file).on('error',()=>res.writeHead(404).end()).pipe(res);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const BASE=`http://127.0.0.1:${server.address().port}/`;
 t.after(()=>server.close());
 const errors=[];let saved;
 async function load(){
  const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/Not implemented|getContext|scrollTo|HTMLMediaElement/.test(e.message))errors.push(e.message);});
  const dom=await JSDOM.fromURL(BASE,{runScripts:'dangerously',resources:{interceptors:[requestInterceptor(request=>request.url.startsWith(BASE)?undefined:new Response('',{status:403}))]},pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
   w.Date.now=()=>now;w.structuredClone??=structuredClone;w.TextEncoder=TextEncoder;w.AbortController=AbortController;w.AbortSignal=AbortSignal;
   const ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):()=>{},set:()=>true});w.HTMLCanvasElement.prototype.getContext=()=>ctx;
   w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});w.scrollTo=()=>{};w.confirm=()=>true;w.alert=()=>{};
   for(const [k,v] of Object.entries(saved||{pokemath_learning_v1:JSON.stringify({sessions:{[old.id]:old}}),pokemath_fox_v1:JSON.stringify({animal:'fox',at:now}),cubs_caught:'25,151,382',cubs_pbuddy:'151',cubs_shiny:'151',cubs_sound:'off',pokemath_focus_settings:JSON.stringify({firstThen:false,v:2})}))w.localStorage.setItem(k,v);
   w.fetch=async(u,o)=>{if(!String(new URL(u,BASE)).startsWith(BASE))throw Error('External requests disabled in test');return fetch(new URL(u,BASE),o);};
  }});
  t.after(()=>dom.window.close());
  await until(()=>dom.window.eval('typeof adventure!=="undefined"'),'app boot');await dom.window.eval('adventure.ready');await until(()=>dom.window.eval('collectionReady'),'collection');return dom;
 }
 let dom=await load(),w=dom.window,d=w.document,$=id=>d.getElementById(id),click=el=>{assert(el,'button exists');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 const select=sel=>d.querySelector('#scr-stages '+sel),tap=sel=>click(select(sel)),read=()=>w.eval('adventure.tracker.question()');
 const open=async subject=>{
  await until(()=>$('stageChoices').children.length===2,'ready');
  click($('practiceBtn'));assert($('scr-practice').classList.contains('on'));
  click(d.querySelector('#stageChoices [data-track="'+subject+'"]'));
  await until(()=>select('.sg-trail'),'stage map');
 };
 const reload=async(delay=86400000)=>{
  saved=Object.fromEntries(Object.entries(w.localStorage).filter(([k])=>k!=='pokemath_timer_lease'));
  w.close();now+=delay;
  dom=await load();w=dom.window;d=w.document;w.eval('addStar=()=>{}');
 };
 const advance=ms=>{now+=ms;w.eval('adventure.tracker.tick();adventure.render()');};
 const remaining=()=>$('todayTime').textContent;
 assert.equal(remaining(),'40:00 left today');
 click($('diveBtn'));assert.equal(w.eval('mode'),'dive');
 assert($('todayProgress').hidden);assert.equal(read(),null);
 click($('dvPick2'));click($('dvGo'));advance(3000);
 click($('backBtn'));assert.equal(w.eval('mode'),'home');
 assert.equal(remaining(),'40:00 left today','playing never changes the school clock');
 assert.equal($('scr-dive').children.length,0);
 const shells=w.eval('fox.state.earned');
 w.eval('addStar(ballNeed());awardStreakCard()');
 assert.equal(w.eval('caught.length'),4);
 assert(w.eval('cards.length')>=1);
 assert(w.eval('fox.state.earned')>shells);
 assert(!w.eval('rewardPending()'),'collection rewards never block the next lesson');
 assert.equal(w.localStorage.getItem('cubs_caught').split(',').length,4);
 w.eval('addStar=()=>{}');
 assert.equal($('todayTitle').textContent,'Start today');
 click($('foxBtn'));assert.equal(w.eval('mode'),'fox');assert.equal(w.eval('fox.buddy().id'),'shark');
 assert($('buddyPick').hidden);assert($('todayProgress').hidden);
 advance(3000);click($('backBtn'));
 assert.equal(remaining(),'40:00 left today','time in the tank is free');
 assert.equal(w.eval('fox.state.animal'),'fox','visiting a shark keeps the saved buddy');
 assert($('homeSharkPoster').src.endsWith('/shark-v105.png'));
 click($('teamBtn'));assert($('scr-team').classList.contains('on'));click($('backBtn'));
 click($('todayBtn'));await until(()=>read()?.skill==='sub5','a fresh day starts with number-only subtraction');
 assert.equal(select('.sg-rows').children.length,4);
 assert(!$('sgAdult')&&!read().observer);
 click($('backBtn'));
 await open('english');tap('[data-skill=solo_names1]');
 assert(!$('sgAdult')&&!select('[data-result]')&&!read().observer);
 assert.equal(select('#sgKeys').children.length,3);
 assert($('sgListen').classList.contains('sg-play-cue'),'a muted audio question highlights Listen');
 const muted=read();click(select('#sgKeys button'));
 assert.equal(muted.responses.length,0,'a tap before the prompt plays is not a guess');
 assert(w.eval('soundOn'));
 assert(muted.helped&&$('sgFeedback').textContent,'no speech engine gives a visual clue and records help');
 click($('soundBtn'));
 assert($('adultReady').hidden);assert(!$('todayProgress').hidden);
 assert.equal($('todayProgress').parentElement.id,'app');
 advance(2300);assert.equal(remaining(),'39:58 left today');
 // Crossing midnight Chicago (1 pm in October) during a break must not erase the first question.
 click($('adventurePause'));advance(4000);assert.equal($('idleRemaining').textContent,remaining());
 assert.equal(remaining(),'39:58 left today');
 click($('adventureResume'));advance(1700);assert.equal(remaining(),'39:56 left today');
 click($('backBtn'));assert.equal($('todayProgress').parentElement.id,'scr-home');
 assert.equal(remaining(),'39:56 left today');
 assert.equal(d.querySelectorAll('#todayMeter').length,1);
 await open('english');
 tap('[data-level="2"]');
 assert(select('[data-skill="solo_first"]').disabled);
 assert.equal(read(),null);
 tap('[data-level="1"]');select('.sg-observe').open=true;tap('[data-skill="name"]');
 const writing=read();
 advance(2000);assert.equal(remaining(),'39:54 left today');
 assert.equal($('todayMeter').getAttribute('aria-valuenow'),'6');
 tap('[data-result=independent]');assert.equal(writing.completedAt,undefined);
 tap('#sgPaper');tap('#sgHelp');assert(select('[data-result=independent]').disabled);
 tap('[data-result=helped]');assert.equal(writing.adultOutcome,'helped');
 tap('[data-map]');tap('[data-skill="blend"]');
 assert.equal(select('.sg-face'),null,'blending is not a printed word');
 tap('#sgListen');tap('[data-result=independent]');
 tap('[data-map]');tap('[data-track=maths]');tap('[data-skill=count30]');
 tap('[data-result=independent]');tap('[data-map]');
 assert.match(select('[data-skill=count30]').textContent,/tomorrow/);
 tap('[data-skill=count30]');tap('[data-result=independent]');tap('[data-map]');
 assert.match(select('[data-level="2"]').textContent,/Locked/);
 click($('backBtn'));assert.equal(w.eval('mode'),'home');
 await reload();assert.equal(remaining(),'40:00 left today','a new day starts fresh');
 await open('maths');tap('[data-skill=count30]');
 assert(!$('todayProgress').hidden);advance(3500);assert.equal(remaining(),'39:57 left today');
 tap('[data-result=independent]');assert.match(select('h2').textContent,/Stage 2 is open/);
 tap('#sgNext');tap('[data-skill=sub5]');
 assert.equal(select('.sg-rows').children.length,4);
 assert.equal(select('.sg-rows img,.sg-rows svg'),null);
 const q=read();
 tap('[data-answer="'+(q.expected==='1'?'2':'1')+'"]');
 assert(q.helped);assert.match($('sgFeedback').textContent,/Count back|Count up/);
 tap('[data-answer="'+q.expected+'"]');assert.equal(q.responses.length,2);
 tap('#sgNext');assert.notEqual(q.goalItem,read().goalItem);
 click($('backBtn'));assert.equal(read(),null);
 w.eval('adventure.journal()');
 assert.match(d.querySelector('#journalBody [data-k=stages]').textContent,/Maths · Stage 2/);
 // A sync close to the finish must update both the lesson and home.
 const day=C.dayKey(now);
 const other={id:'tablet',rev:1,days:{},questions:{
  reading:{section:'read',day,kind:'adultBlend',activeMs:600000},
  maths:{section:'sub',day,activeMs:1195500}
 }};
 w.dispatchEvent(new w.StorageEvent('storage',{key:'pokemath_learning_v1',newValue:JSON.stringify({sessions:{tablet:other}})}));
 advance(0);assert.equal(remaining(),'10:01 left today');
 assert.match($('englishTime').textContent,/10\/10 min ✓/);
 assert.match($('mathsTime').textContent,/19\/20 min/);
 click($('todayBtn'));await until(()=>read()?.section==='goals','maths is the last subject');
 assert.equal(G.skills[read().skill].subject,'maths');
 advance(1000);
 assert.equal(remaining(),'10:00 left today');
 assert.match($('mathsTime').textContent,/20\/20 min ✓/);
 assert.equal($('todayMeter').getAttribute('aria-valuenow'),'1800');
 assert.equal($('todayMeter').getAttribute('aria-valuemax'),'2400');
 click($('backBtn'));assert.equal($('todayTitle').textContent,'Continue');
 assert.match($('todayNext').textContent,/Chinese/);
 assert.equal(remaining(),'10:00 left today');
 // A full fresh day using only Start, the answers and the blue arrow.
 // This learner previously cleared maths stage one on the observed route.
 await reload();
 // Chinese was done earlier; English and maths should finish the day.
 const completeChinese=()=>w.FamilyChinese.accept({kid:'jonah',v:1,days:{[C.dayKey(now)]:{ms:600000}}});
 completeChinese();advance(0);assert.equal(remaining(),'30:00 left today');
 const heard=[];
 w.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){heard.push(u.text);u.onend?.();}};
 w.Audio=class{constructor(src){this.src=src;}play(){heard.push(this.src);this.onended?.();return Promise.resolve();}pause(){}};
 if(!w.eval('soundOn'))click($('soundBtn'));
 const seen=new Set(),skills=new Set();
 let count=0,trace=false;
 click($('todayBtn'));await until(()=>read()?.soloVersion===1,'start fresh');
 assert.match(heard[0],/minus/);
 const target=read(),prompt=heard.at(-1);tap('#sgListen');
 assert.equal(heard.at(-1),prompt);assert(!target.helped);
 while(read()){
  const q=read(),item=G.skills[q.skill],card=item.cards.find(c=>c.key===q.goalItem);
  seen.add(item.bucket);skills.add(q.skill);
  if(q.skill==='solo_sounds1')assert.match(heard.at(-1),/recorded-v82.*wav/);
  assert(q.soloVersion===1&&!q.observer&&$('adultReady').hidden&&!$('sgAdult'),q.skill);
  assert(!select('.sg-script')&&!select('[data-result]'));
  if(card.pictures)assert.equal(select('#sgKeys').querySelectorAll('.word-art').length,3);
  if(!count){
   tap('[data-answer]:not([data-answer="'+q.expected+'"])');
   assert(q.helped);tap('#sgHelp');
   assert.equal(select('.sg-guide').dataset.answer,q.expected);
  }
  for(let i=0;i<11;i++)advance(5000);
  for(const part of card.tiles||[card.answer]){
   const button=[...select('#sgKeys').children].find(b=>b.dataset.answer===part&&!b.disabled&&!b.hidden);
   assert(button,'enabled option '+part+' for '+q.skill);click(button);
  }
  assert(q.completedAt&&$('sgNext'),q.skill);
  if(!count)assert(!C.independent(q),'guided correction is not mastery');
  if(!trace&&$('sgTrace')){
   tap('#sgTrace');assert(read().teach);trace=true;
   assert(select('.trace-board'));assert(select('#sgNext'));
  }
  assert(++count<50,'must reach the finish without an adult');
  tap('#sgNext');
 }
 assert(trace);
 for(const id of ['sub5','add5','next30','solo_readCvc','solo_spell','take10','clock_hours','pair_has'])assert(skills.has(id),id);
 assert.deepEqual([...seen].sort(),['maths','reading','sounds','words','writing']);
 assert.equal(w.eval('mode'),'home');assert.equal(remaining(),'All done for today!');
 assert.equal(w.eval('adventure.dailyStatus().ms'),0);
 assert.equal($('todayTitle').textContent,'All done!');
 await reload(3600000);
 assert.equal(remaining(),'All done for today!','completion survives a same-day restart');
 assert.equal($('todayTitle').textContent,'All done!');
 // Keep the tab open across the former Singapore boundary on a US tablet.
 process.env.TZ='America/Chicago';
 now=Date.parse('2026-10-13T15:59:59Z');advance(0);
 assert.equal(remaining(),'All done for today!');
 advance(2000);assert.equal(remaining(),'All done for today!');
 now=Date.parse('2026-10-14T05:00:01Z');advance(0);
 assert.equal(remaining(),'40:00 left today','midnight in Chicago starts the new local day');
 // A slow voice, a real timer repaint without taps, thinking, spoken
 // confirmation and waiting on the result are five different intervals.
 const pending=[];
 w.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){pending.push(u);}};
 w.Audio=class{play(){this.onplaying?.();this.onended?.();return Promise.resolve();}pause(){}};
 if(!w.eval('soundOn'))click($('soundBtn'));
 click($('todayBtn'));await until(()=>read()?.soloVersion===1&&pending.length,'spoken daily question');
 const voiced=read(),card=G.skills[voiced.skill].cards.find(c=>c.key===voiced.goalItem);
 const ask=pending.shift();advance(2000);assert.equal(remaining(),'40:00 left today','loading');
 ask.onstart();now+=2000;
 await until(()=>remaining()==='39:58 left today','countdown while the voice is playing');
 ask.onend();advance(3000);
 assert.equal(remaining(),'39:55 left today','thinking');
 for(const part of card.tiles||[card.answer]){
  click([...select('#sgKeys').children].find(b=>b.dataset.answer===part&&!b.disabled));
 }
 assert.equal(read(),null);
 assert.equal(voiced.firstResponseMs,5000);
 const reply=pending.at(-1);assert.match(reply.text,/blue arrow/);
 advance(500);reply.onstart();advance(2500);
 assert.equal(remaining(),'39:53 left today','feedback without taps');
 now+=1500;reply.onend();assert.equal(remaining(),'39:51 left today');
 advance(4500);assert.equal(remaining(),'39:51 left today','idle Next button');
 assert.equal(voiced.firstResponseMs,5000);assert.equal(voiced.responses.length,1);
 // Start the Chinese block on a character recognition question.
 const key='family.huawen.v1.jonah';
 w.localStorage.setItem(key,JSON.stringify({step:1}));
 await reload(1000);assert.equal(remaining(),'39:51 left today','saved final word');
 const localDay=C.dayKey(now);
 const almost={id:'almost',rev:1,localDays:true,days:{},questions:{
  reading:{section:'read',day:localDay,activeMs:600000},
  maths:{section:'sub',day:localDay,activeMs:1190000}
 }};
 w.dispatchEvent(new w.StorageEvent('storage',{key:'pokemath_learning_v1',newValue:JSON.stringify({sessions:{almost}})}));
 w.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){pending.push(u);}};
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal??=function(){this.open=true;};
 w.HTMLDialogElement.prototype.close??=function(){this.open=false;};
 w.performance.now=()=>now;
 if(!w.eval('soundOn'))click($('soundBtn'));
 pending.length=0;
 click($('todayBtn'));await until(()=>read()&&pending.length,'last maths prompt');
 const maths=read(),problem=G.skills[maths.skill].cards.find(c=>c.key===maths.goalItem);
 assert.equal(G.skills[maths.skill].subject,'maths');
 const promptMaths=pending.shift();promptMaths.onstart();advance(500);promptMaths.onend();
 for(const part of problem.tiles||[problem.answer]){
  click([...select('#sgKeys').children].find(b=>b.dataset.answer===part&&!b.disabled));
 }
 const result=pending.at(-1);result.onstart();advance(750);
 assert.equal(remaining(),'10:00 left today','last fraction earned during maths feedback');
 assert.match($('sgNext').textContent,/Chinese/);
 tap('#sgNext');result.onend();
 assert.equal(w.eval('mode'),'home');assert(w.FamilyChinese.active);
 await until(()=>pending.at(-1)?.lang==='zh-CN','Chinese prompt');
 const room=$('hwClass').firstElementChild.shadowRoot,mandarin=pending.at(-1);
 now+=1800;mandarin.onstart();now+=1500;mandarin.onend();now+=1000;
 click([...room.querySelectorAll('[data-option]')].find(b=>b.textContent===mandarin.text.split('。')[0]));
 const confirmation=pending.at(-1);assert.notEqual(confirmation,mandarin);
 now+=800;confirmation.onstart();now+=2000;confirmation.onend();
 now+=3000;click(room.querySelector('#leave'));
 assert.equal(w.FamilyChinese.remaining(),595500,'only the spoken exchange and thinking count');
 assert.equal(remaining(),'9:56 left today');
 // The three workbooks can also be opened without the planner.
 if(w.eval('soundOn'))click($('soundBtn'));
 const launch=async (book,lesson)=>{
  click($('practiceBtn'));
  click(d.querySelector('#wbShelf [data-book="'+book+'"]'));
  await until(()=>select('.wb-toc'),'workbook shelf > '+book);
  assert(!read(),'browsing does not start a question');
  tap('[data-lesson="'+lesson+'"]');
  assert.equal(read().skill,lesson);
 };
 const solve=()=>{
  const q=read(),c=G.skills[q.skill].cards.find(x=>x.key===q.goalItem);
  for(const value of c.tiles||[c.answer]){
   const b=select('[data-answer="'+value+'"]');
   assert(b&&!b.disabled&&!b.hidden,'can enter '+value+' for '+c.key);click(b);
  }
  assert(q.completedAt);
  if(c.solution)assert.equal(select('.sg-solution').textContent,c.solution);
 };
 await launch('take','take50');
 const story=read();
 assert($('wbCross').hidden);tap('#sgHelp');
 assert(story.helped&&!$('wbCross').hidden);
 const dot=select('.wb-dots button');click(dot);assert(dot.disabled);
 solve();assert(!C.independent(story));click($('backBtn'));
 await launch('write','pair_can');
 assert.equal(select('.wb-sentence').querySelectorAll('.wb-blank').length,2);
 assert(select('#wbArt .word-art'));solve();click($('backBtn'));
 await launch('time','clock_to');
 solve();tap('#sgNext');solve();tap('#sgNext');
 assert.equal(select('.wb-set').children.length,12);
 solve();assert(select('.wb-minute'));tap('#sgNext');
 assert(select('.wb-toc'));tap('[data-lesson="daysWeek"]');solve();
 click($('backBtn'));
 // Exercise the workbook through the actual app with a synthetic child.
 click($('practiceBtn'));click(d.querySelector('[data-book="hanzi"]'));
 const hw=s=>room.querySelector(s),hit=s=>click(hw(s));
 await until(()=>hw('#bookPlay'),'Chinese workbook');
 assert.equal(room.querySelectorAll('[data-unit]').length,14);
 assert.match(hw('#bookPlay').textContent,/First pictures/);
 // Continue a Part 2 lesson even though Part 1 is unfinished.
 hit('[data-part="2"]');
 assert.equal(room.querySelectorAll('[data-unit]').length,13);
 const beforeBook=w.FamilyChinese.remaining();now+=2500;
 assert.equal(w.FamilyChinese.remaining(),beforeBook);
 // jsdom has no layout/stylesheet for a shadow tree. Give the real writer a
 // measured square and draw a finger path with its actual 1024-unit guides.
 if(!hw('link').sheet)Object.defineProperty(hw('link'),'sheet',{value:{}});
 hit('#bookPlay');
 assert.equal(hw('#pad')?.lang,'zh-Hans');
 Object.defineProperty(hw('#pad'),'clientWidth',{value:320});
 await until(()=>hw('#pad svg path'),'stroke pad ready');
 assert.match(pending.at(-1).text,/分开/);
 const writingPrompt=pending.at(-1);
 now+=1600;writingPrompt.onstart();now+=800;writingPrompt.onend();now+=500;
 const draw=(type,x,y)=>{
  const e=new w.Event(type,{bubbles:true,cancelable:true,composed:true});
  e.touches=[{clientX:24+x*272/1024,clientY:24+(900-y)*272/1024}];
  hw('#pad svg').dispatchEvent(e);
 };
 for(const path of w.JonahHanziInk['分'].medians){
   path.forEach(([x,y],i)=>draw(i?'touchmove':'touchstart',x,y));
   draw('touchend',...path.at(-1));
 }
 await until(()=>hw('.b-tone'),'first handwriting completed');
 assert.equal(w.FamilyChinese.report().characters['分'].n,1);
 assert.equal(w.FamilyChinese.remaining(),beforeBook-1300);
 const answer=()=>[...room.querySelectorAll('[data-book-choice]')].find(b=>b.textContent==='fēn');
 click([...room.querySelectorAll('[data-book-choice]')].find(b=>b!==answer()));
 assert(!hw('#go'));click(answer());assert(hw('#go'));
 hit('#leave');
 assert.equal(w.FamilyChinese.report().hanzi.B1_0,1);
 assert.equal(w.FamilyChinese.report().hanzi.B1_1,-1);
 assert.equal(w.FamilyChinese.merge(w.FamilyChinese.cloud(),{kid:'jonah',v:1,hanzi:{B1_0:-1,B1_1:1}}).hanzi.B1_0,1);
 click($('backBtn'));
 await reload(100);
 w.HTMLDialogElement.prototype.showModal??=function(){this.open=true;};
 w.HTMLDialogElement.prototype.close??=function(){this.open=false;};
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 await w.FamilyChinese.openBook();
 const root2=$('hwClass').firstElementChild.shadowRoot;
 assert(root2.querySelector('[data-unit="A1"]'));
 click(root2.querySelector('[data-part="2"]'));
 click(root2.querySelector('#bookPlay'));
 assert.match(root2.querySelector('.bHead small').textContent,/3\/13/);
 assert.equal(w.FamilyChinese.report().characters['分'].n,1);
 click(root2.querySelector('#leave'));
 // Visual and whole-word reviews stay in the selected set.
 w.FamilyChinese.accept({kid:'jonah',v:1,hanzi:Object.fromEntries([
   ...Array.from({length:6},(_,i)=>['A3_'+i,1]),['A8_0',1],['A8_1',1],['A8_2',1],['A1_23',1]
 ])});
 await w.FamilyChinese.openBook();
 const pressBook=s=>click(root2.querySelector(s));
 const pickBook=x=>click([...root2.querySelectorAll('[data-book-choice]')].find(b=>b.textContent===x));
 pressBook('[data-unit="A3"]');
 assert.equal(root2.querySelector('.bScene .target').textContent,'🐇');
 pickBook('大');pressBook('#go');
 assert.equal(root2.querySelector('.bScene .target').textContent,'🍎');
 pickBook('小');pressBook('.bHead [data-do="hanzi"]');
 pressBook('[data-unit="A8"]');pickBook('火车');pressBook('#go');
 assert.equal(root2.querySelector('.bPic').textContent,'🚗');
 assert.equal(w.FamilyChinese.report().hanzi.A8_3,1);
 assert.equal(w.FamilyChinese.report().hanzi.A1_23,1);
 pressBook('#leave');
 // Start a new local day. Only use Start today, the answer buttons and Next.
 await reload();
 const prepVoices=()=>{
  w.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){u.onstart?.();u.onend?.();}};
  w.Audio=class{play(){this.onplaying?.();this.onended?.();return Promise.resolve();}pause(){}};
  w.HTMLDialogElement.prototype.showModal??=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close??=function(){this.open=false;};
  w.HTMLElement.prototype.scrollIntoView=()=>{};w.performance.now=()=>now;
 };
 prepVoices();
 assert.equal(w.FamilyChinese.bookPrompts(),0);
 // A returning learner is at the first Part 1 picture review.
 w.FamilyChinese.accept({kid:'jonah',v:1,hanzi:Object.fromEntries(Array.from({length:18},(_,i)=>['A1_'+i,1]))});
 const seenToday=new Set();
 click($('todayBtn'));await until(()=>read()?.dailyRound,'fresh guided session');
 for(let i=0;i<10&&!w.FamilyChinese.active;i++){
   assert(read()?.dailyRound);
   seenToday.add(G.skills[read().skill].subject);
   advance(3000);solve();
   const label=$('sgNext').textContent;tap('#sgNext');
   if(w.FamilyChinese.active)assert.match(label,/Chinese workbook/);
 }
 assert.deepEqual([...seenToday],['maths','english']);
 const lesson=sel=>$('hwClass')?.firstElementChild.shadowRoot.querySelector(sel);
 const chooseWord=c=>{
   const buttons=$('hwClass').firstElementChild.shadowRoot.querySelectorAll('[data-book-choice]');
   click([...buttons].find(b=>b.textContent===c));
 };
 await until(()=>lesson('.b-picture'),'daily workbook without the shelf');
 assert.match(lesson('.bHead small').textContent,/Part 1 · Round 1 · 1 of 3/);
 assert(!read(),'the previous subject has released the timer');
 const beforeCn=remaining();
 now+=1500;chooseWord('口');assert.equal(w.FamilyChinese.bookPrompts(),0);
 now+=500;chooseWord('刀');assert.equal(w.FamilyChinese.bookPrompts(),1);
 assert.equal(w.FamilyChinese.remaining(),598000);
 click(lesson('#leave'));advance(0);
 assert.notEqual(remaining(),beforeCn);
 const leftAfterCn=remaining();
 await reload(100);prepVoices();
 assert.equal(remaining(),leftAfterCn);
 assert.equal(w.FamilyChinese.bookPrompts(),1);
 assert.match($('todayNext').textContent,/Chinese workbook/);
 click($('todayBtn'));
 await until(()=>lesson('.b-picture'),'resume Chinese round');
 assert.match(lesson('.bHead small').textContent,/2 of 3/);
 chooseWord('口');click(lesson('#go'));
 assert.match(lesson('.bHead small').textContent,/3 of 3/);
 chooseWord('山');click(lesson('#go'));
 await until(()=>read()?.dailyRound,'back to the next guided lesson');
 assert(!w.FamilyChinese.active);assert.equal(w.FamilyChinese.bookPrompts(),3);
 const bookSaved=w.FamilyChinese.report().hanzi;
 assert.equal(bookSaved.A1_18,-1,'the corrected picture still needs independent review');
 assert.equal(bookSaved.A1_20,1);
 assert.equal(bookSaved.B1_0,1,'Part 2 progress survived the Part 1 session');
 assert.equal(remaining(),leftAfterCn,'no extra time for returning to the planner');
 assert.deepEqual(errors,[]);
});
