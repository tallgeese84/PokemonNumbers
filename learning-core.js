/* Shared, dependency-free learning model: browser dashboard and daily email use the same calculations. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PokeLearning = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  // Date's local getters track the OS clock even if the tab stays open across a flight.
  // Only use named time zones to interpret older snapshots and label exports.
  const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
  const oldZone = s => s.zone || (s.build===119?'Asia/Singapore':'America/Chicago');
  const two = n => String(n).padStart(2,'0');
  const IDLE_MS = 60000;
  const LABELS = {goals:'Learning path',foundation:'Number foundations',count:'Counting', add:'Adding', sub:'Taking away', zap:'Wild Catch', hide:'Hide and Seek', abacus:'Bead Counter', line:'Number Line', trace:'Number writing', tower:'Number Race', read:'Reading', path:'Maths path'};
  /* Addition climbs in small earned steps. Each step changes ONE thing:
     the size of the numbers, the picture support, or what is unknown.
     Pictures come back whenever the numbers get bigger or the question changes shape,
     and a missing part is met with pictures within 5 before it is asked with bare numbers. */
  const ARITHMETIC = [
    {id:'r5-pic',     range:5,  support:'pictures', format:'result',   label:'within 5 with pictures'},
    {id:'r5-num',     range:5,  support:'numbers',  format:'result',   label:'within 5 with numbers'},
    {id:'r10-pic',    range:10, support:'pictures', format:'result',   label:'within 10 with pictures'},
    {id:'r10-num',    range:10, support:'numbers',  format:'result',   label:'within 10 with numbers'},
    {id:'m5-pic',     range:5,  support:'pictures', format:'missingB', label:'missing part within 5 with pictures'},
    {id:'m10-pic',    range:10, support:'pictures', format:'missingB', label:'missing part within 10 with pictures'},
    {id:'m10-num',    range:10, support:'numbers',  format:'missingB', label:'missing part within 10 with numbers'},
    {id:'r20-num',    range:20, support:'numbers',  format:'result',   label:'within 20 with numbers'},
    {id:'m20-num',    range:20, support:'numbers',  format:'missingB', label:'missing part within 20 with numbers'}
  ];
  const PICTORIAL = ['pictures','covered pictures'];
  // Only independently solving a numeral equation establishes subtraction fluency.
  // Historical picture questions stay in the journal but cannot move this ladder.
  const SUBTRACTION = ARITHMETIC.filter(st=>st.format==='result' && st.support==='numbers');
  const stagesFor = section => section==='sub' ? SUBTRACTION : ARITHMETIC;
  const stageIndex = (section, id) => stagesFor(section).findIndex(st=>st.id===id);
  /* Evidence for a step: the same numbers and question shape, with the same support or with LESS
     (an unaided answer with bare numbers also shows he can do it with pictures).
     Picture questions never stand in for number work. */
  const fitsStage = (q, st) => q.range===st.range && q.format===st.format &&
    (q.support===st.support || (PICTORIAL.includes(st.support) && q.support==='numbers'));
  /* A step is earned on facts that belong to it: from 10 upward at least two of the successes
     must use the bigger numbers, so 1 + 1 and 2 + 2 alone cannot open the next step. */
  const bigFact = q => { const whole = q.section==='sub' ? q.a : q.a + q.b; return whole > q.range/2; };
  // Six subtraction questions, one addition and one counting question per cycle.
  const missionSection = answered => ['sub','sub','sub','sub','sub','sub','add','count'][answered % 8];
  const RANGES = [5,10,20];
  /* Building an Intl formatter is slow and dayKey runs thousands of times per journal, so keep
     one formatter per zone and remember answers per 15-minute slot (every time zone offset is a
     multiple of 15 minutes, so a whole slot always falls on one calendar day). */
  const FORMATTERS = {}, DAY_CACHE = new Map();
  const dayKey = (ms, zone) => {
    if (!zone) {
      const d=new Date(ms);
      return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());
    }
    const slot = zone + ':' + Math.floor(ms / 900000);
    let d = DAY_CACHE.get(slot);
    if (d === undefined) {
      const f = FORMATTERS[zone] ||= new Intl.DateTimeFormat('en-CA', {timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
      d = f.format(new Date(ms));
      if (DAY_CACHE.size > 20000) DAY_CACHE.clear();
      DAY_CACHE.set(slot, d);
    }
    return d;
  };
  const shiftDay = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 86400000).toISOString().slice(0,10);
  const median = xs => { const s = xs.filter(Number.isFinite).sort((a,b)=>a-b); return s.length ? (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2 : null; };
  const values = x => Object.values(x || {});
  // v118 and v119 forced a single zone. Project old snapshots by timestamp without
  // writing back to the backup or counting both versions of a synced session.
  const converted = new WeakMap();
  function studySession(s,zone) {
    // Device-dated work stays on the date it was earned, including after sync.
    if (s.localDays || !(s.build<=119) || !Number.isFinite(s.startedAt)) return s;
    zone ||= localZone();
    const source=oldZone(s);
    if(source===zone)return {...s,localDays:true,zone};
    const cached=converted.get(s);
    if(cached && cached.rev===s.rev && cached.zone===zone) return cached;
    const questions={},days={};
    for(const [id,q] of Object.entries(s.questions||{})){
      if(!Number.isFinite(q.startedAt)){questions[id]=q;continue;}
      const day=dayKey(q.startedAt,zone),out={...q,day};
      if(q.dailyDay && q.dailyDay===q.day)out.dailyDay=day;
      if(q.activeByDay){
        out.activeByDay={};
        // A single question can straddle an old cutoff. Use its timestamps
        // to reunite split fragments, keeping resumed work on its own date.
        const end=q.completedAt||q.responses?.at(-1)?.at||q.helps?.at(-1)?.at||q.startedAt;
        for(const [old,ms] of Object.entries(q.activeByDay)){
          const date=old===dayKey(q.startedAt,source)?day:
            old===dayKey(end,source)?dayKey(end,zone):old;
          out.activeByDay[date]=(out.activeByDay[date]||0)+ms;
        }
      }
      questions[id]=out;
    }
    const start=dayKey(s.startedAt,zone),end=s.updatedAt||s.startedAt;
    for(const [old,m] of Object.entries(s.days||{})){
      const date=old===dayKey(s.startedAt,source)?start:
        old===dayKey(end,source)?dayKey(end,zone):old;
      const entry=days[date]||={practiceMs:0,foregroundMs:0,collectionMs:0,sections:{}};
      for(const k of ['practiceMs','foregroundMs','collectionMs'])entry[k]+=m[k]||0;
      for(const [k,v] of Object.entries(m.sections||{}))entry.sections[k]=(entry.sections[k]||0)+v;
    }
    const result={...s,zone,localDays:true,questions,days};
    converted.set(s,result);
    return result;
  }
  function studySessions(sessions) {
    const zone=localZone();
    return values(sessions).map(s=>studySession(s,zone));
  }
  function allQuestions(sessions) { return studySessions(sessions).flatMap(s=>values(s.questions)).sort((a,b)=>(a.completedAt || a.startedAt)-(b.completedAt || b.startedAt)); }
  function independent(q) { return !!q.completedAt && !q.teach && !q.helped && !q.echo && !q.unverifiedResume && q.responses?.length === 1 && q.responses[0].correct; }
  function factKey(q) { if(q.section==='goals')return q.item; return [q.skill,q.a,q.b,q.expected,q.format].join(':'); }
  function groupKey(q) { return [q.section,q.skill,q.range,q.support,q.format].join('|'); }
  function planFor(section, skill, sessions) {
    const arithmetic = section === 'add' || section === 'sub';
    const stages = arithmetic ? stagesFor(section) : (section==='hide'?[5,10]:RANGES).map(range=>({range,support:'built-in',format:'result'}));
    let level=0, window=[], changes=[];
    const qs = allQuestions(sessions).filter(q=>q.section===section && q.skill===skill && q.completedAt && !q.echo && !q.manual);
    for (const q of qs) {
      // Old easier questions and parent-capped ranges cannot prove a harder step.
      if (arithmetic ? !fitsStage(q, stages[level]) : (q.level !== level || q.range !== stages[level].range)) continue;
      // Needing help with bare numbers says nothing about the picture step, so only successes carry down.
      if (arithmetic && q.support !== stages[level].support && !independent(q)) continue;
      window.push(q); window = window.slice(-6);
      const recent=window.slice(-5);
      if (level > 0 && recent.length===5 && recent.filter(x=>!independent(x)).length>=3) {
        changes.push({at:q.completedAt,from:level,to:level-1,reason:'More support after repeated difficulty'});
        level--; window=[]; continue;
      }
      const successes=window.filter(independent);
      const bigEnough = !arithmetic || stages[level].range < 10 || successes.filter(bigFact).length >= 2;
      if (window.length===6 && successes.length>=5 && window.slice(-3).every(independent) &&
          new Set(successes.map(factKey)).size>=4 && bigEnough && level < stages.length-1) {
        changes.push({at:q.completedAt,from:level,to:level+1,reason:'At least 5 of 6 independently correct across 4 facts, with the latest 3 correct'});
        level++; window=[];
      }
    }
    const last=qs.at(-1);
    // Revisit a difficult fact after at least two intervening questions (or the next day).
    const review=qs.slice(-30).reverse().find(q=> !independent(q) &&
      (section==='sub' ? q.support==='numbers' && q.a<=stages[level].range : q.range===stages[level].range) && q.format===stages[level].format &&
      (qs.indexOf(q)<qs.length-2 || q.day<dayKey(Date.now())) &&
      !qs.some(x=>x.startedAt>q.startedAt && factKey(x)===factKey(q) && independent(x)));
    return {...stages[level], level, steps:stages.length, next:stages[level+1]||null, samples:window.length, successes:window.filter(independent).length,
      recentAnswers:qs.slice(-3).map(q=>q.expected),
      ...(section==='sub' ? {recentFacts:qs.slice(-4).map(({a,b})=>({a,b}))} : {}),
      changes, review:review ? {a:review.a,b:review.b,expected:review.expected} : null,
      needsSupport:!!last && !independent(last)};
  }
  // Four distinct subtraction facts. Keep a due fact away from the
  // answer on its previous sheet; vary both the amounts taken and the results.
  function subtractionRows(plan, first=null, random=Math.random) {
    const range=plan.range, rows=[], pool=[];
    if(![5,10,20].includes(range))throw new RangeError("Invalid subtraction range");
    const same=(x,y)=>x.a===y.a && x.b===y.b;
    const preferred=first || plan.review;
    if (preferred && Number.isInteger(preferred.a) && Number.isInteger(preferred.b) &&
        preferred.a<=range && preferred.b>=1 && preferred.b<=preferred.a)
      rows.push({a:preferred.a,b:preferred.b});
    for (let a=2;a<=range;a++)
      for (let b=1;b<=a;b++) pool.push({a,b});
    // At most one zero fact; normally use a non-zero difference.
    const includeZero=random()<0.25;
    while(rows.length<4) {
      const last=rows.at(-1), prev=last || plan.recentFacts?.at(-1);
      let choices=pool.filter(f=>!rows.some(r=>same(r,f)) &&
        (f.a!==f.b || (includeZero && rows.length>0 && !rows.some(r=>r.a===r.b))));
      const prefer=predicate=>{ const better=choices.filter(predicate); if(better.length)choices=better; };
      prefer(f=>!(plan.recentFacts||[]).some(r=>same(r,f)));
      if (range>=10 && rows.filter(r=>r.a>range/2).length<2) prefer(f=>f.a>range/2);
      if (prev) {
        prefer(f=>f.a-f.b!==prev.a-prev.b);
        prefer(f=>f.b!==prev.b);
        prefer(f=>f.a!==prev.a);
      }
      if(rows.length>=2 && new Set(rows.map(r=>r.a-r.b)).size<3)
        prefer(f=>!rows.some(r=>r.a-r.b===f.a-f.b));
      rows.push(choices[Math.floor(random()*choices.length)]);
    }
    return rows;
  }
  class Tracker {
    constructor({now=()=>Date.now(), id=()=>Math.random().toString(36).slice(2), sessions={}, onChange=()=>{}}={}) {
      this.now=now; this.id=id; this.sessions=sessions; this.onChange=onChange;
      this.sessionId=String(now())+'_'+id(); this.current=null; this.visible=true; this.blocked=false;
      this.audioEpoch=0; this.section='home'; this.lastTick=now(); this.lastInteraction=now(); this.idle=false;
      this.sessions[this.sessionId]={id:this.sessionId,startedAt:now(),updatedAt:now(),rev:0,days:{},questions:{},build:130,zone:localZone(),localDays:true};
    }
    changed(sid=this.sessionId) { const s=this.sessions[sid]; s.rev++; s.updatedAt=this.now(); this.onChange(sid); }
    tick() {
      const now=this.now(), elapsed=now-this.lastTick, start=this.lastTick; this.lastTick=now;
      // A long scheduling gap indicates a sleeping/throttled device: do not backfill it.
      if (!this.visible || elapsed<=0 || elapsed>5000) return;
      const s=this.sessions[this.sessionId];
      // Split a tick at local midnight so two calendar days never borrow time.
      const spans=[];
      if(dayKey(start)!==dayKey(now-1)){
        let low=start,high=now;
        while(high-low>1){const mid=Math.floor((low+high)/2);if(dayKey(mid)===dayKey(start))low=mid;else high=mid;}
        spans.push([start,high],[high,now]);
      }else spans.push([start,now]);
      for(const [from,to] of spans){
        const meter=s.days[dayKey(from)] ||= {foregroundMs:0,practiceMs:0,collectionMs:0,sections:{}};
        meter.foregroundMs+=to-from;
        if (['team','cards','badges'].includes(this.section) && !this.blocked) meter.collectionMs+=to-from;
        const ref=this.current||this.feedback?.ref;
        if (ref && !this.waitingForPrompt && !this.blocked && !this.idle) {
          const eligible=Math.max(0,Math.min(to,this.lastInteraction+IDLE_MS)-from);
          if (eligible>0) {
            const q=this.timedQuestion(),day=dayKey(from);
            this.lastPracticeAt=now;
            if(this.current){
              q.activeByDay ||= q.activeMs?{[q.day]:q.activeMs}:{};
              q.activeByDay[day]=(q.activeByDay[day]||0)+eligible;
              q.activeMs+=eligible;
            }else{
              // Feedback is practice, but can't change how long an answer took.
              q.feedbackByDay ||= {};
              q.feedbackByDay[day]=(q.feedbackByDay[day]||0)+eligible;
            }
            meter.practiceMs+=eligible;
            meter.sections[q.section]=(meter.sections[q.section] || 0)+eligible;
            if (ref.sid!==this.sessionId) this.changed(ref.sid);
          }
        }
      }
      if(this.current && !this.blocked && now>=this.lastInteraction+IDLE_MS)this.idle=true;
      this.changed();
    }
    timedQuestion() {
      const ref=this.current||this.feedback?.ref;
      return ref ? this.sessions[ref.sid]?.questions[ref.qid] : null;
    }
    cancelPlayback() {
      this.audioEpoch++; this.feedback=null; this.answered=null; this.waitingForPrompt=false;
    }
    // Bind a specific utterance to the current prompt or an explicitly named
    // answer. Late browser events must never start/stop a different turn.
    playback(ref=this.current, onFeedback=()=>{}) {
      if(!ref || (ref!==this.current && ref!==this.answered))return;
      const epoch=this.audioEpoch,feedback=ref===this.answered;
      let ended=false,started=false;
      const handle={ref,start:()=>{
        if(ended||started||epoch!==this.audioEpoch||!this.visible||this.blocked||this.idle)return;
        this.interact();
        if(this.idle)return;
        started=true;
        if(feedback){this.feedback=handle;onFeedback(true);}
      },end:()=>{
        if(ended||epoch!==this.audioEpoch)return;
        ended=true;
        if(feedback){
          if(this.feedback!==handle)return;
          this.tick();this.feedback=null;onFeedback(false);
        }else if(started||this.waitingForPrompt){
          // Also release a visual question if speech failed or skipped onstart.
          this.interact();
        }
      }};
      return handle;
    }
    interact() { this.tick(); this.waitingForPrompt=false; if (!this.idle) this.lastInteraction=this.now(); }
    resume() { this.tick(); this.idle=false; this.lastInteraction=this.now(); }
    setVisible(visible) { this.tick(); if(!visible)this.cancelPlayback(); this.visible=visible; this.lastTick=this.now(); if(visible) this.lastInteraction=this.now(); }
    setBlocked(blocked) { this.tick(); if(blocked&&!this.blocked)this.cancelPlayback(); this.blocked=blocked; }
    setSection(section) { this.tick(); this.cancelPlayback(); this.section=section; this.current=null; this.idle=false; this.changed(); }
    begin(meta, ref, waitForPrompt=false) {
      this.tick(); this.cancelPlayback();
      this.waitingForPrompt=waitForPrompt;
      if(this.lastPracticeAt && this.now()-this.lastPracticeAt>300000){
        const deviceId=this.sessions[this.sessionId].deviceId;
        this.sessionId=String(this.now())+'_'+this.id();
        this.sessions[this.sessionId]={id:this.sessionId,deviceId,startedAt:this.now(),updatedAt:this.now(),rev:0,days:{},questions:{},build:130,zone:localZone(),localDays:true};
        this.lastPracticeAt=this.now();
      }
      if (ref && this.sessions[ref.sid]?.questions?.[ref.qid] && !this.sessions[ref.sid].questions[ref.qid].completedAt) {
        // Convert before the first new tick so the two calendars never mix.
        this.sessions[ref.sid]=studySession(this.sessions[ref.sid]);
        this.current=ref;
      }
      else {
        const qid=this.id();
        this.sessions[this.sessionId].questions[qid]={...meta,id:qid,startedAt:this.now(),day:dayKey(this.now()),activeMs:0,responses:[],helps:[],helped:false,unverifiedResume:!!ref};
        this.current={sid:this.sessionId,qid};
      }
      this.resume(); this.changed(this.current.sid); return this.current;
    }
    question() { return this.current && this.sessions[this.current.sid]?.questions[this.current.qid]; }
    help(kind) { this.tick(); const q=this.question(); if(!q)return; q.helped=true; q.helps ||= []; q.helps.push({kind,activeMs:q.activeMs,at:this.now(),day:dayKey(this.now())}); this.changed(this.current.sid); }
    answer(value, correct) {
      this.tick(); const q=this.question(); if(!q)return;
      q.responses ||= []; q.responses.push({value,correct,activeMs:q.activeMs,at:this.now(),day:dayKey(this.now())});
      if (q.responses.length===1) q.firstResponseMs=q.activeMs;
      if(correct) q.completedAt=this.now();
      this.changed(this.current.sid);
      this.waitingForPrompt=false;
      if(correct){this.cancelPlayback();this.answered=this.current;this.current=null;}
    }
    observe(outcome) {
      this.tick();const q=this.question();
      if(!q||q.observer!=='grown-up'||!['independent','helped','not-yet'].includes(outcome))return null;
      // Playing a model or revealing an answer invalidates an unaided mark.
      if(outcome==='independent'&&q.helped)outcome='helped';
      q.adultOutcome=outcome;q.helped=q.helped||outcome==='helped';
      q.responses.push({value:outcome,correct:outcome==='independent',activeMs:q.activeMs,at:this.now(),day:dayKey(this.now())});
      q.firstResponseMs=q.activeMs;q.completedAt=this.now();
      this.changed(this.current.sid);this.cancelPlayback();this.current=null;return outcome;
    }
    merge(remote) {
      for(const [id,s] of Object.entries(remote || {})) {
        if (!s || s.id!==id || !s.days || !Number.isFinite(s.rev)) continue;
        s.questions ||= {};
        if (!this.sessions[id] || s.rev>this.sessions[id].rev) this.sessions[id]=s;
      }
    }
  }
  function summarize(sessions, from, to=from) {
    const history=allQuestions(sessions);
    const qs=history.filter(q=>q.day>=from && q.day<=to);
    // Teaching steps (new sounds, book pages) count as active time but not as answers.
    const attempted=qs.filter(q=>q.responses?.length && !q.teach && q.observer!=='grown-up'), completed=attempted.filter(q=>q.completedAt);
    const independentQs=attempted.filter(independent);
    const summary={from,to,practiceMs:0,foregroundMs:0,collectionMs:0,sections:{},attempted:attempted.length,started:qs.filter(q=>!q.teach && q.observer!=='grown-up').length,teaching:qs.filter(q=>q.teach&&q.completedAt).length,
      completed:completed.length,independent:independentQs.length,helped:attempted.filter(q=>q.helped).length,
      accuracy:attempted.length ? independentQs.length/attempted.length : null,
      medianMs:median(independentQs.map(q=>q.firstResponseMs)),groups:{},mistakes:[],retention:{checked:0,independent:0},fatigue:{sessions:0,early:null,late:null}};
    for(const s of studySessions(sessions))for(const [day,m] of Object.entries(s.days || {}))if(day>=from && day<=to){
      for(const k of ['practiceMs','foregroundMs','collectionMs'])summary[k]+=m[k] || 0;
      for(const [k,v] of Object.entries(m.sections || {}))summary.sections[k]=(summary.sections[k] || 0)+v;
    }
    for(const q of attempted) {
      const k=groupKey(q), g=summary.groups[k] ||= {section:q.section,skill:q.skill,range:q.range,support:q.support,format:q.format,n:0,independent:0,helped:0,times:[]};
      g.n++; if(independent(q)){g.independent++;g.times.push(q.firstResponseMs);} if(q.helped)g.helped++;
      if (!q.responses[0].correct)summary.mistakes.push({section:q.section,skill:q.skill,...(q.task?{task:q.task}:{}),a:q.a,b:q.b,expected:q.expected,first:q.responses[0].value,format:q.format});
      const earlier=history.find(p=>p.day<q.day && factKey(p)===factKey(q) && p.section===q.section && p.completedAt);
      if(earlier){summary.retention.checked++;if(independent(q))summary.retention.independent++;}
    }
    for(const g of values(summary.groups)){g.accuracy=g.independent/g.n;g.medianMs=median(g.times);delete g.times;}
    let early=0,late=0;
    for(const s of studySessions(sessions)) {
      const list=values(s.questions).filter(q=>q.day>=from && q.day<=to && q.responses?.length && !q.teach && q.observer!=='grown-up').sort((a,b)=>a.startedAt-b.startedAt);
      if(list.length<10)continue;
      const first=list.slice(0,5), last=list.slice(-5);
      // Only compare sessions with a consistent task mix; changing difficulty is not fatigue.
      if(new Set([...first,...last].map(groupKey)).size!==1)continue;
      summary.fatigue.sessions++;early+=first.filter(independent).length/5;late+=last.filter(independent).length/5;
    }
    if(summary.fatigue.sessions){summary.fatigue.early=early/summary.fatigue.sessions;summary.fatigue.late=late/summary.fatigue.sessions;}
    return summary;
  }
  function comparisons(current, previous) {
    return values(current.groups).map(g=>{
      const old=previous.groups[[g.section,g.skill,g.range,g.support,g.format].join('|')];
      return {...g,previousN:old?.n || 0,accuracyChange:old?.n>=5 && g.n>=5 ? g.accuracy-old.accuracy : null,
        timeChange:old?.independent>=5 && g.independent>=5 ? g.medianMs-old.medianMs : null};
    });
  }
  function guidance(summary) {
    const weak=values(summary.groups).filter(g=>g.n>=5).sort((a,b)=>a.accuracy-b.accuracy)[0];
    const f=summary.fatigue;
    return {
      focus:weak ? (weak.accuracy<0.8 ? `Practise ${LABELS[weak.section]} (${weak.skill}, within ${weak.range}) with objects, then try one independently later.` : `Keep practising ${LABELS[weak.section]} and check it again on another day.`) : 'Too little evidence for a skill recommendation yet; try a short mix of counting, adding and taking away.',
      duration:f.sessions>=3 && f.late+0.2<f.early ? 'Accuracy fell late in at least three comparable sessions. Try two shorter sessions; this is a fatigue signal, not a diagnosis.' : 'Use the chosen active-practice goal. Consider a parent-enabled 3-minute bonus only if Jonah wants it and remains comfortable.',
      offline:weak?.skill==='sub' ? 'Use five toys: hide some and ask how many are hidden.' : 'Use five toys: make two groups and ask how many altogether.'
    };
  }
  return {ARITHMETIC,subtractionRows,stagesFor,stageIndex,fitsStage,missionSection,get ZONE(){return localZone();},IDLE_MS,LABELS,dayKey,shiftDay,median,Tracker,planFor,summarize,comparisons,guidance,studySession,studySessions,allQuestions,independent,factKey,groupKey};
});
