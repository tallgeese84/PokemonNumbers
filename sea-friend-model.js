/* The small sea friends (v110) are still models with one colour per point. They swim because their shape is bent a
   little every frame on the graphics card: fish wave side to side, whales and dolphins up and down, rays and turtles flap,
   jellies pulse, octopus arms ripple, crabs and shrimps bob, the seahorse sways.
   loadSeaFriend(THREE, friend) → {root, update(dt), speed(k), size, nose, mode} */
const SEA_FRIEND_MODES={fish:0,whale:1,flap:2,jelly:3,arms:4,walk:5,horse:6};
const SEA_FRIEND_AMP={fish:.09,whale:.06,flap:.12,jelly:.1,arms:.07,walk:.05,horse:.05};
const SEA_FRIEND_RATE={fish:7,whale:3.2,flap:3,jelly:2.2,arms:2.4,walk:9,horse:1.6};
const SEA_FRIEND_VERT=`
 {vec3 p=transformed;float ph=uPh;
  if(uMode==0){float w=clamp(.45-p.z,0.,1.);transformed.x+=sin(ph-p.z*6.)*uAmp*(.12+w*w*1.4);}
  else if(uMode==1){float w=clamp(.4-p.z,0.,1.2);transformed.y+=sin(ph-p.z*4.)*uAmp*(.06+w*w);}
  else if(uMode==2){float w=max(abs(p.x)-uBody,0.);transformed.y+=sin(ph-abs(p.x)*2.5)*uAmp*w*2.2;}
  else if(uMode==3){float k=clamp((p.y-(uTop-.3))/.3,0.,1.);transformed.xz*=1.+sin(ph)*uAmp*1.6*k;
   float t=clamp((uTop-.25-p.y)*1.4,0.,1.);transformed.x+=sin(ph*.8-p.y*7.)*uAmp*.6*t;transformed.z+=cos(ph*.7-p.y*6.)*uAmp*.5*t;transformed.y+=sin(ph)*uAmp*.3*k;}
  else if(uMode==4){float r=length(p.xz);float a=atan(p.z,p.x);float w=clamp(r*2.2-.2,0.,1.);transformed.y+=sin(ph-r*9.+a*2.)*uAmp*w;transformed.xz*=1.+sin(ph*.5)*uAmp*.4*w;}
  else if(uMode==5){transformed.y+=abs(sin(ph))*uAmp*.4;transformed.x+=sin(ph*.5)*uAmp*.15;}
  else if(uMode==6){float k=clamp(.5-p.y,0.,1.);transformed.z+=sin(ph+p.y*3.)*uAmp*.5*k;transformed.y+=sin(ph*.5)*uAmp*.3;}}
`;
async function loadSeaFriend(THREE,f){
 'use strict';
 const gltf=await new Promise((ok,no)=>new THREE.GLTFLoader().load(f.model,ok,undefined,no));
 let mesh=null;gltf.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o;});
 if(!mesh)throw new Error('no mesh in '+f.model);
 const geo=mesh.geometry;geo.computeBoundingBox();const bb=geo.boundingBox;
 const u={uPh:{value:Math.random()*6},uAmp:{value:SEA_FRIEND_AMP[f.mode]||.06},uMode:{value:SEA_FRIEND_MODES[f.mode]||0},
  uTop:{value:bb.max.y},uBody:{value:Math.min(.22,(bb.max.x-bb.min.x)*.16)}};
 const jelly=f.mode==='jelly';
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:jelly?.3:.55,metalness:0,transparent:jelly,opacity:jelly?.86:1,
  emissive:jelly?0x332244:0x000000,side:jelly?THREE.DoubleSide:THREE.FrontSide});
 mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader='uniform float uPh;uniform float uAmp;uniform int uMode;uniform float uTop;uniform float uBody;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+SEA_FRIEND_VERT);};
 mat.customProgramCacheKey=()=>'sea-friend';
 if(mesh.material&&mesh.material.dispose)mesh.material.dispose();
 const body=new THREE.Mesh(geo,mat);body.castShadow=!jelly;
 const root=new THREE.Group(),pivot=new THREE.Group();pivot.scale.setScalar(f.size);pivot.add(body);root.add(pivot);
 const len=(bb.max.z-bb.min.z)*f.size,size=new THREE.Vector3().subVectors(bb.max,bb.min).multiplyScalar(f.size);
 let k=1;const rate=SEA_FRIEND_RATE[f.mode]||3;
 return {root,mode:f.mode,size,nose:len/2,
  speed(x){k=Math.max(.2,Math.min(2.5,x));},
  update(dt){u.uPh.value+=dt*rate*k;},
  dispose(){geo.dispose();mat.dispose();}};
}
if(typeof module==='object'&&module.exports)module.exports={loadSeaFriend,SEA_FRIEND_MODES};
