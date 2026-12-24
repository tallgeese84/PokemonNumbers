const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const w={HuawenBooks:[]};
for(const name of ['hanzi','pinyin','early','hanzi-ink']){
 vm.runInNewContext(fs.readFileSync(require.resolve('../family/'+name+'.js'),'utf8'),{window:w});
}
const {sets,lex,reading,next,cleared}=w.JonahHanzi;
const ink={...w.HuawenBooks[0].ink,...w.JonahHanziInk},py={...w.HuawenPinyin,...reading};
test('all 64 writing targets have complete offline stroke guides and readings',()=>{
 const first=sets.filter(u=>u.part===1),second=sets.filter(u=>u.part===2);
 assert.equal(first.map(u=>u.w).join(''),'人刀女口土山门马飞大小上下王天云木车牙水火牛手毛公日月风心尺书长');
 assert.equal(second.map(u=>u.w).join(''),'分开少石打左右布叶电田头瓜鸟包叫对出写去外他耳地虫肉舌竹老扫吃吸');
 for(const [c,[sound,word,,icon,line,words]] of Object.entries(lex)){
   assert.equal(py[c],sound);assert(icon&&line.includes(word));
   assert.equal(new Set(words).size,3);
   for(const word of words)assert(word.includes(c));
   for(const ch of line+words.join(''))if(/[㐀-鿿]/.test(ch))assert(py[ch],'missing pinyin for '+ch);
   const n=ink[c].strokes.length;
   if(first.some(u=>u.w.includes(c)))assert.equal(n,'人刀'.includes(c)?2:'女口土山门马飞大小上下'.includes(c)?3:4,c);
   else assert(n>=4);
   assert.equal(ink[c].medians.length,ink[c].strokes.length);
   for(const points of ink[c].medians)assert(points.length>1);
 }
});
test('every review can be solved, including four-way maze paths',()=>{
 for(const u of sets)for(const t of u.review){
  if(t.kind==='route'){
    const cells=t.map.join(''),seen=new Set([0]);
    assert.equal(cells[0],t.c);
    for(const a of seen){
     const neighbors=[...cells].flatMap((x,b)=>x===t.c&&Math.abs(a%4-b%4)+Math.abs(Math.floor(a/4)-Math.floor(b/4))===1?[b]:[]);
     assert.equal(neighbors.length,a===0||a===cells.length-1?1:2);
     neighbors.forEach(b=>seen.add(b));
    }
    assert(seen.has(cells.length-1));
   }else if(t.kind==='stroke'){
    assert(t.options.includes(t.n));assert(t.options.every(x=>x>=1&&x<=ink[t.c].strokes.length));
   }else if(t.kind==='order'){
    assert.notEqual(...t.swap);assert(t.swap.every(n=>ink[t.c].strokes[n]));
   }else if(t.kind==='compare'){
    assert('大小上下'.includes(t.c));assert.equal(new Set(t.pics).size,2);
    assert(t.name&&t.help);
   }else if(t.kind==='match'){
    assert(t.pic&&t.word.includes(t.c)&&t.options.includes(t.word));
    assert.equal(new Set(t.options).size,t.options.length);
    for(const ch of t.word)assert(py[ch],t.word);
   }else if(t.kind==='count')assert(ink[t.c].strokes.length);
   else {
    assert(t.line.includes('□')&&t.options.includes(t.c));
    assert.equal(new Set(t.options).size,t.options.length);
    for(const ch of t.line)if(/[㐀-鿿]/.test(ch))assert(py[ch],t.line);
   }
 }
});
test('Part 1 leads into the original Part 2 at its saved prompt',()=>{
 const day='2026-12-24',done={B1_0:1,B1_1:1};
 assert.equal(w.JonahHanzi.daily(done,day,0).task.id,'A1_0');
 for(const u of sets.filter(u=>u.part===1))for(const task of u.tasks)done[task.id]=1;
 assert.equal(w.JonahHanzi.daily(done,day,1).task.id,'B1_2');
 assert.equal(sets.find(u=>u.id==='B1').tasks[9].c,'分');
});
test('after a miss, the set returns to the question before it clears',()=>{
 const done={},miss=sets[0].review[0];
 for(const set of sets){
  for(const task of set.tasks){
   assert.equal(next(done).task,task);done[task.id]=task===miss?-1:1;
  }
  if(set===sets[0]){
    assert(!cleared(set,done));assert.equal(next(done).task,miss);
    done[miss.id]=1;
  }
  assert(cleared(set,done));
 }
 assert.equal(next(done),null);
});

test('daily practice follows unfinished material, then reviews without reopening cleared sets',()=>{
 const day='2026-12-25',done={},book=w.JonahHanzi;
 const [first,tone]=sets[0].tasks;
 assert.equal(book.daily(done,day,0).task,first);done[first.id]=1;
 assert.equal(book.daily(done,day,1).task,tone);
 for(const set of sets)for(const t of set.tasks)done[t.id]=1;
 const rounds=Array.from({length:9},(_,i)=>book.daily(done,day,i));
 assert.equal(new Set(rounds.map(r=>r.set.id)).size,3);
 assert.equal(rounds[0].task.kind,'write');
 assert.equal(rounds[1].task.kind,'tone');
 assert(rounds[2].set.review.includes(rounds[2].task));
 assert.notEqual(book.daily(done,'2026-12-26',0).set,rounds[0].set);
 assert.equal(next(done),null);
});
test('daily workbook rounds follow both subjects, respect earlier practice and stop at the finish',()=>{
 const G=require('../stages-core.js'),state=G.status(),round=n=>G.workbookRound(state,n);
 assert.equal(round(0),null);
 state.guidedSubjects.add('maths');assert.equal(round(0),null);
 state.guidedSubjects.add('english');
 assert.equal(round(2).end,3);assert.equal(round(3),null);
 state.time.maths=600000;assert.equal(round(3).number,2);assert.equal(round(6),null);
 state.time.maths=1200000;assert.equal(round(8).end,9);assert.equal(round(9),null);
 state.time.reading=600000;assert.equal(round(0),null);
});
