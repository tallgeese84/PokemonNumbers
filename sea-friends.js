/* Jonah's sea collection (v110): he starts with the great white and buys more sea friends with the shells his learning
   earns. Everything he owns swims in Buddy's tank (up to six at a time, the newest first). The great white, the hammerhead
   and the orca can also be his buddy once he has them. Pure data and rules; no screen code.
   Models of the small friends: "Animals Of The Sea" by The WarVet (CC BY 4.0), turned, recoloured and simplified. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PokeSea=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const V='?v=110';
/* mode: how its body moves (fish wave side to side, whales up and down, rays flap, jellies pulse, arms ripple, walkers
   bob, the seahorse sways). zone: where in the tank it likes to be. size: its length (or height) in the tank. */
const S=(id,name,price,size,mode,zone,speed)=>({id,name,price,size,mode,zone,speed,model:'assets/sea/'+id+'.glb'+V,pic:'assets/sea/'+id+'.png'});
const FRIENDS=[
 {id:'shark',name:'great white shark',price:0,size:2.0,buddy:true,pic:'assets/home/shark-v105.png'},
 S('clownfish','clownfish',40,.42,'fish','mid',.55),
 S('seahorse','seahorse',50,.5,'horse','plants',.18),
 S('angelfish','angelfish',60,.42,'fish','mid',.45),
 S('hermitcrab','hermit crab',60,.4,'walk','floor',.22),
 S('jellyfish','jellyfish',70,.62,'jelly','drift',.16),
 S('koi','koi',80,.7,'fish','mid',.5),
 S('salmon','salmon',80,.8,'fish','mid',.6),
 S('mantisshrimp','mantis shrimp',90,.45,'walk','floor',.3),
 S('flapjack','flapjack octopus',100,.45,'arms','floor',.15),
 S('anglerfish','anglerfish',110,.55,'fish','deep',.3),
 S('bigjelly','big jellyfish',120,.9,'jelly','drift',.12),
 S('octopus','octopus',130,.8,'arms','floor',.2),
 S('seaturtle','sea turtle',150,1.05,'flap','mid',.38),
 S('stingray','stingray',160,1.15,'flap','low',.42),
 S('dolphin','dolphin',200,1.6,'whale','mid',.85),
 {id:'hammerhead',name:'hammerhead shark',price:250,size:2.0,buddy:true,pic:'assets/home/hammerhead-v105.png'},
 {id:'orca',name:'orca',price:280,size:1.9,buddy:true,pic:'assets/home/orca-v103.png'},
 S('humpback','humpback whale',300,2.5,'whale','mid',.6)
];
const BY=Object.fromEntries(FRIENDS.map(f=>[f.id,f]));
const START=['shark'],TANK_MAX=6;
const get=id=>BY[id]||null;
const have=s=>{const h=(s&&Array.isArray(s.have)?s.have:[]).filter(id=>BY[id]);return [...new Set([...START,...h])];};
const owns=(s,id)=>have(s).includes(id);
const balance=s=>Math.max(0,((s&&s.earned)||0)-((s&&s.spent)||0));
/* Buying never goes into debt and never buys twice. A new friend swims straight into the tank. */
function buy(s,id){const f=BY[id];if(!f)return {ok:false,reason:'unknown'};
 if(owns(s,id))return {ok:false,reason:'owned'};
 if(balance(s)<f.price)return {ok:false,reason:'shells',need:f.price-balance(s)};
 return {ok:true,state:{...s,spent:(s.spent||0)+f.price,have:[...have(s),id],tank:[id,...(s.tank||[]).filter(x=>x!==id)].slice(0,12)}};}
/* Tapping a friend he owns brings it to the front of the tank list. */
const call=(s,id)=>owns(s,id)?{...s,tank:[id,...(s.tank||[]).filter(x=>x!==id)].slice(0,12)}:s;
/* Who swims in the tank now: the newest he bought or tapped first, then the rest he owns; never the buddy himself. */
function tank(s,buddyId){const h=have(s),order=[...(s.tank||[]).filter(id=>h.includes(id)),...h.slice().reverse()];
 return [...new Set(order)].filter(id=>id!==buddyId).slice(0,TANK_MAX);}
/* Which animals can be his buddy: the fox always, the sea buddies once he has them. */
const BUDDIES=['fox','shark','hammerhead','orca'];
const canBuddy=(s,id)=>id==='fox'||(BY[id]&&BY[id].buddy&&owns(s,id));
const next=s=>FRIENDS.find(f=>!owns(s,f.id))||null;   // the cheapest one still to collect
return {FRIENDS,BY,START,TANK_MAX,BUDDIES,get,have,owns,balance,buy,call,tank,canBuddy,next};
});
