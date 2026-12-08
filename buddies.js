/* Jonah's buddies: the animals he can choose as his focus buddy. Pure data, no screen code.
   The den (fox-ui.js), the focus coaching (focus-ui.js) and the home button all read the chosen one from here.
   Each buddy is named "Buddy" unless a grown-up renames him; only the animal changes. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PokeBuddies=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
/* Nine tricks each, one per learning milestone, in the order they are learned. */
const FOX_TRICKS=[{clip:'Fox_Sit_Yes',name:'Nod'},{clip:'Fox_Sit_Idle_Break',name:'Look around'},{clip:'Fox_Sit_No',name:'Shake head'},{clip:'Fox_Jump_Pivot_InPlace',name:'Spin jump'},{clip:'Fox_Walk_InPlace',name:'Walk'},{clip:'Fox_Attack_Tail',name:'Tail swish'},{clip:'Fox_Run_InPlace',name:'Run'},{clip:'Fox_Attack_Paws',name:'Pounce'},{clip:'Fox_Somersault_InPlace',name:'Somersault'}];
const ORCA_TRICKS=[{clip:'Buddy_Nod',name:'Nod'},{clip:'Buddy_LookAround',name:'Look around'},{clip:'Buddy_Shake',name:'Shake head'},{clip:'Buddy_Spin',name:'Barrel roll'},{clip:'Buddy_Dash',name:'Zoom'},{clip:'Buddy_TailWave',name:'Tail wave'},{clip:'Buddy_Chomp',name:'Chomp'},{clip:'Buddy_Flip',name:'Back flip'},{clip:'Buddy_Dance',name:'Orca dance'}];
/* Shop and focus treats keep their saved ids; only how they look changes with the animal. */
const SEA_LOOK={berries:{emoji:'🦐',label:'Shrimp'},onigiri:{emoji:'🦑',label:'Squid'}};
const FOX_LOOK={berries:{emoji:'🫐',label:'Berries'},onigiri:{emoji:'🍙',label:'Rice ball'},shrimp:{emoji:'🫐',label:'Berries'},squid:{emoji:'🍙',label:'Rice ball'}};
/* How each animal moves around his home, and the clips for care. Speeds are scene units per second. */
const FOX_MOVE={walk:'Fox_Walk_InPlace',run:'Fox_Run_InPlace',idle:'Fox_Idle',sleep:'Fox_Sit2_Idle',eat:'Fox_Sit_Yes',kick:'Fox_Attack_Paws',wave:'Fox_Attack_Paws',happy:'Fox_Jump_Pivot_InPlace',shake:'Fox_Sit_No',wake:'Fox_Sit3_StandUp',
 speed:{walk:.75,run:2.1,walkClip:.75,runClip:2.1},turn:2.4};
const ORCA_MOVE={walk:'Buddy_Swim',run:'Buddy_Swim',idle:'Buddy_Idle',sleep:'Buddy_Idle',eat:'Buddy_Chomp',kick:'Buddy_Nod',wave:'Buddy_TailWave',happy:'Buddy_Spin',shake:'Buddy_Shake',wake:'Buddy_Nod',
 speed:{walk:.85,run:1.7,walkClip:1.1,runClip:1.1},turn:1.5};
/* Care, in pictures for a boy who cannot read yet: each need and its button share one picture. */
const CARE_FOX={food:'🥣',bath:'🛁',play:'⚽',nap:'🌙',trick:'⭐',love:'💛',foodItem:'🍖'};
const CARE_ORCA={food:'🐟',bath:'🧽',play:'🏐',nap:'🌙',trick:'⭐',love:'💛',foodItem:'🐟'};
/* The sharks keep swimming all the time (they have their own swim from their creators); tricks are added over it. */
const SHARK_MOVE={walk:'Buddy_Swim',run:'Buddy_Swim',idle:'Buddy_Idle',sleep:'Buddy_Idle',eat:'Buddy_Bite',kick:'Buddy_Nod',wave:'Buddy_TailWave',happy:'Buddy_Spin',shake:'Buddy_Shake',wake:'Buddy_Nod',
 speed:{walk:.85,run:1.7,walkClip:.9,runClip:.9},turn:1.6};
const ORCA={world:'sea',go:'swim',going:'swimming',slow:'Slow fins!',sounds:['Splash!','Chomp chomp!'],says:'Orca says',tail:'an orca tail',
 cur:{emoji:'🐚',one:'shell',many:'shells'},tricks:ORCA_TRICKS,clips:{idle:'Buddy_Idle',nap:'Buddy_Idle',treat:'Buddy_Chomp',ball:'Buddy_Flip',bubbles:'Buddy_Spin'},look:SEA_LOOK,move:ORCA_MOVE,care:CARE_ORCA,
 home:'tank',eat:'Gulp! Yummy fish!',clean:'So clean and shiny!',rub:'Rub Buddy with your finger to scrub him!'};
const LIST=[
 {id:'fox',noun:'fox',name:'the fox',world:'forest',go:'run',going:'running',slow:'Slow paws!',sounds:['Yip yip!'],says:'Fox says',tail:'a fox tail',
  cur:{emoji:'🍃',one:'leaf',many:'leaves'},tricks:FOX_TRICKS,clips:{idle:'Fox_Idle',nap:'Fox_Sit2_Idle',treat:'Fox_Sit_Yes',ball:'Fox_Somersault_InPlace',bubbles:'Fox_Jump_Pivot_InPlace'},look:FOX_LOOK,move:FOX_MOVE,care:CARE_FOX,
  home:'clearing',eat:'Crunch, crunch! Yummy!',clean:'So clean and fluffy!',rub:'Rub Buddy with your finger to wash him!',
  model:'assets/fox.glb?v=103',loader:'fox',pic:'assets/home/fox-v103.png',shut:'assets/home/fox-shut-v103.png',open:'assets/home/fox-open-v103.png',
  credit:{title:'Fox',by:'pxltiger',url:'https://sketchfab.com/3d-models/fox-39f97fe58f0b47ce80b6e02814001dd7',changed:'used as made, with its own animations; things to wear added'}},
 {id:'orca',noun:'orca',name:'the orca',...ORCA,model:'assets/orca.glb?v=103',loader:'sea',length:2.2,mouth:[.85,.25],
  pic:'assets/home/orca-v103.png',shut:'assets/home/orca-shut-v103.png',open:'assets/home/orca-open-v103.png',
  credit:{title:'Killer Whale',by:'Trouvaille',url:'https://skfb.ly/6SI7C',changed:'made smoother, with clean white patches, and given eyes, a skeleton, an opening mouth with teeth, tricks and things to wear'}},
 {id:'hammerhead',noun:'hammerhead',name:'the hammerhead',...ORCA,says:'Hammerhead says',tail:'a shark tail',sounds:['Swish!','Chomp chomp!'],eat:'Chomp! Yummy fish!',clean:'So clean and smooth!',
  move:SHARK_MOVE,model:'assets/hammerhead.glb?v=105',loader:'rigged',length:2.3,mouth:[.855,.24],rig:{swim:'Action',head:'head_37',body:'body.002_25',jaw:'jaw_33',jawSign:-1,jawOpen:.5},
  pic:'assets/home/hammerhead-v105.png',shut:'assets/home/hammerhead-shut-v105.png',open:'assets/home/hammerhead-open-v105.png',
  credit:{title:'Model 73A - Great Hammerhead Shark',by:'DigitalLife3D',url:'https://skfb.ly/6VoZC',license:'CC BY-NC 4.0',licenseUrl:'https://creativecommons.org/licenses/by-nc/4.0/',changed:'made lighter (smaller pictures on his skin), with tricks and things to wear added; used only in this family app, never sold'}},
 {id:'shark',noun:'shark',name:'the shark',...ORCA,says:'Shark says',tail:'a shark tail',sounds:['Swish!','Chomp chomp!'],eat:'Chomp! Yummy fish!',clean:'So clean and shiny!',
  move:SHARK_MOVE,model:'assets/whiteshark.glb?v=105',loader:'rigged',length:2.4,mouth:[.81,.09],rig:{swim:'Shark Rig|swimming_skeletal.3',head:'Head.5_02',body:'Spine2.14_00',jaw:'Jaw.6_03',jawSign:1,jawOpen:.8,lips:['Center_upper_Lip.10_07','R_upper_Lip.9_06','L_upper_Lip.11_08','Upper_Teeth.12_09'],lipOpen:.3,hide:['Object_19','Object_20','Object_24','Object_22','Object_26']},
  pic:'assets/home/shark-v105.png',shut:'assets/home/shark-shut-v105.png',open:'assets/home/shark-open-v105.png',
  credit:{title:'Realistic Shark',by:'MotionStreamStudios',url:'https://skfb.ly/psNP6',changed:'made lighter (fewer triangles; the separate eye and teeth pieces are left out), with tricks and things to wear added'}}
];
const DEFAULT='shark';   // v110: the sea collection starts with the great white
const ALIAS={orca2:'orca'};       // the big orca (v103–v104) was retired in v105; Jonah keeps an orca
const ids=LIST.map(b=>b.id),real=id=>ALIAS[id]||id;
const chosen=id=>ids.includes(real(id));
function get(id){return LIST.find(b=>b.id===real(id))||LIST.find(b=>b.id===DEFAULT);}
/* A shop item or focus treat as this buddy shows it. */
function look(b,item){const l=item&&b.look[item.id];return l?{...item,...l}:item;}
/* Spoken when the chooser opens: "The fox, the orca, the hammerhead, or the shark?" */
function choices(){const n=LIST.map(b=>b.name);return n.slice(0,-1).join(', ')+', or '+n[n.length-1];}
return {LIST,DEFAULT,ids,chosen,get,look,choices};
});
