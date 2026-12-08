/* Buddy as a ready-rigged sea animal: the two sharks Jonah's dad chose, which come with their own skeleton and swimming
   animation ("Model 73A - Great Hammerhead Shark" by DigitalLife3D, CC BY-NC 4.0; "Realistic Shark" by MotionStreamStudios,
   CC BY 4.0, both on Sketchfab). This loader keeps their own swim, and adds Buddy's tricks on top of it by turning the
   whole body, the head and the jaw, so the den, the home screen and the lessons can treat every animal the same way
   (the same API as sea-model.js). Each model is measured from its posed skin, scaled to `length` and centred, nose to +z. */
function loadRiggedSea(THREE,url,opts){
 'use strict';
 const rig=(opts&&opts.rig)||{},LENGTH=(opts&&opts.length)||2.3;
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().load(url,gltf=>{
  const root=new THREE.Group(),pivot=new THREE.Group(),inner=gltf.scene;root.add(pivot);pivot.add(inner);
  // pieces that come out wrong outside the creator's own viewer are left out (they are listed in buddies.js)
  const drop=[];inner.traverse(o=>{if(o.isMesh&&(rig.hide||[]).includes(o.name))drop.push(o);});drop.forEach(o=>{o.parent.remove(o);o.geometry.dispose();});
  const bones={};inner.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true;if(o.material&&o.material.map)o.material.map.anisotropy=8;}if(o.isBone)bones[o.name]=o;});
  const mixer=new THREE.AnimationMixer(inner),clips=Object.fromEntries(gltf.animations.map(c=>[c.name,c]));
  const swim=mixer.clipAction(clips[rig.swim]||gltf.animations[0]);swim.play();mixer.update(0);

  /* ---- measure the posed skin (skin weights are summed to 1: packed models store them as bytes) ---- */
  const comp=(a,i,k)=>k===0?a.getX(i):k===1?a.getY(i):k===2?a.getZ(i):a.getW(i);
  const pts=[];
  function sample(step){inner.updateMatrixWorld(true);pts.length=0;const v=new THREE.Vector3(),b=new THREE.Vector3(),t=new THREE.Vector3(),m=new THREE.Matrix4();
   inner.traverse(n=>{if(!n.isMesh)return;const P=n.geometry.attributes.position;
    for(let i=0;i<P.count;i+=step){if(n.isSkinnedMesh){const J=n.geometry.attributes.skinIndex,W=n.geometry.attributes.skinWeight;b.fromBufferAttribute(P,i).applyMatrix4(n.bindMatrix);v.set(0,0,0);let sum=0;
      for(let k=0;k<4;k++){const w=comp(W,i,k);if(!w)continue;sum+=w;const j=comp(J,i,k);m.multiplyMatrices(n.skeleton.bones[j].matrixWorld,n.skeleton.boneInverses[j]);v.addScaledVector(t.copy(b).applyMatrix4(m),w);}
      if(sum)v.multiplyScalar(1/sum);v.applyMatrix4(n.bindMatrixInverse).applyMatrix4(n.matrixWorld);}else v.fromBufferAttribute(P,i).applyMatrix4(n.matrixWorld);
     pts.push(v.clone());}});return pts;}
  sample(3);
  const box=new THREE.Box3().setFromPoints(pts),c=box.getCenter(new THREE.Vector3()),s=LENGTH/Math.max(.001,box.max.z-box.min.z);
  inner.scale.multiplyScalar(s);inner.position.copy(c).multiplyScalar(-s);inner.updateMatrixWorld(true);

  /* ---- where things to wear go, measured on the skin (in Buddy's own units: nose at +LENGTH/2) ---- */
  const P=pts.map(p=>p.clone().sub(c).multiplyScalar(s)),L=LENGTH,near=(z,w)=>P.filter(p=>Math.abs(p.z-z)<w);
  const hz=L*.5-L*.2,hp=near(hz,L*.03).filter(p=>Math.abs(p.x)<L*.05),hy=hp.length?Math.max(...hp.map(p=>p.y)):L*.08;
  const cz=L*.5-L*.33,cp=near(cz,L*.025),cy0=cp.length?Math.min(...cp.map(p=>p.y)):-L*.06,cy1=cp.length?Math.max(...cp.map(p=>p.y)):L*.06,crx=cp.length?Math.max(...cp.map(p=>Math.abs(p.x))):L*.08;
  const K=L/2.25;     // accessories were sized for a 2.25-long orca
  const std=(col,o={})=>new THREE.MeshStandardMaterial({roughness:.6,...o,color:new THREE.Color(col).convertSRGBToLinear()});
  const bone=n=>n&&(bones[n]||bones[THREE.PropertyBinding.sanitizeNodeName(n)]);   // the loader drops dots from names
  const head=bone(rig.head),body=bone(rig.body)||head,jaw=bone(rig.jaw),lips=(rig.lips||[]).map(bone).filter(Boolean);
  const rest=new Map([head,jaw,...lips].filter(Boolean).map(b=>[b,b.quaternion.clone()]));
  const at=(bone,obj,x,y,z)=>{obj.position.set(x,y,z);obj.scale.multiplyScalar(K);root.add(obj);root.updateMatrixWorld(true);(bone||pivot).attach(obj);};
  const acc={};
  acc.crown=new THREE.Group();for(let i=0;i<9;i++){const a=i/9*Math.PI*2,f=new THREE.Mesh(new THREE.SphereGeometry(.03,18,12),std(i%2?0xF7A8C4:0xFFFFFF));f.position.set(Math.cos(a)*.1,0,Math.sin(a)*.1);acc.crown.add(f);}at(head,acc.crown,0,hy+.004*K,hz);
  acc.hat=new THREE.Group();{const m=std(0x1f1f1f),b=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.014,40),m),t=new THREE.Mesh(new THREE.CylinderGeometry(.072,.072,.14,40),m),band=new THREE.Mesh(new THREE.CylinderGeometry(.074,.074,.026,40),std(0x3CC7B4));t.position.y=.075;band.position.y=.026;acc.hat.add(b,t,band);}at(head,acc.hat,0,hy,hz-.01*K);
  const ry=(cy1-cy0)/2/K,rx=crx/K;
  const neck=(tube,col,rough)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(rx+tube*.6,tube,16,72),std(col,{roughness:rough}));m.scale.y=(ry+tube*.6)/(rx+tube*.6);return m;};
  acc.scarf=new THREE.Group();{acc.scarf.add(neck(.028,0x2F6FB0,.85));const e=new THREE.Mesh(new THREE.BoxGeometry(.05,.13,.022),std(0x2F6FB0,{roughness:.85}));e.position.set(rx*.4,-ry-.03,.02);e.rotation.z=.35;acc.scarf.add(e);}at(body,acc.scarf,0,(cy0+cy1)/2,cz);
  acc.bell=new THREE.Group();{acc.bell.add(neck(.011,0xC23B3B,.6));const b=new THREE.Mesh(new THREE.SphereGeometry(.03,28,20),std(0xF2C94C,{metalness:.8,roughness:.25}));b.position.set(0,-ry-.035,.01);acc.bell.add(b);}at(body,acc.bell,0,(cy0+cy1)/2,cz);
  Object.values(acc).forEach(a=>a.visible=false);

  /* ---- Buddy's tricks, played over the shark's own swim ---- */
  const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
  const env=(t,d,r=.25)=>sm(0,r,t)*sm(0,r,d-t);
  const TR={
   Buddy_Nod:[1.6,(t,e)=>({hx:-.2*e*Math.sin(2*Math.PI*2*t),px:-.05*e*Math.sin(2*Math.PI*2*t),jaw:.3*e})],
   Buddy_LookAround:[2.4,(t,e)=>({hy:.35*e*Math.sin(2*Math.PI*t/2.4),py:.15*e*Math.sin(2*Math.PI*t/2.4)})],
   Buddy_Shake:[1.4,(t,e)=>({hy:.24*e*Math.sin(2*Math.PI*3*t),py:.07*e*Math.sin(2*Math.PI*3*t+3)})],
   Buddy_Spin:[1.6,(t,e)=>({pz:2*Math.PI*sm(.2,1.4,t),swim:1.6})],
   Buddy_Dash:[1.8,(t,e)=>({tz:.28*K*Math.sin(Math.PI*sm(0,1.8,t)),swim:1+1.8*e})],
   Buddy_TailWave:[2.0,(t,e)=>({pz:.9*e,swim:1+.8*e})],
   // v111 the bite when he eats: snout up, strike down as the food goes in, then a head shake that settles into two chews
   Buddy_Bite:[1.3,(t,e)=>{const up=t<.15?t/.15:t<.3?1-(t-.15)/.15:0,sh=t>.3?Math.sin((t-.3)*2*Math.PI*3.2)*Math.max(0,1-(t-.3)/1):0,
    chew=t>.55?Math.pow(Math.max(0,Math.sin((t-.55)*2*Math.PI*2.2)),.6)*Math.max(0,1-(t-.55)/.75):0;
    return {hx:-.3*up*e,px:-.08*up*e,hy:.3*sh*e,pz:.08*sh*e,jaw:Math.max(up,chew*.7)*e,tz:.06*K*up*e};}],
   Buddy_Chomp:[1.8,(t,e)=>{const k=Math.pow(Math.max(0,Math.sin(2*Math.PI*3*t/1.8)),.6)*e;return {jaw:k,hx:-.16*k,tz:.1*K*k};}],
   Buddy_Flip:[1.8,(t,e)=>({px:-2*Math.PI*sm(.25,1.55,t),ty:.38*K*Math.sin(Math.PI*sm(.1,1.7,t)),swim:1.5})],
   Buddy_Dance:[3.2,(t,e)=>{const w=2*Math.PI*t/.8,k=Math.pow(Math.max(0,Math.sin(2*Math.PI*2*t/3.2)),.6)*e;return {py:.35*e*Math.sin(w),pz:.3*e*Math.sin(w+1),ty:.08*K*Math.abs(Math.sin(w))*e,jaw:k,swim:1.8};}]
  };
  let trick=null,base=1,idle=true;const look={x:0,y:0};
  const dur={Buddy_Idle:4,Buddy_Swim:2,...Object.fromEntries(Object.entries(TR).map(([k,v])=>[k,v[0]]))};
  let listeners=[];
  function play(name,{once=true}={}){
   if(name==='Buddy_Swim'||name==='Buddy_Idle'){if(trick&&!once)return;idle=name==='Buddy_Idle';base=idle?.45:1;swim.timeScale=base;current=name;return;}
   if(TR[name]){trick={name,t:0,d:TR[name][0],f:TR[name][1]};current=name;}}
  let current='Buddy_Swim';
  function speed(k){base=(idle?.45:1)*k;if(!trick)swim.timeScale=base;}
  const q=new THREE.Quaternion(),qp=new THREE.Quaternion(),qa=new THREE.Quaternion(),e3=new THREE.Euler(),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0);
  // turn a bone about Buddy's own side (x) or up (y) axis, whatever way the creator's bone happens to point
  function turnBone(bone,axis,ang){if(!bone||!ang)return;pivot.getWorldQuaternion(qa);const w=axis.clone().applyQuaternion(qa);bone.parent.getWorldQuaternion(qp);
   w.applyQuaternion(qp.clone().invert());q.setFromAxisAngle(w,ang);bone.quaternion.premultiply(q);}
  function update(dt){
   let o={};
   if(trick){trick.t+=dt;if(trick.t>=trick.d){trick=null;current=idle?'Buddy_Idle':'Buddy_Swim';}else o=trick.f(trick.t,env(trick.t,trick.d));}
   for(const [b,q0] of rest)b.quaternion.copy(q0);   // v111: start from the rest pose, so a bone the swim does not move cannot drift
   swim.timeScale=base*(o.swim||1);mixer.update(dt);
   pivot.position.set(0,o.ty||0,o.tz||0);pivot.rotation.set(o.px||0,o.py||0,o.pz||0,'YXZ');pivot.updateMatrixWorld(true);
   turnBone(head,Y,(o.hy||0)+look.y*.5);turnBone(head,X,(o.hx||0)+look.x*.4);
   const jk=Math.max(o.jaw||0,mouthK);turnBone(jaw,X,(rig.jawSign||1)*(rig.jawOpen||.42)*jk);
   if(jk)for(const lb of lips)turnBone(lb,X,-(rig.jawSign||1)*(rig.lipOpen||.2)*jk);}   // v111: the snout lifts as the jaw drops
  let mouthK=0;
  function mouth(k){mouthK=k;}
  const sz=new THREE.Box3().setFromPoints(P).getSize(new THREE.Vector3());
  const mo=opts&&opts.mouth,mouthAt=mo&&typeof buddyMouthTracker==='function'?buddyMouthTracker(THREE,root,inner,new THREE.Vector3(0,-mo[1]*LENGTH/2,mo[0]*LENGTH/2)):null;
  resolve({root,parts:{acc,head},mouthAt,play,update,mouth,eyes(){},speed,look,mixer,clips:Object.keys(dur),dur,current:()=>current,scale:s,size:sz,nose:L/2});
 },undefined,reject));
}
if(typeof module==='object'&&module.exports)module.exports={loadRiggedSea};
