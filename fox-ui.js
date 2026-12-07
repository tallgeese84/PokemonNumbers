/* Jonah's buddy den. He chooses his buddy (buddies.js): the fox in a forest clearing, or an orca under the sea.
   3D models: fox-model.js (assets/fox.glb) and sea-model.js (assets/orca.glb, assets/orca2.glb), with Three.js r128
   bundled for offline use. Ids and storage keys still say "fox" so saved progress carries over. */
function createFox(){
 'use strict';
 const X=PokeFox,BB=PokeBuddies,$=id=>document.getElementById(id),KEY='pokemath_fox_v1';
 let state=X.freshState();try{state=X.mergeState(state,JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){}
 function save(){state.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}if(typeof schedulePush==='function')schedulePush();}
 const foxName=()=>state.name||'Buddy';
 const buddy=()=>BB.get(state.animal),cur=()=>buddy().cur;
 const kid=()=>(typeof childName!=='undefined'&&childName)||'Jonah';
 const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const ico=n=>{try{return PokeVisuals.icon(n);}catch(e){return '';}};

 /* Learning progress → milestones and tricks. Reading routes and maths Gym badges, rebuilt from synced records. */
 function progress(){
  try{const s=adventure.tracker?.sessions||{};
   const r=PokeReadingCore.withSessions(reading.state,s),routes=Object.keys(r.passed||{}).length;
   const m=PokeMathPath.withSessions(mathPath.state,s),badges=Object.keys(m.badges||{}).length;
   return {routes,badges,points:X.points(routes,badges)};}catch(e){return {routes:0,badges:0,points:0};}
 }
 /* Every star he earns anywhere drops a shell (a leaf for the fox); a focused round adds a few more. */
 function earn(n){if(n>0){state.earned+=n;save();updateHomeBadge();}}

 /* ---------- choosing a buddy: spoken, with big pictures (Jonah cannot read yet) ---------- */
 const pickM=document.createElement('div');pickM.id='buddyPick';pickM.className='adventure-modal focus-break';pickM.hidden=true;
 pickM.innerHTML='<div class="adventure-dialog focus-dialog buddy-pick" role="dialog" aria-modal="true" aria-labelledby="buddyPickTitle"><button class="btn icon focus-listen" id="buddyPickListen" aria-label="Hear it again">'+ico('listen')+'</button>'+
  '<h2 id="buddyPickTitle">Who is your buddy?</h2><div class="buddy-choices">'+
  BB.LIST.map(b=>'<button class="btn buddy-choice" data-buddy="'+b.id+'" aria-label="'+b.name[0].toUpperCase()+b.name.slice(1)+'"><img src="'+b.pic+'" alt=""></button>').join('')+
  '</div><button class="btn secondary focus-home" id="buddyPickBack" aria-label="Back home">'+ico('home')+'</button></div>';
 document.body.append(pickM);
 let pickDone=null,pickSaid='',picking=false;
 function openPick({first=false,done=null}={}){
  pickDone=done;picking=false;pickM.hidden=false;
  pickM.querySelectorAll('.buddy-choice').forEach(b=>b.classList.toggle('now',b.dataset.buddy===state.animal));
  pickSaid=(first?'Hi '+kid()+'! Who do you want as your buddy? ':'Pick your buddy! ')+BB.choices()[0].toUpperCase()+BB.choices().slice(1)+'? Tap a picture.';
  shutUp();say(pickSaid,true);
 }
 pickM.querySelectorAll('.buddy-choice').forEach(btn=>btn.onclick=()=>{
  if(picking)return;picking=true;
  const b=BB.get(btn.dataset.buddy),was=state.animal;
  pickM.querySelectorAll('.buddy-choice').forEach(x=>x.classList.toggle('picked',x===btn));
  try{sndGood();}catch(e){}say(b.name[0].toUpperCase()+b.name.slice(1)+'! '+b.sounds[0],true);
  state.animal=b.id;save();updateHomeBadge();
  setTimeout(()=>{pickM.hidden=true;btn.classList.remove('picked');picking=false;const d=pickDone;pickDone=null;
   if(mode==='fox'&&was!==b.id)swapTo(b.id);else if(d)d();},1500);
 });
 $('buddyPickListen').onclick=()=>say(pickSaid,true);
 $('buddyPickBack').onclick=()=>{pickM.hidden=true;pickDone=null;shutUp();};
 /* The den and the learn-first gate both start here: the first time, Jonah picks his buddy before anything else. */
 function ensureChosen(then){if(BB.chosen(state.animal)){then&&then();return;}openPick({first:true,done:then});}

 /* ---------- den time: 5 minutes of play, then Buddy naps until the next finished focus round ---------- */
 const DEN='pokemath_den_v1';let den=null,denTimer=0;
 try{den=JSON.parse(localStorage.getItem(DEN)||'null');}catch(e){}
 const saveDen=()=>{try{localStorage.setItem(DEN,JSON.stringify(den));}catch(e){}};
 const denCtx=()=>{const now=Date.now();let rounds=0;try{rounds=focusTraining.finishedToday();}catch(e){}return {now,day:PokeLearning.dayKey(now),rounds};};
 function denWatch(){
  clearInterval(denTimer);let last=Date.now();
  denTimer=setInterval(()=>{
   if(mode!=='fox'){clearInterval(denTimer);return;}
   const now=Date.now(),dt=document.hidden?0:now-last;last=now;
   const r=X.denTick(den,{...denCtx(),dt});den=r.den;saveDen();
   if(r.nap)goNap();
  },1000);
 }
 function goNap(){
  clearInterval(denTimer);
  say(foxName()+' is sleepy. Nap time! Next time, help him '+buddy().go+' to a treat, and he will wake up.',true);
  $('foxNote').textContent='💤 '+foxName()+' is having a nap…';
  try{if(T&&model)model.play(buddy().clips.nap,{once:false,fade:.6});}catch(e){}
  setTimeout(()=>{if(mode==='fox')$('backBtn').click();},5000);
 }
 const nap=document.createElement('div');nap.id='foxNap';nap.className='adventure-modal focus-break';nap.hidden=true;
 const NAP_SAY=n=>n+' is napping. Tap the big blue button to help him '+buddy().go+' to a treat, and he will wake up! Or tap the house.';
 nap.innerHTML='<div class="adventure-dialog focus-dialog" role="dialog" aria-modal="true" aria-labelledby="foxNapTitle"><button class="btn icon focus-listen" id="foxNapListen" aria-label="Hear it again">'+ico('listen')+'</button><div class="focus-hero-wrap"><img class="focus-hero" id="foxNapHero" src="'+buddy().shut+'" alt="" width="140" height="104"><span class="fox-zzz" aria-hidden="true">💤</span></div><h2 id="foxNapTitle"></h2><p>Finish a focus round and he will wake up.</p><div class="focus-actions"><button class="btn focus-go" id="foxNapGo" aria-label="Start a focus round">'+ico('play')+'<span class="focus-go-stones" aria-hidden="true"><i></i><i></i><i></i>🐟</span></button><button class="btn secondary focus-home" id="foxNapBack" aria-label="Back home">'+ico('home')+'</button></div></div>';
 document.body.append(nap);
 nap.querySelector('#foxNapGo').onclick=()=>{nap.hidden=true;say('Here we go! Help '+foxName()+' '+buddy().go+'.',true);setTimeout(()=>document.getElementById('homeSoundQuestBtn')?.click(),1600);};
 nap.querySelector('#foxNapBack').onclick=()=>{nap.hidden=true;shutUp();};
 nap.querySelector('#foxNapListen').onclick=()=>say(NAP_SAY(foxName()),true);
 function napping(){const c=X.denCheck(den,denCtx());den=c.den;saveDen();return c;}

 /* ---------- screen ---------- */
 const root=document.createElement('div');root.id='scr-fox';root.className='screen';
 root.innerHTML='<header class="activity-header"><h2 class="sr-only">My buddy</h2><button class="btn listen-btn" id="foxListen" aria-label="Hear it again">'+ico('listen')+'</button></header>'+
  '<div class="fox-den"><div class="fox-stage" id="foxStage"><canvas id="foxCanvas" aria-label="Your buddy. Tap to play."></canvas><div class="fox-fx" id="foxFx"></div><div class="fox-note" id="foxNote"></div>'+
  '<button class="btn buddy-swap" id="foxSwap" type="button" aria-label="Choose your buddy">'+BB.LIST.map(b=>'<img src="'+b.pic+'" alt="">').join('')+'</button></div>'+
  '<div class="fox-bar"><div class="fox-name" id="foxName"></div><div class="fox-leaves" id="foxLeaves"></div></div>'+
  '<div class="fox-tails" id="foxTails" aria-label="Tricks learned"></div><div class="fox-shop" id="foxShop"></div></div>';
 $('scr-quiz').after(root);screens.fox=root.id;
 let phrase='';$('foxListen').onclick=()=>{audio();if(!soundOn)$('soundBtn').click();say(phrase,true);};
 $('foxSwap').onclick=()=>{try{sndTap();}catch(e){}openPick();};

 /* ---------- 3D ---------- */
 let T=null,renderer,scene,camera,fox=null,parts={},raf=0,anim={},sprites=[],world=null,lights=null,modelId='';
 /* v90 crash guard. iPad Safari ends a page whose 3D drawing uses too much memory and
    shows "A problem repeatedly occurred" if it happens twice. A marker is saved while the
    3D den starts; if the page dies before it settles, the next visit shows Buddy's picture
    instead, so the app can never crash the same way twice. Grown-ups can retry 3D. */
 const GUARD='pokemath_fox_3d_guard_v1';
 const guardGet=()=>{try{return JSON.parse(localStorage.getItem(GUARD)||'null');}catch(e){return null;}};
 const guardSet=v=>{try{if(v)localStorage.setItem(GUARD,JSON.stringify(v));else localStorage.removeItem(GUARD);}catch(e){}};
 const pictureOnly=()=>{const g=guardGet();return !!g&&(g.state==='picture'||g.state==='starting');};
 function pictureMode(why){
  if(raf){cancelAnimationFrame(raf);raf=0;}T=null;
  guardSet({state:'picture',why,at:Date.now()});
  const st=$('foxStage');if(!st)return;$('foxCanvas').style.display='none';
  if(!$('foxPicture')){const img=document.createElement('img');img.id='foxPicture';img.className='fox-picture';img.alt='';img.onclick=()=>{hearts(3);sndTap();};st.prepend(img);}
  $('foxPicture').src=buddy().pic;$('foxNote').textContent='';
 }
 window.addEventListener('pagehide',()=>{const g=guardGet();if(g&&g.state==='starting')guardSet(null);});
 function script(src){return new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;document.head.append(s);});}
 async function loadThree(){if(!window.THREE)await script('assets/vendor/three-r128.min.js?v=76');if(!THREE.GLTFLoader)await script('assets/vendor/three-GLTFLoader-r128.js?v=76');if(!THREE.SkeletonUtils)await script('assets/vendor/three-SkeletonUtils-r128.js?v=76');}
 let model=null;
 let progCache=null,progAt=0;
 function progressCached(){const now=Date.now();if(!progCache||now-progAt>2000){progCache=progress();progAt=now;}return progCache;}
 function sizeRenderer(){const st=$('foxStage'),w=st.clientWidth||360,h=Math.round(Math.min(w*.95,540));renderer.setSize(w,h,false);$('foxCanvas').style.height=h+'px';camera.aspect=w/h;camera.updateProjectionMatrix();}
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const canvasTex=c=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;};
 /* A forest clearing at golden hour, painted once on a canvas: soft trunks, moss, pink flowers and floating light. */
 function forestBackdrop(){const W=1024,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const sky=x.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#9fbf96');sky.addColorStop(.45,'#7ea476');sky.addColorStop(.75,'#5c8655');sky.addColorStop(1,'#3a5e38');x.fillStyle=sky;x.fillRect(0,0,W,H);
  const glow=x.createRadialGradient(W*.55,H*.32,10,W*.55,H*.32,W*.6);glow.addColorStop(0,'rgba(255,248,215,.75)');glow.addColorStop(1,'rgba(255,248,215,0)');x.fillStyle=glow;x.fillRect(0,0,W,H);
  [[.06,110,'#3e2e22',.9],[.94,130,'#35281e',.92],[.28,46,'#6b5c48',.45],[.7,52,'#665643',.45],[.48,30,'#7c6d58',.3],[.17,34,'#74654f',.35],[.83,38,'#6f604b',.38]].forEach(([px,w,col,a])=>{x.globalAlpha=a;x.filter='blur('+(a>.8?3:9)+'px)';x.fillStyle=col;x.fillRect(px*W-w/2,0,w,H*.82);});x.filter='none';
  x.globalAlpha=1;
  for(let i=0;i<260;i++){const px=Math.random()*W,py=H*(.55+Math.random()*.35),r=12+Math.random()*40;x.fillStyle=`hsla(${95+Math.random()*50},${35+Math.random()*25}%,${30+Math.random()*25}%,.55)`;x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();}
  for(let i=0;i<70;i++){const px=Math.random()*W,py=H*(.6+Math.random()*.32),r=5+Math.random()*9;x.fillStyle=pick(['rgba(240,130,170,.8)','rgba(255,190,215,.8)','rgba(200,90,140,.75)','rgba(255,255,255,.7)']);x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();}
  for(let i=0;i<120;i++){const px=Math.random()*W,py=Math.random()*H*.85,r=1+Math.random()*4;x.fillStyle=`rgba(255,250,200,${.25+Math.random()*.5})`;x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();}
  const v=x.createRadialGradient(W/2,H*.45,W*.25,W/2,H*.45,W*.75);v.addColorStop(0,'rgba(20,35,20,0)');v.addColorStop(1,'rgba(20,35,20,.55)');x.fillStyle=v;x.fillRect(0,0,W,H);
  return canvasTex(c);}
 /* Under the sea, painted once on a canvas: deep blue water, sun rays, sand, seaweed, coral and bubbles. */
 function oceanBackdrop(){const W=1024,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const sea=x.createLinearGradient(0,0,0,H);sea.addColorStop(0,'#8fdcf2');sea.addColorStop(.35,'#3fa6d4');sea.addColorStop(.7,'#1f6fa6');sea.addColorStop(1,'#154e7c');x.fillStyle=sea;x.fillRect(0,0,W,H);
  x.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const x0=W*(.1+i*.1)+Math.random()*40,w=30+Math.random()*60,g=x.createLinearGradient(0,0,0,H*.8);g.addColorStop(0,'rgba(255,255,230,.22)');g.addColorStop(1,'rgba(255,255,230,0)');x.fillStyle=g;x.beginPath();x.moveTo(x0,0);x.lineTo(x0+w,0);x.lineTo(x0+w*2.6+120,H*.8);x.lineTo(x0+w*1.2+60,H*.8);x.closePath();x.fill();}
  x.globalCompositeOperation='source-over';
  x.filter='blur(6px)';for(let i=0;i<14;i++){const px=Math.random()*W,r=40+Math.random()*90;x.fillStyle=`rgba(${20+Math.random()*30|0},${80+Math.random()*40|0},${120+Math.random()*30|0},.55)`;x.beginPath();x.ellipse(px,H*.74,r,r*.6,0,0,Math.PI*2);x.fill();}x.filter='none';
  const sand=x.createLinearGradient(0,H*.76,0,H);sand.addColorStop(0,'#e9d8a6');sand.addColorStop(1,'#c9b07a');x.fillStyle=sand;x.beginPath();x.moveTo(0,H*.8);for(let px=0;px<=W;px+=32)x.lineTo(px,H*.79+Math.sin(px*.012)*14);x.lineTo(W,H);x.lineTo(0,H);x.closePath();x.fill();
  for(let i=0;i<500;i++){x.fillStyle=`rgba(${150+Math.random()*60|0},${120+Math.random()*50|0},${70+Math.random()*40|0},.35)`;x.fillRect(Math.random()*W,H*(.8+Math.random()*.2),2,2);}
  const weed=(px,h,col)=>{x.strokeStyle=col;x.lineWidth=12;x.lineCap='round';x.beginPath();x.moveTo(px,H*.86);for(let k=1;k<=8;k++)x.lineTo(px+Math.sin(k*.9+px)*18,H*.86-h*k/8);x.stroke();};
  [[.05,300,'#2f8f5b'],[.09,220,'#3aa66a'],[.9,280,'#2f8f5b'],[.95,200,'#47b878'],[.3,140,'#3aa66a'],[.72,160,'#2f8f5b']].forEach(([px,h,col])=>weed(px*W,h,col));
  [[.18,'#f28b82'],[.8,'#f6b26b'],[.6,'#e57ca8'],[.4,'#f6b26b']].forEach(([px,col])=>{x.fillStyle=col;for(let k=0;k<7;k++){x.beginPath();x.arc(px*W+(Math.random()-.5)*60,H*.85-Math.random()*50,10+Math.random()*12,0,Math.PI*2);x.fill();}});
  for(let i=0;i<6;i++){x.font=(30+Math.random()*16|0)+'px serif';x.fillText(['🐚','⭐','🐚'][i%3],Math.random()*W,H*(.9+Math.random()*.08));}
  for(let i=0;i<70;i++){const px=Math.random()*W,py=Math.random()*H*.75,r=2+Math.random()*7;x.strokeStyle=`rgba(255,255,255,${.25+Math.random()*.4})`;x.lineWidth=1.5;x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.stroke();}
  const v=x.createRadialGradient(W/2,H*.45,W*.3,W/2,H*.45,W*.8);v.addColorStop(0,'rgba(10,40,70,0)');v.addColorStop(1,'rgba(10,40,70,.45)');x.fillStyle=v;x.fillRect(0,0,W,H);
  return canvasTex(c);}
 /* The two worlds: where the camera stands, how the light falls, the ground, the floating things, and where treats and toys appear. */
 const WORLDS={
  forest:{backdrop:forestBackdrop,stage:'#7ea476',cam:[0,1.25,4.6],look:[0,.8,0],hover:0,bob:0,turn:-.75,size:[.8,.3],shadowK:.6,
   light:{hemi:[0xffffff,0x8a8f99,.45],key:[0xffffff,1.4],fill:[0xdfe8ff,.35],rim:.35,catcher:.35},
   ground:['rgba(120,160,90,1)','rgba(95,140,75,.9)','rgba(80,120,70,0)',()=>`rgba(${60+Math.random()*60|0},${110+Math.random()*70|0},${50+Math.random()*30|0},.5)`,1.5,4],
   shadow:[1.9,1.6,'20,35,15',.55],treat:k=>[0,.18,.75],ball:.2,bubbles:.3},
  sea:{backdrop:oceanBackdrop,stage:'#3fa6d4',cam:[0,1.25,4.3],look:[0,.92,0],hover:.95,bob:.035,turn:-.85,size:[.85,.25],shadowK:.5,
   light:{hemi:[0xdff6ff,0x2a5a7a,.75],key:[0xffffff,1.25],fill:[0xcfe9ff,.4],rim:.45,catcher:.22},
   ground:['rgba(236,220,170,1)','rgba(222,203,150,.9)','rgba(210,190,140,0)',()=>`rgba(${170+Math.random()*50|0},${140+Math.random()*50|0},${90+Math.random()*40|0},.45)`,2,2],
   shadow:[2.4,1.3,'20,50,70',.45],treat:k=>[.55-.4*Math.min(1,k*2),.95,1.05],ball:1.1,bubbles:.5}
 };
 function buildWorld(name){
  const W=WORLDS[name],g=new THREE.Group();
  scene.background=W.backdrop();$('foxStage').style.background=W.stage;
  const L=W.light;lights.hemi.color.setHex(L.hemi[0]);lights.hemi.groundColor.setHex(L.hemi[1]);lights.hemi.intensity=L.hemi[2];
  lights.key.color.setHex(L.key[0]);lights.key.intensity=L.key[1];lights.fill.color.setHex(L.fill[0]);lights.fill.intensity=L.fill[1];lights.rim.intensity=L.rim;lights.catcher.material.opacity=L.catcher;
  camera.position.set(...W.cam);camera.lookAt(...W.look);
  // the ground patch under him, with soft edges
  const gc=document.createElement('canvas');gc.width=gc.height=256;{const x=gc.getContext('2d'),G=x.createRadialGradient(128,128,10,128,128,128),[a,b,c,speck,sw,sh]=W.ground;G.addColorStop(0,a);G.addColorStop(.7,b);G.addColorStop(1,c);x.fillStyle=G;x.fillRect(0,0,256,256);
   for(let i=0;i<900;i++){x.fillStyle=speck();const an=Math.random()*Math.PI*2,r=Math.random()*110;x.fillRect(128+Math.cos(an)*r,128+Math.sin(an)*r,sw,sh);}}
  const ground=new THREE.Mesh(new THREE.CircleGeometry(3.4,96),new THREE.MeshBasicMaterial({map:canvasTex(gc),transparent:true,depthWrite:false,toneMapped:false}));ground.rotation.x=-Math.PI/2;ground.position.y=-.01;g.add(ground);
  const sc=document.createElement('canvas');sc.width=sc.height=128;{const x=sc.getContext('2d'),G=x.createRadialGradient(64,64,4,64,64,64);G.addColorStop(0,`rgba(${W.shadow[2]},${W.shadow[3]})`);G.addColorStop(1,`rgba(${W.shadow[2]},0)`);x.fillStyle=G;x.fillRect(0,0,128,128);}
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(W.shadow[0],W.shadow[1]),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.005;shadow.visible=false;g.add(shadow);
  // fireflies in the forest, bubbles in the sea
  const fc=document.createElement('canvas');fc.width=fc.height=64;const x=fc.getContext('2d');let flies=[],step;
  if(name==='forest'){const G=x.createRadialGradient(32,32,0,32,32,32);G.addColorStop(0,'rgba(255,248,170,1)');G.addColorStop(.2,'rgba(245,225,90,.85)');G.addColorStop(1,'rgba(240,220,80,0)');x.fillStyle=G;x.fillRect(0,0,64,64);
   const ft=new THREE.CanvasTexture(fc);for(let i=0;i<22;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
    const f={m,x:(Math.random()-.5)*5.5,y:.3+Math.random()*2.6,z:-2.6+Math.random()*2.4,p:Math.random()*10,s:.04+Math.random()*.06};m.scale.setScalar(f.s);g.add(m);flies.push(f);}
   step=time=>flies.forEach(f=>{f.m.position.set(f.x+Math.sin(time*.4+f.p)*.35,f.y+Math.sin(time*.7+f.p*2)*.2,f.z+Math.cos(time*.3+f.p)*.2);f.m.material.opacity=.35+.65*Math.max(0,Math.sin(time*1.6+f.p*3));});}
  else{x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=4;x.beginPath();x.arc(32,32,26,0,Math.PI*2);x.stroke();x.fillStyle='rgba(255,255,255,.25)';x.fill();x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.arc(22,22,6,0,Math.PI*2);x.fill();
   const ft=new THREE.CanvasTexture(fc);for(let i=0;i<20;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,transparent:true,depthWrite:false}));
    const f={m,x:(Math.random()-.5)*5,y:Math.random()*3,z:-2.4+Math.random()*2.6,p:Math.random()*10,s:.05+Math.random()*.08,v:.18+Math.random()*.25};m.scale.setScalar(f.s);g.add(m);flies.push(f);}
   step=time=>flies.forEach(f=>{const y=(f.y+time*f.v)%3.2;f.m.position.set(f.x+Math.sin(time*1.1+f.p)*.08,y,f.z);f.m.material.opacity=Math.min(1,(3.2-y)*2)*.8;});}
  scene.add(g);
  return {name,cfg:W,group:g,shadow,step};
 }
 /* Free the graphics memory of a world or a model that is no longer shown (iPad Safari has little to spare). */
 function dispose(o){if(!o)return;o.traverse(n=>{if(n.geometry)n.geometry.dispose();(Array.isArray(n.material)?n.material:n.material?[n.material]:[]).forEach(m=>{Object.values(m).forEach(v=>{if(v&&v.isTexture)v.dispose();});m.dispose();});});}
 /* Show the chosen buddy in his own world; swapping animals swaps the world too. */
 let loading=null;
 async function setBuddy(id){
  const b=BB.get(id);
  if(!world||world.name!==b.world){if(world){scene.remove(world.group);dispose(world.group);if(scene.background&&scene.background.isTexture)scene.background.dispose();}world=buildWorld(b.world);}
  if(model&&modelId===b.id)return;
  if(fox){scene.remove(fox);dispose(fox);fox=null;model=null;modelId='';}
  const want=b.id;loading=want;
  const m=b.loader==='fox'?await loadFoxModel(THREE,b.model):await loadSeaModel(THREE,b.model,{length:b.length});
  const r=m.root||m.fox;
  if(loading!==want||buddy().id!==want){dispose(r);return;}           // he picked again while this one was loading
  model=m;fox=r;parts=m.parts;parts.shadow=world.shadow;modelId=want;scene.add(fox);fox.rotation.y=world.cfg.turn;wear();
 }
 async function init3d(){
  if(T)return true;
  try{await loadThree();}catch(e){$('foxNote').textContent='Connect to the internet once to wake your buddy.';return false;}
  const canvas=$('foxCanvas');
  guardSet({state:'starting',at:Date.now()});
  // Retina tablets: no extra antialiasing and at most 2× pixels; this keeps graphics memory modest.
  const dpr=window.devicePixelRatio||1;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:dpr<2,alpha:true,powerPreference:'low-power'});}catch(e){pictureMode('no-webgl');return false;}
  renderer.setPixelRatio(Math.min(2,dpr));
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pictureMode('context-lost');},false);
  // one key light with a soft shadow, gentle fill and rim, no film tone curve; each world sets their colours
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.NoToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(30,1,.1,60);
  const hemi=new THREE.HemisphereLight(0xffffff,0x888888,.6);scene.add(hemi);
  const key=new THREE.DirectionalLight(0xffffff,1.3);key.position.set(-2.2,4.5,3.2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=4;key.shadow.bias=-.0005;
  Object.assign(key.shadow.camera,{left:-2,right:2,top:2.5,bottom:-1,near:.5,far:12});scene.add(key);
  const fill=new THREE.DirectionalLight(0xdfe8ff,.35);fill.position.set(3,2,2);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xffffff,.4);rim.position.set(0,3,-4);scene.add(rim);
  const catcher=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.ShadowMaterial({opacity:.3}));catcher.rotation.x=-Math.PI/2;catcher.position.y=.002;catcher.receiveShadow=true;scene.add(catcher);
  lights={hemi,key,fill,rim,catcher};
  try{await setBuddy(state.animal);}catch(e){guardSet(null);$('foxNote').textContent=foxName()+' is still on his way. Connect to the internet once.';return false;}
  T=true;sizeRenderer();window.addEventListener('resize',()=>{if(mode==='fox'&&T)sizeRenderer();});
  // drag to turn, tap to play
  let down=null;canvas.addEventListener('pointerdown',e=>{if(!fox)return;down={x:e.clientX,r:fox.rotation.y,moved:false};try{canvas.setPointerCapture?.(e.pointerId);}catch(_){}});
  canvas.addEventListener('pointermove',e=>{if(!down||!fox)return;const dx=e.clientX-down.x;if(Math.abs(dx)>6)down.moved=true;fox.rotation.y=down.r+dx*.012;});
  canvas.addEventListener('pointerup',()=>{if(down&&!down.moved)hop();down=null;});
  return true;
 }
 let lastT=0;
 function loop(t){
  if(mode!=='fox'){raf=0;lastT=0;return;}raf=requestAnimationFrame(loop);
  const dt=lastT?Math.min(.1,(t-lastT)/1000):0;lastT=t;const time=t/1000,g=X.growth(progressCached().points),W=world.cfg;
  if(fox&&model){
   const s=W.size[0]+W.size[1]*g;fox.scale.set(s,s,s);
   let y=0;if(anim.hop){const k=(t-anim.hop.t0)/600;if(k>=1)anim.hop=null;else y=Math.sin(k*Math.PI)*.12;}
   const bob=reduce()?0:Math.sin(time*1.3)*W.bob;fox.position.y=W.hover+y+bob;world.shadow.scale.setScalar(1-y*W.shadowK);
   model.update(reduce()?dt*.5:dt);
  }
  if(!reduce())world.step(time);
  sprites=sprites.filter(sp=>{const k=(t-sp.t0)/sp.dur;if(k>=1){scene.remove(sp.obj);dispose(sp.obj);return false;}sp.step(k,sp.obj);return true;});
  renderer.render(scene,camera);
  if(!settled&&t-startedAt>4000){settled=true;guardSet({state:'ok',at:Date.now()});}
 }
 let settled=false,startedAt=0;
 function emojiSprite(e,size=.5){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d');c.font='100px serif';c.textAlign='center';c.textBaseline='middle';c.fillText(e,64,70);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true}));sp.scale.set(size,size,size);return sp;}
 function hearts(n=5){const fx=$('foxFx');for(let i=0;i<n;i++){const h=document.createElement('span');h.className='fox-heart';h.textContent=['💛','✨','🧡'][i%3];h.style.left=(35+Math.random()*30)+'%';h.style.animationDelay=(i*.12)+'s';fx.append(h);setTimeout(()=>h.remove(),1800);}}
 function hop(){if(!T||!model)return;model.play(pick(X.tricks(progressCached().points,buddy().tricks)).clip);sndTap();hearts(3);if(Math.random()<.35)say(pick([...buddy().sounds,'Hello '+kid()+'!','Again! Again!']),true);}
 function useItem(it){if(!T||!model){hearts(6);sndGood();say(it.kind==='treat'?pick(['Yum!','Mmm, thank you!','Delicious!']):'Wheee!',true);return;}
  const t0=performance.now(),W=world.cfg,C=buddy().clips;
  if(it.kind==='treat'){const sp=emojiSprite(it.emoji,.45);scene.add(sp);sprites.push({obj:sp,t0,dur:1900,step:(k,o)=>{o.position.set(...W.treat(k));const s=.45*(1-Math.max(0,k-.5)*2);o.scale.set(s,s,s);}});model.play(C.treat);setTimeout(()=>{hearts(6);sndGood();},1500);say(pick(['Yum!','Mmm, thank you!','Delicious!']),true);}
  if(it.id==='ball'){const sp=emojiSprite(it.emoji,.35);scene.add(sp);sprites.push({obj:sp,t0,dur:2600,step:(k,o)=>{o.position.set(Math.sin(k*Math.PI*2)*1.2,W.ball+Math.abs(Math.sin(k*Math.PI*5))*.4,.9);}});setTimeout(()=>model.play(C.ball),500);setTimeout(()=>hearts(5),2300);say('Catch!',true);}
  if(it.id==='bubbles'){for(let i=0;i<7;i++){const sp=emojiSprite('🫧',.25+Math.random()*.15);scene.add(sp);const x0=(Math.random()-.5)*1.8;sprites.push({obj:sp,t0:t0+i*180,dur:2400,step:(k,o)=>{o.position.set(x0+Math.sin(k*6+i)*.15,W.bubbles+k*2.2,.6);}});}setTimeout(()=>model.play(C.bubbles),600);say('Pop! Pop!',true);}
 }
 function wear(){if(parts.acc)Object.entries(parts.acc).forEach(([k,o])=>o.visible=state.wearing===k);}

 /* ---------- den UI ---------- */
 function drawUI(){
  const p=progress(),tails=X.tails(p.points),nt=X.nextTail(p.points),b=buddy(),c=b.cur;
  $('foxName').textContent=foxName();
  $('foxLeaves').innerHTML=c.emoji+' <b>'+X.balance(state)+'</b>';$('foxLeaves').setAttribute('aria-label',c.many[0].toUpperCase()+c.many.slice(1));
  const tl=$('foxTails');tl.replaceChildren();
  for(let i=0;i<X.TRICK_COUNT;i++){const s=document.createElement('span');s.className='fox-tailicon'+(i<tails?' on':'');s.title=i<tails?b.tricks[i].name:'';s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19c4-1 8-6 10-15 2 5 4 10 8 15z"/></svg>';tl.append(s);}
  if(nt){const bar=document.createElement('div');bar.className='fox-next';const prev=X.TAIL_AT[tails-1]||0,f=(p.points-prev)/Math.max(1,nt.at-prev);bar.innerHTML='<span style="width:'+Math.round(f*100)+'%"></span>';bar.setAttribute('aria-label','Next trick');tl.append(bar);}
  const shop=$('foxShop');shop.replaceChildren();
  X.SHOP.forEach(raw=>{const it=BB.look(b,raw),owned=state.owned.includes(it.id),btn=document.createElement('button');btn.type='button';btn.className='fox-item'+(owned?' owned':'')+(state.wearing===it.id?' wearing':'')+(!owned&&X.balance(state)<it.cost?' poor':'');
   btn.setAttribute('aria-label',it.label+(owned?'':' costs '+it.cost+' '+c.many));btn.innerHTML='<span class="fox-ie">'+it.emoji+'</span><small>'+(owned?(state.wearing===it.id?'on':'✓'):c.emoji+it.cost)+'</small>';
   btn.onclick=()=>{if(mode!=='fox')return;const r=X.buy(state,it.id);
    if(!r.ok){sndOops();say('You need '+r.need+' more '+c.many+'. Read and play to collect '+c.many+'!',true);return;}
    state=r.state;save();if(it.kind==='wear'){wear();hearts(4);sndGood();say(state.wearing===it.id?'Looking great!':'All done.',true);}else useItem(it);drawUI();};shop.append(btn);});
 }
 const greet=dn=>(dn&&dn.woke?foxName()+' woke up from his nap! ':'Hi '+kid()+'! I am '+foxName()+', your '+buddy().noun+'. ')+'Tap me to play. Use your '+cur().many+' for treats and toys.';
 /* Jonah picked another animal while in the den: show him in his own world and say hello. */
 async function swapTo(id){
  drawUI();updateHomeBadge();
  if(T){try{await setBuddy(id);}catch(e){$('foxNote').textContent=foxName()+' is still on his way. Connect to the internet once.';}}
  else if($('foxPicture'))$('foxPicture').src=buddy().pic;
  phrase=greet();hearts(8);say(phrase,true);
 }
 async function open(){
  if(!BB.chosen(state.animal)){ensureChosen(()=>open());return;}
  const dn=napping();
  if(dn.napping){shutUp();$('foxNapTitle').textContent=foxName()+' is napping';$('foxNapHero').src=buddy().shut;nap.hidden=false;$('foxNapGo').focus();say(NAP_SAY(foxName()),true);return;}
  progCache=null;shutUp();mode='fox';show('fox');drawUI();denWatch();
  if(pictureOnly()){pictureMode(guardGet()?.why||'previous-crash');}
  else if(await init3d()){try{await setBuddy(state.animal);}catch(e){}}
  if(T)wear();
  const p=progress(),tails=X.tails(p.points);
  if(tails>(state.tailsSeen||1)){const tr=buddy().tricks[tails-1];if(T&&model)setTimeout(()=>model.play(tr.clip),600);
   phrase='Wow! '+foxName()+' learned a new trick: '+tr.name+'! All your reading and maths taught him. Tap him to see his tricks.';
   state.tailsSeen=tails;save();setTimeout(()=>{hearts(10);sndGood();say(phrase,true);},400);}
  else{phrase=greet(dn);say(phrase,true);}
  updateHomeBadge();
  if(T&&!raf){settled=false;guardSet({state:'starting',at:Date.now()});startedAt=performance.now();raf=requestAnimationFrame(loop);}
 }
 /* Home: the buddy button shows the animal he chose, and sparkles when a new trick is waiting. */
 function updateHomeBadge(){const b=$('foxBtn');if(!b)return;const t=X.tails(progress().points);b.classList.toggle('fox-new',t>(state.tailsSeen||1));
  const bu=buddy(),chosen=BB.chosen(state.animal),img=b.querySelector('img'),label='My '+(chosen?bu.noun:'buddy');
  if(img&&img.getAttribute('src')!==bu.pic)img.setAttribute('src',bu.pic);b.setAttribute('aria-label',label);const st=b.querySelector('strong');if(st)st.textContent=label;}
 function leave(){if(raf){cancelAnimationFrame(raf);raf=0;}const g=guardGet();if(g&&g.state==='starting')guardSet(null);}
 // grown-ups: choose the animal, name him, and the models' credits
 const credit=b=>'<li>'+b.name[0].toUpperCase()+b.name.slice(1)+': <a href="'+b.credit.url+'" target="_blank" rel="noopener">“'+b.credit.title+'”</a> by '+b.credit.by+', CC BY 4.0 (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">licence</a>); '+b.credit.changed+'.</li>';
 const panel=document.createElement('details');panel.className='parent-settings';panel.innerHTML='<summary>Jonah’s buddy</summary><p class="muted">Jonah chooses his buddy the first time he opens it: the fox, the orca or the big orca. He can switch any time with the pictures in the corner of the den, and his tricks, '+
  'savings and things to wear stay with him. Buddy grows bigger as Jonah learns, and learns a new trick at each of nine milestones: reading routes passed, plus two points for each maths Gym badge. The ninth trick comes when both paths are finished. Every star he earns gives Buddy a shell (a leaf for the fox) to spend on treats, toys and things to wear, and each focused round adds 3 more. After 5 minutes in the den Buddy takes a nap; he wakes when Jonah finishes another focus round (or after 30 minutes). Buddy is never hungry or sad.</p>'+
  '<p class="muted">3D models, free on Sketchfab:</p><ul class="muted">'+BB.LIST.map(credit).join('')+'</ul>'+
  '<label>Buddy <select id="foxAnimalIn"><option value="">Let Jonah choose</option>'+BB.LIST.map(b=>'<option value="'+b.id+'">'+b.name[0].toUpperCase()+b.name.slice(1)+'</option>').join('')+'</select></label> '+
  '<label>Name <input class="syinput" id="foxNameIn" maxlength="14" placeholder="Buddy"></label> <button class="btn" id="foxNameSave">Save</button><p class="muted" id="foxStatus"></p><p class="muted" id="fox3dStatus"></p><button class="btn" id="fox3dRetry" hidden>Try 3D again</button>';
 ($('mathPathPanel')||$('learningDashboard')).after(panel);
 panel.addEventListener('toggle',()=>{if(!panel.open)return;$('foxNameIn').value=state.name||'';$('foxAnimalIn').value=state.animal||'';const p=progress(),nt=X.nextTail(p.points);$('foxStatus').textContent=`${X.tails(p.points)} of 9 tricks · ${p.routes} reading routes + ${p.badges} Gym badges = ${p.points} of ${X.MAX_POINTS} points${nt?` · next trick at ${nt.at}`:''} · ${X.balance(state)} ${cur().many} to spend (${state.earned} earned).`;});
 const show3d=()=>{const g=guardGet(),on=!!g&&g.state==='picture';$('fox3dStatus').textContent=on?'Buddy is showing as a picture on this tablet because the 3D den stopped unexpectedly'+(g.why==='context-lost'?' (graphics memory).':'.')+' Close other Safari tabs, then try again.':'';$('fox3dRetry').hidden=!on;};
 panel.addEventListener('toggle',()=>{if(panel.open)show3d();});
 $('fox3dRetry').onclick=()=>{guardSet(null);show3d();$('foxStatus').textContent='3D will be tried next time Buddy opens. Reload the app first if it was just closed.';};
 $('foxNameSave').onclick=()=>{state.name=$('foxNameIn').value.trim().slice(0,14);state.animal=BB.chosen($('foxAnimalIn').value)?$('foxAnimalIn').value:'';save();updateHomeBadge();$('foxStatus').textContent='Saved.';};
 return {_model:()=>model,_buddy:()=>modelId,open,leave,earn,updateHomeBadge,ensureChosen,pick:openPick,buddy,get state(){return state;},payload:()=>state,
  applyState(m){if(m){const was=state.animal;state=X.mergeState(state,m);save();updateHomeBadge();if(was!==state.animal&&mode==='fox')swapTo(state.animal);}}};
}
