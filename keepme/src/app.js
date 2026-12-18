/* KeepMe app: landing, student handheld, teacher dashboard. */
(function(){
"use strict";
const C=SGCore, SP=SGSprites, L=SGLang, DB=SGStore;
const app=document.getElementById('app');
const BASE='';

/* ---------- utils ---------- */
const esc0=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function noOrphan(t){ t=String(t); const i=t.lastIndexOf(' '); if(i<0) return t; const last=t.slice(i+1); return last.length<=12 ? t.slice(0,i)+'\u00a0'+last : t; }
const esc=esc0; const escT=s=>noOrphan(esc0(s));
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>[...(r||document).querySelectorAll(s)];
const hasCJK=s=>/[㐀-鿿]/.test(s||'');
const cjk=s=>hasCJK(s)?' cjk':'';
function loadMe(){ try{ return JSON.parse(localStorage.getItem('snapgap:me')||'{}'); }catch(e){ return {}; } }
const ME=loadMe(); ME.notified=ME.notified||{};
function saveMe(){ localStorage.setItem('snapgap:me', JSON.stringify(ME)); }
function toast(msg){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),2600); }
function splash(msg){ const d=document.createElement('div'); d.className='splash'; d.innerHTML='<b>'+esc(msg)+'</b>'; document.body.appendChild(d); setTimeout(()=>d.remove(),950); }
function petCanvas(c, pet, opts){
  const ctx=c.getContext('2d'); ctx.clearRect(0,0,c.width,c.height);
  SP.drawCreature(ctx, Object.assign({species:pet.species, stage:pet.stage||'adult', hat:pet.hat, shade:pet.shade, mood:'happy', t:0}, opts||{}));
}
function drawThumbs(root){
  $$('canvas[data-thumb]', root).forEach(c=>{ try{ const p=JSON.parse(c.dataset.thumb); petCanvas(c, p, {mood:p.mood||'happy', t:1}); }catch(e){} });
}
/* in-page confirm (browser confirm() is blocked in some embeds) */
function ask(msg, yes){
  return new Promise(res=>{
    const b=document.createElement('div'); b.className='modal-back'; b.style.zIndex=100; b.style.alignItems='center';
    b.innerHTML=`<div class="modal" style="width:min(400px,100%)"><p style="font-size:16px;font-weight:600;margin:0 0 18px;line-height:1.4">${esc(msg)}</p><div class="toolbar" style="margin:0"><button class="tbtn" data-a="1">${esc(yes||'Yes')}</button><button class="tbtn alt" data-a="0">Cancel</button></div></div>`;
    document.body.appendChild(b); $$('[data-a]',b).forEach(x=>x.onclick=()=>{ b.remove(); res(x.dataset.a==='1'); }); $('[data-a="1"]',b).focus();
  });
}
function weekdayName(i){ return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]; }

/* ---------- App Store app (see native.js) ---------- */
const NATIVE=!!window.KM_NATIVE, KMN=window.KMNative||{};
/* Email + password box. opts: {title, intro, create:true|false|'both', pwOnly}. Resolves {email,pw,create} or null. */
function emailModal(opts){
  opts=opts||{};
  return new Promise(res=>{
    const b=document.createElement('div'); b.className='modal-back'; b.style.zIndex=100; b.style.alignItems='center';
    const both=opts.create==='both', mk=opts.create===true;
    b.innerHTML=`<div class="modal" style="width:min(420px,100%)"><h2 class="mt">${esc(opts.title||'Sign in')}</h2>
      ${opts.intro?`<p style="margin:0 0 14px;line-height:1.45">${escT(opts.intro)}</p>`:''}
      <div class="form">
        ${opts.pwOnly?'':`<div><label class="l" for="xem">Email</label><input type="email" id="xem" autocomplete="email" autocapitalize="off"></div>`}
        <div><label class="l" for="xpw">Password</label><input type="password" id="xpw" autocomplete="${mk?'new-password':'current-password'}"></div>
        <div id="xerr" style="color:var(--fail);font-weight:700"></div>
        <div class="toolbar" style="margin:0">${both?`<button class="tbtn" data-a="in">Sign in</button><button class="tbtn alt" data-a="new">Create account</button>`
          : `<button class="tbtn" data-a="${mk?'new':'in'}">${esc(opts.ok||(mk?'Create account':'Continue'))}</button>`}<button class="tbtn alt" data-a="x">Cancel</button></div>
      </div></div>`;
    document.body.appendChild(b);
    const f=$(opts.pwOnly?'#xpw':'#xem',b); if(f) f.focus();
    $$('[data-a]',b).forEach(x=>x.onclick=()=>{
      if(x.dataset.a==='x'){ b.remove(); res(null); return; }
      const email=opts.pwOnly?'':$('#xem',b).value.trim(), pw=$('#xpw',b).value;
      if((!opts.pwOnly && !email) || !pw){ $('#xerr',b).textContent='Add your email and password.'; return; }
      if(x.dataset.a==='new' && pw.length<6){ $('#xerr',b).textContent='Use at least 6 characters for the password.'; return; }
      b.remove(); res({email, pw, create:x.dataset.a==='new'});
    });
  });
}
const authMsg=e=>({'auth/invalid-credential':'That email and password don\'t match.','auth/wrong-password':'That email and password don\'t match.','auth/user-not-found':'No account with that email.','auth/email-already-in-use':'That email already has an account. Sign in instead.','auth/credential-already-in-use':'That email already has an account. Sign in instead.','auth/weak-password':'Use at least 6 characters for the password.','auth/invalid-email':'Check the email address.','auth/too-many-requests':'Too many tries. Wait a minute and try again.','auth/network-request-failed':'No connection. Try again.'}[e&&e.code]||'That didn\'t work. Try again.');
/* Google and Apple sign-in buttons (Apple's guidelines: black, Apple logo, "Continue with Apple"). */
const APPLE_LOGO='<svg viewBox="0 0 814 1000" width="14" height="17" aria-hidden="true" style="vertical-align:-2px;margin-right:8px"><path fill="currentColor" d="M788 341c-6 4-108 62-108 190 0 148 130 200 134 201-1 3-21 72-69 142-43 62-88 123-156 123s-86-39-164-39c-77 0-104 40-167 40s-107-57-157-127C42 789 0 671 0 560 0 381 116 286 231 286c61 0 112 40 150 40 37 0 94-42 163-42 26 0 120 2 182 91zM569 174c29-34 49-81 49-129 0-6-1-13-2-18-47 2-102 31-136 70-26 30-51 77-51 126 0 7 1 15 2 17 3 1 8 1 13 1 42 0 95-28 125-67z"/></svg>';
const PROV={google:'Google', apple:'Apple', password:'email'};
const quietCancel=e=>{ const m=String((e&&(e.code||e.message))||''); return /popup-closed-by-user|cancelled-popup-request|cancel/i.test(m); };
/* Sign in (or link a this-device-only student) with Google or Apple. Returns true when it worked. */
async function oauthSignIn(kind){
  try{ await DB.oauth(kind); return true; }
  catch(e){ if(!quietCancel(e)){ console.warn(e); toast(PROV[kind]+' sign-in didn\'t finish. Try again.'); } return false; }
}
/* Save a text file: the share sheet in the app, a download on the web. */
async function saveText(name, text, type){
  if(NATIVE && KMN.saveFile && await KMN.saveFile(name, text)) return;
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.click();
}
/* Delete the signed-in account and its KeepMe data (App Store rule: accounts made in the app can be deleted in the app). */
async function deleteAccountFlow(opts){
  opts=opts||{};
  const a=DB.account(); if(!a) return false;
  const msg= a.anonymous
    ? 'Delete your account? '+(opts.petName||'Your creature')+' and all your results will be erased for good. This can\'t be undone.'
    : opts.teacher
      ? 'Delete your account? Every class you own, with its students, creatures, tasks, messages and results, will be erased for good, and you won\'t be able to sign in with '+(a.email||'this account')+' anywhere on Ate Your Homework. This can\'t be undone.'
      : 'Delete your account? '+(opts.petName||'Your creature')+', your results, and your sign-in ('+(a.email||a.name)+') will be erased for good. This can\'t be undone.';
  if(!(await ask(msg,'Delete my account'))) return false;
  try{
    let password;
    if(DB.provider()==='password' && DB.needsReauth()){
      const r=await emailModal({title:'Confirm it\'s you', intro:'Enter the password for '+a.email+' to delete this account.', pwOnly:true, ok:'Delete my account'});
      if(!r) return false; password=r.pw;
    }
    await DB.deleteAccount({classCode:opts.classCode, password}); // Google and Apple accounts confirm with their own sign-in here
  }catch(e){ console.warn(e); if(quietCancel(e)) return false; toast(e&&e.code&&e.code.startsWith('auth/')? authMsg(e) : 'Couldn\'t delete everything. Check your connection and try again.'); return false; }
  if(NATIVE && KMN.cancelReminders) KMN.cancelReminders();
  delete ME.studentId; delete ME.teacher; saveMe();
  toast('Your account was deleted.');
  return true;
}

/* ---------- boot ---------- */
async function boot(){
  await DB.init();
  if('serviceWorker' in navigator && location.protocol.startsWith('http')){
    try{ await navigator.serviceWorker.register('sw.js'); }catch(e){ console.warn('sw', e); }
  }
  window.addEventListener('hashchange', route);
  route();
}
let cleanup=[];
function teardown(){ cleanup.forEach(f=>{ try{ f(); }catch(e){} }); cleanup=[]; }
function route(){
  teardown();
  if(!location.hash && /[?&]student=1\b/.test(location.search)){ location.replace('#/student'); return; }
  if(!location.hash && /[?&]teacher=1\b/.test(location.search)){ location.replace('#/teacher'); return; }
  const h=location.hash||'#/';
  if(h.startsWith('#/demo')){ seedDemo().then(()=>location.replace('#/teacher')); return; }
  const m=h.match(/^#\/join\/([A-Za-z0-9]+)/);
  if(m){ Student.start(m[1].toUpperCase()); return; }
  if(h.startsWith('#/teacher')) Teacher.start();
  else if(h.startsWith('#/student')) Student.start();
  else Landing();
}

/* =================== LANDING =================== */
function Landing(){
  app.innerHTML=`<div class="landing">
    <div class="logo"><span>Keep</span><span>Me</span></div>
    <p class="tagline">Adopt a study buddy. It lives in your phone,<br>and it's counting on you to keep up with class.</p>
    <div class="critters">${['otter','frog','flamingo','hummingbird'].map(s=>`<canvas width="84" height="84" data-s="${s}"></canvas>`).join('')}</div>
    <div class="big-choices">
      <button class="big-choice" data-go="#/student"><b>I'm a student</b><span>Join with your class code and hatch your study buddy.</span></button>
      <button class="big-choice" data-go="#/teacher"><b>I'm a teacher</b><span>Make a class, assign daily care, send announcements.</span></button>
    </div>
    <button class="linkish" id="demo">Try a demo class with sample students</button>
    <p class="fineprint">${DB.mode==='local'?(DB.demo?'Demo mode: everything stays on this '+(NATIVE?'device':'browser')+'.':'Running in single-device mode: classes live on this '+(NATIVE?'device':'browser')+'.'):'Part of Ate Your Homework. Synced across devices.'}</p>
  </div>`;
  let t=0; const cs=$$('canvas[data-s]');
  const tick=()=>{ t++; cs.forEach((c,i)=>petCanvas(c,{species:c.dataset.s},{mood:(t+i)%9===0?'eat':'happy', t:t+i})); };
  tick(); const iv=setInterval(tick,450); cleanup.push(()=>clearInterval(iv));
  $$('[data-go]').forEach(b=>b.onclick=()=>location.hash=b.dataset.go);
  $('#demo').onclick=async()=>{
    if(DB.mode==='firebase'){ location.href=location.pathname+'?demo=1#/demo'; return; } // demo never touches the live database
    await seedDemo(); location.hash='#/teacher'; };
}

/* =================== DEMO DATA =================== */
async function seedDemo(){
  const cls=await DB.createClass({name:'PSY 160 · Demo', teacher:'Dr. Kerby'});
  const k=C.today(), end=C.addDays(k,90), now=Date.now();
  const tasks=[
    {title:'Daily Psych Review', format:'quiz', care:['food','play','clean'], source:{kind:'pack', packId:'psych', units:[]}, n:6, pass:70, schedule:{type:'repeat', start:k, end, days:[1,2,3,4,5]}, run:true},
    {title:'Spanish: Presente drill', format:'quiz', care:['food'], source:{kind:'spanish', es:{tenses:['pres'], groups:['reg','stem','irr'], vosotros:false, typed:true}}, n:8, pass:75, accents:'forgive', schedule:{type:'repeat', start:k, end, days:[1,3,5]}, run:true},
    {title:'HSK 1 tones', format:'bubble', care:['clean'], source:{kind:'chinese', zh:{set:'all', modes:['tone','meaning'], strictTones:true}}, n:6, pass:70, schedule:{type:'repeat', start:k, end, days:[2,4]}, run:true},
    {title:'Brain parts Match Up', format:'match', care:['play'], source:{kind:'custom', questions:[
      {type:'mc', q:'Hippocampus', o:['Forms new memories','Balance & coordination','Fear & threat detection','Planning & impulse control'], a:0},
      {type:'mc', q:'Cerebellum', o:['Balance & coordination','Forms new memories','Vision','Language production'], a:0},
      {type:'mc', q:'Amygdala', o:['Fear & threat detection','Vision','Balance & coordination','Hunger & temperature'], a:0},
      {type:'mc', q:'Prefrontal cortex', o:['Planning & impulse control','Hearing','Fear & threat detection','Forms new memories'], a:0},
      {type:'mc', q:'Occipital lobe', o:['Vision','Planning & impulse control','Hearing','Language production'], a:0},
      {type:'mc', q:'Hypothalamus', o:['Hunger & temperature','Vision','Forms new memories','Balance & coordination'], a:0},
      {type:'mc', q:"Broca's area", o:['Language production','Hearing','Vision','Hunger & temperature'], a:0},
      {type:'mc', q:'Temporal lobe', o:['Hearing','Language production','Vision','Planning & impulse control'], a:0}]}, n:8, pass:60, schedule:{type:'once', start:k, end:C.addDays(k,6)}}
  ];
  for(const t of tasks) await DB.putTask(Object.assign({id:DB.uid(), classCode:cls.code, created:now-2*C.DAY}, t));
  await DB.putMessage({id:DB.uid(), classCode:cls.code, kind:'announcement', text:'Welcome to KeepMe! Your study buddy eats when you finish the daily review. Unit 1 quiz is Friday.', ts:now-C.HOUR*20});
  const demo=[['Ava M.','otter','Pip','gradcap',96,[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21]],['Marcus T.','frog','Bean','beanie',62,[1,2,3,4,5,6,7,8]],['Priya S.','flamingo','Rosie','bow',24,[1,2,3]],['Jordan L.','hummingbird','Zip','shades',8,[1,2]],['Sam R.','otter','Clam','none',0,[1]],['Lee W.','frog','Lily','flower',80,[]]];
  for(const [name,sp,pn,hat,m,days] of demo){
    const careDays=days.map(d=>C.addDays(k,-d));
    await DB.putStudent({id:DB.uid(), classCode:cls.code, name, pin:'0000', joined:now-30*C.DAY, readIds:[],
      pet:{species:sp, name:pn, hat, shade:'', tint:'classic', shell:{color:C.SPECIES[sp].color, pattern:'signature'}, meters:{food:m,play:Math.min(100,m+8),clean:Math.max(0,m-6)}, updated:now, careDays, fainted:m===0&&days.length===1, zeroHours:m===0?30:0, born:now-30*C.DAY}});
  }
  ME.teacher={code:cls.code, key:cls.teacherKey}; saveMe();
}

/* =================== STUDENT =================== */
const Student={};
let S=null; // student session state
Student.start=async function(prefill){
  if(DB.mode==='firebase'){
    try{ await DB.ensureUser(); }catch(e){ console.warn(e); app.innerHTML=deviceShell(null,`<h2>CAN'T CONNECT</h2><p>Check your internet connection and try again.</p><div style="flex:1"></div><button class="btn" onclick="location.reload()">TRY AGAIN</button>`,{buttons:false}); return; }
    // the saved creature has to belong to whoever is signed in on this device
    if(ME.studentId){ const a=DB.account(); if(!a || !ME.studentId.endsWith('_'+a.uid)){ delete ME.studentId; saveMe(); } }
  }
  if(ME.studentId && !prefill){
    const st=await DB.getStudent(ME.studentId);
    if(st){ const cls=await DB.getClass(st.classCode); if(cls){ return Student.open(st, cls); } }
  }
  Student.join(prefill);
};
function deviceShell(pet, inner, opts){
  opts=opts||{};
  const sp=pet&&pet.species? pet.species : 'otter';
  const shell=(pet&&pet.shell)||{color:C.SPECIES[sp].color, pattern:'signature'};
  const btns=opts.buttons!==false ? `<div class="dev-btns">
      <div><button type="button" data-nav="home" aria-label="Home">A</button><span>HOME</span></div>
      <div><button type="button" data-nav="tasks" aria-label="Care tasks">B</button><span>CARE</span><i class="badge" id="b-care" hidden></i></div>
      <div><button type="button" data-nav="mail" aria-label="Mail">C</button><span>MAIL</span><i class="badge" id="b-mail" hidden></i></div>
      <div><button type="button" data-nav="style" aria-label="Style">D</button><span>STYLE</span></div>
    </div>` : '<div style="height:26px"></div>';
  return `<div class="shell"><div class="device" id="device" data-light="${isLight(shell.color)}" data-pattern="${esc(shell.pattern)}" data-species="${sp}" style="--shell:${esc(shell.color)}">
    <div class="brand"><div class="dev-label" aria-label="KeepMe"><span>Keep</span><span>Me</span></div>${pet&&pet.species?`<canvas class="brand-emblem" width="48" height="48" id="emblem"></canvas>`:''}</div>
    ${pet&&pet.species?`<div class="brand-ed">${C.SPECIES[sp].edition}</div>`:''}
    <div class="screen-wrap" data-tint="${esc((pet&&pet.tint)||'classic')}"><div class="lcd" id="lcd">${inner}</div></div>
    ${btns}
  </div></div>`;
}
function isLight(hex){ const n=parseInt(String(hex).replace('#',''),16); const r=n>>16&255,g=n>>8&255,b=n&255; return (0.299*r+0.587*g+0.114*b)>170; }
function paintEmblem(pet){
  const c=$('#emblem'); if(!c) return; const ctx=c.getContext('2d'); ctx.clearRect(0,0,48,48);
  const ink=isLight(pet.shell&&pet.shell.color)?'#1F2119':'#ffffff'; const W={K:ink};
  const dev=$('#device'); if(dev && pet.shell) dev.dataset.light=isLight(pet.shell.color);
  SP.drawGrid(ctx, SP.SPRITES[pet.species].body, 0, 0, 2, W);
}

/* ----- join ----- */
Student.join=function(prefill){
  app.innerHTML=deviceShell(null, `
    <h2>JOIN YOUR CLASS</h2>
    <p>Type the class code from your teacher.</p>
    <div class="field"><label for="jc">CLASS CODE</label><input id="jc" maxlength="6" autocapitalize="characters" autocomplete="off" value="${esc(prefill||'')}"></div>
    <button class="btn" id="jgo">NEXT</button>
    <p id="jerr" style="color:var(--fail)"></p>
    ${DB.mode==='firebase'?Student.accountBox():''}
    <div style="flex:1"></div>
    <button class="btn ghost" onclick="location.hash='#/'">BACK</button>`, {buttons:false});
  const go=async()=>{
    const code=$('#jc').value.trim().toUpperCase(); const cls=await DB.getClass(code);
    if(!cls){ $('#jerr').textContent='No class with that code. Check with your teacher.'; return; }
    if(DB.mode==='firebase'){ // already in this class with this account? pick up where you left off
      const mine=await DB.getStudent(DB.studentIdFor(cls.code));
      if(mine){ ME.studentId=mine.id; saveMe(); return mine.pet? Student.open(mine, cls) : Student.hatchery(mine, cls); }
    }
    Student.who(cls);
  };
  Student.wireAccount(()=>Student.join($('#jc').value.trim()));
  $('#jgo').onclick=go; $('#jc').onkeydown=e=>{ if(e.key==='Enter') go(); };
  if(prefill) go();
};
Student.who=function(cls){
  if(DB.mode==='firebase') return Student.whoAccount(cls);
  $('#lcd').innerHTML=`<h2>${esc(cls.name)}</h2><p>with ${esc(cls.teacher)}</p>
    <div class="field"><label for="jn">YOUR NAME</label><input id="jn" autocomplete="name" placeholder="First name + last initial"></div>
    <div class="field"><label for="jp">4-DIGIT PIN</label><input id="jp" inputmode="numeric" maxlength="4" placeholder="So you can log in on another device"></div>
    <button class="btn" id="jgo">GO</button><p id="jerr" style="color:var(--fail)"></p>`;
  $('#jgo').onclick=async()=>{
    const name=$('#jn').value.trim(), pin=$('#jp').value.trim();
    if(!name){ $('#jerr').textContent='Add your name.'; return; }
    if(!/^\d{4}$/.test(pin)){ $('#jerr').textContent='PIN must be 4 digits.'; return; }
    const roster=await DB.listStudents(cls.code);
    const same=roster.find(s=>s.name.toLowerCase()===name.toLowerCase());
    if(same){
      if(same.pin===pin){ ME.studentId=same.id; saveMe(); return Student.open(same, cls); }
      $('#jerr').textContent='That name is taken in this class. Wrong PIN, or add your last initial.'; return;
    }
    const st={id:DB.uid(), classCode:cls.code, name, pin, joined:Date.now(), readIds:[], pet:null};
    await DB.putStudent(st); ME.studentId=st.id; saveMe();
    Student.hatchery(st, cls);
  };
};

/* Firebase mode: the student's sign-in (Google, or this device only) is who they are. No PIN needed. */
Student.whoAccount=function(cls){
  const a=DB.account()||{};
  $('#lcd').innerHTML=`<h2>${esc(cls.name)}</h2><p>with ${esc(cls.teacher)}</p>
    <div class="field"><label for="jn">YOUR NAME</label><input id="jn" autocomplete="name" placeholder="First name + last initial" value="${esc(a.anonymous?'':(a.name||''))}"></div>
    <button class="btn" id="jgo">GO</button><p id="jerr" style="color:var(--fail)"></p>
    ${a.anonymous?`<p class="fine" style="font-size:12px;opacity:.8">Joining on this device only. To keep your creature on every device, go back and sign in first.</p>`:`<p class="fine" style="font-size:12px;opacity:.8">Signed in as ${esc(a.email||a.name)}. Your creature follows you to any device.</p>`}`;
  $('#jgo').onclick=async()=>{
    const name=$('#jn').value.trim();
    if(!name){ $('#jerr').textContent='Add your name.'; return; }
    $('#jgo').disabled=true;
    try{
      const st={id:DB.studentIdFor(cls.code), classCode:cls.code, name, joined:Date.now(), readIds:[], pet:null};
      await DB.putStudent(st); ME.studentId=st.id; saveMe();
      Student.hatchery(st, cls);
    }catch(e){ console.warn(e); $('#jgo').disabled=false; $('#jerr').textContent='Couldn\'t join. Check your connection and try again.'; }
  };
};
Student.accountBox=function(){
  const a=DB.account();
  if(a && !a.anonymous) return `<p style="font-size:12px;opacity:.85;margin-top:14px">Signed in as ${esc(a.email||a.name)}.</p><button class="btn ghost" id="jout">USE A DIFFERENT ACCOUNT</button>`;
  return `<p style="font-size:12px;opacity:.85;margin-top:14px">Want your creature on every device?</p><button class="btn ghost" id="jgoogle">SIGN IN WITH GOOGLE</button><button class="btn" id="japple" style="background:#000;color:#fff">${APPLE_LOGO}SIGN IN WITH APPLE</button><button class="btn ghost" id="jemail">SIGN IN WITH EMAIL</button>`;
};
Student.wireAccount=function(after){
  [['#jgoogle','google'],['#japple','apple']].forEach(([id,kind])=>{ const b=$(id); if(b) b.onclick=async()=>{ if(await oauthSignIn(kind)){ delete ME.studentId; saveMe(); after(); } }; });
  const em=$('#jemail'); if(em) em.onclick=async()=>{
    const r=await emailModal({title:'Sign in', intro:'Use an email and password to keep your creature on every device.', create:'both'}); if(!r) return;
    try{ if(r.create) await DB.linkEmail(r.email,r.pw); else { if(DB.account()&&DB.account().anonymous) await DB.signOut(); await DB.email(r.email,r.pw,false); } delete ME.studentId; saveMe(); after(); }
    catch(e){ toast(authMsg(e)); }
  };
  const o=$('#jout'); if(o) o.onclick=async()=>{ await DB.signOut(); delete ME.studentId; saveMe(); await DB.ensureUser(); after(); };
};

/* ----- hatchery ----- */
Student.hatchery=function(st, cls){
  const draft={species:'otter', name:'', hat:'none', shade:'', tint:'classic', shell:null};
  const lcd=()=>$('#lcd');
  const step1=()=>{
    app.innerHTML=deviceShell(null, `<h2>MEET YOUR STUDY BUDDY</h2>
      <p>Choose carefully. This little one will live with you all semester, and it only eats when you finish your daily review.</p>
      <div class="opts" style="grid-template-columns:1fr 1fr">${Object.keys(C.SPECIES).map(s=>`<button class="opt" data-sp="${s}" aria-pressed="${draft.species===s}"><canvas width="112" height="112" data-s="${s}"></canvas>${C.SPECIES[s].name}</button>`).join('')}</div>
      <div style="flex:1"></div><button class="btn" id="n1">THIS ONE</button>`, {buttons:false});
    let t=0; const paint=()=>{ t++; $$('canvas[data-s]').forEach((c,i)=>petCanvas(c,{species:c.dataset.s},{mood:'happy',t:t+i})); };
    paint(); const iv=setInterval(paint,450); cleanup.push(()=>clearInterval(iv));
    $$('[data-sp]').forEach(b=>b.onclick=()=>{ draft.species=b.dataset.sp; $$('[data-sp]').forEach(x=>x.setAttribute('aria-pressed', x===b)); $('#device').style.setProperty('--shell', C.SPECIES[draft.species].color); });
    $('#n1').onclick=()=>{ clearInterval(iv); step2(); };
  };
  const step2=()=>{
    const sug=C.NAMES[draft.species];
    app.innerHTML=deviceShell({species:draft.species, shell:{color:C.SPECIES[draft.species].color, pattern:'signature'}}, `<h2>NAME YOUR ${C.SPECIES[draft.species].name.toUpperCase()}</h2>
      <canvas class="pet" width="200" height="160" id="pv" style="width:180px;align-self:center;image-rendering:pixelated"></canvas>
      <div class="field"><label for="pn">NAME</label><input id="pn" maxlength="14" value="${esc(draft.name||sug[0])}"></div>
      <div class="row" style="flex-wrap:wrap">${sug.map(n=>`<button class="opt" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>
      <div style="flex:1"></div><button class="btn" id="n2">NEXT</button>`, {buttons:false});
    paintEmblem(draft);
    petCanvas($('#pv'), draft, {mood:'happy',t:1});
    $$('[data-n]').forEach(b=>b.onclick=()=>$('#pn').value=b.dataset.n);
    $('#n2').onclick=()=>{ draft.name=$('#pn').value.trim()||sug[0]; step3(); };
  };
  const step3=()=>{
    draft.shell=draft.shell||{color:C.SPECIES[draft.species].color, pattern:'signature'};
    app.innerHTML=deviceShell(draft, `<h2>MAKE IT YOURS</h2><div id="sty"></div><div style="flex:1"></div><button class="btn" id="n3">GET MY EGG</button>`, {buttons:false});
    paintEmblem(draft);
    styleEditor($('#sty'), draft, ()=>{});
    $('#n3').onclick=async()=>{
      const now=Date.now();
      st.pet=Object.assign({}, draft, {meters:{food:80,play:80,clean:80}, updated:now, careDays:[], fainted:false, zeroHours:0, born:now});
      await DB.putStudent(st);
      Student.open(st, cls, {justHatched:true});
    };
  };
  step1();
};

/* Style editor shared by hatchery + STYLE screen */
const HAT_LIST=[['none','None'],['gradcap','Grad cap'],['bow','Bow'],['crown','Crown'],['beanie','Beanie'],['flower','Flower'],['headphones','Phones'],['shades','Shades']];
const SHELL_COLORS=[['Grape','#7F3FBF'],['Nick Orange','#F57D0D'],['Slime','#1AB21C'],['Lemon','#FFD800'],['Hot Pink','#FF3FA4'],['Teal','#12B5B0'],['Electric Blue','#2B6BF0'],['Ghost White','#F2F0EA'],['Midnight','#2A2A3A'],['Coral','#FF6B5A']];
const SHELL_PATS=[['signature','Signature'],['solid','Solid'],['speckle','Speckle'],['stripes','Stripes'],['polka','Polka'],['checker','Checker'],['clear','See-thru']];
const TINTS=[['classic','#BEC2B1'],['aqua','#AFC9C4'],['amber','#D6C38E'],['rose','#D7B9B9'],['ice','#C3CCD9']];
function styleEditor(root, pet, onChange){
  let tab='creature';
  const render=()=>{
    root.innerHTML=`<div class="tabs" role="tablist">${['creature','screen','shell'].map(t=>`<button role="tab" data-tab="${t}" aria-selected="${tab===t}">${t.toUpperCase()}</button>`).join('')}</div>
    ${tab==='creature'?`
      <div class="field"><label>ACCESSORY</label></div>
      <div class="opts">${HAT_LIST.map(([k,n])=>`<button class="opt" data-hat="${k}" aria-pressed="${(pet.hat||'none')===k}"><canvas width="84" height="84" data-h="${k}"></canvas>${n}</button>`).join('')}</div>
      <div class="field"><label>SHADE</label></div>
      <div class="opts">${[['light','Light'],['','Classic'],['dark','Dark']].map(([k,n])=>`<button class="opt" data-shade="${k}" aria-pressed="${(pet.shade||'')===k}"><canvas width="84" height="84" data-sh="${k}"></canvas>${n}</button>`).join('')}</div>`
    : tab==='screen'?`
      <div class="field"><label>SCREEN TINT</label></div>
      <div class="swatches">${TINTS.map(([k,c])=>`<button class="swatch" data-tint="${k}" style="background:${c}" aria-pressed="${(pet.tint||'classic')===k}" aria-label="${k}"></button>`).join('')}</div>`
    : `
      <div class="field"><label>SHELL COLOR</label></div>
      <div class="swatches"><button class="swatch" data-color="${C.SPECIES[pet.species].color}" style="background:${C.SPECIES[pet.species].color}" aria-pressed="${pet.shell.color===C.SPECIES[pet.species].color}" title="${C.SPECIES[pet.species].name} classic"></button>${SHELL_COLORS.filter(([,c])=>c!==C.SPECIES[pet.species].color).map(([n,c])=>`<button class="swatch" data-color="${c}" style="background:${c}" aria-pressed="${pet.shell.color===c}" aria-label="${n}" title="${n}"></button>`).join('')}</div>
      <div class="field"><label>PATTERN</label></div>
      <div class="opts">${SHELL_PATS.map(([k,n])=>`<button class="opt" data-pat="${k}" aria-pressed="${pet.shell.pattern===k}">${k==='signature'?C.SPECIES[pet.species].name+' print':n}</button>`).join('')}</div>`}`;
    $$('canvas[data-h]',root).forEach(c=>petCanvas(c, Object.assign({},pet,{hat:c.dataset.h}), {t:1}));
    $$('canvas[data-sh]',root).forEach(c=>petCanvas(c, Object.assign({},pet,{shade:c.dataset.sh}), {t:1}));
    $$('[data-tab]',root).forEach(b=>b.onclick=()=>{ tab=b.dataset.tab; render(); });
    $$('[data-hat]',root).forEach(b=>b.onclick=()=>{ pet.hat=b.dataset.hat; changed(); });
    $$('[data-shade]',root).forEach(b=>b.onclick=()=>{ pet.shade=b.dataset.shade; changed(); });
    $$('[data-tint]',root).forEach(b=>b.onclick=()=>{ pet.tint=b.dataset.tint; $('.screen-wrap').dataset.tint=pet.tint; changed(); });
    $$('[data-color]',root).forEach(b=>b.onclick=()=>{ pet.shell.color=b.dataset.color; $('#device').style.setProperty('--shell', pet.shell.color); changed(); });
    $$('[data-pat]',root).forEach(b=>b.onclick=()=>{ pet.shell.pattern=b.dataset.pat; $('#device').dataset.pattern=pet.shell.pattern; changed(); });
  };
  const changed=()=>{ render(); onChange(pet); };
  render();
}

/* ----- main student loop ----- */
Student.open=async function(st, cls, flags){
  flags=flags||{};
  S={st, cls, tasks:[], done:[], messages:[], screen:'home', t:0, flags, busy:false};
  await Student.refresh();
  app.innerHTML=deviceShell(S.st.pet, '');
  paintEmblem(S.st.pet);
  $$('[data-nav]').forEach(b=>b.onclick=async()=>{ if(S.busy && !(await ask('Leave this activity? Your progress on it will be lost.','Leave'))) return; S.busy=false; Student.go(b.dataset.nav); });
  Student.go('home');
  const off=DB.subscribe(cls.code, async()=>{ if(S.busy) { S.dirty=true; return; } await Student.refresh(); if(['home','tasks','mail'].includes(S.screen)) Student.go(S.screen, true); });
  const iv=setInterval(()=>{ S.t++; Student.animate(); }, 450);
  const iv2=setInterval(()=>{ if(!S.busy) Student.checkAlerts(); }, 60000);
  const vis=()=>{ if(!document.hidden && !S.busy){ Student.refresh().then(()=>{ if(S.screen==='home') Student.go('home',true); }); } };
  document.addEventListener('visibilitychange', vis);
  cleanup.push(off, ()=>clearInterval(iv), ()=>clearInterval(iv2), ()=>document.removeEventListener('visibilitychange',vis));
  if(flags.justHatched) setTimeout(()=>splash('EGG GET!'),200);
};
Student.refresh=async function(){
  const [st, cls, tasks, done, messages]=await Promise.all([DB.getStudent(S.st.id), DB.getClass(S.cls.code), DB.listTasks(S.cls.code), DB.listDone(S.cls.code), DB.listMessages(S.cls.code)]);
  if(st) S.st=st; if(cls) S.cls=cls;
  S.tasks=tasks; S.done=done.filter(d=>d.studentId===S.st.id); S.messages=messages.sort((a,b)=>b.ts-a.ts);
  const pet=C.simulate(S.st.pet, S.tasks, Date.now(), S.cls.settings);
  pet.stage=C.stageFor(pet.careDays);
  S.pet=pet;
  S.due=C.dueToday(S.tasks, S.done, S.st.id);
  S.alerts=C.alertsFor({pet, student:S.st, cls:S.cls, due:S.due, messages:S.messages, readIds:S.st.readIds||[]});
  // persist the creature's current state now and then so the teacher roster stays accurate
  const prev=S.st.pet||{}; if(C.status(prev)!==C.status(pet) || Date.now()-(prev.updated||0)>C.HOUR*3){ S.st.pet=pet; DB.patchStudent(S.st.id,{pet}); }
  Student.badges(); Student.snapshotForSW();
};
Student.badges=function(){
  const open=S.due.filter(d=>!d.done).length, unread=S.messages.filter(m=>!(S.st.readIds||[]).includes(m.id)).length;
  const bc=$('#b-care'), bm=$('#b-mail');
  if(bc){ bc.hidden=!open; bc.textContent=open; } if(bm){ bm.hidden=!unread; bm.textContent=unread; }
};
Student.go=function(screen, soft){
  S.screen=screen; const lcd=$('#lcd'); if(!lcd) return;
  ({home:Student.home, tasks:Student.taskList, mail:Student.mail, style:Student.style, settings:Student.settings})[screen]();
  if(!soft) lcd.scrollTop=0;
  Student.badges();
};
function meterBar(v){ const n=Math.round(v/20); return `<span class="bar">${[0,1,2,3,4].map(i=>`<i class="${i<n?'':'off'}"></i>`).join('')}</span>`; }
Student.home=function(){
  const pet=S.pet, st=C.status(pet);
  const open=S.due.filter(d=>!d.done);
  const al=S.alerts[0];
  const line= al? al.text : C.say('idle',{species:pet.species,name:pet.name,seed:S.st.id});
  const nxt=C.nextStage(pet.careDays);
  const stageLbl={egg:'EGG',baby:'BABY',kid:'KID',adult:'GROWN'}[pet.stage];
  $('#lcd').innerHTML=`
    <div class="topstat">
      <div class="meters">${['food','play','clean'].map(m=>`<div class="meter">${C.NEED_WORD[m]}${meterBar(pet.stage==='egg'?100:pet.meters[m])}</div>`).join('')}</div>
      <button class="gear" data-go="settings" aria-label="Settings">SET</button>
    </div>
    <div class="bubble" id="bub" aria-live="polite"><b>${esc(pet.name.toUpperCase())}${al&&al.kind==='message'?' · MAIL':''}</b><span class="${cjk(line)}">${escT(line)}</span></div>
    <div class="stage"><canvas class="pet" id="petc" width="250" height="200"></canvas></div>
    <div class="petname">${esc(pet.name)} · ${stageLbl}<small>${pet.stage==='egg'?'Finish a task to hatch':st==='fainted'?'Fainted: finish a task to revive':`${pet.careDays.length} care day${pet.careDays.length===1?'':'s'}${nxt?` · ${nxt.left} more to grow`:' · fully grown'}`}</small></div>
    ${open.length?`<button class="btn" id="goTask">▶ ${esc(open[0].task.title.toUpperCase())}</button>`: S.due.length?`<button class="btn ghost" disabled>ALL CARED FOR TODAY</button>`:`<button class="btn ghost" disabled>NOTHING ASSIGNED TODAY</button>`}`;
  $('[data-go="settings"]').onclick=()=>Student.go('settings');
  const g=$('#goTask'); if(g) g.onclick=()=>Student.play(open[0].task);
  $('#petc').onclick=()=>{ S.petTap=6; };
  if(al && al.msg){ S.st.readIds=(S.st.readIds||[]).concat(al.msg.id); DB.patchStudent(S.st.id,{readIds:S.st.readIds}); }
  Student.animate();
  Student.checkAlerts();
};
Student.animate=function(){
  const c=$('#petc'); if(!c||!S.pet) return;
  const ctx=c.getContext('2d'); ctx.clearRect(0,0,c.width,c.height);
  let m=C.mood(S.pet); if(S.petTap>0){ m='happy'; S.petTap--; }
  if(S.anim && S.anim.until>Date.now()) m=S.anim.mood;
  SP.drawCreature(ctx, {species:S.pet.species, stage:S.pet.stage, hat:S.pet.hat, shade:S.pet.shade, mood:m, t:S.t});
  const px=4;
  if(S.petTap>0) SP.drawItem(ctx,'heart', c.width/2+40, 20+(S.t%2)*4, px);
  if(m==='sleep'||m==='fainted') SP.drawItem(ctx,'zzz', c.width/2+50, 18+(S.t%3)*3, px);
  if(m==='sick') SP.drawItem(ctx,'drop', c.width/2+48, 40+(S.t%2)*3, px);
  if(S.pet.stage!=='egg' && S.pet.meters.clean<30 && m!=='fainted'){ SP.drawItem(ctx,'mud', c.width/2-60, c.height-40, 3); SP.drawItem(ctx,'mud', c.width/2+36, c.height-60, 3); }
  if(S.anim && S.anim.item && S.anim.until>Date.now()){ const k=(S.anim.until-Date.now())/1600; SP.drawItem(ctx, S.anim.item, c.width/2-16, 10+(1-k)*90, 4); }
};
Student.taskList=function(){
  const k=C.today();
  const upcoming=[]; for(let i=1;i<=7;i++){ const d=C.addDays(k,i); S.tasks.filter(t=>t.schedule.type==='once' && t.schedule.start===d).forEach(t=>upcoming.push([d,t])); }
  const row=(t,done)=>`<button class="item ${done?'done':''}" data-task="${t.id}">
      <span class="ico">${done?'✓':C.FORMATS[t.format].icon}</span>
      <span style="flex:1">${esc(t.title)}<br><span class="meta">${C.FORMATS[t.format].name} · ${t.care.map(c=>C.NEED_WORD[c]).join(' + ')}${t.schedule.type==='once'?' · due '+C.fmtDate(t.schedule.end||t.schedule.start):''}</span></span>
    </button>`;
  $('#lcd').innerHTML=`<h2>TODAY'S CARE</h2>
    <div class="list">${S.due.length? S.due.map(d=>row(d.task,d.done)).join('') : `<div class="empty">Nothing assigned today. ${esc(S.pet.name)} is taking a nap.</div>`}</div>
    ${upcoming.length?`<h2 style="margin-top:16px">COMING UP</h2><div class="list">${upcoming.map(([d,t])=>`<div class="item"><span class="ico">${C.FORMATS[t.format].icon}</span><span>${esc(t.title)}<br><span class="meta">opens ${C.fmtDate(d)}</span></span></div>`).join('')}</div>`:''}
    <p class="meta" style="margin-top:12px;color:var(--dark);font-size:17px">Done tasks can be replayed for practice.</p>`;
  $$('[data-task]').forEach(b=>b.onclick=()=>{ const t=S.tasks.find(x=>x.id===b.dataset.task); if(t) Student.play(t); });
};
Student.mail=function(){
  const read=S.st.readIds||[];
  const tn=S.cls.teacher;
  $('#lcd').innerHTML=`<h2>MAIL</h2><p>${esc(S.pet.name)} keeps every note from ${esc(tn)}.</p>
    <div class="list">${S.messages.length? S.messages.map(m=>`<div class="mail ${read.includes(m.id)?'':'unread'}"><div class="from"><span>${m.kind==='assignment'?'ASSIGNMENT':m.kind==='nudge'?'REMINDER':'NOTE'} · ${esc(tn)}</span><span>${new Date(m.ts).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span></div><div class="${cjk(m.text)}">${escT(m.kind==='nudge'? `Do "${m.task}" today, please!` : m.text)}</div>${m.due?`<div class="from" style="margin-top:6px">DUE ${esc(C.fmtDate(m.due))}</div>`:''}</div>`).join('') : '<div class="empty">No mail yet.</div>'}</div>`;
  const unread=S.messages.filter(m=>!read.includes(m.id)).map(m=>m.id);
  if(unread.length){ S.st.readIds=read.concat(unread); DB.patchStudent(S.st.id,{readIds:S.st.readIds}); }
};
Student.style=function(){
  $('#lcd').innerHTML=`<h2>STYLE</h2><div class="field"><label for="rn">NAME</label><input id="rn" maxlength="14" value="${esc(S.st.pet.name)}"></div><div id="sty"></div>`;
  const pet=JSON.parse(JSON.stringify(S.st.pet));
  let tmr=null;
  const save=()=>{ clearTimeout(tmr); tmr=setTimeout(()=>{ const p=Object.assign({}, S.st.pet, {name:pet.name, hat:pet.hat, shade:pet.shade, tint:pet.tint, shell:pet.shell}); S.st.pet=p; S.pet=Object.assign({}, S.pet, {name:p.name, hat:p.hat, shade:p.shade, tint:p.tint, shell:p.shell}); DB.patchStudent(S.st.id,{pet:p}); paintEmblem(p); }, 300); };
  $('#rn').oninput=e=>{ pet.name=e.target.value.trim()||S.st.pet.name; save(); };
  styleEditor($('#sty'), pet, save);
};
Student.settings=async function(){
  const perm=NATIVE? await KMN.notifPerm() : ('Notification' in window)? Notification.permission : 'unsupported';
  const hr=ME.reminderHour!=null? ME.reminderHour : ((S.cls.settings&&S.cls.settings.reminderHour)||16);
  $('#lcd').innerHTML=`<h2>SETTINGS</h2>
    <div class="field"><label>NOTIFICATIONS</label>
    ${perm==='granted'?`<p>On. ${esc(S.pet.name)} will message you.</p><button class="btn ghost" id="ntest">SEND A TEST</button>`
      : perm==='denied'?`<p>Blocked in your ${NATIVE?'iPhone Settings (Settings → Notifications → KeepMe)':'browser settings'}. Turn them on there so ${esc(S.pet.name)} can reach you.</p>`
      : perm==='unsupported'?`<p>This browser can't show notifications. On iPhone, add KeepMe to your Home Screen first (Share → Add to Home Screen).</p>`
      : `<button class="btn" id="non">LET ${esc(S.pet.name.toUpperCase())} MESSAGE ME</button>`}</div>
    <div class="field"><label for="rh">REMIND ME AFTER</label><select id="rh">${Array.from({length:15},(_,i)=>i+8).map(h=>`<option value="${h}" ${h===hr?'selected':''}>${h>12?h-12:h}:00 ${h>=12?'PM':'AM'}</option>`).join('')}</select></div>
    <div class="field"><label>CLASS</label><p>${esc(S.cls.name)} · ${esc(S.cls.teacher)}<br>You: ${esc(S.st.name)}</p></div>
    ${DB.mode==='firebase'?(()=>{ const a=DB.account()||{}; return a.anonymous
      ? `<div class="field"><label>ACCOUNT</label><p>${esc(S.pet.name)} lives on this device only.</p><p>Keep ${esc(S.pet.name)} on every device:</p><button class="btn ghost" id="sgoogle">WITH GOOGLE</button><button class="btn" id="sapple" style="background:#000;color:#fff">${APPLE_LOGO}WITH APPLE</button><button class="btn ghost" id="semail">WITH EMAIL</button></div>`
      : `<div class="field"><label>ACCOUNT</label><p>${esc(a.email||a.name)}</p></div>`; })():''}
    ${DB.mode==='firebase'?`<button class="btn ghost" id="sdel">DELETE MY ACCOUNT</button>`:''}
    <div style="flex:1"></div>
    ${ME.teacher?`<button class="btn ghost" onclick="location.hash='#/teacher'">TEACHER DASHBOARD</button>`:''}
    <button class="btn ghost" id="out">LOG OUT OF THIS DEVICE</button>
    <button class="btn ghost" data-nav2="home">BACK</button>`;
  const non=$('#non'); if(non) non.onclick=async()=>{ const r=NATIVE? await KMN.notifRequest() : await Notification.requestPermission(); if(r==='granted'){ Student.notify('Hi! It\'s me, '+S.pet.name+'. I\'ll let you know when I need you.', 'hello'); registerPeriodic(); } Student.go('settings'); };
  const nt=$('#ntest'); if(nt) nt.onclick=()=>Student.notify(C.say('reminder',{species:S.pet.species,name:S.pet.name,task:'today\'s review',seed:String(Date.now())}), 'test'+Date.now());
  $('#rh').onchange=e=>{ ME.reminderHour=+e.target.value; saveMe(); Student.snapshotForSW(); toast('Saved'); };
  const sdel=$('#sdel'); if(sdel) sdel.onclick=async()=>{ if(await deleteAccountFlow({classCode:S.cls.code, petName:S.pet.name})){ teardown(); location.hash='#/'; } };
  const se=$('#semail'); if(se) se.onclick=async()=>{
    const r=await emailModal({title:'Keep '+S.pet.name+' on every device', intro:'Make an email account. Sign in with it on any device to see '+S.pet.name+'.', create:true}); if(!r) return;
    try{ await DB.linkEmail(r.email,r.pw); toast('Done. Sign in with '+r.email+' on any device to see '+S.pet.name+'.'); Student.go('settings'); }
    catch(e){ toast(authMsg(e)); }
  };
  // Linking keeps the same account id, so the creature comes along. If that Google/Apple account was already used, it can't be merged.
  [['#sgoogle','google'],['#sapple','apple']].forEach(([id,kind])=>{ const b=$(id); if(b) b.onclick=async()=>{
    const before=(DB.account()||{}).uid;
    if(!(await oauthSignIn(kind))) return;
    const a=DB.account(); if(a.uid===before){ toast('Done. Sign in with '+PROV[kind]+' on any device to see '+S.pet.name+'.'); Student.go('settings'); }
    else { toast('That '+PROV[kind]+' account was already in use, so you\'re signed in as it now.'); delete ME.studentId; saveMe(); location.hash='#/join/'+S.cls.code; }
  }; });
  $('#out').onclick=async()=>{
    const a=DB.mode==='firebase'? (DB.account()||{}) : null;
    const msg= !a ? 'Log out? You can log back in with your name and PIN.'
      : a.anonymous ? 'Log out? '+S.pet.name+' lives on this device only, so you won\'t be able to get back to it. Tap "Keep on every device" first if you want to keep it.'
      : 'Log out? Sign in with '+(DB.provider()==='password'?(a.email||'your email'):PROV[DB.provider()])+' again to get back to '+S.pet.name+'.';
    if(!(await ask(msg,'Log out'))) return; delete ME.studentId; saveMe(); if(a) await DB.signOut(); location.hash='#/'; };
  $('[data-nav2]').onclick=()=>Student.go('home');
};

/* ----- notifications ----- */
Student.notify=async function(body, tag){
  const title=S.pet.name+' the '+C.SPECIES[S.pet.species].name;
  // in-app banner, unless the creature is already saying it on the home screen
  const onHome=!document.hidden && S.screen==='home' && !S.busy;
  $$('.notif').forEach(x=>x.remove());
  if(!onHome || String(tag).startsWith('test') || tag==='hello'){
  const n=document.createElement('div'); n.className='notif'; n.innerHTML=`<canvas width="44" height="44"></canvas><div><b>${esc(title)}</b><span class="${cjk(body)}">${escT(body)}</span></div>`;
  document.body.appendChild(n); petCanvas($('canvas',n), S.pet, {t:1}); n.onclick=()=>{ n.remove(); if(!S.busy) Student.go(tag&&String(tag).startsWith('msg:')?'mail':'home'); }; setTimeout(()=>n.remove(),6000);
  }
  if(NATIVE){ if((String(tag).startsWith('test') || tag==='hello' || document.hidden) && (await KMN.notifPerm())==='granted') KMN.notifyNow(title, body); return; }
  if(!('Notification' in window) || Notification.permission!=='granted') return;
  if(!document.hidden && !String(tag).startsWith('test') && tag!=='hello') return; // already showing the banner
  try{ const reg=await navigator.serviceWorker.getRegistration(); const opts={body, tag, icon:'icons/icon-192.png', badge:'icons/icon-192.png', data:{url:location.href.split('#')[0]+'#/student'}};
    if(reg) reg.showNotification(title, opts); else new Notification(title, opts); }catch(e){ console.warn(e); }
};
Student.checkAlerts=function(){
  const hr=new Date().getHours(), remind=ME.reminderHour!=null?ME.reminderHour:((S.cls.settings&&S.cls.settings.reminderHour)||16);
  for(const a of S.alerts){
    if(ME.notified[a.id] || a.quiet) continue;
    const timely = ['message','nudge','newTask','fainted','sick','egg'].includes(a.kind) || (a.kind==='morning' && hr>=7) || hr>=remind;
    if(!timely) continue;
    ME.notified[a.id]=Date.now(); saveMe();
    Student.notify(a.text, a.id);
    break; // one at a time
  }
  // forget old keys
  const cut=Date.now()-14*C.DAY; Object.keys(ME.notified).forEach(k=>{ if(ME.notified[k]<cut) delete ME.notified[k]; }); saveMe();
};
/* Snapshot for the service worker's background check (Chrome/Android installed app). */
Student.snapshotForSW=async function(){
  if(NATIVE && S && S.pet){ // the app schedules its own daily reminder instead of a service worker
    const open=S.due.filter(d=>!d.done).map(d=>d.task.title);
    const hr=ME.reminderHour!=null?ME.reminderHour:((S.cls.settings&&S.cls.settings.reminderHour)||16);
    KMN.scheduleReminder(hr, S.pet.name+' the '+C.SPECIES[S.pet.species].name, C.say('reminder',{species:S.pet.species,name:S.pet.name,task:open[0]||'today\'s review',seed:S.st.id+C.today()}));
    return;
  }
  if(!('caches' in window) || !S) return;
  try{
    const open=S.due.filter(d=>!d.done).map(d=>d.task.title);
    const snap={date:C.today(), open, name:S.pet.name, species:S.pet.species, line: open.length? C.say('reminder',{species:S.pet.species,name:S.pet.name,task:open[0],seed:S.st.id}) : '',
      remindHour: ME.reminderHour!=null?ME.reminderHour:((S.cls.settings&&S.cls.settings.reminderHour)||16), url: location.href.split('#')[0]+'#/student'};
    const c=await caches.open('snapgap-state'); await c.put('/__snapgap_state', new Response(JSON.stringify(snap),{headers:{'content-type':'application/json'}}));
  }catch(e){}
};
async function registerPeriodic(){
  try{ const reg=await navigator.serviceWorker.ready; if(reg.periodicSync){ await reg.periodicSync.register('snapgap-check',{minInterval:60*60*1000}); } }catch(e){}
}

/* ----- play an activity ----- */
Student.play=async function(task, preview){
  S.busy=true;
  $('#lcd').innerHTML=`<div class="empty">Loading…</div>`;
  let qs;
  try{ qs=await C.buildQuestions(task, preview?'preview':S.st.id, BASE); }catch(e){ console.error(e); $('#lcd').innerHTML='<div class="empty">Could not load questions.</div>'; S.busy=false; return; }
  if(!qs.length){ $('#lcd').innerHTML='<div class="empty">This task has no questions yet.</div>'; S.busy=false; return; }
  const ctx={task, qs, i:0, results:[], pet:S.pet, preview};
  splash(task.format==='catch'?'SNACK TIME!':task.format==='bubble'?'BATH TIME!':task.format==='match'?'PLAY TIME!':'REVIEW TIME!');
  const runner={quiz:runQuiz, catch:runDrop, bubble:runDrop, match:runMatch}[task.format]||runQuiz;
  runner(ctx, results=>Student.finish(ctx, results));
};
Student.finish=async function(ctx, results){
  const task=ctx.task, total=results.length, right=results.filter(r=>r.ok).length;
  const pct=total? Math.round(right/total*100):0, passed=pct>=(task.pass||70);
  if(!ctx.preview) C.recordAnswers(S.st.id, results.filter(r=>r.id));
  const sp=C.SPECIES[S.pet.species];
  let evolved=null;
  if(passed && !ctx.preview){
    const before=S.st.pet.stage||C.stageFor(S.st.pet.careDays);
    let pet=C.simulate(S.st.pet, S.tasks, Date.now(), S.cls.settings);
    pet=C.careFor(pet, task.care);
    const k=C.today(); if(!pet.careDays.includes(k)) pet.careDays=pet.careDays.concat(k);
    pet.stage=C.stageFor(pet.careDays);
    if(pet.stage!==before) evolved=pet.stage;
    S.st.pet=pet; S.pet=pet;
    await DB.patchStudent(S.st.id,{pet});
    await DB.putDone({id:DB.uid(), classCode:S.cls.code, studentId:S.st.id, taskId:task.id, date:k, score:right, total, pct, passed:true, ts:Date.now()});
  } else if(!ctx.preview){
    await DB.putDone({id:DB.uid(), classCode:S.cls.code, studentId:S.st.id, taskId:task.id, date:C.today(), score:right, total, pct, passed:false, ts:Date.now()});
  }
  S.busy=false;
  const item= task.care.includes('food')? SP.FOOD[S.pet.species] : task.care.includes('clean')? 'bubble' : 'heart';
  $('#lcd').innerHTML=`<h2>${passed?'NICE WORK!':'NOT QUITE'}</h2>
    <div class="bubble"><b>${esc(S.pet.name.toUpperCase())}</b>${escT(passed? (evolved==='baby'?'I hatched!! Hi! I\'m '+S.pet.name+'!': evolved? 'Whoa... I\'m growing!' : C.say('passed',{species:S.pet.species,name:S.pet.name,seed:String(Date.now())})) : C.say('failed',{species:S.pet.species,seed:String(Date.now())}))}</div>
    <div class="stage"><canvas class="pet" id="petc" width="250" height="200"></canvas></div>
    <p style="text-align:center">${right} / ${total} correct · ${pct}% <span class="meta">(need ${task.pass||70}%)</span></p>
    ${passed?`<p style="text-align:center">+${task.care.map(c=>C.NEED_WORD[c]).join(' +')}</p>`:''}
    ${ctx.preview?'<p style="text-align:center">(Preview: nothing was saved)</p>':''}
    ${!passed?`<button class="btn" id="again">TRY AGAIN</button>`:''}
    <button class="btn ${passed?'':'ghost'}" id="home">${passed?'BACK TO '+esc(S.pet.name.toUpperCase()):'LATER'}</button>
    ${results.some(r=>!r.ok)?`<button class="btn ghost" id="rev">REVIEW MISSES</button>`:''}`;
  if(passed){ S.anim={mood:'eat', item, until:Date.now()+1600}; splash(evolved==='baby'?'HATCHED!':evolved?'EVOLVED!':task.care.length===3?'ALL CARED FOR!':task.care[0]==='food'?'FED!':task.care[0]==='clean'?'SQUEAKY CLEAN!':'SO FUN!'); }
  else S.anim={mood:'sad', until:Date.now()+1500};
  Student.animate();
  const ag=$('#again'); if(ag) ag.onclick=()=>Student.play(task, ctx.preview);
  $('#home').onclick=()=>{ if(ctx.preview && ctx.onClose) return ctx.onClose(); Student.refresh().then(()=>Student.go('home')); };
  const rv=$('#rev'); if(rv) rv.onclick=()=>{
    $('#lcd').innerHTML=`<h2>REVIEW</h2><div class="list">${results.filter(r=>!r.ok).map(r=>`<div class="mail"><div class="${cjk(r.q)}">${esc(r.q)}</div><div class="from" style="margin-top:4px">ANSWER</div><div class="${cjk(r.answer)}">${esc(r.answer)}</div>${r.why?`<div class="meta" style="margin-top:4px">${esc(r.why)}</div>`:''}</div>`).join('')}</div><button class="btn" id="home2">DONE</button>`;
    $('#home2').onclick=()=>{ if(ctx.preview && ctx.onClose) return ctx.onClose(); Student.go('home'); };
  };
  if(S.dirty){ S.dirty=false; Student.refresh(); }
};
function answerText(q){ return q.type==='typed'? (q.pinyin? L.displayPinyin(q.ans[0]) : q.ans[0]) : q.o[q.a]; }

/* Quick Quiz */
function runQuiz(ctx, done){
  const results=[];
  const show=(i)=>{
    if(!S.busy) return;
    if(i>=ctx.qs.length) return done(results);
    const q=ctx.qs[i];
    const accents = q.lang==='es'? ['á','é','í','ó','ú','ñ','ü'] : q.pinyin? ['ā','á','ǎ','à','ī','í','ǐ','ì','ō','ó','ǒ','ò','ū','ú','ǔ','ù','ǖ','ǘ','ǚ','ǜ','ē','é','ě','è'] : [];
    $('#lcd').innerHTML=`<div class="qhead"><span>${esc(ctx.task.title.toUpperCase().slice(0,26))}</span><span>${i+1}/${ctx.qs.length}</span></div>
      <div class="qcard"><canvas class="mini-pet" id="mp" width="64" height="64"></canvas>${q.sub?`<div class="sub">${esc(q.sub)}</div>`:''}<div class="qt${q.big?' big':''}${cjk(q.q)}">${escT(q.q)}</div></div>
      ${q.type==='typed'?`<div class="typed"><input id="ti" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type it"><button class="btn" id="tgo">GO</button></div>${accents.length?`<div class="accentbar">${accents.map(a=>`<button data-acc="${a}">${a}</button>`).join('')}</div>`:''}`
      : `<div class="choices">${q.o.map((o,j)=>`<button class="choice${q.bigOpts?' big':''}${cjk(o)}" data-c="${j}">${esc(o)}</button>`).join('')}</div>`}
      <div id="fb"></div>`;
    const mp=$('#mp'); petCanvas(mp, ctx.pet, {mood:'ok', t:i});
    const after=(ok, note)=>{
      results.push({id:q.id, ok, q:q.q+(q.sub?' ('+q.sub+')':''), answer:answerText(q), why:q.why});
      petCanvas(mp, ctx.pet, {mood:ok?'happy':'sad', t:i});
      $('#fb').innerHTML=`<div class="feedback"><b>${ok?'CORRECT!':'NOPE'}</b>${!ok?`Answer: <span class="${cjk(answerText(q))}">${esc(answerText(q))}</span><br>`:''}${note?esc(note)+'<br>':''}${q.why?`<span class="meta${cjk(q.why)}">${escT(q.why)}</span>`:''}</div><button class="btn" id="nx">${i+1<ctx.qs.length?'NEXT':'FINISH'}</button>`;
      $('#nx').onclick=()=>show(i+1); $('#nx').focus();
      const lcd=$('#lcd'); lcd.scrollTop=lcd.scrollHeight;
    };
    if(q.type==='typed'){
      const ti=$('#ti'); ti.focus();
      $$('[data-acc]').forEach(b=>b.onclick=()=>{ const s=ti.selectionStart||ti.value.length; ti.value=ti.value.slice(0,s)+b.dataset.acc+ti.value.slice(ti.selectionEnd||s); ti.focus(); ti.setSelectionRange(s+1,s+1); });
      const sub=()=>{ if(!ti.value.trim()) return; const r=L.checkTyped(q, ti.value, {accents:ctx.task.accents||'forgive', strictTones:true}); ti.disabled=true; $('#tgo').disabled=true; $$('[data-acc]').forEach(b=>b.disabled=true); after(r.ok, r.note); };
      $('#tgo').onclick=sub; ti.onkeydown=e=>{ if(e.key==='Enter') sub(); };
    } else {
      $$('[data-c]').forEach(b=>b.onclick=()=>{
        const j=+b.dataset.c; $$('[data-c]').forEach(x=>{ x.disabled=true; if(+x.dataset.c===q.a) x.classList.add('right'); else if(x===b) x.classList.add('wrong'); });
        after(j===q.a);
      });
    }
  };
  show(0);
}
/* Snack Drop (falling) and Bubble Bath (rising) */
function runDrop(ctx, done){
  const results=[]; const bub=ctx.task.format==='bubble';
  const item= bub? 'bubble' : SP.FOOD[ctx.pet.species];
  const DUR=14000;
  const show=(i)=>{
    if(!S.busy) return;
    if(i>=ctx.qs.length) return done(results);
    const q=ctx.qs[i]; const opts=q.o.slice(0,4);
    $('#lcd').innerHTML=`<div class="qhead"><span>${bub?'BUBBLE BATH':'SNACK DROP'}</span><span>${i+1}/${ctx.qs.length}</span></div>
      <div class="qcard" style="padding:6px 8px">${q.sub?`<div class="sub">${esc(q.sub)}</div>`:''}<div class="qt${q.big?' big':''}${cjk(q.q)}" style="${q.big?'font-size:40px':''}">${esc(q.q)}</div></div>
      <div class="timer"><i id="tm"></i></div>
      <div class="arena" id="ar"><canvas class="pet" id="ap" width="120" height="96"></canvas></div>`;
    const ar=$('#ar'); const ap=$('#ap');
    const H=ar.clientHeight;
    const drops=opts.map((o,j)=>{ const d=document.createElement('button'); d.className='drop'+(bub?' bub':'')+(q.bigOpts?' big':'')+cjk(o); if(o.length>40) d.style.fontSize='15px'; d.innerHTML=`<canvas width="32" height="32"></canvas><span>${esc(o)}</span>`; d.style.left=(j%2?52:2)+'%'; ar.appendChild(d); SP.drawItem($('canvas',d).getContext('2d'), item, 0, 0, 4); return d; });
    const hMax=Math.max(...drops.map(d=>d.offsetHeight)), gap=hMax+10;
    const travel=Math.max(0, H-104-gap-hMax);
    let start=performance.now(), ended=false, raf;
    let mood='ok', mt=0;
    const step=(now)=>{
      if(ended || !S.busy) return;
      const k=Math.min(1,(now-start)/DUR);
      drops.forEach((d,j)=>{
        const row=(j<2?0:gap);
        const y= bub? (travel*(1-k)) + row + Math.sin(now/420+j*1.7)*3 : (k*travel) + row;
        d.style.top=Math.max(2,y)+'px';
      });
      $('#tm').style.width=((1-k)*100)+'%';
      mt++; if(mt%12===0){ petCanvas(ap, ctx.pet, {mood, t:mt/12|0}); if(bub && mood==='ok'){ const c2=ap.getContext('2d'); SP.drawItem(c2,'mud',18,60,2); SP.drawItem(c2,'mud',86,48,2);} }
      if(k>=1) return finish(-1);
      raf=requestAnimationFrame(step);
    };
    const finish=(j)=>{
      if(ended) return; ended=true; cancelAnimationFrame(raf);
      const ok=j===q.a;
      drops.forEach((d,x)=>{ d.disabled=true; if(x===q.a) d.classList.add('hit'); else d.classList.add('miss'); });
      results.push({id:q.id, ok, q:q.q+(q.sub?' ('+q.sub+')':''), answer:answerText(q), why:q.why});
      mood= ok?'eat':'sad'; petCanvas(ap, ctx.pet, {mood, t:1});
      const fb=document.createElement('div'); fb.className='feedback'; fb.style.cssText='position:absolute;left:6px;right:6px;bottom:100px;background:var(--glass)';
      fb.innerHTML=`<b>${ok?(bub?'SCRUB!':'YUM!'):j<0?'TOO SLOW':'BLEH'}</b>${!ok?'Answer: '+esc(answerText(q)):''}`; ar.appendChild(fb);
      setTimeout(()=>show(i+1), ok?900:1900);
    };
    drops.forEach((d,j)=>d.onclick=()=>finish(j));
    petCanvas(ap, ctx.pet, {mood:'ok', t:0});
    raf=requestAnimationFrame(step);
  };
  show(0);
}
/* Match Up */
function runMatch(ctx, done){
  const pairs=ctx.qs.map(q=>({id:q.id, a:q.q+(q.sub&&q.lang==='es'?' ('+q.sub+')':''), b:answerText(q), q, big:q.big}));
  const rounds=[]; for(let i=0;i<pairs.length;i+=4) rounds.push(pairs.slice(i,i+4));
  const results=[];
  const play=(r)=>{
    if(!S.busy) return;
    if(r>=rounds.length) return done(results);
    const rp=rounds[r]; const missed=new Set(); let matched=0, sel=null;
    const cards=C.shuffle(rp.flatMap((p,j)=>[{j,side:'a',t:p.a,big:p.big},{j,side:'b',t:p.b}]));
    $('#lcd').innerHTML=`<div class="qhead"><span>MATCH UP</span><span>ROUND ${r+1}/${rounds.length}</span></div>
      <p>Tap two cards that go together.</p>
      <div class="grid4">${cards.map((c,x)=>`<button class="card${c.big?' big':''}${cjk(c.t)}" data-x="${x}">${esc(c.t)}</button>`).join('')}</div>
      <div class="stage" style="min-height:110px"><canvas class="pet" id="mpc" width="150" height="110" style="max-width:150px"></canvas></div>`;
    const mpc=$('#mpc'); petCanvas(mpc, ctx.pet, {mood:'ok',t:0});
    $$('[data-x]').forEach(b=>b.onclick=()=>{
      const c=cards[+b.dataset.x]; if(b.classList.contains('gone')) return;
      if(!sel){ sel={b,c}; b.classList.add('sel'); return; }
      if(sel.b===b){ b.classList.remove('sel'); sel=null; return; }
      if(sel.c.j===c.j && sel.c.side!==c.side){
        sel.b.classList.add('gone'); b.classList.add('gone'); matched++;
        petCanvas(mpc, ctx.pet, {mood:'happy',t:matched}); SP.drawItem(mpc.getContext('2d'),'heart',110,8,3);
        sel=null;
        if(matched===rp.length){ rp.forEach(p=>results.push({id:p.id, ok:!missed.has(p.j), q:p.a, answer:p.b, why:p.q.why})); setTimeout(()=>play(r+1),700); }
      } else {
        missed.add(sel.c.j); missed.add(c.j);
        [sel.b,b].forEach(x=>{ x.classList.add('bad'); setTimeout(()=>x.classList.remove('bad','sel'),350); });
        petCanvas(mpc, ctx.pet, {mood:'sad',t:1}); sel=null;
      }
    });
  };
  play(0);
}

/* Preview an activity in a phone frame (teacher side) */
async function previewTask(task){
  const back=document.createElement('div'); back.className='modal-back';
  const pet={species:'otter', name:'Preview', hat:'gradcap', shade:'', tint:'classic', shell:{color:C.SPECIES.otter.color, pattern:'signature'}, meters:{food:60,play:60,clean:60}, careDays:['x','y','z','w','v','u'], stage:'kid'};
  back.innerHTML=`<div class="modal phone"><button class="modal-x" aria-label="Close preview">✕</button>${deviceShell(pet,'',{buttons:false})}</div>`;
  document.body.appendChild(back);
  const prevS=S;
  S={st:{id:'preview', pet}, pet, cls:{settings:{}}, tasks:[], done:[], messages:[], busy:false, t:0};
  const close=()=>{ S&&(S.busy=false); back.remove(); S=prevS; };
  $('.modal-x',back).onclick=close;
  paintEmblem(pet);
  const ctxOverride=Student.finish;
  Student.finish=function(ctx,res){ ctx.onClose=close; return ctxOverride.call(Student, ctx, res); };
  await Student.play(task, true);
  Student.finish=ctxOverride;
  const orig=back.remove.bind(back); back.remove=()=>{ Student.finish=ctxOverride; orig(); };
}

/* =================== TEACHER =================== */
const Teacher={};
let T=null;
Teacher.start=async function(){
  if(DB.mode==='firebase'){
    const a=DB.account();
    if(!a || a.anonymous) return Teacher.signin();
    if(ME.teacher && ME.teacher.code && !ME.teacher.pick){ const cls=await DB.getClass(ME.teacher.code); if(cls && DB.isOwner(cls)) return Teacher.open(cls); }
    return Teacher.setup();
  }
  if(ME.teacher){ const cls=await DB.getClass(ME.teacher.code); if(cls && cls.teacherKey===ME.teacher.key) return Teacher.open(cls); }
  Teacher.setup();
};
/* Firebase mode: teachers sign in with their Ate Your Homework account (same as the Teacher Portal). */
Teacher.signin=function(){
  app.innerHTML=`<div class="dash"><header><div class="brandmark"><b>Keep<i>Me</i></b><span>for Teachers</span></div><div class="grow"></div><button class="tbtn alt sm" onclick="location.hash='#/'">Home</button></header>
    <main style="max-width:520px">
      <div class="panel"><h2>Sign in</h2><p class="lede">Use your Ate Your Homework account, the same one you use for the Teacher Portal.</p>
        <div class="form">
          <div><button class="tbtn" id="ggl" style="width:100%">Continue with Google</button></div>
          <div><button class="tbtn" id="gap" style="width:100%;background:#000;border-color:#000;color:#fff">${APPLE_LOGO}Continue with Apple</button></div>
          <div class="hint" style="text-align:center">or use email</div>
          <div><label class="l" for="em">Email</label><input type="email" id="em" autocomplete="email"></div>
          <div><label class="l" for="pw">Password</label><input type="password" id="pw" autocomplete="current-password"></div>
          <div class="toolbar" style="margin:0"><button class="tbtn alt" id="esin">Sign in</button><button class="tbtn alt" id="enew">Create account</button><button class="linkish" id="efgt" style="margin-left:auto">Forgot password?</button></div>
          <div id="aerr" style="color:var(--fail);font-weight:700"></div>
        </div></div>
    </main></div>`;
  const err=m=>{ $('#aerr').textContent=m; };
  const nice=e=>({'auth/invalid-credential':'That email and password don\'t match.','auth/wrong-password':'That email and password don\'t match.','auth/user-not-found':'No account with that email. Try "Create account."','auth/email-already-in-use':'That email already has an account. Try "Sign in."','auth/weak-password':'Use at least 6 characters for the password.','auth/invalid-email':'Check the email address.','auth/too-many-requests':'Too many tries. Wait a minute and try again.','auth/network-request-failed':'Can\'t reach the internet right now.'}[e.code]||'Sign-in didn\'t work. Try again.');
  const done=()=>{ delete ME.teacher; saveMe(); Teacher.start(); };
  [['#ggl','google'],['#gap','apple']].forEach(([id,kind])=>{ $(id).onclick=async()=>{ if(DB.account()&&DB.account().anonymous) await DB.signOut(); if(await oauthSignIn(kind)) done(); }; });
  const em=async create=>{ const e1=$('#em').value.trim(), p1=$('#pw').value; if(!e1||!p1) return err('Add your email and password.'); try{ if(DB.account()&&DB.account().anonymous) await DB.signOut(); await DB.email(e1,p1,create); done(); }catch(e){ err(nice(e)); } };
  $('#esin').onclick=()=>em(false); $('#enew').onclick=()=>em(true);
  $('#pw').onkeydown=e=>{ if(e.key==='Enter') em(false); };
  $('#efgt').onclick=async()=>{ const e1=$('#em').value.trim(); if(!e1) return err('Type your email first.'); try{ await DB.resetPassword(e1); err(''); toast('Reset link sent to '+e1); }catch(e){ err(nice(e)); } };
};
Teacher.setup=async function(){
  if(DB.mode==='firebase') return Teacher.setupAccount();
  app.innerHTML=`<div class="dash"><header><div class="brandmark"><b>Keep<i>Me</i></b><span>for Teachers</span></div><div class="grow"></div><button class="tbtn alt sm" onclick="location.hash='#/'">Home</button></header>
    <main style="max-width:760px">
      <div class="panel"><h2>Create a class</h2><p class="lede">Your students join with a 6-letter code, pick a creature, and keep it alive by finishing what you assign.</p>
        <div class="form"><div class="two"><div><label class="l" for="cn">Class name</label><input type="text" id="cn" placeholder="SPA 101 · Section 2"></div><div><label class="l" for="tn">What students call you</label><input type="text" id="tn" placeholder="Dr. Kerby"></div></div>
        <div><button class="tbtn" id="mk">Create class</button></div></div></div>
      <div class="panel"><h2>Open an existing class</h2><p class="lede">Use the class code and your teacher key (shown in Settings on your other device).</p>
        <div class="form"><div class="two"><div><label class="l" for="oc">Class code</label><input type="text" id="oc"></div><div><label class="l" for="ok">Teacher key</label><input type="text" id="ok"></div></div><div><button class="tbtn alt" id="op">Open</button> <span id="oerr" style="color:var(--fail);font-weight:700"></span></div></div></div>
    </main></div>`;
  $('#mk').onclick=async()=>{ const name=$('#cn').value.trim(), teacher=$('#tn').value.trim(); if(!name||!teacher) return toast('Add a class name and your name'); const cls=await DB.createClass({name,teacher}); ME.teacher={code:cls.code,key:cls.teacherKey}; saveMe(); Teacher.open(cls); };
  $('#op').onclick=async()=>{ const cls=await DB.getClass($('#oc').value); if(!cls||cls.teacherKey!==$('#ok').value.trim().toUpperCase()){ $('#oerr').textContent='Code and key don\'t match.'; return; } ME.teacher={code:cls.code,key:cls.teacherKey}; saveMe(); Teacher.open(cls); };
};
Teacher.setupAccount=async function(){
  const a=DB.account();
  app.innerHTML=`<div class="dash"><header><div class="brandmark"><b>Keep<i>Me</i></b><span>for Teachers</span></div><div class="grow"></div><span class="hint" style="margin-right:10px">${esc(a.email||a.name)}</span><button class="tbtn alt sm" id="sout">Sign out</button><button class="tbtn alt sm" onclick="location.hash='#/'">Home</button></header>
    <main style="max-width:760px">
      <div class="panel"><h2>Your classes</h2><div id="mine"><p class="lede">Loading…</p></div></div>
      <div class="panel"><h2>Create a class</h2><p class="lede">Your students join with a 6-letter code, pick a creature, and keep it alive by finishing what you assign.</p>
        <div class="form"><div class="two"><div><label class="l" for="cn">Class name</label><input type="text" id="cn" placeholder="SPA 101 · Section 2"></div><div><label class="l" for="tn">What students call you</label><input type="text" id="tn" placeholder="Dr. Kerby" value="${esc(a.name||'')}"></div></div>
        <div><button class="tbtn" id="mk">Create class</button></div></div></div>
      <div class="panel"><h2>Account</h2><p class="lede">Signed in as ${esc(a.email||a.name)}. Deleting your account erases every class you own and your sign-in.</p>
        <div><button class="tbtn alt" id="tdel">Delete my account</button></div></div>
    </main></div>`;
  $('#tdel').onclick=async()=>{ if(await deleteAccountFlow({teacher:true})){ location.hash='#/'; } };
  $('#sout').onclick=async()=>{ await DB.signOut(); delete ME.teacher; saveMe(); Teacher.signin(); };
  $('#mk').onclick=async()=>{ const name=$('#cn').value.trim(), teacher=$('#tn').value.trim(); if(!name||!teacher) return toast('Add a class name and your name');
    $('#mk').disabled=true; try{ const cls=await DB.createClass({name,teacher}); ME.teacher={code:cls.code}; saveMe(); Teacher.open(cls); }catch(e){ console.warn(e); $('#mk').disabled=false; toast('Couldn\'t create the class. Check your connection.'); } };
  let list=[]; try{ list=await DB.listMyClasses(); }catch(e){ console.warn(e); }
  list.sort((x,y)=>(y.created||0)-(x.created||0));
  $('#mine').innerHTML= list.length? `<div class="toolbar" style="flex-direction:column;align-items:stretch;gap:8px;margin:0">${list.map(c=>`<button class="tbtn alt" data-open="${esc(c.code)}" style="display:flex;justify-content:space-between"><span>${esc(c.name)}</span><span style="font-family:ui-monospace,monospace;letter-spacing:1px">${esc(c.code)}</span></button>`).join('')}</div>`
    : `<p class="lede">No KeepMe classes yet. Create one below.</p>`;
  $$('[data-open]').forEach(b=>b.onclick=()=>{ const c=list.find(x=>x.code===b.dataset.open); ME.teacher={code:c.code}; saveMe(); Teacher.open(c); });
};
Teacher.open=async function(cls){
  T={cls, tab:T&&T.tab||'class', students:[], tasks:[], done:[], messages:[]};
  app.innerHTML=`<div class="dash"><header><div class="brandmark"><b>Keep<i>Me</i></b><span>for Teachers</span></div><span class="sep"></span><div class="cls" id="hcls"></div><div class="grow"></div>
    <span class="codelbl">Class code</span><span class="code" id="hcode"></span>
    <button class="tbtn alt sm" id="stuview" title="See what students see">Student view</button></header>
    <nav role="tablist">${[['class','Class'],['tasks','Care tasks'],['messages','Messages'],['results','Results'],['settings','Settings']].map(([k,n])=>`<button role="tab" data-t="${k}">${n}</button>`).join('')}</nav>
    <main id="tmain"></main></div>`;
  $$('[data-t]').forEach(b=>b.onclick=()=>{ T.tab=b.dataset.t; Teacher.render(); });
  $('#stuview').onclick=()=>{ location.hash='#/join/'+T.cls.code; };
  await Promise.all([Teacher.load(), loadPacks().catch(()=>{})]); Teacher.render();
  // a deck sent from Notekin opens as a new care task for this class
  try{ const h=JSON.parse(localStorage.getItem('ayh.notekin.handoff')||'null');
    if(h&&h.target==='snapgap'&&Array.isArray(h.questions)&&h.questions.length&&Date.now()-h.ts<864e5){ localStorage.removeItem('ayh.notekin.handoff'); T.tab='tasks'; Teacher.render();
      Teacher.builder(null,'once',{title:h.title||'Notekin cards',format:'match',questions:h.questions}); toast('Cards from Notekin are ready. Check the dates and assign.'); } }catch(e){ console.warn(e); }
  const off=DB.subscribe(cls.code, async()=>{ if($('.modal-back')) { T.dirty=true; return; } await Teacher.load(); Teacher.render(true); });
  cleanup.push(off);
};
Teacher.load=async function(){
  const [cls,students,tasks,done,messages]=await Promise.all([DB.getClass(T.cls.code), DB.listStudents(T.cls.code), DB.listTasks(T.cls.code), DB.listDone(T.cls.code), DB.listMessages(T.cls.code)]);
  T.cls=cls||T.cls; T.students=students.sort((a,b)=>a.name.localeCompare(b.name)); T.tasks=tasks.sort((a,b)=>(b.created||0)-(a.created||0)); T.done=done; T.messages=messages.sort((a,b)=>b.ts-a.ts);
  const now=Date.now();
  T.pets=Object.fromEntries(T.students.filter(s=>s.pet).map(s=>{ const p=C.simulate(s.pet, T.tasks, now, T.cls.settings); p.stage=C.stageFor(p.careDays); return [s.id,p]; }));
};
Teacher.render=function(soft){
  $('#hcls').textContent=T.cls.name; $('#hcode').textContent=T.cls.code;
  $$('[data-t]').forEach(b=>b.setAttribute('aria-selected', b.dataset.t===T.tab));
  const y=window.scrollY;
  ({class:Teacher.classTab, tasks:Teacher.tasksTab, messages:Teacher.messagesTab, results:Teacher.resultsTab, settings:Teacher.settingsTab})[T.tab]();
  drawThumbs($('#tmain'));
  if(soft) window.scrollTo(0,y);
};
function thumbAttr(p){ return esc(JSON.stringify({species:p.species, stage:p.stage, hat:p.hat, shade:p.shade, mood:C.mood(p)==='sleep'?'happy':C.mood(p)})); }
Teacher.classTab=function(){
  const k=C.today();
  const withPets=T.students.filter(s=>T.pets[s.id]);
  const counts={thriving:0,okay:0,needy:0,sick:0,fainted:0,egg:0}; withPets.forEach(s=>counts[C.status(T.pets[s.id])]++);
  const dueToday=T.tasks.filter(t=>C.activeOn(t,k));
  const doneToday=T.students.filter(s=>dueToday.length && dueToday.every(t=>C.passedOn(T.done,s.id,t,k))).length;
  $('#tmain').innerHTML=`<div class="panel">
    <h2>${esc(T.cls.name)}</h2><p class="lede">${T.students.length} student${T.students.length===1?'':'s'} · ${dueToday.length} task${dueToday.length===1?'':'s'} due today · ${C.fmtDate(k)}</p>
    ${!T.students.length?`<div class="callout" style="margin-bottom:16px">Share the class code <b style="font-family:ui-monospace,monospace;letter-spacing:1px">${T.cls.code}</b> or this link with students: <span style="user-select:all">${esc(location.href.split('#')[0]+'#/join/'+T.cls.code)}</span></div>`:''}
    <div class="stats">
      <div class="stat good"><b>${doneToday}/${T.students.length}</b><span>finished everything today</span></div>
      <div class="stat good"><b>${counts.thriving+counts.okay}</b><span>creatures healthy</span></div>
      <div class="stat warn"><b>${counts.needy}</b><span>creatures needy</span></div>
      <div class="stat bad"><b>${counts.sick+counts.fainted}</b><span>sick or fainted</span></div>
      <div class="stat"><b>${counts.egg}</b><span>still eggs (no tasks done yet)</span></div>
    </div>
    <div class="toolbar"><button class="tbtn purple" id="nudgeAll" ${dueToday.length?'':'disabled'}>Send reminder to unfinished students</button><button class="tbtn alt" id="copyLink">Copy join link</button></div>
    <div style="overflow:auto"><table class="roster"><thead><tr><th></th><th>Student</th><th>Creature</th><th>Status</th><th>Food · Play · Bath</th><th>Care days</th><th>Today</th><th></th></tr></thead><tbody>
    ${T.students.map(s=>{ const p=T.pets[s.id]; const st=p?C.status(p):'none'; const todayDone=dueToday.filter(t=>C.passedOn(T.done,s.id,t,k)).length;
      return `<tr><td>${p?`<canvas width="88" height="88" data-thumb="${thumbAttr(p)}"></canvas>`:''}</td><td><b>${esc(s.name)}</b></td>
      <td>${p?`${esc(p.name)}<br><small>${C.SPECIES[p.species].name} · ${p.stage}</small>`:'<small>choosing…</small>'}</td>
      <td>${p?`<span class="pill ${st}">${st}</span>`:''}</td>
      <td>${p&&p.stage!=='egg'?`<span class="mbar">${['food','play','clean'].map(m=>`<i style="--v:${Math.round(p.meters[m])}%" title="${C.NEED_WORD[m]} ${Math.round(p.meters[m])}"></i>`).join('')}</span>`:''}</td>
      <td>${p?p.careDays.length:0}</td>
      <td>${dueToday.length?`${todayDone}/${dueToday.length}`:'—'}</td>
      <td><button class="tbtn alt sm" data-rm="${s.id}" title="Remove from class">Remove</button></td></tr>`; }).join('')}
    </tbody></table></div></div>`;
  $('#copyLink').onclick=()=>{ navigator.clipboard&&navigator.clipboard.writeText(location.href.split('#')[0]+'#/join/'+T.cls.code); toast('Join link copied'); };
  $('#nudgeAll').onclick=async()=>{ const open=dueToday[0]; await DB.putMessage({id:DB.uid(), classCode:T.cls.code, kind:'nudge', task:open.title, text:'Reminder: '+open.title, ts:Date.now()}); toast('Every creature will pass along your reminder'); };
  $$('[data-rm]').forEach(b=>b.onclick=async()=>{ const s=T.students.find(x=>x.id===b.dataset.rm); if(await ask('Remove '+s.name+' from this class? Their creature goes with them.','Remove')){ await DB.delStudent(s.id); } });
};
Teacher.tasksTab=function(){
  const k=C.today();
  const card=t=>{
    const due=C.activeOn(t,k); const n=T.students.length;
    const doneN=T.students.filter(s=>C.passedOn(T.done,s.id,t,k)).length;
    const src=t.source.kind==='pack'? 'Library: '+(PACKS? (PACKS.packs.find(p=>p.id===t.source.packId)||{}).name||t.source.packId : t.source.packId) : t.source.kind==='spanish'? 'Spanish conjugation · '+(t.source.es.tenses||[]).map(x=>L.TENSES[x].name).join(', ') : t.source.kind==='chinese'? 'Chinese HSK 1 · '+(L.ZH_SETS[t.source.zh.set]||{}).name : (t.source.questions||[]).length+' of your questions';
    const sch=t.schedule.type==='repeat'? `Repeats ${(t.schedule.days||[]).map(weekdayName).join(' ')} · ${C.fmtDate(t.schedule.start)} → ${C.fmtDate(t.schedule.end)}` : `Open ${C.fmtDate(t.schedule.start)} → due ${C.fmtDate(t.schedule.end||t.schedule.start)}`;
    return `<div class="tcard"><h4>${esc(t.title)}</h4>
      <div class="tags">${t.schedule.type==='repeat'?'<span class="tag run">REVIEW RUN</span>':''}<span class="tag">${C.FORMATS[t.format].name}</span>${t.care.map(c=>`<span class="tag ${c}">${C.NEED_WORD[c]}</span>`).join('')}<span class="tag">${t.n} Qs · pass ${t.pass}%</span></div>
      <div style="font-size:14px">${esc(src)}<br><span style="color:#555">${sch}</span></div>
      ${due?`<div style="font-size:13px;font-weight:700">Today: ${doneN}/${n} done</div><div class="prog"><i style="width:${n?doneN/n*100:0}%"></i></div>`:'<div style="font-size:13px;color:#777">Not due today</div>'}
      <div class="toolbar" style="margin:4px 0 0"><button class="tbtn sm alt" data-prev="${t.id}">Preview</button><button class="tbtn sm alt" data-edit="${t.id}">Edit</button>${due?`<button class="tbtn sm purple" data-nudge="${t.id}">Nudge</button>`:''}<button class="tbtn sm danger" data-del="${t.id}">Delete</button></div></div>`;
  };
  $('#tmain').innerHTML=`<div class="panel"><h2>Care tasks</h2>
    <p class="lede">Each task gives students' creatures food, play, or a bath when they pass it. A <b>review run</b> repeats on the days you pick for as long as you like: it's the always-on daily review that keeps the creature alive all semester.</p>
    <div class="toolbar"><button class="tbtn" id="newRun">+ New review run</button><button class="tbtn alt" id="newOnce">+ One-time task</button></div>
    ${T.tasks.length?`<div class="tcards">${T.tasks.map(card).join('')}</div>`:'<p>No tasks yet. Start with a review run so creatures have something to eat every day.</p>'}</div>`;
  $('#newRun').onclick=()=>Teacher.builder(null,'repeat'); $('#newOnce').onclick=()=>Teacher.builder(null,'once');
  $$('[data-edit]').forEach(b=>b.onclick=()=>Teacher.builder(T.tasks.find(t=>t.id===b.dataset.edit)));
  $$('[data-prev]').forEach(b=>b.onclick=()=>previewTask(T.tasks.find(t=>t.id===b.dataset.prev)));
  $$('[data-del]').forEach(b=>b.onclick=async()=>{ const t=T.tasks.find(x=>x.id===b.dataset.del); if(await ask('Delete "'+t.title+'"? Past completions stay in Results.','Delete')) await DB.delTask(t.id); });
  $$('[data-nudge]').forEach(b=>b.onclick=async()=>{ const t=T.tasks.find(x=>x.id===b.dataset.nudge); await DB.putMessage({id:DB.uid(), classCode:T.cls.code, kind:'nudge', task:t.title, text:'Reminder: '+t.title, ts:Date.now()}); toast('Nudge sent through every creature'); });
};
let PACKS=null;
async function loadPacks(){ if(!PACKS){ PACKS=await (await fetch(BASE+'pack-index.json')).json(); } return PACKS; }

Teacher.builder=async function(task, kind, preset){
  await loadPacks();
  const k=C.today();
  const t=task? JSON.parse(JSON.stringify(task)) : {id:DB.uid(), classCode:T.cls.code, title:'', format:'quiz', care:['food','play','clean'], source:{kind:'custom', questions:[]}, n:8, pass:80, accents:'forgive',
    schedule: kind==='repeat'? {type:'repeat', start:k, end:C.addDays(k,112), days:[1,2,3,4,5]} : {type:'once', start:k, end:C.addDays(k,7)}};
  t.source.es=t.source.es||{tenses:['pres'], groups:['reg','stem','irr'], vosotros:false, typed:true};
  t.source.zh=t.source.zh||{set:'all', modes:['meaning','tone'], strictTones:true};
  t.source.questions=t.source.questions||[];
  if(preset){ t.title=preset.title||''; if(preset.format&&C.FORMATS[preset.format]){ t.format=preset.format; t.care=C.FORMATS[preset.format].care.slice(); } t.source.kind='custom'; t.source.questions=JSON.parse(JSON.stringify(preset.questions)); t.n=Math.min(12,Math.max(2,preset.questions.length)); }
  const back=document.createElement('div'); back.className='modal-back';
  back.innerHTML=`<div class="modal" role="dialog" aria-label="Task builder"><div id="bf"></div></div>`;
  document.body.appendChild(back);
  const close=async()=>{ back.remove(); if(T.dirty){ T.dirty=false; await Teacher.load(); Teacher.render(true); } };
  const seg=(name, items, cur)=>`<div class="seg" data-seg="${name}">${items.map(([v,l,s])=>`<button type="button" data-v="${v}" aria-pressed="${cur===v}">${l}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>`;
  const render=()=>{
    const src=t.source;
    $('#bf',back).innerHTML=`<h2 class="mt">${task?'Edit task':t.schedule.type==='repeat'?'New review run':'New one-time task'}</h2>
    <div class="form">
      <div><label class="l" for="bt">Title students see</label><input type="text" id="bt" value="${esc(t.title)}" placeholder="${src.kind==='spanish'?'Daily conjugation drill':src.kind==='chinese'?'HSK 1 tone practice':'Daily review'}"></div>
      <div><label class="l">Content</label>${seg('kind',[['custom','My own questions','Write or paste them'],['pack','KeepMe library','5,600+ questions, 33 subjects'],['spanish','Spanish conjugation','Endless verb drills'],['chinese','Chinese (HSK 1)','Characters, meaning, tones']],src.kind)}</div>
      <div id="srcbox"></div>
      <div><label class="l">Activity</label>${seg('format',Object.entries(C.FORMATS).map(([k,f])=>[k,f.name,f.blurb]),t.format)}</div>
      <div class="two">
        <div><label class="l">Care it gives when passed</label><div class="checks">${['food','play','clean'].map(c=>`<label><input type="checkbox" data-care="${c}" ${t.care.includes(c)?'checked':''}> ${C.NEED_WORD[c]}</label>`).join('')}</div><div class="hint">Creatures need all three every school day. One task can give all three.</div></div>
        <div class="two"><div><label class="l" for="bn">Questions per session</label><input type="number" id="bn" min="2" max="40" value="${t.n}"></div><div><label class="l" for="bp">Pass mark %</label><input type="number" id="bp" min="0" max="100" value="${t.pass}"></div></div>
      </div>
      <div><label class="l">Schedule</label>${seg('stype',[['repeat','Review run','Repeats on chosen days for weeks'],['once','One time','Do it once before it\'s due']],t.schedule.type)}</div>
      <div class="two"><div><label class="l" for="bs">${t.schedule.type==='repeat'?'Starts':'Opens'}</label><input type="date" id="bs" value="${t.schedule.start}"></div><div><label class="l" for="be">${t.schedule.type==='repeat'?'Ends':'Due'}</label><input type="date" id="be" value="${t.schedule.end||''}"></div></div>
      ${t.schedule.type==='repeat'?`<div><label class="l">Days</label><div class="checks">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" data-day="${d}" ${(t.schedule.days||[]).includes(d)?'checked':''}> ${weekdayName(d)}</label>`).join('')}</div><div class="hint">Creatures nap on days with nothing assigned, so weekends and breaks never hurt them.</div></div>`:''}
      <div class="toolbar"><button class="tbtn green" id="bsave">${task?'Save changes':'Assign to class'}</button><button class="tbtn alt" id="bprev">Preview as a student</button><button class="tbtn alt" id="bx">Cancel</button><span id="berr" style="color:var(--fail);font-weight:700"></span></div>
    </div>`;
    renderSrc();
    $$('[data-seg]',back).forEach(sg=>$$('button',sg).forEach(b=>b.onclick=()=>{
      read(); const v=b.dataset.v, name=sg.dataset.seg;
      if(name==='kind') t.source.kind=v;
      if(name==='format'){ t.format=v; t.care=C.FORMATS[v].care.slice(); }
      if(name==='stype'){ t.schedule.type=v; if(v==='repeat'){ t.schedule.days=t.schedule.days||[1,2,3,4,5]; if(!t.schedule.end||t.schedule.end<=C.addDays(t.schedule.start,14)) t.schedule.end=C.addDays(t.schedule.start,112);} else { t.schedule.end=C.addDays(t.schedule.start,7);} }
      render();
    }));
    $('#bx',back).onclick=close;
    $('#bprev',back).onclick=()=>{ read(); const err=validate(); if(err) return $('#berr',back).textContent=err; previewTask(JSON.parse(JSON.stringify(t))); };
    $('#bsave',back).onclick=async()=>{ read(); const err=validate(); if(err){ $('#berr',back).textContent=err; return; } if(!t.created) t.created=Date.now(); await DB.putTask(t); toast(task?'Saved':'Assigned. Creatures will tell students.'); close(); };
  };
  const renderSrc=()=>{
    const src=t.source, box=$('#srcbox',back);
    if(src.kind==='custom'){
      box.innerHTML=`<label class="l">Your questions (${src.questions.length})</label>
        <div id="qlist" style="display:grid;gap:8px">${src.questions.map((q,i)=>qrow(q,i)).join('')}</div>
        <div class="toolbar"><button class="tbtn sm alt" id="addmc">+ Multiple choice</button><button class="tbtn sm alt" id="addty">+ Typed answer</button></div>
        <details><summary style="font-weight:800;cursor:pointer">Paste a bunch at once</summary>
          <textarea id="bulk" placeholder="Capital of France? | Paris | Lyon | Nice
yo · hablar (presente) = hablo
你好 = nǐ hǎo ; ni3 hao3"></textarea>
          <div class="hint">One per line. <b>Question | right answer | wrong | wrong</b> makes multiple choice. <b>Prompt = answer ; another accepted answer</b> makes a typed question. Accents and Chinese characters work.</div>
          <button class="tbtn sm" id="addbulk">Add these</button></details>`;
      $('#addmc',back).onclick=()=>{ read(); src.questions.push({type:'mc',q:'',o:['','','',''],a:0}); render(); };
      $('#addty',back).onclick=()=>{ read(); src.questions.push({type:'typed',q:'',ans:['']}); render(); };
      $('#addbulk',back).onclick=()=>{ read(); const add=C.parseBulk($('#bulk',back).value); if(!add.length) return toast('Nothing recognized. Check the format.'); src.questions.push(...add); render(); toast('Added '+add.length); };
      $$('[data-qdel]',back).forEach(b=>b.onclick=()=>{ read(); src.questions.splice(+b.dataset.qdel,1); render(); });
    } else if(src.kind==='pack'){
      const pk=PACKS.packs.find(p=>p.id===src.packId)||PACKS.packs[0]; src.packId=pk.id;
      box.innerHTML=`<div class="two"><div><label class="l" for="pk">Subject</label><select id="pk">${PACKS.shelves.map(sh=>`<optgroup label="${esc(sh.name)}">${PACKS.packs.filter(p=>p.shelf===sh.id).map(p=>`<option value="${p.id}" ${p.id===pk.id?'selected':''}>${esc(p.name)}</option>`).join('')}</optgroup>`).join('')}</select></div>
        <div><label class="l">Units (none checked = all)</label><div class="checks">${pk.units.map(u=>`<label><input type="checkbox" data-unit="${esc(u.name)}" ${(src.units||[]).includes(u.name)?'checked':''}> ${esc(u.name)} <small>(${u.n})</small></label>`).join('')}</div></div></div>
        <div class="hint">Questions rotate with spacing: each student sees ones they missed first, then ones they haven't seen.</div>`;
      $('#pk',back).onchange=e=>{ read(); src.packId=e.target.value; src.units=[]; render(); };
    } else if(src.kind==='spanish'){
      const es=src.es;
      box.innerHTML=`<div class="two"><div><label class="l">Tenses</label><div class="checks">${Object.entries(L.TENSES).map(([k,v])=>`<label><input type="checkbox" data-tense="${k}" ${es.tenses.includes(k)?'checked':''}> ${v.name}</label>`).join('')}</div></div>
        <div><label class="l">Verbs</label><div class="checks">${[['reg','Regular -ar/-er/-ir'],['spell','Spelling changes'],['stem','Stem-changing'],['irr','Irregular']].map(([k,n])=>`<label><input type="checkbox" data-group="${k}" ${es.groups.includes(k)?'checked':''}> ${n}</label>`).join('')}</div>
        <div class="hint">${Object.keys(L.VERBS).length} verbs built in. Or list exact verbs: <input type="text" id="everbs" value="${esc((es.verbs||[]).join(', '))}" placeholder="ser, estar, tener" style="margin-top:4px"></div></div></div>
        <div class="checks"><label><input type="checkbox" id="evos" ${es.vosotros?'checked':''}> Include vosotros</label><label><input type="checkbox" id="etyped" ${es.typed!==false?'checked':''}> Students type the form (quiz only)</label></div>
        <div><label class="l">Accents</label>${seg('accents',[['forgive','Forgive missing accents','Counted right, with a reminder'],['strict','Accents count','hablo ≠ habló']],t.accents||'forgive')}</div>
        <div class="hint">Every session is freshly generated, e.g. <i>nosotros · TENER (Pretérito) → tuvimos</i>. Students get an accent keyboard.</div>`;
      $$('[data-seg="accents"] button',back).forEach(b=>b.onclick=()=>{ read(); t.accents=b.dataset.v; render(); });
    } else if(src.kind==='chinese'){
      const zh=src.zh;
      box.innerHTML=`<div class="two"><div><label class="l" for="zset">Word set</label><select id="zset">${Object.entries(L.ZH_SETS).map(([k,v])=>`<option value="${k}" ${zh.set===k?'selected':''}>${esc(v.name)} (${L.HSK1.filter(v.f).length})</option>`).join('')}</select></div>
        <div><label class="l">Drill types</label><div class="checks">${[['meaning','汉字 → meaning'],['char','meaning → 汉字'],['tone','Pick the right tones'],['typed','Type the pinyin']].map(([k,n])=>`<label><input type="checkbox" data-zm="${k}" ${zh.modes.includes(k)?'checked':''}> <span class="cjk">${n}</span></label>`).join('')}</div>
        <div class="hint">Typed pinyin accepts tone marks (nǐ hǎo) or numbers (ni3 hao3). Typed drills appear in Quick Quiz only.</div></div></div>`;
    }
  };
  const qrow=(q,i)=> q.type==='typed'? `<div class="qrow"><div style="display:flex;gap:8px;align-items:center"><b>${i+1}. Typed</b><div style="flex:1"></div><button class="tbtn sm danger" data-qdel="${i}">Remove</button></div>
      <input type="text" data-qq="${i}" value="${esc(q.q)}" placeholder="Prompt, e.g. yo · ir (pretérito)">
      <input type="text" data-qa="${i}" value="${esc(q.ans.join(' ; '))}" placeholder="Accepted answers, separated by ;"></div>`
    : `<div class="qrow"><div style="display:flex;gap:8px;align-items:center"><b>${i+1}. Multiple choice</b><div style="flex:1"></div><button class="tbtn sm danger" data-qdel="${i}">Remove</button></div>
      <input type="text" data-qq="${i}" value="${esc(q.q)}" placeholder="Question">
      <div class="opts2">${q.o.map((o,j)=>`<input type="radio" name="r${i}" data-qr="${i}:${j}" ${q.a===j?'checked':''} title="Correct answer"><input type="text" data-qo="${i}:${j}" value="${esc(o)}" placeholder="${j===0?'Answer (mark the right one)':'Option'}">`).join('')}</div></div>`;
  const read=()=>{
    const v=id=>{ const e=$(id,back); return e? e.value : null; };
    if(v('#bt')!==null) t.title=v('#bt').trim();
    if(v('#bn')!==null) t.n=Math.max(2,Math.min(40,parseInt(v('#bn'))||8));
    if(v('#bp')!==null) t.pass=Math.max(0,Math.min(100,parseInt(v('#bp'))||0));
    if(v('#bs')) t.schedule.start=v('#bs'); if(v('#be')!==null) t.schedule.end=v('#be')||t.schedule.start;
    const cares=$$('[data-care]',back).filter(x=>x.checked).map(x=>x.dataset.care); if($$('[data-care]',back).length) t.care=cares;
    if($$('[data-day]',back).length) t.schedule.days=$$('[data-day]',back).filter(x=>x.checked).map(x=>+x.dataset.day);
    const src=t.source;
    if(src.kind==='custom'){
      $$('[data-qq]',back).forEach(e=>{ const q=src.questions[+e.dataset.qq]; if(q) q.q=e.value; });
      $$('[data-qa]',back).forEach(e=>{ const q=src.questions[+e.dataset.qa]; if(q) q.ans=e.value.split(';').map(s=>s.trim()).filter(Boolean); });
      $$('[data-qo]',back).forEach(e=>{ const [i,j]=e.dataset.qo.split(':').map(Number); src.questions[i].o[j]=e.value; });
      $$('[data-qr]',back).forEach(e=>{ if(e.checked){ const [i,j]=e.dataset.qr.split(':').map(Number); src.questions[i].a=j; } });
    }
    if(src.kind==='pack'){ src.units=$$('[data-unit]',back).filter(x=>x.checked).map(x=>x.dataset.unit); }
    if(src.kind==='spanish'){ const es=src.es; if($$('[data-tense]',back).length){ es.tenses=$$('[data-tense]',back).filter(x=>x.checked).map(x=>x.dataset.tense); es.groups=$$('[data-group]',back).filter(x=>x.checked).map(x=>x.dataset.group); es.vosotros=$('#evos',back).checked; es.typed=$('#etyped',back).checked; es.verbs=(v('#everbs')||'').split(/[,\s]+/).map(s=>s.trim().toLowerCase()).filter(x=>L.VERBS[x]); } }
    if(src.kind==='chinese'){ const zh=src.zh; if($('#zset',back)){ zh.set=$('#zset',back).value; zh.modes=$$('[data-zm]',back).filter(x=>x.checked).map(x=>x.dataset.zm); } }
  };
  const validate=()=>{
    if(!t.title) return 'Give it a title.';
    if(!t.care.length) return 'Pick at least one kind of care.';
    if(t.schedule.type==='repeat' && !(t.schedule.days||[]).length) return 'Pick at least one day.';
    if(t.schedule.end && t.schedule.end<t.schedule.start) return 'End date is before the start.';
    const s=t.source;
    if(s.kind==='custom'){
      s.questions=s.questions.map(q=>q.type==='mc'? Object.assign(q,{o:q.o.map(x=>x.trim())}) : q);
      const bad=s.questions.findIndex(q=>!q.q.trim() || (q.type==='mc'? q.o.filter(Boolean).length<2 || !q.o[q.a] : !q.ans.length));
      if(!s.questions.length) return 'Add at least one question.';
      if(bad>=0) return 'Question '+(bad+1)+' is missing a prompt or answer.';
      s.questions.forEach(q=>{ if(q.type==='mc'){ const right=q.o[q.a]; q.o=q.o.filter(Boolean); q.a=q.o.indexOf(right); } });
      if(t.format==='match' && s.questions.length<2) return 'Match Up needs at least 2 questions.';
    }
    if(s.kind==='spanish' && !s.es.tenses.length) return 'Pick at least one tense.';
    if(s.kind==='chinese' && !s.zh.modes.length) return 'Pick at least one drill type.';
    if(s.kind==='chinese' && t.format!=='quiz' && s.zh.modes.length===1 && s.zh.modes[0]==='typed') return 'Typed pinyin only works in Quick Quiz. Add another drill type or switch to Quick Quiz.';
    return '';
  };
  render();
};
Teacher.messagesTab=function(){
  $('#tmain').innerHTML=`<div class="panel"><h2>Messages</h2><p class="lede">Announcements land in every student's MAIL. Each creature reads the newest one aloud on the home screen and sends it as a notification.</p>
    <div class="form"><div><label class="l" for="mt">Message</label><textarea id="mt" placeholder="Unit 2 quiz moves to Thursday. Bring a pencil!"></textarea></div>
      <div class="two"><div><label class="l">Type</label><div class="seg" id="mk">${[['announcement','Announcement'],['assignment','Assignment']].map(([v,l],i)=>`<button type="button" data-v="${v}" aria-pressed="${i===0}">${l}</button>`).join('')}</div></div>
      <div><label class="l" for="md">Due date (optional)</label><input type="date" id="md"></div></div>
      <div><button class="tbtn" id="send">Send to class</button></div></div>
    <h3>Sent</h3><div class="msgs">${T.messages.map(m=>{ const reads=T.students.filter(s=>(s.readIds||[]).includes(m.id)).length; return `<div class="msg"><div class="body"><div class="when">${m.kind.toUpperCase()} · ${new Date(m.ts).toLocaleString()} · read by ${reads}/${T.students.length}</div><div class="${cjk(m.text)}">${esc(m.kind==='nudge'?'Nudge: '+m.task:m.text)}</div>${m.due?`<div class="when">Due ${C.fmtDate(m.due)}</div>`:''}</div><button class="tbtn sm danger" data-mdel="${m.id}">Delete</button></div>`; }).join('')||'<p>Nothing sent yet.</p>'}</div></div>`;
  let kind='announcement';
  $$('#mk button').forEach(b=>b.onclick=()=>{ kind=b.dataset.v; $$('#mk button').forEach(x=>x.setAttribute('aria-pressed',x===b)); });
  $('#send').onclick=async()=>{ const text=$('#mt').value.trim(); if(!text) return toast('Write something first'); await DB.putMessage({id:DB.uid(), classCode:T.cls.code, kind, text, due:$('#md').value||null, ts:Date.now()}); toast('Sent. Creatures are delivering it.'); };
  $$('[data-mdel]').forEach(b=>b.onclick=async()=>{ if(await ask('Delete this message?','Delete')) await DB.delMessage(b.dataset.mdel); });
};
Teacher.resultsTab=function(){
  const days=[]; for(let i=6;i>=0;i--) days.push(C.addDays(C.today(),-i));
  const sel=T.resultTask||(T.tasks[0]&&T.tasks[0].id); const task=T.tasks.find(t=>t.id===sel);
  let body='<p>No tasks yet.</p>';
  if(task){
    const cols= task.schedule.type==='repeat'? days.filter(d=>C.activeOn(task,d)) : ['once'];
    body=`<div class="matrix"><table><thead><tr><th style="text-align:left">Student</th>${cols.map(d=>`<th>${d==='once'?'Passed':C.fmtDate(d)}</th>`).join('')}<th>Avg score</th><th>Attempts</th></tr></thead><tbody>
    ${T.students.map(s=>{ const mine=T.done.filter(d=>d.studentId===s.id && d.taskId===task.id); const avg=mine.length? Math.round(mine.reduce((a,d)=>a+d.pct,0)/mine.length):null;
      return `<tr><td style="text-align:left"><b>${esc(s.name)}</b></td>${cols.map(d=>{ const ok=mine.some(x=>x.passed && (d==='once'||x.date===d)); const tried=mine.some(x=>d==='once'||x.date===d); const future=d!=='once'&&d>C.today(); return `<td class="${ok?'y':tried?'n':future?'na':'n'}">${ok?'✓':tried?'tried':'—'}</td>`; }).join('')}<td>${avg==null?'—':avg+'%'}</td><td>${mine.length}</td></tr>`; }).join('')}
    </tbody></table></div>`;
    if(task.schedule.type==='repeat' && !cols.length) body='<p>This review run has no scheduled days in the last week.</p>';
  }
  $('#tmain').innerHTML=`<div class="panel"><h2>Results</h2><p class="lede">Last 7 days. Green means passed (creature cared for).</p>
    <div class="toolbar"><select id="rt" style="width:auto;min-width:260px">${T.tasks.map(t=>`<option value="${t.id}" ${t.id===sel?'selected':''}>${esc(t.title)}</option>`).join('')}</select><button class="tbtn alt sm" id="csv">Download CSV</button></div>${body}</div>`;
  const rt=$('#rt'); if(rt) rt.onchange=e=>{ T.resultTask=e.target.value; Teacher.render(); };
  $('#csv').onclick=()=>{
    const rows=[['student','task','date','score','total','pct','passed']].concat(T.done.map(d=>{ const s=T.students.find(x=>x.id===d.studentId)||{name:'(removed)'}; const t=T.tasks.find(x=>x.id===d.taskId)||{title:'(deleted)'}; return [s.name,t.title,d.date,d.score,d.total,d.pct,d.passed]; }));
    saveText('keepme-'+T.cls.code+'-results.csv', rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n'), 'text/csv');
  };
};
Teacher.settingsTab=function(){
  const st=T.cls.settings||{};
  $('#tmain').innerHTML=`<div class="panel"><h2>Settings</h2>
    <div class="form">
      <div class="two"><div><label class="l" for="sn">Class name</label><input type="text" id="sn" value="${esc(T.cls.name)}"></div><div><label class="l" for="st">Your name (creatures say it)</label><input type="text" id="st" value="${esc(T.cls.teacher)}"></div></div>
      <div class="two"><div><label class="l" for="sr">Default evening reminder</label><select id="sr">${Array.from({length:15},(_,i)=>i+8).map(h=>`<option value="${h}" ${h===(st.reminderHour||16)?'selected':''}>${h>12?h-12:h}:00 ${h>=12?'PM':'AM'}</option>`).join('')}</select><div class="hint">After this time, creatures start asking about unfinished tasks. Students can change their own.</div></div>
      <div><label class="l">Fainting</label><div class="checks"><label><input type="checkbox" id="sf" ${st.canFaint!==false?'checked':''}> Creatures faint after a full school day at zero</label></div><div class="hint">Fainted creatures wake up as soon as the student passes any task. Nothing is ever lost.</div></div></div>
      <div><button class="tbtn" id="ssave">Save</button></div>
      ${DB.mode==='firebase'
        ? `<div class="callout neutral">Signed in as <b>${esc((DB.account()||{}).email||(DB.account()||{}).name||'')}</b>. Sign in with this Ate Your Homework account on any device to open this class.</div>`
        : `<div class="callout neutral">Teacher key: <b style="font-family:ui-monospace,monospace;letter-spacing:1px">${T.cls.teacherKey}</b> &nbsp;Use it with the class code to open this dashboard on another device. Keep it private.</div>`}
      <div class="hint">Data mode: <b>${DB.mode==='local'?(NATIVE?'This device':'This browser')+' only (demo mode)':'Synced with Ate Your Homework'}</b>.</div>
      <div class="toolbar"><button class="tbtn alt" id="sexp">Export class data (JSON)</button><button class="tbtn alt" id="sswitch">${DB.mode==='firebase'?'Switch class':'Switch class / sign out'}</button>${DB.mode==='firebase'?`<button class="tbtn alt" id="tdel2">Delete my account</button>`:''}</div>
    </div></div>`;
  $('#ssave').onclick=async()=>{ await DB.patchClass(T.cls.code,{name:$('#sn').value.trim()||T.cls.name, teacher:$('#st').value.trim()||T.cls.teacher, settings:{reminderHour:+$('#sr').value, canFaint:$('#sf').checked}}); toast('Saved'); };
  $('#sexp').onclick=()=>saveText('keepme-'+T.cls.code+'.json', JSON.stringify({class:T.cls, students:T.students.map(s=>Object.assign({},s,{pin:undefined})), tasks:T.tasks, messages:T.messages, done:T.done},null,2), 'application/json');
  $('#sswitch').onclick=()=>{ teardown(); delete ME.teacher; saveMe(); T=null; Teacher.setup(); };
  const td=$('#tdel2'); if(td) td.onclick=async()=>{ if(await deleteAccountFlow({teacher:true})){ teardown(); T=null; location.hash='#/'; } };
};

window.KeepMe={Student, Teacher, C, DB}; // handy for console testing
boot();
})();
