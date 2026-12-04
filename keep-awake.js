/* Keep the tablet screen on while Jonah is using the app, so it does not lock in the middle of a lesson.
   Uses the Screen Wake Lock API (Android Chrome; iPad Safari; iPad Home Screen app from iPadOS 18.4).
   The lock is asked for on each tap (some tablets only allow it after a tap), asked for again when the app
   comes back to the front, and let go after 10 minutes without a tap so a forgotten tablet still sleeps. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PokeKeepAwake=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function create({nav=globalThis.navigator,doc=globalThis.document,win=globalThis,now=()=>Date.now(),idleMs=600000,enabled=()=>true,onChange=()=>{}}={}){
  let lock=null,pending=null,last=now(),status='ready',timer=null,started=false;
  const supported=()=>!!(nav&&nav.wakeLock&&typeof nav.wakeLock.request==='function');
  const set=s=>{if(s!==status){status=s;onChange(s);}};
  function acquire(){
    if(!enabled()||!supported()||doc.visibilityState!=='visible'||lock||pending)return pending;
    if(now()-last>idleMs)return null;
    try{
      pending=Promise.resolve(nav.wakeLock.request('screen')).then(l=>{
        pending=null;
        if(!enabled()||now()-last>idleMs){try{l.release();}catch(e){}return null;}
        lock=l;set('on');
        l.addEventListener?.('release',()=>{if(lock===l){lock=null;if(status==='on')set('ready');}});
        return l;
      },e=>{pending=null;set(e&&e.name==='NotAllowedError'?'blocked':'error');return null;});
    }catch(e){pending=null;set('error');}
    return pending;
  }
  function release(){const l=lock;lock=null;if(status==='on')set('ready');try{l&&l.release();}catch(e){}}
  function touch(){last=now();if(status==='blocked'||status==='error')set('ready');return acquire();}
  function check(){if(lock&&(now()-last>idleMs||!enabled()))release();}
  function visibility(){if(doc.visibilityState==='visible'){if(now()-last<=idleMs)acquire();}else{lock=null;if(status==='on')set('ready');}}
  function start(){
    if(started)return;started=true;
    doc.addEventListener('pointerdown',touch,true);doc.addEventListener('keydown',touch,true);doc.addEventListener('visibilitychange',visibility);
    timer=win.setInterval(check,30000);acquire();
  }
  function stop(){started=false;release();doc.removeEventListener('pointerdown',touch,true);doc.removeEventListener('keydown',touch,true);doc.removeEventListener('visibilitychange',visibility);if(timer)win.clearInterval(timer);}
  return {start,stop,touch,check,release,acquire,visibility,
    get supported(){return supported();},get active(){return !!lock;},get status(){return supported()?status:'unsupported';}};
}
return {create};
});
