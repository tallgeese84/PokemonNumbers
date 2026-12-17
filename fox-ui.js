/* Jonah's pet, Buddy (v104), like Mochi in Euna's app. He chooses the animal (buddies.js): the fox lives in a forest
   clearing, the orcas swim round a fish tank (buddy-world.js). Buddy moves about by himself (buddy-stage.js), and
   Jonah can look after him any time: food, a bath, play, a nap and cuddles are free; shells or leaves from learning
   buy extra treats, toys and things to wear. Needs never turn sad (fox-core.js). The same 3D Buddy waves on the home
   screen and cheers beside the questions. Everything is spoken and shown in pictures: Jonah cannot read yet.
   Ids and storage keys still say "fox" so saved progress carries over. */
function createFox(){
 'use strict';
 const X=PokeFox,BB=PokeBuddies,SEA=PokeSea,$=id=>document.getElementById(id),KEY='pokemath_fox_v1';
 let state=X.freshState();try{state=X.mergeState(state,JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){}
 function save(){state.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}if(typeof schedulePush==='function')schedulePush();}
 const foxName=()=>state.name||'Buddy';
 /* v110: the sea buddies are collected (he starts with the great white); a buddy he does not have yet becomes the great white */
 function ownBuddy(){if(state.animal&&!SEA.canBuddy(state,BB.get(state.animal).id)){state.animal='shark';return true;}return false;}
 if(ownBuddy())save();
 const mine=()=>BB.LIST.filter(b=>SEA.canBuddy(state,b.id));
 const an=w=>(/^[aeiou]/i.test(w)?'an ':'a ')+w;
 const listSay=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' or '+a[a.length-1];
 // Visiting the shark tank does not overwrite a different saved lesson buddy.
 let visitingShark=false;
 const shark=()=>BB.get(state.animal==='hammerhead'?'hammerhead':'shark');
 const buddy=()=>visitingShark?shark():BB.get(state.animal),cur=()=>buddy().cur,care=()=>buddy().care;
 const kid=()=>(typeof childName!=='undefined'&&childName)||'Jonah';
 const ico=n=>{try{return PokeVisuals.icon(n);}catch(e){return '';}};
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const speak=(t,i=true)=>{try{say(t,i);}catch(e){}};
 const day=()=>PokeLearning.dayKey(Date.now());
 function pet(){state.pet=X.petAdvance(state.pet,Date.now(),day());return state.pet;}

 /* Learning progress → milestones and tricks. Reading routes and maths Gym badges, rebuilt from synced records. */
 function progress(){
  try{const s=adventure.tracker?.sessions||{};
   const r=PokeReadingCore.withSessions(reading.state,s),routes=Object.keys(r.passed||{}).length;
   const m=PokeMathPath.withSessions(mathPath.state,s),badges=Object.keys(m.badges||{}).length;
   return {routes,badges,points:X.points(routes,badges)};}catch(e){return {routes:0,badges:0,points:0};}
 }
 let progCache=null,progAt=0;
 function progressCached(){const now=Date.now();if(!progCache||now-progAt>3000){progCache=progress();progAt=now;}return progCache;}
 /* Every star he earns anywhere drops a shell (a leaf for the fox); a focused round adds a few more. */
 function earn(n){if(n>0){state.earned+=n;save();updateHomeBadge();if(mode==='fox')drawUI();}}

 /* ---------- choosing a buddy: spoken, with big pictures ---------- */
 const pickM=document.createElement('div');pickM.id='buddyPick';pickM.className='adventure-modal focus-break';pickM.hidden=true;
 pickM.innerHTML='<div class="adventure-dialog focus-dialog buddy-pick" role="dialog" aria-modal="true" aria-labelledby="buddyPickTitle"><button class="btn icon focus-listen" id="buddyPickListen" aria-label="Hear it again">'+ico('listen')+'</button>'+
  '<h2 id="buddyPickTitle">Who is your buddy?</h2><div class="buddy-choices">'+
  BB.LIST.map(b=>'<button class="btn buddy-choice" data-buddy="'+b.id+'" aria-label="'+b.name[0].toUpperCase()+b.name.slice(1)+'"><img src="'+b.pic+'" alt=""></button>').join('')+
  '</div><button class="btn secondary focus-home" id="buddyPickBack" aria-label="Back home">'+ico('home')+'</button></div>';
 document.body.append(pickM);
 let pickDone=null,pickSaid='',picking=false;
 function openPick({first=false,done=null}={}){
  pickDone=done;picking=false;pickM.hidden=false;
  pickM.querySelectorAll('.buddy-choice').forEach(b=>{b.classList.toggle('now',b.dataset.buddy===state.animal);b.hidden=!SEA.canBuddy(state,b.dataset.buddy);});
  const ch=listSay(mine().map(b=>b.id==='shark'?'the great white shark':b.name));
  pickSaid=(first?'Hi '+kid()+'! Who do you want as your pet? ':'Pick your buddy! ')+ch[0].toUpperCase()+ch.slice(1)+'? Tap a picture.';
  shutUp();speak(pickSaid);
 }
 pickM.querySelectorAll('.buddy-choice').forEach(btn=>btn.onclick=()=>{
  if(picking)return;picking=true;
  const b=BB.get(btn.dataset.buddy),was=buddy().id;
  visitingShark=false;
  pickM.querySelectorAll('.buddy-choice').forEach(x=>x.classList.toggle('picked',x===btn));
  try{sndGood();}catch(e){}speak(b.name[0].toUpperCase()+b.name.slice(1)+'! '+b.sounds[0]);
  state.animal=b.id;save();updateHomeBadge();
  setTimeout(()=>{pickM.hidden=true;btn.classList.remove('picked');picking=false;const d=pickDone;pickDone=null;
   if(was!==b.id)swapTo();if(d)d();},1500);
 });
 $('buddyPickListen').onclick=()=>speak(pickSaid);
 $('buddyPickBack').onclick=()=>{pickM.hidden=true;pickDone=null;shutUp();};
 function ensureChosen(then){if(BB.chosen(state.animal)){then&&then();return;}openPick({first:true,done:then});}

 /* ---------- his home screen ---------- */
 const NEED_ICON=()=>{const c=care();return {tummy:c.food,energy:c.nap,clean:c.bath,fun:c.play,love:c.love};};
 const CARE=['feed','bath','play','nap','trick'];
 const CARE_ICON=()=>{const c=care();return {feed:c.food,bath:c.bath,play:c.play,nap:c.nap,trick:c.trick};};
 const CARE_NAME={feed:'Feed',bath:'Bath',play:'Play',nap:'Nap',trick:'Trick'};
 const STAMP_FOR={meal:'feed',bath:'bath',play:'play',cuddle:'love'};
 const root=document.createElement('div');root.id='scr-fox';root.className='screen';
 root.innerHTML='<header class="activity-header"><h2 class="sr-only">My buddy</h2><button class="btn listen-btn" id="foxListen" aria-label="Hear it again">'+ico('listen')+'</button></header>'+
  '<div class="fox-den"><div class="fox-stage" id="foxStage"><div class="pet-wish" id="petWish" hidden></div><div class="fox-note" id="foxNote"></div>'+
  '<button class="btn buddy-swap" id="foxSwap" type="button" aria-label="Choose your buddy">'+BB.LIST.map(b=>'<img src="'+b.pic+'" alt="">').join('')+'</button>'+
  '<button class="btn pet-say" id="petSay" type="button" aria-label="What does Buddy want?">'+ico('listen')+'</button>'+
  '<button class="btn pet-learn" id="petLearn" type="button" aria-label="Learn together" hidden><span aria-hidden="true">📖</span></button></div>'+
  '<div class="pet-needs" id="petNeeds" aria-label="How Buddy feels"></div>'+
  '<div class="pet-care" id="petCare">'+CARE.map(k=>'<button class="btn pet-btn" type="button" data-care="'+k+'" aria-label="'+CARE_NAME[k]+'"><span class="pet-ie"></span><small>'+CARE_NAME[k]+'</small></button>').join('')+'</div>'+
  '<div class="pet-stamps" id="petStamps" aria-label="Today’s care"></div>'+
  '<div class="fox-bar"><div class="fox-name" id="foxName"></div><div class="fox-leaves" id="foxLeaves"></div></div>'+
  '<div class="sea-row" id="seaRow" aria-label="Sea friends to collect"></div>'+
  '<div class="fox-tails" id="foxTails" aria-label="Tricks learned"></div><div class="fox-shop" id="foxShop"></div></div>';
 $('scr-quiz').after(root);screens.fox=root.id;
 let phrase='';
 $('foxListen').onclick=()=>{audio();if(!soundOn)$('soundBtn').click();speak(phrase);};
 $('foxSwap').onclick=()=>{try{sndTap();}catch(e){}openPick();};
 $('petSay').onclick=()=>{try{sndTap();}catch(e){}const w=X.wish(pet());speak(w?WISH_SAY(w):foxName()+' is '+MOOD_SAY[X.mood(pet())]+' Tap him for a cuddle!');};

 /* ---------- words (all spoken) ---------- */
 const WISH_SAY=n=>({tummy:foxName()+' would like a snack. Tap the '+(buddy().noun==='fox'?'bowl':'fish')+'!',energy:foxName()+' is getting sleepy. Tap the moon for a nap!',
  clean:foxName()+' would love a bath. Tap the '+(buddy().noun==='fox'?'bath':'sponge')+'!',fun:foxName()+' wants to play. Tap the ball!',love:foxName()+' would love a cuddle. Tap him!'})[n];
 const MOOD_SAY={joy:'over the moon!',happy:'happy!',content:'happy and comfy.',cosy:'calm and cosy.'};
 const STAMP_SAY='You did all of '+'BUDDY'+'’s care today! What a good friend.';

 /* ---------- the 3D Buddy (one for the whole app) ---------- */
 const stage=createBuddyStage({buddy:()=>stage.view==='home'?shark():buddy(),growth:()=>X.growth(progressCached().points),wearing:()=>state.wearing,needs:()=>pet().needs,
  tricks:()=>X.tricks(progressCached().points,buddy().tricks),decor:()=>state.shown||0,on:onStage,
  friends:()=>SEA.tank(state,buddy().id).map(id=>{const f=SEA.get(id);return f.buddy?{...BB.get(id),...f}:f;})});
 function act(action,opts={}){const r=X.petAct(state.pet,action,{now:Date.now(),day:day(),...opts});state.pet=r.pet;save();drawCare();
  if(r.stamp&&r.pet.routine.done.length===X.ROUTINE.length)setTimeout(()=>{stage.hearts(10,['⭐','✨','💛']);try{sndGood();}catch(e){}speak(STAMP_SAY.replace('BUDDY',foxName()),false);},1600);
  return r;}
 function onStage(ev,data){
  const b=buddy();
  if(ev==='eat'){act('feed');try{sndGood();}catch(e){}speak(b.eat);}
  else if(ev==='treat'){act('treat',{cost:(data&&data.cost)||10});try{sndGood();}catch(e){}speak(pick(['Yum!','Mmm, thank you!','Delicious!']));}
  else if(ev==='kick'){const r=act('play',{amount:.3});try{sndTap();}catch(e){}if(data===1)speak(pick(['Wheee!','Catch!','Boing!']));if(r.done||data>=4)speak('What a game! '+foxName()+' is so happy.',false);}
  else if(ev==='rub'){const r=act('bath',{amount:.25});if(r.done||state.pet.needs.clean>=100){stage.bathDone();try{sndGood();}catch(e){}speak(b.clean);}}
  else if(ev==='nap'){const r=act('nap',{amount:.25});if(r.done||state.pet.needs.energy>=100){stage.wake();}}
  else if(ev==='woke'){speak(pick([foxName()+' wakes up and stretches. Hello!','Good morning, '+kid()+'!',foxName()+' feels full of energy!']));}
  else if(ev==='pet'){act('pet');try{sndTap();}catch(e){}if(Math.random()<.3)speak(pick([foxName()+' loves cuddles!','Hello '+kid()+'!',...b.sounds]));}
  else if(ev==='go'){try{sndTap();}catch(e){}}
  else if(ev==='chomp'){try{sndTap();}catch(e){}if(data===1&&Math.random()<.5)speak(pick(['Chomp!','Crunch!','Munch munch!']),false);}
  else if(ev==='catch'){try{sndTap();}catch(e){}if(Math.random()<.6)speak(pick(['Chomp! '+foxName()+' caught a little fish!','Gulp! A little fish snack!','Snap! So fast!']),false);}
  else if(ev==='picture'){showPictures();}
  else if(ev==='offline'){$('foxNote').textContent=foxName()+' is on his way. Connect to the internet once.';showPictures();}
 }
 /* ---------- learning with Buddy: he asks to learn together, and a finished day brings a surprise to his home ----------
    The day's learning is done when today's reading together is finished, or after two finished focus rounds. */
 function learnedToday(){try{if(adventure.dailyStatus().complete)return true;}catch(e){}try{return focusTraining.finishedToday()>=2;}catch(e){return false;}}
 function surpriseWaiting(){return learnedToday()&&!(state.goalDays||[]).includes(day());}
 function learnAsk(){const b=$('petLearn'),need=!learnedToday();b.hidden=!need;if(!need)return;
  if(state.askedDay!==day()){state.askedDay=day();save();setTimeout(()=>{if(mode==='fox')speak('I want to watch you learn! Tap the book, and let’s do a quest together.',false);},400);}}
 $('petLearn').onclick=()=>{try{sndTap();}catch(e){}speak('Let’s go! I’ll be watching.');setTimeout(()=>{if(mode==='fox')$('backBtn').click();setTimeout(()=>document.getElementById('homeSoundQuestBtn')?.click(),500);},900);};
 function checkSurprise(){
  if(surpriseWaiting()){state.goalDays=[...(state.goalDays||[]),day()];save();}
  const earned=(state.goalDays||[]).length;if(earned<=(state.shown||0))return;
  setTimeout(()=>{if(mode!=='fox')return;const name=stage.ok?stage.surprise(earned):'';state.shown=earned;save();try{sndGood();}catch(e){}
   speak(name?'Surprise! You finished today’s learning, so there is something new in '+foxName()+'’s home: '+name+'! Can you find it?':'You finished today’s learning! '+foxName()+' is so proud of you.',false);},2200);
 }
 /* Care buttons. Without 3D (an old tablet, or the crash guard) the care still counts, with hearts. */
 function careBtn(k){
  const b=buddy(),p=pet(),three=stage.ok&&stage.view==='den';
  if(k==='feed'){if(p.needs.tummy>=92){speak(foxName()+' is full! Maybe later.');return;}
   if(three&&stage.feed(b.care.foodItem,'eat'))speak(pick(['Here comes the food!','Dinner time!','Food for '+foxName()+'!']));else onStage('eat');}
  else if(k==='bath'){if(three&&stage.bath())speak(b.rub);else{for(let i=0;i<4;i++)act('bath');speak(b.clean);}}
  else if(k==='play'){if(three&&stage.play())speak(pick(['Here comes the ball!','Play time!']));else{for(let i=0;i<4;i++)act('play',{amount:.3});speak('What a game!');}}
  else if(k==='nap'){if(three&&stage.nap())speak('Nap time, '+foxName()+'. Sweet dreams!');else{for(let i=0;i<4;i++)act('nap');speak(foxName()+' had a lovely nap.');}}
  else if(k==='trick'){const tr=X.tricks(progressCached().points,b.tricks);nextTrick=(nextTrick+1)%tr.length;const t=tr[nextTrick];if(three)stage.trick(t.clip);speak(t.name+'!');act('pet');}
  try{sndTap();}catch(e){}
 }
 let nextTrick=-1;
 root.querySelectorAll('[data-care]').forEach(btn=>btn.onclick=()=>{if(mode==='fox')careBtn(btn.dataset.care);});
 function drawCare(){
  const p=pet(),I=NEED_ICON(),C=CARE_ICON(),w=X.wish(p);
  $('petNeeds').innerHTML=X.NEEDS.map(k=>{const v=Math.round(p.needs[k]);return '<span class="pet-need'+(w===k?' wish':'')+'"><b>'+I[k]+'</b><i><s style="width:'+v+'%"></s></i></span>';}).join('');
  root.querySelectorAll('[data-care]').forEach(btn=>{const k=btn.dataset.care;btn.querySelector('.pet-ie').textContent=C[k];
   const forNeed={feed:'tummy',bath:'clean',play:'fun',nap:'energy'}[k];btn.classList.toggle('wish',!!w&&w===forNeed);});
  const ww=$('petWish');ww.hidden=!w;if(w){ww.textContent=I[w];ww.setAttribute('aria-label',WISH_SAY(w));}
  const done=p.routine.done;$('petStamps').innerHTML=X.ROUTINE.map(r=>'<span class="pet-stamp'+(done.includes(r)?' on':'')+'">'+(STAMP_FOR[r]==='love'?care().love:C[STAMP_FOR[r]])+'</span>').join('');
 }
 function showPictures(){
  $('homeSharkPoster').hidden=false;homeSlot.hidden=true;
  for(const [id,src] of [['foxStage',buddy().pic],['lessonBuddy',buddy().pic]]){const el=$(id);if(!el)continue;let img=el.querySelector('.buddy-picture');
   if(!img){img=document.createElement('img');img.className='buddy-picture';img.alt='';img.onclick=()=>stage.hearts(3);el.prepend(img);}img.src=src;}
  root.classList.add('picture-mode');
 }
 function hidePictures(){root.classList.remove('picture-mode');for(const img of document.querySelectorAll('.buddy-picture'))img.remove();}   // 3D is back

 /* ---------- den UI ---------- */
 function drawUI(){
  const p=progress(),tails=X.tails(p.points),nt=X.nextTail(p.points),b=buddy(),c=b.cur;
  $('foxName').textContent=foxName();drawSea();
  const sw=$('foxSwap');sw.innerHTML=mine().map(x=>'<img src="'+x.pic+'" alt="">').join('');
  $('foxLeaves').innerHTML=c.emoji+' <b>'+X.balance(state)+'</b>';$('foxLeaves').setAttribute('aria-label',c.many[0].toUpperCase()+c.many.slice(1));
  const tl=$('foxTails');tl.replaceChildren();
  for(let i=0;i<X.TRICK_COUNT;i++){const s=document.createElement('span');s.className='fox-tailicon'+(i<tails?' on':'');s.title=i<tails?b.tricks[i].name:'';s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19c4-1 8-6 10-15 2 5 4 10 8 15z"/></svg>';tl.append(s);}
  if(nt){const bar=document.createElement('div');bar.className='fox-next';const prev=X.TAIL_AT[tails-1]||0,f=(p.points-prev)/Math.max(1,nt.at-prev);bar.innerHTML='<span style="width:'+Math.round(f*100)+'%"></span>';bar.setAttribute('aria-label','Next trick');tl.append(bar);}
  const shop=$('foxShop');shop.replaceChildren();
  X.SHOP.forEach(raw=>{const it=BB.look(b,raw),owned=state.owned.includes(it.id),btn=document.createElement('button');btn.type='button';btn.className='fox-item'+(owned?' owned':'')+(state.wearing===it.id?' wearing':'')+(!owned&&X.balance(state)<it.cost?' poor':'');
   btn.setAttribute('aria-label',it.label+(owned?'':' costs '+it.cost+' '+c.many));btn.innerHTML='<span class="fox-ie">'+it.emoji+'</span><small>'+(owned?(state.wearing===it.id?'on':'✓'):c.emoji+it.cost)+'</small>';
   btn.onclick=()=>{if(mode!=='fox')return;const r=X.buy(state,it.id);
    if(!r.ok){try{sndOops();}catch(e){}speak('You need '+r.need+' more '+c.many+'. Read and play to collect '+c.many+'!');return;}
    state=r.state;save();
    if(it.kind==='wear'){stage.wear();stage.hearts(4);try{sndGood();}catch(e){}speak(state.wearing===it.id?'Looking great!':'All done.');}
    else if(it.kind==='treat'){if(stage.ok&&stage.view==='den'&&stage.feed(it.emoji,'treat'))speak('A '+it.label.toLowerCase()+' for '+foxName()+'!');else onStage('treat',{cost:it.cost});}
    else if(it.id==='bubbles'){stage.bubbles();act('play',{amount:.5});speak('Pop! Pop!');}
    drawUI();};shop.append(btn);});
  drawCare();
 }
 /* ---------- his sea collection (v110): pictures of every sea friend; shadows for the ones still to get ---------- */
 let pending=null,pendingAt=0;
 function drawSea(){const row=$('seaRow');if(!row)return;const sea=buddy().world==='sea';row.hidden=!sea;if(!sea)return;
  const bal=SEA.balance(state),c=cur();row.replaceChildren();
  for(const f of SEA.FRIENDS){const own=SEA.owns(state,f.id),b=document.createElement('button');b.type='button';
   b.className='sea-card'+(own?' own':' locked')+(!own&&bal>=f.price?' can':'')+(pending===f.id&&Date.now()-pendingAt<8000?' asking':'')+(buddy().id===f.id?' buddy':'');
   b.setAttribute('aria-label',f.name+(own?'':', '+f.price+' '+c.many));
   b.innerHTML='<img src="'+f.pic+'" alt="">'+(own?'':'<small>'+c.emoji+f.price+'</small>');b.onclick=()=>{if(mode==='fox')seaTap(f.id);};row.append(b);}
 }
 function seaTap(id){const f=SEA.get(id),c=cur();try{sndTap();}catch(e){}
  if(SEA.owns(state,id)){state=SEA.call(state,id);save();
   if(buddy().id===id){speak('This is '+foxName()+', your '+f.name+'!');stage.hearts(3);return;}
   stage.friends.sync();setTimeout(()=>stage.friends.call(id),60);speak(pick(['Here comes your '+f.name+'!','Hello, '+f.name+'!','Your '+f.name+' says hi!']));drawSea();return;}
  const bal=SEA.balance(state);
  if(bal<f.price){pending=null;speak('The '+f.name+' costs '+f.price+' '+c.many+'. You have '+bal+'. Read and play to get '+(f.price-bal)+' more '+c.many+'!');drawSea();return;}
  if(pending!==id||Date.now()-pendingAt>8000){pending=id;pendingAt=Date.now();speak('Do you want '+an(f.name)+'? It costs '+f.price+' '+c.many+'. Tap it again to get it!');drawSea();return;}
  pending=null;const r=SEA.buy(state,id);if(!r.ok)return;state=r.state;save();try{sndGood();}catch(e){}
  speak('Hooray! You got '+an(f.name)+'! Look, it is swimming into '+foxName()+'’s tank!'+(f.buddy?' It can be your buddy too: tap the pictures in the corner.':''));
  stage.friends.sync(id);drawUI();
 }
 const greet=()=>{const p=pet(),w=X.wish(p);return 'Hi '+kid()+'! I am '+foxName()+', your '+buddy().noun+'. '+(w?WISH_SAY(w):'I am '+MOOD_SAY[X.mood(p)]+' Tap me, or tap a picture to look after me.');};
 /* Jonah picked another animal: the stage swaps the model (and his home, in the den). */
 async function swapTo(){
  drawUI();updateHomeBadge();
  for(const el of document.querySelectorAll('.buddy-picture'))el.src=buddy().pic;
  if(stage.ok||stage.view)await stage.setBuddy();
  if(mode==='fox'){phrase=greet();speak(phrase);}
 }
 function openShark(){visitingShark=true;return open();}
 async function open(){
  if(!visitingShark&&!BB.chosen(state.animal)){ensureChosen(()=>open());return;}
  for(const img of root.querySelectorAll('.buddy-picture'))img.src=buddy().pic;
  progCache=null;shutUp();mode='fox';show('fox');drawUI();
  const p=progress(),tails=X.tails(p.points);
  if(tails>(state.tailsSeen||1)){const tr=buddy().tricks[tails-1];
   phrase='Wow! '+foxName()+' learned a new trick: '+tr.name+'! All your reading and maths taught him. Tap the star to see his tricks.';
   state.tailsSeen=tails;save();setTimeout(()=>{stage.trick(tr.clip);stage.hearts(10);try{sndGood();}catch(e){}speak(phrase);},900);}
  else{phrase=greet();speak(phrase);}
  const nf=SEA.FRIENDS.find(f=>!SEA.owns(state,f.id)&&SEA.balance(state)>=f.price);
  if(nf&&buddy().world==='sea'&&state.seaHint!==day()){state.seaHint=day();save();setTimeout(()=>{if(mode==='fox')speak('You have enough '+cur().many+' for a new sea friend! Tap a shadow picture to get it.',false);},3500);}
  updateHomeBadge();learnAsk();setTimeout(checkSurprise,600);
 }
 /* Only the two sharks appear on the home screen. */
 function updateHomeBadge(){
  const b=$('foxBtn'),pic=shark().pic;
  b.classList.toggle('fox-new',X.tails(progress().points)>(state.tailsSeen||1)||surpriseWaiting());
  for(const img of [b.querySelector('img'),$('homeSharkPoster')]){
   if(img.getAttribute('src')!==pic)img.setAttribute('src',pic);
  }
 }
 function leave(){visitingShark=false;}

 /* ---------- Buddy on the home screen and beside the questions ---------- */
 const homeSlot=document.createElement('div');homeSlot.id='homeBuddy';homeSlot.className='home-buddy';
 $('homeScene').prepend(homeSlot);
 const lessonSlot=document.createElement('div');lessonSlot.id='lessonBuddy';lessonSlot.className='lesson-buddy';lessonSlot.hidden=true;lessonSlot.setAttribute('aria-hidden','true');document.body.append(lessonSlot);
 const LESSONS=['quiz','zap','tower','line','abacus','hide','trace','foundation','path','read'];
 let screenNow='home',bootTimer=0;
 async function viewFor(name){
  if(name!=='fox')leave();
  screenNow=name;lessonSlot.hidden=!LESSONS.includes(name);
  if(stage.failed){showPictures();return;}
  let ok=false;
  if(name==='fox'){ok=await stage.mount('den',$('foxStage'));}
  else if(name==='home'){
   homeSlot.hidden=false;
   ok=await stage.mount('home',homeSlot);
   if(screenNow==='home'&&ok&&stage.ok)$('homeSharkPoster').hidden=true;
  }
  else if(LESSONS.includes(name)){ok=await stage.mount('corner',lessonSlot);}
  else stage.unmount();
  if(stage.failed)showPictures();else if(ok&&stage.ok)hidePictures();   // a picture shown while offline goes once 3D works
 }
 const _show=window.show;
 window.show=function(name){_show(name);clearTimeout(bootTimer);
  // first visit to home: let the page settle before waking the 3D buddy
  if(name==='home'&&!stage.ok){leave();stage.unmount();bootTimer=setTimeout(()=>{if(screenNow==='home')viewFor('home');},1500);screenNow=name;lessonSlot.hidden=true;return;}
  viewFor(name);};
 setTimeout(()=>{if(document.getElementById('scr-home')?.classList.contains('on'))viewFor('home');},2500);
 // beside the questions: a happy trick for a right answer, a kind nod for a try; now and then a spoken cheer
 let row=0,said=0;
 const or=adventure.respond;
 adventure.respond=function(value,correct){or.call(adventure,value,correct);try{onAnswer(correct);}catch(e){}};
 function onAnswer(ok){
  if(lessonSlot.hidden)return;stage.cheer(ok);
  row=ok?row+1:0;
  const now=Date.now(),b=buddy();
  if(ok&&row%4===0&&now-said>45000)setTimeout(()=>{if(typeof speechIdle==='function'&&!speechIdle())return;said=Date.now();speak(pick([b.sounds[0]+' Great job, '+kid()+'!',foxName()+' is cheering for you!','Wow! '+row+' in a row!']),false);},1400);
 }

 // grown-ups: choose the animal, name him, and the models' credits
 const credit=b=>'<li>'+b.name[0].toUpperCase()+b.name.slice(1)+': <a href="'+b.credit.url+'" target="_blank" rel="noopener">“'+b.credit.title+'”</a> by '+b.credit.by+', '+(b.credit.license||'CC BY 4.0')+' (<a href="'+(b.credit.licenseUrl||'https://creativecommons.org/licenses/by/4.0/')+'" target="_blank" rel="noopener">licence</a>); '+b.credit.changed+'.</li>';
 const panel=document.createElement('details');panel.className='parent-settings';panel.innerHTML='<summary>Jonah’s buddy</summary><p class="muted">Buddy is Jonah’s pet, like Mochi in Euna’s app, and is always open to play. He can be the fox or a sea buddy Jonah has collected (the great white to start; the hammerhead and orca once he buys them); he switches with the pictures in the corner of his home. </p>'+
  '<p class="muted">Care is free: food, a bath (Jonah rubs him with a finger), the ball, a nap, and cuddles (tap him). Five needs (tummy, energy, clean, play, cuddles) drift only to a comfortable level, so Buddy is never hungry, sad or dirty, and time away is a nap. Four care pictures light up each day; nothing is lost if they don’t.</p>'+
  '<p class="muted">Once a day Buddy asks to learn together (a book in his home that starts a Sound quest). Each day Jonah finishes his learning (today’s reading together, or two finished focus rounds), something new appears in Buddy’s home: ten surprises for the tank and ten for the clearing.</p>'+
  '<p class="muted">Learning still makes him grow and teaches his nine tricks: reading routes passed, plus two points for each maths Gym badge. Every star Jonah earns gives a shell (a leaf for the fox) for extra treats, bubbles and things to wear, and each focused round adds 3 more.</p>'+
  '<p class="muted">Sea collection: Jonah starts with the great white and buys sea friends with his shells, from the clownfish (40) to the humpback whale (300): '+SEA.FRIENDS.filter(f=>f.price).map(f=>f.name+' '+f.price).join(', ')+'. Tapping a shadow says the price; tapping it again buys it, so nothing is bought by accident. Everything he has swims in the tank, up to six at a time (the newest, or the one he last tapped). The hammerhead and the orca can also be his buddy once he has them; the fox can always be chosen. Now and then a shark buddy catches one of the little tank fish, and a new one swims in later; collected friends are never eaten.</p>'+
  '<p class="muted">3D models, free on Sketchfab:</p><ul class="muted">'+BB.LIST.map(credit).join('')+'<li>Sea friends: <a href="https://skfb.ly/owVnq" target="_blank" rel="noopener">“Animals Of The Sea”</a> by The WarVet, CC BY 4.0 (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">licence</a>); each animal turned, recoloured and simplified, and made to swim.</li></ul>'+
  '<label>Buddy <select id="foxAnimalIn"><option value="">Let Jonah choose</option>'+BB.LIST.map(b=>'<option value="'+b.id+'">'+b.name[0].toUpperCase()+b.name.slice(1)+'</option>').join('')+'</select></label> '+
  '<label>Name <input class="syinput" id="foxNameIn" maxlength="14" placeholder="Buddy"></label> <button class="btn" id="foxNameSave">Save</button><p class="muted" id="foxStatus"></p><p class="muted" id="fox3dStatus"></p><button class="btn" id="fox3dRetry" hidden>Try 3D again</button>';
 ($('mathPathPanel')||$('learningDashboard')).after(panel);
 panel.addEventListener('toggle',()=>{if(!panel.open)return;$('foxNameIn').value=state.name||'';for(const o of $('foxAnimalIn').options)o.hidden=!!o.value&&!SEA.canBuddy(state,o.value);$('foxAnimalIn').value=state.animal||'';const p=progress(),nt=X.nextTail(p.points),pt=pet();
  $('foxStatus').textContent=`${X.tails(p.points)} of 9 tricks · ${p.routes} reading routes + ${p.badges} Gym badges = ${p.points} of ${X.MAX_POINTS} points${nt?` · next trick at ${nt.at}`:''} · ${X.balance(state)} ${cur().many} to spend (${state.earned} earned) · friendship ${pt.bond} · cared for today: ${pt.routine.done.length} of 4.`;});
 const WHY={crash:'3D closed the app twice in a row while starting',['no-webgl']:'this tablet’s browser would not start 3D',['context-lost']:'the tablet kept taking the graphics memory back'};
 const show3d=()=>{const g=stage.guard()||{},on=stage.failed||g.state==='picture',why=stage.why||g.why||'crash';
  $('fox3dStatus').textContent=on?'Buddy is a picture on this tablet for now because '+(WHY[why]||WHY.crash)+'. The app tries 3D again by itself the next day, or tap Try 3D again. If it keeps happening, close other apps first.':'';$('fox3dRetry').hidden=!on;};
 panel.addEventListener('toggle',()=>{if(panel.open)show3d();});
 $('fox3dRetry').onclick=()=>{stage.retry();hidePictures();show3d();$('foxStatus').textContent='3D is on again. Buddy appears in 3D on the home screen and in his home.';};
 $('foxNameSave').onclick=()=>{const was=state.animal;state.name=$('foxNameIn').value.trim().slice(0,14);state.animal=BB.chosen($('foxAnimalIn').value)&&SEA.canBuddy(state,$('foxAnimalIn').value)?$('foxAnimalIn').value:'';save();updateHomeBadge();if(was!==state.animal)swapTo();$('foxStatus').textContent='Saved.';};
 return {_stage:stage,open,openShark,leave,earn,updateHomeBadge,ensureChosen,pick:openPick,buddy,care:careBtn,get state(){return state;},payload:()=>state,
  applyState(m){if(m){const was=state.animal;state=X.mergeState(state,m);ownBuddy();save();updateHomeBadge();if(was!==state.animal)swapTo();}}};
}
