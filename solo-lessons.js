/* The tablet can check recognition, choices and ordered tiles. Speaking and
   freehand writing live in the separate observed tasks, with their own IDs. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.PokeSolo=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const split=s=>s.split(' ');
 const nums=(from,to)=>Array.from({length:to-from+1},(_,i)=>String(from+i));
 const sounds=w=>[...w].map(g=>g==='c'?'k':g);
 const choose=(key,prompt,answer,options,extra={})=>({
  key:String(key),prompt,answer:String(answer),options:options.map(String),face:'',model:String(answer),...extra
 });
 const build=(key,prompt,tiles,extra={})=>{
  const answer=tiles.join(' ');
  return choose(key,prompt,answer,tiles,{tiles,model:answer,...extra});
 };
 // Vary the position AND the other options on each presentation. Never
 // offer the same sound twice (hard c / k), or repeat a choice.
 function choices(c,rand=Math.random){
  const mix=a=>{
   const out=[...a];
   for(let i=out.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));[out[i],out[j]]=[out[j],out[i]];
   }
   return out;
  };
  if(c.keypad||c.equation||c.story)return c.options;
  if(c.tiles){
   const tiles=mix(c.options);
   if(tiles.slice(0,c.tiles.length).join(' ')===c.answer)tiles.push(tiles.shift());
   return tiles;
  }
  const others=mix([...new Set(c.options)].filter(x=>x!==c.answer));
  return mix([c.answer,...others.slice(0,2)]);
 }
 function register(skills){
  // An alternative opens the same door, but it cannot award a pass on
  // its observed partner. Old clears and individual answers stay intact.
  function pair(id,title,cards,sample=0){
   const old=skills[id],solo='solo_'+id;
   old.solo=solo;
   skills[solo]={id:solo,subject:old.subject,bucket:old.bucket,level:old.level,title,cards,sample,observed:id};
  }
  const pool=(letters,g)=>[...letters].filter(x=>x===g||!('ck'.includes(x)&&'ck'.includes(g)));
  for(const [i,set] of ['satpin','mdgocke','urhbfl','jvwyxqz'].entries()){
   const n=i+1;
   pair('names'+n,'Find the letter',skills['names'+n].cards.map(c=>{
    const letters=c.letterCase==='upper'?set.toUpperCase():set;
    return choose(c.key,'Tap the letter you hear.',c.face,[...letters],{name:c.letter,letter:c.letter});
   }));
   pair('sounds'+n,'Find the sound',skills['sounds'+n].cards.map(c=>
    choose(c.key,'Which letter makes this sound?',c.face,pool(set,c.letter).map(x=>x==='q'?'qu':x),
     {parts:c.modelParts,letter:c.letter})));
  }
  const rhymes=[
   ['cat','hat','cup','dog'],['sun','run','sit','log'],['pen','hen','pan','pin'],
   ['fish','dish','fan','frog'],['bed','red','bee','leg'],['tap','map','top','dog'],
   ['cake','snake','coat','car'],['bug','rug','bird','bed'],['boat','coat','ball','cow'],
   ['goat','boat','gate','bee'],['fox','box','fish','dog'],['pin','tin','pen','pan']
  ];
  const rhymeCards=rows=>rows.map(([word,answer,...others])=>
   choose(word,'Which one rhymes?',answer,[answer,...others],{pictures:true,readOptions:true,
    listen:'What rhymes with '+word+'?',model:word+' and '+answer+' rhyme.'}));
  pair('rhymes','Find a rhyme',rhymeCards(rhymes.slice(0,8)),3);
  const small=split('pin tap nap sit pan tin pit');
  pair('blend','Blend the sounds',small.map(w=>choose(w,'Put the sounds together.',w,small,
   {parts:sounds(w),pictures:true,model:w})),3);
  const earlyWords=split('sat pin tap nap pat sit pan tin pit');
  pair('name','Build my name & words',[
   build('name','Build your name.',[...'Jonah'],{listen:'Tap the letters to spell your name, Jonah.',model:'Jonah',trace:'J'}),
   ...earlyWords.map(w=>choose(w,'Fill in the first letter.',w[0],[...'satpin'],
    {face:'_ '+w.slice(1),listen:'Which letter starts '+w+'?',model:w,trace:w[0]}))
  ],3);
  const stories=[
   ['A shark swam past a boat. It hid under a rock.','Where did the shark hide?','rock','boat','tree'],
   ['A bird sat on a gate. It flew to a tree.','Where did the bird go?','tree','gate','boat'],
   ['The little shark found a shell. He gave it to a crab.','Who got the shell?','crab','shark','fish'],
   ['Sam took a ball and a kite to the beach. The ball fell into the sea.','What fell into the sea?','ball','kite','boat'],
   ['A fish swam into a cave. A shark followed it.','Who went in first?','fish','shark','crab'],
   ['Ben put his hat in a box. He put his socks on the bed.','Where is his hat?','box','bed','gate'],
   ['A shark saw a whale. Then the shark saw a seal.','What did the shark see last?','seal','whale','fish'],
   ['A dog ran to a tree and dug up a bone.','What did the dog find?','bone','ball','sock'],
   ['The wind blew the red cap off the boat. A girl caught it.','What did the girl catch?','cap','fish','ball'],
   ['A crab left the rock and crawled into a shell.','Where is the crab now?','shell','rock','boat']
  ];
  const storiesFor=(rows,print)=>rows.map(([story,q,a,b,c],i)=>choose(i,print?q:'Listen to the story.',a,[a,b,c],
   {pictures:true,listen:print?'Read the story. '+q:story+' '+q,face:print?story:'',passage:print,model:story+' '+q+' '+a+'.'}));
  pair('listen','Story time',storiesFor(stories,false),3);
  for(const end of ['first','last']){
   const prompt='Tap the '+end+' sound.';
   pair(end,'Find the '+end+' sound',split('dog map tin pet cat sad mop pin sit mat top pen').map(w=>{
    const g=w.at(end==='first'?0:-1);
    return choose(w,prompt,g,pool('satpinmdgocke',g),{listen:'What is the '+end+' sound in '+w+'?',model:w,modelParts:sounds(w)});
   }),3);
  }
  const pictureWords=split('cat mat dog pig pen tin pot pin tap dig mop net');
  function readPictures(list){
   return list.map(w=>choose(w,'Read it. Tap the picture.',w,list,{pictures:true,face:w,model:w}));
  }
  pair('readCvc','Read and match',readPictures(pictureWords),3);
  const letters='satpinmdgocke';
  pair('writeLetters','Match big and small letters',[...letters].map(g=>
   choose(g,'Tap the little letter.',g,[...letters],{face:g.toUpperCase(),model:g.toUpperCase()+' and '+g,trace:g})),3);
  const sentences=['I like to eat rice','I can see a dog','I jump on my bed','I like my pet','I see a red bus','I can run','I can sit','I like the sun'];
  const order=items=>items.map(s=>build(s,'Build the sentence.',split(s),{listen:'Put the words in order. '+s+'.',model:s+'.',sentence:true}));
  pair('speak','Put words in order',order(sentences),2);
  const cvc=split('mud hat leg fin bus pot cup red hen run log pig lid hop bag hut');
  pair('segment','Hear and build',cvc.map(w=>build(w,'Build the word you hear.',[...w],{parts:sounds(w),model:w})),3);
  pair('makeRhyme','Match rhyming words',rhymeCards(rhymes.slice(4)),3);
  const hearWords=(id,title)=>{
   const pool=skills[id].cards.map(c=>c.face);
   pair(id,title,pool.map(w=>choose(w,'Tap the word you hear.',w,pool,{listen:'Find the word, '+(w==='a'?'ay':w)+'.'})));
  };
  hearWords('common','Find everyday words');
  const textMatch=(id,title)=>{
   const rows=skills[id].cards.map(c=>c.face);
   pair(id,title,rows.map(s=>choose(s,'Which one did you hear?',s,rows,{listen:s,textRows:true})),3);
  };
  textMatch('phrases','Match short phrases');
  const spells=split('sun hen hat bus log pig mud run lip mop sat tap dog net leg fin');
  pair('spell','Spell a word',spells.map(w=>build(w,'Spell the word.',[...w],{trace:w[0],listen:'Spell the word, '+w+'.',model:w})),3);
  const things=split('sun hat ball dog cup fish shark boat');
  pair('directions','Follow two steps',things.map((a,i)=>{
   const b=things[(i+3)%things.length];
   return build(a,'Tap two pictures in order.',[a,b],{options:[a,b,things[(i+1)%things.length]],pictures:true,
    listen:'Tap the '+a+', then the '+b+'.',model:'First the '+a+', then the '+b+'.'});
  }),2);
  pair('decode','Read more words',readPictures(split('jam zip jet van web rug fox red box leg nut bed')),4);
  const madeUp=skills.newWords.cards.map(c=>c.face);
  pair('newWords','Match made-up names',madeUp.map(w=>choose(w,'Tap the name you hear.',w,madeUp,
    {parts:sounds(w),modelParts:sounds(w)})),3);
  hearWords('common2','More everyday words');
  textMatch('sentences','Find the sentence');
  pair('books','Read a short story',storiesFor(stories,true),2);
  pair('explain','Find the reason',[
   ['Why do we wash our hands?','To remove germs.','To catch a bus.','To stay warm.'],
   ['Why do we wear shoes?','To protect our feet.','To keep our hair dry.','To help us see.'],
   ['Why do we water plants?','To help them grow.','To clean the road.','To turn on a light.'],
   ['Why do we turn on a lamp?','To see in the dark.','To fill a cup.','To catch a ball.'],
   ['Why does a shark use its fins?','To help it swim.','To chew its food.','To smell a fish.'],
   ['Why do we open an umbrella in the rain?','To stay dry.','To see better.','To tell the time.']
  ].map(([q,a,b,c])=>choose(q,q,a,[a,b,c],{textRows:true,model:q+' '+a})),2);
  pair('compose','Build a sentence',order(['My pup is big','I like to run','I like jam','I love my dad','It is hot',
   'My bag is red','The shark can swim','The cat sat down','My dog can jump','The van is big']),3);
  for(const n of [30,100]){
   const start=n===30?3:31;
   pair('count'+n,'Count to '+n,nums(start,n).map(x=>{
    const k=Number(x);
    return choose(x,'What comes next?',x,[k-3,k,k+1,k+2].filter(a=>a>0&&a<=n).concat(k>4?[k-4,k-5]:[]),
     {face:(k-2)+'   '+(k-1)+'   ?',pattern:true,listen:(k-2)+', '+(k-1)+'. What comes next?',model:(k-2)+', '+(k-1)+', '+x+'.'});
   }),n===30?4:6);
   const id=n===30?'read20':'read100',numbers=skills[id].cards.map(c=>c.key);
   pair(id,'Find numbers to '+(n===30?20:100),numbers.map(x=>choose(x,'Tap the number you hear.',x,numbers,
    {listen:'Tap the number '+x+'.',model:'This is '+x+'.'})),skills[id].sample);
  }
  for(const n of [10,20]){
   const list=nums(n===10?0:11,n);
   pair('write'+n,'Enter numbers to '+n,list.map(x=>build(x,'Tap the digits.',[...x],
    {options:nums(0,9),keypad:true,listen:'Enter the number '+x+'.',model:'The number is '+x+'.'})));
  }
  for(const skill of Object.values(skills)){
   if(skill.cards.some(c=>c.adult)&&!skill.solo)throw Error('Missing independent task: '+skill.id);
  }
 }
 return {register,choices};
});
