/* Jonah's shark lagoon: Buddy, a 3D great white rigged for this app (shark-model.js, assets/shark.glb),
   with Three.js r128 bundled for offline use. Ids and storage keys still say "fox" so saved progress carries over. */
function createFox(){
 'use strict';
 const X=PokeFox,$=id=>document.getElementById(id),KEY='pokemath_fox_v1';
 let state=X.freshState();try{state=X.mergeState(state,JSON.parse(localStorage.getItem(KEY)||'null'));}catch(e){}
 function save(){state.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}if(typeof schedulePush==='function')schedulePush();}
 const foxName=()=>state.name||'Buddy';
 const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

 /* Learning progress → milestones and tricks. Reading routes and maths Gym badges, rebuilt from synced records. */
 function progress(){
  try{const s=adventure.tracker?.sessions||{};
   const r=PokeReadingCore.withSessions(reading.state,s),routes=Object.keys(r.passed||{}).length;
   const m=PokeMathPath.withSessions(mathPath.state,s),badges=Object.keys(m.badges||{}).length;
   return {routes,badges,points:X.points(routes,badges)};}catch(e){return {routes:0,badges:0,points:0};}
 }
 /* Every star he earns anywhere drops a shell for Buddy; a focused round adds a few more. */
 function earn(n){if(n>0){state.earned+=n;save();updateHomeBadge();}}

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
  say(foxName()+' is sleepy. Nap time! Next time, help him swim to a treat, and he will wake up.',true);
  $('foxNote').textContent='💤 '+foxName()+' is having a nap…';
  try{if(T&&model)model.play('Shark_Swim',{once:false,fade:.6});}catch(e){}
  setTimeout(()=>{if(mode==='fox')$('backBtn').click();},5000);
 }
 const nap=document.createElement('div');nap.id='foxNap';nap.className='adventure-modal focus-break';nap.hidden=true;
 const NAP_SAY=n=>n+' is napping. Tap the big blue button to help him swim to a treat, and he will wake up! Or tap the house.';
 nap.innerHTML='<div class="adventure-dialog focus-dialog" role="dialog" aria-modal="true" aria-labelledby="foxNapTitle"><button class="btn icon focus-listen" id="foxNapListen" aria-label="Hear it again">'+PokeVisuals.icon('listen')+'</button><div class="focus-hero-wrap"><img class="focus-hero" src="assets/home/shark-shut-v102.png" alt="" width="140" height="102"><span class="fox-zzz" aria-hidden="true">💤</span></div><h2 id="foxNapTitle"></h2><p>Finish a focus round and he will wake up.</p><div class="focus-actions"><button class="btn focus-go" id="foxNapGo" aria-label="Start a focus round">'+PokeVisuals.icon('play')+'<span class="focus-go-stones" aria-hidden="true"><i></i><i></i><i></i>🐟</span></button><button class="btn secondary focus-home" id="foxNapBack" aria-label="Back home">'+PokeVisuals.icon('home')+'</button></div></div>';
 document.body.append(nap);
 nap.querySelector('#foxNapGo').onclick=()=>{nap.hidden=true;say('Here we go! Help Buddy swim.',true);setTimeout(()=>document.getElementById('homeSoundQuestBtn')?.click(),1600);};
 nap.querySelector('#foxNapBack').onclick=()=>{nap.hidden=true;shutUp();};
 nap.querySelector('#foxNapListen').onclick=()=>say(NAP_SAY(foxName()),true);
 function napping(){const c=X.denCheck(den,denCtx());den=c.den;saveDen();return c;}

 /* ---------- screen ---------- */
 const root=document.createElement('div');root.id='scr-fox';root.className='screen';
 root.innerHTML='<header class="activity-header"><h2 class="sr-only">My shark</h2><button class="btn listen-btn" id="foxListen" aria-label="Hear it again">'+PokeVisuals.icon('listen')+'</button></header>'+
  '<div class="fox-den"><div class="fox-stage" id="foxStage"><canvas id="foxCanvas" aria-label="Your shark. Tap to play."></canvas><div class="fox-fx" id="foxFx"></div><div class="fox-note" id="foxNote"></div></div>'+
  '<div class="fox-bar"><div class="fox-name" id="foxName"></div><div class="fox-leaves" id="foxLeaves" aria-label="Shells"></div></div>'+
  '<div class="fox-tails" id="foxTails" aria-label="Tricks learned"></div><div class="fox-shop" id="foxShop"></div></div>';
 $('scr-quiz').after(root);screens.fox=root.id;
 let phrase='';$('foxListen').onclick=()=>{audio();if(!soundOn)$('soundBtn').click();say(phrase,true);};

 /* ---------- 3D ---------- */
 let T=null,renderer,scene,camera,fox,parts={},raf=0,clock0=0,anim={},sprites=[];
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
  if(!$('foxPicture')){const img=document.createElement('img');img.id='foxPicture';img.className='fox-picture';img.alt='';img.src='assets/home/shark-v102.png';img.onclick=()=>{hearts(3);sndTap();};st.prepend(img);}
  $('foxNote').textContent='';
 }
 window.addEventListener('pagehide',()=>{const g=guardGet();if(g&&g.state==='starting')guardSet(null);});
 function script(src){return new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;document.head.append(s);});}
 async function loadThree(){if(!window.THREE)await script('assets/vendor/three-r128.min.js?v=76');if(!THREE.GLTFLoader)await script('assets/vendor/three-GLTFLoader-r128.js?v=76');if(!THREE.SkeletonUtils)await script('assets/vendor/three-SkeletonUtils-r128.js?v=76');}
 let model=null;
 async function buildFox(){model=await loadSharkModel(THREE,'assets/shark.glb?v=102');fox=model.root;parts=model.parts;scene.add(fox);}
 let progCache=null,progAt=0;
 function progressCached(){const now=Date.now();if(!progCache||now-progAt>2000){progCache=progress();progAt=now;}return progCache;}
 function sizeRenderer(){const st=$('foxStage'),w=st.clientWidth||360,h=Math.round(Math.min(w*.95,540));renderer.setSize(w,h,false);$('foxCanvas').style.height=h+'px';camera.aspect=w/h;camera.updateProjectionMatrix();}
 let flies=[];
 /* Under the sea, painted once on a canvas: deep blue water, sun rays, sand, seaweed, coral and bubbles. */
 function oceanBackdrop(){const W=1024,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const sea=x.createLinearGradient(0,0,0,H);sea.addColorStop(0,'#8fdcf2');sea.addColorStop(.35,'#3fa6d4');sea.addColorStop(.7,'#1f6fa6');sea.addColorStop(1,'#154e7c');x.fillStyle=sea;x.fillRect(0,0,W,H);
  // sun rays from the surface
  x.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const x0=W*(.1+i*.1)+Math.random()*40,w=30+Math.random()*60,g=x.createLinearGradient(0,0,0,H*.8);g.addColorStop(0,'rgba(255,255,230,.22)');g.addColorStop(1,'rgba(255,255,230,0)');x.fillStyle=g;x.beginPath();x.moveTo(x0,0);x.lineTo(x0+w,0);x.lineTo(x0+w*2.6+120,H*.8);x.lineTo(x0+w*1.2+60,H*.8);x.closePath();x.fill();}
  x.globalCompositeOperation='source-over';
  // far reef silhouettes
  x.filter='blur(6px)';for(let i=0;i<14;i++){const px=Math.random()*W,r=40+Math.random()*90;x.fillStyle=`rgba(${20+Math.random()*30|0},${80+Math.random()*40|0},${120+Math.random()*30|0},.55)`;x.beginPath();x.ellipse(px,H*.74,r,r*.6,0,0,Math.PI*2);x.fill();}x.filter='none';
  // sandy floor
  const sand=x.createLinearGradient(0,H*.76,0,H);sand.addColorStop(0,'#e9d8a6');sand.addColorStop(1,'#c9b07a');x.fillStyle=sand;x.beginPath();x.moveTo(0,H*.8);for(let px=0;px<=W;px+=32)x.lineTo(px,H*.79+Math.sin(px*.012)*14);x.lineTo(W,H);x.lineTo(0,H);x.closePath();x.fill();
  for(let i=0;i<500;i++){x.fillStyle=`rgba(${150+Math.random()*60|0},${120+Math.random()*50|0},${70+Math.random()*40|0},.35)`;x.fillRect(Math.random()*W,H*(.8+Math.random()*.2),2,2);}
  // seaweed and coral
  const weed=(px,h,col)=>{x.strokeStyle=col;x.lineWidth=12;x.lineCap='round';x.beginPath();x.moveTo(px,H*.86);for(let k=1;k<=8;k++)x.lineTo(px+Math.sin(k*.9+px)*18,H*.86-h*k/8);x.stroke();};
  [[.05,300,'#2f8f5b'],[.09,220,'#3aa66a'],[.9,280,'#2f8f5b'],[.95,200,'#47b878'],[.3,140,'#3aa66a'],[.72,160,'#2f8f5b']].forEach(([px,h,col])=>weed(px*W,h,col));
  [[.18,'#f28b82'],[.8,'#f6b26b'],[.6,'#e57ca8'],[.4,'#f6b26b']].forEach(([px,col])=>{x.fillStyle=col;for(let k=0;k<7;k++){x.beginPath();x.arc(px*W+(Math.random()-.5)*60,H*.85-Math.random()*50,10+Math.random()*12,0,Math.PI*2);x.fill();}});
  // a few shells and starfish on the sand
  for(let i=0;i<6;i++){x.font=(30+Math.random()*16|0)+'px serif';x.fillText(['🐚','⭐','🐚'][i%3],Math.random()*W,H*(.9+Math.random()*.08));}
  // painted bubbles
  for(let i=0;i<70;i++){const px=Math.random()*W,py=Math.random()*H*.75,r=2+Math.random()*7;x.strokeStyle=`rgba(255,255,255,${.25+Math.random()*.4})`;x.lineWidth=1.5;x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.stroke();}
  const v=x.createRadialGradient(W/2,H*.45,W*.3,W/2,H*.45,W*.8);v.addColorStop(0,'rgba(10,40,70,0)');v.addColorStop(1,'rgba(10,40,70,.45)');x.fillStyle=v;x.fillRect(0,0,W,H);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
 async function init3d(){
  if(T)return true;
  try{await loadThree();}catch(e){$('foxNote').textContent='Connect to the internet once to wake your shark.';return false;}
  const canvas=$('foxCanvas');
  guardSet({state:'starting',at:Date.now()});
  // Retina tablets: no extra antialiasing and at most 2× pixels; this keeps graphics memory modest.
  const dpr=window.devicePixelRatio||1;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:dpr<2,alpha:true,powerPreference:'low-power'});}catch(e){pictureMode('no-webgl');return false;}
  renderer.setPixelRatio(Math.min(2,dpr));
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pictureMode('context-lost');},false);
  // Sunlight from the surface with a soft shadow on the sand, gentle sea-blue fill, no film tone curve
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.NoToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(30,1,.1,60);camera.position.set(0,1.25,4.3);camera.lookAt(0,.92,0);
  scene.background=oceanBackdrop();
  scene.add(new THREE.HemisphereLight(0xdff6ff,0x2a5a7a,.75));
  const key=new THREE.DirectionalLight(0xffffff,1.25);key.position.set(-2.2,4.5,3.2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=4;key.shadow.bias=-.0005;
  Object.assign(key.shadow.camera,{left:-2,right:2,top:2.5,bottom:-1,near:.5,far:12});scene.add(key);
  const fill=new THREE.DirectionalLight(0xcfe9ff,.4);fill.position.set(3,2,2);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xffffff,.45);rim.position.set(0,3,-4);scene.add(rim);
  const catcher=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.ShadowMaterial({opacity:.22}));catcher.rotation.x=-Math.PI/2;catcher.position.y=.002;catcher.receiveShadow=true;scene.add(catcher);
  // a sandy patch with soft edges, and a soft shadow under him
  const gc=document.createElement('canvas');gc.width=gc.height=256;{const x=gc.getContext('2d'),g=x.createRadialGradient(128,128,10,128,128,128);g.addColorStop(0,'rgba(236,220,170,1)');g.addColorStop(.7,'rgba(222,203,150,.9)');g.addColorStop(1,'rgba(210,190,140,0)');x.fillStyle=g;x.fillRect(0,0,256,256);
   for(let i=0;i<900;i++){x.fillStyle=`rgba(${170+Math.random()*50|0},${140+Math.random()*50|0},${90+Math.random()*40|0},.45)`;const a=Math.random()*Math.PI*2,r=Math.random()*110;x.fillRect(128+Math.cos(a)*r,128+Math.sin(a)*r,2,2);}}
  const gt=new THREE.CanvasTexture(gc);gt.encoding=THREE.sRGBEncoding;
  const ground=new THREE.Mesh(new THREE.CircleGeometry(3.4,96),new THREE.MeshBasicMaterial({map:gt,transparent:true,depthWrite:false,toneMapped:false}));ground.rotation.x=-Math.PI/2;ground.position.y=-.01;scene.add(ground);
  const sc=document.createElement('canvas');sc.width=sc.height=128;{const x=sc.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(20,50,70,.45)');g.addColorStop(1,'rgba(20,50,70,0)');x.fillStyle=g;x.fillRect(0,0,128,128);}
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.005;scene.add(shadow);
  // bubbles drifting up
  const fc=document.createElement('canvas');fc.width=fc.height=64;{const x=fc.getContext('2d');x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=4;x.beginPath();x.arc(32,32,26,0,Math.PI*2);x.stroke();x.fillStyle='rgba(255,255,255,.25)';x.fill();x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.arc(22,22,6,0,Math.PI*2);x.fill();}
  const ft=new THREE.CanvasTexture(fc);flies=[];for(let i=0;i<20;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,transparent:true,depthWrite:false}));
   const f={m,x:(Math.random()-.5)*5,y:Math.random()*3,z:-2.4+Math.random()*2.6,p:Math.random()*10,s:.05+Math.random()*.08,v:.18+Math.random()*.25};m.scale.setScalar(f.s);scene.add(m);flies.push(f);}
  try{await buildFox();}catch(e){guardSet(null);$('foxNote').textContent='Buddy is still swimming over. Connect to the internet once.';return false;}
  fox.rotation.y=-.85;parts.shadow=shadow;shadow.visible=false;T=true;sizeRenderer();window.addEventListener('resize',()=>{if(mode==='fox')sizeRenderer();});
  // drag to turn, tap to play
  let down=null;canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,r:fox.rotation.y,moved:false};try{canvas.setPointerCapture?.(e.pointerId);}catch(_){}});
  canvas.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x;if(Math.abs(dx)>6)down.moved=true;fox.rotation.y=down.r+dx*.012;});
  canvas.addEventListener('pointerup',()=>{if(down&&!down.moved)hop();down=null;});
  return true;
 }
 let lastT=0;
 function loop(t){
  if(mode!=='fox'){raf=0;lastT=0;return;}raf=requestAnimationFrame(loop);
  const dt=lastT?Math.min(.1,(t-lastT)/1000):0;lastT=t;const time=t/1000,g=X.growth(progressCached().points);
  const s=.85+.25*g;fox.scale.set(s,s,s);
  let y=0;if(anim.hop){const k=(t-anim.hop.t0)/600;if(k>=1)anim.hop=null;else y=Math.sin(k*Math.PI)*.12;}
  if(anim.spin){const k=(t-anim.spin.t0)/1100;if(k>=1){anim.spin=null;}else fox.rotation.y=anim.spin.r+k*Math.PI*2;}
  const HOVER=.95,bob=reduce()?0:Math.sin(time*1.3)*.035;fox.position.y=HOVER+y+bob;parts.shadow.scale.setScalar(.8-y*.5);
  if(!reduce())flies.forEach(f=>{const y=(f.y+time*f.v)%3.2;f.m.position.set(f.x+Math.sin(time*1.1+f.p)*.08,y,f.z);f.m.material.opacity=Math.min(1,(3.2-y)*2)*.8;});
  model.update(reduce()?dt*.5:dt);
  sprites=sprites.filter(sp=>{const k=(t-sp.t0)/sp.dur;if(k>=1){scene.remove(sp.obj);return false;}sp.step(k,sp.obj);return true;});
  renderer.render(scene,camera);
  if(!settled&&t-startedAt>4000){settled=true;guardSet({state:'ok',at:Date.now()});}
 }
 let settled=false,startedAt=0;
 function emojiSprite(e,size=.5){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d');c.font='100px serif';c.textAlign='center';c.textBaseline='middle';c.fillText(e,64,70);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true}));sp.scale.set(size,size,size);return sp;}
 function hearts(n=5){const fx=$('foxFx');for(let i=0;i<n;i++){const h=document.createElement('span');h.className='fox-heart';h.textContent=['💛','✨','🧡'][i%3];h.style.left=(35+Math.random()*30)+'%';h.style.animationDelay=(i*.12)+'s';fx.append(h);setTimeout(()=>h.remove(),1800);}}
 function hop(){if(!T)return;model.play(pick(X.tricks(progressCached().points)).clip);sndTap();hearts(3);if(Math.random()<.35)say(pick(['Chomp chomp!','Hello '+(childName||'Jonah')+'!','Again! Again!','Splash!']),true);}
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 function useItem(it){if(!T){hearts(6);sndGood();say(it.kind==='treat'?pick(['Yum!','Mmm, thank you!','Delicious!']):'Wheee!',true);return;}const t0=performance.now();
  if(it.kind==='treat'){const sp=emojiSprite(it.emoji,.45);scene.add(sp);sprites.push({obj:sp,t0,dur:1900,step:(k,o)=>{o.position.set(.55-.4*Math.min(1,k*2),.95,1.05);const s=.45*(1-Math.max(0,k-.5)*2);o.scale.set(s,s,s);}});model.play(X.CLIPS.treat);setTimeout(()=>{hearts(6);sndGood();},1500);say(pick(['Yum!','Mmm, thank you!','Delicious!']),true);}
  if(it.id==='ball'){const sp=emojiSprite(it.emoji,.35);scene.add(sp);sprites.push({obj:sp,t0,dur:2600,step:(k,o)=>{o.position.set(Math.sin(k*Math.PI*2)*1.2,1.1+Math.abs(Math.sin(k*Math.PI*5))*.4,.9);}});setTimeout(()=>model.play(X.CLIPS.ball),500);setTimeout(()=>hearts(5),2300);say('Catch!',true);}
  if(it.id==='bubbles'){for(let i=0;i<7;i++){const sp=emojiSprite('🫧',.25+Math.random()*.15);scene.add(sp);const x0=(Math.random()-.5)*1.8;sprites.push({obj:sp,t0:t0+i*180,dur:2400,step:(k,o)=>{o.position.set(x0+Math.sin(k*6+i)*.15,.5+k*2.2,.6);}});}setTimeout(()=>model.play(X.CLIPS.bubbles),600);say('Pop! Pop!',true);}
 }
 function wear(){if(parts.acc)Object.entries(parts.acc).forEach(([k,o])=>o.visible=state.wearing===k);}

 /* ---------- den UI ---------- */
 function drawUI(){
  const p=progress(),tails=X.tails(p.points),nt=X.nextTail(p.points);
  $('foxName').textContent=foxName();
  $('foxLeaves').innerHTML='🐚 <b>'+X.balance(state)+'</b>';
  const tl=$('foxTails');tl.replaceChildren();
  for(let i=0;i<9;i++){const s=document.createElement('span');s.className='fox-tailicon'+(i<tails?' on':'');s.title=i<tails?X.TRICKS[i].name:'';s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19c4-1 8-6 10-15 2 5 4 10 8 15z"/></svg>';tl.append(s);}
  if(nt){const bar=document.createElement('div');bar.className='fox-next';const prev=X.TAIL_AT[tails-1]||0,f=(p.points-prev)/Math.max(1,nt.at-prev);bar.innerHTML='<span style="width:'+Math.round(f*100)+'%"></span>';bar.setAttribute('aria-label','Next trick');tl.append(bar);}
  const shop=$('foxShop');shop.replaceChildren();
  X.SHOP.forEach(it=>{const owned=state.owned.includes(it.id),b=document.createElement('button');b.type='button';b.className='fox-item'+(owned?' owned':'')+(state.wearing===it.id?' wearing':'')+(!owned&&X.balance(state)<it.cost?' poor':'');
   b.setAttribute('aria-label',it.label+(owned?'':' costs '+it.cost+' shells'));b.innerHTML='<span class="fox-ie">'+it.emoji+'</span><small>'+(owned?(state.wearing===it.id?'on':'✓'):'🐚'+it.cost)+'</small>';
   b.onclick=()=>{if(mode!=='fox')return;const r=X.buy(state,it.id);
    if(!r.ok){sndOops();say('You need '+r.need+' more shells. Read and play to collect shells!',true);return;}
    state=r.state;save();if(it.kind==='wear'){wear();hearts(4);sndGood();say(state.wearing===it.id?'Looking great!':'All done.',true);}else useItem(it);drawUI();};shop.append(b);});
 }
 async function open(){
  const dn=napping();
  if(dn.napping){shutUp();$('foxNapTitle').textContent=foxName()+' is napping';nap.hidden=false;$('foxNapGo').focus();say(NAP_SAY(foxName()),true);return;}
  progCache=null;shutUp();mode='fox';show('fox');drawUI();denWatch();
  if(pictureOnly()){pictureMode(guardGet()?.why||'previous-crash');}
  else await init3d();
  if(T)wear();
  const p=progress(),tails=X.tails(p.points);
  if(tails>(state.tailsSeen||1)){const tr=X.TRICKS[tails-1];if(T)setTimeout(()=>model.play(tr.clip),600);
   phrase='Wow! '+foxName()+' learned a new trick: '+tr.name+'! All your reading and maths taught him. Tap him to see his tricks.';
   state.tailsSeen=tails;save();setTimeout(()=>{hearts(10);sndGood();say(phrase,true);},400);}
  else{phrase=(dn.woke?foxName()+' woke up from his nap! ':'This is '+foxName()+' the shark. ')+'Tap to play. Use your shells for treats and toys.';say(phrase,true);}
  updateHomeBadge();
  if(T&&!raf){settled=false;guardSet({state:'starting',at:Date.now()});startedAt=performance.now();raf=requestAnimationFrame(loop);}
 }
 /* Home: the shark button sparkles when a new trick is waiting. */
 function updateHomeBadge(){const b=$('foxBtn');if(!b)return;const t=X.tails(progress().points);b.classList.toggle('fox-new',t>(state.tailsSeen||1));}
 function leave(){if(raf){cancelAnimationFrame(raf);raf=0;}const g=guardGet();if(g&&g.state==='starting')guardSet(null);}
 // grown-ups: name the shark
 const panel=document.createElement('details');panel.className='parent-settings';panel.innerHTML='<summary>Jonah’s shark</summary><p class="muted">Buddy grows bigger as Jonah learns, and learns a new trick at each of nine milestones: reading routes passed, plus two points for each maths Gym badge. The ninth trick comes when both paths are finished. Every star he earns gives Buddy a shell to spend on treats, toys and things to wear, and each focused round adds 3 more. After 5 minutes in the den Buddy takes a nap; he wakes when Jonah finishes another focus round (or after 30 minutes). The shark is never hungry or sad.</p><p class="muted">3D shark (repainted in a clean cartoon style with a new grin and teeth): <a href="https://www.fab.com/listings/6b300cce-72fc-4951-a4c2-38057920e805" target="_blank" rel="noopener">“Shark low poly”</a> by Agher, free on Fab (Sketchfab). Changed for this app: made lighter, and given a skeleton, an opening jaw, tricks and things to wear.</p><label>Name <input class="syinput" id="foxNameIn" maxlength="14" placeholder="Buddy"></label> <button class="btn" id="foxNameSave">Save</button><p class="muted" id="foxStatus"></p><p class="muted" id="fox3dStatus"></p><button class="btn" id="fox3dRetry" hidden>Try the 3D shark again</button>';
 ($('mathPathPanel')||$('learningDashboard')).after(panel);
 panel.addEventListener('toggle',()=>{if(!panel.open)return;$('foxNameIn').value=state.name||'';const p=progress(),nt=X.nextTail(p.points);$('foxStatus').textContent=`${X.tails(p.points)} of 9 tricks · ${p.routes} reading routes + ${p.badges} Gym badges = ${p.points} of ${X.MAX_POINTS} points${nt?` · next trick at ${nt.at}`:''} · ${X.balance(state)} shells to spend (${state.earned} earned).`;});
 const show3d=()=>{const g=guardGet(),on=!!g&&g.state==='picture';$('fox3dStatus').textContent=on?'Buddy is showing as a picture on this tablet because the 3D shark stopped unexpectedly'+(g.why==='context-lost'?' (graphics memory).':'.')+' Close other Safari tabs, then try again.':'';$('fox3dRetry').hidden=!on;};
 panel.addEventListener('toggle',()=>{if(panel.open)show3d();});
 $('fox3dRetry').onclick=()=>{guardSet(null);show3d();$('foxStatus').textContent='3D will be tried next time Buddy opens. Reload the app first if it was just closed.';};
 $('foxNameSave').onclick=()=>{state.name=$('foxNameIn').value.trim().slice(0,14);save();$('foxStatus').textContent='Saved.';};
 return {_model:()=>model,open,leave,earn,updateHomeBadge,get state(){return state;},payload:()=>state,applyState(m){if(m){state=X.mergeState(state,m);save();}}};
}
