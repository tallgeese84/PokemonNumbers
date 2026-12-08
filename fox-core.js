/* Jonah's buddy (a fox or an orca, his choice: buddies.js) and his pet. Growth comes only from learning: nine
   milestones each teach him a trick. His care (below) is free, and he is never hungry, sad or in need.
   Pure rules here; the screens are fox-ui.js and buddy-stage.js. Saved progress, shells and things to wear belong
   to Jonah, not to one animal. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PokeFox=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAX_POINTS=34;              // 18 reading routes + 2 per maths Gym badge (8 Gyms)
/* Points at which milestones 2…9 are reached (milestone 1 is free): roughly even through both paths. */
const TAIL_AT=[0,2,6,10,14,18,23,28,34];
function points(routesPassed,gymBadges){return Math.max(0,Math.min(MAX_POINTS,(routesPassed|0)+2*(gymBadges|0)));}
function tails(p){let t=0;for(const at of TAIL_AT)if(p>=at)t++;return Math.max(1,t);}
function nextTail(p){const n=TAIL_AT.find(at=>at>p);return n===undefined?null:{at:n,need:n-p,tail:tails(p)+1};}
/* 0 = cub … 1 = grown: body size follows learning progress, tails follow milestones. */
const growth=p=>Math.min(1,p/MAX_POINTS);
const SHOP=[
 {id:'berries',kind:'treat',emoji:'🦐',cost:10,label:'Shrimp'},
 {id:'onigiri',kind:'treat',emoji:'🦑',cost:15,label:'Squid'},
 {id:'fish',kind:'treat',emoji:'🐟',cost:20,label:'Fish'},
 {id:'cake',kind:'treat',emoji:'🍰',cost:30,label:'Cake'},
 {id:'bubbles',kind:'toy',emoji:'🫧',cost:50,label:'Bubbles'},
 {id:'scarf',kind:'wear',emoji:'🧣',cost:120,label:'Scarf'},
 {id:'bell',kind:'wear',emoji:'🔔',cost:160,label:'Bell'},
 {id:'crown',kind:'wear',emoji:'🌸',cost:220,label:'Flower crown'},
 {id:'hat',kind:'wear',emoji:'🎩',cost:300,label:'Top hat'}
];
const BY=Object.fromEntries(SHOP.map(x=>[x.id,x]));
function freshState(){return {v:1,earned:0,spent:0,owned:[],wearing:null,name:'',animal:'',tailsSeen:1,fed:0,played:0,pet:null,goalDays:[],askedDay:'',shown:0,have:[],tank:[]};}
const balance=s=>Math.max(0,(s.earned||0)-(s.spent||0));
/* Treats and toys are used straight away; things to wear are kept. Never fails silently into debt. */
function buy(s,id){const it=BY[id];if(!it)return {ok:false,reason:'unknown'};
 if(it.kind==='wear'&&s.owned.includes(id))return {ok:true,state:{...s,wearing:s.wearing===id?null:id},free:true};
 if(balance(s)<it.cost)return {ok:false,reason:'leaves',need:it.cost-balance(s)};
 const n={...s,spent:(s.spent||0)+it.cost,owned:it.kind==='wear'?[...s.owned,id]:s.owned.slice()};
 if(it.kind==='wear')n.wearing=id;if(it.kind==='treat')n.fed=(s.fed||0)+1;if(it.kind==='toy')n.played=(s.played||0)+1;
 return {ok:true,state:n};}
function mergeState(a,b){a={...freshState(),...(a||{})};b={...freshState(),...(b||{})};
 const newer=(a.at||0)>=(b.at||0)?a:b;
 return {v:1,earned:Math.max(a.earned,b.earned),spent:Math.max(a.spent,b.spent),owned:[...new Set([...a.owned,...b.owned])],wearing:newer.wearing,name:newer.name||a.name||b.name,animal:newer.animal||a.animal||b.animal||'',
  tailsSeen:Math.max(a.tailsSeen,b.tailsSeen),fed:Math.max(a.fed,b.fed),played:Math.max(a.played,b.played),pet:a.pet||b.pet?petMerge(a.pet,b.pet):null,goalDays:[...new Set([...(a.goalDays||[]),...(b.goalDays||[])])].sort().slice(-400),askedDay:newer.askedDay||'',shown:Math.max(a.shown||0,b.shown||0),
  have:[...new Set([...(a.have||[]),...(b.have||[])])],tank:(newer.tank||[]).slice(0,12),seaHint:newer.seaHint||'',at:Math.max(a.at||0,b.at||0)};}   // v110: sea friends he owns are kept from both tablets
/* One trick per milestone; each buddy brings his own nine (buddies.js), learned in order. */
const TRICK_COUNT=9;
const tricks=(p,list)=>(list||[]).slice(0,tails(p));
/* ---------- Buddy is Jonah's pet (like Mochi, Euna's cat): five cosy needs, free basic care ----------
   Needs drift down only to a comfortable floor, so Buddy is at worst "cosy", never hungry, sad, dirty or lonely.
   Time away is a nap (energy comes back). Feeding, a bath, play, a nap and cuddles are always free; shells or
   leaves from learning buy extra treats, toys and things to wear. Friendship (bond) only grows, up to a daily cap. */
const NEEDS=['tummy','energy','clean','fun','love'];
const DRIFT={tummy:-6,energy:+18,clean:-3,fun:-6,love:-5};          // per hour while time passes
const FLOOR={tummy:45,energy:45,clean:50,fun:45,love:50};
const ROUTINE=['meal','bath','play','cuddle'];                       // today's care stamps; a new set each day, no penalty
const BOND_PER_DAY=12;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),num=(x,d=0)=>Number.isFinite(+x)?+x:d;
function petFresh(now=0){return {needs:{tummy:70,energy:85,clean:80,fun:65,love:70},at:now,bond:0,bondDay:'',bondToday:0,routine:{day:'',done:[]},counts:{meals:0,baths:0,plays:0,naps:0,cuddles:0,treats:0}};}
function petValidate(raw,now=0){
 const p=petFresh(now);if(!raw||typeof raw!=='object')return p;
 for(const k of NEEDS)p.needs[k]=clamp(num(raw.needs&&raw.needs[k],p.needs[k]),FLOOR[k],100);
 p.at=clamp(num(raw.at,now),0,Math.max(now,num(raw.at,now)));p.bond=Math.max(0,Math.floor(num(raw.bond)));
 p.bondDay=typeof raw.bondDay==='string'?raw.bondDay.slice(0,10):'';p.bondToday=clamp(Math.floor(num(raw.bondToday)),0,BOND_PER_DAY);
 p.routine={day:typeof (raw.routine&&raw.routine.day)==='string'?raw.routine.day.slice(0,10):'',done:[...new Set(((raw.routine&&raw.routine.done)||[]).filter(x=>ROUTINE.includes(x)))]};
 for(const k of Object.keys(p.counts))p.counts[k]=Math.max(0,Math.floor(num(raw.counts&&raw.counts[k])));
 return p;
}
/* Bring the needs up to `now`: away time drifts each need towards its floor (and energy recovers: he napped). */
function petAdvance(p,now,day){
 p=petValidate(p,now);const hours=clamp((now-p.at)/3600000,0,24*30);
 if(hours>0)for(const k of NEEDS){const v=p.needs[k]+DRIFT[k]*hours;p.needs[k]=clamp(DRIFT[k]<0?Math.max(Math.min(p.needs[k],FLOOR[k]),v):Math.min(100,v),FLOOR[k],100);}
 p.at=Math.max(p.at,now);
 if(day){if(p.bondDay!==day){p.bondDay=day;p.bondToday=0;}if(p.routine.day!==day)p.routine={day,done:[]};}
 return p;
}
const petScore=p=>NEEDS.reduce((s,k)=>s+p.needs[k],0)/NEEDS.length;
function mood(p){const s=petScore(p);return s>=88?'joy':s>=74?'happy':s>=60?'content':'cosy';}
/* The gentlest wish to show, or null: never more than one at a time, never an alarm. */
function wish(p){return NEEDS.filter(k=>p.needs[k]<66).sort((a,b)=>p.needs[a]-p.needs[b])[0]||null;}
function addBond(p,n){const add=Math.max(0,Math.min(n,BOND_PER_DAY-p.bondToday));p.bond+=add;p.bondToday+=add;return add;}
const stamp=(p,id)=>{if(p.routine.done.includes(id))return false;p.routine.done.push(id);return true;};
const raise=(p,k,n)=>{p.needs[k]=clamp(p.needs[k]+n,FLOOR[k],100);};
/* One act of care. `amount` (0…1) is for care that happens bit by bit: a bath scrub, a push of the ball, a moment of nap.
   Returns {pet, ok, why, done, stamp, bond}; the screen chooses the words. Nothing here can make Buddy unhappy. */
function petAct(p,action,{now=0,day='',amount=1,cost=0}={}){
 p=petAdvance(p,now,day);const r={ok:true,done:false,stamp:false,bond:0};amount=clamp(num(amount,1),0,1);
 if(action==='feed'){if(p.needs.tummy>=92)return {...r,pet:p,ok:false,why:'full'};
  const meaningful=p.needs.tummy<80;raise(p,'tummy',38);raise(p,'energy',4);p.counts.meals++;if(meaningful)r.bond=addBond(p,1);r.stamp=stamp(p,'meal');r.done=true;}
 else if(action==='treat'){raise(p,'tummy',10);raise(p,'love',14);raise(p,'fun',6);p.counts.treats++;r.bond=addBond(p,cost>=20?2:1);r.done=true;}
 else if(action==='bath'){const was=p.needs.clean;raise(p,'clean',amount*16);raise(p,'love',amount*3);
  if(was<100&&p.needs.clean>=100){p.counts.baths++;if(was<88)r.bond=addBond(p,1);r.stamp=stamp(p,'bath');r.done=true;}}
 else if(action==='play'){ raise(p,'fun',amount*12);p.needs.energy=clamp(p.needs.energy-amount*4,FLOOR.energy,100);
  if(p.needs.fun>=100&&!p.routine.done.includes('play')){p.counts.plays++;r.bond=addBond(p,1);r.stamp=stamp(p,'play');r.done=true;}}
 else if(action==='pet'){raise(p,'love',6);p.counts.cuddles++;if(p.counts.cuddles%5===0)r.bond=addBond(p,1);if(p.needs.love>=96){r.stamp=stamp(p,'cuddle');r.done=r.stamp;}}
 else if(action==='nap'){const was=p.needs.energy;raise(p,'energy',amount*10);if(was<100&&p.needs.energy>=100){p.counts.naps++;r.done=true;}}
 else return {...r,pet:p,ok:false,why:'unknown'};
 return {...r,pet:p};
}
/* Two tablets: the newest care wins; friendship and counts are never lost. */
function petMerge(a,b){
 if(!a||typeof a!=='object')return petValidate(b,num(b&&b.at));if(!b||typeof b!=='object')return petValidate(a,num(a&&a.at));
 const x=petValidate(a,Math.max(num(a&&a.at),num(b&&b.at))),y=petValidate(b,Math.max(num(a&&a.at),num(b&&b.at)));
 const out=petValidate(x.at>=y.at?x:y,Math.max(x.at,y.at));out.bond=Math.max(x.bond,y.bond);
 for(const k of Object.keys(out.counts))out.counts[k]=Math.max(x.counts[k],y.counts[k]);
 if(x.routine.day===y.routine.day)out.routine.done=[...new Set([...x.routine.done,...y.routine.done])];
 return out;
}
return {MAX_POINTS,TAIL_AT,TRICK_COUNT,tricks,points,tails,nextTail,growth,SHOP,BY,freshState,balance,buy,mergeState,NEEDS,DRIFT,FLOOR,ROUTINE,BOND_PER_DAY,petFresh,petValidate,petAdvance,petScore,mood,wish,petAct,petMerge};
});
