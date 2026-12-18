/* KeepMe core: dates, schedules, creature care simulation, question selection, creature voice. No DOM. */
(function(g){
"use strict";
const DAY=86400000, HOUR=3600000;
function dkey(d){ d=d instanceof Date?d:new Date(d); const m=d.getMonth()+1, dd=d.getDate(); return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(dd<10?'0':'')+dd; }
function parseKey(k){ const [y,m,d]=k.split('-').map(Number); return new Date(y,m-1,d); }
function addDays(k,n){ const d=parseKey(k); d.setDate(d.getDate()+n); return dkey(d); }
function today(){ return dkey(new Date()); }
function fmtDate(k){ return parseKey(k).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}); }
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

/* ---------- species ---------- */
const SPECIES = {
  otter:      {name:'Otter',       edition:'OTTER EDITION',       color:'#2B6BF0', decal:'waves',   food:'fish',   snack:'a fresh fish',   sound:'*squeak squeak*', home:'the river',  play:'splashing', clean:'a river rinse'},
  frog:       {name:'Frog',        edition:'FROG EDITION',        color:'#1AB21C', decal:'lily',    food:'flies',  snack:'a crunchy fly',  sound:'*ribbit*',        home:'my lily pad', play:'hopping',   clean:'a pond dip'},
  flamingo:   {name:'Flamingo',    edition:'FLAMINGO EDITION',    color:'#FF3FA4', decal:'feather', food:'shrimp', snack:'some pink shrimp', sound:'*honk honk*',   home:'the lagoon',  play:'dancing',   clean:'a feather fluff'},
  hummingbird:{name:'Hummingbird', edition:'HUMMINGBIRD EDITION', color:'#12B5B0', decal:'flower',  food:'nectar', snack:'a sip of nectar', sound:'*bzzzzz*',      home:'the feeder',  play:'zooming',   clean:'a dewdrop bath'}
};
const NAMES = {otter:['Pip','Ripple','Mochi','Otto','Clam'], frog:['Lily','Hopper','Kermie','Bean','Toad'], flamingo:['Rosie','Flora','Pinky','Stilts','Coral'], hummingbird:['Zip','Buzz','Nectar','Blur','Kiwi']};

/* ---------- schedules ---------- */
// task.schedule: {type:'once'|'repeat', start, end, days:[0-6]}
function activeOn(task, k){
  const s=task.schedule||{}; if(task.archived) return false;
  if(!s.start || k<s.start || (s.end && k>s.end)) return false;
  if(s.type==='repeat'){ const wd=parseKey(k).getDay(); return (s.days||[1,2,3,4,5]).includes(wd); }
  return true;
}
function passedOn(done, sid, task, k){
  return done.some(d=>d.studentId===sid && d.taskId===task.id && d.passed && (task.schedule.type==='once' || d.date===k));
}
function dueToday(tasks, done, sid, k){
  k=k||today();
  return tasks.filter(t=>activeOn(t,k)).map(t=>({task:t, done:passedOn(done,sid,t,k)}));
}
function schoolDay(tasks, k){ return tasks.some(t=>activeOn(t,k)); }

/* ---------- creature simulation ----------
   meters 0..100. Decays 2.5/hour, but only during days the class has something assigned (weekends and breaks are naps). */
const RATE=2.5;
function simulate(pet, tasks, now, settings){
  now=now||Date.now(); settings=settings||{};
  const p=JSON.parse(JSON.stringify(pet));
  if(!p.meters) p.meters={food:80,play:80,clean:80};
  let t=p.updated||now;
  if(p.stage==='egg' || !tasks.length){ p.updated=now; return p; }
  let guard=0;
  while(t<now && guard++<120){
    const d=new Date(t); const next=Math.min(now, new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime());
    if(schoolDay(tasks, dkey(d))){
      const hrs=(next-t)/HOUR, loss=hrs*RATE;
      for(const m of ['food','play','clean']) p.meters[m]=Math.max(0, p.meters[m]-loss);
      const allZero=['food','play','clean'].every(m=>p.meters[m]<=0);
      if(allZero){ p.zeroHours=(p.zeroHours||0)+hrs; }
    }
    t=next;
  }
  if(settings.canFaint!==false && (p.zeroHours||0)>=24) p.fainted=true;
  p.updated=now; return p;
}
function careFor(pet, needs, amount){
  const p=JSON.parse(JSON.stringify(pet)); amount=amount||100;
  needs.forEach(n=>{ p.meters[n]=Math.min(100,(p.meters[n]||0)+amount); });
  if(p.fainted){ p.fainted=false; ['food','play','clean'].forEach(n=>{ p.meters[n]=Math.max(p.meters[n],35); }); }
  p.zeroHours=0;
  return p;
}
function stageFor(careDays){ const n=(careDays||[]).length; return n===0?'egg': n<5?'baby': n<20?'kid':'adult'; }
function nextStage(careDays){ const n=(careDays||[]).length; return n===0?{name:'hatch',left:1}: n<5?{name:'kid',left:5-n}: n<20?{name:'adult',left:20-n}: null; }
function health(p){ const m=p.meters||{}; return Math.round(((m.food||0)+(m.play||0)+(m.clean||0))/3); }
function status(p){
  if(p.stage==='egg') return 'egg';
  if(p.fainted) return 'fainted';
  const h=health(p), lo=Math.min(p.meters.food,p.meters.play,p.meters.clean);
  if(h<15) return 'sick';
  if(lo<30) return 'needy';
  if(h>=70) return 'thriving';
  return 'okay';
}
function mood(p, now){
  const st=status(p); const hr=new Date(now||Date.now()).getHours();
  if(st==='egg') return 'egg';
  if(st==='fainted') return 'fainted';
  if(st==='sick') return 'sick';
  if(hr>=22||hr<6) return 'sleep';
  if(st==='needy') return 'sad';
  return st==='thriving'?'happy':'ok';
}
function lowestNeed(p){ return ['food','play','clean'].sort((a,b)=>p.meters[a]-p.meters[b])[0]; }

/* ---------- formats & care ---------- */
const FORMATS = {
  quiz:  {name:'Quick Quiz', icon:'Q', care:['food','play','clean'], blurb:'Classic question and answer. Works with typed answers.'},
  catch: {name:'Snack Drop', icon:'S', care:['food'], blurb:'Answers fall from the sky as snacks. Tap the right one to feed your creature.'},
  bubble:{name:'Bubble Bath', icon:'B', care:['clean'], blurb:'Answers float up in bubbles. Pop the right one to scrub off the mud.'},
  match: {name:'Match Up', icon:'M', care:['play'], blurb:'Flip and match pairs. Best for vocabulary, terms, and conjugations.'}
};
const NEED_WORD = {food:'FOOD', play:'PLAY', clean:'BATH'};

/* ---------- questions ---------- */
const PACK_CACHE = {};
async function loadPack(id, base){
  if(PACK_CACHE[id]) return PACK_CACHE[id];
  const r=await fetch((base||'')+'packs/'+id+'.json'); PACK_CACHE[id]=await r.json(); return PACK_CACHE[id];
}
function seenStore(sid){ try{ return JSON.parse(localStorage.getItem('snapgap:seen:'+sid)||'{}'); }catch(e){ return {}; } }
function saveSeen(sid, obj){ try{ localStorage.setItem('snapgap:seen:'+sid, JSON.stringify(obj)); }catch(e){} }
/* Spaced pick: missed items first, then never-seen, then least-recently seen. */
function spacedPick(pool, n, sid){
  const seen=seenStore(sid);
  const scored=pool.map(q=>{ const s=seen[q.id]; let w; if(!s) w=1; else if(s.miss>0) w=0; else w=2+ (s.ok||0) - (Date.now()-(s.t||0))/DAY*0.3; return {q, w:w+Math.random()*0.8}; });
  scored.sort((a,b)=>a.w-b.w);
  return scored.slice(0,n).map(x=>x.q);
}
function recordAnswers(sid, results){
  const seen=seenStore(sid);
  results.forEach(r=>{ const s=seen[r.id]||{ok:0,miss:0}; if(r.ok){ s.ok++; s.miss=Math.max(0,s.miss-1);} else s.miss++; s.t=Date.now(); seen[r.id]=s; });
  saveSeen(sid, seen);
}
async function buildQuestions(task, sid, base){
  const src=task.source||{kind:'custom'}; const n=task.n||8; const fmt=task.format||'quiz';
  const wantMC = fmt!=='quiz';
  let qs=[];
  if(src.kind==='custom'){
    const pool=(src.questions||[]).map((q,i)=>Object.assign({id:task.id+':'+i}, q));
    qs = spacedPick(pool, Math.min(n,pool.length), sid);
    if(wantMC) qs = qs.map(q=>q.type==='typed'? typedToMC(q, pool): q);
  } else if(src.kind==='pack'){
    const pack=await loadPack(src.packId, base);
    let pool=[]; pack.units.forEach((u,ui)=>{ if(!src.units||!src.units.length||src.units.includes(u.name)) u.qs.forEach((q,qi)=>pool.push(Object.assign({id:src.packId+':'+ui+':'+qi, type:'mc'}, q))); });
    qs = spacedPick(pool, n, sid);
  } else if(src.kind==='spanish'){
    qs = SGLang.spanishDrill(Object.assign({}, src.es||{}, {n, typed: wantMC? false : (src.es? src.es.typed!==false : true)}));
  } else if(src.kind==='chinese'){
    let modes=(src.zh&&src.zh.modes)||['meaning','tone'];
    if(wantMC) modes=modes.filter(m=>m!=='typed'); if(!modes.length) modes=['meaning','tone'];
    qs = SGLang.chineseDrill(Object.assign({}, src.zh||{}, {n, modes}));
  }
  qs = qs.map(q=> q.type? q : Object.assign({type:'mc'}, q));
  return shuffle(qs).map(q=>{ // shuffle MC options
    if(q.type!=='mc') return q;
    const order=shuffle(q.o.map((_,i)=>i)); return Object.assign({}, q, {o:order.map(i=>q.o[i]), a:order.indexOf(q.a)});
  });
}
function typedToMC(q, pool){
  const right=q.ans[0]; const others=shuffle(pool.filter(x=>x!==q).map(x=>x.type==='typed'?x.ans[0]:x.o[x.a]).filter(x=>x&&x!==right));
  const o=shuffle([right].concat([...new Set(others)].slice(0,3)));
  return {id:q.id, type:'mc', q:q.q, o, a:o.indexOf(right), why:q.why||('Answer: '+right)};
}
/* parse teacher bulk paste:
   "Question | correct | wrong | wrong"  -> multiple choice (first answer is correct)
   "Prompt = answer ; alt answer"       -> typed answer */
function parseBulk(text){
  const out=[];
  text.split(/\n+/).map(l=>l.trim()).filter(Boolean).forEach(l=>{
    if(l.includes('|')){ const p=l.split('|').map(s=>s.trim()).filter(Boolean); if(p.length>=3) out.push({type:'mc', q:p[0], o:p.slice(1), a:0}); }
    else if(l.includes('=')){ const i=l.indexOf('='); const q=l.slice(0,i).trim(), a=l.slice(i+1).split(';').map(s=>s.trim()).filter(Boolean); if(q&&a.length) out.push({type:'typed', q, ans:a}); }
  });
  return out;
}

/* ---------- creature voice ---------- */
function pickLine(arr, seed){ const i=Math.abs(hash(seed||String(Math.random())))%arr.length; return arr[i]; }
function hash(s){ let h=0; for(let i=0;i<s.length;i++){ h=((h<<5)-h)+s.charCodeAt(i); h|=0; } return h; }
function fill(s, v){ return s.replace(/\{(\w+)\}/g,(_,k)=>v[k]!=null?v[k]:''); }
const LINES = {
  egg: [
    "*tap tap* ...someone's in here. Finish {task} to help me hatch!",
    "This egg is getting warm. One task and I'm out: {task}."
  ],
  newTask: [
    "{sound} {teacher} just left us something new: \"{task}\". Want to do it together?",
    "Ooh, a new one from {teacher}! \"{task}\". I'll be right here.",
  ],
  morning: [
    "Good morning from {home}! Today's care is \"{task}\". Whenever you're ready.",
    "Rise and shine! {sound} Today we've got \"{task}\" on the list."
  ],
  reminder: [
    "It's getting late and I still haven't had {snack}... \"{task}\" would fix that.",
    "Psst. It's me, {name}. \"{task}\" is still waiting. Ten minutes, tops?",
    "{sound} Just a little nudge: \"{task}\" before bed?"
  ],
  food: ["My tummy is rumbling. I could really go for {snack}. \"{task}\"?", "Is that... my stomach? {sound} Can we do \"{task}\"?"],
  play: ["I'm soooo bored. No {play} today. \"{task}\" would cheer me up!", "Play with me? \"{task}\" counts!"],
  clean: ["I'm a little muddy... okay, very muddy. \"{task}\" means {clean}.", "Bath time? \"{task}\" will scrub me up."],
  sick: ["I don't feel so good. \"{task}\" is the medicine I need.", "*cough* ...I think some review would help me feel better. \"{task}\"?"],
  fainted: ["...zzz... I fainted. Finish \"{task}\" and I'll wake right up.", "I'm out cold! Only \"{task}\" can wake me."],
  message: ["{sound} I found a note from {teacher}: \"{text}\"", "Mail call! {teacher} says: \"{text}\""],
  nudge: ["{teacher} asked me to remind you: \"{task}\" today, please! {sound}"],
  passed: ["Thank you!! That {snack} hit the spot.", "I feel AMAZING. {sound}", "Best. Day. Ever. Same time tomorrow?"],
  failed: ["Close one! Let's try again, I believe in us.", "Almost! One more go?"],
  allDone: ["All done for today! I'm going {play}. {sound}", "Full, clean, and happy. See you tomorrow!", "Everything's done. You're the best caretaker in {home}."],
  idle: ["{sound}", "Did you know I can hear you studying? Keep going.", "I like it here in {home}.", "What are we learning today?"]
};
function say(kind, ctx){
  const sp=SPECIES[ctx.species]||SPECIES.otter;
  const v=Object.assign({}, sp, {name:ctx.name||'me', task:ctx.task||'today\'s task', teacher:ctx.teacher||'Your teacher', text:ctx.text||''});
  return fill(pickLine(LINES[kind]||LINES.idle, (ctx.seed||'')+kind+(ctx.task||'')+today()), v);
}
/* Decide what the creature wants to say right now and which alerts are pending. */
function alertsFor({pet, student, cls, due, messages, readIds, now}){
  now=now||Date.now(); const hr=new Date(now).getHours();
  const ctx={species:pet.species, name:pet.name, teacher:cls.teacher, seed:student.id};
  const open=due.filter(d=>!d.done);
  const first=open[0] && open[0].task.title;
  const out=[];
  messages.filter(m=>!readIds.includes(m.id)).sort((a,b)=>b.ts-a.ts).forEach(m=>{
    if(m.kind==='nudge') out.push({id:'msg:'+m.id, kind:'nudge', text:say('nudge', Object.assign({}, ctx, {task:m.task||first})), msg:m});
    else out.push({id:'msg:'+m.id, kind:'message', text:say('message', Object.assign({}, ctx, {text:m.text})), msg:m});
  });
  if(open.length){
    const st=status(pet);
    let kind = st==='egg'?'egg': st==='fainted'?'fainted': st==='sick'?'sick': null;
    if(!kind){
      const fresh=open.find(d=>d.task.created && now-d.task.created<DAY);
      if(fresh) kind='newTask';
      else if(st==='needy') kind=lowestNeed(pet);
      else if(hr>=((cls.settings&&cls.settings.reminderHour)||16)) kind='reminder';
      else kind='morning';
    }
    out.push({id:'care:'+kind+':'+today(), kind, text:say(kind, Object.assign({}, ctx, {task:first}))});
  } else if(due.length){
    out.push({id:'done:'+today(), kind:'allDone', text:say('allDone', ctx), quiet:true});
  }
  return out;
}

g.SGCore = {DAY, HOUR, dkey, parseKey, addDays, today, fmtDate, shuffle, SPECIES, NAMES, activeOn, passedOn, dueToday, schoolDay,
  simulate, careFor, stageFor, nextStage, health, status, mood, lowestNeed, FORMATS, NEED_WORD, buildQuestions, recordAnswers, parseBulk, say, alertsFor, loadPack};
})(window);
