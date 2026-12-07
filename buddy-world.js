/* Buddy's home in 3D: a fish tank for the orcas and a forest clearing for the fox. Built from simple shapes and
   painted canvases (no downloads), lit for the real time of day (day, evening, night). Pure Three.js r128.
   createBuddyWorld(THREE, kind) returns the scene pieces, the space Buddy may move in, the camera, and the props he
   uses: food, a ball, his nap spot. buddy-stage.js moves Buddy; this file only builds and animates his surroundings. */
function createBuddyWorld(THREE,kind){
 'use strict';
 const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
 const col=h=>new THREE.Color(h).convertSRGBToLinear();
 const mat=(h,o={})=>new THREE.MeshStandardMaterial({roughness:.85,metalness:0,...o,color:col(h)});
 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;};
 const group=new THREE.Group(),anim=[],tint=[];   // tint: unlit painted walls that follow the time of day   // anim: functions (time, dt) run every frame
 const sea=kind==='sea';

 /* ---------- the space Buddy uses (his body centre), and where the camera stands ---------- */
 const B=sea?{x:[-1.9,1.9],y:[1.0,3.0],z:[-1.3,.3]}:{x:[-2.5,2.5],y:[0,0],z:[-1.9,.8]};
 const cam=sea?{pos:[0,2.05,8.5],look:[0,1.9,-.4],fov:36,follow:.18}:{pos:[0,2.45,6.6],look:[0,.65,-.6],fov:36,follow:.3};
 const front=sea?[0,1.9,.45]:[0,0,.55];          // where he comes to say hello, close to Jonah
 const nest=sea?[1.0,1.05,-1.1]:[-1.95,0,-1.45];  // where he naps

 /* ---------- the water tank ---------- */
 let buddy=null;   // where Buddy's body is (nose, tail, and how close is too close), so the little fish can keep out of his way
 const setBuddy=(nose,tail,r)=>{buddy={nose,tail,r};};
 let caustic=null,surface=null,fish=[],weeds=[],bubbles=[];
 if(sea){
  const W=6.6,H=4.0,D=4.4,z0=-2.8,z1=1.6;
  // back wall: deep water with distant rocks and soft light rays
  const back=canvas(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5cc4e8');g.addColorStop(.55,'#2a86b8');g.addColorStop(1,'#185d8c');x.fillStyle=g;x.fillRect(0,0,w,h);
   x.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const x0=rnd(0,w),ww=rnd(30,70),gr=x.createLinearGradient(0,0,0,h*.9);gr.addColorStop(0,'rgba(255,255,230,.16)');gr.addColorStop(1,'rgba(255,255,230,0)');x.fillStyle=gr;x.beginPath();x.moveTo(x0,0);x.lineTo(x0+ww,0);x.lineTo(x0+ww*2+90,h*.9);x.lineTo(x0+60,h*.9);x.closePath();x.fill();}
   x.globalCompositeOperation='source-over';x.filter='blur(5px)';for(let i=0;i<16;i++){const px=rnd(0,w),r=rnd(30,90);x.fillStyle=`rgba(${20+rnd(0,25)|0},${75+rnd(0,35)|0},${110+rnd(0,30)|0},.6)`;x.beginPath();x.ellipse(px,h*.95,r,r*.7,0,0,Math.PI*2);x.fill();}x.filter='none';});
  const backWall=new THREE.Mesh(new THREE.PlaneGeometry(W,H+.2),new THREE.MeshBasicMaterial({map:back,toneMapped:false}));tint.push(backWall.material);backWall.position.set(0,H/2,z0);group.add(backWall);
  const side=canvas(256,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#4fb4dc');g.addColorStop(1,'#16557f');x.fillStyle=g;x.fillRect(0,0,w,h);});
  for(const sx of [-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(D,H+.2),new THREE.MeshBasicMaterial({map:side,toneMapped:false,color:0xdddddd}));tint.push(m.material);m.rotation.y=-sx*Math.PI/2;m.position.set(sx*W/2,H/2,(z0+z1)/2);group.add(m);}
  // sand with ripples, a little uneven
  const sandT=canvas(512,512,(x,w,h)=>{x.fillStyle='#d9c08a';x.fillRect(0,0,w,h);for(let i=0;i<5000;i++){x.fillStyle=`rgba(${150+rnd(0,70)|0},${125+rnd(0,55)|0},${80+rnd(0,40)|0},.35)`;x.fillRect(rnd(0,w),rnd(0,h),2,2);}
   x.strokeStyle='rgba(180,150,100,.25)';x.lineWidth=3;for(let k=0;k<26;k++){x.beginPath();const y0=k*20+rnd(-4,4);for(let px=0;px<=w;px+=16)x.lineTo(px,y0+Math.sin(px*.03+k)*5);x.stroke();}});
  sandT.wrapS=sandT.wrapT=THREE.RepeatWrapping;sandT.repeat.set(2,1.3);
  const sandG=new THREE.PlaneGeometry(W,D,36,24);sandG.rotateX(-Math.PI/2);{const p=sandG.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Z=p.getZ(i);p.setY(i,.05*Math.sin(X*1.7)*Math.cos(Z*1.3)+.08*Math.max(0,-(Z+1.6))*(1+Math.sin(X)));}sandG.computeVertexNormals();}
  const sand=new THREE.Mesh(sandG,mat(0xffffff,{map:sandT,roughness:1}));sand.position.z=(z0+z1)/2;sand.receiveShadow=true;group.add(sand);
  // dancing light on the sand (caustics): two drifting layers of soft bright lines
  const ct=canvas(256,256,(x,w,h)=>{x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=3;for(let i=0;i<46;i++){const cx=rnd(0,w),cy=rnd(0,h),r=rnd(10,26);x.beginPath();for(let a=0;a<=7;a++){const ang=a/7*Math.PI*2;x.lineTo(cx+Math.cos(ang)*r*rnd(.7,1.2),cy+Math.sin(ang)*r*rnd(.7,1.2));}x.stroke();}});
  ct.wrapS=ct.wrapT=THREE.RepeatWrapping;ct.repeat.set(3,2);
  caustic=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshBasicMaterial({map:ct,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}));
  caustic.rotation.x=-Math.PI/2;caustic.position.set(0,.09,(z0+z1)/2);group.add(caustic);
  anim.push(t=>{ct.offset.set(Math.sin(t*.13)*.4+t*.02,Math.cos(t*.11)*.3);});
  // the water's surface seen from below, shimmering
  const st=canvas(256,256,(x,w,h)=>{x.fillStyle='rgba(200,240,255,.35)';x.fillRect(0,0,w,h);x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=2;for(let i=0;i<40;i++){x.beginPath();x.arc(rnd(0,w),rnd(0,h),rnd(8,24),0,Math.PI*2);x.stroke();}});
  st.wrapS=st.wrapT=THREE.RepeatWrapping;st.repeat.set(3,2);
  surface=new THREE.Mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshBasicMaterial({map:st,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}));surface.rotation.x=Math.PI/2;surface.position.set(0,H-.05,(z0+z1)/2);group.add(surface);
  anim.push(t=>{st.offset.set(t*.03,Math.sin(t*.2)*.1);});
  // the tank itself: a dark frame round the front glass, a lid with a lamp, a wooden stand
  const frameM=mat(0x26323d,{roughness:.5});
  const bar=(w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),frameM);m.position.set(x,y,z);group.add(m);return m;};
  bar(W+.3,.14,.2,0,-.05,z1);bar(W+.3,.24,.2,0,H+.12,z1);bar(.14,H+.4,.2,-W/2-.08,H/2,z1);bar(.14,H+.4,.2,W/2+.08,H/2,z1);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(W+.3,.22,D+.2),frameM);lid.position.set(0,H+.15,(z0+z1)/2);group.add(lid);
  const stand=new THREE.Mesh(new THREE.BoxGeometry(W+.6,1.4,D+.4),mat(0x8a6240,{roughness:.7}));stand.position.set(0,-.76,(z0+z1)/2);group.add(stand);
  // the front glass: almost invisible, with a few soft reflections
  const gt=canvas(512,256,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.07)';x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.12)';for(const [a,b] of [[.08,.05],[.15,.02],[.72,.06],[.8,.02]]){x.save();x.translate(a*w,0);x.rotate(.35);x.fillRect(0,-20,b*w,h*1.6);x.restore();}});
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:gt,transparent:true,depthWrite:false}));glass.position.set(0,H/2,z1+.01);group.add(glass);
  // rocks and coral
  const rock=(x,z,s,c=0x7d7468)=>{const g=new THREE.IcosahedronGeometry(s,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i);v.multiplyScalar(1+.18*Math.sin(v.x*7+v.z*5)+.1*Math.cos(v.y*9));p.setXYZ(i,v.x*1.2,Math.max(v.y*.75,-s*.3),v.z);}g.computeVertexNormals();
   const m=new THREE.Mesh(g,mat(c,{flatShading:true}));m.position.set(x,s*.3,z);m.rotation.y=rnd(0,6);m.receiveShadow=true;group.add(m);return m;};
  rock(-2.6,-2.2,.75);rock(-1.95,-2.45,.45,0x8a8275);rock(2.5,-2.05,.65,0x6f675d);rock(2.8,1.05,.32);rock(-2.85,1.0,.28,0x8a8275);rock(.3,-2.5,.4,0x766d61);
  const coral=(x,y,z,c)=>{const g=new THREE.Group();for(let i=0;i<7;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(rnd(.08,.15),12,8),mat(c,{roughness:.6}));b.position.set(rnd(-.18,.18),rnd(0,.35),rnd(-.12,.12));g.add(b);}
   for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,rnd(.3,.6),8),mat(c,{roughness:.6}));b.position.set(rnd(-.15,.15),.2,rnd(-.1,.1));b.rotation.z=rnd(-.5,.5);g.add(b);}g.position.set(x,y,z);group.add(g);};
  coral(-2.45,.8,-2.0,0xf28b82);coral(2.3,.75,-1.85,0xe57ca8);coral(-1.7,.1,-2.35,0xf6b26b);coral(1.5,.1,-2.4,0xb28ae0);coral(2.7,.25,.9,0xf6b26b);
  // a little sunken treasure chest that lets out a bubble now and then
  {const c=new THREE.Group(),wood=mat(0x8b5a2b,{roughness:.8}),gold=mat(0xf2c94c,{metalness:.6,roughness:.35});
   const box=new THREE.Mesh(new THREE.BoxGeometry(.6,.34,.4),wood);box.position.y=.17;c.add(box);
   const top=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.6,16,1,false,0,Math.PI),wood);top.rotation.z=Math.PI/2;top.position.y=.34;c.add(top);
   for(const x of [-.22,.22]){const b=new THREE.Mesh(new THREE.BoxGeometry(.05,.36,.42),gold);b.position.set(x,.18,0);c.add(b);}
   const lock=new THREE.Mesh(new THREE.BoxGeometry(.08,.1,.03),gold);lock.position.set(0,.3,.21);c.add(lock);
   c.position.set(-1.1,.02,-2.1);c.rotation.y=.35;group.add(c);}
  // seaweed: ribbons that sway
  const weedM=[mat(0x2f8f5b,{side:THREE.DoubleSide,roughness:.7}),mat(0x3aa66a,{side:THREE.DoubleSide,roughness:.7}),mat(0x4cb87a,{side:THREE.DoubleSide,roughness:.7})];
  for(const [x,z,h] of [[-3.0,-1.9,2.4],[-2.75,-1.5,1.7],[-2.25,-2.5,2.9],[2.05,-2.55,2.5],[2.7,-1.4,1.9],[3.05,-2.2,3.0],[.95,-2.6,1.6],[-.55,-2.65,2.1],[2.95,.6,1.2],[-3.05,.4,1.4]]){
   const g=new THREE.PlaneGeometry(.16,h,1,10);g.translate(0,h/2,0);const base=Float32Array.from(g.attributes.position.array);
   const m=new THREE.Mesh(g,pick(weedM));m.position.set(x,0,z);m.rotation.y=rnd(0,3);group.add(m);weeds.push({m,base,h,ph:rnd(0,6)});}
  anim.push(t=>{for(const w of weeds){const p=w.m.geometry.attributes.position;for(let i=0;i<p.count;i++){const y=w.base[i*3+1],k=y/w.h;p.setX(i,w.base[i*3]+Math.sin(t*1.1+w.ph+y*1.6)*.22*k*k);p.setZ(i,Math.cos(t*.8+w.ph+y)*.12*k*k);}p.needsUpdate=true;}});
  // bubbles rising from a stone at the back, and now and then from the chest
  const bt=canvas(64,64,(x)=>{x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=4;x.beginPath();x.arc(32,32,26,0,Math.PI*2);x.stroke();x.fillStyle='rgba(255,255,255,.22)';x.fill();x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.arc(22,22,6,0,Math.PI*2);x.fill();});
  for(let i=0;i<26;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:bt,transparent:true,depthWrite:false}));const src=i<18?[-2.4,-1.9]:[-1.1,-2.1];
   const b={m,x:src[0]+rnd(-.1,.1),z:src[1]+rnd(-.1,.1),y0:rnd(0,H),v:rnd(.35,.7),s:rnd(.04,.1),p:rnd(0,9)};m.scale.setScalar(b.s);group.add(m);bubbles.push(b);}
  anim.push(t=>{for(const b of bubbles){const y=(b.y0+t*b.v)%(H-.1);b.m.position.set(b.x+Math.sin(t*2+b.p)*.06*y,y+.1,b.z);}});
  // a few small fish that swim their own loops at the back of the tank
  const fishM=[0xf2c94c,0x5bc8ff,0xff8a65,0xf7a8c4];
  for(let i=0;i<7;i++){const f=new THREE.Group(),c=pick(fishM),bm=mat(c,{roughness:.45});
   const body=new THREE.Mesh(new THREE.SphereGeometry(.09,14,10),bm);body.scale.set(1,.8,1.9);f.add(body);
   const tail=new THREE.Mesh(new THREE.ConeGeometry(.07,.13,3),bm);tail.rotation.x=Math.PI/2;tail.position.z=-.2;f.add(tail);
   const eye=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),mat(0x111111));eye.position.set(.05,.03,.1);f.add(eye);const eye2=eye.clone();eye2.position.x=-.05;f.add(eye2);
   group.add(f);fish.push({f,tail,r:rnd(1.2,2.3),cy:rnd(1,3.3),cz:rnd(-2.2,-1.6),sp:rnd(.25,.45)*(i%2?1:-1),ph:i*.9,bob:rnd(.1,.3)});}
  // They are Buddy's tankmates, never his food: when he swims close they dart away, then calm down and drift back to their loop.
  const seg=new THREE.Vector3(),rel=new THREE.Vector3(),away=new THREE.Vector3(),p=new THREE.Vector3();
  anim.push((t,dt)=>{for(const q of fish){const a=t*q.sp+q.ph,bx=Math.cos(a)*q.r,bz=q.cz+Math.sin(a)*.35,by=q.cy+Math.sin(t*.7+q.ph)*q.bob;
   if(!q.off){q.off=new THREE.Vector3();q.prev=new THREE.Vector3(bx,by,bz);q.yaw=0;q.fear=0;}
   p.set(bx,by,bz).add(q.off);let near=false;
   if(buddy){seg.subVectors(buddy.nose,buddy.tail);const k=Math.max(0,Math.min(1,rel.subVectors(p,buddy.tail).dot(seg)/Math.max(1e-6,seg.lengthSq())));
    away.copy(buddy.tail).addScaledVector(seg,k);away.subVectors(p,away);const d=away.length();
    if(d<buddy.r){near=true;if(d<1e-4)away.set(0,1,0);away.normalize();q.off.addScaledVector(away,(2.4+3*(buddy.r-d))*dt);}}
   if(!near)q.off.multiplyScalar(Math.exp(-dt*.6));q.fear=near?1:Math.max(0,q.fear-dt*.7);
   p.set(bx,by,bz).add(q.off);p.x=Math.max(-3,Math.min(3,p.x));p.y=Math.max(.45,Math.min(H-.3,p.y));p.z=Math.max(-2.6,Math.min(1.2,p.z));q.off.set(p.x-bx,p.y-by,p.z-bz);
   q.f.position.copy(p);rel.subVectors(p,q.prev);
   if(rel.lengthSq()>1e-8){const want=Math.atan2(rel.x,rel.z);q.yaw+=Math.atan2(Math.sin(want-q.yaw),Math.cos(want-q.yaw))*Math.min(1,dt*(6+10*q.fear));}
   q.f.rotation.y=q.yaw;q.prev.copy(p);q.tail.rotation.y=Math.sin(t*(12+16*q.fear)+q.ph)*.5;}});
 }

 /* ---------- the forest clearing ---------- */
 let flies=[];
 if(!sea){
  const grassT=canvas(512,512,(x,w,h)=>{x.fillStyle='#6f9b55';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){x.fillStyle=`hsla(${90+rnd(0,40)},${35+rnd(0,25)}%,${28+rnd(0,22)}%,.6)`;x.fillRect(rnd(0,w),rnd(0,h),1.5,rnd(3,7));}
   for(let i=0;i<60;i++){x.fillStyle=pick(['#f4a6c6','#ffffff','#f6d365']);x.beginPath();x.arc(rnd(0,w),rnd(0,h),2.5,0,Math.PI*2);x.fill();}});
  grassT.wrapS=grassT.wrapT=THREE.RepeatWrapping;grassT.repeat.set(4,3);
  const groundG=new THREE.CircleGeometry(7,64);groundG.rotateX(-Math.PI/2);
  const ground=new THREE.Mesh(groundG,mat(0xffffff,{map:grassT,roughness:1}));ground.position.z=-1.2;ground.receiveShadow=true;group.add(ground);
  const trunkM=mat(0x6b4a33,{roughness:.9}),leafM=[mat(0x3f7a3a,{flatShading:true}),mat(0x4d8c45,{flatShading:true}),mat(0x2f6a35,{flatShading:true})];
  const tree=(x,z,s)=>{const t=new THREE.Group(),tr=new THREE.Mesh(new THREE.CylinderGeometry(.12*s,.18*s,1.6*s,10),trunkM);tr.position.y=.8*s;t.add(tr);
   for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(.55,.8)*s,0),pick(leafM));c.position.set(rnd(-.35,.35)*s,(1.7+rnd(0,.7))*s,rnd(-.3,.3)*s);t.add(c);}
   t.position.set(x,0,z);t.traverse(o=>{if(o.isMesh)o.castShadow=true;});group.add(t);};
  for(const [x,z,s] of [[-3.6,-3.2,1.3],[-2.2,-4.1,1.6],[-.6,-4.4,1.2],[1.3,-4.2,1.5],[3.0,-3.4,1.35],[4.2,-1.6,1.1],[-4.3,-1.3,1.15]])tree(x,z,s);
  const bush=(x,z,s)=>{for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(s*rnd(.6,1),1),pick(leafM));b.position.set(x+rnd(-.3,.3)*s,s*.45,z+rnd(-.2,.2)*s);group.add(b);}};
  bush(-3.4,-.3,.55);bush(3.5,-.6,.6);bush(2.2,-3.0,.5);bush(-1.4,-3.2,.45);
  const log=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,1.6,14),trunkM);log.rotation.z=Math.PI/2;log.rotation.y=.4;log.position.set(2.7,.22,-2.3);group.add(log);
  const mush=(x,z,s)=>{const st=new THREE.Mesh(new THREE.CylinderGeometry(.05*s,.06*s,.2*s,8),mat(0xf3ead8));st.position.set(x,.1*s,z);group.add(st);
   const cp=new THREE.Mesh(new THREE.SphereGeometry(.14*s,14,8,0,Math.PI*2,0,Math.PI/2),mat(0xd9483b,{roughness:.6}));cp.position.set(x,.2*s,z);group.add(cp);};
  mush(-2.9,.9,1);mush(-2.7,1.05,.7);mush(3.1,.6,1.2);mush(1.0,-2.7,.8);
  for(let i=0;i<14;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),mat(pick([0xf4a6c6,0xffffff,0xf6d365,0xb28ae0])));f.position.set(rnd(-3.6,3.6),.06,rnd(-2.6,1.6));if(Math.abs(f.position.x)<2.3&&f.position.z>-1.8)f.position.x+=Math.sign(f.position.x||1)*2.3;group.add(f);}
  // his bed: a round cushion
  {const bed=new THREE.Group(),rim=new THREE.Mesh(new THREE.TorusGeometry(.55,.16,12,32),mat(0xc46b4a,{roughness:.95})),pad=new THREE.Mesh(new THREE.CylinderGeometry(.52,.52,.1,28),mat(0xf2d2a9,{roughness:.95}));
   rim.rotation.x=Math.PI/2;rim.position.y=.14;pad.position.y=.06;bed.add(rim,pad);bed.position.set(nest[0],0,nest[2]);bed.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});group.add(bed);}
  // fireflies (bright at night)
  const ftx=canvas(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,248,170,1)');g.addColorStop(.2,'rgba(245,225,90,.85)');g.addColorStop(1,'rgba(240,220,80,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
  for(let i=0;i<24;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:ftx,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));const f={m,x:rnd(-4,4),y:rnd(.3,2.6),z:rnd(-3.6,.8),p:rnd(0,10),s:rnd(.05,.1)};m.scale.setScalar(f.s);group.add(m);flies.push(f);}
  anim.push(t=>{for(const f of flies){f.m.position.set(f.x+Math.sin(t*.4+f.p)*.35,f.y+Math.sin(t*.7+f.p*2)*.2,f.z+Math.cos(t*.3+f.p)*.2);f.m.material.opacity=(phaseNow==='night'?.6:.25)+.4*Math.max(0,Math.sin(t*1.6+f.p*3));}});
 }

 /* ---------- props Buddy uses ---------- */
 // food: fish sink slowly through the water; for the fox, food is put in his bowl
 const bowl=sea?null:(()=>{const b=new THREE.Group(),m=new THREE.Mesh(new THREE.CylinderGeometry(.3,.22,.16,24,1,true),mat(0x3c8dde,{side:THREE.DoubleSide,roughness:.4})),f=new THREE.Mesh(new THREE.CircleGeometry(.22,24),mat(0x2f6fb0));
  f.rotation.x=-Math.PI/2;f.position.y=-.07;m.position.y=.08;b.add(m,f);b.position.set(1.75,0,.2);b.traverse(o=>{if(o.isMesh)o.castShadow=true;});group.add(b);return b;})();
 const foodAt=()=>sea?[rnd(-1.5,1.5),3.7,rnd(-.9,.1)]:[bowl.position.x,.2,bowl.position.z];
 function emojiSprite(e,s){const t=canvas(128,128,(x)=>{x.font='100px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,70);});const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));sp.scale.set(s,s,s);return sp;}
 // the ball: a beach ball that floats and bobs in the tank, or rolls on the grass
 const ballT=canvas(256,128,(x,w,h)=>{const c=['#e8453c','#ffffff','#f2c94c','#ffffff','#3c8dde','#ffffff'];for(let i=0;i<6;i++){x.fillStyle=c[i];x.fillRect(i*w/6,0,w/6+1,h);}});
 const ballR=sea?.3:.2;
 const ball=new THREE.Mesh(new THREE.SphereGeometry(ballR,28,18),new THREE.MeshStandardMaterial({map:ballT,roughness:.4}));ball.castShadow=true;ball.visible=false;group.add(ball);
 const ballV=new THREE.Vector3();
 function throwBall(){ball.visible=true;ballV.set(rnd(-1,1),sea?-.2:0,rnd(-.4,.2));ball.position.set(rnd(-1.5,1.5),sea?3.6:ballR,sea?rnd(-.9,.1):rnd(-1.2,.4));if(!sea)ballV.set(rnd(-1.2,1.2),0,rnd(-.6,.6));}
 function kickBall(dir){ballV.set(dir.x*2.2,sea?1.4+rnd(0,.6):0,dir.z*2.2);if(!sea){ballV.x+=rnd(-.6,.6);}}
 const lim=sea?{x:3.0,y0:.35,y1:3.65,z0:-2.4,z1:1.2}:{x:3.0,z0:-2.2,z1:1.2};
 anim.push((t,dt)=>{if(!ball.visible)return;const p=ball.position;
  if(sea){ballV.y+=(3.45-p.y)*.9*dt;ballV.multiplyScalar(Math.pow(.55,dt));p.addScaledVector(ballV,dt);if(p.y<lim.y0){p.y=lim.y0;ballV.y=Math.abs(ballV.y);}if(p.y>lim.y1){p.y=lim.y1;ballV.y=-Math.abs(ballV.y)*.3;}}
  else{ballV.multiplyScalar(Math.pow(.6,dt));p.addScaledVector(ballV,dt);p.y=ballR;}
  if(Math.abs(p.x)>lim.x){p.x=Math.sign(p.x)*lim.x;ballV.x*=-.7;}if(p.z<lim.z0){p.z=lim.z0;ballV.z*=-.7;}if(p.z>lim.z1){p.z=lim.z1;ballV.z*=-.7;}
  ball.rotation.x+=ballV.z*dt/ballR;ball.rotation.z-=ballV.x*dt/ballR;});

 /* ---------- time of day: the real clock decides the light ---------- */
 let phaseNow='day';
 const PH={sea:{day:{hemi:[0xdff6ff,0x2a5a7a,.8],key:[0xffffff,1.25],fill:.4,fog:0x2f8cbf,bg:'#d7e9f2',tint:0},
                evening:{hemi:[0xffe3c4,0x2a4a6a,.65],key:[0xffd29a,1.05],fill:.3,fog:0x2f6f9f,bg:'#e8cfb4',tint:.12},
                night:{hemi:[0x9fb8ff,0x0e2340,.42],key:[0xbcd0ff,.6],fill:.2,fog:0x163e66,bg:'#2a3550',tint:.15}},
           forest:{day:{hemi:[0xffffff,0x6a7a55,.6],key:[0xfff4dc,1.35],fill:.35,fog:null,bg:null,tint:0},
                evening:{hemi:[0xffd9b0,0x4a4a40,.5],key:[0xffb87a,1.1],fill:.3,fog:null,bg:null,tint:.15},
                night:{hemi:[0x8fa2d8,0x1d2433,.34],key:[0xaabfff,.5],fill:.18,fog:null,bg:null,tint:.62}}}[sea?'sea':'forest'];
 function phaseFor(date){const h=date.getHours()+date.getMinutes()/60;return h>=6.5&&h<17.5?'day':h>=17.5&&h<19.5?'evening':'night';}
 // a soft overlay that darkens the far scene in the evening and at night
 const dim=new THREE.Mesh(new THREE.PlaneGeometry(40,24),new THREE.MeshBasicMaterial({color:0x0a1a33,transparent:true,opacity:0,depthWrite:false}));dim.position.set(0,2,sea?-2.75:-6);group.add(dim);
 function light(lights,scene,date=new Date()){
  phaseNow=phaseFor(date);const P=PH[phaseNow];
  lights.hemi.color.setHex(P.hemi[0]);lights.hemi.groundColor.setHex(P.hemi[1]);lights.hemi.intensity=P.hemi[2];
  lights.key.color.setHex(P.key[0]);lights.key.intensity=P.key[1];lights.fill.intensity=P.fill;dim.material.opacity=P.tint;
  const k={day:[1,1,1],evening:[1,.82,.7],night:[.38,.45,.7]}[phaseNow];tint.forEach(m=>m.color.setRGB(...k));
  if(caustic)caustic.material.opacity=phaseNow==='night'?.08:.22;if(surface)surface.material.opacity=phaseNow==='night'?.3:.55;
  if(sea){scene.fog=new THREE.Fog(P.fog,9.5,24);}else scene.fog=null;
  return phaseNow;
 }
 function update(t,dt){for(const f of anim)f(t,dt);}
 function dispose(){group.traverse(n=>{if(n.geometry)n.geometry.dispose();(Array.isArray(n.material)?n.material:n.material?[n.material]:[]).forEach(m=>{Object.values(m).forEach(v=>{if(v&&v.isTexture)v.dispose();});m.dispose();});});}
 return {kind,group,bounds:B,cam,front,nest,update,light,setBuddy,_fish:()=>fish,phaseFor,get phase(){return phaseNow;},dispose,
  sea,ball,throwBall,kickBall,foodAt,emojiSprite,
  backdrop:sea?(PH.day.bg):null};
}
if(typeof module==='object'&&module.exports)module.exports={createBuddyWorld};
