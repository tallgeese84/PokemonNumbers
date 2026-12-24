/* Visuals for the same solo question and timer used by the stage map. */
const BookView=(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const safe=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const isSet=c=>c.clock?.mode==='set';
 function dial(h,m,setting=false){
  const point=(i,r)=>[120+r*Math.sin(i*Math.PI/30),120-r*Math.cos(i*Math.PI/30)];
  const text=Array.from({length:12},(_,i)=>{
   const [x,y]=point(i*5,89);
   return '<text x="'+x+'" y="'+(y+6)+'" text-anchor="middle">'+(i||12)+'</text>';
  }).join('');
  const ticks=Array.from({length:60},(_,i)=>{
   const [x,y]=point(i,i%5?107:102),[a,b]=point(i,111);
   return '<path stroke="'+(i%5?'#aac7de':'#457396')+'" stroke-width="'+(i%5?1.5:3)+'" d="M'+x+' '+y+'L'+a+' '+b+'"/>';
  }).join('');
  const hand=(len,width,angle,color,kind)=>'<path class="wb-'+kind+'" d="M120 126V'+(120-len)+'" stroke="'+color+
   '" stroke-width="'+width+'" stroke-linecap="round" transform="rotate('+angle+' 120 120)"/>';
  return '<svg class="wb-dial" viewBox="0 0 240 240" role="img" aria-label="Clock with a short blue hour hand and a long orange minute hand">'+
   '<circle cx="120" cy="120" r="116" fill="#fff" stroke="#276794" stroke-width="5"/>'+
   ticks+(setting?'':text)+(h?hand(53,8,h*30+(m||0)/2,'#1655a0','hour'):'')+
   (m!=null?hand(77,5,m*6,'#c35613','minute'):'')+
   '<circle cx="120" cy="120" r="6" fill="#143b64" stroke="white" stroke-width="2"/></svg>';
 }
 function activity(c){
  const slot=i=>'<span class="wb-blank" data-place="'+i+'"></span>';
  if(c.frame){
   const [first,middle,end]=c.frame.split('_');
   return '<div id="wbArt"></div><div class="wb-sentence">'+safe(first)+slot(0)+safe(middle)+slot(1)+safe(end)+'</div>';
  }
  if(c.storySum)return '<div class="wb-story">'+safe(c.story)+'</div>'+
   '<div class="wb-sum"><div>'+slot(0)+' − '+slot(1)+' = '+slot(2)+'</div>'+
   '<div class="wb-column" aria-hidden="true">'+slot(0)+'<div>− '+slot(1)+'</div>'+slot(2)+'</div></div>'+
   '<div id="wbCross" hidden></div>';
  if(c.clock&&!isSet(c))return dial(c.clock.h,c.clock.m);
  if(c.schedule)return '<div class="wb-week">'+c.schedule.map(([d,event])=>
   '<div><span>'+d+'</span><strong>'+event+'</strong></div>').join('')+'</div>';
  return c.art?'<div id="wbArt"></div>':'';
 }
 function instruction(c,n){
  if(c.storySum)return n===0?'How many at the start?':n===1?'How many go away?':
   n===2?'How many are left? Tap the digits.':'Tap the last digit.';
  if(isSet(c))return n===0?'Short hand · Tap the hour.':'Long hand · Tap the minute mark.';
  if(c.frame)return n===0?'Pick the first word.':'Pick the second word.';
  return '';
 }
 function update(c,picked){
  const n=picked.length,tip=instruction(c,n);
  $('wbStep').textContent=tip;
  if(c.frame||c.storySum){
   for(const el of document.querySelectorAll('#scr-stages [data-place]')){
    const pos=Number(el.dataset.place);
    const value=pos===2?picked.slice(2).join(''):picked[pos];
    el.textContent=value||'…';
    el.classList.toggle('wb-now',pos===Math.min(n,2));
    el.classList.toggle('wb-done',!!value);
   }
  }
  if(c.storySum){
   $('sgKeys').classList.toggle('wb-digits',n>1);
   const nums=choices(c,n);
   for(const el of $('sgKeys').children)el.hidden=!nums.includes(el.dataset.answer);
  }
  if(isSet(c)){
   $('wbFace').innerHTML=dial(Number(picked[0]),null,true);
   $('sgKeys').setAttribute('aria-label',tip);
  }
  return tip;
 }
 // Starting amounts are choices from the story. The difference has to
 // be entered by digit, including repeated digits such as 11.
 function choices(c,n){
  if(n>1)return Array.from({length:10},(_,k)=>String(k));
  const distractor=(c.a+c.b)%2?c.a+1:c.a-1;
  return [c.a,c.b,distractor].map(String);
 }
 function help(c,picked,live){
  if(!c.storySum)return;
  const box=$('wbCross');
  if(!box.hidden)return;
  box.hidden=false;
  const label=document.createElement('strong');
  box.append(label);
  const row=document.createElement('div');row.className='wb-dots';box.append(row);
  let left=c.b;
  const refresh=()=>{label.textContent=left?'Cross out '+left+' more.':'Now find how many are left.';};
  for(let i=0;i<c.a;i++){
   const dot=document.createElement('button');dot.type='button';
   dot.setAttribute('aria-label','Cross out counter '+(i+1));
   dot.onclick=()=>{
    if(!live()||dot.disabled||!left)return;
    dot.disabled=true;dot.textContent='×';left--;refresh();
   };
   row.append(dot);
  }
  refresh();
 }
 function hint(c,picked){
  if(c.storySum&&picked.length<2)return picked.length?'Find how many leave in the second sentence.':'Find the starting number in the first sentence.';
  if(isSet(c)&&!picked.length)return c.clock.m===45?'Quarter to means the hour just before the hour you hear.':'Start with the hour. Use the short hand.';
  return c.hint;
 }
 function setup(c){
  const keys=$('sgKeys'),art=$('wbArt');
  if(art)PokeReadingArt.paint(art,c.art,{count:c.count||1});
  if(isSet(c)){
   keys.className='wb-set';
   const face=document.createElement('div');face.id='wbFace';keys.before(face);
   const wrap=document.createElement('div');wrap.className='wb-clockbox';
   face.before(wrap);wrap.append(face,keys);
   for(const b of keys.children){
    const angle=Number(b.dataset.answer)*Math.PI/6;
    b.style.left=(50+39*Math.sin(angle))+'%';b.style.top=(50-39*Math.cos(angle))+'%';
   }
  }
  if(c.frame)keys.className='wb-words';
  if(c.storySum)keys.className='wb-numbers';
  if(c.clock&&!isSet(c)&&!c.textRows)keys.className='wb-times';
  update(c,[]);
 }
 function result(c){
  if(c.clock)return dial(c.clock.h,c.clock.m);
  if(c.frame)return '<div id="wbArt"></div>';
  return '';
 }
 return {setup,update,activity,help,hint,result,instruction};
})();
