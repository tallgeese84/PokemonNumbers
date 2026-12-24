/* Recovery is additive. A grown-up's dated completion is separate from the
   question log, recorded minutes, assessment results and learning targets. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.SharkRecovery=factory();
})(globalThis,function(){
  'use strict';
  const validDay=value=>typeof value==='string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
  const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const safeId=id=>typeof id==='string' && /^[a-zA-Z0-9_-]{1,160}$/.test(id) && !Object.hasOwn(Object.prototype,id);
  const validNote=n=>record(n)&&validDay(n.day)&&n.source==='parent'&&typeof n.done==='boolean'&&Number.isSafeInteger(n.at)&&n.at>0;
  function parse(text,now=Date.now()){
    const fail=()=>{throw Error('Choose a Shark Academy learning history for Jonah.');};
    const b=JSON.parse(text,(k,x)=>{
      if(k==='__proto__'||k==='constructor'||k==='prototype')fail();
      return x;
    });
    if(b?.app!=='PokéMath learning'||b.child!=='Jonah'||b.version!==1||!record(b.sessions)||!Object.keys(b.sessions).length)fail();
    for(const [id,s] of Object.entries(b.sessions)){
      if(!safeId(id)||s?.id!==id||!Number.isSafeInteger(s.rev)||s.rev<0||!record(s.days)||!record(s.questions))fail();
      for(const [qid,q] of Object.entries(s.questions)){
        if(!safeId(qid)||q?.id!==qid||typeof q.section!=='string'||!validDay(q.day)||!Number.isFinite(q.startedAt))fail();
        for(const field of ['responses','helps'])if(q[field]!=null&&!Array.isArray(q[field]))fail();
        if(q.activeMs!=null&&(!Number.isFinite(q.activeMs)||q.activeMs<0))fail();
      }
    }
    if(b.parentConfirmation && (!validNote(b.parentConfirmation)||b.parentConfirmation.at>now+300000))fail();
    let chinese;
    if(b.chinese?.student==='Jonah'&&b.chinese.v===1){
      const c=b.chinese;
      chinese={v:1,kid:'jonah',at:Number(c.updatedAt)||0,days:c.days,chars:c.characters,skills:c.skills,...(c.hanzi?{hanzi:c.hanzi}:{})};
    }
    return {sessions:b.sessions,chinese,note:b.parentConfirmation};
  }
  function confirmation(sessions,day){
    let latest;
    for(const s of Object.values(sessions||{})){
      const n=s.learningState?.parentDays?.state?.[day];
      if(validNote(n)&&n.day===day&&(!latest||n.at>latest.at))latest=n;
    }
    return latest;
  }
  // Each record is a cumulative daily snapshot. Reopening or syncing another
  // device must never pay a second time for the same minutes.
  const counters=['ms','writes','independent','attempts','first','stars','bookPrompts'];
  function chineseDays(sessions){
    const days={};
    for(const s of Object.values(sessions||{})){
      for(const [date,entry] of Object.entries(s.learningState?.chineseDays?.state||{})){
        if(!validDay(date)||!record(entry))continue;
        const d=days[date]||={};
        for(const k of counters)if(Number.isFinite(entry[k])&&entry[k]>=0)d[k]=Math.max(d[k]||0,entry[k]);
      }
    }
    return days;
  }
  function recoverChinese(hw,sessions){
    if(!hw)return;
    const days=chineseDays(sessions),local=hw.cloud().days;
    if(Object.entries(days).some(([d,c])=>counters.some(k=>c[k]>(local[d]?.[k]||0))))
      hw.accept({kid:'jonah',v:1,days});
  }
  // A new or interrupted profile can read recent work even when the first
  // upload or a much larger historical download would fail. Read only.
  async function recent(cfg,{now=Date.now(),request=fetch}={}){
    const root=cfg.url.replace(/\/+$/,'')+'/fam/'+encodeURIComponent(cfg.code);
    const params=new URLSearchParams({orderBy:JSON.stringify('$key'),startAt:JSON.stringify(String(now-2*86400000))});
    const get=async url=>{
      const response=await request(url,{cache:'no-store',signal:AbortSignal.timeout(6500)});
      if(!response.ok)throw Error('History temporarily unavailable');
      return response.json();
    };
    const [journal,hw]=await Promise.allSettled([get(root+'/pokemathAnalytics/sessions.json?'+params),get(root+'/pokemath/huawen.json')]);
    return {sessions:journal.value||{},chinese:hw.value,unavailable:journal.status==='rejected'||hw.status==='rejected'};
  }
  return {parse,confirmation,chineseDays,recoverChinese,recent};
});
