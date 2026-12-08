/* One 3D Buddy for the whole app, like Mochi in Euna's app: he lives in his home (a fish tank for the orcas, a forest
   clearing for the fox) where he swims or walks about by himself, and the same Buddy (one WebGL canvas, one model)
   is carried onto the home screen and beside the questions, where he waves, follows Jonah's finger and cheers.
   Care rules are in fox-core.js; the buttons and words are in fox-ui.js. This file only draws and moves him.

   createBuddyStage({buddy, growth, wearing, needs, on}) → {mount(view, el), unmount(view), care…, cheer…}
   Views: 'den' (his whole home), 'home' and 'corner' (just Buddy, on a transparent background). */
function createBuddyStage(opt){
 'use strict';
 const GUARD='pokemath_fox_3d_guard_v2';
 try{localStorage.removeItem('pokemath_fox_3d_guard_v1');}catch(e){}   // v108: the old marker could stay stuck on Android tablets
 const guardGet=()=>{try{return JSON.parse(localStorage.getItem(GUARD)||'null');}catch(e){return null;}};
 const guardSet=v=>{try{if(v)localStorage.setItem(GUARD,JSON.stringify(v));else localStorage.removeItem(GUARD);}catch(e){}};
 /* Crash guard (since v90): iPad Safari ends a page whose 3D drawing uses too much memory. A marker says 'starting'
    while 3D settles in (4 seconds on screen); if the page dies then, that is a crash. v108: only time on screen counts
    (a tablet closing the app in the background is not a crash), two crashes in a row are needed before Buddy becomes a
    picture, and a picture day ends: the next day 3D is tried again. */
 const RETRY_MS=20*3600e3;
 function guardStart(){   // when the app opens: should Buddy start as a picture?
  const g=guardGet();if(!g)return false;
  if(g.state==='starting'){const strikes=(g.strikes||0)+1;
   if(strikes>=2){guardSet({state:'picture',why:'crash',strikes,at:Date.now()});return true;}
   guardSet({state:'ok',strikes,at:Date.now()});return false;}
  if(g.state==='picture'){if(Date.now()-(g.at||0)>RETRY_MS){guardSet({state:'ok',strikes:1,at:Date.now()});return false;}return true;}
  return false;}
 const mark=()=>{if(document.hidden)return;const g=guardGet()||{};guardSet({state:'starting',strikes:g.strikes||0,at:Date.now()});};
 const unmark=()=>{const g=guardGet();if(g&&g.state==='starting')guardSet({state:'ok',strikes:g.strikes||0,at:Date.now()});};
 window.addEventListener('pagehide',unmark);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){unmark();return;}
  if(lost)lostAt=performance.now();                       // give the tablet a moment to hand the graphics back
  if(raf&&!settled&&!failed){startedAt=performance.now();mark();}});
 const reduce=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
 const emit=(ev,data)=>{try{opt.on&&opt.on(ev,data);}catch(e){}};
 const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

 /* WebGL draws into one hidden canvas; each place Buddy appears has its own plain picture canvas that the frame is copied
    onto. Moving a live WebGL canvas between parts of the page is not dependable on every tablet browser. */
 let glc=document.createElement('canvas');const outs={};let canvas=null,ctx2=null;
 function outFor(v){if(outs[v])return outs[v];const c=document.createElement('canvas');c.className='buddy-canvas';c.setAttribute('aria-label','Buddy. Tap him to play.');
  c.addEventListener('pointerdown',onDown);c.addEventListener('pointermove',onMove);c.addEventListener('pointerup',onUp);return outs[v]={c,x:c.getContext('2d')};}
 const fx=document.createElement('div');fx.className='buddy-fx';fx.setAttribute('aria-hidden','true');
 let T=null,renderer=null,scene=null,camera=null,lights=null,world=null,model=null,modelId='',root=null,loading=null;
 const camLook={x:0,y:0,z:0};
 let view=null,slot=null,raf=0,lastT=0,frame=0,settled=false,startedAt=0,failed=guardStart(),failWhy=failed?((guardGet()||{}).why||'crash'):'',   // crashes last time: pictures from the start
  forestBg=null,roomBg={},lost=false,lostAt=0,rebuilds=0;

 function script(src){return new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;document.head.append(s);});}
 async function loadThree(){if(!window.THREE)await script('assets/vendor/three-r128.min.js?v=97');if(!THREE.GLTFLoader)await script('assets/vendor/three-GLTFLoader-r128.js?v=97');}
 function fail(why,keep=true){failed=true;failWhy=why;if(raf){cancelAnimationFrame(raf);raf=0;}T=null;
  if(keep)guardSet({state:'picture',why,strikes:(guardGet()||{}).strikes||0,at:Date.now()});else unmark();emit('picture',why);}
 /* The drawing surface. Android can take the graphics memory back (often when the app goes to the background): Buddy
    then holds still on his last picture until it is given back, and if it is not, a new surface is made. */
 function newRenderer(){
  if(renderer){try{renderer.dispose();}catch(e){}renderer=null;glc=document.createElement('canvas');}
  const dpr=window.devicePixelRatio||1,c=glc;
  renderer=new THREE.WebGLRenderer({canvas:c,antialias:dpr<2,alpha:true,powerPreference:'low-power'});
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();if(c!==glc)return;lost=true;lostAt=performance.now();},false);
  c.addEventListener('webglcontextrestored',()=>{if(c!==glc)return;lost=false;setup();if(view)size();},false);
  lost=false;setup();
 }
 function setup(){renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.NoToneMapping;renderer.setClearColor(0,0);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;}
 async function boot(){
  if(T)return true;if(failed)return false;
  try{await loadThree();}catch(e){emit('offline');return false;}
  mark();
  try{newRenderer();}catch(e){fail('no-webgl');return false;}
  if(!scene){
   scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.1,80);
   const hemi=new THREE.HemisphereLight(0xffffff,0x888888,.7);scene.add(hemi);
   const key=new THREE.DirectionalLight(0xffffff,1.25);key.position.set(-3,7,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=4;key.shadow.bias=-.0006;
   Object.assign(key.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-3,near:.5,far:20});scene.add(key);scene.add(key.target);
   const fill=new THREE.DirectionalLight(0xdfe8ff,.35);fill.position.set(4,2,3);scene.add(fill);
   const rim=new THREE.DirectionalLight(0xffffff,.4);rim.position.set(0,3,-5);scene.add(rim);
   lights={hemi,key,fill,rim};ag.pos=new THREE.Vector3(0,0,.3);ag.target=new THREE.Vector3();crewG=new THREE.Group();crewG.visible=false;scene.add(crewG);}
  T=true;return true;
 }
 function dispose(o){if(!o)return;o.traverse(n=>{if(n.geometry)n.geometry.dispose();(Array.isArray(n.material)?n.material:n.material?[n.material]:[]).forEach(m=>{Object.values(m).forEach(v=>{if(v&&v.isTexture)v.dispose();});m.dispose();});});}

 /* ---------- his model ---------- */
 async function ensureModel(){
  const b=opt.buddy();if(model&&modelId===b.id)return true;
  if(loading&&loading.id===b.id)return loading.p;
  const p=(async()=>{
   const m=b.loader==='fox'?await loadFoxModel(THREE,b.model):b.loader==='rigged'?await loadRiggedSea(THREE,b.model,{length:b.length,rig:b.rig,mouth:b.mouth}):await loadSeaModel(THREE,b.model,{length:b.length,mouth:b.mouth});
   if(opt.buddy().id!==b.id){dispose(m.root);return false;}
   if(root){scene.remove(root);dispose(root);}
   model=m;root=m.root;modelId=b.id;root.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(root);wear();
   ag.pos.set(...(world&&world.kind===(b.world==='sea'?'sea':'forest')?world.front:[0,b.world==='sea'?1.55:0,.3]));ag.asleep=false;ag.busy=0;ag.yaw=-.6;ag.food=null;wander();
   return true;})();
  loading={id:b.id,p};
  try{return await p;}catch(e){emit('offline');return false;}finally{if(loading&&loading.p===p)loading=null;}
 }
 function wear(){if(model&&model.parts.acc)Object.entries(model.parts.acc).forEach(([k,o])=>o.visible=opt.wearing()===k);}

 /* ---------- his home ---------- */
 const paint=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;};
 function forestBackdrop(){return paint(1024,1024,(x,W,H)=>{
  const sky=x.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#9fbf96');sky.addColorStop(.45,'#7ea476');sky.addColorStop(.75,'#5c8655');sky.addColorStop(1,'#3a5e38');x.fillStyle=sky;x.fillRect(0,0,W,H);
  const glow=x.createRadialGradient(W*.55,H*.32,10,W*.55,H*.32,W*.6);glow.addColorStop(0,'rgba(255,248,215,.75)');glow.addColorStop(1,'rgba(255,248,215,0)');x.fillStyle=glow;x.fillRect(0,0,W,H);
  [[.06,110,'#3e2e22',.9],[.94,130,'#35281e',.92],[.28,46,'#6b5c48',.45],[.7,52,'#665643',.45],[.48,30,'#7c6d58',.3],[.17,34,'#74654f',.35],[.83,38,'#6f604b',.38]].forEach(([px,w,col,a])=>{x.globalAlpha=a;x.filter='blur('+(a>.8?3:9)+'px)';x.fillStyle=col;x.fillRect(px*W-w/2,0,w,H*.82);});x.filter='none';x.globalAlpha=1;
  for(let i=0;i<120;i++){x.fillStyle=`rgba(255,250,200,${.25+Math.random()*.5})`;x.beginPath();x.arc(Math.random()*W,Math.random()*H*.85,1+Math.random()*4,0,Math.PI*2);x.fill();}
  const v=x.createRadialGradient(W/2,H*.45,W*.25,W/2,H*.45,W*.75);v.addColorStop(0,'rgba(20,35,20,0)');v.addColorStop(1,'rgba(20,35,20,.55)');x.fillStyle=v;x.fillRect(0,0,W,H);});}
 function room(hex){return roomBg[hex]||(roomBg[hex]=paint(64,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,hex);g.addColorStop(1,'#00000022');x.fillStyle=hex;x.fillRect(0,0,w,h);x.fillStyle=g;x.fillRect(0,0,w,h);}));}
 let phaseAt=0;
 /* ---------- his tank friends (v110): the sea creatures Jonah collected swim about on their own ---------- */
 let crewG=null;const crew=new Map(),crewLoading=new Set();
 function crewWanted(){return view==='den'&&world&&world.sea&&opt.friends?opt.friends():[];}
 async function loadCrewModel(f){
  if(f.model&&f.mode)return loadSeaFriend(THREE,f);
  const m=f.loader==='rigged'?await loadRiggedSea(THREE,f.model,{length:f.size,rig:f.rig}):await loadSeaModel(THREE,f.model,{length:f.size});
  m.root.traverse(o=>{if(o.isMesh)o.castShadow=true;});m.play(f.move.walk,{once:false,fade:.3});m.mode='rigged';return m;}
 function syncCrew(fresh){
  if(!crewG)return;const want=crewWanted(),ids=want.map(f=>f.id);crewG.visible=!!want.length;
  for(const [id,e] of crew)if(!ids.includes(id)){crewG.remove(e.m.root);if(e.m.dispose)e.m.dispose();else dispose(e.m.root);crew.delete(id);}
  for(const f of want){if(crew.has(f.id)||crewLoading.has(f.id))continue;crewLoading.add(f.id);
   loadCrewModel(f).then(m=>{crewLoading.delete(f.id);if(!crewG||!crewWanted().some(x=>x.id===f.id)){if(m.dispose)m.dispose();else dispose(m.root);return;}
    const e={id:f.id,f,m,pos:new THREE.Vector3(),target:new THREE.Vector3(),yaw:rnd(-3,3),pitch:0,roll:0,speed:0,next:0,half:m.size.y/2};
    if(fresh===f.id)e.pos.set(rnd(-1,1),3.5,rnd(-.8,.2));else crewSpot(e,e.pos);crewTarget(e,0);
    crewG.add(m.root);crew.set(f.id,e);if(fresh===f.id)sparkleAt(e.pos);}).catch(()=>{crewLoading.delete(f.id);});}
 }
 const TANK={x:3.2,z:[-2.5,1.25],top:3.75};
 function crewSpot(e,v){const f=e.f,r=Math.min(e.m.nose||.3,1.2),x=rnd(-TANK.x+r,TANK.x-r),z=rnd(Math.max(TANK.z[0]+r,-2.2),Math.min(TANK.z[1]-r,.9));
  const y={floor:e.half+.02,deep:rnd(.5,1.3),low:rnd(.4,1.0),drift:rnd(1.2,3.1),plants:rnd(.8,2.3)}[f.zone];
  return v.set(f.zone==='floor'?x:x,y===undefined?rnd(1.0,3.2):y,f.zone==='floor'?rnd(-1.3,1.0):z);}
 function crewTarget(e,t){crewSpot(e,e.target);e.next=t+rnd(6000,14000);}
 function crewStep(dt,t){
  if(!crew.size)return;const bn=root&&model?nose():null;
  for(const e of crew.values()){const f=e.f,m=e.m,floor=f.zone==='floor',jelly=f.mode==='jelly';
   if(t>e.next||e.pos.distanceTo(e.target)<.3)crewTarget(e,t);
   const to=new THREE.Vector3().subVectors(e.target,e.pos);if(floor)to.y=0;const dist=to.length();
   const sp=(f.speed||.7)*(e.call&&t<e.call?1.6:1);
   if(jelly){const pulse=.35+.65*Math.max(0,Math.sin(t/1000*2.2*.5));e.pos.addScaledVector(to.normalize(),Math.min(dist,sp*pulse*dt));e.yaw+=dt*.15;}
   else{const want=Math.atan2(to.x,to.z),dy=wrap(want-e.yaw),turn=clamp(dy,-dt*(f.size>1.2?.9:1.8),dt*(f.size>1.2?.9:1.8));e.yaw=wrap(e.yaw+turn);
    e.speed+=(sp*clamp(dist/.6,.25,1)*(Math.abs(dy)>1.4?.45:1)-e.speed)*Math.min(1,dt*1.5);
    const horiz=Math.hypot(to.x,to.z);e.pitch+=((floor||f.mode==='horse'?0:clamp(-Math.atan2(to.y,Math.max(horiz,.4)),-.35,.35))-e.pitch)*Math.min(1,dt*1.5);
    e.roll+=((floor||f.mode==='horse'?0:clamp(-turn/Math.max(dt,1e-3)*.25,-.35,.35))-e.roll)*Math.min(1,dt*2);
    e.pos.add(new THREE.Vector3(Math.sin(e.yaw)*Math.cos(e.pitch),-Math.sin(e.pitch),Math.cos(e.yaw)*Math.cos(e.pitch)).multiplyScalar(e.speed*dt));}
   if(bn&&!jelly){   // keep out of Buddy's way
    const a=ag.pos,ab=new THREE.Vector3().subVectors(bn,a),k=clamp(new THREE.Vector3().subVectors(e.pos,a).dot(ab)/Math.max(ab.lengthSq(),1e-6),-1,1);
    const c=a.clone().addScaledVector(ab,k),away=new THREE.Vector3().subVectors(e.pos,c),d=away.length(),r=.45+Math.min(1,(e.m.nose||.3))*.6;
    if(d<r){if(floor)away.y=0;away.normalize().multiplyScalar((r-d)*dt*3);e.pos.add(away);}}
   for(const o of crew.values()){if(o===e||(o.f.zone==='floor')!==floor)continue;   // and out of each other's way
    const dv=new THREE.Vector3().subVectors(e.pos,o.pos),d=dv.length(),mn=((e.m.nose||.3)+(o.m.nose||.3))*.55;
    if(d<mn){if(d<1e-4)dv.set(rnd(-1,1),0,rnd(-1,1));if(floor)dv.y=0;e.pos.addScaledVector(dv.normalize(),(mn-d)*dt*1.5);}}
   const r=Math.min(e.m.nose||.3,1.3);e.pos.x=clamp(e.pos.x,-TANK.x+r,TANK.x-r);e.pos.z=clamp(e.pos.z,TANK.z[0]+r*.6,TANK.z[1]-r*.6);
   e.pos.y=floor?e.half+.02:clamp(e.pos.y,e.half+.15,TANK.top-e.half);
   m.root.position.copy(e.pos);m.root.rotation.set(e.pitch,e.yaw,e.roll,'YXZ');
   if(m.speed)m.speed(jelly||floor?1:clamp(e.speed/Math.max(.1,f.speed||.7),.5,1.7));m.update(dt);}
 }
 function callFriend(id){const e=crew.get(id);if(!e||!world)return false;const fr=world.front;e.target.set(ag.pos.x>0?rnd(-2.3,-.9):rnd(.9,2.3),e.f.zone==='floor'?e.half:clamp(fr[1]+rnd(-.4,.3),.6,3.2),.7);
  e.next=performance.now()+7000;e.call=performance.now()+7000;sparkleAt(e.pos);return true;}
 function sparkleAt(pos){if(!camera||view!=='den')return;const p=screenOf(pos);for(let i=0;i<8;i++){const sp=at('buddy-heart',['✨','⭐'][i%2],p.x+rnd(-40,40),p.y+rnd(-30,30));sp.style.animationDelay=(i*.1)+'s';}}
 function ensureWorld(){
  const kind=opt.buddy().world==='sea'?'sea':'forest';
  if(world&&world.kind===kind)return;
  if(world){scene.remove(world.group);world.dispose();}
  world=createBuddyWorld(THREE,kind);world.addDecor(opt.decor?opt.decor():0);scene.add(world.group);phaseAt=0;
  ag.pos.set(...world.front);ag.asleep=false;ag.food=null;wander();
 }
 function dress(){   // background, fog and light for the current view and time of day
  const den=view==='den';
  if(world)world.group.visible=den;if(crewG)crewG.visible=den&&!!world&&world.sea;
  if(den){const ph=world.light(lights,scene);
   if(world.sea)scene.background=room({day:'#d7e9f2',evening:'#e8cfb4',night:'#2a3550'}[ph]);else scene.background=forestBg||(forestBg=forestBackdrop());
   lights.key.position.set(-3,7,5);lights.key.target.position.set(0,0,-.5);
   const c=world.cam;camera.fov=c.fov;camera.position.set(...c.pos);camLook.x=c.look[0];camLook.y=c.look[1];camLook.z=c.look[2];camera.lookAt(camLook.x,camLook.y,camLook.z);camera.updateProjectionMatrix();}
  else{scene.background=null;scene.fog=null;lights.hemi.color.setHex(0xffffff);lights.hemi.groundColor.setHex(0x9aa7b5);lights.hemi.intensity=.85;lights.key.color.setHex(0xffffff);lights.key.intensity=1.2;lights.fill.intensity=.4;
   lights.key.position.set(-2,4,4);lights.key.target.position.set(0,0,0);}
  phaseAt=performance.now();
 }

 /* ---------- where it is drawn ---------- */
 function size(){if(!renderer||!slot)return;const w=Math.max(40,slot.clientWidth|0),h=Math.max(40,slot.clientHeight|0);const dpr=window.devicePixelRatio||1;
  renderer.setPixelRatio(Math.max(.75,Math.min(view==='den'?2:1.5,dpr,Math.sqrt(2.2e6/(w*h)))));/* big screens: about 2 million dots at most */renderer.setSize(w,h,false);canvas.width=glc.width;canvas.height=glc.height;camera.aspect=w/h;camera.updateProjectionMatrix();}
 window.addEventListener('resize',()=>{if(view)size();});
 async function mount(v,el){
  view=v;slot=el;if(!el)return false;
  const o=outFor(v);canvas=o.c;ctx2=o.x;if(canvas.parentElement!==el)el.append(canvas);if(fx.parentElement!==el)el.append(fx);
  if(!(await boot()))return false;
  if(view!==v)return true;
  if(v==='den')ensureWorld();
  if(!(await ensureModel()))return false;
  if(v==='den')syncCrew();
  if(view!==v)return true;
  dress();size();place();
  if(v!=='den')greet();
  if(!raf){settled=false;startedAt=performance.now();mark();lastT=0;raf=requestAnimationFrame(loop);}
  return true;
 }
 function unmount(v){if(v&&view!==v)return;view=null;if(raf){cancelAnimationFrame(raf);raf=0;}unmark();}
 // Switching animal: a new model, and a new home if the den is showing.
 async function setBuddy(){if(!T)return false;if(view==='den')ensureWorld();const ok=await ensureModel();if(ok&&view){dress();place();if(view!=='den')greet();else syncCrew();}return ok;}
 function place(){   // put Buddy where this view wants him
  if(!root)return;const b=opt.buddy(),sea=b.world==='sea',g=opt.growth(),s=1+.15*g;root.scale.setScalar(s);   // he grows a little as Jonah learns (v108: this line had been switched off by a slip since v104)
  if(view==='den'){root.position.copy(ag.pos);model.eyes(!ag.asleep);return;}
  if(ag.asleep||ag.state==='sleep'){ag.asleep=false;ag.state='pause';ag.hold=0;}zzz(false);model.eyes(true);   // he comes along awake
  root.position.set(0,0,0);root.rotation.set(0,view==='home'?.75:-.75,0);
  const sf=s*(sea?1.25:.8);   // framing as Jonah has seen him since v104
  const r=Math.max(model.size.x,model.size.y,model.size.z)*sf*.5,cy=sea?0:model.size.y*sf*.48,d=r/Math.sin(THREE.MathUtils.degToRad(30)/2)*(sea?.8:.95);
  camera.fov=30;camera.position.set(0,cy+r*.35,d);camera.lookAt(0,cy,0);camera.updateProjectionMatrix();
 }

 /* ---------- Buddy's own life in his home ---------- */
 const ag={pos:null,yaw:-.6,pitch:0,roll:0,speed:0,state:'wander',target:null,hold:0,busy:0,face:null,run:false,kicks:0,kickAt:0,food:null,asleep:false,selfAt:0,napTick:0,after:null,keep:false,huntAt:0,prey:-1};
 function world0(){return world||{bounds:{x:[-2,2],y:[0,0],z:[-1,1]},front:[0,0,0],nest:[0,0,0],sea:false};}
 function setTarget(x,y,z){const B=world0().bounds;ag.target.set(clamp(x,B.x[0],B.x[1]),world0().sea?clamp(y,B.y[0],B.y[1]):0,clamp(z,B.z[0],B.z[1]));}
 function wander(){const B=world0().bounds,side=ag.pos.x>0?-1:1;setTarget(side*rnd(.6,B.x[1]),rnd(B.y[0],B.y[1]),rnd(B.z[0],B.z[1]));ag.state='wander';ag.run=false;}
 function come(after,keep=false){const f=world0().front;setTarget(f[0]+rnd(-.3,.3),f[1],f[2]);ag.state='come';ag.after=after||null;ag.keep=keep;ag.run=false;if(ag.asleep)wake(true);}
 function clip(name,t){if(!model||!name)return;model.play(name,{once:true,fade:.2});ag.busy=t+((model.dur&&model.dur[name])||1.5)*1000-200;}
 function headTo(p){const a=ag.pos,b=nose(),ab=new THREE.Vector3().subVectors(b,a),k=clamp(new THREE.Vector3().subVectors(p,a).dot(ab)/Math.max(ab.lengthSq(),1e-6),0,1);return a.clone().addScaledVector(ab,k).distanceTo(p);}
 function nose(){const b=model?model.nose*root.scale.x:1;return new THREE.Vector3(Math.sin(ag.yaw)*Math.cos(ag.pitch),-Math.sin(ag.pitch),Math.cos(ag.yaw)*Math.cos(ag.pitch)).multiplyScalar(b*.85).add(ag.pos);}
 function faceCam(){const c=camera.position,side=opt.buddy().world==='sea'?1.05:.6;return Math.atan2(c.x-ag.pos.x,c.z-ag.pos.z)+(ag.pos.x>0?-side:side);}   // three-quarter view, so Jonah sees his whole body
 /* ---------- eating (v111): his mouth opens as he closes in, the food or little fish is pulled into it, the jaw snaps shut
    with a few bubbles, then he munches. Before, the fish simply disappeared. ---------- */
 let gulp=null,snapAt=-1e9,mouthLast=0,slowmo=1;   // slowmo: only for checking the motion frame by frame
 function startGulp(obj,o,now,done){if(!obj){done();return;}gulp={obj,from:obj.position.clone(),s0:obj.scale.clone(),t0:now+(o.delay||0)*slowmo,dur:o.dur*slowmo,to:o.to,done};}
 function mouthPt(fw=1){if(model&&model.mouthAt&&fw===1)return model.mouthAt(new THREE.Vector3());   // v113: the real mouth, as his head and jaw move
  const L=model?model.nose*root.scale.x:1,fwd=new THREE.Vector3(Math.sin(ag.yaw)*Math.cos(ag.pitch),-Math.sin(ag.pitch),Math.cos(ag.yaw)*Math.cos(ag.pitch)),
   up=new THREE.Vector3(0,1,0).applyEuler(root.rotation);const mo=opt.buddy().mouth||[.72,.14];return ag.pos.clone().addScaledVector(fwd,L*mo[0]*fw).addScaledVector(up,-L*mo[1]);}   // where each animal's mouth is
 function gulpStep(now){if(!gulp||now<gulp.t0)return;const g=gulp,k=Math.min(1,(now-g.t0)/g.dur),e=k*k;
  if(g.to==='mouth'){g.obj.position.lerpVectors(g.from,mouthPt(),e);g.obj.scale.copy(g.s0).multiplyScalar(1-.8*e);}
  else g.obj.scale.copy(g.s0).multiplyScalar(1-k);   // the fox: his food gets smaller in the bowl as he eats
  if(k>=1){gulp=null;g.done();}}
 /* v112 chomping: he catches it in his jaws and holds it there (a fish wriggles), turns side-on, and bites three times:
    each bite his jaw opens and snaps shut, his head jerks, bits and bubbles fly and the food gets smaller; the last bite
    swallows it. */
 let chomp=null;const BITES=[620,1300,1980],CHOMP_END=2250,PULL=220;
 function startChomp(obj,now,done){if(!obj){done();return;}sprites=sprites.filter(sp=>sp.obj!==obj);   // the food stops sinking: it is his now
  chomp={obj,from:obj.position.clone(),s0:obj.scale.clone(),t0:now,bitten:0,done,fish:!obj.isSprite,col:colourOf(obj)};}
 function colourOf(o){let c=null;o.traverse&&o.traverse(m=>{if(!c&&m.isMesh&&m.material&&m.material.color)c=m.material.color.clone();});return c||new THREE.Color(o.isSprite?0x8cc4ec:0xff9a5a);}
 function chompStep(now){if(!chomp)return;const c=chomp,t=(now-c.t0)/slowmo,mp=mouthPt();
  let at=mp;
  if(c.fish){   // held at a slant, head in his jaws and tail sticking out towards Jonah, so it reads as a fish from the side
   const cx=camera.position.x-ag.pos.x,cz=camera.position.z-ag.pos.z,opt1=ag.yaw+1.0,opt2=ag.yaw-1.0;
   c.yaw=Math.sin(opt1)*cx+Math.cos(opt1)*cz<0?opt1:opt2;const len=.26*c.s0.x*1.3;
   at=mp.clone().addScaledVector(new THREE.Vector3(Math.sin(c.yaw),0,Math.cos(c.yaw)),-len*.45);}
  if(t<PULL){const e=t/PULL;c.obj.position.lerpVectors(c.from,at,e*e);}else c.obj.position.copy(at);
  while(c.bitten<BITES.length&&t>=BITES[c.bitten]){c.bitten++;crumbs(mp,c.col,c.bitten);emit('chomp',c.bitten);}
  const big=c.fish?1+.3*Math.min(1,t/PULL):1,left=[1,.72,.45,0][c.bitten];c.obj.scale.copy(c.s0).multiplyScalar(Math.max(.001,left*big));   // a caught fish shows a bit bigger, so Jonah can see it
  if(c.fish){c.obj.rotation.set(Math.sin(t/70)*.15*(c.bitten<2?1:0),c.yaw+(c.bitten<2?Math.sin(t/45)*.35:0),0);}   // wriggling
  if(c.bitten>=BITES.length){c.obj.visible=false;}
  if(t>=CHOMP_END){chomp=null;c.obj.scale.copy(c.s0);c.done();}}
 function chompMouth(now){if(!chomp)return -1;const t=(now-chomp.t0)/slowmo;if(t<PULL)return 1;
  for(const b of BITES){if(t>=b-330&&t<b-70)return (t-(b-330))/260;if(t>=b-70&&t<b)return 1-(t-(b-70))/70;}
  return 0;}
 function chompLook(now){if(!chomp)return null;const t=(now-chomp.t0)/slowmo;let x=0,y=0;   // head jerks down on each bite, and shakes
  for(const b of BITES){const d=t-b;if(d>-330&&d<0)x-=.35*(d+330)/330;if(d>=0&&d<380){x+=.9*Math.exp(-d/90)*Math.sin(d/380*Math.PI);y+=.8*Math.sin(d/55)*Math.exp(-d/160);}}
  return {x:clamp(x,-.8,1),y:clamp(y,-.8,.8)};}
 function crumbs(p,col,n){if(!world)return;const last=n>=BITES.length;
  for(let i=0;i<(last?3:5);i++){const m=new THREE.Mesh(new THREE.SphereGeometry(rnd(.025,.045),8,6),new THREE.MeshStandardMaterial({color:col,roughness:.6,transparent:true}));
   m.position.copy(p);world.group.add(m);const v=new THREE.Vector3(rnd(-.7,.7),rnd(.2,.9),rnd(-.5,.7)),t0=performance.now(),o0=p.clone();
   sprites.push({obj:m,parent:world.group,t0,dur:900,step:(k,o)=>{o.position.copy(o0).addScaledVector(v,k*.9);o.position.y-=k*k*.25;o.material.opacity=1-k;o.scale.setScalar(1-k*.5);}});}
  if(camera&&view==='den'){const q=screenOf(p);for(let i=0;i<(last?6:3);i++){const b=at('buddy-heart','🫧',q.x+rnd(-24,24),q.y+rnd(-12,8),1400);b.style.fontSize=(13+i*3)+'px';b.style.animationDelay=(i*.07)+'s';}}}
 function mouthFor(now){   // how wide his mouth is open, 0 to 1
  const cm=chompMouth(now);if(cm>=0)return clamp(cm,0,1);
  if(gulp&&gulp.to==='mouth')return 1;
  if(now-snapAt<110*slowmo)return clamp(1-(now-snapAt)/(110*slowmo),0,1);
  const g=(ag.state==='eat'&&ag.food)?ag.food.sprite.position:(ag.state==='hunt'&&world&&world.fish&&world.fish.alive(ag.prey))?world.fish.pos(ag.prey):null;
  if(!g||!world||!world.sea)return 0;const n=nose(),to=new THREE.Vector3().subVectors(g,n),d=to.length();
  const ahead=to.normalize().dot(new THREE.Vector3(Math.sin(ag.yaw)*Math.cos(ag.pitch),-Math.sin(ag.pitch),Math.cos(ag.yaw)*Math.cos(ag.pitch)));
  return ahead>.2?clamp((1.8-d)/1.2,0,1):0;}
 function huntStart(now){const F=world&&world.fish;if(!F||ag.food||ag.asleep)return false;let best=-1,bd=1e9;
  for(let i=0;i<F.count();i++){if(!F.alive(i))continue;const d=F.pos(i).distanceTo(ag.pos);if(d<bd){bd=d;best=i;}}
  if(best<0)return false;ag.state='hunt';ag.prey=best;ag.huntAt=now;ag.run=true;ag.face=null;F.prey(best);return true;}
 function sleepNow(own){ag.state='sleep';const n=world0().nest;setTarget(n[0],n[1],n[2]);ag.run=false;ag.own=!!own;}
 function wake(quiet){if(!ag.asleep&&ag.state!=='sleep')return;ag.asleep=false;if(model)model.eyes(true);zzz(false);ag.state='pose';ag.hold=performance.now()+2500;ag.face=null;
  if(model&&!quiet)clip(opt.buddy().move.wake,performance.now());emit('woke');}
 function step(dt,t){
  const W=world0(),M=opt.buddy().move,sea=W.sea,now=t;
  if(!ag.target)return;
  // what he is doing
  if(ag.state==='eat'&&ag.food){const fp=ag.food.sprite.position;ag.target.set(fp.x,sea?fp.y:0,fp.z);if(!sea){const d=new THREE.Vector3().subVectors(ag.pos,fp).setY(0).normalize();ag.target.set(fp.x+d.x*.75*root.scale.x,0,fp.z+d.z*.75*root.scale.x);}}
  if(ag.state==='chase'&&W.ball&&W.ball.visible){const bp=W.ball.position;ag.target.set(bp.x,sea?bp.y:0,bp.z);}
  // v109: in the tank, food and the ball are steered for with his nose, not his middle: before, he stopped a little short or
  // circled round the food and never ate
  const goal=sea&&ag.state==='eat'&&ag.food?ag.food.sprite.position:sea&&ag.state==='chase'&&W.ball&&W.ball.visible?W.ball.position:
   sea&&ag.state==='hunt'&&W.fish&&W.fish.alive(ag.prey)?W.fish.pos(ag.prey):null;
  const to=goal?new THREE.Vector3().subVectors(goal,nose()):new THREE.Vector3().subVectors(ag.target,ag.pos);if(!sea)to.y=0;const dist=to.length();
  const reach=ag.state==='chase'||ag.state==='eat'?Math.max(.35,(model?model.nose*root.scale.x:1)*.9):.32;
  const head=goal?headTo(goal):Infinity;   // how far the food is from his head (anywhere from his middle to his nose)
  const arrived=goal?(dist<.4||((ag.state==='eat'||ag.state==='hunt')&&head<.45)):dist<reach;
  if(ag.state==='wander'&&arrived){ag.state='pause';ag.hold=now+rnd(1500,4000);}
  else if(ag.state==='pause'&&now>ag.hold){
   const e=opt.needs().energy,night=W.phase==='night';
   if((e<55&&Math.random()<.5)||(night&&Math.random()<.3))sleepNow(true);
   else if(now-ag.selfAt>30000&&Math.random()<.35){ag.selfAt=now;const tr=opt.tricks();if(tr.length)clip(tr[Math.floor(Math.random()*tr.length)].clip,now);ag.hold=now+3000;}
   else if(sea&&now-ag.huntAt>45000&&Math.random()<.4&&huntStart(now)){}   // v110: now and then he hunts a little fish
   else wander();}
  else if(ag.state==='come'&&arrived){ag.state='pose';ag.hold=now+(ag.keep?1e9:5000);ag.face=faceCam();const f=ag.after;ag.after=null;if(f)f(now);}
  else if(ag.state==='pose'){ag.face=faceCam();if(now>ag.hold&&!ag.keep)wander();}
  else if(ag.state==='eat'){
   const n=nose(),fp=ag.food&&ag.food.sprite.position;
   const near=sea&&fp?Math.min(n.distanceTo(fp),headTo(fp)+.05):fp?n.distanceTo(new THREE.Vector3(fp.x,n.y,fp.z)):9,long=now-(ag.eatAt||now)>10000;   // after 10 s, close enough is close enough
   if(fp&&(near<(sea?.5:.9)||(long&&near<(sea?1.1:1.3)))&&now>ag.busy){const fd=ag.food;ag.food=null;
    const gone=()=>{if(world)world.group.remove(fd.sprite);dispose(fd.sprite);};
    if(sea){ag.state='gulp';ag.face=faceCam();startChomp(fd.sprite,now,()=>{gone();emit(fd.kind,fd);});}
    else{clip(M.eat,now);startGulp(fd.sprite,{to:'stay',dur:1300,delay:250},now,()=>{gone();emit(fd.kind,fd);});ag.state='pose';ag.hold=now+3000;ag.face=faceCam();}}}
  else if(ag.state==='hunt'){
   if(!W.fish||!W.fish.alive(ag.prey)||now-ag.huntAt>14000){if(W.fish)W.fish.prey(null);wander();}
   else if(head<.42||nose().distanceTo(goal)<.45){const i=ag.prey,F=W.fish;F.prey(null);ag.state='gulp';ag.run=false;
    ag.face=faceCam();startChomp(F.grab(i),now,()=>{if(world&&world.fish)world.fish.catch(i);emit('catch');});}}
  else if(ag.state==='gulp'){ag.face=faceCam();if(!gulp&&!chomp){ag.state='pose';ag.hold=now+2200;}}   // he turns side-on so Jonah can watch him chomp
  else if(ag.state==='chase'){
   if(!W.ball.visible){wander();}
   else if(nose().distanceTo(W.ball.position)<(sea?.62:.55)&&now>ag.kickAt){
    const dir=new THREE.Vector3(Math.sin(ag.yaw),0,Math.cos(ag.yaw));W.kickBall(dir);clip(M.kick,now);ag.kickAt=now+1300;ag.kicks++;emit('kick',ag.kicks);
    if(ag.kicks>=4){setTimeout(()=>{if(world)world.ball.visible=false;},1800);ag.state='pose';ag.hold=now+3000;ag.face=faceCam();ag.run=false;}}}
  else if(ag.state==='sleep'&&arrived&&!ag.asleep){ag.asleep=true;ag.face=faceCam();model.eyes(false);zzz(true);ag.napTick=now;}
  if(ag.asleep&&now-ag.napTick>2500){ag.napTick=now;emit('nap',{own:ag.own});}
  // moving: nose first, turning at an animal's pace, slowing to arrive; the orca banks and climbs, the fox stays on the ground
  const moving=['wander','come','eat','chase','sleep','hunt'].includes(ag.state)&&!arrived&&!ag.asleep&&now>ag.busy-300;
  const off=Math.abs(wrap(Math.atan2(to.x,to.z)-ag.yaw)),aim=goal&&Math.hypot(to.x,to.z)>.25?clamp(1-off/2.2,.15,1):1;   // food beside or behind: turn round slowly
  const want=moving?(ag.run?M.speed.run:M.speed.walk)*clamp(dist/.9,.3,1)*aim*(ag.state==='hunt'&&dist<1.4?1.35:1):0;
  ag.speed+=(want-ag.speed)*Math.min(1,dt*(want>ag.speed?1.6:3));
  const horiz=Math.hypot(to.x,to.z),dive=!!goal;   // going for food or the ball: he may dive or climb steeply, not circle round it
  let wantYaw=ag.yaw;if(moving&&dist>.05){if(!(dive&&horiz<.25))wantYaw=Math.atan2(to.x,to.z);}
  else if(ag.state==='eat'&&ag.food){const fp=ag.food.sprite.position;wantYaw=Math.atan2(fp.x-ag.pos.x,fp.z-ag.pos.z);}   // at the bowl: turn to it (v109)
  else if(ag.face!==null)wantYaw=ag.face;
  const dy=wrap(wantYaw-ag.yaw),turn=clamp(dy,-M.turn*dt,M.turn*dt);ag.yaw=wrap(ag.yaw+turn);
  if(Math.abs(dy)>1.3&&!sea)ag.speed*=Math.pow(.25,dt);
  const wantPitch=sea&&moving?(dive?clamp(-Math.atan2(to.y,horiz),-1.1,1.1):clamp(-Math.atan2(to.y,Math.max(horiz,.3)),-.4,.4)):0;
  ag.pitch+=(wantPitch-ag.pitch)*Math.min(1,dt*(dive?2.5:1.5));
  ag.roll+=((sea?clamp(-turn/Math.max(dt,1e-3)*.28,-.45,.45):0)-ag.roll)*Math.min(1,dt*2.5);
  const fwd=new THREE.Vector3(Math.sin(ag.yaw)*Math.cos(ag.pitch),-Math.sin(ag.pitch),Math.cos(ag.yaw)*Math.cos(ag.pitch));
  ag.pos.addScaledVector(fwd,ag.speed*dt);if(!sea)ag.pos.y=0;
  const B=W.bounds,m=.6;ag.pos.x=clamp(ag.pos.x,B.x[0]-m,B.x[1]+m);ag.pos.z=clamp(ag.pos.z,B.z[0]-m,B.z[1]+m);if(sea)ag.pos.y=clamp(ag.pos.y,B.y[0]-.3,B.y[1]+.3);
  root.position.copy(ag.pos);root.rotation.set(ag.pitch,ag.yaw,ag.roll,'YXZ');
  if(sea&&world&&model){const h=model.nose*root.scale.x;world.setBuddy(ag.pos.clone().addScaledVector(fwd,h),ag.pos.clone().addScaledVector(fwd,-h),Math.max(.55,h*.42));}   // the little fish keep clear of him
  // which animation: asleep, moving (tail beats and steps follow his speed) or standing
  if(now>ag.busy){
   if(ag.asleep)model.play(M.sleep,{once:false,fade:.6});
   else if(ag.speed>.16){model.play(ag.run?M.run:M.walk,{once:false,fade:.35});model.speed(clamp(ag.speed/(ag.run?M.speed.runClip:M.speed.walkClip),.55,1.9));}
   else model.play(M.idle,{once:false,fade:.4});}
  // the camera drifts a little towards him so he never leaves the picture
  const c=W.cam,f=c.follow;camera.position.x+=((c.pos[0]+ag.pos.x*f)-camera.position.x)*Math.min(1,dt*1.2);camera.position.y=c.pos[1];camera.position.z=c.pos[2];
  camLook.x+=((c.look[0]+ag.pos.x*f*1.1)-camLook.x)*Math.min(1,dt*1.2);camLook.y=c.look[1];camLook.z=c.look[2];camera.lookAt(camLook.x,camLook.y,camLook.z);
 }

 /* ---------- drawing loop ---------- */
 const look={x:0,y:0},lookTo={x:0,y:0};
 function loop(t){
  if(!view||!T||!root){raf=0;lastT=0;return;}raf=requestAnimationFrame(loop);
  if(document.hidden){lastT=0;return;}
  if(!lost&&renderer.getContext().isContextLost()){lost=true;lostAt=performance.now();}   // noticed before the event arrives
  if(lost){   // graphics taken back: keep the last picture; if they are not given back within 3 seconds, start a new surface
   if(performance.now()-lostAt<3000)return;
   if(++rebuilds>3){fail('context-lost',false);return;}
   try{newRenderer();size();}catch(e){fail('no-webgl',false);return;}
  }
  frame++;if(view!=='den'&&frame%2)return;            // home and lessons: 30 frames a second is plenty
  const dt=lastT?Math.min(.1,(t-lastT)/1000):0;lastT=t;const time=t/1000;
  if(view==='den'){step(dt,t);gulpStep(t);chompStep(t);crewStep(dt,t);world.update(time,dt);
   if(performance.now()-phaseAt>60000)dress();const cl=chompLook(t);model.look.x=cl?cl.x:0;model.look.y=cl?cl.y:0;}
  else{look.x+=(lookTo.x-look.x)*Math.min(1,dt*4);look.y+=(lookTo.y-look.y)*Math.min(1,dt*4);model.look.x=look.x;model.look.y=look.y;
   if(t>ag.busy)model.play(opt.buddy().move.idle,{once:false,fade:.4});
   const sea=opt.buddy().world==='sea';root.position.y=sea&&!reduce()?Math.sin(time*1.3)*.04:0;}
  model.update(reduce()?dt*.5:dt);
  if(view==='den'){const mk=mouthFor(t);if(mk>0||mouthLast>0)model.mouth(mk);mouthLast=mk;}
  sprites=sprites.filter(sp=>{const k=(t-sp.t0)/sp.dur;if(k>=1){(sp.parent||scene).remove(sp.obj);dispose(sp.obj);return false;}sp.step(k,sp.obj);return true;});
  renderer.render(scene,camera);ctx2.clearRect(0,0,canvas.width,canvas.height);ctx2.drawImage(glc,0,0);
  if(!settled&&t-startedAt>4000){settled=true;rebuilds=0;guardSet({state:'ok',strikes:0,at:Date.now()});}
 }
 let sprites=[];

 /* ---------- touch ---------- */
 let down=null,rubbed=0;
 function screenOf(v){const p=v.clone().project(camera),r=canvas.getBoundingClientRect();return {x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height};}
 function hitBuddy(cx,cy){if(!root)return false;const sea=opt.buddy().world==='sea',c=root.position.clone();if(!sea)c.y+=model.size.y*root.scale.x*.45;
  const a=screenOf(c),side=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion).multiplyScalar(Math.max(model.size.x,model.size.z)*root.scale.x*.42),b=screenOf(c.clone().add(side));
  const r=Math.max(30,Math.hypot(b.x-a.x,b.y-a.y));return Math.hypot((cx-a.x)/r,(cy-a.y)/(r*(sea?.8:1.1)))<1;}
 function onDown(e){down={x:e.clientX,y:e.clientY,moved:0,on:view==='den'&&hitBuddy(e.clientX,e.clientY)};rubbed=0;try{canvas.setPointerCapture(e.pointerId);}catch(_){}}
 function onMove(e){
  if(view!=='den'||!down)return;const d=Math.hypot(e.clientX-down.x,e.clientY-down.y);down.moved+=d;down.x=e.clientX;down.y=e.clientY;
  if(ag.state==='pose'&&ag.keep&&hitBuddy(e.clientX,e.clientY)){rubbed+=d;foam(e.clientX,e.clientY);if(rubbed>70){rubbed=0;emit('rub',.25);}}}
 function onUp(e){
  const d=down;down=null;if(!d||d.moved>12)return;
  if(view!=='den'){emit('tap',view);hearts(3);return;}
  if(hitBuddy(e.clientX,e.clientY)){if(ag.asleep||ag.state==='sleep'){wake();return;}emit('pet');hearts(4);if(ag.state!=='pose'||!ag.keep){come(null);}return;}
  // a tap in his home: he goes there
  if(ag.asleep)return;const r=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},camera);
  const W=world0(),plane=W.sea?new THREE.Plane(new THREE.Vector3(0,0,1),.45):new THREE.Plane(new THREE.Vector3(0,1,0),0),p=new THREE.Vector3();
  if(ray.ray.intersectPlane(plane,p)&&!ag.keep){setTarget(p.x,p.y,p.z);ag.state='wander';ag.run=true;emit('go');ripple(e.clientX,e.clientY);}
 }
 // home and lessons: his head follows Jonah's finger anywhere on the page
 document.addEventListener('pointerdown',e=>{if(!view||view==='den'||!slot)return;const r=slot.getBoundingClientRect();lookTo.y=clamp((e.clientX-(r.left+r.width/2))/400,-1,1)*(view==='home'?1:1);lookTo.x=clamp((e.clientY-(r.top+r.height/2))/500,-1,1);
  clearTimeout(lookBack);lookBack=setTimeout(()=>{lookTo.x=lookTo.y=0;},2600);},true);
 document.addEventListener('pointermove',e=>{if(!view||view==='den'||!slot||!e.buttons)return;const r=slot.getBoundingClientRect();lookTo.y=clamp((e.clientX-(r.left+r.width/2))/400,-1,1);lookTo.x=clamp((e.clientY-(r.top+r.height/2))/500,-1,1);},true);
 let lookBack=0;

 /* ---------- little effects drawn over him (no text: Jonah reads pictures) ---------- */
 function at(cls,txt,x,y,ms=1800){const r=fx.getBoundingClientRect(),s=document.createElement('span');s.className=cls;s.textContent=txt;s.style.left=(x-r.left)+'px';s.style.top=(y-r.top)+'px';fx.append(s);setTimeout(()=>s.remove(),ms);return s;}
 function overBuddy(){if(!root||!camera)return null;const c=root.position.clone();c.y+=opt.buddy().world==='sea'?.35:model.size.y*root.scale.x*.9;return screenOf(c);}
 function hearts(n=5,set=['💛','✨','🧡']){const p=overBuddy();if(!p)return;for(let i=0;i<n;i++){const s=at('buddy-heart',set[i%set.length],p.x+rnd(-40,40),p.y+rnd(-10,20));s.style.animationDelay=(i*.12)+'s';}}
 function foam(x,y){if(Math.random()<.5)at('buddy-foam','🫧',x+rnd(-14,14),y+rnd(-14,14),1400);}
 function ripple(x,y){at('buddy-ripple','',x,y,900);}
 let zzzEl=null;function zzz(on){if(zzzEl){zzzEl.remove();zzzEl=null;}if(on){zzzEl=document.createElement('span');zzzEl.className='buddy-zzz';zzzEl.textContent='💤';fx.append(zzzEl);trackZzz();}}
 function trackZzz(){if(!zzzEl)return;const p=overBuddy(),r=fx.getBoundingClientRect();if(p){zzzEl.style.left=(p.x-r.left)+'px';zzzEl.style.top=(p.y-r.top-20)+'px';}requestAnimationFrame(trackZzz);}

 /* ---------- care: each starts something he does; fox-ui.js keeps score through the events ---------- */
 function feed(emoji,kind='eat'){if(!world||view!=='den')return false;if(ag.food){world.group.remove(ag.food.sprite);ag.food=null;}const W=world,p=W.foodAt(),sp=W.emojiSprite(emoji,W.sea?.42:.36);sp.position.set(...p);W.group.add(sp);
  if(W.sea){const y0=p[1],t0=performance.now();sprites.push({obj:sp,parent:W.group,t0,dur:6e4,step:(k,o)=>{const s=(performance.now()-t0)/1000;o.position.y=Math.max(.9,y0-s*.32);o.position.x=p[0]+Math.sin(s*2)*.12;}});}
  if(ag.asleep)wake(true);ag.food={sprite:sp,kind};ag.eatAt=performance.now();ag.face=null;ag.state='eat';ag.run=true;ag.keep=false;return true;}
 function play(){if(!world||view!=='den')return false;if(ag.asleep)wake(true);world.throwBall();ag.kicks=0;ag.kickAt=0;ag.state='chase';ag.run=true;ag.keep=false;return true;}
 function bath(){if(view!=='den')return false;come(null,true);return true;}
 function bathDone(){ag.keep=false;ag.hold=performance.now()+2500;clip(opt.buddy().move.shake,performance.now());hearts(8,['✨','⭐','✨']);}
 function nap(){if(view!=='den')return false;ag.keep=false;sleepNow(false);return true;}
 function trick(name){if(view==='den'){if(ag.asleep)wake(true);ag.keep=false;come(t=>clip(name,t));}else clip(name,performance.now());}
 function bubbles(){if(!root||!world||view!=='den')return;for(let i=0;i<12;i++){const sp=world.emojiSprite('🫧',rnd(.16,.3));const x0=root.position.x+rnd(-1,1),z0=root.position.z+rnd(-.4,.4),y0=root.position.y-.2;
   world.group.add(sp);sprites.push({obj:sp,parent:world.group,t0:performance.now()+i*150,dur:2600,step:(k,o)=>{o.position.set(x0+Math.sin(k*6+i)*.15,y0+k*2.2,z0);}});}
  clip(opt.buddy().move.happy,performance.now());}
 /* beside the questions: a happy trick for a right answer, a kind nod for a try */
 function cheer(ok){if(!model||view==='den')return;const M=opt.buddy().move,now=performance.now();if(now<ag.busy)return;
  if(ok){const tr=opt.tricks().filter(x=>!/Flip|Dash|Somersault|Run|Walk/.test(x.clip)),c=tr.length?tr[Math.floor(Math.random()*tr.length)].clip:M.happy;clip(c,now);hearts(3,['⭐','✨','💛']);}
  else clip(opt.buddy().world==='sea'?'Buddy_Nod':'Fox_Sit_Yes',now);}
 /* a daily surprise appears in his home: returns its spoken name, with sparkles where it is */
 function surprise(n){if(!world||view!=='den')return '';const before=world.decorCount,pos=world.addDecor(n);if(world.decorCount===before)return '';
  if(pos){const p=screenOf(pos),r=fx.getBoundingClientRect();for(let i=0;i<10;i++){const s=at('buddy-heart',['✨','⭐','✨'][i%3],p.x+rnd(-50,50),p.y+rnd(-30,30));s.style.animationDelay=(i*.1)+'s';}}
  return world.decorName(world.decorCount-1);}
 function greet(){const now=performance.now();setTimeout(()=>{if(view&&view!=='den')clip(opt.buddy().move.wave,performance.now());},500);}

 return {surprise,get canvas(){return canvas;},fx,mount,unmount,setBuddy,wear,feed,play,bath,bathDone,nap,wake,trick,bubbles,cheer,hearts,
  get view(){return view;},get ok(){return !!T&&!!root;},
  friends:{sync:f=>{syncCrew(f);if(view==='den')dress();},call:callFriend,get ids(){return [...crew.keys()];},_crew:crew},huntNow:()=>huntStart(performance.now()),get failed(){return failed;},get why(){return failWhy;},get lost(){return lost;},retry(){failed=false;failWhy='';rebuilds=0;guardSet(null);},guard:guardGet,
  get asleep(){return ag.asleep;},get state(){return ag.state;},_ag:ag,_world:()=>world,_gl:()=>renderer,_spot:v=>screenOf(v),_slowmo:k=>{slowmo=k;},_dbg:()=>({mouth:+mouthLast.toFixed(2),gulp:!!gulp,cam:camera&&camera.position.toArray(),bg:!!(scene&&scene.background),raf,frame,root:root&&root.position.toArray(),scale:root&&root.scale.x})};
}
if(typeof module==='object'&&module.exports)module.exports={createBuddyStage};
