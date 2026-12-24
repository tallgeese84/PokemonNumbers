/* Hanzi practice · independent of the 50-write course. The order of
   sets and the character targets follow the family's print workbook. */
(() => {
'use strict';
// Character, reading, three useful words, first word in English, clue, short reading.
const rows=[
 // Part 1 · two to four strokes. 飞 and 天 are listed in the contents;
 // the exercises for those two lessons are new (missing page pairs).
 ['人','rén','大人 华人 男人','grown-up','🧑','小孩和大人一起看书。'],
 ['刀','dāo','刀子 菜刀 剪刀','knife','🔪','爸爸用刀子切西瓜。'],
 ['女','nǚ','女子 女儿 女人','woman','👩','那名女子在看书。'],
 ['口','kǒu','口水 口红 门口','saliva','🤤','小狗看见肉就流口水。'],
 ['土','tǔ','土地 泥土 黄土','land','🌱','这片土地上有很多树。'],
 ['山','shān','山坡 高山 爬山','hillside','⛰️','山坡上有一只羊。'],
 ['门','mén','门口 门牙 房门','doorway','🚪','小猫坐在门口。'],
 ['马','mǎ','马儿 马路 骑马','horse','🐎','马儿在草地上跑。'],
 ['飞','fēi','飞机 飞鸟 飞走','airplane','✈️','飞机飞上天空。'],
 ['大','dà','大地 大家 大声','the earth','🌏','阳光照着大地。'],
 ['小','xiǎo','小孩 小猫 小心','child','🧒','小孩在玩球。'],
 ['上','shàng','上学 上午 地上','go to school','🏫','我背着书包去上学。'],
 ['下','xià','下面 下来 下课','underneath','⬇️','小兔在桌子下面。'],
 ['王','wáng','国王 王子 王后','king','🤴','国王骑着白马。'],
 ['天','tiān','天空 今天 明天','sky','🌤️','天空中有白云。'],
 ['云','yún','云朵 白云 乌云','cloud','☁️','那片云朵像一只羊。'],
 ['木','mù','木材 木板 树木','timber','🪵','爸爸用木材做小船。'],
 ['车','chē','汽车 车辆 马车','car','🚗','一辆汽车开过来。'],
 ['牙','yá','牙齿 牙膏 刷牙','teeth','🦷','我的牙齿很白。'],
 ['水','shuǐ','水灾 喝水 开水','flood','🌊','大雨引发了水灾。'],
 ['火','huǒ','火车 火柴 火把','train','🚂','火车开进山洞。'],
 ['牛','niú','牛奶 黄牛 蜗牛','milk','🥛','我每天喝牛奶。'],
 ['手','shǒu','手指 手表 手帕','finger','☝️','我用手指写字。'],
 ['毛','máo','羽毛 毛发 毛巾','feather','🪶','地上有一根羽毛。'],
 ['公','gōng','公园 公司 外公','park','🏞️','我和外公去公园。'],
 ['日','rì','日出 日期 生日','sunrise','🌅','我们去海边看日出。'],
 ['月','yuè','月亮 月饼 星月','moon','🌙','月亮像小船。'],
 ['风','fēng','刮风 风雨 风筝','wind blowing','🌬️','外面刮风了。'],
 ['心','xīn','担心 好心 心情','worry','😟','别担心，我来帮你。'],
 ['尺','chǐ','长尺 尺寸 公尺','long ruler','📏','我用长尺画线。'],
 ['书','shū','书包 书本 图书','schoolbag','🎒','书包里有三本书。'],
 ['长','cháng','长短 长方形 长颈鹿','length','📏','我们来比一比绳子的长短。'],
 // Part 2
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
// The two pictures are stored big/small or above/below. The selected
// picture gets an outline; the child supplies the Chinese comparison.
const compare=(c,pics,name,help,flip=false)=>({kind:'compare',c,pics,name,help,flip});
const match=(c,word,others,pic,help)=>({kind:'match',c,word,options:[word,...others],pic,help});
const first=[
 ['First pictures','人刀女口土山',[
   shape('刀','口山','🔪','knife'),shape('口','人土','👄','mouth'),
   shape('山','女刀','⛰️','mountain'),shape('人','山口','🧍','person'),
   shape('土','口女','🌱','soil'),shape('女','土刀','👧','girl')
 ]],
 ['On the move','门马飞',[
   shape('门','马飞','🚪','door'),tile('马','门飞','🏇','骑□','ride a horse'),
   tile('飞','马门','✈️','□机','airplane'),tile('飞','门马','🐦','小鸟□走了。','the bird flew away')
 ]],
 ['Big or small?','大小',[
   compare('大',['🐇','🐛'],'兔子','rabbit'),
   compare('小',['🍉','🍎'],'苹果','apple'),
   compare('大',['🚚','🚗'],'卡车','truck',true)
 ]],
 ['Above or below?','上下',[
   compare('上',['🐈','🐇'],'小猫','cat'),compare('下',['🐈','🐇'],'小兔','rabbit'),
   compare('下',['🐦','🦆'],'小鸭','duck'),compare('上',['🐦','🦆'],'小鸟','bird')
 ]],
 ['At the palace','王',[
   stroke('王',2,[2,3]),count('王'),
   tile('王','天土','🏰','□宫','palace'),tile('王','土天','👸','□后','queen'),
   tile('王','天土','🤴','国□','king')
 ]],
 ['Look up','天',[
   shape('天','大王','🌤️','sky'),count('天'),
   tile('天','大王','🛫','飞机飞上□空。','into the sky')
 ]],
 ['Clouds & wood','云木',[
   route('云','木',['云云木木','木云云木','木木云云']),
   route('木','云',['木云云云','木木木云','云云木木']),
   tile('云','木','☁️','白□','white cloud'),tile('木','云','🪵','□板','wooden board')
 ]],
 ['Which vehicle?','车',[
   match('车','火车',['马车','汽车'],'🚂','train'),
   match('车','汽车',['自行车','火车'],'🚗','car'),
   match('车','自行车',['火车','马车'],'🚲','bicycle'),
   match('车','马车',['汽车','自行车'],'🐎 🛞','horse carriage')
 ]],
 ['One shared word','牙水火',[
   tile('牙','水火','🪥','刷□ · □刷','brush teeth · toothbrush'),
   tile('水','火牙','🥛 🍎','喝□ · □果','drink water · fruit'),
   tile('火','牙水','🔥','□柴 · □把','matches · torch')
 ]],
 ['Words with 牛','牛',[
   match('牛','水牛',['牛奶','蜗牛'],'🐃','water buffalo'),
   match('牛','牛奶',['牛排','水牛'],'🥛','milk'),
   match('牛','牛排',['蜗牛','牛奶'],'🥩','steak'),
   match('牛','蜗牛',['水牛','牛排'],'🐌','snail')
 ]],
 ['Stroke by stroke','手毛公',[
   {kind:'order',c:'手',swap:[2,3]},{kind:'order',c:'公',swap:[1,2]},
   {kind:'order',c:'毛',swap:[1,3]}
 ]],
 ['Day & night','日月风',[
   tile('月','日风','🌙','天上有弯弯的□亮。','a crescent moon'),
   tile('日','月风','🎂','今天是弟弟的生□。','birthday'),
   tile('风','日月','🪁','我们去放□筝。','fly a kite')
 ]],
 ['Heart & feelings','心',[
   shape('心','手口','🫀','heart'),
   match('心','开心',['伤心','担心'],'😄','happy'),
   match('心','担心',['伤心','开心'],'😟','worried'),
   match('心','伤心',['开心','担心'],'😢','sad')
 ]],
 ['Read the picture','尺书长',[
   tile('书','车','🧒 📖','弟弟在看□。','reading a book'),
   tile('尺','书','📏 ✏️','妹妹拿着□和笔。','ruler and pencil'),
   tile('长','大','🦒','它的脖子很□。','a giraffe’s neck')
 ]]
];
const second=[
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
];
// Never renumber the original B sets: saved progress uses these IDs.
const sets=[first,second].flatMap((part,p)=>part.map(([title,w,review],i)=>({
 id:(p?'B':'A')+(i+1),part:p+1,title,w,r:w,review,book:'hanzi'
})));
Object.assign(reading,{
 孩:'hái',男:'nán',切:'qiē',剪:'jiǎn',那:'nà',见:'jiàn',就:'jiù',流:'liú',黄:'huáng',坡:'pō',高:'gāo',爬:'pá',跑:'pǎo',骑:'qí',空:'kōng',阳:'yáng',照:'zhào',着:'zhe',背:'bēi',午:'wǔ',
 国:'guó',像:'xiàng',乌:'wū',材:'cái',板:'bǎn',汽:'qì',辆:'liàng',齿:'chǐ',膏:'gāo',刷:'shuā',灾:'zāi',进:'jìn',洞:'dòng',柴:'chái',蜗:'wō',表:'biǎo',帕:'pà',羽:'yǔ',巾:'jīn',司:'sī',
 海:'hǎi',饼:'bǐng',刮:'guā',筝:'zhēng',担:'dān',别:'bié',情:'qíng',线:'xiàn',寸:'cùn',图:'tú',比:'bǐ',绳:'shéng',方:'fāng',形:'xíng',颈:'jǐng',鹿:'lù',卡:'kǎ',宫:'gōng',自:'zì',行:'xíng',排:'pái',弯:'wān',伤:'shāng',它:'tā',脖:'bó',
 较:'jiào',兔子:'tù zi',刀子:'dāo zi',马儿:'mǎ ér',桌子:'zhuō zi',王子:'wáng zǐ',毛发:'máo fà',风筝:'fēng zheng',绳子:'shéng zi',脖子:'bó zi',尺寸:'chǐ cun',长短:'cháng duǎn',长方形:'cháng fāng xíng',长颈鹿:'cháng jǐng lù',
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
