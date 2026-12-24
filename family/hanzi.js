/* Hanzi practice · independent of the 50-write course. The order of
   sets and the character targets follow the family's print workbook. */
(() => {
'use strict';
// Character, reading, three useful words, first word in English, clue, short reading.
const rows=[
 ['分','fēn','分开 分数 平分','separate','🍎 ↔ 🍎','我把两个苹果分开。'],
 ['开','kāi','开心 开学 开花','happy','😄','小鱼游得很开心。'],
 ['少','shǎo','少许 少数 多少','a little','🥛','杯子里只有少许牛奶。'],
 ['石','shí','石头 石油 宝石','stone','🪨','水里有一块石头。'],
 ['打','dǎ','打扫 打开 打雷','clean up','🧹','我和爸爸打扫房间。'],
 ['左','zuǒ','左边 左手 左转','left','⬅️','小船在左边。'],
 ['右','yòu','右边 右手 右转','right','➡️','小鱼在右边。'],
 ['布','bù','花布 布丁 布置','patterned cloth','🧵','妈妈用花布做小包。'],
 ['叶','yè','叶子 绿叶 树叶','leaf','🍃','一片叶子落下来。'],
 ['电','diàn','电话 电灯 闪电','telephone','☎️','我给爷爷打电话。'],
 ['田','tián','稻田 农田 田园','rice field','🌾','稻田里有青蛙。'],
 ['头','tóu','头发 头痛 梳头','hair','💇','我的头发很短。'],
 ['瓜','guā','西瓜 木瓜 瓜果','watermelon','🍉','我和妹妹吃西瓜。'],
 ['鸟','niǎo','小鸟 鸟类 鸟笼','little bird','🐦','小鸟在树上唱歌。'],
 ['包','bāo','包子 钱包 书包','steamed bun','🥟','包子还很热。'],
 ['叫','jiào','呼叫 叫喊 叫门','call out','📣','小猫在呼叫妈妈。'],
 ['对','duì','对面 反对 对不起','opposite','🏠 ↔ 🏫','学校在我家对面。'],
 ['出','chū','出口 出门 出现','exit','🚪 ➡️','出口在右边。'],
 ['写','xiě','写字 写信 听写','write','✍️','我用笔写字。'],
 ['去','qù','出去 回去 上去','go out','🚶','我们出去看小鸟。'],
 ['外','wài','外面 外婆 门外','outside','🏠 🌳','外面下雨了。'],
 ['他','tā','他们 他人 其他','they','👦👦','他们一起玩球。'],
 ['耳','ěr','耳朵 耳机 耳环','ear','👂','兔子的耳朵很长。'],
 ['地','dì','草地 地上 土地','grass','🌱','草地上有一只小虫。'],
 ['虫','chóng','萤火虫 害虫 懒虫','firefly','✨ 🪲','萤火虫会发光。'],
 ['肉','ròu','鸡肉 肥肉 肉类','chicken','🍗','我爱吃鸡肉。'],
 ['舌','shé','舌头 舌尖 舌根','tongue','👅','小狗伸出舌头。'],
 ['竹','zhú','竹子 竹竿 竹林','bamboo','🎋','熊猫爱吃竹子。'],
 ['老','lǎo','老人 老师 老太太','older person','🧓','老人在公园里散步。'],
 ['扫','sǎo','扫地 打扫 大扫除','sweep','🧹','我帮妈妈扫地。'],
 ['吃','chī','吃饭 贪吃 吃喝玩乐','eat','🍚','我们一起吃饭。'],
 ['吸','xī','吸尘器 呼吸 吸引','vacuum cleaner','🧹','爸爸用吸尘器吸灰尘。']
];
const lex={},reading={};
for(const [c,py,words,en,icon,line] of rows){
 const list=words.split(' ');
 lex[c]=[py,list[0],en,icon,line,list];reading[c]=py;
}
// A clue is spoken as a whole in Mandarin. A square is filled by a single character.
const tile=(c,alts,pic,line,help,kind='word')=>({kind,c,options:c+alts,pic,line,help});
const shape=(c,alts,pic,help)=>tile(c,alts,pic,'□',help,'picture');
const stroke=(c,n,options)=>({kind:'stroke',c,n,options});
const count=c=>({kind:'count',c});
const route=(c,other,map)=>({kind:'route',c,other,map});
const sets=[
 ['Share & smile','分开少',[
   tile('分','公数','💯','□数','score'),
   tile('开','升门','🚪','□门','open the door'),
   tile('开','井少','😄','□心','happy'),
   tile('少','小数','🫙','瓶里的糖很□。','only a few sweets')
 ]],
 ['Stones & sounds','石打',[
   stroke('石',3,[1,2,3]),count('石'),stroke('打',3,[2,3,4]),count('打'),
   tile('打','石丁','💉','□针','get a shot'),tile('石','右打','🪨','□头','stone')
 ]],
 ['Which way?','左右',[
   shape('左','右','⬅️','left'),shape('右','左','➡️','right'),
   tile('左','右','⬅️ ✋','举起□手。','raise your left hand'),
   tile('右','左','✋ ➡️','举起□手。','raise your right hand')
 ]],
 ['In the fields','布叶电田',[
   tile('电','田叶布','⚡','闪□','lightning'),tile('田','布叶电','🌾','稻□','rice field'),
   tile('叶','电田布','🍃','□子','leaf'),tile('布','田电叶','🍮','□丁','pudding')
 ]],
 ['Spot the difference','头瓜鸟包',[
   shape('头','太大','👦','head'),shape('鸟','马乌','🐦','bird'),
   shape('包','泡抱','🥟','bun'),shape('瓜','爪孤','🍉','melon')
 ]],
 ['Out and about','叫对出写',[
   shape('出','对叫写','🚪 ➡️','exit'),shape('对','出写叫','✅','correct'),
   shape('叫','出写对','📣','call out'),shape('写','对出叫','✍️','write')
 ]],
 ['Going outside','去外',[
   route('去','外',['去外外外','去去去外','外外去去']),
   route('外','去',['外外去去','去外去去','去外外外']),
   tile('去','外','⬆️','上□','go up'),tile('外','去','🏠 🐕','□面','outside'),
   tile('外','去','👵','□婆','grandma'),tile('去','外','🚪 ➡️','出□','go out')
 ]],
 ['Listen closely','他耳',[
   stroke('他',1,[1,2,5]),stroke('他',5,[2,4,5]),
   tile('他','地也','👦👦','□们','they'),tile('耳','目日','👂','□朵','ear')
 ]],
 ['Under our feet','地虫',[
   tile('地','虫他','🌍','土□ · □球','land · Earth'),
   tile('虫','地中','🐛','毛□ · 书□','caterpillar · bookworm'),
   {kind:'order',c:'虫',swap:[2,3]},{kind:'order',c:'地',swap:[4,5]}
 ]],
 ['Find a path','肉',[route('肉','内',['肉内内内','肉肉内内','内肉肉肉']),shape('肉','内丙','🥩','meat')]],
 ['Build a character','舌',[
   tile('舌','古千','👅','千 + 口 = □','join the parts','build'),
   tile('千','干人','👅','□ + 口 = 舌','top part','build'),
   tile('口','日人','👅','千 + □ = 舌','bottom part','build')
 ]],
 ['Helpful hands','竹老扫',[
   tile('老','扫竹','👵','我帮□太太过马路。','an elderly lady'),
   tile('扫','竹老','🧹 🍂','姐姐在□树叶。','sweep the leaves'),
   tile('扫','竹老','🏡','我们一起打□房间。','clean the room'),
   tile('竹','老扫','🐼','熊猫爱吃□子。','bamboo')
 ]],
 ['Eat or sip?','吃吸',[
   tile('吃','吸','🍜','我□面。','eat noodles'),tile('吸','吃','🧃','用吸管□果汁。','sip through a straw'),
   tile('吃','吸','🥣','妹妹□饭。','eat rice'),tile('吸','吃','🥥','用吸管□椰子水。','sip coconut water'),
   tile('吸','吃','🥤','哥哥用吸管□饮料。','sip a drink'),tile('吃','吸','🥪','我□面包。','eat bread')
 ]]
].map(([title,w,review],i)=>({id:'B'+(i+1),title,w,r:w,review,book:'hanzi'}));
Object.assign(reading,{
 数:'shù',平:'píng',把:'bǎ',两:'liǎng',得:'de',许:'xǔ',杯:'bēi',油:'yóu',宝:'bǎo',块:'kuài',雷:'léi',和:'hé',房:'fáng',转:'zhuǎn',船:'chuán',
 丁:'dīng',置:'zhì',片:'piàn',落:'luò',灯:'dēng',闪:'shǎn',稻:'dào',农:'nóng',青:'qīng',蛙:'wā',痛:'tòng',梳:'shū',短:'duǎn',类:'lèi',笼:'lóng',钱:'qián',还:'hái',
 呼:'hū',喊:'hǎn',反:'fǎn',不:'bù',现:'xiàn',信:'xìn',笔:'bǐ',其:'qí',机:'jī',环:'huán',萤:'yíng',害:'hài',懒:'lǎn',光:'guāng',鸡:'jī',肥:'féi',
 尖:'jiān',根:'gēn',伸:'shēn',竿:'gān',林:'lín',熊:'xióng',太:'tài',散:'sàn',步:'bù',除:'chú',帮:'bāng',贪:'tān',尘:'chén',器:'qì',引:'yǐn',灰:'huī',
 瓶:'píng',糖:'táng',针:'zhēn',举:'jǔ',毛:'máo',千:'qiān',管:'guǎn',汁:'zhī',椰:'yē',饮:'yǐn',料:'liào',
 舌头:'shé tou',舌尖:'shé jiān',对不起:'duì bu qǐ',老太太:'lǎo tài tai',两个:'liǎng ge',我们:'wǒ men',玩乐:'wán lè',他们:'tā men',小虫:'xiǎo chóng',一片:'yí piàn'
});
// Short groups: trace, hear the tone, write again, then apply in context.
// A missed review returns after the other questions; its retry is practice only.
for(const set of sets){
 set.tasks=[...[...set.w].flatMap(c=>[{kind:'write',c},{kind:'tone',c},{kind:'write',c,again:true}]),...set.review];
 set.tasks.forEach((task,i)=>{task.id=set.id+'_'+i;task.unit=set.id;});
}
const cleared=(set,done)=>set.tasks.every(t=>done[t.id]===1);
function next(done){
 const set=sets.find(u=>!cleared(u,done));
 if(!set)return null;
 const pending=set.tasks.filter(t=>done[t.id]!==1);
 const task=pending.find(t=>done[t.id]!==-1)||pending[0];
 return {set,task};
}
// Once the book is clear, rotate familiar material by the device's local date.
// Date.UTC converts the calendar components to an ordinal, independent of DST.
function daily(done,day,count){
 const pending=next(done);
 if(pending)return pending;
 const [y,m,d]=day.split('-').map(Number);
 const ordinal=Math.floor(Date.UTC(y,m-1,d)/86400000);
 const round=Math.floor(count/3);
 const set=sets[(ordinal+round)%sets.length];
 const cycle=Math.floor(ordinal/sets.length);
 const character=set.w[cycle%set.w.length];
 const task=count%3===2?set.review[cycle%set.review.length]:
   set.tasks.find(t=>t.c===character&&t.kind===(count%3?'tone':'write'));
 return {set,task};
}
window.JonahHanzi={sets,lex,reading,next,cleared,daily};
})();
