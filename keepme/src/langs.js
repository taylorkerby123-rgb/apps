/* KeepMe language drills: Spanish conjugation generator + Chinese (HSK 1) vocab, pinyin and tone drills.
   Every generator returns question objects: {q, o?, a?, ans?, type:'mc'|'typed', why, lang} */
(function(g){
"use strict";
/* ================= SPANISH ================= */
const PERSONS = ['yo','tú','él/ella/Ud.','nosotros','vosotros','ellos/ellas/Uds.'];
const TENSES = {
  pres:{name:'Presente', en:'present'},
  pret:{name:'Pretérito', en:'preterite'},
  imp: {name:'Imperfecto', en:'imperfect'},
  fut: {name:'Futuro', en:'future'},
  cond:{name:'Condicional', en:'conditional'},
  subj:{name:'Presente de subjuntivo', en:'present subjunctive'}
};
// group: reg | stem | irr | spell. sc: stem change ('ie','ue','i','u-ue'). yo: irregular present yo form.
const VERBS = {
  hablar:{en:'to speak',group:'reg'}, comer:{en:'to eat',group:'reg'}, vivir:{en:'to live',group:'reg'},
  estudiar:{en:'to study',group:'reg'}, trabajar:{en:'to work',group:'reg'}, caminar:{en:'to walk',group:'reg'},
  necesitar:{en:'to need',group:'reg'}, tomar:{en:'to take/drink',group:'reg'}, llamar:{en:'to call',group:'reg'},
  aprender:{en:'to learn',group:'reg'}, beber:{en:'to drink',group:'reg'}, correr:{en:'to run',group:'reg'},
  comprender:{en:'to understand',group:'reg'}, escribir:{en:'to write',group:'reg'}, abrir:{en:'to open',group:'reg'},
  decidir:{en:'to decide',group:'reg'}, recibir:{en:'to receive',group:'reg'},
  buscar:{en:'to look for',group:'spell'}, llegar:{en:'to arrive',group:'spell'}, pagar:{en:'to pay',group:'spell'},
  leer:{en:'to read',group:'spell'},
  pensar:{en:'to think',group:'stem',sc:'ie'}, cerrar:{en:'to close',group:'stem',sc:'ie'}, empezar:{en:'to begin',group:'stem',sc:'ie'},
  preferir:{en:'to prefer',group:'stem',sc:'ie'}, volver:{en:'to return',group:'stem',sc:'ue'}, encontrar:{en:'to find',group:'stem',sc:'ue'},
  dormir:{en:'to sleep',group:'stem',sc:'ue'}, jugar:{en:'to play',group:'stem',sc:'u-ue'}, pedir:{en:'to ask for',group:'stem',sc:'i'},
  servir:{en:'to serve',group:'stem',sc:'i'}, repetir:{en:'to repeat',group:'stem',sc:'i'},
  querer:{en:'to want',group:'irr',sc:'ie'}, poder:{en:'to be able to',group:'irr',sc:'ue'},
  tener:{en:'to have',group:'irr',sc:'ie',yo:'tengo'}, venir:{en:'to come',group:'irr',sc:'ie',yo:'vengo'},
  decir:{en:'to say',group:'irr',sc:'i',yo:'digo'}, hacer:{en:'to do/make',group:'irr',yo:'hago'},
  poner:{en:'to put',group:'irr',yo:'pongo'}, salir:{en:'to leave',group:'irr',yo:'salgo'}, traer:{en:'to bring',group:'irr',yo:'traigo'},
  conocer:{en:'to know (someone)',group:'irr',yo:'conozco'}, saber:{en:'to know (facts)',group:'irr',yo:'sé'},
  ver:{en:'to see',group:'irr',yo:'veo'}, dar:{en:'to give',group:'irr',yo:'doy'},
  ser:{en:'to be (essential)',group:'irr'}, estar:{en:'to be (state/location)',group:'irr',yo:'estoy'}, ir:{en:'to go',group:'irr',yo:'voy'}
};
const FULL = {
  pres:{
    ser:['soy','eres','es','somos','sois','son'], estar:['estoy','estás','está','estamos','estáis','están'],
    ir:['voy','vas','va','vamos','vais','van'], dar:['doy','das','da','damos','dais','dan'], ver:['veo','ves','ve','vemos','veis','ven'],
    saber:['sé','sabes','sabe','sabemos','sabéis','saben']
  },
  pret:{
    ser:['fui','fuiste','fue','fuimos','fuisteis','fueron'], ir:['fui','fuiste','fue','fuimos','fuisteis','fueron'],
    dar:['di','diste','dio','dimos','disteis','dieron'], ver:['vi','viste','vio','vimos','visteis','vieron'],
    leer:['leí','leíste','leyó','leímos','leísteis','leyeron'], hacer:['hice','hiciste','hizo','hicimos','hicisteis','hicieron']
  },
  imp:{
    ser:['era','eras','era','éramos','erais','eran'], ir:['iba','ibas','iba','íbamos','ibais','iban'], ver:['veía','veías','veía','veíamos','veíais','veían']
  },
  subj:{
    ser:['sea','seas','sea','seamos','seáis','sean'], estar:['esté','estés','esté','estemos','estéis','estén'],
    ir:['vaya','vayas','vaya','vayamos','vayáis','vayan'], saber:['sepa','sepas','sepa','sepamos','sepáis','sepan'],
    dar:['dé','des','dé','demos','deis','den']
  }
};
const STRONG_PRET = {estar:'estuv',tener:'tuv',poder:'pud',poner:'pus',saber:'sup',querer:'quis',venir:'vin',decir:'dij',traer:'traj'};
const FUT_STEM = {tener:'tendr',venir:'vendr',poner:'pondr',salir:'saldr',poder:'podr',saber:'sabr',querer:'querr',hacer:'har',decir:'dir'};

const END = {
  pres:{ar:['o','as','a','amos','áis','an'], er:['o','es','e','emos','éis','en'], ir:['o','es','e','imos','ís','en']},
  pret:{ar:['é','aste','ó','amos','asteis','aron'], er:['í','iste','ió','imos','isteis','ieron'], ir:['í','iste','ió','imos','isteis','ieron']},
  imp: {ar:['aba','abas','aba','ábamos','abais','aban'], er:['ía','ías','ía','íamos','íais','ían'], ir:['ía','ías','ía','íamos','íais','ían']},
  subj:{ar:['e','es','e','emos','éis','en'], er:['a','as','a','amos','áis','an'], ir:['a','as','a','amos','áis','an']}
};
const FUT_END=['é','ás','á','emos','éis','án'], COND_END=['ía','ías','ía','íamos','íais','ían'];

function cls(inf){ return inf.slice(-2); }
function stemOf(inf){ return inf.slice(0,-2); }
function lastIdx(s, ch){ return s.lastIndexOf(ch); }
function bootStem(inf){
  const v=VERBS[inf], st=stemOf(inf); if(!v||!v.sc) return st;
  if(v.sc==='u-ue'){ const i=lastIdx(st,'u'); return st.slice(0,i)+'ue'+st.slice(i+1); }
  if(v.sc==='ie'){ const i=lastIdx(st,'e'); return st.slice(0,i)+'ie'+st.slice(i+1); }
  if(v.sc==='ue'){ const i=lastIdx(st,'o'); return st.slice(0,i)+'ue'+st.slice(i+1); }
  if(v.sc==='i'){ const i=lastIdx(st,'e'); return st.slice(0,i)+'i'+st.slice(i+1); }
  return st;
}
// -ir stem changers: e->i, o->u in 3rd-person preterite and nos/vos subjunctive
function irShift(inf){
  const st=stemOf(inf), v=VERBS[inf];
  if(cls(inf)!=='ir'||!v||!v.sc) return st;
  if(v.sc==='ue'){ const i=lastIdx(st,'o'); return st.slice(0,i)+'u'+st.slice(i+1); }
  const i=lastIdx(st,'e'); return st.slice(0,i)+'i'+st.slice(i+1);
}
function spellFront(stem, nextVowel){ // keep hard sounds before e/i in -ar verbs
  if(nextVowel!=='e' && nextVowel!=='é') return stem;
  if(/c$/.test(stem)) return stem.slice(0,-1)+'qu';
  if(/g$/.test(stem)) return stem.slice(0,-1)+'gu';
  if(/z$/.test(stem)) return stem.slice(0,-1)+'c';
  return stem;
}
function present(inf){
  if(FULL.pres[inf]) return FULL.pres[inf].slice();
  const c=cls(inf), e=END.pres[c], st=stemOf(inf), bs=bootStem(inf), v=VERBS[inf]||{};
  const out=e.map((en,i)=> ([0,1,2,5].includes(i)? bs : st)+en);
  if(v.yo) out[0]=v.yo;
  return out;
}
function preterite(inf){
  if(FULL.pret[inf]) return FULL.pret[inf].slice();
  if(STRONG_PRET[inf]){
    const s=STRONG_PRET[inf], j=/j$/.test(s);
    return [s+'e', s+'iste', s+'o', s+'imos', s+'isteis', s+(j?'eron':'ieron')];
  }
  const c=cls(inf), e=END.pret[c], st=stemOf(inf);
  const out=e.map(en=>st+en);
  if(c==='ar') out[0]=spellFront(st,'é')+'é';
  if(c==='ir' && VERBS[inf] && VERBS[inf].sc){ const s3=irShift(inf); out[2]=s3+'ió'; out[5]=s3+'ieron'; }
  return out;
}
function imperfect(inf){
  if(FULL.imp[inf]) return FULL.imp[inf].slice();
  const c=cls(inf); return END.imp[c].map(en=>stemOf(inf)+en);
}
function future(inf){ const s=FUT_STEM[inf]||inf; return FUT_END.map(e=>s+e); }
function conditional(inf){ const s=FUT_STEM[inf]||inf; return COND_END.map(e=>s+e); }
function subjunctive(inf){
  if(FULL.subj[inf]) return FULL.subj[inf].slice();
  const c=cls(inf), v=VERBS[inf]||{}, e=END.subj[c];
  const yo=present(inf)[0], yoStem=yo.replace(/o$/,'');
  const yoIrregular = !!v.yo;
  return e.map((en,i)=>{
    let s;
    if(yoIrregular || !v.sc || [0,1,2,5].includes(i)) s=yoStem;
    else if(c==='ir') s=irShift(inf);
    else s=stemOf(inf);
    if(c==='ar') s=spellFront(s, en[0]);
    return s+en;
  });
}
const CONJ = {pres:present, pret:preterite, imp:imperfect, fut:future, cond:conditional, subj:subjunctive};
function conjugate(inf, tense){ return CONJ[tense](inf); }

function rnd(n){ return Math.floor(Math.random()*n); }
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function pick(a){ return a[rnd(a.length)]; }

function verbsFor(groups){ return Object.keys(VERBS).filter(k=>!groups||!groups.length||groups.includes(VERBS[k].group)); }

/* opts: {tenses:[], groups:[], verbs:[], vosotros:false, n:10, typed:true} */
function spanishDrill(opts){
  opts=opts||{};
  const tenses=(opts.tenses&&opts.tenses.length)?opts.tenses:['pres'];
  let verbs=(opts.verbs&&opts.verbs.length)?opts.verbs.filter(v=>VERBS[v]):verbsFor(opts.groups);
  if(!verbs.length) verbs=verbsFor();
  const persons=[0,1,2,3,5].concat(opts.vosotros?[4]:[]);
  const n=opts.n||10, out=[], seen=new Set();
  let guard=0;
  while(out.length<n && guard++<500){
    const inf=pick(verbs), t=pick(tenses), p=pick(persons);
    const key=inf+t+p; if(seen.has(key)) continue; seen.add(key);
    const forms=conjugate(inf,t), ans=forms[p];
    const why = `${inf} (${VERBS[inf].en}), ${TENSES[t].en}: ${persons.filter(i=>i!==4||opts.vosotros).map(i=>PERSONS[i].split('/')[0]+' '+forms[i]).join(', ')}`;
    const prompt = `${PERSONS[p]} · ${inf.toUpperCase()}`;
    const sub = TENSES[t].name;
    if(opts.typed!==false){
      out.push({type:'typed', lang:'es', q:prompt, sub, ans:[ans], why, id:'es:'+key});
    } else {
      // distractors: other persons same tense, same person other tense
      const pool=new Set();
      persons.forEach(i=>{ if(forms[i]!==ans) pool.add(forms[i]); });
      Object.keys(CONJ).forEach(tt=>{ if(tt!==t){ const f=conjugate(inf,tt)[p]; if(f!==ans) pool.add(f);} });
      const ds=shuffle([...pool]).slice(0,3);
      const o=shuffle([ans].concat(ds));
      out.push({type:'mc', lang:'es', q:prompt, sub, o, a:o.indexOf(ans), why, id:'es:'+key});
    }
  }
  return out;
}

/* ================= CHINESE (HSK 1) =================
   s = syllables separated by spaces, '_' marks a word break in display. */
const HSK1 = [
['爱','ài','to love'],['八','bā','eight'],['爸爸','bà ba','dad'],['杯子','bēi zi','cup'],['北京','Běi jīng','Beijing'],
['本','běn','measure word for books'],['不','bù','not'],['不客气','bú kè qi','you’re welcome'],['菜','cài','dish; vegetable'],['茶','chá','tea'],
['吃','chī','to eat'],['出租车','chū zū chē','taxi'],['打电话','dǎ_diàn huà','to make a phone call'],['大','dà','big'],['的','de','possessive particle'],
['点','diǎn','o’clock'],['电脑','diàn nǎo','computer'],['电视','diàn shì','television'],['电影','diàn yǐng','movie'],['东西','dōng xi','thing'],
['都','dōu','all; both'],['读','dú','to read'],['对不起','duì bu qǐ','sorry'],['多','duō','many; much'],['多少','duō shao','how many; how much'],
['儿子','ér zi','son'],['二','èr','two'],['饭店','fàn diàn','restaurant; hotel'],['飞机','fēi jī','airplane'],['分钟','fēn zhōng','minute'],
['高兴','gāo xìng','happy; glad'],['个','gè','general measure word'],['工作','gōng zuò','to work; job'],['狗','gǒu','dog'],['汉语','Hàn yǔ','Chinese language'],
['好','hǎo','good'],['喝','hē','to drink'],['和','hé','and'],['很','hěn','very'],['后面','hòu miàn','behind'],
['回','huí','to return'],['会','huì','can; know how to'],['火车站','huǒ chē zhàn','train station'],['几','jǐ','how many (small number)'],['家','jiā','home; family'],
['叫','jiào','to be called'],['今天','jīn tiān','today'],['九','jiǔ','nine'],['开','kāi','to open; to drive'],['看','kàn','to look; to watch'],
['看见','kàn jiàn','to see'],['块','kuài','measure word for money (yuan)'],['来','lái','to come'],['老师','lǎo shī','teacher'],['了','le','completed-action particle'],
['冷','lěng','cold'],['里','lǐ','inside'],['零','líng','zero'],['六','liù','six'],['妈妈','mā ma','mom'],
['吗','ma','yes/no question particle'],['买','mǎi','to buy'],['猫','māo','cat'],['没','méi','not (have)'],['没关系','méi guān xi','it doesn’t matter'],
['米饭','mǐ fàn','cooked rice'],['明天','míng tiān','tomorrow'],['名字','míng zi','name'],['哪','nǎ','which'],['那','nà','that'],
['呢','ne','follow-up question particle'],['能','néng','can; be able to'],['你','nǐ','you'],['年','nián','year'],['女儿','nǚ ér','daughter'],
['朋友','péng you','friend'],['漂亮','piào liang','pretty'],['苹果','píng guǒ','apple'],['七','qī','seven'],['前面','qián miàn','in front'],
['钱','qián','money'],['请','qǐng','please; to invite'],['去','qù','to go'],['热','rè','hot'],['人','rén','person'],
['认识','rèn shi','to know (a person)'],['三','sān','three'],['商店','shāng diàn','store'],['上','shàng','up; on'],['上午','shàng wǔ','morning'],
['少','shǎo','few; little'],['谁','shéi','who'],['什么','shén me','what'],['十','shí','ten'],['时候','shí hou','time; moment'],
['是','shì','to be'],['书','shū','book'],['水','shuǐ','water'],['水果','shuǐ guǒ','fruit'],['睡觉','shuì jiào','to sleep'],
['说','shuō','to speak'],['四','sì','four'],['岁','suì','years old'],['他','tā','he; him'],['她','tā','she; her'],
['太','tài','too (much)'],['天气','tiān qì','weather'],['听','tīng','to listen'],['同学','tóng xué','classmate'],['喂','wèi','hello (on the phone)'],
['我','wǒ','I; me'],['我们','wǒ men','we; us'],['五','wǔ','five'],['喜欢','xǐ huan','to like'],['下','xià','down; below'],
['下午','xià wǔ','afternoon'],['下雨','xià yǔ','to rain'],['先生','xiān sheng','Mr.; sir'],['现在','xiàn zài','now'],['想','xiǎng','to want; to think'],
['小','xiǎo','small'],['小姐','xiǎo jiě','Miss; young lady'],['些','xiē','some'],['写','xiě','to write'],['谢谢','xiè xie','thank you'],
['星期','xīng qī','week'],['学生','xué sheng','student'],['学习','xué xí','to study'],['学校','xué xiào','school'],['一','yī','one'],
['衣服','yī fu','clothes'],['医生','yī shēng','doctor'],['医院','yī yuàn','hospital'],['椅子','yǐ zi','chair'],['有','yǒu','to have'],
['月','yuè','month; moon'],['在','zài','at; in'],['再见','zài jiàn','goodbye'],['怎么','zěn me','how'],['怎么样','zěn me yàng','how about; how is it'],
['这','zhè','this'],['中国','Zhōng guó','China'],['中午','zhōng wǔ','noon'],['住','zhù','to live (reside)'],['桌子','zhuō zi','table; desk'],
['字','zì','character (written)'],['昨天','zuó tiān','yesterday'],['坐','zuò','to sit'],['做','zuò','to do; to make']
].map(([h,s,en])=>({h,s,en}));
const ZH_SETS = {
  all:{name:'All HSK 1 words', f:()=>true},
  numbers:{name:'Numbers', f:w=>'零 一 二 三 四 五 六 七 八 九 十 几 多少 岁 块'.split(' ').includes(w.h)},
  people:{name:'People & family', f:w=>'爸爸 妈妈 儿子 女儿 朋友 老师 学生 同学 医生 人 先生 小姐 他 她 我 我们 你 谁'.split(' ').includes(w.h)},
  verbs:{name:'Everyday verbs', f:w=>/^to /.test(w.en)},
  phrases:{name:'Polite phrases', f:w=>/thank|sorry|welcome|goodbye|matter|hello|please/.test(w.en)},
  time:{name:'Time & dates', f:w=>'点 分钟 今天 明天 昨天 年 上午 下午 中午 时候 现在 星期 月 几'.split(' ').includes(w.h)}
};
const TONEMAP = {a:'āáǎàa', e:'ēéěèe', i:'īíǐìi', o:'ōóǒòo', u:'ūúǔùu', ü:'ǖǘǚǜü'};
const MARK2 = {}; Object.keys(TONEMAP).forEach(base=>{ [...TONEMAP[base]].forEach((ch,i)=>{ if(i<4) MARK2[ch]={base, tone:i+1}; }); });
function sylTone(syl){ for(const ch of syl.toLowerCase()){ if(MARK2[ch]) return MARK2[ch].tone; } return 5; }
function sylBase(syl){ return [...syl].map(ch=>{ const lo=ch.toLowerCase(); const m=MARK2[lo]; if(!m) return ch; return ch===lo?m.base:m.base.toUpperCase(); }).join(''); }
function setTone(syl, tone){
  const base=sylBase(syl), lo=base.toLowerCase();
  if(tone===5) return base;
  // standard placement: a/e first; 'ou' -> o; else last vowel
  let idx=-1;
  if(lo.includes('a')) idx=lo.indexOf('a'); else if(lo.includes('e')) idx=lo.indexOf('e'); else if(lo.includes('ou')) idx=lo.indexOf('o');
  else { for(let i=lo.length-1;i>=0;i--){ if('iouü'.includes(lo[i])){ idx=i; break; } } }
  if(idx<0) return base;
  const ch=lo[idx]; const marked=TONEMAP[ch][tone-1];
  const out=base.split(''); out[idx]= base[idx]===ch? marked : marked.toUpperCase(); return out.join('');
}
function displayPinyin(s){
  return s.split('_').map(word=>{
    const syls=word.trim().split(/\s+/);
    return syls.map((y,i)=> (i>0 && /^[aeoāáǎàēéěèōóǒò]/i.test(y)) ? "'"+y : y).join('');
  }).join(' ');
}
function toneSeq(str){ // tones in order from marked pinyin OR numbered pinyin (ni3hao3)
  const t=[]; for(const ch of str.toLowerCase()){ if(MARK2[ch]) t.push(MARK2[ch].tone); else if(/[1-4]/.test(ch)) t.push(+ch); }
  return t;
}
function toneless(str){ return sylBase(str).toLowerCase().replace(/v/g,'ü').replace(/u:/g,'ü').replace(/[^a-zü]/g,''); }
function checkPinyin(input, answerS, strictTones){
  const want=displayPinyin(answerS);
  if(toneless(input)!==toneless(want)) return {ok:false};
  const a=toneSeq(want), b=toneSeq(input).filter(x=>x!==5);
  const tonesOk = a.length===b.length && a.every((x,i)=>x===b[i]);
  return {ok: strictTones? tonesOk : true, tonesOk};
}
function wrongTones(w){
  const syls=w.s.replace(/_/g,' ').split(/\s+/);
  const toned=syls.map((y,i)=>[i,sylTone(y)]).filter(x=>x[1]!==5);
  const out=new Set(); const right=displayPinyin(w.s);
  let guard=0;
  while(out.size<3 && guard++<40){
    const [i]=pick(toned.length?toned:[[0,1]]);
    const newT=pick([1,2,3,4].filter(x=>x!==sylTone(syls[i])));
    const parts=w.s.split(/(\s+|_)/); // keep separators
    let k=-1; const rebuilt=parts.map(p=>{ if(/^(\s+|_)$/.test(p)||p==='') return p; k++; return k===i? setTone(p,newT): p; }).join('');
    const d=displayPinyin(rebuilt); if(d!==right) out.add(d);
  }
  return [...out];
}
/* opts: {set:'all', modes:['meaning','char','tone','typed'], n:10, strictTones:true} */
function chineseDrill(opts){
  opts=opts||{};
  const words=HSK1.filter((ZH_SETS[opts.set]||ZH_SETS.all).f);
  const modes=(opts.modes&&opts.modes.length)?opts.modes:['meaning','char','tone'];
  const n=opts.n||10, out=[], used=new Set(); let guard=0;
  while(out.length<n && guard++<400){
    const w=pick(words), m=pick(modes), key=w.h+m; if(used.has(key)) continue; used.add(key);
    const py=displayPinyin(w.s), why=`${w.h} · ${py} · ${w.en}`;
    if(m==='meaning'){
      const o=shuffle([w.en].concat(shuffle(HSK1.filter(x=>x.en!==w.en)).slice(0,3).map(x=>x.en)));
      out.push({type:'mc',lang:'zh',q:w.h,sub:'What does it mean?',o,a:o.indexOf(w.en),why,id:'zh:'+key,big:true});
    } else if(m==='char'){
      const o=shuffle([w.h].concat(shuffle(HSK1.filter(x=>x.h!==w.h && x.h.length===w.h.length).concat(HSK1.filter(x=>x.h!==w.h))).filter((x,i,a)=>a.findIndex(y=>y.h===x.h)===i).slice(0,3).map(x=>x.h)));
      out.push({type:'mc',lang:'zh',q:w.en,sub:'Pick the characters',o,a:o.indexOf(w.h),why,id:'zh:'+key,bigOpts:true});
    } else if(m==='tone'){
      const ds=wrongTones(w); if(ds.length<2) continue;
      const o=shuffle([py].concat(ds));
      out.push({type:'mc',lang:'zh',q:w.h,sub:'Pick the right tones',o,a:o.indexOf(py),why,id:'zh:'+key,big:true});
    } else if(m==='typed'){
      out.push({type:'typed',lang:'zh',q:w.h,sub:'Type the pinyin (tone marks or numbers: ni3 hao3)',ans:[w.s],why,id:'zh:'+key,big:true,pinyin:true});
    }
  }
  return out;
}

/* ================= typed answer checking ================= */
function stripAccents(s){ return s.normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
function normal(s){ return s.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!?¡¿]/g,''); }
/* returns {ok, close, note} ; accentMode: 'strict' | 'forgive' */
function checkTyped(q, input, opts){
  opts=opts||{};
  if(q.pinyin){ const r=checkPinyin(input, q.ans[0], opts.strictTones!==false); return {ok:r.ok, close:!r.ok && r.tonesOk===false && toneless(input)===toneless(displayPinyin(q.ans[0])), note: (!r.tonesOk && r.ok)?'Check your tones: '+displayPinyin(q.ans[0]):''}; }
  const inp=normal(input);
  for(const a of q.ans){
    const ans=normal(a);
    if(inp===ans) return {ok:true};
    if(stripAccents(inp)===stripAccents(ans)){
      if(opts.accents==='strict') return {ok:false, close:true, note:'So close: watch the accent → '+a};
      return {ok:true, note:'Accent check: '+a};
    }
  }
  return {ok:false};
}

g.SGLang = {VERBS, TENSES, PERSONS, conjugate, spanishDrill, HSK1, ZH_SETS, chineseDrill, displayPinyin, checkTyped, checkPinyin, verbsFor};
})(typeof window!=='undefined'?window:globalThis);
