const {test}=require('node:test');const assert=require('node:assert/strict');const {report,run}=require('../scripts/daily-report.cjs');
const env={POKEMATH_FIREBASE_URL:'https://example-default-rtdb.firebaseio.com',POKEMATH_FAMILY_CODE:'sample123',POKEMATH_REPORT_TO:'parent@example.com',POKEMATH_REPORT_FROM:'Tutor <tutor@example.com>',RESEND_API_KEY:'test-only'};
const json=(value,headers={})=>new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json',...headers}});
test('empty report distinguishes no recorded activity from missing device sync',()=>{const r=report({}, {}, '2026-09-17');assert.match(r.text,/does not prove no practice/);assert.match(r.text,/No device heartbeat/);assert.match(r.text,/too little evidence/i);assert.match(r.text,/Sit together/);assert.match(r.text,/letter names and sounds 4, blend and build 3/);});
test('read failures never cause mail to be sent or report state to be overwritten',async()=>{let calls=0;await assert.rejects(run(env,async()=>{calls++;return new Response('',{status:403});},new Date('2026-09-18T13:00:00Z')),/Firebase request failed/);assert.equal(calls,1);});
test('dry runs neither email nor write data',async()=>{const calls=[];const r=await run({...env,POKEMATH_DRY_RUN:'true'},async(url,opts)=>{calls.push({url,opts});return json(null,{etag:'"v1"'});},new Date('2026-09-18T13:00:00Z'));assert.equal(r.status,'validated without sending');assert.ok(calls.every(c=>!c.opts.method));});
test('delivery freezes payload, uses idempotency and skips already sent dates',async()=>{let receipt=null,sends=0,key,payload;const mock=async(url,opts)=>{if(url==='https://api.resend.com/emails'){sends++;key=opts.headers['Idempotency-Key'];payload=JSON.parse(opts.body);return json({id:'test-email'});}if(url.includes('/reports/')){if(opts.method==='PUT'){receipt=JSON.parse(opts.body);return json(receipt);}if(opts.method==='PATCH'){receipt={...receipt,...JSON.parse(opts.body)};return json(receipt);}return json(receipt,{etag:'"v1"'});}return json({});};const now=new Date('2026-09-18T13:00:00Z');await run(env,mock,now);await run(env,mock,now);assert.equal(sends,1);assert.match(key,/^pokemath-/);assert.match(payload.subject,/2026-09-17/);assert.equal(payload.to[0],'parent@example.com');});
test('expired ambiguous delivery is stopped rather than duplicated',async()=>{let sends=0;const now=new Date('2026-09-18T13:00:00Z');await assert.rejects(run(env,async(url)=>{if(url.includes('resend'))sends++;return json({createdAt:now.getTime()-86400000,payload:{}});},now),/Old pending delivery/);assert.equal(sends,0);});

test('report uses the last synced device date even across the international date line',async()=>{
 const clock=new Date('2026-09-19T09:00:00Z'),time=clock.getTime();
 const devices={old:{lastSeenAt:time-2000,zone:'Asia/Tokyo'},latest:{lastSeenAt:time,zone:'Pacific/Honolulu'}};
 let receipt;
 await run({...env,POKEMATH_DRY_RUN:'true'},async url=>{
  if(url.endsWith('/devices.json'))return json(devices);
  if(url.includes('/reports/'))receipt=url;
  return json(null,{etag:'"v1"'});
 },clock);
 assert.ok(receipt.endsWith('/reports/2026-09-17.json'));
});
