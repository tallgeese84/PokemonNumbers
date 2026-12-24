const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const w={HuawenBooks:[]};
for(const name of ['hanzi','pinyin','early','hanzi-ink']){
 vm.runInNewContext(fs.readFileSync(require.resolve('../family/'+name+'.js'),'utf8'),{window:w});
}
const {sets,lex,reading,next,cleared}=w.JonahHanzi;
const ink={...w.HuawenBooks[0].ink,...w.JonahHanziInk},py={...w.HuawenPinyin,...reading};
test('all 32 writing targets have complete offline stroke guides and readings',()=>{
 assert.equal(sets.map(u=>u.w).join(''),'分开少石打左右布叶电田头瓜鸟包叫对出写去外他耳地虫肉舌竹老扫吃吸');
 for(const [c,[sound,word,,icon,line,words]] of Object.entries(lex)){
   assert.equal(py[c],sound);assert(icon&&line.includes(word));
   assert.equal(new Set(words).size,3);
   for(const word of words)assert(word.includes(c));
   for(const ch of line+words.join(''))if(/[㐀-鿿]/.test(ch))assert(py[ch],'missing pinyin for '+ch);
   assert(ink[c].strokes.length>=4);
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
   }else if(t.kind==='count')assert(ink[t.c].strokes.length);
   else {
    assert(t.line.includes('□')&&t.options.includes(t.c));
    assert.equal(new Set(t.options).size,t.options.length);
    for(const ch of t.line)if(/[㐀-鿿]/.test(ch))assert(py[ch],t.line);
   }
 }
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
