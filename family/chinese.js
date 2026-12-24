/* Shared Chinese classroom. The host chooses a fixed course and owns its rewards.
   Repetition totals are lifetime totals. Dates are only used for daily minutes. */
(() => {
'use strict';
const script=document.currentScript, kid=script.dataset.student;
const junior=kid==='jonah', advanced=kid==='euna';
const cfg={
  jonah:{books:['early'],minutes:10,batch:3,title:'First characters',home:'Shark Academy',prize:'star'},
  hana:{books:['p3','base'],minutes:20,batch:5,title:'Primary 3',home:'Hana’s studio',prize:'star'},
  euna:{books:['p5','p6','bridge','p3','base'],minutes:25,batch:6,title:'Upper primary',home:'Mochi',prize:'coin'}
}[kid];
if(!cfg)return;
const name=kid[0].toUpperCase()+kid.slice(1), KEY='family.huawen.v1.'+kid, target=cfg.minutes*60000;
const files=new URL('./',script.src),rev=script.src.split('?')[1]||'v=1', id=x=>document.getElementById(x);
const day=()=>{if(advanced&&window.MochiPlanner?.localDay)return MochiPlanner.localDay();
 const d=new Date(Date.now());return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}};
const fresh=()=>({v:1,days:{},chars:{},skills:{},drafts:{},answered:{},hanzi:{},history:[],round:0,step:0,batch:0,unit:null,focus:'',queue:[],cursor:0,at:0});
let S=Object.assign(fresh(),read(KEY,{})), storageFail=false, pending=false,loaded=false,loading;
const storage=junior&&window.SharkStorage;
let saveId=0;
const ready=storage?storage.loadChinese(S).then(saved=>{
 if(saved&&storage.newer(saved,S)){S=Object.assign(fresh(),saved);repaint();}
}):Promise.resolve();
const blank=()=>({...(junior?{bookPrompts:0}:{}),ms:0,writes:0,independent:0,attempts:0,first:0,stars:0});
const today=()=>S.days[day()]||blank();
const bookPrompts=()=>today().bookPrompts||0;
const tally=()=>S.days[day()]??=blank();
const stat=c=>S.chars[c]??={n:0,recall:0,miss:0};
const reps=c=>S.chars[c]?.n||0;
const seconds=ms=>Math.ceil(ms/1000);
const timer=ms=>Math.floor(seconds(ms)/60)+':'+String(seconds(ms)%60).padStart(2,'0');
const recent=()=>Object.fromEntries(Object.entries(S.days).sort(([a],[b])=>b.localeCompare(a)).slice(0,35));
const report=()=>({v:1,student:name,goalMinutes:cfg.minutes,writesPerCharacter:50,day:day(),updatedAt:S.at,
  days:recent(),...(junior?{hanzi:{...S.hanzi}}:{}),characters:JSON.parse(JSON.stringify(S.chars)),skills:JSON.parse(JSON.stringify(S.skills)),currentUnit:S.unit,focus:S.focus,
  draftLengths:Object.fromEntries(Object.entries(S.drafts).map(([k,t])=>[k.replaceAll('.','-'),[...t].length])),
  history:S.history.slice(-100),completed:Object.values(S.chars).filter(x=>x.n>=50).length});
function persist(change=false){
 pending||=change;
 const attempt=++saveId;
 const finish=ok=>{
   if(attempt!==saveId)return;
   storageFail=!ok;
   const msg=root?.querySelector('#saving');if(msg)msg.hidden=ok;
 };
 if(storage){
   S.savedAt=Math.max(Date.now(),(S.savedAt||0)+1);
   storage.saveChinese(S).then(()=>finish(true),()=>finish(false));
 }else{
   try{localStorage.setItem(KEY,JSON.stringify(S));finish(true);}catch{finish(false);}
 }
}
function flush(){
 if(!pending)return;
 pending=false;
 if(kid==='hana')window.dispatchEvent(new Event('hana:learning-changed'));
 else if(advanced)document.dispatchEvent(new Event('mochi:chinese'));
 else window.dispatchEvent(new Event('jonah:chinese'));
}
function repaint(){
 const d=today(),m=Math.min(cfg.minutes,Math.floor(d.ms/60000)),done=d.ms>=target;
 document.querySelectorAll('[data-hw-open]').forEach(b=>{
   if(b.dataset.hwOpen==='after'){b.hidden=done;return;}
   const t=b.querySelector('small'),p=b.querySelector('i');
   if(t)t.textContent=(done?'✓ ': '')+m+' / '+cfg.minutes+' min'+(junior?'':' · '+d.writes+' written');
   if(p)p.style.width=Math.min(100,d.ms*100/target)+'%';
 });
 const t=id('chineseTime');if(t){t.textContent=m+'/'+cfg.minutes+' min'+(done?' ✓':'');t.parentElement.classList.toggle('met',done);}
}
// Optional family sync stores aggregate counters only. Never send PINs, handwriting paths or essay text.
function cloud(){
 return {v:1,kid,at:S.at,unit:S.unit||'',focus:S.focus||'',days:recent(),...(junior?{hanzi:{...S.hanzi}}:{}),chars:S.chars,skills:S.skills};
}
function merge(a,b){
 const valid=x=>x?.v===1&&x.kid===kid;
 a=valid(a)?a:{};b=valid(b)?b:{};
 const newest=(Number(a.at)||0)>=(Number(b.at)||0)?a:b;
 const out={v:1,kid,at:Number(newest.at)||0,unit:String(newest.unit||'').slice(0,12),focus:String(newest.focus||'').slice(0,1)};
 function counters(field,pattern,keys){
   const result={};
   for(const key of new Set([...Object.keys(a[field]||{}),...Object.keys(b[field]||{})])){
     if(!pattern.test(key))continue;
     const item={};
     for(const k of keys){
       const v=Math.max(0,Math.floor(Number(a[field]?.[key]?.[k])||0),Math.floor(Number(b[field]?.[key]?.[k])||0));
       item[k]=k==='n'?Math.min(50,v):v;
     }
     if(field==='chars'){
       const last=(a.chars?.[key]?.last||0)>=(b.chars?.[key]?.last||0)?a.chars?.[key]:b.chars?.[key];
       if(last?.due){item.due=Number(last.due)||0;item.level=Math.min(5,Math.max(0,Number(last.level)||0));}
     }
     result[key]=item;
   }
   return result;
 }
 out.days=counters('days',/^\d{4}-\d{2}-\d{2}$/,Object.keys(blank()));
 out.chars=counters('chars',/^[㐀-鿿]$/,['n','recall','miss','last']);
 out.skills=counters('skills',/^(write|dictate|recognise|word|tone|order|read|cloze|picture|stroke|count|route|build|compare|match)$/,['tries','first']);
 if(junior){
   out.hanzi={};
   // Sync runs before the workbook is loaded; A1 has 24 tasks. B is the original book.
   const bookKey=/^(?:A(?:[1-9]|1[0-4])_(?:[0-9]|1[0-9]|2[0-3])|B(?:[1-9]|1[0-3])_(?:[0-9]|1[0-9]))$/;
   for(const src of [a.hanzi,b.hanzi]){
     for(const [key,value] of Object.entries(src||{})){
       if(bookKey.test(key)&&(value===1||value===-1)&&out.hanzi[key]!==1)out.hanzi[key]=value;
     }
   }
 }
 return out;
}
function accept(remote){
 if(remote?.kid!==kid||remote.v!==1)return;
 const m=merge(cloud(),remote);
 if(m.at>S.at&&!dialog?.open&&/^(?:[JH]|[1-6]\.)[0-9]{1,2}$/.test(m.unit)){
   if(!loaded||units.some(u=>u.id===m.unit)){S.unit=m.unit;S.focus=/^[㐀-鿿]$/.test(m.focus)?m.focus:'';S.batch=S.step=0;}
 }
 S.at=m.at;
 if(junior)S.hanzi=m.hanzi;
 for(const k of ['days','skills','chars']){
   for(const [key,values] of Object.entries(m[k]))Object.assign(S[k][key]??={},values);
 }
 persist();repaint();
}
function completed(){return today().ms>=target;}
window.FamilyChinese={ready,open:()=>open(),openBook:()=>open(junior),
 ...(junior?{bookPrompts,openRound:(round,onDone)=>open(false,{...round,onDone})}:{}),report,cloud,merge,accept,repaint,completed,get active(){return !!dialog?.open;},remaining:()=>Math.max(0,target-today().ms),target};
// Spoken questions and corrections use the same clock as writing. Once
// answered, only the actual response audio may earn more time.
let speech=null,waiting=false,answered=false,voicing=false;
let workbook,bookOnly=false,preview=null,dailyRound=null;
let dialog,root,view='',books,units,lex,ink,stories,W,modelWriter,token=0,later=0,activeAt=0,last=0,wasDay='',pause=false,extra=false,oldFocus;
const labels={early:'First words',base:'P1–2 review',bridge:'More practice',p3:'Primary 3',p5:'Primary 5',p6:'Primary 6'};
function load(file){
 return new Promise((ok,no)=>{const tag=document.createElement('script');tag.src=new URL(file+'.js?'+rev,files);tag.onload=ok;tag.onerror=no;document.head.append(tag);});
}
async function start(){
 window.HuawenBooks=[];
 await Promise.all(['writer','pinyin',...cfg.books,...(junior?['hanzi','hanzi-ink']:['read'])].map(load));
 books=cfg.books.map(n=>window.HuawenBooks.find(b=>b.name===n));
 units=books.flatMap(b=>b.units.map(u=>({...u,book:b.name})));
 ink=Object.assign({},...books.map(b=>b.ink));lex=Object.assign({},...books.slice().reverse().map(b=>b.lex));
 if(junior){
   workbook=window.JonahHanzi;
   Object.assign(ink,window.JonahHanziInk);
   Object.assign(window.HuawenPinyin,workbook.reading);
 }
 stories=window.HuawenReading||{};
 if(!units.some(u=>u.id===S.unit))S.unit=units[0].id;
 if(!ink[S.focus]||!units.find(u=>u.id===S.unit)?.w.includes(S.focus))S.focus='';
 loaded=true;
}
function mount(){
 dialog=document.createElement('dialog');dialog.id='hwClass'; dialog.setAttribute('aria-label',name+' · Chinese');
 dialog.style.cssText='position:fixed!important;inset:0!important;margin:0!important;width:100%!important;max-width:none!important;height:100%!important;max-height:none!important;padding:0!important;border:0!important;background:#f8f7f2!important;overflow:hidden!important;color:#1d3348!important;';
 document.body.append(dialog);

 const host=document.createElement('div');host.style.height='100%';dialog.append(host);root=host.attachShadow({mode:'open'});
 root.innerHTML='<link rel="stylesheet" href="'+new URL('class.css?'+rev,files)+'"><div class="room '+kid+'"><header><button id="leave" aria-label="Back to '+cfg.home+'">‹ <span>Home</span></button><b lang="zh-Hans">华文 <span>· '+name+'</span></b><button id="clock" title="Pause practice"></button></header><p id="saving" hidden>This lesson could not save in the browser. Keep it open. <button id="retrySave">Try saving again</button></p><main></main><nav></nav></div>';
 root.querySelector('#retrySave').onclick=()=>persist();
 root.querySelector('#leave').onclick=close;
 root.querySelector('#clock').onclick=()=>{if(!loaded)return;if(pause){resume();return;}tick();pause=true;pauseView();};
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 for(const event of ['pointerdown','keydown','input','wheel'])root.addEventListener(event,()=>{if(!pause){tick();waiting=false;activeAt=performance.now();}},true);
 root.addEventListener('click',event=>{
   const tone=event.target.closest('[data-tone]');
   if(tone){speak(tone.dataset.tone);return;}
   let b=event.target.closest('[data-do]'); if(!b||b.disabled||!loaded)return;
   const k=b.dataset.do;
   if(k==='shelf'||k==='hanzi'||k==='log')dailyRound=null;
   if(k==='today'){if(!pause){preview=null;bookOnly=false;}resume();}
   if(k==='shelf'){preview=null;bookOnly=false;shelf();}
   if(junior&&k==='hanzi')bookShelf();
   if(k==='read')library();
   if(k==='log'){preview=null;bookOnly=false;log();}
   if(k==='close')close();
 });
}
function tick(){
 if(!dialog?.open||!loaded)return;
 const now=performance.now(),d=day();
 if(wasDay!==d){wasDay=d;last=now;extra=false;repaint();}
 if(!pause&&!document.hidden&&['work','question','essay'].includes(view)&&last&&
    (voicing||(!waiting&&!answered&&now-activeAt<45000))){
   const elapsed=now-last;if(elapsed>0&&elapsed<4000){tally().ms+=Math.round(elapsed);pending=true;}
 }
 last=now;
 const left=Math.max(0,target-today().ms);
 const el=root.querySelector('#clock');
 el.textContent=(pause?'▶ ':left?'Ⅱ ':'✓ ')+(left?timer(left):cfg.minutes+' min');
 el.setAttribute('aria-label',(pause?'Resume':'Pause')+' Chinese · '+(left?timer(left)+' left':'target reached'));
}
function close(){
 dailyRound=null;tick();persist();flush();cancel();dialog.close();document.body.style.overflow=oldFocus;pause=false;repaint();
 document.dispatchEvent(new Event('huawen:return'));
}
async function open(showBook=false,round=null){
 if(dialog?.open)return;
 if(!dialog)mount();
 oldFocus=document.body.style.overflow;document.body.style.overflow='hidden';
 dialog.showModal();pause=false;wasDay=day();view='loading';last=activeAt=performance.now();
 root.querySelector('main').innerHTML='<section class="card">Opening Chinese…</section>';
 try{await ready;if(!loaded){loading??=start();await loading;}if(!dialog.open)return;
   tick();preview=null;bookOnly=showBook;dailyRound=round;extra=!round&&completed();
   if(showBook)bookShelf();else resume();
 }catch(e){console.error(e);loading=null;root.querySelector('main').innerHTML='<section class="card">The Chinese lessons could not open. Reconnect and try again. Your saved work is still here.</section>';}
}
function cancel(){
 token++; clearTimeout(later);speech?.end();
 try{W?.cancelQuiz();W?.pauseAnimation();}catch{} W?.releaseListeners?.();modelWriter?.releaseListeners?.();W=modelWriter=null;
 if(window.speechSynthesis) speechSynthesis.cancel();
}
const $=s=>root.querySelector(s);
const on=(sel,fn)=>{const el=$(sel);if(el)el.onclick=fn;};
const ct=(s,v)=>{const el=$(s);if(el)el.textContent=v;};
const btn=(txt,act,cls='')=>'<button type="button" class="'+cls+'" data-do="'+act+'">'+txt+'</button>';
function page(v,html,tab='today'){
 tick();cancel();waiting=answered=false;view=v;const main=$('main');main.innerHTML=html;main.scrollTop=0;pyMode();
 $('nav').innerHTML=pause?'':[['today','今日','Today'],['shelf','写字','Characters'],...(junior?[['hanzi','练习','Workbook']]:[['read','阅读','Stories']]),['log','进步','Progress']].map(([k,z,e])=>btn('<b lang="zh-Hans">'+z+'</b>'+e,k,k===tab?'on':'')).join('');
 $('#saving').hidden=!storageFail;
 tick();repaint();return token;
}
function pauseView(){page('pause','<section class="card centre"><h1>Rest your hand</h1><p>Your Chinese clock is paused.</p>'+btn('Continue','today','primary')+' '+btn('Home','close')+'</section>');tick();}
function speak(s,lang='zh-CN',prompt=false){
 speech?.end();
 if(!('speechSynthesis' in window)||!window.SpeechSynthesisUtterance){audioNote();return;}
 const t=token,voices=speechSynthesis.getVoices();
 const voice=voices.find(x=>/^zh[-_](CN|SG)|^cmn/i.test(x.lang))||voices.find(x=>/^zh/i.test(x.lang));
 if(voices.length&&!voice&&lang==='zh-CN'){audioNote();return;}
 speechSynthesis.cancel();const a=new SpeechSynthesisUtterance(s);a.lang=lang;if(voice&&lang==='zh-CN')a.voice=voice;
 a.rate=junior?.74:.87;
 const current=speech={end(){
   if(speech!==current)return;
   clearTimeout(current.guard);tick();speech=null;
   if(voicing||waiting)activeAt=performance.now();
   voicing=waiting=false;
   if(answered)persist();
 }};
 if(prompt){tick();waiting=true;}
 a.onstart=()=>{
   if(speech!==current||document.hidden||pause||!dialog.open)return;
   tick();waiting=false;voicing=true;activeAt=performance.now();
 };
 a.onend=current.end;
 a.onerror=e=>{
   if(speech!==current)return;
   current.end();
   if(t===token&&!['canceled','interrupted'].includes(e.error))audioNote();
 };
 current.guard=setTimeout(current.end,junior?12000:60000);
 try{speechSynthesis.speak(a);}catch{current.end();audioNote();}
}
function audioNote(){const el=$('#audio')||$('.toneStatus');if(el){el.hidden=false;el.textContent='No Mandarin voice. Use pinyin or add a device voice.';}}
const sound='<button id="listen" aria-label="Listen in Mandarin"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg> Listen</button>';
const note='<small id="audio" hidden></small>';
const row=()=>units.find(u=>u.id===S.unit)||units[0];
const info=(u,c)=>u.book==='hanzi'?workbook.lex[c]:books.find(b=>b.name===u.book).lex[c]||lex[c];
const unitName=u=>(u.book==='hanzi'?'Part '+u.part+' · Set '+u.id.slice(1):u.book==='early'?'Set '+u.id.slice(1):u.book==='p3'?'P3 · Lesson '+u.id.slice(1):'P'+u.id.split('.')[0]+' · Unit '+u.id.split('.')[1]);
const plans=junior?['write','recognise','tone']:advanced?['write','dictate','word','tone','cloze','read','essay']:['write','recognise','tone','dictate','read','order','essay'];
const rand=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
const skillName={compare:'Compare pictures',match:'Match a word',picture:'Picture',stroke:'Find the stroke',count:'Stroke count',route:'Character maze',build:'Build a character',write:'Handwriting',recognise:'Recognise',tone:'Pinyin',dictate:'Dictation',word:'Word choice',read:'Reading',cloze:'Vocabulary',order:'Build a sentence',essay:'Writing'};
function assign(){
 const u=row(),chars=[...u.w],due=chars.filter(c=>reps(c)<50);
 if(!due.length){
   const start=units.indexOf(u);const next=[...units.slice(start+1),...units.slice(0,start)].find(v=>[...v.w].some(c=>reps(c)<50));
   if(next){S.unit=next.id;S.cursor=0;S.round=0;return assign();}
 }
 // Work on a small set repeatedly. Revisit misses first, without losing a turn on the other letters.
 const pool=due.length?due.slice(0,junior?2:4):chars;
 const sorted=pool.sort((a,b)=>(S.chars[a]?.last||0)-(S.chars[b]?.last||0));
 return sorted[0];
}
function resume(){
 pause=false;last=activeAt=performance.now();
 if(dailyRound){
   if(day()!==dailyRound.day){close();return;}
   if(completed()||bookPrompts()>=dailyRound.end){
     const next=dailyRound.onDone;
     close();next();return;
   }
   const pick=workbook.daily(S.hanzi,day(),bookPrompts());
   bookTask(pick.set,pick.task);return;
 }
 if(!extra&&completed()){finish();return;}
 if(junior){
   // Keep older saved rounds intact. New learners alternate one character
   // (three prompts) with the existing early-character routine.
   if(S.bookLeft==null)S.bookLeft=S.step||S.focus||S.batch?0:3;
   if(preview&&!preview.task){bookShelf();return;}
   if(preview||bookOnly||S.bookLeft>0){
     const next=preview||workbook.next(S.hanzi);
     if(next){bookTask(next.set,next.task);return;}
     if(bookOnly){bookShelf();return;}
     S.bookLeft=0;
   }
 }
 if(!S.focus||!ink[S.focus]||(S.step===0&&reps(S.focus)>=50&&S.batch===0)){S.focus=assign();persist();}
 const u=row(),c=S.focus,mode=plans[S.step]||'write';
 if(['read','order','cloze','essay'].includes(mode)){
   const r=storyFor(u);
   if(!r){nextRound();return;}
   if(mode==='essay'&&S.round%3!==0){nextRound();return;}
   if(mode==='essay')essay(r,true);else story(r,mode,true);
 }else if(mode==='dictate'){
   // Test a due word first, including characters learned in earlier lessons.
   const due=Object.keys(S.chars).filter(k=>ink[k]&&S.chars[k].due&&S.chars[k].due<=Date.now()).sort((a,b)=>stat(a).due-stat(b).due);
   const test=due[0]||c;
   write(u.w.includes(test)?u:units.find(t=>t.w.includes(test)),test,true);
 }else if(mode==='write')write(u,c);
 else question(u,c,mode);
}
function nextRound(){
 if(junior)S.bookLeft=3;
 S.step=0;S.batch=0;S.round++;S.focus='';S.focus=assign();persist(true);flush();
 if(!extra&&completed()){finish();return;}
 resume();
}
function advance(){
 if(S.step===0&&S.batch<cfg.batch&&reps(S.focus)<50){persist();resume();return;}
 S.step++;if(S.step>=plans.length){nextRound();return;}persist(true);resume();
}
function finish(){
 const d=today();page('done','<section class="card centre"><div class="seal">好</div><h1>Well done, '+name+'!</h1><p>'+d.writes+' characters written today · '+d.independent+' from memory</p>'+btn('Back to '+cfg.home,'close','primary')+' <button id="more">Practise more</button></section>');persist(true);flush();
 on('#more',()=>{extra=true;resume();});
}
function record(mode,topic,first,more={}){
 const d=tally(),x=S.skills[mode]??={tries:0,first:0};
 x.tries++;d.attempts++;if(first){x.first++;d.first++;}
 S.at=Date.now();S.history.push({at:S.at,day:day(),unit:S.unit,skill:mode,topic,first,...more});S.history=S.history.slice(-120);
 if(!more.workbook&&!first&&topic.length===1&&!S.queue.includes(topic))S.queue.push(topic);
 if(!more.workbook&&first)S.queue=S.queue.filter(c=>c!==topic);S.queue=S.queue.slice(-48);
 persist(true);
}
function reward(){
 const d=tally();if(d.stars>=10)return '';
 try{
   if(advanced){window.dispatchEvent(new Event("huawen:coin"));}else addStar(1);
   d.stars++;return ' · +1 '+cfg.prize;
 }catch{return '';}
}
// Guided reading only. Never annotate a tone/recognition question, a hidden
// handwriting target, a placement item, or an unseen oral passage.
function annotated(text){
 const chars=Array.from(text), dict=window.HuawenPinyin||{}, syllables=[];
 for(let i=0;i<chars.length;){
   let n=Math.min(4,chars.length-i),py;
   while(n>0&&!(py=dict[chars.slice(i,i+n).join('')]))n--;
   if(!n){syllables.push('');i++;continue;}
   syllables.push(...py.split(' '));i+=n;
 }
 // Show spoken sandhi for 一 and 不, retaining the citation tone on the card.
 for(let i=0;i<chars.length-1;i++){
   const after=syllables[i+1],fourth=/[àèìòùǜ]/.test(after);
   if(chars[i]==='不'&&fourth)syllables[i]='bú';
   if(chars[i]==='一'&&syllables[i]==='yī'&&after&&chars[i-1]!=='第'&&
     !'二三四五六七八九十百千万加是'.includes(chars[i+1])&&chars[i-1]!=='加'){
     syllables[i]=chars[i-1]===chars[i+1]?'yi':fourth?'yí':'yì';
   }
 }
 return '<span class="han" lang="zh-Hans">'+chars.map((c,i)=>syllables[i]&&c!=='□'?'<ruby>'+safe(c)+'<rt lang="zh-Latn">'+safe(syllables[i])+'</rt></ruby>':safe(c)).join('')+'</span>';
}
const showPy=()=>S.showPinyin!==false;
function pyMode(){
 const main=$('main'),show=showPy();
 main.classList.toggle('no-pinyin',!show);
 const old=main.querySelector('#pyToggle');
 if(old)old.remove();
 if(!main.querySelector('ruby'))return;
 const toggle=document.createElement('button');
 toggle.type='button';toggle.id='pyToggle';toggle.setAttribute('aria-pressed',String(show));
 toggle.textContent=show?'Hide Pinyin':'Show Pinyin';
 toggle.onclick=()=>{
   S.showPinyin=!showPy();persist();
   main.classList.toggle('no-pinyin',!showPy());
   toggle.setAttribute('aria-pressed',String(showPy()));
   toggle.textContent=showPy()?'Hide Pinyin':'Show Pinyin';
   sizeWriters();
 };
 const bar=main.querySelector('.heading');
 if(bar)bar.append(toggle);else main.prepend(toggle);
}
function tones(){
 return '<details class="tones"><summary>四声 · Hear the four tones</summary>'+
 '<div class="tone-grid">'+[['妈','mā','→','High'],['麻','má','↗','Rising'],['马','mǎ','↘↗','Dip'],['骂','mà','↘','Falling']].map(([c,p,a,l])=>
 '<button type="button" data-tone="'+c+'"><b>'+p+' '+a+'</b><span lang="zh-Hans">'+c+'</span><small>'+l+'</small></button>').join('')+
 '</div><p>Tap, listen and repeat.</p><small role="status" class="toneStatus"></small></details>';
}
function heading(u,title){
 return '<div class="heading"><div><small>'+unitName(u)+' · '+safe(u.title)+'</small><h1>'+title+'</h1></div>'+btn('Choose set','shelf','light')+'</div>';
}
function dots(n,max){return '<div class="dots" aria-label="'+n+' of '+max+'">'+Array.from({length:max},(_,i)=>'<i class="'+(i<n?'fill':i===n?'next':'')+'"></i>').join('')+'</div>';}
function write(u,c,dictation=false,task=null){
 const a=info(u,c),d=stat(c),n=d.n,hidden=dictation||n>=35,soft=n>=15,outline=!hidden;
 const stage=dictation?'听写 · Dictation':hidden?'默写 · From memory':soft?'轻描 · Light trace':'描红 · Trace';
 const phrase=a[1],clue=phrase.replaceAll(c,'□'),say=(initial=false)=>speak((['为','弹','觉','倒','脏','仔','尽','漂','假','差','似','晃','量','得','数','系','着','的','了','重','谁','便','称','长'].includes(c)?'':c+'。')+phrase,'zh-CN',initial===true);
 const model=hidden?'<div class="mystery">'+safe(clue)+'</div>':'<div id="model" aria-label="Stroke demonstration"></div>';
 const title=dictation?'Fill in the missing character':junior?(hidden?'Write it!':'Follow the strokes'):'Write the character';
 const stamp=page('work',(task?bookHeading(u,task,title):heading(u,title))+'<div class="workspace"><section class="card source"><div class="example">'+model+'<div><div class="py">'+safe(a[0])+'</div><h2 lang="zh-Hans">'+(hidden?safe(clue):annotated(phrase))+'</h2><p>'+safe(a[2])+'</p></div></div>'+
   '<div class="actions">'+sound+'<button id="demo">'+(hidden?'Show me':'Watch')+'</button></div>'+note+
   (!hidden&&a[4]?'<p class="sample">'+annotated(a[4])+'</p>':'')+
   (task&&!hidden?'<div class="bWords" lang="zh-Hans">'+a[5].map(w=>'<button data-tone="'+w+'">'+annotated(w)+'</button>').join('')+'</div>':!hidden?tones():'')+'<div class="lifetime"><div class="spread"><b>'+stage+'</b><strong id="count">'+n+' / 50</strong></div><progress max="50" value="'+n+'"></progress><small>'+(!soft?'Trace to 15':!hidden?'Lighter guide to 35':'Write from memory to 50')+' · '+ink[c].strokes.length+' stroke'+(ink[c].strokes.length===1?'':'s')+'</small></div></section>'+
   '<section class="card padcard"><div class="spread"><b>'+(dictation?'No guide':junior?'Your turn':'This round')+'</b>'+(dictation?'':task?dots(task.again?1:0,2):dots(S.batch,cfg.batch))+'<button id="redo" aria-label="Start this character again">↺ Retry</button></div><div id="pad" lang="zh-Hans"></div><div id="hint" role="status">'+(hidden?'Write without a guide.':'Start on the highlighted stroke.')+'</div></section></div>',task&&bookOnly?'hanzi':'today');
 let helped=false,misses=0,finished=false,playing=false;
 const loadedData=(ch,done)=>done(ink[ch]);
 const modelEl=$('#model');let demo;
 function sample(){
   if(!modelEl)return;
   const side=modelEl.clientWidth||115;
   demo=modelWriter=HanziWriter.create(modelEl,c,{width:side,height:side,padding:side*.06,strokeColor:'#183950',outlineColor:'#e3e9ec',showCharacter:true,charDataLoader:loadedData,delayBetweenStrokes:165,strokeAnimationSpeed:1.25});
 }
 function again(){
   if(token!==stamp||finished||pause)return;
   const el=$('#pad');if(!el.clientWidth||!$('link').sheet){requestAnimationFrame(again);return;}
   if(!demo)sample();
   if(W){W.cancelQuiz();W.pauseAnimation();W.releaseListeners?.();}
   const size=el.clientWidth;el.replaceChildren();playing=false;
   const w=W=HanziWriter.create(el,c,{width:size,height:size,padding:size*.075,showCharacter:false,showOutline:outline,
     outlineColor:soft?'#e2e7eb':'#becfd9',strokeColor:'#163952',drawingColor:'#105bc5',highlightColor:'#11876d',
     drawingWidth:Math.max(9,size/24),strokeAnimationSpeed:1.6,delayBetweenStrokes:180,highlightOnComplete:false,
     charDataLoader:loadedData});
   const total=ink[c].strokes.length;
   w.quiz({showHintAfterMisses:hidden?3:2,highlightOnComplete:false,leniency:junior?1.25:advanced?.88:1,
      onMistake(x){if(stamp!==token||W!==w)return;misses++;helped=true;ct('#hint','Try stroke '+(x.strokeNum+1)+' again.');},
      onCorrectStroke(x){if(stamp!==token||W!==w)return;ct('#hint','✓ Stroke '+(x.strokeNum+1)+' / '+total);
        if(junior&&!hidden&&x.strokeNum+1<total)w.highlightStroke(x.strokeNum+1);},
      onComplete(){
        if(stamp!==token||W!==w||playing||finished||pause||!dialog.open)return;
        finished=true;tick();answered=true;const independent=hidden&&!helped&&!misses;
        const t=tally();t.writes++;if(independent)t.independent++;
        d.n=Math.min(50,d.n+1);d.last=Date.now();d.miss+=misses;if(independent)d.recall++;
        if(!dictation&&!task)S.batch++;
        if(dictation||d.n===50){
          const days=[1,3,7,14,28];
          d.level=independent?Math.min(days.length,(d.level||0)+1):0;
          d.due=d.last+(independent?days[d.level-1]*86400000:10*60000);
        }else if(misses>0||!d.due)d.due=d.last+(misses?10*60000:86400000);
        const bonus=t.writes%5===0||n===49?reward():'';
        record(dictation?'dictate':'write',c,!helped&&!misses,{unit:u.id,independent,guide:!hidden,misses,...(task?{workbook:task.id}:{})});
        ct('#count',d.n+' / 50');$('progress').value=d.n;
        ct('#hint',(n===49?'★ 50 complete!':junior?'Great! '+c:'✓ '+c+'  '+a[0])+bonus);$('#hint').className='good';
        $('#redo').disabled=true;$('#demo').disabled=true;
        if(!dictation){$('.dots')?.querySelector('.next')?.classList.add('fill');}
        if(task){
          bookMark(u,task,true);
          later=setTimeout(()=>{if(stamp===token)bookContinue();},840);return;
        }
        if(n===49||dictation||S.batch>=cfg.batch){
          // Commit the next prompt now, even if the child exits during feedback.
          S.step++;persist(true);flush();
          if(n===49&&!dictation){$('#hint').innerHTML='★ 50 complete! '+safe(c+bonus)+' <button id="go" class="primary">Next →</button>';on('#go',resume);return;}
        }
        later=setTimeout(()=>{if(stamp===token)resume();},dictation?1250:740);
      }
   });
   if(!hidden){w.highlightStroke(0);ct('#hint','Begin with stroke 1 of '+total+'.');}
 }
 if(task&&!hidden){
   const sample=$('.sample');
   if(sample)sample.innerHTML='<button class="bSample" data-tone="'+safe(a[4])+'">'+annotated(a[4])+'</button>';
 }
 on('#listen',say);
 on('#redo',()=>{if(finished)return;helped=true;again();});
 on('#demo',()=>{
   if(finished)return;helped=true;speak(phrase);
   if(demo){demo.animateCharacter();return;}
   if(!W||playing)return;playing=true;W.cancelQuiz();ct('#hint','Watch once. Then try it yourself.');
   const current=W;W.animateCharacter({onComplete:()=>{if(stamp===token&&current===W&&playing)later=setTimeout(()=>{if(stamp===token){ct('#hint','Your turn.');again();}},550);}});
 });
 requestAnimationFrame(again);
 if(junior||dictation||hidden||S.batch===0)say(junior);
}
function pickQuiz(u,c,mode){
 const pending=S.queue.find(v=>v!==c&&u.r.includes(v)&&lex[v]&&v.length===1);
 const pool=[...u.r],i=S.cursor%pool.length;
 const chosen=mode==='tone'?c:pending||pool[i];
 const values=x=>info(u,x),a=values(chosen);
 const askTone=mode==='tone',word=mode==='word';
 const key=x=>askTone?values(x)[0]:word?values(x)[1]:x;
 const expected=key(chosen);
 let other=rand([...new Set([...u.r,...u.w,...units.filter(x=>x.book===u.book).flatMap(x=>[...x.w])])])
   .filter(x=>values(x)[0]!==a[0]&&values(x)[1]!==a[1]&&values(x)[2]!==a[2]).map(key);
 if(askTone){
   const vowels=['aāáǎà','eēéěè','iīíǐì','oōóǒò','uūúǔù','üǖǘǚǜ'];
   const series=vowels.find(s=>[...s.slice(1)].some(x=>expected.includes(x)));
   if(series){const vowel=[...series.slice(1)].find(x=>expected.includes(x));other=rand([...series.slice(1)].map(v=>expected.replace(vowel,v)).filter(x=>x!==expected));}
 }
 const q=askTone?'Which pinyin fits?':word?'Which word matches?':junior?'Find the character':'Choose the missing character';
 const prompt=askTone?chosen:word?a[2]:a[1].replaceAll(chosen,'□');
 const clue=askTone?a[1]+' · '+a[2]:word?'听一听 · Listen if you need a clue':a[0]+' · '+(junior?a[3]||a[2]:a[2]);
 return {chosen,q,prompt,clue,answer:expected,choices:rand([expected,...[...new Set(other)].filter(x=>x!==expected).slice(0,junior?1:advanced?3:2)]),explain:chosen+'  '+a[0]+' · '+a[1]+' · '+a[2],audio:a[1]};
}
function question(u,c,mode){
 const q=pickQuiz(u,c,mode);
 const html=heading(u,q.q)+'<section class="card centre"><h2 class="big">'+safe(q.prompt)+'</h2><p class="meaning">'+safe(q.clue)+'</p>'+sound+note;
 choice(html,q,mode,q.chosen,()=>{if(mode!=='tone')S.cursor++;advance();},'today');
 on('#listen',()=>speak(q.audio));if(junior)speak(q.chosen+'。'+q.audio,'zh-CN',true);
}
function choice(html,q,mode,subject,next,tab){
 const a=q.choices;
 page('question',html+'<div class="choices '+(mode==='read'?'long':'')+'">'+a.map((x,i)=>'<button data-option="'+i+'">'+safe(x)+'</button>').join('')+'</div><div id="reply" role="status"></div></section>',tab);
 let tried=false,locked=false;
 root.querySelectorAll('[data-option]').forEach((b,i)=>b.onclick=()=>{
   if(locked)return;const ok=a[i]===q.answer;
   if(!tried)record(mode,subject,ok,{selected:a[i],answer:q.answer});
   if(!ok){tried=true;b.disabled=true;b.classList.add('miss');ct('#reply',junior?'Listen and try again.':'Try again. Look for a clue in the words.');if(q.audio)speak(q.audio);return;}
   locked=true;tick();answered=true;b.classList.add('right');
   $('#reply').innerHTML='<p>'+(tried?'Now you have it. ':'✓ ')+annotated(q.explain)+'</p><button class="primary" id="go">Next →</button>';
   if(!$('#pyToggle'))pyMode();if(q.audio)speak(q.audio);$('#go').focus({preventScroll:true});$('#go').scrollIntoView({block:'nearest'});on('#go',next);
 });
}
function storyFor(u){
 let list=Object.keys(stories).filter(x=>advanced?/^[56]/.test(x):x[0]==='H');
 if(!list.length)return null;
 let base=list.indexOf(u.id);if(base<0)base=0;
 const id=list[(base+S.round)%list.length];return units.find(x=>x.id===id);
}
function library(){
 const list=units.filter(x=>stories[x.id]&&(advanced||x.id.startsWith('H')));
 page('library','<div class="heading"><h1>阅读 · Stories</h1></div><section class="card list">'+list.map(u=>'<button data-read="'+u.id+'"><b>'+unitName(u)+' · '+u.title+'</b><small>'+safe(stories[u.id][0].slice(0,22))+'…</small><span>'+(S.answered[u.id]?'✓ ':'')+'›</span></button>').join('')+'</section>','read');
 root.querySelectorAll('[data-read]').forEach(b=>b.onclick=()=>story(units.find(u=>u.id===b.dataset.read),'read',false));
}
function story(u,mode,daily){
 const [passage,q,yes,b,c,why,extraTask]=stories[u.id],top=heading(u,mode==='cloze'?'选词填空 · Choose a word':mode==='order'?'排句子 · Build a sentence':'阅读理解 · Read and think');
 const tab=daily?'today':'read',next=()=>{if(mode==='read')S.answered[u.id]=1;persist(true);
   if(daily)return advance();
   if(mode==='read')return story(u,u.id.startsWith('H')?'order':'cloze',false);essay(u,false);};
 if(mode==='order'){
  const tokens=extraTask.split('/'),order=rand(tokens);if(order.join('')===tokens.join(''))order.push(order.shift());
  page('question',top+'<section class="card"><p>Tap the words in order. Tap a word again to put it back.</p><div id="sentence"></div><div class="choices" id="pieces"></div><div id="reply" role="status"></div><button id="check" class="primary">Check</button></section>',tab);
  let built=[],missed=false;
  function paint(){
    $('#sentence').innerHTML=built.map((x,i)=>'<button data-back="'+i+'">'+safe(order[x])+'</button>').join('');
    $('#pieces').innerHTML=order.map((x,i)=>built.includes(i)?'':'<button data-pick="'+i+'">'+safe(x)+'</button>').join('');
    root.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{built.splice(+b.dataset.back,1);paint();});
    root.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{built.push(+b.dataset.pick);paint();});
    $('#check').disabled=built.length!==order.length;
  }
  paint();on('#check',()=>{
    const text=built.map(i=>order[i]).join(''),answer=tokens.join(''),ok=text===answer;
    if(!missed)record('order',u.id,ok);
    if(!ok){missed=true;ct('#reply','Try this order · '+answer);speak(answer);built=[];paint();return;}
    speak(answer);ct('#reply','✓ '+answer);$('#sentence').textContent=answer;ct('#check','Next →');on('#check',next);
  });return;
 }
 const [sentence,correct,bad,worse]=extraTask.split('/'),gap=mode==='cloze';
 const html=top+'<section class="card"><p class="passage">'+safe(gap?sentence:passage)+'</p>'+sound+note+'<h2>'+(gap?'哪个词语最恰当？':safe(q))+'</h2>';
 choice(html,{choices:rand(gap?[correct,bad,worse]:[yes,b,c]),answer:gap?correct:yes,explain:gap?sentence.replace('□',correct):why},mode,u.id,next,tab);
 on('#listen',()=>speak(gap?sentence.replace('□','空格'):passage));
}
function essay(u,daily){
 const [passage,,,,,, ,prompt]=stories[u.id],high=!u.id.startsWith('H');
 page('essay',heading(u,high?'写作 · Write a response':'写话 · Your turn')+'<section class="card"><h2 class="question">'+safe(prompt)+'</h2><details><summary>Read the passage</summary><p class="passage">'+safe(passage)+'</p></details>'+
 '<textarea lang="zh-Hans" rows="6" maxlength="1600" aria-label="Chinese draft" placeholder="'+(high?'先写下你的想法，再用细节说明。':'我想写……')+'"></textarea><small id="size"></small>'+
 '<details open><summary>Self-check · 自评</summary>'+ (high?['我回应了题目的要求。','我用具体的动作、对话或例子说明想法。','我检查了段落、用词和标点。']:['我写了完整的句子。','我检查了汉字和标点。']).map(t=>'<label><input type="checkbox">'+t+'</label>').join('')+'</details><p id="reply"></p>'+
 '<div class="actions"><button class="primary" id="submit">Review writing</button><button id="skip">Save for later</button></div></section>',daily?'today':'read');
 const area=$('textarea');area.value=S.drafts[u.id]||'';
 const count=()=>(area.value.match(/[\u3400-\u9fff]/g)||[]).length;
 const paint=()=>ct('#size',count()+' 字 · Draft stays on this device');
 paint();area.oninput=()=>{S.drafts[u.id]=area.value;S.at=Date.now();persist(true);paint();};
 const next=()=>daily?advance():library();
 on('#submit',()=>{
  if(!count()){ct('#reply','Try a sentence in Chinese, or save this prompt for later.');return;}
  if(!/[。！？]/.test(area.value)){ct('#reply','Add a Chinese sentence ending such as 。');return;}
  if($('input:not(:checked)')){ct('#reply','Read your work once more and tick the self-checks.');return;}
  S.answered['draft'+u.id]=count();S.at=Date.now();persist(true);ct('#reply','Saved for a grown-up to review. No automatic grade.');ct('#submit','Next →');on('#submit',next);
 });on('#skip',next);
}
// A visit from Practise stays in the book. Today returns to the mixed routine.
// Replaying a cleared set never removes credit for the first pass.
function bookShelf(part){
 const next=workbook.next(S.hanzi);
 part=part||preview?.set.part||next?.set.part||1;
 preview=null;bookOnly=false;
 const groups=[1,2].map(p=>workbook.sets.filter(u=>u.part===p));
 const group=groups[part-1],current=group.find(u=>!workbook.cleared(u,S.hanzi));
 const tabs=groups.map((sets,i)=>{
   const n=sets.filter(u=>workbook.cleared(u,S.hanzi)).length;
   return '<button type="button" data-part="'+(i+1)+'" aria-pressed="'+(part===i+1)+'">Part '+(i+1)+
     '<small>'+n+' / '+sets.length+' sets cleared</small></button>';
 }).join('');
 page('shelf','<div class="heading"><div><small>写汉字 · 64 characters</small><h1>Chinese workbook</h1></div>'+
 btn('Today','today','light')+'</div><section class="card bIndex">'+
 '<div class="bParts" role="group" aria-label="Workbook part">'+tabs+'</div>'+
 (current?'<button type="button" id="bookPlay" class="primary">Continue · '+safe(current.title)+' →</button>':
   '<h2>★ Part '+part+' cleared!</h2>')+
 '<div class="bSets">'+group.map((u,i)=>{
   const n=u.tasks.filter(t=>S.hanzi[t.id]===1).length,done=n===u.tasks.length;
   return '<button type="button" data-unit="'+u.id+'" class="'+(done?'met':current===u?'current':'')+'">'+
     '<small>'+(i+1)+' · '+safe(u.title)+'</small><b lang="zh-Hans"'+(u.w.length>4?' class="wide"':'')+'>'+u.w+'</b>'+
     '<span>'+(done?'✓ Play again':n+' / '+u.tasks.length+' ›')+'</span></button>';
 }).join('')+'</div></section>','hanzi');
 root.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>bookShelf(Number(b.dataset.part)));
 function begin(u){
   bookOnly=true;extra=completed();
   preview={set:u,task:u.tasks.find(t=>!S.hanzi[t.id])||u.tasks.find(t=>S.hanzi[t.id]!==1)||u.tasks[0],
     replay:workbook.cleared(u,S.hanzi)};
   resume();
 }
 on('#bookPlay',()=>begin(current));
 root.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>begin(group.find(u=>u.id===b.dataset.unit)));
}
function bookMark(u,task,ok){
 const d=tally();
 d.bookPrompts=(d.bookPrompts||0)+1;
 const review=preview?.replay;
 if(!review&&S.hanzi[task.id]!==1)S.hanzi[task.id]=ok?1:-1;
 if(dailyRound){
   // Preserve the current basic-character lesson. Resume it after this block.
   S.bookLeft=0;
 }else if(!bookOnly)S.bookLeft=Math.max(0,S.bookLeft-1);
 if(preview){
   preview.task=preview.single?null:review?u.tasks[u.tasks.indexOf(task)+1]:
     u.tasks.find(t=>!S.hanzi[t.id])||u.tasks.find(t=>S.hanzi[t.id]!==1);
 }
 S.at=Date.now();persist(true);flush();
}
function bookContinue(){
 if(dailyRound){resume();return;}
 if(!extra&&completed()){finish();return;}
 if(preview&&!preview.task){bookShelf();return;}
 resume();
}
function bookHeading(u,task,label){
 const labelText=dailyRound?'Part '+u.part+' · Round '+dailyRound.number+' · '+(dailyRound.size-dailyRound.end+bookPrompts()+1)+' of '+dailyRound.size:
    unitName(u)+' · '+safe(u.title)+' · '+(u.tasks.indexOf(task)+1)+'/'+u.tasks.length;
 return '<div class="heading bHead"><div><small>'+labelText+'</small>'+
 '<h1>'+label+'</h1></div>'+btn('Sets','hanzi','light')+'</div>';
}
// The glyph, partial stroke sequences and the finger-writing pad use the same paths.
function glyph(c,seq,highlight){
 const paths=ink[c].strokes,indices=seq||paths.map((_,i)=>i);
 return '<svg aria-hidden="true" viewBox="0 0 1024 1024"><g transform="translate(0 900) scale(1 -1)">'+
 indices.map(i=>'<path fill="'+(highlight===i?'#ce4916':highlight!=null?'#aec9dc':'currentColor')+'" d="'+paths[i]+'"/>').join('')+'</g></svg>';
}
function sequence(c,list){
 return list.map((v,i)=>glyph(c,list.slice(0,i+1))).join('');
}
function bookTask(u,task){
 const {kind,c,line,pic,help}=task;
 if(kind==='write'){write(u,c,false,task);return;}
 const a=workbook.lex[c];
 let title,body='',prompt,feedback=c,expected=c,options,caption=c,paint=safe;
 const clue=(picture,question,text)=>'<div class="bPic" aria-hidden="true">'+picture+'</div><div class="bLine" lang="zh-Hans">'+
 question+'</div><p>'+safe(text)+'</p>';
 if(kind==='tone'){
   const q=pickQuiz(u,c,'tone');
   title='Which pinyin fits?';prompt=(c==='长'?'':c+'。')+a[1];feedback=prompt;
   body=clue(a[3],'<b>'+c+'</b>',a[2]);options=q.choices;expected=a[0];
   caption=c+' · '+a[1];
 }else if(kind==='match'){
   title='Match the word';options=task.options;expected=task.word;
   body=clue(pic,'',help);
   prompt='看图，找一找。'+task.word;feedback=caption=task.word;
 }else if(kind==='compare'){
   const size='大小'.includes(c),pair=size?'大小':'上下',index=pair.indexOf(c);
   options=[...pair];title=size?'Big or small?':'Above or below?';
   const pics=task.pics.map((icon,i)=>'<span'+(index===i?' class="target"':'')+'>'+icon+'</span>').join('');
   body='<div class="bScene '+(size?'size':'position')+(task.flip?' flip':'')+'" aria-hidden="true">'+pics+'</div>'+
     '<p>Look at the '+safe(help)+'.</p>';
   prompt=task.name+(size?'是大的，还是小的？':'在上面，还是在下面？');
   feedback=caption=task.name+(size?'比较'+c:'在'+c+'面')+'。';
 }else if(kind==='stroke'){
   title='Find stroke '+task.n;prompt=c+'。找出第'+task.n+'笔。';
   expected=task.n;options=task.options;caption=c+' · Stroke '+task.n;
   body='<div class="bGlyph">'+glyph(c)+'</div><p>Which orange stroke is number '+task.n+'?</p>';
   paint=x=>glyph(c,null,x-1);feedback=c+'。第'+task.n+'笔。';
 }else if(kind==='count'){
   title='How many strokes?';prompt=c+'。一共有几画？';
   expected=ink[c].strokes.length;options=[expected-1,expected,expected+1];
   body='<div class="bGlyph">'+glyph(c)+'</div>';feedback=c+'。一共'+expected+'画。';caption=c+' · '+expected+' strokes';
 }else if(kind==='order'){
   title='Choose the stroke order';prompt=c+'。哪个笔顺是对的？';
   expected=ink[c].strokes.map((_,i)=>i);
   const wrong=expected.slice(),[i,j]=task.swap;
   [wrong[i],wrong[j]]=[wrong[j],wrong[i]];
   options=[expected,wrong];paint=x=>sequence(c,x);
   body='<div class="bGlyph">'+glyph(c)+'</div>';feedback=c+'。笔顺对了。';
 }else if(kind==='route'){
   title='Follow '+c+' to the flag';prompt='从小鱼出发。沿着'+c+'字走，走到小旗。';
   body='<div class="bMaze" lang="zh-Hans">'+task.map.join('').split('').map((s,i)=>
     '<button type="button" data-cell="'+i+'">'+(i===0?'🐟 ':'')+s+(i===11?' 🚩':'')+'</button>').join('')+'</div>';
   feedback='到啦！'+c+'。'+a[1];caption=c+' · '+a[1];
 }else{
   title=kind==='build'?'Build the character':kind==='picture'?'Match the picture':'Fill the gap';
   options=[...task.options];
   const full=line.replaceAll('□',c);
   caption=kind==='build'?full:kind==='picture'?c+' · '+a[1]:full;
   prompt=kind==='build'?(c==='舌'?'千和口合起来是什么字？':'舌。找出'+(c==='千'?'上':'下')+'面的字。'):
     kind==='picture'?'听一听，找一找。'+c+'。':'填一填。'+full.replace(' · ','。');
   feedback=kind==='build'?'千加口，舌。':kind==='picture'?c+'。'+a[1]:full.replace(' · ','。');
   body=clue(pic,kind==='build'?safe(line):annotated(line),help);
 }
 const choices=options?rand(options):[];
 const stamp=page('question',bookHeading(u,task,title)+'<section class="card centre bQuiz">'+body+
   '<div>'+sound+note+'</div>'+(options?'<div lang="zh-Hans" class="choices b-'+kind+'">'+choices.map((x,i)=>
   '<button type="button" data-book-choice="'+i+'"'+(['stroke','order'].includes(kind)?' aria-label="Option '+(i+1)+'"':'')+'>'+paint(x)+'</button>').join('')+'</div>':'')+
   '<div id="reply" role="status"></div></section>',bookOnly?'hanzi':'today');
 let missed=false,locked=false;
 function check(b,ok,answer){
   if(locked||stamp!==token||b.disabled)return;
   if(!missed)record(kind,c,ok,{unit:u.id,workbook:task.id,selected:answer,answer:kind==='order'?c:expected});
   if(!ok){
     missed=true;b.disabled=true;b.classList.add('miss');
     ct('#reply','Listen and try again.');speak('再试一次。'+prompt);return;
   }
   locked=true;tick();answered=true;b.classList.add('right');
   bookMark(u,task,!missed);
   $('#reply').innerHTML='<p>✓ '+annotated(caption)+'</p><button class="primary" id="go">Next →</button>';
   if(!$('#pyToggle'))pyMode();speak(feedback);on('#go',bookContinue);
   $('#go').focus({preventScroll:true});$('#go').scrollIntoView({block:'nearest'});
 }
 if(kind==='route'){
   let at=-1;
   const cells=[...root.querySelectorAll('[data-cell]')];
   const adjacent=i=>at<0?i===0:Math.abs(i%4-at%4)+Math.abs(Math.floor(i/4)-Math.floor(at/4))===1;
   const update=()=>cells.forEach((b,i)=>{
     b.disabled=!adjacent(i)||b.classList.contains('right')||b.classList.contains('miss');
   });
   update();
   cells.forEach((b,i)=>b.onclick=()=>{
     if(b.disabled||locked||stamp!==token)return;
     const s=task.map[Math.floor(i/4)][i%4];
     if(s!==c||i===cells.length-1){check(b,s===c,s);return;}
     at=i;b.classList.add('right');ct('#reply','');update();speak(c);
   });
 }else{
   root.querySelectorAll('[data-book-choice]').forEach((b,i)=>b.onclick=()=>check(b,choices[i]===expected,choices[i]));
 }
 on('#listen',()=>speak(prompt));speak(prompt,'zh-CN',true);
}
function shelf(chosen){
 const u=units.find(t=>t.id===chosen)||row();
 const rows=units.filter(t=>t.book===u.book),complete=x=>[...x.w].filter(c=>reps(c)>=50).length;
 const list=(chars,canWrite)=>'<div class="tiles">'+[...chars].map(c=>'<button data-char="'+c+'" data-write="'+Number(canWrite)+'" class="'+(canWrite&&reps(c)>=50?'met':'')+'"><strong>'+c+'</strong><small>'+safe(info(u,c)[0])+'</small>'+(canWrite?'<progress value="'+reps(c)+'" max="50"></progress><small>'+reps(c)+'/50</small>':'')+'</button>').join('')+'</div>';
 page('shelf','<div class="heading"><h1>写字 · Choose a set</h1>'+btn('Resume','today','primary')+'</div><section class="card">'+
  tones()+'<div class="selectors"><select id="book" aria-label="Chinese course">'+cfg.books.map(k=>'<option '+(k===u.book?'selected':'')+' value="'+k+'">'+labels[k]+'</option>').join('')+'</select><select id="set" aria-label="Unit">'+rows.map(t=>'<option value="'+t.id+'" '+(u.id===t.id?'selected':'')+'>'+unitName(t)+' · '+t.title+' ('+complete(t)+'/'+t.w.length+')</option>').join('')+'</select></div>'+
  '<div class="spread"><h2>识写字 · Write</h2><button id="here" class="primary">Start set →</button></div>'+list(u.w,true)+
  (u.book==='p3'?'<h2>识读字 · Read</h2><p>Tap for sound and meaning. Reading does not count as handwriting.</p><div id="lookup" role="status"></div>'+note+list(u.r,false):'')+'</section>','shelf');
 $('#book').onchange=e=>shelf(units.find(t=>t.book===e.target.value).id);
 $('#set').onchange=e=>shelf(e.target.value);
 function choose(c){
   if(junior){preview=null;bookOnly=false;S.bookLeft=0;}
   S.unit=u.id;S.focus=c;S.step=0;S.batch=0;S.cursor=0;S.round=0;extra=completed();persist(true);
   if(c&&reps(c)>=50){write(u,c);return;}resume();
 }
 on('#here',()=>choose([...u.w].find(c=>reps(c)<50)||u.w[0]));
 root.querySelectorAll('[data-char]').forEach(b=>b.onclick=()=>{
  const c=b.dataset.char;
  if(b.dataset.write==='1'){choose(c);return;}
  const a=info(u,c);speak(c+'。'+a[1]);ct('#lookup',c+' · '+a[0]+' · '+a[1]+' · '+a[2]);
  root.querySelectorAll('[data-write="0"] small').forEach(t=>t.textContent=info(u,t.parentNode.dataset.char)[0]);
  b.querySelector('small').textContent=a[2];
 });
}
function log(){
 const d=today(),all=Object.values(S.chars),pool=new Set([...units,...(workbook?.sets||[])].flatMap(u=>[...u.w]));
 const old=read('hw-profiles',[]),profile=Array.isArray(old)?old.filter(p=>!p.del&&String(p.name).trim().toLowerCase()===kid):[];
 const last=S.history.slice(-7).reverse();
 page('log','<div class="heading"><h1>进步 · My progress</h1>'+btn('Resume','today','primary')+'</div><section class="card"><h2>'+name+' · '+cfg.title+'</h2>'+
 '<p>Today · '+Math.floor(d.ms/60000)+' of '+cfg.minutes+' minutes · '+d.writes+' written · '+d.independent+' from memory</p>'+
 '<p>'+all.filter(x=>x.n>=50).length+' of '+pool.size+' characters at 50. Earn one '+cfg.prize+' every five writes or when a character reaches 50, up to ten a day.</p>'+
 (junior?'<p>Chinese workbook · '+bookPrompts()+' exercises today · '+workbook.sets.filter(u=>workbook.cleared(u,S.hanzi)).length+' / '+workbook.sets.length+' sets cleared. '+btn('Open workbook','hanzi')+'</p>':'')+
 '<h2>Writing stages</h2><p>1–15 · Trace &nbsp; 16–35 · Faint guide &nbsp; 36–50 · Memory</p><p>Every complete character counts. A memory success needs a first try with no help.</p>'+
 '<div class="tiles">'+Object.keys(S.chars).filter(c=>ink[c]&&reps(c)).sort((a,b)=>S.chars[b].last-S.chars[a].last).map(c=>'<button data-again="'+c+'"><strong>'+c+'</strong><small>'+reps(c)+'/50</small><small>'+stat(c).recall+' recalled</small></button>').join('')+'</div>'+
 '<h2>Recent practice</h2>'+last.map(x=>'<p class="spread"><b>'+safe(skillName[x.skill])+' · '+safe(x.topic)+'</b><span>'+(x.independent?'From memory':!x.first?'With help':x.guide?'Traced':'First try')+'</span></p>').join('')+
 '<details><summary>Daily practice log</summary>'+Object.entries(recent()).map(([k,t])=>'<p>'+safe(k)+' · '+timer(t.ms)+' · '+t.writes+' writes · '+t.independent+' recalled</p>').join('')+'</details>'+
 (profile.length===1?'<details><summary>Bring in my earlier 华文馆 writing</summary><p>Keep the higher count for each matching character. The old profile stays unchanged.</p>'+(profile[0].pin?'<input id="pin" type="password" inputmode="numeric" placeholder="华文馆 PIN" maxlength="4" autocomplete="off">':'')+'<button id="bring">Import my counts</button><p id="result"></p></details>':'')+
 '</section>','log');
 root.querySelectorAll('[data-again]').forEach(b=>b.onclick=()=>{
   const c=b.dataset.again;
   if(junior&&workbook.lex[c]){
     const set=workbook.sets.find(u=>u.w.includes(c));
     bookOnly=true;preview={set,task:set.tasks.find(t=>t.c===c),replay:true,single:true};
     extra=completed();resume();return;
   }
   if(junior)S.bookLeft=0;
   S.focus=c;S.unit=units.find(u=>u.w.includes(c)).id;S.step=S.batch=S.round=0;persist();extra=completed();write(row(),c);
 });
 on('#bring',()=>{
   const p=profile[0];if(p.pin&&$('#pin').value!==p.pin){ct('#result','Check your earlier PIN.');return;}
   const prior=read('u'+p.id+':p1-progress',{});let imported=0;
   for(const c of pool){const n=Number(prior[c]);if(Number.isInteger(n)&&n>reps(c)){stat(c).n=Math.min(50,n);imported++;}}
   S.at=Date.now();persist(true);flush();log();const el=$('#result');el.parentNode.open=true;el.textContent='Updated '+imported+' character counts.';
 });
}
document.addEventListener('click',event=>{if(event.target.closest?.('[data-hw-open]'))open();});
window.addEventListener('storage',event=>{if(event.key===KEY&&event.newValue){
 const incoming=read(KEY,null);if(!incoming||(storage&&storage.newer(S,incoming)))return;
 if(dialog?.open){tick();pause=true;cancel();dailyRound=null;preview=null;bookOnly=false;S=Object.assign(fresh(),incoming);pauseView();}else S=Object.assign(fresh(),incoming);repaint();
}});
document.addEventListener('visibilitychange',()=>{if(!dialog?.open)return;if(document.hidden){tick();speech?.end();persist();flush();}last=activeAt=performance.now();});
window.addEventListener('pagehide',()=>{if(dialog?.open){tick();persist();flush();}});
let heart=0;
setInterval(()=>{if(dialog?.open&&!pause&&!document.hidden){tick();if(++heart%5===0&&(pending||storageFail))persist();}else if(!dialog?.open&&wasDay!==day()){wasDay=day();repaint();}},1000);
function sizeWriters(){
 if(!dialog?.open)return;
 for(const [pen,sel,pad] of [[W,'#pad',.075],[modelWriter,'#model',.06]]){
   const width=$(sel)?.clientWidth;
   if(pen&&width&&pen.target.node.getAttribute('width')!==String(width))pen.updateDimensions({width,height:width,padding:width*pad});
 }
}
window.addEventListener('resize',sizeWriters);
repaint();
document.dispatchEvent(new Event('huawen:ready'));
})();
