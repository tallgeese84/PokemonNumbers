/* Learning path. The journal, the app and the daily report replay the same evidence. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./learning-core.js'),require('./solo-lessons.js'),require('./workbook-core.js'));
 else root.PokeStages=factory(root.PokeLearning,root.PokeSolo,root.SharkBooks);
})(typeof globalThis!=='undefined'?globalThis:this,function(C,Solo,Books){
 'use strict';
 const subjects={english:'English',maths:'Maths'};
 const plan={maths:['Maths',20],reading:['Reading & stories',4],words:['Word skills',3],writing:['Writing & spelling',2],sounds:['Letters & sounds',1]};
 const focus={sub:5,add:5,count:4,take:3,time:3};
 const tracks={english:[],maths:[]}, skills={}, alphabet={};
 const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>i+a);
 const words=s=>s.split(' ');
 const oral=(key,prompt,face,model,extra={})=>({key:String(key),prompt,face,model,adult:true,...extra});
 const choice=(key,prompt,face,answer,options,model,extra={})=>({key:String(key),prompt,face,answer:String(answer),options:options.map(String),model,...extra});
 const stage=(subject,title)=>{
  const level=tracks[subject].length+1,group={subject,title,level,skills:[]};
  tracks[subject].push(group);
  // Exact targets need two days each. For variable tasks, require a small set
  // of distinct successful examples on each of two days.
  return (id,title,bucket,cards,sample=0)=>{
   const skill={id,title,bucket,subject,level,cards,sample};
   group.skills.push(skill);skills[id]=skill;
  };
 };
 function letters(add,set,index){
  const ids=['names'+index,'sounds'+index];
  const glyphs=[...set];for(const g of glyphs)alphabet[g]=ids;
  add(ids[0],'Letter names · '+set.toUpperCase(),'sounds',
   ['lower','upper'].flatMap(form=>glyphs.map(g=>oral(g+':'+form,'Name this letter.',form==='lower'?g:g.toUpperCase(),
    'The letter '+g.toUpperCase()+'.',{letter:g,letterCase:form,letterSkill:'name'}))));
  add(ids[1],'Letter sounds · '+set.toUpperCase(),'sounds',
   glyphs.map(g=>oral(g,'Say the sound.',g==='q'?'qu':g,'Listen, then try the sound.',{letter:g,letterCase:'lower',letterSkill:'sound',modelParts:[g==='q'?'qu':g]})));
 }
 function readList(text,prompt='Read this word aloud.'){
  return words(text).map(w=>oral(w,prompt,w,w,{word:w}));
 }
 const dictation=(items,what)=>items.map(x=>oral(x,'Listen, then write the '+what+'.','',String(x),{
  listen:'Write the '+what+', '+String(x)+'.',write:true,dictate:true}));
 const soundParts=w=>[...w].map(g=>g==='c'?'k':g);
 const spoken=(key,prompt,listen,model,extra={})=>oral(key,prompt,'',model,{listen,...extra});
 const e1=stage('english','First sounds');
 letters(e1,'satpin',1);
 e1('rhymes','Hear rhymes','words',[
  ['cat','hat','cup'],['sun','run','sit'],['fog','log','fit'],['pen','pan','hen'],
  ['fish','fan','dish'],['bed','bee','red'],['top','hop','tap'],['cake','coat','snake']
 ].map(([w,a,b],i)=>{
  const answer=[0,1,2,6].includes(i)?a:b;
  return spoken(w,'Which word rhymes?','Which word rhymes with '+w+'? '+a+', or '+b+'?',w+' and '+answer+' rhyme.');
 }),3);
 e1('blend','Blend three sounds','words',words('sat pin tap nap pat sip sit pan').map(w=>
  oral(w,'Listen to the sounds. Say the word.','',w,{parts:soundParts(w),word:w})),3);
 e1('name','Write my name','writing',[oral('first','Write your name from memory.','','Jonah',{write:true})]);
 const listenStories=[
  ['A bird sat on a gate. It flew to a tree.','Where did the bird go?','To a tree.'],
  ['Sam had a red ball. He gave it to Kim.','Who got the ball?','Kim.'],
  ['A dog was cold. Dad put a coat on it.','Why did the dog need a coat?','It was cold.'],
  ['Mia lost a sock. She found it in her bag.','Where was the sock?','In her bag.'],
  ['Ben was thirsty. He drank some water.','What did Ben drink?','Water.'],
  ['It began to rain. Pam put up her umbrella.','Why did Pam use an umbrella?','To stay dry in the rain.']
 ];
 e1('listen','Listen to a story','reading',listenStories.map(([story,q,a],i)=>spoken(i,'Listen, then answer.',story+' '+q,a)),2);
 const e2=stage('english','Sounds into words');
 letters(e2,'mdgocke',2);
 for(const end of ['first','last']){
  e2(end,'Say the '+end+' sound','words',words('dog map tin pet cat sun mop pin').map(w=>{
   const g=soundParts(w).at(end==='first'?0:-1);
   return spoken(w,'Say the '+end+' sound.','What is the '+end+' sound in '+w+'?',w+' · '+g,{modelParts:[g]});
  }),3);
 }
 e2('readCvc','Read short words','reading',readList('cat mat pet pig pen tin pot kid cot net dig mop'),3);
 e2('writeLetters','Write letters I hear','writing',dictation([...('satpinmdgocke')].map(x=>x.toUpperCase()),'letter'),3);
 e2('speak','Speak in sentences','reading',[
  ['What do you like to eat?','I like to eat rice.'],['What do you do at the park?','I play on the swings.'],
  ['What can you see near you?','I can see a lamp.'],['What do you do in the morning?','I brush my teeth.'],
  ['What do you like to play?','I like to play tag.'],['What do you wear when it rains?','I wear a coat.']
 ].map(([q,a],i)=>spoken(i,'Answer in a whole sentence.',q,'For example: '+a)),2);
 const e3=stage('english','Read and spell');
 letters(e3,'urhbfl',3);
 e3('segment','Say every sound','words',words('mud hat leg fin bus pot cup red').map(w=>
  spoken(w,'Say all three sounds in order.','Tell me each sound in '+w+'.',soundParts(w).join(' · '),{modelParts:soundParts(w)})),3);
 e3('makeRhyme','Make a rhyme','words',[['hat','bat'],['top','hop'],['bug','rug'],['hen','pen'],['sit','fit'],['sun','fun']].map(([w,a])=>
  spoken(w,'Think of a rhyme.','What rhymes with '+w+'?','For example: '+a+'.')),2);
 e3('common','Read everyday words','reading',readList('the is my you I a and to'));
 e3('phrases','Read short phrases','reading',['a big red bus','my pet cat','in the mud','a hot cup','the little hen','a soft rug'].map(w=>
  oral(w,'Read the words together.',w,w)),2);
 e3('spell','Spell a word I hear','writing',dictation(words('sun hen hat bus log pig mud run lip mop'),'word'),3);
 e3('directions','Follow two steps','reading',[
  'Touch your nose, then clap twice.','Wave, then tap your knee.','Clap once, then touch your head.',
  'Point up, then close your eyes.','Touch your ear, then wave.','Put your hands together, then smile.'
 ].map((q,i)=>spoken(i,'Listen and do both steps.',q,q)),2);
 const e4=stage('english','Stories and sentences');
 letters(e4,'jvwyxqz',4);
 // New combinations, including made-up names, keep print decoding distinct
 // from recognising a word the device has just spoken.
 e4('decode','Sound out new words','words',
  readList('jam vet zip win yak fog bun jet wax van jog web rib tub cot pad den hum fin lap',
   'Sound it out, then read the word.'),4);
 e4('newWords','Read made-up names','words',words('lat pem zib vog nup zam teg mip fom lub').map(w=>
  oral(w,'Read this made-up name.',w,soundParts(w).join(' · '),{modelParts:soundParts(w)})),2);
 e4('common2','More everyday words','reading',readList('he she we was in on said are it can'));
 e4('sentences','Read a sentence','reading',[
  'The cat sat on the mat.','I can hop on one leg.','My dog can run.','We had a big red bag.',
  'She is in the sun.','The wet pup ran to me.','I can see the van.','He has a pet hen.'
 ].map(s=>oral(s,'Read the sentence aloud.',s,s)),3);
 const books=[
  ['The cat sat on the mat. The dog ran to the cat. The cat ran away.','Who ran to the cat?','The dog.'],
  ['Pam had a red cap. The wind blew it off. Dad got it back.','Who got the cap back?','Dad.'],
  ['A pup ran in the mud. It got wet. Sam put it in the tub.','Why did Sam put the pup in the tub?','It was muddy.'],
  ['A hen sat on an egg. A crack ran up the egg. A chick came out.','What came out of the egg?','A chick.'],
  ['Ben got on a bus. He sat by Mum. They went to the park.','Where did they go?','To the park.'],
  ['A bug sat on a log. A frog saw it. The bug flew off.','What did the bug do last?','It flew away.']
 ];
 e4('books','Read and retell','reading',books.map(([s,q,a],i)=>
  oral(i,'Read it. Then tell what happened in order.',s,s+' '+q+' '+a,{retell:q,criteria:'Listen for accurate reading, a beginning, middle and end, and an answer to the question.'})),1);
 e4('explain','Give a reason','reading',[
  ['Why do we wash our hands?','We wash them to get rid of germs.'],['Why do we wear shoes?','They protect our feet.'],
  ['Why do we water plants?','They need water to grow.'],['Why do we turn on a lamp?','We need light to see.']
 ].map(([q,a],i)=>spoken(i,'Explain your answer.',q,'For example: '+a)),1);
 e4('compose','Write a sentence','writing',[
  ['a pet','My pup is big.'],['a game','I like to run.'],['food','I like jam.'],['your family','I love my dad.'],
  ['the weather','It is hot.'],['a colour','My bag is red.']
 ].map(([topic,a],i)=>oral(i,'Write a sentence about '+topic+'.','','For example: '+a,
  {write:true,criteria:'Look for a complete idea and spaces. Accept plausible sound spellings.'})),1);
 const maths=(n,title)=>{const add=stage('maths',title);return (id,label,cards,count)=>add(id,label,'maths',cards,count);};
 const count=n=>[oral(n,'Count aloud from 1 to '+n+'.','1 → '+n,'Start with 1, 2, 3. Keep going to '+n+'.')];
 const numerals=list=>list.map(n=>oral(n,'What number is this?',String(n),'The number '+n+'.'));
 const compare=pairs=>pairs.map(([a,b],i)=>{
  const dir=i%2?'smaller':'larger',ans=i%2?Math.min(a,b):Math.max(a,b);
  return choice(a+':'+b,'Tap the '+dir+' number.','',ans,[a,b],ans+' is '+dir+'.');
 });
 function patterns(types){
  return types.flatMap(type=>[[1,2,3],[5,7,9],[4,8,6]].map((nums,i)=>{
   const all=[...(type+type+type)].map(ch=>nums['ABC'.indexOf(ch)]);
   const at=type.length*2-(i%2),seq=all.slice(0,at);
   return choice(type+i,'What comes next?',seq.join('  ')+'  ?' ,all[at],nums,
    'Repeat '+all.slice(0,type.length).join(', ')+'. Next is '+all[at]+'.',{pattern:true});
  }));
 }
 const m1=maths(1,'Know my numbers');
 m1('count30','Count aloud to 30',count(30));
 m1('read20','Read 0 to 20',numerals(range(0,20)));
 m1('write10','Write 0 to 10',dictation(range(0,10),'number'));
 m1('compare10','Compare to 10',compare([[2,7],[4,1],[9,6],[5,8],[0,3],[10,9],[7,5],[3,6]]),3);
 m1('patternAB','Repeating pairs',patterns(['AB']),2);
 const facts={};
 function equations(add,n){
  const numbers=range(0,n),totals=n===5?range(2,5):range(6,10);
  const eq=(key,text,ans,hint,model)=>choice(key,'Find the missing number.',text,ans,numbers,model,{hint,equation:true});
  add('bonds'+n,'Ways to make '+n,range(0,Math.floor(n/2)).map(a=>
   eq(a,a+' + ? = '+n,n-a,'Count up from '+a+' to '+n+'.',a+' + '+(n-a)+' = '+n)));
  for(const kind of ['add','sub']){
   const plus=kind==='add',id=kind+n;
   const cards=totals.flatMap(t=>range(1,t-1).map(b=>{
    const a=plus?t-b:t,ans=plus?t:t-b,key=a+':'+b,sign=plus?' + ':' − ';
    facts[kind+':'+key]=id;
    return eq(key,a+sign+b+' = ?',ans,plus?'Start at '+Math.max(a,b)+'. Count on '+Math.min(a,b)+'.':
      b<=3?'Start at '+a+'. Count back '+b+'.':'Count up from '+b+' to '+a+'. '+b+' + ? = '+a+'.',
     plus?a+' + '+b+' = '+ans:b<=3?
      'Count back from '+a+': '+range(1,b).map(i=>a-i).join(', ')+'. So '+a+' − '+b+' = '+ans+'.':
      b+' + '+ans+' = '+a+'. So '+a+' − '+b+' = '+ans+'.');
   }));
   add(id,(plus?'Add':'Subtract')+' within '+n,cards,4);
  }
  add('missing'+n,n===5?'Missing addend':'Missing subtraction part',totals.flatMap(t=>range(1,t-1).map(a=>{
   const plus=n===5,face=plus?a+' + ? = '+t:t+' − ? = '+a;
   return eq(t+':'+a,face,t-a,plus?t+' − '+a+' = ?':a+' + ? = '+t,face.replace('?',String(t-a)));
  })),3);
  const stories=[
   [2,1,'Ben has A pens. He gets B more. How many pens now?',true],
   [5,2,'I have A pears. I eat B. How many are left?',false],
   [3,2,'There are A ducks. B more come. How many ducks now?',true],
   [4,1,'You have A books. You give one away. How many are left?',false],
   [2,2,'Mum has A red bags and B blue bags. How many bags in all?',true],
   [5,3,'A birds sit in a tree. B fly away. How many stay?',false],
   [1,3,'I have A coin. I find B more. How many coins now?',true],
   [3,2,'There are A cups. I put B away. How many remain?',false]
  ];
  add('stories'+n,'Listen and solve to '+n,stories.map(([a,b,text,plus],i)=>{
   if(n===10)a+=5;
   const answer=plus?a+b:a-b;
   const listen=text.replace(/\bA\b/g,String(a)).replace(/\bB\b/g,String(b)).replace('6 coin.','6 coins.');
   return choice(i,'Listen, then tap the answer.','',answer,numbers,a+(plus?' + ':' − ')+b+' = '+answer,
    {listen,hint:plus?'Put the two parts together.':'Take away from the starting number.',story:true});
  }),3);
 }
 equations(maths(2,'Put together and take away'),5);
 const m3=maths(3,'Bigger numbers');
 m3('count100','Count aloud to 100',count(100));
 m3('read100','Read numbers to 100',numerals(range(21,100)),6);
 m3('write20','Write 11 to 20',dictation(range(11,20),'number'));
 m3('compare20','Compare to 20',compare([[11,13],[20,12],[19,14],[12,16],[18,9],[17,11],[13,15],[10,20]]),3);
 m3('patternABC','Three-part patterns',patterns(['ABC','AAB','ABB','AABB']),4);
 equations(maths(4,'Solve within ten'),10);

 Solo.register(skills);
 Object.assign(skills,Books.lessons);

 // The broad count-to-30 check includes 1–20. A child can have passed it
 // without ever crossing a ten. Give each daily band its own evidence.
 const bands=[[21,30],[31,50],[51,100]];
 for(const [lo,hi] of bands){
  const id='next'+hi,source=skills[lo===21?'solo_count30':'solo_count100'];
  const cards=source.cards.filter(c=>+c.answer>=lo&&+c.answer<=hi);
  skills[id]={id,subject:'maths',bucket:'maths',title:'Count · '+lo+'–'+hi,level:source.level,cards,sample:4};
 }
 const lanes={sub:['sub5','sub10'],add:['add5','add10'],count:bands.map(([,hi])=>'next'+hi)};
 const laneOf=Object.fromEntries(Object.entries(lanes).flatMap(([name,ids])=>ids.map(id=>[id,name])));

 // Only transfer work that really asked the same question. No tracing,
 // listening-only exposure, multiple-choice reading or pictorial arithmetic.
 function evidence(q){
  if(q.section==='goals'&&q.goalVersion===1)return [q.skill,q.goalItem];
  if(q.section==='read'&&q.letterRecallVersion===1&&alphabet[q.letter]&&
    (q.kind==='letterModel'||(q.kind==='adultLetterRecall'&&q.observer==='grown-up'))){
   // A model has no case: demonstrating A also primes a.
   if(q.letterSkill==='name')return [alphabet[q.letter][0],q.letter+':'+(q.kind==='letterModel'?'lower':q.letterCase)];
   if(q.letterSkill==='sound')return [alphabet[q.letter][1],q.letter];
  }
  if(['sub','add'].includes(q.section)&&q.format==='result'&&q.support==='numbers'&&!q.manual&&!q.teach&&!q.echo){
   const key=q.a+':'+q.b,id=facts[q.section+':'+key];
   if(id)return [id,key];
  }
 }
 function bucket(q){
  if(q.section==='goals')return skills[q.skill]?.bucket;
  if(q.section==='read'){
   // Checking in with a grown-up is not another practice question.
   if(q.kind==='adultStageEnd'||q.kind==='adultPracticeMore')return;
   if(q.dailyStage)return ({sounds:'sounds',words:'words',writing:'writing',story:'reading'})[q.dailyStage]||'reading';
   if(q.letterRecallVersion||/letter|hunt|sound|buddy/i.test(q.kind))return 'sounds';
   if(/write|spell|trac/i.test(q.kind))return 'writing';
   if(/blend|rhyme|first|middle|last|segment/i.test(q.kind))return 'words';
   return 'reading';
  }
  if(['foundation','add','sub','count','abacus','trace','line','path','tower','hide','zap'].includes(q.section))return 'maths';
 }
 // Both the home recommendation and the in-lesson clock use the same
 // active question records. No wall-clock timer or second set of saved totals.
 const areas=Object.keys(plan);
 const targets=Object.fromEntries(areas.map(id=>[id,plan[id][1]*60000]));
 const mathsTarget=targets.maths,englishTarget=areas.reduce((n,id)=>id==='maths'?n:n+targets[id],0);
 const total=englishTarget+mathsTarget;
 const activeToday=(q,day)=>(q?.activeByDay?(q.activeByDay[day]||0):q?.day===day?(q.activeMs||0):0)
  +(q?.feedbackByDay?.[day]||0);
 function practiceTime(sessions,day){
  const time=Object.fromEntries(areas.map(k=>[k,0]));
  let priorEnglish=0;
  for(const s of C.studySessions(sessions)){
   for(const q of Object.values(s.questions||{})){
    const ms=activeToday(q,day);
    if(!Number.isFinite(ms)||ms<=0)continue;
    const area=bucket(q);
    if(area)time[area]+=ms;
    if(area&&area!=='maths'&&s.build<124)priorEnglish+=ms;
   }
  }
  // Do not take away time on a day already past the new English cap.
  if(priorEnglish>englishTarget)time.previousSplit=true;
  return time;
 }
 function dailyProgress(time){
  // The four English goals guide the mix. Extra reading still advances
  // English, but can never pay down the maths goal (and vice versa).
  const englishLimit=time.previousSplit?20*60000:englishTarget,mathsLimit=total-englishLimit;
  const english=Math.min(englishLimit,areas.reduce((n,id)=>id==='maths'?n:n+(time[id]||0),0));
  const maths=Math.min(mathsLimit,time.maths||0),ms=english+maths;
  return {english,englishTarget:englishLimit,maths,mathsTarget:mathsLimit,ms,total,remaining:total-ms};
 }
 const stamp=(t,fallback)=>Number.isFinite(t)?C.dayKey(t):fallback;
 const pick=(skill,key)=>skill.cards.find(c=>c.key===key);
 function status(sessions={},day=C.dayKey(Date.now())){
  const time=practiceTime(sessions,day),events={},cleared={},seen={},models=new Set();
  let soloCount=0;
  const laneTime={sub:0,add:0,count:0,take:0,time:0},bookTime={take:0,calendar:0,dial:0,write:0},rounds={};
  for(const s of Object.values(sessions)){
   const saved=s.learningState?.goals?.state;
   if(saved?.version!==1)continue;
   for(const [id,when] of Object.entries(saved.cleared||{})){
    if(skills[id]&&typeof when==='string'&&when<=day&&(!cleared[id]||cleared[id]>when))cleared[id]=when;
   }
  }
  const guidedSubjects=new Set();
  const history=C.allQuestions(sessions);
  for(const q of history){
   if(q.soloVersion===1&&q.section==='goals'&&q.completedAt&&!q.teach&&(q.responses?.at(-1)?.day||stamp(q.completedAt,q.day))===day){
    soloCount++;
    if(q.dailyRound&&skills[q.skill])guidedSubjects.add(skills[q.skill].subject);
   }
   const ref=evidence(q);
   if(!ref)continue;
   const [id,key]=ref,card=skills[id]?.cards&&pick(skills[id],key);
   if(!card)continue;
   const lesson=Books.lessons[id],lane=laneOf[id]||(lesson?.subject==='maths'?lesson.book:null);
   if(lesson&&!q.teach)bookTime[lesson.group]+=activeToday(q,day);
   if(lane&&!q.teach)laneTime[lane]+=activeToday(q,day);
   const first=q.responses?.[0],at=Math.min(first?.at??Infinity,q.helps?.[0]?.at??Infinity);
   const model=q.kind==='letterModel';
   if(!first&&!q.helped&&!model)continue;
   const event=at===first?.at?first:q.helps?.[0];
   const date=event?.day||stamp(at,stamp(q.completedAt,q.day));
   if(!date||date>day)continue;
   const ok=!model&&C.independent(q)&&(card.adult?q.observer==='grown-up'&&q.adultOutcome==='independent':
    (q.observer!=='grown-up'&&String(q.expected)===card.answer&&String(first?.value)===card.answer));
   if(!lesson&&date===day&&q.dailyRound&&!q.teach)(rounds[skills[id].bucket]||=new Set()).add(q.dailyRound);
   const entry={key,date,at:Number.isFinite(at)?at:q.startedAt,ok,letter:card.letter,model:model||q.helped};
   (events[id]||=[]).push(entry);
   // Daily and map versions ask the same next-number question. Share an
   // actual attempt, never a clearance or the time spent on it.
   if(lane==='count')(events[+key<=30?'solo_count30':'solo_count100']||=[]).push(entry);
   if((id==='solo_count30'||id==='solo_count100')&&+key>20){
    const band=bands.find(([,hi])=>+key<=hi);
    (events['next'+band[1]]||=[]).push(entry);
   }
  }
  const result={};
  for(const skill of Object.values(skills)){
   const {id,cards,sample}=skill,attempts=(events[id]||[]).sort((a,b)=>a.at-b.at);
   const byDay={},byItem={},today={},last={},earned=new Set();
   for(const e of attempts){
    const {key,date,letter}=e,token=[id,key,date].join('|'),lesson=id+':'+letter+':'+date;
    if(date===day)today[key]=true;
    last[key]=e.at;
    const shown=letter&&models.has(lesson);
    if(letter&&e.model)models.add(lesson);
    if(seen[token])continue;
    seen[token]=true;
    if(!e.ok||shown){
     if(sample&&!earned.has(date))byDay[date]=[];
     continue;
    }
    (byItem[key]||=[]).push(date);
    if(!earned.has(date)){
     (byDay[date]||=[]).push(key);
     if(sample&&byDay[date].length>=sample)earned.add(date);
    }
   }
   const wins=[...earned].sort();
   const required=cards.length;
   let done=0,half=0,when;
   if(sample){
    done=Math.min(2,wins.length);
    half=byDay[day]?.length||0;
    when=wins[1];
   }else{
    const second=cards.map(c=>byItem[c.key]?.[1]).filter(Boolean);
    done=second.length;
    half=cards.filter(c=>byItem[c.key]?.length===1).length;
    if(done===required)when=second.sort().at(-1);
   }
   if(when&&(!cleared[id]||when<cleared[id]))cleared[id]=when;
   const clear=!!cleared[id],ready=cards.filter(c=>!today[c.key]&&
    (sample?!wins.includes(day):!(byItem[c.key]?.length>=2))&&!models.has(id+':'+c.letter+':'+day));
   const waiting=!clear&&(sample?ready.length<Math.max(1,sample-half):!ready.length);
   const label=clear?'Cleared':sample?
    (wins.includes(day)?'Day 1 done · check again tomorrow':half+' / '+sample+' today · day '+(done+1)+' of 2'):
    done+' / '+required+' cleared'+(half?' · '+half+' to recheck':'');
   const progress=clear?1:sample?(done+(wins.includes(day)?0:half/sample))/2:(done+half/2)/required;
   result[id]={...skill,clear,waiting,label,progress,ready,last,byItem,need:sample?Math.max(0,sample-half):ready.length};
  }
  const paths={};
  for(const [subject,groups] of Object.entries(tracks)){
   let current=null;
   const list=groups.map(g=>{
    // A completed observed check still opens the path. Never save a
    // recognition pass under the ID for speaking, recall or handwriting.
    const items=g.skills.map(s=>{
     const observed=result[s.id];
     if(!s.solo)return observed;
     const solo=result[s.solo];
     if(!observed.clear||solo.clear)return solo;
     return {...solo,clear:true,progress:1,label:'Cleared together',via:observed.id};
    }),n=items.filter(s=>s.clear).length;
    const locked=!!current,complete=!locked&&n===items.length;
    const row={...g,items,locked,complete,n,progress:locked?0:items.reduce((v,x)=>v+x.progress,0)/items.length};
    if(!complete&&!locked)current=row;
    return row;
   });
   paths[subject]={list,current:current||list.at(-1),complete:!current};
  }
  return {day,paths,skills:result,cleared,time,soloCount,guidedSubjects,laneTime,bookTime,rounds};
 }
 function recommend(state,subject,bucket){
  const path=state.paths[subject];
  const eligible=path.list.filter(s=>!s.locked).reverse().flatMap(s=>s.items).filter(s=>!bucket||s.bucket===bucket);
  const pool=eligible.filter(s=>!s.clear&&!s.waiting);
  if(!pool.length)pool.push(...eligible.filter(s=>!s.clear));
  // Rotate skills even after today's first attempts are used up.
  const recent=s=>Math.max(0,...Object.values(s.last));
  return (pool.length?pool:eligible).sort((a,b)=>recent(a)-recent(b))[0];
 }
 function mathsFocus(state){
  return Object.keys(focus).map(name=>{
   if(Books.books[name])return {skill:Books.pick(state,name),ms:state.laneTime[name],minutes:focus[name]};
   const steps=lanes[name].map(id=>state.skills[id]);
   return {skill:steps.find(s=>!s.clear)||steps.at(-1),ms:state.laneTime[name],minutes:focus[name]};
  });
 }
 function dailyMaths(state){
  return mathsFocus(state).sort((a,b)=>a.ms/a.minutes-b.ms/b.minutes)[0].skill;
 }
 const stretch={
  reading:['solo_readCvc','solo_speak','solo_phrases','solo_sentences','solo_books'],
  words:['solo_first','solo_last','solo_segment','solo_decode','solo_newWords'],
  writing:['solo_spell','solo_compose']
 };
 function dailyEnglish(state,bucket){
  if(bucket==='frames')return Books.pick(state,'write');
  const standard=recommend(state,'english',bucket);
  if(!stretch[bucket])return standard;
  const candidates=stretch[bucket].map(id=>state.skills[id]);
  // Alternate a short stretch with unfinished work on the open path.
  // Neither the invitation nor an assisted answer earns a pass.
  const n=state.rounds[bucket]?.size||0;
  if(n%2&&!standard.clear&&!standard.waiting)return standard;
  const open=candidates.filter(s=>!s.clear);
  return open[0]||candidates.at(-1);
 }
 // Use the same plan on Start, after each short round, and on reopening.
 // Balance time across the two subjects, then across English areas.
 function todayPlan(state){
  const progress={...dailyProgress(state.time),day:state.day};
  if(!progress.remaining)return {...progress,kind:'done'};
  const maths=progress.maths/progress.mathsTarget<=progress.english/progress.englishTarget;
  // Picture sentences share the reading goal. Choose the least-filled
  // part of it without creating a second source of time credit.
  const frames=state.bookTime.write;
  const load={reading:(state.time.reading-frames)/(targets.reading/2),frames:frames/(targets.reading/2),
   words:state.time.words/targets.words,writing:state.time.writing/targets.writing,sounds:state.time.sounds/targets.sounds};
  const id=Object.keys(load).sort((a,b)=>load[a]-load[b])[0];
  const skill=maths?dailyMaths(state):dailyEnglish(state,id);
  return {...progress,kind:'skill',skill};
 }
 // Offer a short workbook turn at a guided round boundary, then again
 // after ten and twenty active maths/English minutes. This never adds time.
 function workbookRound(state,completed){
  const p=dailyProgress(state.time);
  if(!p.remaining||!state.guidedSubjects.has('maths')||!state.guidedSubjects.has('english'))return null;
  const size=3,number=1+Math.floor(completed/size);
  if(number>3||p.ms<(number-1)*600000)return null;
  return {day:state.day,number,size,end:number*size};
 }
 function round(s,rand=Math.random){
  const practice=s.clear||s.waiting;
  const pool=practice?s.cards:s.ready;
  const sorted=pool.map(c=>({card:c,last:s.last[c.key]||0,r:rand()}))
   .sort((a,b)=>a.last-b.last||a.r-b.r);
  // Include a tens boundary early, then cycle through the rest of the band.
  if(laneOf[s.id]==='count'){
   const edge=sorted.findIndex(x=>!x.last&&Number(x.card.answer)%10===0);
   if(edge>0)sorted.unshift(...sorted.splice(edge,1));
  }
  // Mix reading and setting a clock in every full round.
  if(s.group==='dial'&&sorted.some(x=>x.card.clock.mode==='set')){
   const mix=[];
   for(const mode of ['read','words','set']){
    const index=sorted.findIndex(x=>x.card.clock.mode===mode);
    if(index>=0)mix.push(...sorted.splice(index,1));
   }
   sorted.unshift(...mix);
  }
  const size=s.book==='write'?2:s.book?3:4;
  return {practice,cards:sorted.slice(0,practice?size:Math.min(size,s.need)).map(x=>x.card)};
 }
 function meta(s,c){
  return {section:'goals',goalVersion:1,goalItem:c.key,skill:s.id,level:s.level,range:s.level,
   item:s.id+':'+c.key,support:c.adult?'observed':'independent',
   kind:'stageCheck',task:c.listen||c.face||c.prompt,...(s.book?{workbook:s.book,topic:s.group}:{}),...(c.adult?{observer:'grown-up',format:c.write?'writing':'oral'}:
     {soloVersion:1,expected:c.answer,format:c.keypad?'digits':c.tiles?'sequence':c.pictures?'picture':c.equation?'equation':'choice'})};
 }
 function report(sessions,day){
  const state=status(sessions,day);
  const lines=['Learning path · '+day,'Solo checks measure recognition, sequencing and answers. Speaking and free writing are observed separately.',
   Object.entries(plan).map(([id,[label,min]])=>label+' '+(state.time[id]/60000).toFixed(1)+'/'+min+' min').join(' · ')];
  for(const {skill,ms} of mathsFocus(state)){
   lines.push('Daily maths · '+skill.title+': '+skill.label+' · '+(ms/60000).toFixed(1)+' min in this area');
  }
  for(const [book,{name}] of Object.entries(Books.books)){
   for(const {current,group} of Books.tracks(state,book)){
    lines.push(name+' · '+current.title+': '+current.label+' · '+(state.bookTime[group]/60000).toFixed(1)+' min');
   }
  }
  for(const [id,path] of Object.entries(state.paths)){
   const s=path.current;
   lines.push(subjects[id]+' · '+(path.complete?'All four stages cleared':'Stage '+s.level+' of 4 · '+s.title));
   for(const item of s.items){
    lines.push('  '+item.title+': '+item.label+(item.waiting&&!item.clear&&!item.label.includes('tomorrow')?' · check tomorrow':''));
    if(item.observed)lines.push('    Optional observation · '+state.skills[item.observed].title+': '+state.skills[item.observed].label);
   }
   if(!path.complete){
    const next=recommend(state,id);
    lines.push('  Next: '+(next.waiting?'recheck tomorrow — ':'')+next.title);
   }
  }
  return lines.join('\n');
 }
 return {subjects,plan,tracks,skills,status,mathsFocus,recommend,bucket,activeToday,practiceTime,dailyProgress,todayPlan,workbookRound,round,meta,report};
});
