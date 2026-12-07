/* Buddy as a sea animal: the two orcas Jonah's dad chose ("Killer Whale" by Trouvaille and "Low poly Killer Whale
   (Orca)" by ButterStudio, both CC BY 4.0 on Sketchfab), rigged for this app by tools/orca/rig_orca.py → assets/orca.glb
   and assets/orca2.glb: a bone chain, a lower jaw that opens (morph target "mouthOpen") and their animations
   (Buddy_Idle, Buddy_Swim and nine tricks). Things to wear are fixed to the head and body bones where the builder
   measured them (asset.extras.anchors). Positions are in the model's own units: nose at z = 1, tail tip at z = -1.25, y up. */
function loadSeaModel(THREE,url,opts){
 'use strict';
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().load(url,gltf=>{
  const LENGTH=(opts&&opts.length)||2.3;                // nose to tail tip in scene units
  const root=new THREE.Group(),inner=gltf.scene;root.add(inner);
  const jaw=[];   // the skin and the inner cheeks share the one jaw morph
  inner.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true;}if(o.isSkinnedMesh&&o.morphTargetInfluences)jaw.push(o);
   if(o.material&&o.material.map){o.material.map.anisotropy=8;}});
  const bones={};inner.traverse(o=>{if(o.isBone)bones[o.name]=o;});
  // the model is about 2.25 units long; scale it to a known length
  const box=new THREE.Box3().setFromObject(inner),s=LENGTH/Math.max(.01,box.max.z-box.min.z);
  inner.scale.multiplyScalar(s);inner.updateMatrixWorld(true);
  // centre him so he turns around his middle when dragged
  const c=new THREE.Box3().setFromObject(inner).getCenter(new THREE.Vector3());inner.position.sub(c);inner.updateMatrixWorld(true);

  /* ---- animations ---- */
  const mixer=new THREE.AnimationMixer(inner);const clips=Object.fromEntries(gltf.animations.map(c=>[c.name,c]));
  const act=n=>clips[n]?mixer.clipAction(clips[n]):null;
  const idle=act(Object.keys(clips).find(n=>/_Idle$/.test(n)));idle.play();let current=idle;
  function play(name,{once=true,fade=.25}={}){const a=act(name);if(!a||a===current)return;a.timeScale=1;a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat);a.clampWhenFinished=true;
   current.crossFadeTo(a,fade,false);a.play();current=a;
   if(once){const back=e=>{if(e.action!==a)return;mixer.removeEventListener('finished',back);if(current===a){idle.reset().play();a.crossFadeTo(idle,.35,false);current=idle;}};mixer.addEventListener('finished',back);}}

  /* ---- things he can wear (hidden unless bought). Positions are in the model's own units. ---- */
  const std=(c,o={})=>new THREE.MeshStandardMaterial({roughness:.6,...o,color:new THREE.Color(c).convertSRGBToLinear(),...(o.emissive!==undefined?{emissive:new THREE.Color(o.emissive).convertSRGBToLinear()}:{})});
  const at=(bone,obj,x,y,z)=>{obj.position.copy(inner.localToWorld(new THREE.Vector3(x,y,z)));obj.scale.multiplyScalar(s);root.add(obj);root.updateMatrixWorld(true);bone.attach(obj);};
  const acc={};
  // where they go is measured on the skin by the builder (asset.extras.anchors); these defaults fit the plain model
  const A=(gltf.asset&&gltf.asset.extras&&gltf.asset.extras.anchors)||{headTop:[0,.085,.66],headTilt:.21,collar:{y:-.052,z:.45,rx:.178,ry:.18}};
  const [hx,hy,hz]=A.headTop,C=A.collar;
  // on top of the head, between the eyes and the gills, tilted with the slope of the head
  acc.crown=new THREE.Group();for(let i=0;i<9;i++){const a=i/9*Math.PI*2,f=new THREE.Mesh(new THREE.SphereGeometry(.03,18,12),std(i%2?0xF7A8C4:0xFFFFFF));f.position.set(Math.cos(a)*.1,0,Math.sin(a)*.1);acc.crown.add(f);}acc.crown.rotation.x=A.headTilt;at(bones.Head,acc.crown,hx,hy+.004,hz);
  acc.hat=new THREE.Group();{const m=std(0x1f1f1f),b=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.014,40),m),t=new THREE.Mesh(new THREE.CylinderGeometry(.072,.072,.14,40),m),band=new THREE.Mesh(new THREE.CylinderGeometry(.074,.074,.026,40),std(0x3CC7B4));t.position.y=.075;band.position.y=.026;acc.hat.add(b,t,band);}acc.hat.rotation.x=A.headTilt;at(bones.Head,acc.hat,hx,hy,hz-.01);
  // a scarf and a collar hug the body just behind the gills
  const neck=(tube,col,rough)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(C.rx+tube*.6,tube,16,72),std(col,{roughness:rough}));m.scale.y=(C.ry+tube*.6)/(C.rx+tube*.6);return m;};
  acc.scarf=new THREE.Group();{acc.scarf.add(neck(.028,0x2F6FB0,.85));const e=new THREE.Mesh(new THREE.BoxGeometry(.05,.13,.022),std(0x2F6FB0,{roughness:.85}));e.position.set(C.rx*.4,-C.ry-.03,.02);e.rotation.z=.35;acc.scarf.add(e);}
  at(bones.Body,acc.scarf,0,C.y,C.z);
  acc.bell=new THREE.Group();{acc.bell.add(neck(.011,0xC23B3B,.6));const b=new THREE.Mesh(new THREE.SphereGeometry(.03,28,20),std(0xF2C94C,{metalness:.8,roughness:.25}));b.position.set(0,-C.ry-.035,.01);acc.bell.add(b);}
  at(bones.Body,acc.bell,0,C.y,C.z);
  Object.values(acc).forEach(a=>a.visible=false);

  // eyes close for naps (the eyeballs hide inside the skin), and the head can turn towards a finger
  const eyeMeshes=[];inner.traverse(o=>{if(o.isMesh&&o.material&&/^Eye/.test(o.material.name))eyeMeshes.push(o);});
  let look={y:0,x:0};
  function update(dt){mixer.update(dt);if(look.y||look.x){bones.Head.rotateY(look.y*.6);bones.Head.rotateX(look.x*.5);if(bones.Body)bones.Body.rotateY(look.y*.35);}}
  function mouth(k){jaw.forEach(m=>m.morphTargetInfluences[0]=k);}
  function eyes(open){eyeMeshes.forEach(m=>m.visible=open);}
  function speed(k){if(current)current.timeScale=k;}
  const bb=new THREE.Box3().setFromObject(root),size=bb.getSize(new THREE.Vector3());
  resolve({root,parts:{acc,head:bones.Head,jaw},play,update,mouth,eyes,speed,look,mixer,clips:Object.keys(clips),dur:Object.fromEntries(gltf.animations.map(c=>[c.name,c.duration])),
   current:()=>current&&current.getClip().name,scale:s,size,nose:bb.max.z});
 },undefined,reject));
}
if(typeof module==='object'&&module.exports)module.exports={loadSeaModel};
