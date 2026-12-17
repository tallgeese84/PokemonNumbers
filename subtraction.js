/* A sheet is a preview of four facts, not four simultaneous tracker questions.
   Start timing each row only when it becomes the child's turn to answer it. */
function createSubtractionRows(){
  'use strict';
  const $=id=>document.getElementById(id);
  const sheet=$('bubbles'), pad=$('pad'), feedback=$('quizSpeech');
  const current=()=>mode==='sub' && $('scr-quiz').classList.contains('on');
  let rows, index, range, entry, locked=true, digitMode;
  const roundFull=()=>focusTraining.round && focusTraining.round.done>=focusTraining.round.target;

  function valid(saved,limit){
    return !!saved && Array.isArray(saved.rows) && saved.rows.length===4 &&
      Number.isInteger(saved.index) && saved.index>=0 && saved.index<4 &&
      [5,10,20].includes(saved.x) && saved.x<=limit &&
      saved.rows.every(r=>r && Number.isInteger(r.a) && Number.isInteger(r.b) &&
        r.a<=saved.x && r.b>0 && r.b<=r.a) &&
      saved.rows[saved.index].a===saved.a && saved.rows[saved.index].b===saved.b;
  }
  function saveRow(i,learning=null,tries=0){
    const {a,b}=rows[i];
    savePending('sub',{a,b,n:a-b,x:range,rows,index:i,learning,t:tries,f:'result',help:tries>0});
  }
  function start(){
    const plan=adventure.plan('sub');
    let saved=pending.sub;
    if(valid(saved,capOverride.sub || 20)){
      rows=saved.rows; index=saved.index; range=saved.x;
    }else{
      // Carry the actual fact over from a pre-worksheet lesson, never its
      // picture or missing-part reference (it can have a different answer).
      const old=saved && !saved.rows && saved.a<=plan.range ? saved : null;
      range=plan.range; index=0;
      rows=PokeLearning.subtractionRows(plan,old);
      saved=old ? {t:old.t,legacy:true} : null;
    }
    $('qtext').textContent='Subtraction';
    $('eqline').replaceChildren();
    digitMode=range>10;
    buildKeys();
    begin(saved);
  }
  function begin(saved){
    const {a,b}=rows[index];
    entry=''; locked=false;
    const previous=saved?.learning, taskBefore=adventure.tracker.sessions[previous?.sid]?.questions?.[previous?.qid];
    const matches=!taskBefore || (taskBefore.kind==='subtractionRow' && taskBefore.a===a && taskBefore.b===b && taskBefore.expected===a-b);
    const ref=adventure.begin({section:'sub',skill:'sub',a,b,expected:a-b,range,
      format:'result',support:'numbers',kind:'subtractionRow'},matches ? previous : null);
    const task=adventure.tracker.question();
    const tries=Math.max(task.responses.length,saved?.t || 0);
    if(!matches || saved?.legacy || (tries && !task.helped))adventure.help('resumed practice');
    Object.assign(q,{a,b,ans:a-b,max:range,tries,asked:Date.now(),phrase:'What is '+a+' minus '+b+'?'});
    saveRow(index,ref,tries);
    draw();
    if(!adventure.isPaused() && !roundFull())say(q.phrase);
  }
  function draw(){
    sheet.replaceChildren();
    rows.forEach(({a,b},i)=>{
      const row=document.createElement('div');
      row.className='sub-row';
      if(i<index)row.classList.add('solved');
      if(i===index && !entry)row.setAttribute('aria-current','step');
      for(const value of [a,'−',b,'=',i<index?a-b:i===index?entry || '?':'']){
        const part=document.createElement('span');
        part.textContent=value;
        row.append(part);
      }
      row.lastChild.className='sub-result';
      sheet.append(row);
    });
    feedback.textContent='';
    if(index<rows.length && q.tries && !entry){
      const worked=q.tries>=2;
      feedback.textContent=q.b+' + '+(worked?q.ans:'?')+' = '+q.a;
      q.phrase=worked ? q.b+' plus '+q.ans+' makes '+q.a+'. So '+q.a+' minus '+q.b+' is '+q.ans+'.'
                       : q.b+' plus what makes '+q.a+'?';
    }
    $('subtractionStatus').textContent=entry ? q.a+' minus '+q.b+' equals '+q.ans
      : 'Row '+(index+1)+' of '+rows.length+'. '+q.phrase;
    pad.classList.toggle('locked',locked);
  }
  function buildKeys(){
    pad.replaceChildren();
    pad.classList.toggle('sub-entry',digitMode);
    function key(value,label,action){
      const button=document.createElement('button');
      button.type='button'; button.textContent=value;
      button.setAttribute('aria-label',label);
      button.onclick=()=>input(action);
      pad.append(button);
    }
    for(let i=1;i<=9;i++)key(i,String(i),String(i));
    if(digitMode)key('⌫','Erase a digit','Backspace');
    key(0,'0','0');
    if(digitMode)key('✓','Check answer','Enter');
  }
  function input(key){
    if(!current() || locked || roundFull() || adventure.isPaused())return;
    if(digitMode){
      if(key==='Backspace')entry=entry.slice(0,-1);
      else if(key!=='Enter' && entry.length<2)entry=entry==='0'?key:entry+key;
      sheet.querySelector('[aria-current] .sub-result').textContent=entry || '?';
      if(key!=='Enter' || !entry)return;
    }else{
      if(!/^[0-9]$/.test(key))return;
      entry=key;
    }
    const task=adventure.tracker.question();
    if(!task || task.kind!=='subtractionRow')return;
    audio(); shutUp();
    const generation=q.generation, alive=()=>current() && generation===q.generation;
    const n=Number(entry), right=n===task.expected;
    locked=true;
    adventure.respond(n,right);
    if(!right){
      q.tries++;
      adventure.help(q.tries===1?'inverse addition':'worked number fact');
      saveRow(index,adventure.tracker.current,q.tries);
      entry=''; draw();
      sheet.children[index].classList.add('retry');
      bumpStreak(false); sndOops(); say(q.phrase,true);
      setTimeout(()=>{
        if(!alive())return;
        locked=false; pad.classList.remove('locked');
        sheet.children[index].classList.remove('retry');
      },550);
      return;
    }
    const independent=PokeLearning.independent(task);
    index++;
    const finished=index===rows.length;
    if(finished)clearPending('sub'); else saveRow(index);
    draw();
    progress.sub++; saveProg();
    recordAnswer('sub',independent,Date.now()-q.asked);
    if(independent)bumpStreak(true);
    checkBadges(); sndGood(); addStar(independent?2:1);
    // Don't advance under a catch, or accept another tap on a full focus path.
    // Beginning under the movement break lets the next round pick up this row.
    setTimeout(function next(){
      if(!alive())return;
      if(roundFull() || rewardPending() || !adventure.beforeQuestion()){
        setTimeout(next,200); return;
      }
      if(finished)start(); else begin();
    },finished?1100:420);
  }
  document.addEventListener('keydown',event=>{
    if(!current() || event.altKey || event.ctrlKey || event.metaKey ||
       event.target.closest?.('input,textarea,select,[contenteditable]') || adventure.isPaused())return;
    if(!/^[0-9]$/.test(event.key) && !(digitMode && ['Backspace','Enter'].includes(event.key)))return;
    if(event.key==='Enter' && event.target.closest?.('button') && !pad.contains(event.target))return;
    event.preventDefault();
    if(!event.repeat)input(event.key);
  });
  return {start};
}
