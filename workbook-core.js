/* Short independent lessons. Stable keys allow the journal to replay attempts
   with the same item even when the order of the buttons is shuffled. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.SharkBooks=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const books={
  take:{name:'Subtraction stories',subject:'maths',steps:[]},
  time:{name:'Time & calendar',subject:'maths',steps:[]},
  write:{name:'Build sentences',subject:'english',steps:[]}
 };
 const lessons={};
 const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
 function add(book,id,title,cards,group=book){
  const {steps,subject}=books[book];
  steps.push(id);
  lessons[id]={book,group,id,title,cards,sample:3,level:1,subject,bucket:subject==='maths'?'maths':'reading'};
 }
 const choice=(key,prompt,answer,options,extra={})=>({
  key:String(key),prompt,answer:String(answer),options:[...new Set([answer,...options].map(String))],
  visualCue:true,model:String(answer),...extra
 });
 function sequence(key,prompt,tiles,options,extra){
  return {key,prompt,tiles:tiles.map(String),options:options.map(String),
   answer:tiles.join(' '),visualCue:true,...extra};
 }
 // Each story has three decisions: whole, change and difference. Both
 // layouts show the same entries; no extra credit for reading a second row.
 const scenarios=[
  ['fish','fish','fish swim near a reef.','swim away.','are still near the reef?'],
  ['shell','shells','shells are on a towel.','are put in a bag.','are left on the towel?'],
  ['book','books','books are on a shelf.','are borrowed.','are still on the shelf?'],
  ['apple','apples','apples are in a basket.','are used for juice.','are left in the basket?'],
  ['duck','ducks','ducks are in a pond.','fly away.','are left in the pond?'],
  ['cup','cups','cups are on a tray.','are put on a table.','are left on the tray?'],
  ['boat','boats','boats are in the bay.','sail away.','are still in the bay?'],
  ['crab','crabs','crabs are on a rock.','jump into the sea.','are left on the rock?'],
  ['pen','pens','pens are in a box.','are handed out.','are left in the box?'],
  ['bird','birds','birds sit in a tree.','fly away.','are left in the tree?'],
  ['star','stars','stars are on a chart.','fall off.','are still on the chart?'],
  ['cake','cakes','cakes are on a plate.','are eaten.','are left on the plate?']
 ];
 const facts=[
  [[4,2],[5,3],[5,2],[6,4],[7,3],[7,5],[8,3],[8,6],[9,2],[9,5],[10,3],[10,6]],
  [[12,2],[13,3],[15,4],[16,5],[17,6],[18,12],[19,14],[20,10],[14,7],[12,5],[16,8],[20,13]],
  [[22,11],[23,13],[25,14],[26,12],[27,6],[28,16],[29,23],[30,10],[24,17],[22,5],[26,8],[30,13]],
  [[32,12],[33,21],[35,14],[36,15],[37,6],[38,27],[39,24],[40,20],[34,17],[32,5],[36,18],[40,13]],
  [[42,12],[43,31],[45,24],[46,15],[47,6],[48,26],[49,34],[50,30],[44,17],[42,5],[46,28],[50,13]]
 ];
 function takeCard(a,b,index){
  const [art,noun,first,away,left]=scenarios[index],d=a-b;
  const story=a+' '+first+' '+b+' '+away+' How many '+noun+' '+left;
  const text=a+' − '+b+' = '+d;
  const split=b%10&&(b%10>a%10)&&a>10;
  const hint=split?'First take away '+(b-b%10+a%10)+' to get to '+(a-b+b%10-a%10)+'. Then take away '+(b%10-a%10)+'.':
   b>=10?'Take away '+(b-b%10)+' first.'+(b%10?' Then take away '+b%10+'.':''):
   'Start at '+a+'. Count back '+b+'.';
  return sequence(a+'-'+b,'Build the subtraction.',[a,b,...String(d)],[...new Set([...range(0,9),a,b,a-1,a+1])],{
   keypad:true,storySum:true,a,b,art,noun,story,listen:story+' Tap the number you started with.',
   hint,model:a+' minus '+b+' equals '+d+'.',solution:text+' · '+d+' '+noun+' left'
  });
 }
 for(const [i,pairs] of facts.entries()){
  const n=(i+1)*10;
  add('take','take'+n,'Stories within '+n,pairs.map(([a,b],j)=>takeCard(a,b,j)));
 }
 // Calendar skills run alongside analogue clocks, so neither blocks the other.
 const days='Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ');
 const months='January February March April May June July August September October November December'.split(' ');
 const calendar=(key,face,answer,others,hint,extra={})=>choice(key,face,answer,others,{
  textRows:true,listen:face,hint,model:answer+'.',...extra
 });
 const parts=['morning','afternoon','evening','night'];
 const events=[
  ['The sun is rising. I am eating breakfast.',0,'sun'],
  ['It is just after lunch. The sun is high.',1,'picnic'],
  ['We watch the sunset before dinner.',2,'sunset'],
  ['It is dark. I see the moon and stars at bedtime.',3,'moon'],
  ['I get ready for school just after sunrise.',0,'bus'],
  ['It is two hours after noon. I read a book.',1,'book'],
  ['The sun is setting as we walk home.',2,'sunset'],
  ['It is midnight. I am asleep in bed.',3,'bed']
 ];
 const cycle=(arr,i)=>(arr[(i+arr.length)%arr.length]);
 add('time','dayParts','Parts of the day',events.map(([story,i,art],k)=>
  calendar(k,story+' What part of the day is it?',parts[i],parts,
   'Morning comes first, then afternoon, evening and night.',{art})),'calendar');
 function neighbours(list,isDay){
  return list.flatMap((name,i)=>[-1,1].map(step=>{
   const answer=cycle(list,i+step),before=step<0,when=before?'before':'after';
   const question=isDay?'Today is '+name+'. '+(before?'What day was yesterday?':'What day is tomorrow?'):
    'Which month comes just '+when+' '+name+'?';
   return calendar(name+step,question,answer,[name,cycle(list,i-step),cycle(list,i+2*step)],
    'Say these in order: '+[cycle(list,i-1),name,cycle(list,i+1)].join(', ')+'.',
    {model:answer+' comes '+when+' '+name+'.'});
  }));
 }
 const week=neighbours(days,true);
 for(const [i,activity] of ['swimming','reading','painting','football','music','cycling','dancing'].entries()){
  const schedule=[-1,0,1].map((d,j)=>[cycle(days,i+d),['snack',activity,'rest'][j]]);
  week.push(calendar('week'+i,'Which day is for '+activity+'?',days[i],schedule.map(r=>r[0]),
   'Find '+activity+'. Follow that row to its day.',{schedule}));
 }
 week.push(calendar('length','How many days are in a week?',7,[5,6],'Count from Monday through Sunday.'));
 add('time','daysWeek','Days of the week',week,'calendar');
 add('time','monthsYear','Months of the year',[
  ...neighbours(months,false),
  calendar('first','Which month starts the year?','January',['December','June'],'Think of New Year’s Day.'),
  calendar('last','Which month ends the year?','December',['January','November'],'Find the month just before January.'),
  calendar('length','How many months are in one year?',12,[7,10],'Count from January to December.')
 ],'calendar');
 // Minutes use a twelve-hour dial, with continuous hour-hand movement.
 const hour=h=>(h+11)%12+1;
 const digital=(h,m)=>hour(h)+':'+String(m).padStart(2,'0');
 const words=(h,m)=>m===0?hour(h)+' o’clock':m===15?'quarter past '+hour(h):
  m===30?'half past '+hour(h):m===45?'quarter to '+hour(h+1):
  m<30?m+' minutes past '+hour(h):60-m+' minutes to '+hour(h+1);
 function clockHint(h,m){
  const long='The long hand points to '+(m/5||12)+'. ';
  return long+(m===0?'It is exactly the hour on the short hand.':
   m===45?'One quarter left. Which hour comes next?':
   m===30?'Half past. Which hour did the short hand pass?':
   m===15?'A quarter past. Look at the short hand.':
   'Count by fives from 12. Use the hour the short hand has passed.');
 }
 function clockCard(h,m,mode){
  const time=digital(h,m),phrase=words(h,m),solution=time+' · '+phrase;
  const face=mode==='set'?'Set the clock to '+phrase+'.':mode==='words'?'Which words match?':'What time is it?';
  const key=mode+'-'+time;
  const common={clock:{h,m,mode},hint:clockHint(h,m),model:'It is '+phrase+'.',solution};
  if(mode==='set'){
   return sequence(key,face,[h,m/5||12],range(1,12),{...common,keypad:true,listen:face+' Tap the hour first.'});
  }
  const label=mode==='words'?words:digital;
  const alternatives=[label(hour(h+1),m),label(hour(h-1),m),label(h,(m+15)%60),label(h,(m+55)%60)];
  return choice(key,face,label(h,m),alternatives,{...common,listen:face,textRows:mode==='words'});
 }
 for(const [id,title,minutes] of [
  ['hours','O’clock',[0]],['halves','Half past',[30]],['past','Quarter past',[15]],
  ['to','Quarter to',[45]],['minutes','Count by fives',[5,10,20,25,35,40,50,55]]
 ]){
  const cards=minutes.flatMap(m=>range(1,12).flatMap(h=>
   ['read','words','set'].map(mode=>clockCard(h,m,mode))));
  add('time','clock_'+id,title,cards,'dial');
 }
 const routines=[
  [7,0,'I wake up in the morning.',false],[9,15,'Morning lessons start.',false],
  [11,30,'It is before lunch.',false],[12,0,'It is noon.',true],
  [3,45,'It is the afternoon.',true],[8,30,'I read before bed at night.',true],
  [12,0,'It is midnight.',false],[6,15,'Dinner is in the evening.',true],
  [10,5,'It is morning break.',false],[4,20,'I swim after school in the afternoon.',true]
 ];
 add('time','clock_am','A.M. or P.M.?',routines.map(([h,m,story,pm],i)=>{
  const t=digital(h,m),answer=t+(pm?' p.m.':' a.m.');
  return choice(i,story+' Which time is it?',answer,[t+' a.m.',t+' p.m.',digital(h+1,m)+(pm?' p.m.':' a.m.')],
   {clock:{h,m,mode:'read'},textRows:true,listen:story+' Choose the time, including A M or P M.',
    hint:'A M starts at midnight. P M starts at noon.',model:words(h,m)+(pm?' P M.':' A M.')});
 }),'dial');
 // The picture supplies the missing idea; the sentence supplies the grammar.
 // Underscores are real inline slots, never a spoken answer.
 const forms=[
  ['has','Has or have','Use has with he or she. Use have with I, we and they.',[
   ['She _ a _.','has','kite','have','drum'],
   ['I _ a _.','have','ball','has','tent'],
   ['He _ a _.','has','robot','have','car'],
   ['They _ two _.','have','books','has','kites','book',2],
   ['We _ three _.','have','cups','has','shells','cup',3],
   ['She _ two _.','has','pens','have','bells','pen',2],
   ['We have _ _.','two','hats','three','cats','hat',2],
   ['He has _ _.','three','coins','two','pens','coin',3]
  ]],
  ['this','This or these','This is for one. These are for more than one.',[
   ['_ is a _.','This','crab','These','snail'],
   ['_ are _.','These','ducks','This','cups','duck',2],
   ['_ is a _.','This','whale','These','frog'],
   ['_ are _.','These','cats','This','dogs','cat',3],
   ['_ is a _.','This','seal','These','bear'],
   ['_ are _.','These','birds','This','toads','bird',2],
   ['This is a _ _.','slow','snail','fast','jet','snail'],
   ['This is a _ _.','hot','sun','cold','moon','sun']
  ]],
  ['that','That or those','Use that for one thing far away, and those for more than one.',[
   ['_ is a _.','That','star','Those','moon'],
   ['_ are _.','Those','boats','That','buses','boat',2],
   ['_ is a _.','That','tent','Those','lamp'],
   ['_ are _.','Those','trees','That','houses','tree',3],
   ['_ is a _.','That','ship','Those','bike'],
   ['_ are _.','Those','clouds','That','stars','cloud',2],
   ['That is a _ _.','fast','jet','slow','snail','jet'],
   ['Those are _ _.','three','flags','two','trees','flag',3]
  ]],
  ['likes','Like or likes','He or she likes something. We, they and I like something.',[
   ['He _ to read _.','likes','books','like','kites','book',2],
   ['They _ to fly _.','like','kites','likes','books','kite',2],
   ['I _ to ride my _.','like','bike','likes','cup'],
   ['She _ to play the _.','likes','drum','like','bus'],
   ['We like to _ _.','read','books','eat','apples','book',2],
   ['You like to _ _.','eat','grapes','fly','kites','grapes']
  ]],
  ['wear','Wear or wears','Use wears for one person, and wear with they, we and I.',[
   ['Mia _ a _.','wears','coat','wear','cap'],
   ['We _ our _.','wear','boots','wears','hats','boot',2],
   ['Ben _ a _.','wears','shirt','wear','hat'],
   ['They _ their _.','wear','socks','wears','shirts','sock',2],
   ['I _ a _.','wear','cap','wears','coat'],
   ['She _ a _.','wears','hat','wear','boot']
  ]],
  ['eat','Eat or eats','Use eats with a single name. Use eat with two names or with I.',[
   ['Sam _ an _.','eats','apple','eat','orange'],
   ['Tom and Jo _ _.','eat','grapes','eats','eggs','grapes'],
   ['I _ a _.','eat','banana','eats','cake'],
   ['May _ an _.','eats','egg','eat','apple'],
   ['We _ some _.','eat','bread','eats','popcorn'],
   ['They _ two _.','eat','cakes','eats','pies','cake',2]
  ]],
  ['can','Can or can’t','Name the animal first. Then think about how it moves.',[
   ['A _ can _.','shark','swim','frog','hop'],
   ['A _ can _.','rabbit','hop','bird','fly'],
   ['A _ can _.','bee','fly','dog','bark'],
   ['A _ can’t _.','whale','fly','bird','swim'],
   ['A _ can’t _.','snail','bark','dog','crawl'],
   ['A _ can’t _.','cat','buzz','bee','jump'],
   ['A _ can _.','frog','jump','sheep','sing'],
   ['A _ can _.','dog','bark','cow','moo']
  ]],
  ['drive','Drive or drives','One driver drives. Two drivers drive.',[
   ['The driver _ a _.','drives','bus','drive','van'],
   ['The drivers _ two _.','drive','cars','drives','buses','car',2],
   ['Dad _ a _.','drives','van','drive','bus'],
   ['Mum and Dad _ two _.','drive','vans','drives','cars','van',2],
   ['I _ a _.','drive','car','drives','bus'],
   ['The captain _ a _.','drives','boat','drive','car']
  ]]
 ];
 for(const [id,title,hint,rows] of forms){
  add('write','pair_'+id,title,rows.map(([frame,a,b,x,y,art=id==='can'?a:b,count=1],i)=>{
   const solution=frame.replace('_',a).replace('_',b);
   const listen='Look at the picture. '+frame.replaceAll('_','blank')+' Pick the two missing words in order.';
   return sequence(id+i,'Fill in the two blanks.',[a,b],[a,b,x,y],{
    frame,art,count,sentence:true,listen,hint,solution,model:solution
   });
  }));
 }
 function tracks(state,book){
  const steps=books[book].steps.map(id=>state.skills[id]);
  const groups=[...new Set(steps.map(s=>s.group))];
  return groups.map(group=>{
   const items=steps.filter(s=>s.group===group);
   const current=items.find(s=>!s.clear)||items.at(-1);
   return {group,items,current,done:items.every(s=>s.clear)};
  });
 }
 function pick(state,book){
  const paths=tracks(state,book);
  if(book==='time')paths.reverse();
  const path=paths.sort((a,b)=>state.bookTime[a.group]-state.bookTime[b.group])[0];
  if(!path.done)return path.current;
  const latest=s=>Math.max(0,...Object.values(s.last));
  return path.items.sort((a,b)=>latest(a)-latest(b))[0];
 }
 return {books,lessons,tracks,pick,words,digital};
});
