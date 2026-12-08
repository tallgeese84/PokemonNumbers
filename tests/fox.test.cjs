// Jonah's buddy (fox or orca): growth comes only from learning; the shop can never put him in debt.
const {test}=require('node:test'),assert=require('node:assert/strict'),X=require('../fox-core.js'),B=require('../buddies.js');
const fs=require('node:fs'),path=require('node:path');
const glb=url=>{const buf=fs.readFileSync(path.join(__dirname,'..',url.split('?')[0]));assert.equal(buf.toString('ascii',0,4),'glTF');return JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)));};
test('milestones (tricks) grow from 1 to 9 with reading routes and Gym badges, never shrink and finish when both paths are done',()=>{
 let last=1;for(let p=0;p<=X.MAX_POINTS;p++){const t=X.tails(p);assert.ok(t>=last&&t<=9);last=t;}
 assert.equal(X.tails(0),1);assert.equal(X.tails(X.points(18,8)),9);assert.equal(X.tails(X.points(18,7)),8);
 assert.equal(X.points(30,20),X.MAX_POINTS);assert.equal(X.nextTail(X.MAX_POINTS),null);assert.deepEqual(X.nextTail(0),{at:2,need:2,tail:2});
 for(const b of B.LIST){assert.equal(b.tricks.length,X.TRICK_COUNT);assert.equal(X.tricks(0,b.tricks).length,1);assert.equal(X.tricks(X.MAX_POINTS,b.tricks).length,9);}
});
test('treats and toys spend leaves, things to wear are kept and toggled free, and nothing is bought without enough leaves',()=>{
 let s={...X.freshState(),earned:25};
 assert.equal(X.buy(s,'scarf').ok,false);assert.equal(X.buy(s,'scarf').need,95);
 let r=X.buy(s,'fish');assert.ok(r.ok);s=r.state;assert.equal(X.balance(s),5);assert.equal(s.fed,1);
 s={...s,earned:200};r=X.buy(s,'scarf');s=r.state;assert.deepEqual(s.owned,['scarf']);assert.equal(s.wearing,'scarf');
 const spent=s.spent;r=X.buy(s,'scarf');assert.ok(r.free);assert.equal(r.state.spent,spent);assert.equal(r.state.wearing,null);
});
test('fox state merges across tablets without losing leaves, purchases or seen tails',()=>{
 const a={earned:100,spent:40,owned:['bell'],wearing:'bell',tailsSeen:3,at:5},b={earned:120,spent:30,owned:['hat'],wearing:'hat',tailsSeen:2,at:9,name:'Kit'};
 const m=X.mergeState(a,{...b,animal:'fox'});assert.equal(m.animal,'fox');assert.equal(X.mergeState({...a,animal:'orca2'},{earned:1}).animal,'orca2','an older tablet without a choice keeps it');assert.equal(m.earned,120);assert.equal(m.spent,40);assert.deepEqual(m.owned.sort(),['bell','hat']);assert.equal(m.wearing,'hat');assert.equal(m.tailsSeen,3);assert.equal(m.name,'Kit');
});
test('every buddy\'s tricks, shop actions, nap and idle are animations its model actually has',()=>{
 const rigged=fs.readFileSync(path.join(__dirname,'../rigged-model.js'),'utf8'),made=[...rigged.matchAll(/(Buddy_[A-Za-z]+):\[/g)].map(m=>m[1]).concat(['Buddy_Idle','Buddy_Swim']);
 for(const b of B.LIST){const g=glb(b.model);let names=g.animations.map(a=>a.name);
  if(b.loader==='rigged'){assert.ok(names.includes(b.rig.swim),b.id+' keeps its own swim');const nodes=g.nodes.map(n=>n.name);
   for(const k of ['head','jaw','body'])assert.ok(nodes.includes(b.rig[k]),b.id+' bone '+b.rig[k]);for(const h of b.rig.hide||[])assert.ok(nodes.includes(h),b.id+' piece '+h);names=made;}
  for(const t of b.tricks)assert.ok(names.includes(t.clip),b.id+' '+t.clip);
  for(const c of Object.values(b.clips))assert.ok(names.includes(c),b.id+' '+c);
  assert.equal(new Set(b.tricks.map(t=>t.clip)).size,9,b.id);
  if(b.loader==='sea'){assert.ok(names.some(n=>/_Idle$/.test(n)),'the sea loader finds the idle by its name');
   const bones=g.nodes.map(n=>n.name);for(const x of ['Head','Body'])assert.ok(bones.includes(x),x);
   assert.ok(g.meshes.some(m=>m.primitives.some(p=>p.targets&&p.targets.length)),'mouth can open');
   const chomp=g.animations.find(a=>a.name===b.clips.treat);assert.ok(chomp.channels.some(c=>c.target.path==='weights'),'eating a treat opens the jaw');}
 }
});
test('pet care: needs drift only to a cosy floor, away time is a nap, and care is free',()=>{
 const day='2026-12-07',h=3600000;let p=X.petFresh(0);
 const far=X.petAdvance(p,h*24*40,day);for(const k of X.NEEDS)assert.ok(far.needs[k]>=X.FLOOR[k],k+' never below its floor');
 assert.equal(far.needs.energy,100,'a long time away is a long nap');assert.ok(['cosy','content'].includes(X.mood(far)));
 assert.ok(X.wish(far),'one gentle wish');assert.equal(typeof X.wish(far),'string');
 let r=X.petAct(far,'feed',{now:h*24*40,day});assert.ok(r.ok&&r.done&&r.stamp);assert.equal(r.pet.routine.done[0],'meal');
 r=X.petAct(r.pet,'feed',{now:h*24*40,day});r=X.petAct(r.pet,'feed',{now:h*24*40,day});assert.equal(r.ok,false);assert.equal(r.why,'full');
 let q=r.pet;for(let i=0;i<8;i++)q=X.petAct(q,'bath',{now:h*24*40,day,amount:1}).pet;assert.equal(q.needs.clean,100);assert.ok(q.routine.done.includes('bath'));
 for(let i=0;i<8;i++)q=X.petAct(q,'play',{now:h*24*40,day,amount:1}).pet;assert.equal(q.needs.fun,100);assert.ok(q.routine.done.includes('play'));
 for(let i=0;i<10;i++)q=X.petAct(q,'pet',{now:h*24*40,day}).pet;assert.ok(q.routine.done.includes('cuddle'));
 assert.equal(X.petAdvance(q,h*24*41,'2026-12-08').routine.done.length,0,'a fresh set of stamps each day, nothing lost');
 assert.equal(X.petAdvance(q,h*24*41,'2026-12-08').bond,q.bond,'friendship never goes down');
 let tired=X.petValidate({needs:{energy:20}},0);assert.equal(tired.needs.energy,X.FLOOR.energy,'even energy has a floor');
 let b=X.petFresh(0);for(let i=0;i<200;i++)b=X.petAct(b,'treat',{now:0,day,cost:30}).pet;assert.equal(b.bond,X.BOND_PER_DAY,'friendship grows at most 12 a day');
});
test('days of finished learning are kept from both tablets, and surprises already shown are never shown twice',()=>{
 const m=X.mergeState({goalDays:['2026-12-07'],shown:1,at:1},{goalDays:['2026-12-06','2026-12-07'],shown:2,at:2});
 assert.deepEqual(m.goalDays,['2026-12-06','2026-12-07']);assert.equal(m.shown,2);assert.deepEqual(X.freshState().goalDays,[]);
});
test('pet care merges across tablets: newest needs, friendship and today\'s stamps kept',()=>{
 const a={...X.petFresh(10),bond:9,routine:{day:'d',done:['meal']},needs:{tummy:90,energy:80,clean:60,fun:60,love:60}};
 const b={...X.petFresh(20),bond:4,routine:{day:'d',done:['bath']},needs:{tummy:50,energy:90,clean:95,fun:60,love:60}};
 const m=X.petMerge(a,b);assert.equal(m.bond,9);assert.equal(m.needs.clean,95);assert.deepEqual(m.routine.done.sort(),['bath','meal']);
 assert.equal(X.mergeState({pet:a,at:1},{pet:b,at:2}).pet.bond,9);assert.equal(X.mergeState({},{}).pet,null);
});
test('each orca says where hats and collars go, and its teeth, tongue and cheeks open with the jaw',()=>{
 for(const b of B.LIST.filter(x=>x.loader==='sea')){const g=glb(b.model),A=g.asset.extras.anchors;
  assert.equal(A.headTop.length,3);assert.ok(A.headTop[1]>0.05,'on top of the head');assert.ok(A.collar.rx>0.1&&A.collar.ry>0.1);
  const body=g.meshes.find(m=>m.name==='BuddyBody');assert.ok(body.primitives.length>=5,'skin, mouth, tongue, cheeks and teeth');
  assert.ok(body.primitives.every(p=>p.targets&&p.targets.length===1),'every part follows the one jaw');
  for(const m of ['Teeth','Mouth','Eye'])assert.ok(g.materials.some(x=>x.name===m),m);
  assert.match(g.asset.copyright,new RegExp(b.credit.by),'the creator is credited inside the file');}
});
test('choosing a buddy: four animals with their pictures, words and credits; no choice yet means the great white by default',()=>{
 assert.deepEqual(B.ids,['fox','orca','hammerhead','shark']);assert.equal(B.get('orca2').id,'orca','the retired big orca becomes the orca');assert.equal(B.chosen('orca2'),true);assert.equal(B.chosen(''),false);assert.equal(B.chosen('dragon'),false);
 assert.equal(B.get('').id,B.DEFAULT);assert.equal(B.get('fox').noun,'fox');assert.equal(B.choices(),'the fox, the orca, the hammerhead, or the shark');assert.equal(B.get('hammerhead').credit.license,'CC BY-NC 4.0');
 for(const b of B.LIST){for(const f of [b.pic,b.shut,b.open])assert.ok(fs.existsSync(path.join(__dirname,'..',f)),f);
  assert.ok(b.credit.url.startsWith('https://')&&b.credit.by);assert.ok(['forest','sea'].includes(b.world));assert.ok(b.sounds.length&&b.slow&&b.says&&b.go&&b.going);}
 assert.deepEqual(B.look(B.get('fox'),{id:'berries',emoji:'🦐',label:'Shrimp'}).label,'Berries');assert.equal(B.look(B.get('orca'),X.BY.onigiri).label,'Squid');
 assert.equal(B.look(B.get('fox'),{id:'fish',emoji:'🐟',label:'Fish'}).label,'Fish','fish is a treat for everyone');
 assert.equal(X.freshState().animal,'');
});
test('3D safety switch: backgrounding is not a crash, two crashes in a row make a picture day, and 3D is tried again the next day',()=>{
 const vm=require('node:vm'),src=fs.readFileSync(path.join(__dirname,'../buddy-stage.js'),'utf8');
 const el=()=>new Proxy({style:{},classList:{add(){},remove(){},toggle(){}},dataset:{}},{get:(o,k)=>k in o?o[k]:()=>el()});
 function open(store,hidden=false){
  const L={};const doc={hidden,createElement:el,addEventListener:(t,f)=>(L['d'+t]=f),body:el(),querySelector:()=>null};
  const win={addEventListener:(t,f)=>(L['w'+t]=f),devicePixelRatio:2};
  const ls={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}};
  const ctx=vm.createContext({window:win,document:doc,localStorage:ls,performance:{now:()=>0},matchMedia:()=>({matches:false}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout,Math,JSON,Date,Object,Array});
  vm.runInContext(src,ctx);const s=ctx.createBuddyStage({buddy:()=>({world:'sea',move:{}}),growth:()=>0,wearing:()=>'',on(){}});return {s,L,doc};}
 const K='pokemath_fox_3d_guard_v2',g=st=>JSON.parse(st[K]);
 let st={pokemath_fox_3d_guard_v1:JSON.stringify({state:'picture',at:Date.now()})};
 assert.equal(open(st).s.failed,false,'the old stuck marker is ignored');assert.equal(st.pokemath_fox_3d_guard_v1,undefined);
 st={[K]:JSON.stringify({state:'starting',strikes:0,at:1})};assert.equal(open(st).s.failed,false,'one crash: 3D is tried again');assert.equal(g(st).strikes,1);
 st={[K]:JSON.stringify({state:'starting',strikes:1,at:1})};let o=open(st);assert.equal(o.s.failed,true,'two in a row: a picture');assert.equal(o.s.why,'crash');assert.equal(g(st).state,'picture');
 st={[K]:JSON.stringify({state:'picture',why:'crash',at:Date.now()-2*3600e3})};assert.equal(open(st).s.failed,true,'still the same day');
 st={[K]:JSON.stringify({state:'picture',why:'crash',at:Date.now()-21*3600e3})};assert.equal(open(st).s.failed,false,'the next day 3D is tried again');assert.equal(g(st).strikes,1);
 st={[K]:JSON.stringify({state:'starting',strikes:0,at:1})};o=open(st);st[K]=JSON.stringify({state:'starting',strikes:1,at:2});o.doc.hidden=true;o.L.dvisibilitychange();
 assert.equal(g(st).state,'ok','going to the background is not a crash');
 const code=src.split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');assert.match(code,/root\.scale\.setScalar\(s\)/,'he grows as Jonah learns (not commented out)');
 assert.doesNotMatch(src,/webglcontextlost',e=>\{e\.preventDefault\(\);fail\(/,'graphics taken back is not a picture day');
});
test('sea collection: starts with the great white, buys with shells (asking twice is the screen’s job), never twice or into debt, all swim in the tank',()=>{
 const SEA=require('../sea-friends.js');
 assert.equal(SEA.FRIENDS[0].id,'shark');assert.deepEqual(SEA.have(X.freshState()),['shark']);
 const prices=SEA.FRIENDS.map(f=>f.price);assert.deepEqual(prices,[...prices].sort((a,b)=>a-b),'cheapest first');
 for(const id of ['hammerhead','orca','humpback','dolphin','clownfish'])assert.ok(SEA.get(id),id);
 assert.equal(SEA.FRIENDS.length,19);
 let s={...X.freshState(),earned:100};
 assert.deepEqual(SEA.buy(s,'dolphin'),{ok:false,reason:'shells',need:100});
 let r=SEA.buy(s,'clownfish');assert.ok(r.ok);s=r.state;assert.equal(SEA.balance(s),60);assert.deepEqual(SEA.buy(s,'clownfish'),{ok:false,reason:'owned'});
 assert.deepEqual(SEA.tank(s,'shark'),['clownfish']);
 s.earned+=2000;for(const id of ['koi','salmon','seahorse','octopus','dolphin','stingray'])s=SEA.buy(s,id).state;
 assert.equal(SEA.tank(s,'shark').length,6,'six at a time');assert.equal(SEA.tank(s,'shark')[0],'stingray','newest first');
 assert.ok(!SEA.tank(s,'shark').includes('clownfish'));s=SEA.call(s,'clownfish');assert.equal(SEA.tank(s,'shark')[0],'clownfish','tapped comes back');
 assert.ok(SEA.canBuddy(s,'fox')&&SEA.canBuddy(s,'shark')&&!SEA.canBuddy(s,'hammerhead')&&!SEA.canBuddy(s,'dolphin'));
 s=SEA.buy(s,'hammerhead').state;assert.ok(SEA.canBuddy(s,'hammerhead'));assert.ok(SEA.tank(s,'shark').includes('hammerhead'));assert.ok(!SEA.tank(s,'hammerhead').includes('hammerhead'),'the buddy is not his own friend');
 const h=SEA.buy({...X.freshState(),earned:300},'hammerhead').state;assert.deepEqual(SEA.tank(h,'hammerhead'),['shark'],'the great white swims along when another buddy is chosen');
 const m=X.mergeState({...s,have:['koi'],at:1},{have:['dolphin'],tank:['dolphin'],at:2});assert.deepEqual(m.have.sort(),['dolphin','koi']);assert.deepEqual(m.tank,['dolphin']);
 for(const f of SEA.FRIENDS.filter(x=>x.model)){const g=glb(f.model);assert.match(g.asset.copyright,/The WarVet/);assert.ok(g.meshes[0].primitives[0].attributes.COLOR_0!==undefined,f.id+' is painted');
  assert.ok(['fish','whale','flap','jelly','arms','walk','horse'].includes(f.mode));assert.ok(['mid','deep','low','floor','drift','plants'].includes(f.zone));}
});
