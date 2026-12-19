/* Ate Your Homework: Teacher Portal */
(function(){
  const H=window.AYH_HUB, L=H.links, esc=UI.esc, $=UI.$, $$=UI.$$;
  if(!L.sierraTest) L.sierraTest='/sierratest/';
  const T=Assign.TYPES;
  let me=null, classes=[];
  const cache={};            // per-class: {members, assignments, subs}
  const main=()=>$('#main');

  /* ---------------- boot + auth ---------------- */
  async function boot(){
    try{ await DB.init({role:'teacher'}); }catch(e){ main().innerHTML=`<div class="empty"><b>Could not connect</b>${esc(e.message)}</div>`; return; }
    if(DB.mode==='demo') $('#demo-bar').hidden=false;
    if(!DB.user) return signIn();
    me=DB.user; await start();
  }
  function signIn(){
    $('#side').hidden=true; $('.app-shell').style.gridTemplateColumns='1fr';
    const fire=DB.mode==='firebase';
    main().innerHTML=`<div class="signin">
      <div class="side-photo"><img src="${UI.IMG}teacher-portrait.jpg" alt="A teacher in her classroom"><div class="cap"><h2>Your classroom, all in one place.</h2><p>Classes, assignments, grades, curriculum, and live teaching tools behind one sign-in.</p></div></div>
      <div class="form"><div>
          <span class="eyebrow">Teacher Portal</span>
          <h1 style="font-size:2rem;margin-bottom:18px">Sign in</h1>
          ${fire?`
            <button class="btn" style="width:100%" data-google>Continue with Google</button>
            <button class="btn" style="width:100%;margin-top:10px;background:#000;border-color:#000;color:#fff" data-apple>Continue with Apple</button>
            <div class="center small muted" style="margin:14px 0">or use email</div>
            <div class="field"><input type="text" placeholder="Your name (new accounts)" data-n></div>
            <div class="field"><input type="email" placeholder="School email" data-e></div>
            <div class="field"><input type="password" placeholder="Password" data-p></div>
            <div class="btn-row"><button class="btn line" data-in>Sign in</button><button class="btn ghost" data-up>Create account</button></div>`:`
            <p class="small muted">Demo mode: your classes are saved in this browser only. Connect Firebase to use it with real students.</p>
            <div class="field"><label class="f">Your name</label><input type="text" placeholder="Dr. Kerby" data-n></div>
            <div class="field"><label class="f">Email</label><input type="email" placeholder="you@school.edu" data-e></div>
            <button class="btn gold" style="width:100%" data-demo>Open my Teacher Portal</button>`}
          <p class="small muted" style="margin-top:22px">Student? <a href="/students/hub/">Go to the Student Portal</a></p>
      </div></div></div>`;
    const v=s=>(main().querySelector(s)||{}).value?.trim()||'';
    const done=async()=>{me=DB.user;$('#side').hidden=false;$('.app-shell').style.gridTemplateColumns='';await start();};
    const err=e=>UI.toast(e.message||String(e),5000);
    if(fire){
      main().querySelector('[data-google]').onclick=()=>DB.teacherGoogle().then(done).catch(err);
      main().querySelector('[data-apple]').onclick=()=>DB.apple().then(done).catch(err);
      main().querySelector('[data-in]').onclick=()=>DB.teacherEmail(v('[data-e]'),v('[data-p]'),'',false).then(done).catch(err);
      main().querySelector('[data-up]').onclick=()=>{if(!v('[data-n]'))return UI.toast('Add your name to create an account');DB.teacherEmail(v('[data-e]'),v('[data-p]'),v('[data-n]'),true).then(done).catch(err);};
    } else {
      main().querySelector('[data-demo]').onclick=()=>{if(!v('[data-n]'))return UI.toast('Add your name');DB.demoSignIn(v('[data-n]'),v('[data-e]')).then(done);};
    }
  }

  async function start(){
    await loadClasses();
    drawSide();
    window.addEventListener('hashchange',route);
    route();
  }
  async function loadClasses(){
    classes=(await DB.list('hubClasses',{where:['ownerUid','==',me.uid]})).sort((a,b)=>a.createdAt-b.createdAt);
  }
  async function classData(cid,fresh){
    if(cache[cid]&&!fresh) return cache[cid];
    const [members,assignments,subs]=await Promise.all([
      DB.list(`hubClasses/${cid}/members`),DB.list(`hubClasses/${cid}/assignments`),DB.list(`hubClasses/${cid}/submissions`)]);
    members.sort((a,b)=>(a.name||'').localeCompare(b.name||''));
    assignments.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
    return cache[cid]={members,assignments,subs};
  }
  async function allData(fresh){ const out=[]; for(const c of classes) out.push({c,...await classData(c.id,fresh)}); return out; }
  const invalidate=cid=>{ if(cid) delete cache[cid]; else Object.keys(cache).forEach(k=>delete cache[k]); };

  /* ---------------- scoring helpers ---------------- */
  function effScore(s,a){
    if(!s) return null;
    if(s.score!=null&&s.score!=='') return Number(s.score);
    if(Assign.AUTO.has(a.type)&&s.auto&&!s.auto.pending) return Math.round(s.auto.percent*(Number(a.points)||100)/100);
    return null;
  }
  const needsGrade=(s,a)=>s&&s.status==='submitted'&&effScore(s,a)==null;

  /* ---------------- sub bar + routing ---------------- */
  let bar=null;
  function drawSide(){
    const first=esc((me.name||'').split(' ')[0]||'Account');
    bar=UI.subbar({role:'Teacher Portal',items:[
      {k:'home',label:'Home'},{k:'classes',label:'Classes'},{k:'assignments',label:'Classwork'},{k:'grading',label:'To review',badge:true},{k:'gradebook',label:'Grades'},
      {label:'Create',menu:[{k:'builder?type=project',label:'Assignment',sub:'Your instructions and files',icon:'upload'},{k:'builder?type=quiz',label:'Quiz',sub:'SierraTest format, scores come back here',icon:'quiz'},{k:'worksheets',label:'Hand-it-Out',sub:'Worksheets for Common Core math, ELA, and literacy',icon:'sheet'},{k:'notekin',label:'Notekin flashcards',sub:'Cards from any document, plus study games',icon:'cards'},{href:'/iris/#/teacher/new',label:'Iris reading',sub:'Leveled readings in French, German, Spanish, Mandarin',icon:'book'},{k:'builder?type=vdiscussion',label:'Colloquy',sub:'A video discussion on an idea map',icon:'video'},'-',{href:L.sierraTest,label:'SierraTest studio',sub:'Build tests, secure exams, item analysis',icon:'chart'},{k:'builder',label:'All assignment types',icon:'grid'},{k:'connected',label:'How the tools connect',sub:'What each tool can hand to the others',icon:'grid'}]},
      {label:'Live instruction',menu:[{k:'rollcall',label:'Call the Roll',sub:'QR sign-in and attendance',icon:'check'},{k:'slidepulse',label:'Slide Pulse',sub:'Present with live questions',icon:'present'},{k:'retroparty',label:'Retro Party',sub:'Whole-class Retro Review game',icon:'game'},{k:'kneebone',label:'Kneebone',sub:'Draw anatomy live or build diagrams',icon:'bone'},{k:'calcupix',label:'Calcupix',sub:'Math visuals: angles, shapes, graphs',icon:'angle'},{k:'besharp',label:'Be Sharp',sub:'Music visuals: staves, rhythms, chords',icon:'music'},{k:'chordflash',label:'Strung',sub:'Guitar, ukulele, and orchestra strings, checked by mic',icon:'guitar'},{k:'notehop',label:'Note Hop',sub:'A game for reading notes on the staff',icon:'staff'},{k:'practiced',label:'Practiced',sub:'Home practice logs that a parent signs',icon:'check'},{k:'snapgap',label:'KeepMe',icon:'leaf'},{k:'discussions',label:'Colloquy',sub:'Video discussions and the idea map',icon:'video'}]},
      {label:'Curriculum',menu:[{k:'biblioteca',label:'Build-A-Biblioteca',sub:'Your Google Drive as a class bookcase',icon:'book'},{k:'packs',label:'My curriculum',sub:'Add our course packs to a class',icon:'folder'},{k:'store',label:'Curriculum store',sub:'Our course packs',icon:'cart'},{k:'store?tab=market',label:'Teacher Market',sub:'Made by teachers',icon:'bag'},{k:'library',label:'My library',icon:'book'},{k:'research',label:'Research digest',icon:'search'},'-',{href:L.pd,label:'Professional development',icon:'cap'}]},
      {label:first,menu:[{k:'settings',label:'Settings',icon:'sliders'},{href:'#signout',label:'Sign out',icon:'logout'}]}
    ]});
    updateBadge();
  }
  async function updateBadge(){
    let n=0; for(const {assignments,subs} of await allData()) subs.forEach(s=>{const a=assignments.find(x=>x.id===s.aid);if(a&&needsGrade(s,a))n++;});
    if(bar) bar.badge('grading',n);
  }
  function go(v,p={}){ const qs=new URLSearchParams(p).toString(); location.hash='#/'+v+(qs?'?'+qs:''); }
  function route(){
    const h=location.hash.replace(/^#\/?/,''); const [v,qs]=h.split('?'); const p=Object.fromEntries(new URLSearchParams(qs||''));
    const view=VIEWS[v]?v:'home';
    if(v==='signout'){DB.signOut().then(()=>{location.hash='';location.reload();});return;}
    if(bar) bar.mark(view==='class'?'classes':(view==='rolledit'||view==='rollreport')?'rollcall':view);
    main().innerHTML='<div class="muted">Loading…</div>'; window.scrollTo(0,0);
    VIEWS[view](p).catch(e=>{console.error(e);main().innerHTML=`<div class="empty"><b>Something went wrong</b>${esc(e.message||e)}</div>`;});
  }
  const head=(title,sub,actions='')=>`<div class="page-head"><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div><div class="btn-row">${actions}</div></div>`;
  const classOpts=(sel)=>classes.map(c=>`<option value="${c.id}" ${c.id===sel?'selected':''}>${esc(c.name)}</option>`).join('');
  const dueText=a=>a.due?('Due '+UI.fmtDate(a.due)):'No due date';
  const noClasses=()=>`<div class="empty"><b>Create your first class</b>Classes get a join code. Students use it at ateyourhomework.com/students/hub.<div style="margin-top:14px"><button class="btn gold" data-newclass>Create a class</button></div></div>`;
  const bindNewClass=()=>{const b=main().querySelector('[data-newclass]');if(b)b.onclick=createClass;};

  /* ---------------- HOME ---------------- */
  const SHADES=['#151F2C','#1F3A5F','#14606A','#5B2A2A','#4B3A6B','#24543A','#6B4A1A','#2F4858'];
  const shade=id=>SHADES[[...String(id)].reduce((n,c)=>n+c.charCodeAt(0),0)%SHADES.length];
  const PHOTOS=['college-class.jpg','professor-lecture.jpg','classroom-hands-up.jpg','audience-presentation.jpg','students-writing.jpg','hero-lecture.jpg','students-tablet.jpg','teacher-reading.jpg'];
  const photo=id=>PHOTOS[[...String(id)].reduce((n,c)=>n+c.charCodeAt(0),0)%PHOTOS.length];
  async function home(){
    const data=await allData(true); updateBadge();
    const students=data.reduce((n,d)=>n+d.members.length,0);
    const asg=data.flatMap(d=>d.assignments.map(a=>({...a,c:d.c,subs:d.subs,members:d.members})));
    const toGrade=data.flatMap(d=>d.subs.map(s=>({s,a:d.assignments.find(x=>x.id===s.aid),c:d.c}))).filter(x=>x.a&&needsGrade(x.s,x.a)).sort((x,y)=>y.s.submittedAt-x.s.submittedAt);
    const soon=asg.filter(a=>a.due&&a.due>Date.now()-864e5&&a.due<Date.now()+7*864e5).sort((a,b)=>a.due-b.due);
    const hr=new Date().getHours();
    main().innerHTML=UI.banner({title:`Good ${hr<12?'morning':hr<17?'afternoon':'evening'}, ${esc(me.name.split(' ')[0])}`,img:'teacher-reading.jpg',alt:'A teacher reading with a student',
        meta:`<span><b>${classes.length}</b>class${classes.length===1?'':'es'}</span><span><b>${students}</b>students</span><span><b>${toGrade.length}</b>to review</span><span><b>${soon.length}</b>due this week</span>`,
        actions:`<a class="btn sm gold" href="#/builder?type=project">${ICON('upload',16)} Assignment</a><a class="btn sm line" href="#/builder?type=quiz">${ICON('quiz',16)} Quiz</a><a class="btn sm line" href="#/worksheets">${ICON('sheet',16)} Worksheet</a><a class="btn sm line" href="${L.slidePulse}" target="_blank">${ICON('present',16)} Slide Pulse</a>`})+`
      <div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:0 0 12px"><h3 style="margin:0">Your classes</h3><a class="small" href="#/connected" style="margin-left:auto">How the tools connect →</a></div>
      ${classes.length?`<div class="ccards">${data.map(classCard).join('')}</div>`:noClasses()}
      <div class="grid g2" style="margin-top:28px">
        <div><h3 style="margin-bottom:10px">To review</h3>${toGrade.length?toGrade.slice(0,6).map(x=>`<a class="cw-row" style="color:inherit" href="#/grading?cid=${x.c.id}&aid=${x.a.id}"><span class="lead-ic">${T[x.a.type].e}</span><div class="grow"><b>${esc(x.s.name)}</b><div class="meta">${esc(x.a.title)} · ${esc(x.c.name)}</div></div><span class="tiny muted">${UI.ago(x.s.submittedAt)}</span></a>`).join(''):'<p class="small muted">All caught up.</p>'}</div>
        <div><h3 style="margin-bottom:10px">Coming up</h3>${soon.length?soon.slice(0,6).map(a=>`<a class="cw-row" style="color:inherit" href="#/class?id=${a.c.id}&tab=classwork"><span class="lead-ic">${T[a.type].e}</span><div class="grow"><b>${esc(a.title)}</b><div class="meta">${esc(a.c.name)} · ${dueText(a)}</div></div><span class="tiny muted">${a.subs.filter(s=>s.aid===a.id).length}/${a.members.length}</span></a>`).join(''):'<p class="small muted">Nothing due in the next 7 days.</p>'}</div>
      </div>`;
    bindNewClass();
  }
  const classCard=d=>`<a class="ccard" href="#/class?id=${d.c.id}"><div class="top" style="background:${shade(d.c.id)}"><img src="${UI.IMG}${photo(d.c.id)}" alt=""><h3>${esc(d.c.name)}</h3><div>${esc([d.c.subject,d.c.grade].filter(Boolean).join(' · ')||'Class')}</div></div>
    <div class="bot"><span>${d.members.length} students</span><span>${d.assignments.length} assignments</span><span class="code">${d.c.code}</span></div></a>`;

  /* ---------------- CLASSES ---------------- */
  async function classesView(){
    const data=await allData(true);
    main().innerHTML=UI.banner({title:'Classes',sub:'Each class has its own stream, classwork, people, and grades.',img:'college-class.jpg',slim:true,actions:`<button class="btn sm gold" data-newclass>New class</button>`})+(classes.length?`<div class="ccards">${data.map(classCard).join('')}</div>`:noClasses());
    $$('[data-newclass]').forEach(b=>b.onclick=createClass);
  }
  function courseChecklist(selected=[]){
    return `<div class="std-list" style="max-height:220px">${UI.catalog().map(g=>`<div class="grade">${esc(g.title)}</div>${g.courses.map(([id,n])=>`<label><input type="checkbox" value="${id}" ${selected.includes(id)?'checked':''}><span>${esc(n)}</span></label>`).join('')}`).join('')}</div>`;
  }
  function createClass(){
    const m=UI.modal(`<h2>New class</h2>
      <div class="field"><label class="f">Class name</label><input type="text" data-n placeholder="Intro to Psychology, Period 2"></div>
      <div class="row"><div class="field"><label class="f">Subject</label><input type="text" data-s placeholder="Psychology, Math, ELA…"></div>
      <div class="field"><label class="f">Level</label><select data-g>${['','K','1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th','11th','12th','College','Nursing / allied health','Adult'].map(x=>`<option>${x}</option>`).join('')}</select></div></div>
      <div class="field"><label class="f">Ate Your Homework courses for this class <span class="muted" style="font-weight:400">(optional)</span></label>${courseChecklist()}</div>
      <label class="check"><input type="checkbox" data-pf checked> Students must post before they can see classmates' discussion posts</label>
      <div class="btn-row" style="margin-top:16px"><button class="btn gold" data-ok>Create class</button></div>`);
    m.querySelector('[data-ok]').onclick=async()=>{
      const name=m.querySelector('[data-n]').value.trim(); if(!name) return UI.toast('Name the class');
      let code; for(let i=0;i<8;i++){code=UI.classCode(); if(!await DB.get('codes/'+code)) break;}
      const cid=await DB.add('hubClasses',{ownerUid:me.uid,ownerName:me.name,name,subject:m.querySelector('[data-s]').value.trim(),grade:m.querySelector('[data-g]').value,
        courseIds:$$('input:checked',m.querySelector('.std-list')).map(i=>i.value),postFirst:m.querySelector('[data-pf]').checked,code,createdAt:Date.now()});
      await DB.set('codes/'+code,{classId:cid,name,ownerName:me.name,ownerUid:me.uid});
      m.close(); await loadClasses(); UI.toast('Class created. Code: '+code,4000); go('class',{id:cid});
    };
  }
  async function classView(p){
    const c=classes.find(x=>x.id===p.id); if(!c) return go('classes');
    const d=await classData(c.id,true); const tab=p.tab||'stream';
    const link=LMS.classLink(c);
    main().innerHTML=UI.banner({title:esc(c.name),sub:esc([c.subject,c.grade].filter(Boolean).join(' · ')),img:photo(c.id),
        meta:`<span>Class code <span class="code" style="font-size:1rem;margin-left:6px">${c.code}</span></span><span><b>${d.members.length}</b>students</span>`,
        actions:`<button class="btn sm gold" data-new>Create</button><button class="btn sm line" data-copy>Copy invite link</button><button class="btn sm line" data-clms>Connect to your LMS</button>`})+`
      <div class="tabs">${[['stream','Stream'],['classwork','Classwork'],['students','People'],['grades','Grades'],['courses','Courses'],['settings','Settings']].map(([k,n])=>`<button data-tab="${k}" class="${k===tab?'on':''}">${n}</button>`).join('')}</div>
      <div data-body></div>`;
    $('[data-new]').onclick=()=>go('builder',{cid:c.id});
    $('[data-copy]').onclick=()=>{navigator.clipboard.writeText(link).then(()=>UI.toast('Invite link copied'));};
    $('[data-clms]').onclick=()=>classLmsModal(c,d.assignments);
    $$('[data-tab]').forEach(b=>b.onclick=()=>b.dataset.tab==='grades'?go('gradebook',{cid:c.id}):go('class',{id:c.id,tab:b.dataset.tab}));
    const body=$('[data-body]');
    if(tab==='stream'){
      const ann=(await DB.list(`hubClasses/${c.id}/announcements`));
      const feed=[...ann.map(x=>({k:'ann',t:x.createdAt,x})),...d.assignments.map(x=>({k:'asg',t:x.createdAt,x}))].sort((a,b)=>b.t-a.t);
      body.innerHTML=`<div class="panel"><textarea data-t placeholder="Announce something to your class" style="min-height:70px"></textarea><div data-att style="margin-top:10px"></div>
          <div class="btn-row" style="margin-top:10px"><input type="url" data-u placeholder="Optional link" style="flex:1"><button class="btn sm" data-post>Post</button></div></div>
        ${feed.map(f=>f.k==='ann'&&f.x.kind==='biblioteca'&&f.x.biblioteca&&window.Bookcase?`<div class="stream-post" style="display:block"><div style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><img src="/courses/assets/img/icons/biblioteca.svg?v=3" alt="" style="width:30px;height:30px"><div class="grow" style="flex:1"><div class="meta">${esc(f.x.by||me.name)} · shared ${UI.fmtDate(f.t)}${f.x.updatedAt?' · updated '+UI.fmtDate(f.x.updatedAt):''}</div><b>Class bookcase: ${esc(f.x.biblioteca.title||'')}</b> <span class="small muted">(this is what students see)</span></div><a class="btn xs line" href="/biblioteca/#/b/${esc(f.x.bookcaseId||'')}" target="_blank">Edit bookcase</a></div><div data-bkx="${esc(f.x.id)}">${Bookcase.caseHTML(f.x.biblioteca,{foot:'Students click a book to open it.'})}</div></div>`:f.k==='ann'?`<div class="stream-post"><span class="lead-ic">${ICON('mail',18)}</span><div class="grow" style="flex:1"><div class="meta">${esc(f.x.by||me.name)} · ${UI.fmtDate(f.t)}</div><div style="white-space:pre-wrap;margin-top:4px">${esc(f.x.text)}</div>${Attach.list(f.x.files||[],[f.x.url])}</div><button class="btn xs ghost" data-del="${f.x.id}">Delete</button></div>`:
          `<a class="stream-post" style="color:inherit" href="#/class?id=${c.id}&tab=classwork"><span class="lead-ic">${T[f.x.type].e}</span><div><b>New ${T[f.x.type].name.toLowerCase()}: ${esc(f.x.title)}</b><div class="meta">${UI.fmtDate(f.t)} · ${dueText(f.x)}</div></div></a>`).join('')||'<p class="muted small">Nothing posted yet.</p>'}`;
      const ap=Attach.picker($('[data-att]',body),{path:`hubAttach/${me.uid}`,label:'Attach files',hint:'Handouts, slides, or images'});
      Attach.bind(body);
      if(window.Bookcase) ann.filter(x=>x.kind==='biblioteca'&&x.biblioteca).forEach(x=>{ const el=body.querySelector(`[data-bkx="${CSS.escape(x.id)}"]`); if(el) Bookcase.bindOpen(el,x.biblioteca.books||[]); });
      $('[data-post]',body).onclick=async()=>{const t=$('[data-t]',body).value.trim();if(!t)return UI.toast('Write your announcement first');await DB.add(`hubClasses/${c.id}/announcements`,{text:t,url:$('[data-u]',body).value.trim(),files:ap.get(),createdAt:Date.now(),by:me.name});UI.toast('Posted');classView(p);};
      $$('[data-del]',body).forEach(b=>b.onclick=async()=>{await DB.del(`hubClasses/${c.id}/announcements/${b.dataset.del}`);classView(p);});
    }
    if(tab==='classwork') body.innerHTML=`<div class="btn-row" style="margin-bottom:18px"><a class="btn sm" href="#/builder?cid=${c.id}&type=project">${ICON('upload',16)} Assignment</a><a class="btn sm line" href="#/builder?cid=${c.id}&type=quiz">${ICON('quiz',16)} Quiz</a><a class="btn sm line" href="#/worksheets">${ICON('sheet',16)} Worksheet</a><a class="btn sm ghost" href="#/builder?cid=${c.id}">More types</a></div>`+asgList(d.assignments.map(a=>({...a,c,subs:d.subs,members:d.members})),{byTopic:true});
    if(tab==='students'){
      const pct=uid=>{const due=d.assignments.length;if(!due)return '—';const n=d.subs.filter(s=>s.uid===uid).length;return Math.round(n/due*100)+'%';};
      body.innerHTML=(d.members.length?`<div class="t-wrap"><table class="t"><thead><tr><th>Student</th><th>Email</th><th>Student ID / LMS username</th><th>Joined</th><th>Turned in</th><th></th></tr></thead><tbody>
        ${d.members.map(s=>`<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.email||'')}</td><td>${esc(s.studentId||'')}</td><td>${UI.fmtDay(s.joinedAt)}</td><td>${pct(s.id)}</td><td><button class="btn xs ghost" data-rm="${s.id}">Remove</button></td></tr>`).join('')}</tbody></table></div>`:
        `<div class="empty"><b>No students yet</b>Share the code <span class="code">${c.code}</span> or the invite link. Students join at ateyourhomework.com/students/hub.</div>`)+
        (DB.mode==='demo'?`<div class="btn-row" style="margin-top:14px"><button class="btn line sm" data-sample>Add 5 sample students (demo only)</button><a class="btn ghost sm" href="/students/hub/?code=${c.code}" target="_blank">Open the student view ↗</a></div>`:'');
      $$('[data-rm]',body).forEach(b=>b.onclick=async()=>{if(!await UI.confirmBox('Remove this student from the class?','Remove'))return;await DB.del(`hubClasses/${c.id}/members/${b.dataset.rm}`);classView(p);});
      const sm=$('[data-sample]',body); if(sm) sm.onclick=async()=>{const names=['Avery Lopez','Jordan Kim','Sam Patel','Riley Chen','Morgan Diaz'];for(const n of names){await DB.set(`hubClasses/${c.id}/members/s_sample_${UI.uid(6)}`,{name:n+' (sample)',email:n.split(' ')[0].toLowerCase()+'@example.edu',studentId:'',joinedAt:Date.now()});}invalidate(c.id);classView(p);};
    }
    if(false){
      const ann=(await DB.list(`hubClasses/${c.id}/announcements`)).sort((a,b)=>b.createdAt-a.createdAt);
      body.innerHTML=`<div class="panel"><label class="f">Send a message to the class</label><textarea data-t placeholder="Reminder: bring your reading notes Thursday."></textarea><div class="field" style="margin-top:10px"><input type="url" data-u placeholder="Optional link (KeepMe, a video, a form…)"></div><button class="btn sm" data-post>Post announcement</button></div>
        ${ann.map(a=>`<div class="item"><div class="grow"><div style="white-space:pre-wrap">${esc(a.text)}</div>${a.url?`<a class="small" href="${esc(a.url)}" target="_blank">${esc(a.url)}</a>`:''}<div class="meta">${UI.fmtDate(a.createdAt)}</div></div><button class="btn xs ghost" data-del="${a.id}">Delete</button></div>`).join('')||'<p class="muted small">No announcements yet.</p>'}`;
      $('[data-post]',body).onclick=async()=>{const t=$('[data-t]',body).value.trim();if(!t)return;await DB.add(`hubClasses/${c.id}/announcements`,{text:t,url:$('[data-u]',body).value.trim(),createdAt:Date.now(),by:me.name});UI.toast('Posted');classView(p);};
      $$('[data-del]',body).forEach(b=>b.onclick=async()=>{await DB.del(`hubClasses/${c.id}/announcements/${b.dataset.del}`);classView(p);});
    }
    if(tab==='courses'){
      const all=UI.allCourses(); const mine=all.filter(x=>(c.courseIds||[]).includes(x.id));
      body.innerHTML=(mine.length?`<div class="grid g2">${mine.map(courseCard).join('')}</div>`:'<div class="empty"><b>No courses linked</b>Link Ate Your Homework courses in Settings to keep their guides, decks, and games one click away.</div>');
    }
    if(tab==='settings'){
      body.innerHTML=`<div class="panel"><div class="row"><div class="field"><label class="f">Class name</label><input type="text" data-n value="${esc(c.name)}"></div><div class="field"><label class="f">Subject</label><input type="text" data-s value="${esc(c.subject||'')}"></div></div>
        <div class="field"><label class="f">Linked courses</label>${courseChecklist(c.courseIds||[])}</div>
        <label class="check"><input type="checkbox" data-pf ${c.postFirst?'checked':''}> Post-first rule on by default for new discussions</label>
        <div class="btn-row" style="margin-top:14px"><button class="btn" data-save>Save</button><button class="btn danger" data-del style="margin-left:auto">Delete class</button></div></div>`;
      $('[data-save]',body).onclick=async()=>{await DB.update('hubClasses/'+c.id,{name:$('[data-n]',body).value.trim()||c.name,subject:$('[data-s]',body).value.trim(),postFirst:$('[data-pf]',body).checked,courseIds:$$('.std-list input:checked',body).map(i=>i.value)});await loadClasses();UI.toast('Saved');classView(p);};
      $('[data-del]',body).onclick=async()=>{if(!await UI.confirmBox(`Delete ${c.name}? Students, assignments, and posts go with it.`,'Delete class'))return;
        const dd=await classData(c.id,true);
        for(const s of dd.subs) await DB.del(`hubClasses/${c.id}/submissions/${s.id}`);
        for(const a of dd.assignments) await DB.del(`hubClasses/${c.id}/assignments/${a.id}`);
        for(const m of dd.members) await DB.del(`hubClasses/${c.id}/members/${m.id}`);
        for(const pp of await DB.list(`hubClasses/${c.id}/posts`)){ if(pp.videoRef) await DB.delBlob(pp.videoRef); await DB.del(`hubClasses/${c.id}/posts/${pp.id}`);}
        await DB.del('codes/'+c.code); await DB.del('hubClasses/'+c.id); invalidate(c.id); await loadClasses(); go('classes');};
    }
    bindAsgButtons();
  }
  function courseCard(x){
    return `<div class="card"><span class="tag">${esc(x.group)}</span><h3 style="margin-top:8px">${esc(x.name)}</h3>
      <div class="btn-row"><a class="btn xs" href="/courses/${x.id}/" target="_blank">Course</a><a class="btn xs line" href="/courses/${x.id}/materials/study-guide.pdf" target="_blank">Study guide</a><a class="btn xs line" href="/courses/${x.id}/materials/slides.pptx">Slides .pptx</a><a class="btn xs line" href="${L.slidePulse}?course=${x.id}" target="_blank">Slide Pulse</a><a class="btn xs line" href="${L.retroReview}" target="_blank">Retro Review</a></div></div>`;
  }

  /* ---------------- ASSIGNMENTS ---------------- */
  function asgList(list,{byTopic=false}={}){
    if(!list.length) return `<div class="empty"><b>No classwork yet</b>Create an assignment, a quiz, or a worksheet.</div>`;
    const groups={}; list.forEach(a=>{const g=byTopic?(a.topic||'No topic'):a.c.name;(groups[g]=groups[g]||[]).push(a);});
    const keys=Object.keys(groups).sort((x,y)=>x==='No topic'?1:y==='No topic'?-1:0);
    return keys.map(g=>`<div class="classwork-group"><h3>${esc(g)}</h3>${groups[g].map(a=>{const n=a.subs.filter(s=>s.aid===a.id).length;const ng=a.subs.filter(s=>s.aid===a.id&&needsGrade(s,a)).length;
      return `<div class="cw-row"><span class="lead-ic">${T[a.type].e}</span><div class="grow"><b>${esc(a.title)}</b><div class="meta">${T[a.type].name} · ${dueText(a)} · ${n} of ${a.members.length} turned in${ng?` · <b style="color:#8C6A1F">${ng} to review</b>`:''}</div></div>
      <button class="btn xs" data-grade="${a.c.id}|${a.id}">${['discussion','vdiscussion'].includes(a.type)?'Open':'Review'}</button>
      <button class="btn xs ghost" data-lms="${a.c.id}|${a.id}">LMS</button><button class="btn xs ghost" data-edit="${a.c.id}|${a.id}">Edit</button><button class="btn xs ghost" data-delasg="${a.c.id}|${a.id}" aria-label="Delete">✕</button></div>`;}).join('')}</div>`).join('');
  }
  async function delAssignment(cid,aid){
    for(const s of (await DB.list(`hubClasses/${cid}/submissions`,{where:['aid','==',aid]}))) await DB.del(`hubClasses/${cid}/submissions/${s.id}`);
    for(const pp of (await DB.list(`hubClasses/${cid}/posts`,{where:['aid','==',aid]}))){ if(pp.videoRef){try{await DB.delBlob(pp.videoRef)}catch(e){}} await DB.del(`hubClasses/${cid}/posts/${pp.id}`);}
    await DB.del(`hubClasses/${cid}/assignments/${aid}`); invalidate(cid);
  }
  function bindAsgButtons(){
    $$('[data-grade]').forEach(b=>b.onclick=()=>{const [cid,aid]=b.dataset.grade.split('|');const a=cache[cid]&&cache[cid].assignments.find(x=>x.id===aid);go(a&&['discussion','vdiscussion'].includes(a.type)?'discussions':'grading',{cid,aid});});
    $$('[data-edit]').forEach(b=>b.onclick=()=>{const [cid,aid]=b.dataset.edit.split('|');go('builder',{cid,aid});});
    $$('[data-lms]').forEach(b=>b.onclick=async()=>{const [cid,aid]=b.dataset.lms.split('|');const c=classes.find(x=>x.id===cid);const a=await DB.get(`hubClasses/${cid}/assignments/${aid}`);a.id=aid;lmsModal(c,a);});
    $$('[data-delasg]').forEach(b=>b.onclick=async()=>{const [cid,aid]=b.dataset.delasg.split('|');if(!await UI.confirmBox('Delete this assignment and its submissions?','Delete'))return;
      await delAssignment(cid,aid);UI.toast('Deleted');route();});
  }
  async function assignments(p){
    const data=await allData(true); const f=p.cid||'';
    const list=data.filter(d=>!f||d.c.id===f).flatMap(d=>d.assignments.map(a=>({...a,c:d.c,subs:d.subs,members:d.members})));
    main().innerHTML=UI.banner({title:'Classwork',sub:'Everything you have assigned, by class.',img:'laptop-pointing.jpg',slim:true,actions:`<button class="btn sm gold" data-new>Create</button>`})+
      (classes.length?(classes.length>1?`<div class="chips" style="margin-bottom:18px"><button class="chip ${!f?'on':''}" data-f="">All classes</button>${classes.map(c=>`<button class="chip ${f===c.id?'on':''}" data-f="${c.id}">${esc(c.name)}</button>`).join('')}</div>`:'')+asgList(list):noClasses());
    $('[data-new]').onclick=()=>go('builder',f?{cid:f}:{});
    $$('[data-f]').forEach(b=>b.onclick=()=>go('assignments',b.dataset.f?{cid:b.dataset.f}:{}));
    bindAsgButtons(); bindNewClass();
  }

  /* ---------------- BUILDER ---------------- */
  let draftWS=null, draftTemplate=null;
  async function builder(p){
    if(!classes.length){ main().innerHTML=head('New assignment')+noClasses(); return bindNewClass(); }
    let existing=null;
    if(p.aid){ existing=await DB.get(`hubClasses/${p.cid}/assignments/${p.aid}`); }
    if(!p.aid&&p.from==='notekin'&&!draftTemplate){ try{ const h=JSON.parse(localStorage.getItem('ayh.notekin.handoff')||'null'); if(h&&h.target==='hub'&&Array.isArray(h.cards)&&Date.now()-h.ts<864e5){ draftTemplate={type:'flashcards',title:h.title,instructions:'Study the cards in Notekin, then take the check at the end.',data:{cards:h.cards}}; localStorage.removeItem('ayh.notekin.handoff'); UI.toast('Cards from Notekin are filled in. Pick a class and post it.'); } }catch(e){} }
    if(!p.aid&&p.from==='biblioteca'&&!draftTemplate){ try{ const h=JSON.parse(localStorage.getItem('ayh.bib.handoff')||'null'); if(h&&h.url&&Date.now()-h.ts<864e5){
      const t=h.title, I={project:`Open "${t}" from the class library, then complete the assignment and turn in your work.`,vdiscussion:`Open "${t}" from the class library. Then record a short video about what stood out to you and why, and reply to at least two classmates.`,discussion:`Read or watch "${t}" from the class library. Then post your response and reply to at least two classmates.`,reading:`Read "${t}", then answer the questions.`,video:`Open "${t}" from the class library, then record a short video explaining the main idea in your own words.`,exit:`Open "${t}" (${h.url}), then answer these before you leave.`};
      const ty=p.type||'project'; draftTemplate={type:ty,title:t,instructions:I[ty]||`Open "${t}" from the class library (${h.url}).`,data:{resource:h.url}}; localStorage.removeItem('ayh.bib.handoff'); UI.toast('The book from your bookcase is filled in. Pick a class and post it.'); } }catch(e){} }
    if(!p.aid&&p.from==='bridge'&&!draftTemplate){ try{ const h=JSON.parse(localStorage.getItem('ayh.bridge.hub')||'null'); if(h&&h.draft&&h.draft.type&&Date.now()-h.ts<864e5){ draftTemplate=h.draft; localStorage.removeItem('ayh.bridge.hub'); UI.toast((h.fromName||'Your tool')+' filled this in. Pick a class and post it.'); } }catch(e){} }
    const base=existing||draftTemplate||null; draftTemplate=null;
    const type=p.type||(base&&base.type)||(draftWS?'worksheet':'');
    if(!type){
      const groups=[...new Set(Object.values(T).filter(t=>!t.retired).map(t=>t.group))];
      main().innerHTML=head('New assignment','Pick what students will do.')+groups.map(g=>`<div class="type-group">${g}</div><div class="types">${Object.entries(T).filter(([,t])=>t.group===g&&!t.retired).map(([k,t])=>`<button class="type" data-t="${k}"><span class="e">${t.e}</span><b>${t.name}</b><span>${t.desc}</span></button>`).join('')}</div>`).join('')+
        `<div class="type-group">Saved templates</div><div data-tpl class="small muted">Loading…</div>`;
      $$('[data-t]').forEach(b=>b.onclick=()=>go('builder',{...p,type:b.dataset.t}));
      const tpls=(await DB.list(`hubTeachers/${me.uid}/library`,{where:['kind','==','template']}));
      main().querySelector('[data-tpl]').innerHTML=tpls.length?`<div class="list">${tpls.map(t=>`<div class="item click" data-tp="${t.id}"><span>${T[t.data.type].e}</span><div class="grow"><b>${esc(t.title)}</b><div class="meta">${T[t.data.type].name}</div></div></div>`).join('')}</div>`:'No templates yet. Use "Save as template" when you build one.';
      $$('[data-tp]').forEach(b=>b.onclick=()=>{const t=tpls.find(x=>x.id===b.dataset.tp);draftTemplate=t.data;go('builder',{...p,type:t.data.type});});
      return;
    }
    const t=T[type]; const d=(base&&base.data)||{};
    const defaults={exit:{title:'Exit ticket',instructions:'Answer before you leave today.',questions:[{id:'q1',kind:'open',text:'What is the most important idea from today?',points:1},{id:'q2',kind:'open',text:'What is still unclear?',points:1},{id:'q3',kind:'mc',text:'How confident do you feel about today\'s topic?',options:['Very confident','Mostly','A little','Not yet'],correct:0,points:0}]},
      video:{instructions:'In 2 minutes or less, explain this concept as if you were teaching a classmate. Use an example from your own life.'},
      vdiscussion:{instructions:'Record a short video answering the prompt and name its key ideas. Then watch at least two classmates, connect your video to theirs on the map, and reply.'},
      recap:{instructions:'Complete today\'s Lecture Recap, then mark it done here.'},
      game:{instructions:'Play a Retro Review round for this course and report your best score.'},
      live:{instructions:'Join the live lesson on your phone or laptop when class starts.'},
      flashcards:{instructions:'Study the cards, then take the check at the end.'},
      practice:{title:'Practice log',instructions:'Practice at home and log each day you practice. Before you turn it in, ask a parent or guardian to check it and sign.'},
      chordflash:{title:'Strung practice',instructions:'Practice these chords in Strung. When you finish, press "Send my progress to my teacher" on the Strung home screen, or come back here and attach your progress.'}};
    let df=defaults[type]||{};
    let hand=null; if(type==='practice'&&!(base&&base.data)){try{hand=JSON.parse(localStorage.getItem('ayh.practiced.handoff')||'null');localStorage.removeItem('ayh.practiced.handoff');}catch(e){} if(hand){df={...df,title:hand.title||df.title,instructions:hand.instructions||df.instructions};}}
    const pd=hand||d;
    const ws=type==='worksheet'?(d.ws||draftWS):null;
    let questions=JSON.parse(JSON.stringify(d.questions||df.questions||[]));
    const dueVal=base&&base.due?new Date(base.due-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16):'';
    const selCls=existing?[p.cid]:(p.cid?[p.cid]:classes.length===1?[classes[0].id]:[]);
    const courseSel=(v)=>`<select data-course><option value="">Choose a course</option>${UI.allCourses().map(x=>`<option value="${x.id}" ${v===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`;

    const sierra=type==='quiz'&&!(d.engine!=='sierratest'&&(d.questions||[]).length);
    let typeFields='';
    if(sierra){
      typeFields=`<div class="panel" style="background:var(--paper)"><div class="panel-head"><h3 style="display:flex;align-items:center;gap:8px"><img src="/courses/assets/img/icons/sierratest.svg?v=3" alt="" style="width:26px;height:26px;flex:none">Build this quiz in SierraTest</h3><div class="btn-row"><a class="btn xs gold" href="${L.sierraTest}?teacher=1" target="_blank" rel="noopener">Open SierraTest ↗</a><button class="btn xs line" data-strefresh>Refresh list</button></div></div>
        <p class="small muted" style="margin:0 0 10px">Passages, graphs, tables, and video on the left, questions on the right (or one question at a time). Self-scoring, Spanish, calculator and reference tools, secure exam mode, and item analysis. Scores come back to this gradebook.</p>
        <div class="field"><label class="f">SierraTest test</label><select data-stid><option value="">Loading your tests…</option></select><div class="help" data-sthelp>Make the test in SierraTest, then press Refresh list and choose it here. Time limits, question order, and exam security are set in SierraTest.</div></div></div>`;
    }
    else if(['quiz','exit','reading'].includes(type)){
      typeFields=(type==='reading'?`<div class="field"><label class="f">Link to the reading or video</label><input type="url" data-res value="${esc(d.resource||'')}" placeholder="https://"></div>
        <div class="field"><label class="f">Or paste a passage</label><textarea data-passage style="min-height:140px">${esc(d.passage||'')}</textarea></div>`:'')+
        `<div class="panel" style="background:var(--paper)"><div class="panel-head"><h3>Questions</h3><div class="btn-row"><button class="btn xs line" data-addq="mc">+ Multiple choice</button><button class="btn xs line" data-addq="tf">+ True/false</button><button class="btn xs line" data-addq="short">+ Short answer</button><button class="btn xs line" data-addq="open">+ Written</button><button class="btn xs ghost" data-paste>Paste questions</button></div></div><div data-qs></div></div>
        <label class="check"><input type="checkbox" data-retake ${d.retakes?'checked':''}> Allow retakes (best score counts)</label>
        <label class="check"><input type="checkbox" data-show ${d.showAnswers!==false?'checked':''}> Show correct answers after submitting</label>`;
    }
    if(type==='worksheet') typeFields=ws?`<div class="panel" style="background:var(--paper)"><div class="panel-head"><h3>${esc(ws.title)}</h3><button class="btn xs line" data-wsnew>Change worksheet</button></div><p class="small muted" style="margin:0">${ws.problems.length} problems · ${ws.codes.join(', ')} · students fill it in on screen and it grades itself</p><label class="check" style="margin-top:10px"><input type="checkbox" data-retake ${d.retakes!==false?'checked':''}> Let students practice again after turning it in (best score counts)</label><details style="margin-top:10px"><summary class="small">Preview</summary><div style="margin-top:10px">${Worksheets.render(ws,{key:true,name:false})}</div></details></div>`:
      `<div class="empty"><b>Build the worksheet first</b>Pick standards in Hand-it-Out, then choose "Assign online".<div style="margin-top:12px"><button class="btn gold" data-wsnew>Open the generator</button></div></div>`;
    if(type==='flashcards') typeFields=`<div class="field"><label class="f">Cards: one per line, term | definition</label><textarea data-cards style="min-height:180px" placeholder="Neuron | A cell that sends electrical and chemical signals&#10;Synapse | The gap between two neurons">${esc((d.cards||[]).map(c=>c.term+' | '+c.def).join('\n'))}</textarea><div class="help" data-cardn></div></div>`;
    if(type==='recap') typeFields=`<div class="row"><div class="field"><label class="f">Course</label>${courseSel(d.course)}</div><div class="field"><label class="f">Recap link from the instructor dashboard</label><input type="url" data-link value="${esc(d.link||'')}" placeholder="https://ateyourhomework.com/courses/…"></div></div><p class="help">Build the recap (topics, question count) in the <a href="${L.instructor}" target="_blank">instructor dashboard</a>, copy its link, and paste it here. Scores stay in the dashboard and its Blackboard and Moodle exports.</p>`;
    if(type==='video') typeFields=`<div class="row"><div class="field"><label class="f">Longest video</label><select data-max>${[60,90,120,180,300].map(s=>`<option value="${s}" ${Number(d.maxSeconds||120)===s?'selected':''}>${Media.fmt(s)}</option>`).join('')}</select></div><div class="field"><label class="f">Helpful link (optional)</label><input type="url" data-res value="${esc(d.resource||'')}"></div></div>
      <label class="check"><input type="checkbox" data-share ${d.share?'checked':''}> Share videos with the class after they are turned in (a class gallery)</label>`;
    if(['vdiscussion','discussion'].includes(type)) typeFields=`<div class="row3">
      ${type==='vdiscussion'?`<div class="field"><label class="f">Longest video</label><select data-max>${[60,90,120,180,300].map(s=>`<option value="${s}" ${Number(d.maxSeconds||120)===s?'selected':''}>${Media.fmt(s)}</option>`).join('')}</select></div>`:''}
      <div class="field"><label class="f">Replies required</label><select data-minr>${[0,1,2,3,4].map(n=>`<option ${Number(d.minReplies??2)===n?'selected':''}>${n}</option>`).join('')}</select></div>
      <div class="field"><label class="f">Resource link (optional)</label><input type="url" data-res value="${esc(d.resource||'')}"></div></div>
      <label class="check"><input type="checkbox" data-pf ${(d.postFirst??classes.find(c=>c.id===selCls[0])?.postFirst??true)?'checked':''}> Students must post before they see classmates' posts</label>
      ${type==='vdiscussion'?`<label class="check"><input type="checkbox" data-tr ${d.textReplies!==false?'checked':''}> Allow text replies too</label><label class="check"><input type="checkbox" data-tp ${d.textPosts?'checked':''}> Allow a written post instead of a video</label>`:''}`;
    if(type==='project') typeFields=`<div class="field"><label class="f">Helpful link (optional)</label><input type="url" data-res value="${esc(d.resource||'')}"></div><label class="f" style="margin-top:6px">Students can turn in</label><div class="btn-row"><label class="check"><input type="checkbox" data-af ${d.allowFile!==false?'checked':''}> Files</label><label class="check"><input type="checkbox" data-al ${d.allowLink!==false?'checked':''}> A link</label><label class="check"><input type="checkbox" data-at ${d.allowText!==false?'checked':''}> Written work</label></div>`;
    if(['quiz','exit','reading'].includes(type)&&!sierra) typeFields+=`<div class="row" style="margin-top:8px"><div class="field"><label class="f">Time limit</label><select data-tl>${[0,5,10,15,20,30,45,60,90].map(m=>`<option value="${m}" ${Number(d.timeLimit||0)===m?'selected':''}>${m?m+' minutes':'No time limit'}</option>`).join('')}</select></div><div class="field"><label class="f">Question order</label><select data-sh><option value="">Same for everyone</option><option value="1" ${d.shuffle?'selected':''}>Shuffled for each student</option></select></div></div>`;
    if(type==='game') typeFields=`<div class="row"><div class="field"><label class="f">Course</label>${courseSel(d.course)}</div><div class="field"><label class="f">Target score (optional)</label><input type="number" data-target value="${esc(d.target||'')}"></div></div>`;
    if(type==='practice') typeFields=`<div class="field"><label class="f">What to practice: one item per line, item | details</label><textarea data-items style="min-height:130px" placeholder="Scales | C, G, and F major, two octaves&#10;Lesson piece | Measures 1 to 16, slowly with a metronome&#10;Sight-reading | One new line each day">${esc(Practiced.itemsText(pd.items))}</textarea></div>
      <div class="row3"><div class="field"><label class="f">Minutes goal</label><input type="number" min="0" data-gmin value="${esc(pd.goalMin??120)}"></div><div class="field"><label class="f">Days goal</label><input type="number" min="0" max="31" data-gdays value="${esc(pd.days??5)}"></div><div class="field"><label class="f">Parent signature</label><select data-sig><option value="1">Required</option><option value="0" ${pd.needSig===false?'selected':''}>Optional</option></select></div></div>
      <p class="help">Students fill in their log on any device, a parent or guardian signs with a finger or mouse, and it comes back here. You can also build the plan in <a href="${L.practiced||'/practiced/'}" target="_blank">Practiced</a>.</p>`;
    if(type==='chordflash') typeFields=`<div class="row"><div class="field"><label class="f">Instrument</label><select data-inst><option value="guitar">Guitar</option><option value="ukulele" ${d.instrument==='ukulele'?'selected':''}>Ukulele</option><option value="bass" ${d.instrument==='bass'?'selected':''}>Bass guitar</option><option value="violin" ${d.instrument==='violin'?'selected':''}>Violin</option><option value="viola" ${d.instrument==='viola'?'selected':''}>Viola</option><option value="cello" ${d.instrument==='cello'?'selected':''}>Cello</option><option value="dbass" ${d.instrument==='dbass'?'selected':''}>Double bass</option><option value="either" ${d.instrument==='either'?'selected':''}>Any</option></select></div><div class="field"><label class="f">Chords, notes, or piece to practice (optional)</label><input type="text" data-chords value="${esc(d.chords||'')}" placeholder="C, G, D, Em"></div></div>
      <div class="field"><label class="f">Goal (optional)</label><input type="text" data-cgoal value="${esc(d.goal||'')}" placeholder="Play each chord right 8 times out of 10"></div>
      <p class="help">Students practice in <a href="${L.chordflash||'/strung/'}" target="_blank">Strung</a>, then turn in a progress report: chords played right, staff notes, tab song scores, and for orchestra strings, intonation from Play your music (notes in tune, first-try accuracy, and which notes drift sharp or flat).</p>`;
    if(type==='live') typeFields=`<div class="row"><div class="field"><label class="f">Slide Pulse join code</label><input type="text" data-jc value="${esc(d.joinCode||'')}" placeholder="From the presenter screen"></div><div class="field"><label class="f">Course deck (optional)</label>${courseSel(d.course)}</div></div><p class="help">Use the due date as the lesson start time. <a href="${L.slidePulse}" target="_blank">Open Slide Pulse</a> to start the session and get a code.</p>`;

    main().innerHTML=head(`${t.e} ${existing?'Edit':'New'} ${t.name.toLowerCase()}`,t.desc,existing?'':`<button class="btn ghost" data-back>← Change type</button>`)+`
      <div class="panel">
        <div class="field"><label class="f">Title</label><input type="text" data-title value="${esc((base&&base.title)||df.title||(ws?ws.title:''))}" placeholder="${t.name}"></div>
        <div class="field"><label class="f">${['discussion','vdiscussion','video','journal'].includes(type)?'Prompt':'Instructions'}</label><textarea data-ins>${esc((base&&base.instructions)||df.instructions||'')}</textarea></div>
        <div class="field"><label class="f">Files for students <span class="muted" style="font-weight:400">(optional)</span></label><div data-files></div></div>
        ${typeFields}
        <div class="row3" style="margin-top:14px">
          <div class="field"><label class="f">${type==='live'?'Starts':'Due'}</label><input type="datetime-local" data-due value="${dueVal}"></div>
          <div class="field"><label class="f">Points</label><input type="number" data-pts value="${esc((base&&base.points)??100)}"></div>
          <div class="field"><label class="f">Topic (optional)</label><input type="text" data-topic value="${esc((base&&base.topic)||'')}" placeholder="Unit 2: Memory" list="topics"></div>
        </div>
        <div class="field"><label class="f">Rubric or success criteria (optional)</label><input type="text" data-rub value="${esc((base&&base.rubric)||'')}" placeholder="Clear example, correct terms, under 2 minutes"></div>
        <div class="field"><label class="f">${existing?'Class':'Send to'}</label><div class="chips">${classes.map(c=>`<label class="chip ${selCls.includes(c.id)?'on':''}"><input type="checkbox" class="sr" value="${c.id}" ${selCls.includes(c.id)?'checked':''} ${existing?'disabled':''}>${esc(c.name)}</label>`).join('')}</div></div>
        <div class="btn-row" style="margin-top:8px"><button class="btn gold" data-pub>${existing?'Save changes':'Send to students'}</button><button class="btn line" data-tplsave>Save as template</button></div>
      </div>`;
    const filesPick=Attach.picker($('[data-files]'),{files:(d.files||[]),path:`hubAttach/${me.uid}`,label:'Attach handouts, readings, or templates'});
    const bk=$('[data-back]'); if(bk) bk.onclick=()=>go('builder',p.cid?{cid:p.cid}:{});
    $$('.chips label.chip').forEach(l=>{const i=l.querySelector('input');i.onchange=()=>l.classList.toggle('on',i.checked);});
    $$('[data-wsnew]').forEach(b=>b.onclick=()=>go('worksheets'));
    const cardsTa=$('[data-cards]'); if(cardsTa){const up=()=>$('[data-cardn]').textContent=Assign.parseCards(cardsTa.value).length+' cards (at least 4 for a good check)';cardsTa.oninput=up;up();}

    let stTests=[];
    async function loadST(){const sel=$('[data-stid]');if(!sel)return;
      try{stTests=(await DB.list('sierraTests',{where:['ownerUid','==',me.uid]})).sort((a,b)=>(b.updated||0)-(a.updated||0));}catch(e){console.warn(e);stTests=[];}
      const cur=d.sierraTid||'';
      sel.innerHTML=`<option value="">${stTests.length?'Choose a test':'No SierraTest tests yet: open SierraTest and make one'}</option>`+stTests.map(x=>`<option value="${esc(x.id)}" ${x.id===cur?'selected':''}>${esc(x.title||'Untitled test')} · ${x.items||0} item${x.items===1?'':'s'}${x.status==='closed'?' · closed':''}</option>`).join('')+(cur&&!stTests.find(x=>x.id===cur)?`<option value="${esc(cur)}" selected>${esc(d.sierraTitle||'Current test')}</option>`:'');
      sel.onchange=()=>{const x=stTests.find(y=>y.id===sel.value);const ti=$('[data-title]');if(x&&ti&&(!ti.value.trim()||ti.value===t.name||ti.dataset.auto)){ti.value=x.title||'';ti.dataset.auto=1;}};
    }
    if(sierra){loadST();const rf=$('[data-strefresh]');if(rf)rf.onclick=()=>{loadST();UI.toast('List refreshed');};}
    // question editor
    const qsEl=$('[data-qs]');
    function drawQs(){
      if(!qsEl) return;
      qsEl.innerHTML=questions.length?questions.map((q,i)=>`<div class="q-block" data-i="${i}">
        <div class="btn-row" style="margin-bottom:8px"><span class="tag">${i+1}. ${{mc:'Multiple choice',tf:'True / false',short:'Short answer',open:'Written response'}[q.kind]}</span><span class="small muted" style="margin-left:auto">Points</span><input type="number" style="width:70px" data-qp value="${q.points??1}"><button class="btn xs ghost" data-up>↑</button><button class="btn xs ghost" data-rmq>✕</button></div>
        <input type="text" data-qt value="${esc(q.text)}" placeholder="Question">
        ${q.kind==='mc'?`<div style="margin-top:8px">${q.options.map((o,j)=>`<div class="btn-row" style="margin:5px 0;flex-wrap:nowrap"><input type="radio" name="c${i}" data-cor="${j}" ${Number(q.correct)===j?'checked':''} title="Correct answer"><input type="text" data-opt="${j}" value="${esc(o)}" placeholder="Option ${j+1}"><button class="btn xs ghost" data-rmo="${j}">✕</button></div>`).join('')}<button class="btn xs line" data-addo>+ Option</button> <span class="help">Select the circle next to the right answer.</span></div>`:''}
        ${q.kind==='tf'?`<div class="btn-row" style="margin-top:8px"><label class="check"><input type="radio" name="tf${i}" value="true" ${String(q.correct)!=='false'?'checked':''} data-tf> True</label><label class="check"><input type="radio" name="tf${i}" value="false" ${String(q.correct)==='false'?'checked':''} data-tf> False</label></div>`:''}
        ${q.kind==='short'?`<input type="text" style="margin-top:8px" data-acc value="${esc(q.accept||'')}" placeholder="Accepted answers, separated by | (example: mitochondria|the mitochondria)">`:''}
        ${q.kind==='open'?`<p class="help">You score this one when you grade.</p>`:''}
      </div>`).join(''):'<p class="small muted">Add your first question.</p>';
      $$('.q-block',qsEl).forEach(b=>{const i=+b.dataset.i,q=questions[i];
        $('[data-qt]',b).oninput=e=>q.text=e.target.value; $('[data-qp]',b).oninput=e=>q.points=Number(e.target.value);
        $('[data-rmq]',b).onclick=()=>{questions.splice(i,1);drawQs();};
        $('[data-up]',b).onclick=()=>{if(i>0){[questions[i-1],questions[i]]=[questions[i],questions[i-1]];drawQs();}};
        $$('[data-opt]',b).forEach(x=>x.oninput=e=>q.options[+x.dataset.opt]=e.target.value);
        $$('[data-cor]',b).forEach(x=>x.onchange=()=>q.correct=+x.dataset.cor);
        $$('[data-rmo]',b).forEach(x=>x.onclick=()=>{q.options.splice(+x.dataset.rmo,1);if(q.correct>=q.options.length)q.correct=0;drawQs();});
        const ao=$('[data-addo]',b); if(ao) ao.onclick=()=>{q.options.push('');drawQs();};
        $$('[data-tf]',b).forEach(x=>x.onchange=()=>q.correct=x.value==='true');
        const ac=$('[data-acc]',b); if(ac) ac.oninput=e=>q.accept=e.target.value;
      });
    }
    drawQs();
    $$('[data-addq]').forEach(b=>b.onclick=()=>{const k=b.dataset.addq;questions.push({id:'q'+UI.uid(6),kind:k,text:'',points:1,...(k==='mc'?{options:['','','',''],correct:0}:k==='tf'?{correct:true}:k==='short'?{accept:''}:{})});drawQs();});
    const ps=$('[data-paste]'); if(ps) ps.onclick=()=>{
      const m=UI.modal(`<h3>Paste questions</h3><p class="small muted">One question per block. Put a * before the correct option. A question with no options becomes a written response. "Answer: …" makes a short-answer question.</p>
        <textarea style="min-height:240px;font-family:var(--mono);font-size:.85rem" placeholder="1. Which lobe processes vision?&#10;a) Frontal&#10;*b) Occipital&#10;c) Temporal&#10;&#10;2. The powerhouse of the cell is the ___.&#10;Answer: mitochondria|mitochondrion&#10;&#10;3. Explain one way stress affects memory."></textarea><button class="btn" style="margin-top:10px" data-ok>Add questions</button>`);
      m.querySelector('[data-ok]').onclick=()=>{
        const blocks=m.querySelector('textarea').value.split(/\n\s*\n/).map(b=>b.trim()).filter(Boolean);
        blocks.forEach(b=>{const lines=b.split('\n').map(l=>l.trim()).filter(Boolean);const text=lines[0].replace(/^\d+[\.\)]\s*/,'');
          const opts=lines.slice(1).filter(l=>/^\*?\s*[a-hA-H][\.\)]\s+/.test(l));const ans=lines.find(l=>/^answer:/i.test(l));
          if(opts.length){const correct=Math.max(0,opts.findIndex(o=>o.startsWith('*')));const options=opts.map(o=>o.replace(/^\*?\s*[a-hA-H][\.\)]\s+/,''));
            if(options.length===2&&/^true$/i.test(options[0])&&/^false$/i.test(options[1])) questions.push({id:'q'+UI.uid(6),kind:'tf',text,correct:correct===0,points:1});
            else questions.push({id:'q'+UI.uid(6),kind:'mc',text,options,correct,points:1});}
          else if(ans) questions.push({id:'q'+UI.uid(6),kind:'short',text,accept:ans.replace(/^answer:\s*/i,''),points:1});
          else questions.push({id:'q'+UI.uid(6),kind:'open',text,points:1});
        });
        m.close();drawQs();UI.toast(blocks.length+' questions added');
      };
    };

    function collect(){
      const v=s=>{const e=$(s);return e?e.value.trim():'';}; const ck=s=>{const e=$(s);return e?e.checked:false;};
      const data={};
      if(sierra){const id=v('[data-stid]');if(!id)throw new Error('Choose a SierraTest test (or open SierraTest to make one)');const x=stTests.find(y=>y.id===id)||{id,title:d.sierraTitle,code:d.sierraCode};
        data.engine='sierratest';data.sierraTid=id;data.sierraCode=x.code||d.sierraCode||'';data.sierraTitle=x.title||'';}
      else if(['quiz','exit','reading'].includes(type)){data.questions=questions.filter(q=>q.text.trim());data.retakes=ck('[data-retake]');data.showAnswers=ck('[data-show]');}
      if(type==='reading'){data.resource=v('[data-res]');data.passage=$('[data-passage]').value;}
      if(type==='worksheet'){if(!ws) throw new Error('Build a worksheet first');data.ws=ws;data.retakes=ck('[data-retake]');}
      if(type==='flashcards'){data.cards=Assign.parseCards($('[data-cards]').value);if(data.cards.length<2)throw new Error('Add at least 2 cards');}
      if(type==='recap'){data.course=v('[data-course]');data.link=v('[data-link]');}
      if(type==='video'){data.maxSeconds=+v('[data-max]');data.resource=v('[data-res]');data.share=ck('[data-share]');}
      if(['vdiscussion','discussion'].includes(type)){data.minReplies=+v('[data-minr]');data.resource=v('[data-res]');data.postFirst=ck('[data-pf]');if(type==='vdiscussion'){data.maxSeconds=+v('[data-max]');data.textReplies=ck('[data-tr]');data.textPosts=ck('[data-tp]');}}
      if(type==='project'){data.resource=v('[data-res]');data.allowLink=ck('[data-al]');data.allowFile=ck('[data-af]');data.allowText=ck('[data-at]');}
      if(['quiz','exit','reading'].includes(type)&&!sierra){data.timeLimit=Number(v('[data-tl]'))||0;data.shuffle=!!v('[data-sh]');}
      data.files=filesPick.get();
      if(type==='game'){data.course=v('[data-course]');data.target=v('[data-target]');}
      if(type==='practice'){data.items=Practiced.parseItems($('[data-items]').value);data.goalMin=Number(v('[data-gmin]'))||0;data.days=Number(v('[data-gdays]'))||0;data.needSig=v('[data-sig]')!=='0';if(!data.items.length)throw new Error('Add at least one thing to practice');}
      if(type==='chordflash'){data.instrument=v('[data-inst]');data.chords=v('[data-chords]');data.goal=v('[data-cgoal]');}
      if(type==='live'){data.joinCode=v('[data-jc]');data.course=v('[data-course]');}
      if(['quiz','exit','reading'].includes(type)&&!sierra&&!data.questions.length&&type!=='reading') throw new Error('Add at least one question');
      const due=v('[data-due]');
      return {type,title:v('[data-title]')||t.name,instructions:$('[data-ins]').value.trim(),due:due?new Date(due).getTime():null,points:Number(v('[data-pts]'))||0,rubric:v('[data-rub]'),topic:v('[data-topic]'),data};
    }
    $('[data-pub]').onclick=async()=>{
      let a; try{a=collect();}catch(e){return UI.toast(e.message);}
      if(existing){ await DB.update(`hubClasses/${p.cid}/assignments/${p.aid}`,{...a,updatedAt:Date.now()}); invalidate(p.cid); UI.toast('Saved'); return go('assignments'); }
      const targets=$$('.chips input:checked').map(i=>i.value); if(!targets.length) return UI.toast('Choose at least one class');
      for(const cid of targets){ await DB.add(`hubClasses/${cid}/assignments`,{...a,createdAt:Date.now(),ownerUid:me.uid}); invalidate(cid); }
      draftWS=null; UI.toast(`Sent to ${targets.length} class${targets.length>1?'es':''}`); go('assignments');
    };
    $('[data-tplsave]').onclick=async()=>{let a;try{a=collect();}catch(e){return UI.toast(e.message);}await DB.add(`hubTeachers/${me.uid}/library`,{kind:'template',title:a.title,data:a,createdAt:Date.now()});UI.toast('Saved to your library as a template');};
  }

  /* ---------------- GRADING ---------------- */
  async function grading(p){
    if(!classes.length){main().innerHTML=head('Grading')+noClasses();return bindNewClass();}
    const cid=p.cid||classes[0].id; const d=await classData(cid,true);
    const gradable=d.assignments.filter(a=>!['discussion','vdiscussion'].includes(a.type)||true);
    const aid=p.aid||(gradable[0]&&gradable[0].id);
    const a=d.assignments.find(x=>x.id===aid);
    main().innerHTML=head('Grading','Score, comment, and return work. Auto-graded work is already scored.')+`
      <div class="panel"><div class="row"><div class="field"><label class="f">Class</label><select data-c>${classOpts(cid)}</select></div>
      <div class="field"><label class="f">Assignment</label><select data-a>${gradable.map(x=>`<option value="${x.id}" ${x.id===aid?'selected':''}>${esc(x.title)} (${T[x.type].name})</option>`).join('')||'<option>No assignments yet</option>'}</select></div></div></div>
      <div data-g></div>`;
    $('[data-c]').onchange=e=>go('grading',{cid:e.target.value});
    $('[data-a]').onchange=e=>go('grading',{cid,aid:e.target.value});
    if(!a){ $('[data-g]').innerHTML='<div class="empty"><b>Nothing to grade yet</b>Send an assignment to this class first.</div>'; return; }
    const pts=Number(a.points)||0;
    const rows=d.members.map(m=>({m,s:d.subs.find(s=>s.aid===a.id&&s.uid===m.id)}));
    d.subs.filter(s=>s.aid===a.id&&!d.members.find(m=>m.id===s.uid)).forEach(s=>rows.push({m:{id:s.uid,name:s.name+' (left class)'},s}));
    const auto=s=>{if(!s)return '';if(s.auto)return `${s.auto.got}/${s.auto.max}${s.auto.pending?' + written':''}`;if(['discussion','vdiscussion'].includes(a.type))return `${s.posts||0} post · ${s.replies||0} repl.${s.complete?' ✓':''}`;if(a.type==='practice')return s.log?Practiced.summary(s):'';if(a.type==='chordflash')return s.cf?Practiced.cfStats(s.cf).acc+'% of '+Practiced.cfStats(s.cf).n+' chords':'';if(a.type==='game')return s.gameScore!=null?'Score '+s.gameScore:'';return '';};
    $('[data-g]').innerHTML=`<div class="panel-head"><h3>${T[a.type].e} ${esc(a.title)} <span class="muted small">· ${pts} points · ${dueText(a)}</span></h3>
      <div class="btn-row">${(a.data||{}).engine==='sierratest'?`<a class="btn sm line" href="${L.sierraTest}?view=gb&test=${encodeURIComponent(a.data.sierraTid)}" target="_blank" rel="noopener">Results and analysis in SierraTest ↗</a>`:''}${['discussion','vdiscussion'].includes(a.type)?`<button class="btn sm line" data-board>Open the board</button>`:''}<button class="btn sm" data-saveall>Save and return all</button></div></div>
      <div class="t-wrap"><table class="t"><thead><tr><th>Student</th><th>Status</th><th>Auto / activity</th><th style="width:110px">Score / ${pts}</th><th>Feedback</th><th></th></tr></thead><tbody>
      ${rows.map(({m,s})=>{const late=s&&a.due&&s.submittedAt>a.due;const es=effScore(s,a);
        return `<tr data-uid="${m.id}"><td><b>${esc(m.name)}</b></td>
        <td>${!s?`<span class="tag ${a.due&&Date.now()>a.due?'red':''}">${a.due&&Date.now()>a.due?'Missing':'Not started'}</span>`:`<span class="tag ${s.status==='returned'?'green':'gold'}">${s.status==='returned'?'Returned':'Turned in'}</span>${late?' <span class="tag red">Late</span>':''}<div class="tiny muted">${UI.fmtDate(s.submittedAt)}</div>`}</td>
        <td class="small">${auto(s)}</td>
        <td>${s?`<input type="number" data-sc value="${es??''}" placeholder="—">`:''}</td>
        <td>${s?`<input type="text" data-fb value="${esc(s.feedback||'')}" placeholder="Comment">`:''}</td>
        <td>${s?`<button class="btn xs line" data-view="${m.id}">View</button>`:''}</td></tr>`;}).join('')||'<tr><td colspan="6" class="muted">No students in this class yet.</td></tr>'}
      </tbody></table></div>`;
    const bd=$('[data-board]'); if(bd) bd.onclick=()=>go('discussions',{cid,aid:a.id});
    const saveRow=async tr=>{const uid=tr.dataset.uid;const s=rows.find(r=>r.m.id===uid).s;if(!s)return;
      const sc=$('[data-sc]',tr).value;await DB.update(`hubClasses/${cid}/submissions/${s.id}`,{score:sc===''?null:Number(sc),feedback:$('[data-fb]',tr).value.trim(),status:'returned',gradedAt:Date.now()});};
    $$('tr[data-uid]').forEach(tr=>{$$('input',tr).forEach(i=>i.onchange=async()=>{await saveRow(tr);invalidate(cid);UI.toast('Saved');updateBadge();});});
    $('[data-saveall]').onclick=async()=>{for(const tr of $$('tr[data-uid]')) await saveRow(tr);invalidate(cid);UI.toast('Saved and returned');updateBadge();grading({cid,aid:a.id});};
    $$('[data-view]').forEach(b=>b.onclick=()=>viewSubmission(cid,a,rows.find(r=>r.m.id===b.dataset.view).s));
  }
  async function viewSubmission(cid,a,s){
    let body='';const d=a.data||{};
    if(d.engine==='sierratest'){
      body=`<div class="panel" style="background:var(--paper)"><p style="margin:0 0 6px"><b>${s.auto?`Score: ${s.auto.got} / ${s.auto.max} (${s.auto.percent}%)`:'Turned in. Scores arrive when you open the results in SierraTest.'}</b>${s.auto&&s.auto.pending?' <span class="small muted">· written answers still to score in SierraTest</span>':''}</p><p class="small muted" style="margin:0 0 10px">Answers, item-by-item scoring, written-response grading, and the integrity log live in SierraTest.</p><a class="btn sm gold" href="${L.sierraTest}?view=gb&test=${encodeURIComponent(d.sierraTid)}" target="_blank" rel="noopener">Open in SierraTest ↗</a></div>`;
    } else if(['quiz','exit','reading','flashcards'].includes(a.type)){
      const qs=a.type==='flashcards'?Assign.flashQuiz(d.cards,a.createdAt%1000):(d.questions||[]);
      body=qs.map((q,i)=>{const ans=(s.answers||{})[q.id];const ok=s.auto&&s.auto.detail?s.auto.detail[q.id]:null;
        const shown=q.kind==='mc'?(ans!=null&&q.options[ans]!=null?q.options[ans]:'—'):q.kind==='tf'?(ans==null?'—':(String(ans)==='true'?'True':'False')):(ans||'—');
        const right=q.kind==='mc'?q.options[q.correct]:q.kind==='tf'?(String(q.correct)==='false'?'False':'True'):q.kind==='short'?(q.accept||'').split('|')[0]:'';
        return `<div class="q-block ${ok===true?'right':ok===false?'wrong':''}"><b>${i+1}. ${esc(q.text)}</b><div style="margin-top:6px;white-space:pre-wrap">${esc(shown)}</div>${ok===false?`<div class="small muted">Correct: ${esc(right)}</div>`:''}</div>`;}).join('');
    } else if(a.type==='worksheet'){
      body=`<div class="t-wrap"><table class="t"><thead><tr><th>#</th><th>Question</th><th>Answer given</th><th>Correct</th></tr></thead><tbody>${d.ws.problems.map((p,i)=>{const g=(s.answers||{})[i];const ok=s.auto&&s.auto.detail[i];if(p.t==='open')return `<tr><td>${i+1}</td><td>${p.q}</td><td colspan="2" style="white-space:pre-wrap">${esc(g||'—')}</td></tr>`;return `<tr><td>${i+1}</td><td>${p.q}</td><td style="color:${ok?'var(--green)':'var(--red)'}">${esc(g||'—')} ${ok?'✓':'✗'}</td><td>${esc(p.a.split('|')[0])}</td></tr>`;}).join('')}</tbody></table></div>`;
    } else if(a.type==='video'){
      body=`<div class="vid-box"><video controls playsinline data-ref="${esc(s.videoRef||'')}"></video></div>${s.text?`<p style="margin-top:10px;white-space:pre-wrap">${esc(s.text)}</p>`:''}<p class="small muted">${s.seconds?Media.fmt(s.seconds)+' long':''}</p>`;
    } else if(['discussion','vdiscussion'].includes(a.type)){
      const posts=(await DB.list(`hubClasses/${cid}/posts`,{where:['aid','==',a.id]})).filter(p=>p.uid===s.uid).sort((x,y)=>x.createdAt-y.createdAt);
      body=posts.map(p=>`<div class="vpost"><div class="meta small">${p.parentId?'Reply':'Post'} · ${UI.fmtDate(p.createdAt)}</div>${p.videoRef?`<video controls playsinline data-ref="${esc(p.videoRef)}"></video>`:''}${p.text?`<p style="white-space:pre-wrap;margin:8px 0 0">${esc(p.text)}</p>`:''}</div>`).join('')||'<p class="muted">No posts.</p>';
    } else if(a.type==='project'){
      body=`${s.link?`<p><b>Link:</b> <a href="${esc(s.link)}" target="_blank" rel="noopener">${esc(s.link)}</a></p>`:''}${s.fileRef?`<p><b>File:</b> <a href="#" data-file>${esc(s.fileName||'Download')}</a></p>`:''}${Attach.list(s.files||[])}${s.text?`<p style="white-space:pre-wrap">${esc(s.text)}</p>`:''}`;
    } else if(a.type==='practice'){
      body=Practiced.view(s,d)+(s.text?`<p style="white-space:pre-wrap">${esc(s.text)}</p>`:'');
    } else if(a.type==='chordflash'){
      body=(s.cf?Practiced.cfHTML(s.cf):'<p class="muted">No report attached.</p>')+(s.text?`<p style="white-space:pre-wrap"><b>Student note:</b> ${esc(s.text)}</p>`:'');
    } else if(a.type==='game'){
      body=`<p><b>Reported score:</b> ${esc(s.gameScore??'—')}${d.target?` (target ${esc(d.target)})`:''}</p>${s.text?`<p>${esc(s.text)}</p>`:''}`;
    } else {
      body=s.text?`<div style="white-space:pre-wrap">${esc(s.text)}</div>`:`<p>Marked done ${UI.fmtDate(s.submittedAt)}.</p>`;
    }
    const m=UI.modal(`<h2>${esc(s.name)}</h2><p class="muted small">${T[a.type].e} ${esc(a.title)} · turned in ${UI.fmtDate(s.submittedAt)}${s.attempts>1?' · attempt '+s.attempts:''}</p>${body}`,{wide:true});
    Media.hydrate(m); Attach.bind(m);
    const f=m.querySelector('[data-file]'); if(f) f.onclick=async e=>{e.preventDefault();const u=await DB.blobURL(s.fileRef);if(u){const x=document.createElement('a');x.href=u;x.download=s.fileName||'file';x.target='_blank';x.click();}};
  }

  /* ---------------- GRADEBOOK ---------------- */
  async function gradebook(p){
    if(!classes.length){main().innerHTML=head('Gradebook')+noClasses();return bindNewClass();}
    const cid=p.cid||classes[0].id; const c=classes.find(x=>x.id===cid); const d=await classData(cid,true);
    const asg=[...d.assignments].reverse();
    const cell=(m,a)=>{const s=d.subs.find(x=>x.aid===a.id&&x.uid===m.id);const es=effScore(s,a);if(es!=null)return es;if(s)return 'TI';return a.due&&Date.now()>a.due?'M':'';};
    const avg=m=>{let g=0,t=0;asg.forEach(a=>{const v=cell(m,a);const pts=Number(a.points)||0;if(typeof v==='number'){g+=v;t+=pts;}else if(v==='M'){t+=pts;}});return t?Math.round(g/t*100)+'%':'—';};
    main().innerHTML=head('Gradebook','TI = turned in, waiting for a grade. M = missing after the due date.',`<button class="btn sm" data-exp>Export grades</button>${LMS.GC.enabled?'<button class="btn sm line" data-gcsync>Send to Google Classroom</button>':''}`)+`
      <div class="chips" style="margin-bottom:16px">${classes.map(x=>`<button class="chip ${x.id===cid?'on':''}" data-c="${x.id}">${esc(x.name)}</button>`).join('')}</div>
      ${asg.length&&d.members.length?`<div class="t-wrap"><table class="t"><thead><tr><th>Student</th><th>Average</th>${asg.map(a=>`<th title="${esc(a.title)}">${esc(a.title.slice(0,22))}<div class="tiny" style="text-transform:none">${a.points} pts</div></th>`).join('')}</tr></thead><tbody>
      ${d.members.map(m=>`<tr><td><b>${esc(m.name)}</b></td><td><b>${avg(m)}</b></td>${asg.map(a=>{const v=cell(m,a);return `<td style="${v==='M'?'color:var(--red)':''}">${v}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`:
      '<div class="empty"><b>Nothing here yet</b>Grades appear once students join and turn in work.</div>'}
      <p class="help" style="margin-top:12px">Export grades makes files for Canvas, Blackboard, Moodle, and Google Classroom. Each assignment also has an Add to LMS button with its student link and question files.</p>`;
    $$('[data-c]').forEach(b=>b.onclick=()=>go('gradebook',{cid:b.dataset.c}));
    $('[data-exp]').onclick=()=>{
      const m=UI.modal(`<h2>Export grades</h2><p class="muted small">Pick your LMS. Each file matches students the way that system expects.</p>
        <div class="list">
          ${[['canvas','Canvas','Grades › Import. Matches on SIS Login ID (the student ID or LMS username students enter when they join). New columns become new assignments.'],
             ['blackboard','Blackboard','Ultra: Gradebook › Upload. Original: Grade Center › Work Offline › Upload. Matches on Username.'],
             ['moodle','Moodle','Grades › Import › CSV file. Map "Email address" to the user email field.'],
             ['classroom','Google Classroom','Classroom does not import grade files. Use this as your reference, or connect Classroom to send grades automatically.'],
             ['csv','Spreadsheet (CSV)','Every score plus each student\'s average, for Excel or Google Sheets.']].map(([k,n,d])=>`<div class="item"><div class="grow"><b>${n}</b><div class="meta">${d}</div></div><button class="btn xs" data-k="${k}">Download</button></div>`).join('')}
        </div>`);
      $$('[data-k]',m).forEach(b=>b.onclick=()=>{const [name,text]=LMS.gradeFile(b.dataset.k,{c,members:d.members,asg,cell,avg});UI.download(name,text);});
    };
    const gs=$('[data-gcsync]'); if(gs) gs.onclick=async()=>{
      const linked=asg.filter(a=>a.data&&a.data.classroom);
      if(!linked.length) return UI.toast('Post an assignment to Classroom first (Assignments › Add to LMS).',5000);
      try{ UI.toast('Sending grades to Google Classroom…',6000); let sent=0,miss=new Set();
        for(const a of linked){const rows=d.members.map(m=>({email:m.email,name:m.name,score:cell(m,a)})).filter(r=>typeof r.score==='number'&&r.email);
          const r=await LMS.GC.pushGrades(a.data.classroom.courseId,a.data.classroom.workId,rows);sent+=r.sent;r.missing.forEach(x=>miss.add(x));}
        UI.toast(`Sent ${sent} grade${sent===1?'':'s'} as drafts.${miss.size?' Not found in Classroom: '+[...miss].join(', '):' Return them in Classroom when ready.'}`,7000);
      }catch(e){UI.toast(e.message,6000);}
    };
  }

  /* ---------------- LMS ---------------- */
  function lmsModal(c,a){
    const url=LMS.studentLink(c,a); const qs=LMS.hasQuestions(a)?LMS.questionsFor(a):[];
    const gc=a.data&&a.data.classroom;
    const m=UI.modal(`<h2>Add to your LMS</h2><p class="muted small" style="margin-top:-6px">${esc(a.title)} · ${esc(c.name)}</p>
      <div class="field"><label class="f">Student link</label><div class="btn-row" style="flex-wrap:nowrap"><input type="text" readonly value="${esc(url)}"><button class="btn sm line" data-cp>Copy</button></div>
        <div class="help">Works in any LMS. It signs students into this class with code ${c.code} and opens this assignment.</div></div>
      <div class="tabs">${['Google Classroom','Canvas','Blackboard','Moodle'].map((n,i)=>`<button class="${i===0?'on':''}" data-t="${i}">${n}</button>`).join('')}</div>
      <div data-p="0">
        <div class="btn-row"><a class="btn gold sm" href="${esc(LMS.shareURL(url,a.title,a.instructions))}" target="_blank" rel="noopener">Share to Classroom</a>
        ${LMS.GC.enabled?`<button class="btn sm line" data-gc>${gc?'Posted to '+esc(gc.courseName):'Post with grade sync'}</button>`:''}</div>
        <p class="help" style="margin-top:10px">Share to Classroom opens Google's own share window, where you pick the class and post it as an assignment. ${LMS.GC.enabled?'Post with grade sync creates the assignment for you and lets the Gradebook send scores back.':'To send grades back automatically, add a Google client ID in hub-config.js (see the README).'}</p>
        ${qs.length?`<p class="small" style="margin-top:12px">Classroom quizzes live in Google Forms, which can't import question files, so share the link and the questions grade here.</p>`:''}</div>
      <div data-p="1" hidden><p class="small">Modules › <b>+</b> › <b>External URL</b>, paste the student link, and check "Load in a new tab." ${qs.length?'Or import the questions as a Canvas quiz: Settings › <b>Import Course Content</b> › QTI .zip file.':''}</p>${qs.length?'<button class="btn sm" data-dl="qti">Canvas quiz (QTI .zip)</button>':''}</div>
      <div data-p="2" hidden><p class="small">Content area › <b>Build Content</b> › <b>Web Link</b> (Ultra: <b>+</b> › Create › Link) and paste the student link. ${qs.length?'Or upload the questions into a test or pool: <b>Upload Questions</b>.':''}</p>${qs.length?'<button class="btn sm" data-dl="bb">Blackboard question file (.txt)</button>':''}</div>
      <div data-p="3" hidden><p class="small">Turn editing on › <b>Add an activity or resource</b> › <b>URL</b>, paste the student link, and set Display to "In pop-up" or "New window." ${qs.length?'Or import the questions: Question bank › <b>Import</b>.':''}</p>${qs.length?'<div class="btn-row"><button class="btn sm" data-dl="mxml">Moodle XML</button><button class="btn sm line" data-dl="gift">GIFT</button></div>':''}</div>
      ${qs.some(q=>q.manual)?'<p class="help" style="margin-top:12px">Expression and factoring answers can be written many ways, so LMS quizzes may need a manual check on those questions. Here in the portal they are checked automatically.</p>':''}`);
    m.querySelector('[data-cp]').onclick=()=>navigator.clipboard.writeText(url).then(()=>UI.toast('Link copied'));
    $$('[data-t]',m).forEach(b=>b.onclick=()=>{$$('[data-t]',m).forEach(x=>x.classList.toggle('on',x===b));$$('[data-p]',m).forEach(p=>p.hidden=p.dataset.p!==b.dataset.t);});
    const base=LMS.slug(a.title);
    $$('[data-dl]',m).forEach(b=>b.onclick=()=>{const k=b.dataset.dl;
      if(k==='qti'){const blob=LMS.qtiZip(a.title,qs);const x=document.createElement('a');x.href=URL.createObjectURL(blob);x.download=base+'-canvas-qti.zip';x.click();}
      if(k==='bb') UI.download(base+'-blackboard.txt',LMS.blackboard(qs),'text/plain');
      if(k==='mxml') UI.download(base+'-moodle.xml',LMS.moodleXML(a.title,qs),'application/xml');
      if(k==='gift') UI.download(base+'-moodle-gift.txt',LMS.gift(a.title,qs),'text/plain');});
    const g=m.querySelector('[data-gc]'); if(g) g.onclick=async()=>{
      try{const courses=await LMS.GC.courses(); if(!courses.length) return UI.toast('No active Classroom classes found');
        const pm=UI.modal(`<h3>Post to which Classroom class?</h3><div class="list">${courses.map(k=>`<div class="item click" data-cid="${k.id}"><div class="grow"><b>${esc(k.name)}</b><div class="meta">${esc(k.section||'')}</div></div></div>`).join('')}</div>`);
        $$('[data-cid]',pm).forEach(it=>it.onclick=async()=>{const k=courses.find(x=>x.id===it.dataset.cid);
          const w=await LMS.GC.post(k.id,a,url);
          await DB.update(`hubClasses/${c.id}/assignments/${a.id}`,{data:{...a.data,classroom:{courseId:k.id,workId:w.id,courseName:k.name}}});
          invalidate(c.id);pm.close();m.close();UI.toast('Posted to '+k.name+'. Send grades from the Gradebook.',5000);});
      }catch(e){UI.toast(e.message,6000);}
    };
  }
  function classLmsModal(c,assignments){
    const url=LMS.classLink(c);
    const m=UI.modal(`<h2>Connect this class to your LMS</h2>
      <ol class="numbered" style="margin-top:6px">
        <li><div><b>Bring everything in at once</b><span>A Common Cartridge file adds a module with the join link, every assignment, and your linked courses. Canvas: Settings › Import Course Content. Moodle: Course › Restore. Blackboard: Packages and Utilities › Import Package. Also works in Schoology and D2L.</span><div style="margin-top:8px"><button class="btn sm" data-cc>Download Common Cartridge (.imscc)</button></div></div></li>
        <li><div><b>Or share the join link</b><span>Post it once and students land in this class.</span><div class="btn-row" style="margin-top:8px;flex-wrap:nowrap"><input type="text" readonly value="${esc(url)}"><button class="btn sm line" data-cp>Copy</button><a class="btn sm gold" target="_blank" rel="noopener" href="${esc(LMS.shareURL(url,'Join '+c.name+' on Ate Your Homework','Use this link to join our class. Your assignments will show up in your Student Portal.','announcement'))}">Share to Classroom</a></div></div></li>
        <li><div><b>Send grades back</b><span>Gradebook › Export grades has files for Canvas, Blackboard, and Moodle.${LMS.GC.enabled?' Google Classroom grades can be sent directly.':''}</span></div></li>
      </ol>`);
    m.querySelector('[data-cp]').onclick=()=>navigator.clipboard.writeText(url).then(()=>UI.toast('Link copied'));
    m.querySelector('[data-cc]').onclick=()=>{const blob=LMS.cartridge(c,assignments);const x=document.createElement('a');x.href=URL.createObjectURL(blob);x.download=LMS.slug(c.name)+'.imscc';x.click();};
  }

  /* ---------------- DISCUSSIONS ---------------- */
  async function discussions(p){
    const data=await allData(true);
    const list=data.flatMap(d=>d.assignments.filter(a=>['vdiscussion','discussion','video'].includes(a.type)).map(a=>({...a,c:d.c,subs:d.subs,members:d.members})));
    if(p.aid){
      const it=list.find(a=>a.id===p.aid&&a.c.id===p.cid); if(!it) return go('discussions');
      if(it.type==='video') return go('grading',{cid:it.c.id,aid:it.id});
      const subs=it.subs.filter(s=>s.aid===it.id);
      main().innerHTML=head(`${T[it.type].e} ${esc(it.title)}`,`${esc(it.c.name)} · ${dueText(it)}`,`<button class="btn ghost" data-back>← All discussions</button><button class="btn line sm" data-gr>Grade</button><button class="btn ghost sm" data-delcq style="color:#b3261e">Delete</button>`)+`
        <div class="panel"><div class="panel-head"><h3>Participation</h3><span class="small muted">${it.data.minReplies||0} replies required</span></div>
        <div class="chips">${it.members.map(m=>{const s=subs.find(x=>x.uid===m.id);return `<span class="tag ${s&&s.complete?'green':s?'gold':''}">${esc(m.name)}: ${s?`${s.posts}p · ${s.replies}r`:'—'}</span>`;}).join('')||'<span class="muted small">No students yet</span>'}</div></div>
        <div data-board></div>`;
      $('[data-back]').onclick=()=>go('discussions'); $('[data-gr]').onclick=()=>go('grading',{cid:it.c.id,aid:it.id});
      $('[data-delcq]').onclick=()=>delCq(it);
      return Discuss.render($('[data-board]'),{classId:it.c.id,a:it,me:{uid:me.uid,name:me.name,role:'teacher'},moderator:true,onChange:()=>invalidate(it.c.id)});
    }
    main().innerHTML=head('Colloquy','Students explain on camera, name their big ideas, and connect their videos to classmates\' on a map of the class\'s thinking. Watch, reply, hide, and grade here.',`<button class="btn gold" data-nv>New Colloquy</button><button class="btn line" data-ne>New video explanation</button>`)+
      (list.length?`<div class="grid g2">${list.map(a=>{const s=a.subs.filter(x=>x.aid===a.id);return `<a class="card" href="#/discussions?cid=${a.c.id}&aid=${a.id}"><div class="ico ${a.type==='discussion'?'blue':'red'}">${T[a.type].e}</div><h3>${esc(a.title)}</h3><p>${T[a.type].name} · ${esc(a.c.name)}</p><div class="btn-row"><span class="tag">${s.length}/${a.members.length} participating</span><span class="tag">${dueText(a)}</span><button class="btn xs ghost" data-delcq="${a.c.id}|${a.id}" style="margin-left:auto;color:#b3261e">Delete</button></div></a>`;}).join('')}</div>`:
      `<div class="empty"><b>No Colloquy discussions yet</b>Students record a short video answer, name its key ideas, and connect it to classmates' videos. The class's thinking builds into a map. You can require a post before they see others.</div>`);
    $('[data-nv]').onclick=()=>go('builder',{type:'vdiscussion'}); $('[data-ne]').onclick=()=>go('builder',{type:'video'});
    $$('[data-delcq]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const [cid,aid]=b.dataset.delcq.split('|');delCq(list.find(x=>x.id===aid&&x.c.id===cid));});
  }
  async function delCq(it){
    if(!it) return;
    const n=it.type==='video'?'video explanation':'Colloquy';
    if(!await UI.confirmBox(`Delete "${it.title}"? This removes the ${n}, every student video and reply in it, and its grades. It can't be undone.`,'Delete')) return;
    await delAssignment(it.c.id,it.id); UI.toast(`${n[0].toUpperCase()+n.slice(1)} deleted`); if(location.hash.includes('?')) go('discussions'); else discussions({});
  }

  /* ---------------- WORKSHEETS ---------------- */
  async function worksheets(){
    main().innerHTML=UI.banner({title:'Hand-it-Out',sub:'Common Core math, ELA, and literacy in history and science. Save and print it, or assign it.',img:'writing-notebook.jpg',slim:true})+'<div data-ws></div>';
    WSGen.mount($('[data-ws]'),{
      onAssign:ws=>quickAssignWS(ws),
      onSave:async ws=>{await DB.add(`hubTeachers/${me.uid}/library`,{kind:'worksheet',title:ws.title,data:ws,createdAt:Date.now()});UI.toast('Saved to your library');}
    });
  }

  function quickAssignWS(ws){
    if(!classes.length){UI.toast('Create a class first');return go('classes');}
    const m=UI.modal(`<h2>Assign this worksheet</h2><p class="muted small" style="margin-top:-6px">${ws.problems.length} problems · ${ws.codes.join(', ')}. Students fill it in on screen in their Student Portal and it grades itself.</p>
      <div class="field"><label class="f">Title</label><input type="text" data-t value="${esc(ws.title)}"></div>
      <div class="field"><label class="f">Instructions</label><textarea data-i style="min-height:70px">Complete the worksheet. Show your work on scratch paper, then type each answer in the blank.</textarea></div>
      <div class="row"><div class="field"><label class="f">Due</label><input type="datetime-local" data-d></div><div class="field"><label class="f">Points</label><input type="number" data-p value="${ws.problems.length*5}"></div></div>
      <label class="check"><input type="checkbox" data-r checked> Let students practice again after turning it in (best score counts)</label>
      <div class="field" style="margin-top:12px"><label class="f">Send to</label><div class="chips">${classes.map((c,i)=>`<label class="chip ${classes.length===1?'on':''}"><input type="checkbox" class="sr" value="${c.id}" ${classes.length===1?'checked':''}>${esc(c.name)}</label>`).join('')}</div></div>
      <div class="btn-row" style="margin-top:16px"><button class="btn gold" data-go>Assign</button><button class="btn ghost" data-more>More options</button></div>`);
    $$('label.chip',m).forEach(l=>{const i=l.querySelector('input');i.onchange=()=>l.classList.toggle('on',i.checked);});
    m.querySelector('[data-more]').onclick=()=>{m.close();draftWS=ws;go('builder',{type:'worksheet'});};
    m.querySelector('[data-go]').onclick=async()=>{
      const targets=$$('.chips input:checked',m).map(i=>i.value); if(!targets.length) return UI.toast('Choose at least one class');
      const due=m.querySelector('[data-d]').value;
      const a={type:'worksheet',title:m.querySelector('[data-t]').value.trim()||ws.title,instructions:m.querySelector('[data-i]').value.trim(),due:due?new Date(due).getTime():null,points:Number(m.querySelector('[data-p]').value)||0,rubric:'',data:{ws,retakes:m.querySelector('[data-r]').checked},createdAt:Date.now(),ownerUid:me.uid};
      for(const cid of targets){await DB.add(`hubClasses/${cid}/assignments`,a);invalidate(cid);}
      m.close(); UI.toast(`Assigned to ${targets.length} class${targets.length>1?'es':''}. Students will see it in their portal.`,4000);
    };
  }

  /* ---------------- STORE ---------------- */
  const SAMPLE_MARKET=[
    {id:'ex1',title:'Fraction War card game (grades 3–5)',description:'Printable card deck and directions for comparing fractions in pairs.',subject:'Math',grades:'3–5',type:'Activity',price:0,sellerName:'Ate Your Homework sample',status:'approved',example:true},
    {id:'ex2',title:'Claim, Evidence, Reasoning writing frames',description:'Six sentence-frame handouts for argument writing in science and social studies.',subject:'ELA',grades:'6–10',type:'Handout',price:4,sellerName:'Ate Your Homework sample',status:'approved',example:true},
    {id:'ex3',title:'Cell organelles escape room',description:'Five-lock digital escape room with answer key and teacher guide.',subject:'Science',grades:'7–9',type:'Activity',price:6,sellerName:'Ate Your Homework sample',status:'approved',example:true}];
  async function store(p){
    const tab=p.tab||'ayh';
    main().innerHTML=UI.banner({title:'Curriculum store',sub:'Our course packs, plus materials made and sold by other teachers.',img:'books-stack.jpg',slim:true})+
      `<div class="tabs">${[['ayh','From Ate Your Homework'],['market','Teacher Marketplace'],['sell','Sell your materials']].map(([k,n])=>`<button class="${k===tab?'on':''}" data-tab="${k}">${n}</button>`).join('')}</div><div data-body></div>`;
    $$('[data-tab]').forEach(b=>b.onclick=()=>go('store',{tab:b.dataset.tab}));
    const body=$('[data-body]');
    const pro=H.instructorProCheckout||(window.AYH_CONFIG&&AYH_CONFIG.checkout&&AYH_CONFIG.checkout.pro)||'';
    const mail=(s)=>`mailto:${H.supportEmail}?subject=${encodeURIComponent(s)}`;
    if(tab==='ayh'){
      const colors={'Psychology':'#1F3A5F','Health Sciences':'#14606A','History and Government':'#5B2A2A','Religion and Philosophy':'#4B3A6B','Science and Math':'#24543A','Writing, Education, and the Arts':'#6B4A1A'};
      body.innerHTML=`<div class="grid g2" style="margin-bottom:22px">
          <div class="card" style="background:var(--ink);color:#fff;border-color:var(--ink)"><span class="eyebrow" style="color:var(--gold)">Best value</span><h3 style="color:#fff">Instructor Pro · $99/year</h3><p style="color:#B9C2CE">Every course pack, class codes, class leaderboards, Slide Pulse for every deck, and grade exports.</p><a class="btn gold sm" href="${pro||mail('Instructor Pro')}">Get Instructor Pro</a></div>
          <div class="card"><span class="eyebrow">Bundle</span><h3>All ${UI.allCourses().length} course packs · $${H.allPacksPrice}</h3><p>Own every slide deck, study guide, and question bank outright.</p><a class="btn sm" href="${H.allPacksCheckout||mail('Full catalog bundle')}">Buy the bundle</a></div></div>
        <p class="small muted" style="margin:0 0 14px">Every pack includes an editable slide deck with speaker notes, a study guide with answer key, an LMS-ready question bank, Lecture Recaps, discussion prompts, and a Retro Review round.</p>
        <div class="panel" style="padding:6px 20px">${UI.catalog().map(g=>`<div class="pack-group"><h3>${esc(g.title)}</h3>${g.courses.map(([id,n])=>{const price=H.packPrices[id]||H.packPrice;const co=H.packCheckout[id];return `<div class="pack-row"><div class="grow"><b>${esc(n)}</b><div class="meta">Slides, study guide, question bank, recaps, Retro Review</div></div>
          <span class="price">$${price}</span><a class="btn xs ghost" href="/learn/?preview=${id}#catalog" target="_blank">Preview</a><button class="btn xs ghost" data-save="${id}">Save</button><a class="btn xs" href="${co||mail('Course pack: '+n)}">Buy now</a></div>`;}).join('')}</div>`).join('')}</div>`;
      $$('[data-save]',body).forEach(b=>b.onclick=async()=>{const c=UI.allCourses().find(x=>x.id===b.dataset.save);await DB.add(`hubTeachers/${me.uid}/library`,{kind:'pack',title:c.name,data:{courseId:c.id,group:c.group},createdAt:Date.now()});UI.toast('Saved to your library');});
    }
    if(tab==='market'){
      let items=(await DB.list('market',{where:['status','==','approved']}).catch(()=>[]));
      const mine=(await DB.list('market',{where:['sellerUid','==',me.uid]}).catch(()=>[])).filter(x=>x.status!=='approved');
      if(DB.mode==='demo') items=[...SAMPLE_MARKET,...items];
      items=[...items,...mine];
      const subjects=[...new Set(items.map(i=>i.subject).filter(Boolean))].sort();
      body.innerHTML=`<div class="panel"><div class="row3"><div class="field"><label class="f">Search</label><input type="text" data-q placeholder="fractions, CER, escape room…"></div><div class="field"><label class="f">Subject</label><select data-s><option value="">All</option>${subjects.map(s=>`<option>${esc(s)}</option>`).join('')}</select></div><div class="field"><label class="f">Price</label><select data-pr><option value="">Any</option><option value="free">Free</option><option value="paid">Paid</option></select></div></div>
        <p class="small muted" style="margin:0">Want the full marketplace? <a href="${L.market}" target="_blank">Open Teacher Market ↗</a></p></div><div class="grid g3" data-list></div>`;
      const draw=()=>{const q=$('[data-q]',body).value.toLowerCase(),s=$('[data-s]',body).value,pr=$('[data-pr]',body).value;
        const f=items.filter(i=>(!q||(i.title+' '+i.description).toLowerCase().includes(q))&&(!s||i.subject===s)&&(!pr||(pr==='free'?!Number(i.price):Number(i.price)>0)));
        $('[data-list]',body).innerHTML=f.map(i=>`<div class="card prod"><div class="btn-row" style="margin-bottom:8px"><span class="tag">${esc(i.subject||'')}</span><span class="tag">${esc(i.grades||'')}</span>${i.example?'<span class="tag gold">Example listing</span>':''}${i.status==='pending'?'<span class="tag gold">Pending review</span>':''}</div>
          <h3>${esc(i.title)}</h3><p>${esc(i.description||'')}</p><div class="small muted">by ${esc(i.sellerName||'Teacher')}</div>
          <div class="foot"><span class="price">${Number(i.price)?'$'+Number(i.price).toFixed(2):'Free'}</span>${Number(i.price)?`<a class="btn xs" href="${esc(i.checkoutUrl||mail('Buy: '+i.title))}" target="_blank">Buy now</a>`:`<button class="btn xs" data-get="${i.id}">Add to library</button>`}</div></div>`).join('')||'<div class="empty" style="grid-column:1/-1"><b>No matches</b>Try another search.</div>';
        $$('[data-get]',body).forEach(b=>b.onclick=async()=>{const i=items.find(x=>x.id===b.dataset.get);await DB.add(`hubTeachers/${me.uid}/library`,{kind:'market',title:i.title,data:{url:i.url||'',fileRef:i.fileRef||'',fileName:i.fileName||'',seller:i.sellerName,itemId:i.id},createdAt:Date.now()});UI.toast('Added to your library');});};
      ['[data-q]','[data-s]','[data-pr]'].forEach(s=>$(s,body).oninput=draw);draw();
    }
    if(tab==='sell'){
      const mine=await DB.list('market',{where:['sellerUid','==',me.uid]}).catch(()=>[]);
      body.innerHTML=`<div class="grid g2">
        <div class="panel"><h3>List a resource</h3>
          <div class="field"><label class="f">Title</label><input type="text" data-t></div>
          <div class="field"><label class="f">Description</label><textarea data-d placeholder="What it is, how long it takes, what's included"></textarea></div>
          <div class="row3"><div class="field"><label class="f">Subject</label><input type="text" data-s placeholder="Math"></div><div class="field"><label class="f">Grades</label><input type="text" data-g placeholder="3–5"></div><div class="field"><label class="f">Price ($, 0 = free)</label><input type="number" min="0" step="0.5" data-p value="0"></div></div>
          <div class="field"><label class="f">Type</label><select data-ty>${['Worksheet','Unit plan','Lesson plan','Slides','Assessment','Activity','Handout','Bundle','Other'].map(x=>`<option>${x}</option>`).join('')}</select></div>
          <div class="field"><label class="f">Upload the file</label><input type="file" data-f><div class="help">Or share a link instead:</div><input type="url" data-u placeholder="https://drive.google.com/…" style="margin-top:6px"></div>
          <label class="check"><input type="checkbox" data-own> I made this and own the rights to sell it. It contains no copied textbook, test-bank, or trademarked material.</label>
          <button class="btn gold" data-list style="margin-top:10px">Submit for review</button></div>
        <div><div class="panel" style="background:var(--ink);color:#fff;border-color:var(--ink)"><h3 style="color:#fff">You keep ${H.marketPayoutPercent}%</h3><p style="color:#B9C2CE;margin:0">Another company's basic seller plan pays 55% of each sale minus a 30¢ fee. Here you keep ${H.marketPayoutPercent}% of every sale, and prices stay lower for buyers.</p></div>
          <div class="panel"><h3>Your listings</h3>${mine.map(i=>`<div class="item"><div class="grow"><b>${esc(i.title)}</b><div class="meta">${Number(i.price)?'$'+Number(i.price).toFixed(2):'Free'} · ${esc(i.status)}</div></div><button class="btn xs ghost" data-rm="${i.id}">Remove</button></div>`).join('')||'<p class="small muted">Nothing listed yet.</p>'}</div></div></div>`;
      $('[data-list]',body).onclick=async()=>{
        const v=s=>$(s,body).value.trim();
        if(!v('[data-t]'))return UI.toast('Add a title'); if(!$('[data-own]',body).checked) return UI.toast('Confirm that you own the rights');
        const f=$('[data-f]',body).files[0]; if(!f&&!v('[data-u]')) return UI.toast('Upload a file or add a link');
        let fileRef='';if(f){if(f.size>50*1024*1024)return UI.toast('Files up to 50 MB');UI.toast('Uploading…');fileRef=await DB.putBlob(`hubMarket/${me.uid}/${Date.now()}_${f.name.replace(/[^\w.\-]+/g,'_')}`,f);}
        await DB.add('market',{sellerUid:me.uid,sellerName:me.name,title:v('[data-t]'),description:v('[data-d]'),subject:v('[data-s]'),grades:v('[data-g]'),price:Number(v('[data-p]'))||0,type:v('[data-ty]'),url:v('[data-u]'),fileRef,fileName:f?f.name:'',status:DB.mode==='demo'?'approved':'pending',createdAt:Date.now()});
        UI.toast(DB.mode==='demo'?'Listed (demo mode approves right away)':'Submitted. We review listings within 2 business days.',4000);store({tab:'sell'});};
      $$('[data-rm]',body).forEach(b=>b.onclick=async()=>{await DB.del('market/'+b.dataset.rm);store({tab:'sell'});});
    }
  }

  /* ---------------- MY CURRICULUM (course packs into Classwork) ---------------- */
  const packCache={};
  async function packData(id){ if(packCache[id]) return packCache[id]; const r=await fetch(`/courses/assets/data/${id}.json`); if(!r.ok) throw new Error('Could not load that course'); return packCache[id]=await r.json(); }
  const ownedKey='ayh.packs.owned';
  async function myPacks(){ const lib=await DB.list(`hubTeachers/${me.uid}/library`).catch(()=>[]); return lib.filter(i=>i.kind==='pack'); }
  async function ownPack(id,how){
    const c=UI.allCourses().find(x=>x.id===id); if(!c) return;
    const have=(await myPacks()).find(i=>i.data&&i.data.courseId===id);
    if(have){ if(!have.data.owned) await DB.update(`hubTeachers/${me.uid}/library/${have.id}`,{data:{...have.data,owned:true,ownedAt:Date.now(),how}}); return; }
    await DB.add(`hubTeachers/${me.uid}/library`,{kind:'pack',title:c.name,data:{courseId:id,group:c.group,owned:true,ownedAt:Date.now(),how},createdAt:Date.now()});
  }
  function packQuestions(d,topicIds,nAuto,nOpen,seed){
    let s=seed||1; const rnd=()=>{s=(s*9301+49297)%233280;return s/233280;};
    const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
    const inUnit=d.bank.filter(q=>topicIds.includes(q.t));
    // spread across topics: round-robin by topic
    const pick=(pool,n)=>{const by={};shuf(pool).forEach(q=>(by[q.t]=by[q.t]||[]).push(q));const keys=Object.keys(by);const out=[];let k=0;while(out.length<n&&keys.some(t=>by[t].length)){const t=keys[k%keys.length];if(by[t].length)out.push(by[t].shift());k++;}return out;};
    const auto=pick(inUnit.filter(q=>q.type==='mc'||q.type==='tf'),nAuto).map(q=>q.type==='mc'?{id:'q'+UI.uid(6),kind:'mc',text:q.q,options:q.o,correct:q.a,points:1,why:q.why||''}:{id:'q'+UI.uid(6),kind:'tf',text:q.q,correct:!!q.a,points:1,why:q.why||''});
    const open=pick(inUnit.filter(q=>q.type==='short'),nOpen).map(q=>({id:'q'+UI.uid(6),kind:'open',text:q.q,model:q.model||'',points:3}));
    return [...auto,...open];
  }
  async function importPack(id,preset){
    const c=UI.allCourses().find(x=>x.id===id); if(!c) return UI.toast('Course not found');
    if(!classes.length){ const m=UI.modal(`<h3>Make a class first</h3><p class="muted">A course pack goes into a class. Make one, then come back to My curriculum.</p><button class="btn gold" data-ok>Make a class</button>`); m.querySelector('[data-ok]').onclick=()=>{m.close();createClass();}; return; }
    let d; try{ d=await packData(id); }catch(e){ return UI.toast(e.message); }
    const units=d.units.map((u,i)=>({...u,n:i+1,qs:d.bank.filter(q=>u.topics.some(t=>t.id===q.t)).length,essay:(d.essays||[]).find(e=>(e.topics||[]).some(t=>u.topics.some(x=>x.id===t)))}));
    const m=UI.modal(`<h3>Add ${esc(c.name)} to a class</h3>
      <p class="small muted" style="margin-top:-4px">Each unit becomes a Classwork topic. Everything arrives with no due date, so you can edit, date, or delete any piece before students start.</p>
      <div class="field"><label class="f">Class</label><div class="chips">${classes.map((x,i)=>`<label class="chip"><input type="checkbox" value="${x.id}" ${(preset&&preset.cid===x.id)||(!preset&&classes.length===1)?'checked':''}> ${esc(x.name)}</label>`).join('')}</div></div>
      <div class="field"><label class="f">Units</label><div class="pk-units">${units.map(u=>`<label class="check"><input type="checkbox" data-u="${u.id}" checked> <b>Unit ${u.n}: ${esc(u.title)}</b> <span class="small muted">${u.topics.length} topics · ${u.qs} questions</span></label>`).join('')}</div></div>
      <div class="field"><label class="f">For each unit</label>
        <label class="check"><input type="checkbox" data-rd checked> <b>Reading</b>: the unit's lessons in the course reader</label>
        <label class="check"><input type="checkbox" data-qz checked> <b>Unit quiz</b>: <select data-qn style="width:auto;display:inline-block;padding:2px 6px">${[10,15,20,25].map(n=>`<option ${n===15?'selected':''}>${n}</option>`).join('')}</select> multiple choice and true/false questions, scored for you</label>
        <label class="check"><input type="checkbox" data-wr checked> <b>Written questions</b>: add 2 short-answer questions to each quiz, with model answers for you</label>
        <label class="check"><input type="checkbox" data-ds checked> <b>Discussion post</b>: the unit's essay prompt, when it has one</label></div>
      <div class="field"><label class="f">Once for the course</label>
        <label class="check"><input type="checkbox" data-gm checked> <b>Retro Review round</b>: the course review game with a target score</label>
        <label class="check"><input type="checkbox" data-mt checked> <b>Course materials</b>: save the slide deck and study guide to My library, for you only</label></div>
      <div class="pk-sum small muted" data-sum></div>
      <div class="btn-row" style="margin-top:12px"><button class="btn gold" data-go>Add to Classwork</button><button class="btn ghost" data-x>Cancel</button></div>`,{wide:true});
    const q=s=>m.querySelector(s);
    const plan=()=>{const us=units.filter(u=>q(`[data-u="${u.id}"]`).checked);let n=0;us.forEach(u=>{if(q('[data-rd]').checked)n++;if(q('[data-qz]').checked)n++;if(q('[data-ds]').checked&&u.essay)n++;});if(q('[data-gm]').checked)n++;return {us,n};};
    const sum=()=>{const {us,n}=plan();q('[data-sum]').textContent=`${us.length} unit${us.length===1?'':'s'}, ${n} assignment${n===1?'':'s'} per class.`;};
    m.querySelectorAll('input,select').forEach(i=>i.onchange=sum);sum();
    q('[data-x]').onclick=()=>m.close();
    q('[data-go]').onclick=async()=>{
      const cids=[...m.querySelectorAll('.chips input:checked')].map(i=>i.value); if(!cids.length) return UI.toast('Choose a class');
      const {us,n}=plan(); if(!n) return UI.toast('Choose at least one thing to add');
      q('[data-go]').disabled=true; q('[data-go]').textContent='Adding…';
      const base=Date.now(); const nQ=+q('[data-qn]').value, nW=q('[data-wr]').checked?2:0; const recs=[];
      us.forEach((u,ui)=>{
        const topic=`Unit ${u.n}: ${u.title}`, tids=u.topics.map(t=>t.id); let k=0; const at=()=>base-ui*1000-(k++);
        const common={topic,due:null,rubric:'',pack:{courseId:id,unit:u.id}};
        if(q('[data-rd]').checked) recs.push({...common,createdAt:at(),type:'reading',title:`Read: ${u.title}`,points:0,instructions:`Read the Unit ${u.n} lessons in ${c.name}: ${u.topics.map(t=>t.title).join(', ')}.`,data:{resource:`${location.origin}/courses/${id}/`,passage:'',questions:[],retakes:false,showAnswers:true,files:[]}});
        if(q('[data-qz]').checked){const qs=packQuestions(d,tids,nQ,nW,(base%9973)+ui*31);recs.push({...common,createdAt:at(),type:'quiz',title:`Unit ${u.n} quiz: ${u.title}`,points:qs.reduce((a,x)=>a+x.points,0),instructions:nW?'Answer every question. The written questions at the end are read by your teacher.':'Answer every question.',data:{questions:qs,retakes:false,showAnswers:true,timeLimit:0,shuffle:true,files:[]}});}
        if(q('[data-ds]').checked&&u.essay) recs.push({...common,createdAt:at(),type:'discussion',title:`Discuss: ${u.title}`,points:10,instructions:u.essay.q,data:{minReplies:2,resource:'',postFirst:true,files:[]}});
      });
      if(q('[data-gm]').checked) recs.push({topic:'Course review',due:null,rubric:'',pack:{courseId:id},createdAt:base-us.length*1000-500,type:'game',title:`${c.name}: Retro Review round`,points:10,instructions:'Play the course review in Retro Review until you reach the target score.',data:{course:id,target:'',files:[]}});
      for(const cid of cids){ for(const r of recs) await DB.add(`hubClasses/${cid}/assignments`,{...r,ownerUid:me.uid}); invalidate(cid); }
      if(q('[data-mt]').checked){ const have=(await myPacks()).find(i=>i.data&&i.data.courseId===id); if(!have) await ownPack(id,'import'); }
      m.close(); UI.toast(`Added ${recs.length} assignments to ${cids.length} class${cids.length>1?'es':''}`,4000); go('assignments');
    };
  }
  async function packs(p){
    if(p.bought){ await ownPack(p.bought,'checkout'); }
    const mine=await myPacks(); const owned=mine.filter(i=>i.data&&i.data.owned);
    const demo=DB.mode==='demo';
    const all=UI.allCourses();
    main().innerHTML=UI.banner({title:'My curriculum',sub:'Course packs you own. Add any of them to a class, unit by unit, as readings, quizzes, discussions, and a review game.',img:'books-stack.jpg',slim:true,actions:`<a class="btn sm line" href="/learn/#catalog" target="_blank">Browse every course</a>`})+
      (p.bought?`<div class="panel" style="background:#EAF4EE;border-color:#BFDCCB"><b>Thanks! ${esc((all.find(x=>x.id===p.bought)||{}).name||'Your pack')} is in your library.</b> <span class="small">Add it to a class below.</span></div>`:'')+
      (demo?`<p class="small muted">Demo mode: you can try adding any course to a class.</p>`:'')+
      `<div class="list">${(demo?all.map(c=>({c,own:owned.find(i=>i.data.courseId===c.id)})):owned.map(i=>({c:all.find(x=>x.id===i.data.courseId)||{id:i.data.courseId,name:i.title},own:i}))).map(({c,own})=>`<div class="item"><span class="lead-ic">${ICON('folder')}</span><div class="grow"><b>${esc(c.name)}</b><div class="meta">${esc(c.group||'')}${own?' · owned':''}</div></div>
        <a class="btn xs ghost" href="/learn/?preview=${c.id}#catalog" target="_blank">Preview</a><a class="btn xs line" href="/courses/${c.id}/materials/slides.pptx">Slides</a><a class="btn xs line" href="/courses/${c.id}/materials/study-guide.pdf" target="_blank">Guide</a><button class="btn xs" data-imp="${c.id}">Add to a class</button></div>`).join('')||`<div class="empty"><b>No course packs yet</b>Buy a pack on the Learn Something page, or get every pack with Instructor Pro. When you buy one, it shows up here.<div style="margin-top:12px"><a class="btn gold" href="/learn/#catalog">Browse the curriculum</a> <button class="btn line" data-store>Curriculum store</button></div></div>`}</div>`;
    const lib2=await DB.list(`hubTeachers/${me.uid}/library`).catch(()=>[]); const mineC=lib2.filter(i=>i.kind==='course');
    main().insertAdjacentHTML('beforeend',`<h3 style="margin-top:28px">My customized courses</h3><p class="small muted">Courses you changed with Customize course (your Biblioteca, Retro Review, KeepMe, and SierraTest additions). Add one to a class, copy the student link, or delete it when you are done.</p><div class="list">${mineC.map(i=>`<div class="item"><span class="lead-ic">${ICON('folder')}</span><div class="grow"><b>${esc(i.title)}</b><div class="meta">${(i.data.units||[]).length} units · ${i.data.resources||0} added resources · class code ${esc(i.data.code||'')}</div></div><div class="btn-row"><a class="btn xs ghost" href="${esc(i.data.url)}" target="_blank">Open</a><button class="btn xs line" data-ccopy="${esc(i.data.url)}">Copy student link</button><button class="btn xs" data-cadd="${i.id}">Add to a class</button><button class="btn xs ghost" data-cdel="${i.id}">Delete</button></div></div>`).join('')||`<div class="empty"><b>No customized courses yet</b>Open any course in Learn Something, choose Customize course, add your resources, then Publish and sync.</div>`}</div>`);
    $$('[data-ccopy]').forEach(b=>b.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(b.dataset.ccopy);UI.toast('Student link copied')});
    $$('[data-cdel]').forEach(b=>b.onclick=async()=>{const it=mineC.find(x=>x.id===b.dataset.cdel);if(!it||!confirm('Delete "'+it.title+'" from your hub? Assignments already added to classes stay. The student link stops working.'))return;
      await DB.del(`hubTeachers/${me.uid}/library/${it.id}`).catch(()=>{}); if(it.data.code) await DB.del(`courseCustom/${it.data.code}`).catch(()=>{}); UI.toast('Course deleted'); packs({}); });
    $$('[data-cadd]').forEach(b=>b.onclick=async()=>{const it=mineC.find(x=>x.id===b.dataset.cadd);if(!it)return;
      if(!classes.length) return UI.toast('Make a class first');
      const m=UI.modal(`<h3>Add ${esc(it.title)} to a class</h3><p class="small muted">Each unit becomes a Classwork reading that opens your version of the course, with your added resources. No due dates.</p><div class="field"><label class="f">Class</label><div class="chips">${classes.map(x=>`<label class="chip"><input type="checkbox" value="${x.id}" ${classes.length===1?'checked':''}> ${esc(x.name)}</label>`).join('')}</div></div><div class="btn-row"><button class="btn gold" data-go>Add to Classwork</button><button class="btn ghost" data-x>Cancel</button></div>`);
      m.querySelector('[data-x]').onclick=()=>m.close();
      m.querySelector('[data-go]').onclick=async()=>{const cids=[...m.querySelectorAll('.chips input:checked')].map(i=>i.value);if(!cids.length)return UI.toast('Choose a class');
        const base=Date.now();let n=0;
        for(const cid of cids){let k=0;for(const u of (it.data.units||[])){await DB.add(`hubClasses/${cid}/assignments`,{topic:`Unit ${u.n}: ${u.name}`,due:null,rubric:'',createdAt:base-(k++),type:'reading',title:`Read: ${u.name}`,points:0,instructions:`Read Unit ${u.n} in ${it.title}, including any resources your teacher added.`,data:{resource:`${it.data.url}#${u.id}`,passage:'',questions:[],retakes:false,showAnswers:true,files:[]},ownerUid:me.uid,course:{slug:it.data.slug}});n++}invalidate(cid)}
        m.close();UI.toast(`Added ${n} readings`,4000);go('assignments');};});
    $$('[data-imp]').forEach(b=>b.onclick=()=>importPack(b.dataset.imp));
    const st=$('[data-store]'); if(st) st.onclick=()=>go('store');
    if(p.add) importPack(p.add);
  }

  /* ---------------- LIBRARY ---------------- */
  async function library(p){
    const f=p.f||'';
    const items=(await DB.list(`hubTeachers/${me.uid}/library`)).sort((a,b)=>b.createdAt-a.createdAt);
    const kinds=[['','All'],['worksheet','Worksheets'],['pack','Course packs'],['template','Templates'],['market','Teacher Market'],['research','Research'],['link','Links'],['biblioteca','Bookcases']];
    const list=items.filter(i=>!f||i.kind===f);
    main().innerHTML=UI.banner({title:'My library',sub:'Everything you saved, bought, or built, in one place.',img:'teacher-portrait.jpg',slim:true,actions:`<button class="btn sm line" data-link>Save a link</button>`})+
      `<div class="chips" style="margin-bottom:16px">${kinds.map(([k,n])=>`<button class="chip ${k===f?'on':''}" data-f="${k}">${n} ${k?`(${items.filter(i=>i.kind===k).length})`:''}</button>`).join('')}</div>`+
      (list.length?`<div class="list">${list.map(i=>{
        const e={worksheet:'sheet',pack:'folder',template:'grid',market:'bag',research:'search',link:'link',biblioteca:'book'}[i.kind]||'doc';
        let acts='';
        if(i.kind==='worksheet') acts=`<button class="btn xs" data-open="${i.id}">Open and print</button><button class="btn xs line" data-asg="${i.id}">Assign</button>`;
        if(i.kind==='pack') acts=`<a class="btn xs" href="/courses/${i.data.courseId}/" target="_blank">Course</a><a class="btn xs line" href="/courses/${i.data.courseId}/materials/study-guide.pdf" target="_blank">Guide</a><a class="btn xs line" href="/courses/${i.data.courseId}/materials/slides.pptx">Slides</a><a class="btn xs line" href="${L.slidePulse}?course=${i.data.courseId}" target="_blank">Slide Pulse</a><button class="btn xs gold" data-imp="${i.data.courseId}">Add to a class</button>`;
        if(i.kind==='template') acts=`<button class="btn xs" data-use="${i.id}">Use template</button>`;
        if(i.kind==='market') acts=i.data.url?`<a class="btn xs" href="${esc(i.data.url)}" target="_blank">Open</a>`:i.data.fileRef?`<button class="btn xs" data-dl="${i.id}">Download</button>`:'';
        if(i.kind==='biblioteca') acts=`<a class="btn xs" href="/biblioteca/#/b/${esc(i.id)}" target="_blank">Open bookcase</a>`;
        if(['research','link'].includes(i.kind)) acts=`<a class="btn xs" href="${esc(i.data.url)}" target="_blank" rel="noopener">Open</a>`;
        return `<div class="item"><span class="lead-ic">${ICON(e)}</span><div class="grow"><b>${esc(i.title)}</b><div class="meta">${esc(kinds.find(k=>k[0]===i.kind)?.[1]||i.kind)} · saved ${UI.fmtDay(i.createdAt)}</div></div>${acts}<button class="btn xs ghost" data-rm="${i.id}">✕</button></div>`;}).join('')}</div>`:
      `<div class="empty"><b>Nothing saved yet</b>Save worksheets, course packs, research, and templates as you go.</div>`);
    $$('[data-f]').forEach(b=>b.onclick=()=>go('library',b.dataset.f?{f:b.dataset.f}:{}));
    $$('[data-rm]').forEach(b=>b.onclick=async()=>{await DB.del(`hubTeachers/${me.uid}/library/${b.dataset.rm}`);library(p);});
    $$('[data-imp]').forEach(b=>b.onclick=()=>importPack(b.dataset.imp));
    $$('[data-open]').forEach(b=>b.onclick=()=>{const ws=items.find(x=>x.id===b.dataset.open).data;const m=UI.modal(`<div class="btn-row no-print" style="margin-bottom:14px"><button class="btn sm" data-pr>Print</button></div>${Worksheets.render(ws,{key:true})}`,{wide:true});m.querySelector('[data-pr]').onclick=()=>window.print();});
    $$('[data-asg]').forEach(b=>b.onclick=()=>{draftWS=items.find(x=>x.id===b.dataset.asg).data;go('builder',{type:'worksheet'});});
    $$('[data-use]').forEach(b=>b.onclick=()=>{const t=items.find(x=>x.id===b.dataset.use);draftTemplate=t.data;go('builder',{type:t.data.type});});
    $$('[data-dl]').forEach(b=>b.onclick=async()=>{const i=items.find(x=>x.id===b.dataset.dl);const u=await DB.blobURL(i.data.fileRef);if(u)window.open(u,'_blank');else UI.toast('File not available');});
    $('[data-link]').onclick=()=>{const m=UI.modal(`<h3>Save a link</h3><div class="field"><label class="f">Title</label><input type="text" data-t></div><div class="field"><label class="f">URL</label><input type="url" data-u></div><button class="btn" data-ok>Save</button>`);
      m.querySelector('[data-ok]').onclick=async()=>{const t=m.querySelector('[data-t]').value.trim(),u=m.querySelector('[data-u]').value.trim();if(!u)return;await DB.add(`hubTeachers/${me.uid}/library`,{kind:'link',title:t||u,data:{url:u},createdAt:Date.now()});m.close();library(p);};};
  }

  /* ---------------- RESEARCH ---------------- */
  async function fetchResearch(){
    const r=await fetch(L.researchFeed,{cache:'no-store'}); if(!r.ok) throw new Error('feed');
    const x=new DOMParser().parseFromString(await r.text(),'text/xml');
    return [...x.querySelectorAll('item')].map(i=>({title:i.querySelector('title')?.textContent||'',url:i.querySelector('link')?.textContent||'',summary:(i.querySelector('description')?.textContent||'').replace(/<[^>]+>/g,'').slice(0,320),date:i.querySelector('pubDate')?.textContent||''}));
  }
  async function researchInto(el,n){
    try{const items=(await fetchResearch()).slice(0,n);
      el.innerHTML=items.length?items.map(it=>`<div class="rs-item"><a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.title)}</a><div class="small muted">${esc(it.summary)}</div><div class="btn-row" style="margin-top:6px"><button class="btn xs line" data-rsave="${esc(it.url)}" data-rt="${esc(it.title)}">Save</button><span class="tiny muted">${esc(it.date?new Date(it.date).toLocaleDateString():'')}</span></div></div>`).join(''):'<p class="small muted">No new studies today.</p>';
      $$('[data-rsave]',el).forEach(b=>b.onclick=async()=>{await DB.add(`hubTeachers/${me.uid}/library`,{kind:'research',title:b.dataset.rt,data:{url:b.dataset.rsave},createdAt:Date.now()});UI.toast('Saved to your library');});
    }catch(e){el.innerHTML=`<p class="small muted">Open the <a href="${L.research}" target="_blank">Teacher Research Digest ↗</a> for today's studies on teaching and learning.</p>`;}
  }
  async function research(){
    main().innerHTML=`<div class="hello" style="margin-bottom:14px"><div><h1>Research digest</h1><p>New studies on teaching and learning, summarized every morning.</p></div><a class="btn gold sm" href="${L.research}#briefing" target="_blank">Get the daily email</a></div>
      <div class="digest-frame"><iframe src="${L.research}" title="Teacher Research Digest" loading="lazy"></iframe></div>`;
  }

  /* ---------------- SLIDE PULSE, SNAPGAP, RECAPS ---------------- */
  /* ---------------- HOW THE TOOLS CONNECT ---------------- */
  async function connected(p){
    const TOOLS={
      iris:['Iris','Leveled readings in French, German, Spanish, and Mandarin',L.iris||'/iris/'],
      notekin:['Notekin','Flashcards from any document, plus study games',L.notekin],
      sierra:['SierraTest','Quizzes and state-style tests with item analysis',L.sierraTest],
      retro:['Retro Review and Retro Party','Arcade review, solo or the whole class',L.retroParty],
      snapgap:['KeepMe','Creature care that runs on practice',L.snapGap],
      sheet:['Hand-it-Out','Printable worksheets with answer keys','#/worksheets'],
      colloquy:['Colloquy','Video discussions on an idea map','#/discussions'],
      pics:['Calcupix, Kneebone, Be Sharp','Visuals for math, anatomy, and music',L.calcupix],
      music:['Note Hop and Strung','Note reading, chords, and orchestra strings',L.chordflash],
      practiced:['Practiced','Home practice logs a parent signs',L.practiced],
      biblioteca:['Build-A-Biblioteca','A Google Drive folder as a class bookcase',L.biblioteca],
      live:['Call the Roll and Slide Pulse','Attendance and live questions while you present','#/slidepulse'],
      hub:['Teacher Hub','Classes, Classwork, and the gradebook','#/home']
    };
    // [from, to, what moves, where to start]
    const FLOWS=[
      ['iris','notekin','The words a class (or one student) looked up most become a deck.','Iris report: Turn these results into practice. Students: the results page or My Progress.'],
      ['iris','retro','Looked-up words become a solo round. For the class, the most-needed words plus the questions they missed, hardest first.','Iris report or a student’s results page.'],
      ['iris','sierra','A vocabulary check, or the reading itself in test layout with the passage on the left and skill tags for item analysis.','Iris report: Make a test.'],
      ['iris','snapgap','The class word list becomes a creature-care task.','Iris report.'],
      ['iris','sheet','A printable vocabulary sheet: matching, sentences from the reading with blanks, and an answer key.','Iris report: Print a sheet.'],
      ['iris','colloquy','A culture-and-comparisons prompt sized to the reading’s level.','Iris report: Discuss it.'],
      ['iris','hub','Any reading as an assignment, to a class or one student, plus follow-ups for each group: next level, more at the same level, or a step back with full support.','Iris Teacher tab, or Create, Iris reading.'],
      ['notekin','sierra','Any deck becomes a scored quiz, one card per question, with secure mode.','Notekin: Send, SierraTest.'],
      ['notekin','retro','A deck becomes a Retro Review set or a Retro Party round.','Notekin: Send.'],
      ['notekin','snapgap','A deck becomes the practice that keeps the creatures fed.','Notekin: Send, KeepMe.'],
      ['notekin','hub','A deck posts as an assignment in Classwork.','Notekin: Send, Hub.'],
      ['pics','sheet','Saved diagrams appear under Your AYH pictures when you build a worksheet.','Save the picture in the tool, then open Hand-it-Out.'],
      ['pics','sierra','The same pictures drop into SierraTest image blocks.','SierraTest editor: Your AYH pictures.'],
      ['music','practiced','Note Hop and Strung fill a home-practice log with ready-made items.','Note Hop or Strung: Assign as home practice.'],
      ['music','hub','Strung sends a report with accuracy and intonation for each student.','Strung: Send to teacher.'],
      ['practiced','hub','Logged minutes and the parent’s signature come back to your class.','Practiced: post the log from the Hub.'],
      ['biblioteca','hub','Any book on the shelf becomes an assignment.','Biblioteca: Assign.'],
      ['biblioteca','colloquy','Any book becomes a video discussion.','Biblioteca: Discuss.'],
      ['sierra','hub','Quizzes built here land in Classwork and their scores go to the gradebook.','Create, Quiz.'],
      ['retro','live','Retro Party rounds can be inserted between slides.','Slide Pulse: add a Retro Party round.'],
      ['hub','live','Your class lists feed attendance, Slide Pulse sessions, and Retro Party teams.','Live instruction menu.']
    ];
    const pick=p.t&&TOOLS[p.t]?p.t:'';
    const shown=FLOWS.filter(f=>!pick||f[0]===pick||f[1]===pick);
    const groups=[...new Set(shown.map(f=>f[0]))];
    main().innerHTML=intro({img:'college-class.jpg',eyebrow:'Teacher Hub',title:'How the tools connect',
      what:'Make something once and use it everywhere. Each Ate Your Homework tool can hand its work to the others: a reading becomes flashcards, flashcards become a quiz, a diagram becomes a worksheet, and the results come back to your classes here. You never copy and paste between tools.',
      steps:[['Make it in one tool','A reading, a deck, a diagram, or a practice plan.'],['Send it','Look for Send, Assign, or Turn these results into practice.'],['It opens filled in','The next tool opens with your content already loaded. Check it and save.'],['Results come back','Scores, logs, and reports land in Classwork and the gradebook.']],
      good:'reusing one lesson across practice, assessment, and review without rebuilding it.',
      actions:`<a class="btn gold" href="/tools/">See all Teacher Tools</a><a class="btn line" href="#/builder">Create an assignment</a>`})+`
      <div class="panel-head" style="margin-top:30px"><h3>${pick?'Everything that connects to '+esc(TOOLS[pick][0]):'Every hand-off'}</h3></div>
      <div class="btn-row" style="margin:4px 0 18px;flex-wrap:wrap">${[['','All tools'],...Object.keys(TOOLS).map(k=>[k,TOOLS[k][0]])].map(([k,n])=>`<button class="chip ${k===pick?'on':''}" data-t="${k}">${esc(n)}</button>`).join('')}</div>
      <div class="grid g2">${groups.map(g=>`<div class="panel" style="margin:0"><div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><h3 style="margin:0">From ${esc(TOOLS[g][0])}</h3><span class="small muted">${esc(TOOLS[g][1])}</span></div>
        <div style="margin-top:12px;display:flex;flex-direction:column;gap:12px">${shown.filter(f=>f[0]===g).map(([a,b,what,where])=>`<div style="border-left:3px solid var(--gold,#E0B44C);padding-left:12px"><b>To ${esc(TOOLS[b][0])}</b><div class="small" style="margin-top:2px;text-wrap:pretty">${esc(what)}</div><div class="tiny muted" style="margin-top:3px;text-wrap:pretty">Start here: ${esc(where)}</div></div>`).join('')}</div></div>`).join('')}</div>
      <div class="panel" style="margin-top:22px"><h3>Good to know</h3><ul class="small" style="margin:8px 0 0;padding-left:20px;line-height:1.6">
        <li>Hand-offs happen in this browser. Send from one tool and open the next on the same computer.</li>
        <li>Nothing is posted to students until you save or assign it in the receiving tool.</li>
        <li>Retro Review sets also download as a file, so you can keep them or share them with another teacher.</li>
        <li>Student work always comes back to the class it was assigned to, so one gradebook holds every tool’s scores.</li></ul></div>`;
    $$('[data-t]').forEach(b=>b.onclick=()=>go('connected',b.dataset.t?{t:b.dataset.t}:{}));
  }
  function intro({eyebrow,title,what,steps,good,actions,img,pos}){
    return `<div class="intro ${img?'with-photo':''}"><div>${img?`<div class="shot"><img src="${UI.IMG}${img}" alt=""${pos?` style="object-position:${pos}"`:''}></div>`:''}<span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p class="lead">${what}</p><div class="btn-row">${actions}</div></div>
      <div class="aside"><h3>How it works</h3><ol class="numbered">${steps.map(([b,t])=>`<li><div><b>${b}</b><span>${t}</span></div></li>`).join('')}</ol>${good?`<p class="small muted" style="margin:18px 0 0"><b>Good for:</b> ${good}</p>`:''}</div></div>`;
  }
  async function slidepulse(){
    const linked=[...new Set(classes.flatMap(c=>c.courseIds||[]))]; const all=UI.allCourses();
    const show=linked.length?all.filter(x=>linked.includes(x.id)):all;
    main().innerHTML=intro({img:'audience-presentation.jpg',eyebrow:'Live instruction',title:'Slide Pulse',
      what:'Slide Pulse turns any slide deck into a live, two-way lesson. You present as usual, and students answer polls and quiz questions on their phones while the results appear on your screen.',
      steps:[['Open a deck','Pick one of our course decks, or upload your own PowerPoint, PDF, or Google Slides.'],['Add questions','Drop polls, quiz checks, and word clouds between slides.'],['Students join with a code','They type the code on your screen. No accounts needed.'],['See who is with you','Live results while you teach, and a participation report afterward.']],
      good:'checking understanding mid-lesson, warm-ups, and keeping large lectures engaged.',
      actions:`<a class="btn gold" href="${L.slidePulse}" target="_blank">Open Slide Pulse</a><button class="btn line" data-live>Post a session to a class</button><a class="btn ghost" href="#/rollcall">Add roll call to a deck</a>`})+
      `<div class="panel-head" style="margin-top:30px"><h3>${linked.length?'Decks for your classes':'Course decks'}</h3><input type="text" data-s placeholder="Find a course" style="max-width:260px"></div><div class="grid g2" data-l></div>`;
    $('[data-live]').onclick=()=>go('builder',{type:'live'});
    const draw=()=>{const q=$('[data-s]').value.toLowerCase();$('[data-l]').innerHTML=show.filter(x=>!q||x.name.toLowerCase().includes(q)).map(courseCard).join('');};
    $('[data-s]').oninput=draw;draw();
  }
  async function retroparty(){
    main().innerHTML=intro({img:'classroom-hands-up.jpg',eyebrow:'Live instruction',title:'Retro Party',
      what:'Retro Party is Retro Review played as a whole class, with or without a lecture. You launch a round from its own page, every student plays on their own device, and a live leaderboard shows the class competing in real time.',
      steps:[['Build a question set','Pull questions from any of our courses, or upload your slides or notes and choose how many questions to generate.'],['Students join with a code','Phones, tablets, or laptops all work.'],['Play the round','Fast arcade questions against the clock, with the leaderboard on your screen.'],['Review the results','See which questions the class missed most and reteach them.']],
      good:'review days, the last ten minutes of class, and test prep.',
      actions:`<a class="btn gold" href="${L.retroParty}" target="_blank">Start a Retro Party</a><button class="btn line" data-asg>Assign a solo Retro Review round</button>`});
    $('[data-asg]').onclick=()=>go('builder',{type:'game'});
  }
  async function snapgap(){
    const stLink=location.origin+L.snapGapStudent;
    main().innerHTML=intro({img:'kids-backpacks.jpg',eyebrow:'Live instruction',title:'KeepMe',
      what:'KeepMe gives every student a creature to raise all semester. The creature stays healthy when students finish the short activities and check-ins you send, so keeping up with class becomes a daily habit.',
      steps:[['Students adopt a creature','An otter, frog, flamingo, or hummingbird, named by the student.'],['You send activities','Daily reviews, reminders, and messages from the teacher portal.'],['Finished work keeps it thriving','Missed days show up in how the creature is doing.'],['Language practice built in','Spanish and Chinese conjugation and vocabulary drills.']],
      good:'daily review habits, attendance between classes, and language courses.',
      actions:`<a class="btn gold" href="${L.snapGap}" target="_blank">Open KeepMe</a>`})+
      `<div class="panel" style="margin-top:22px"><h3>Send KeepMe to a class</h3><p class="small muted">Posts the student link to the class stream.</p>
        <div class="row"><select data-c>${classOpts()}</select><input type="text" readonly value="${esc(stLink)}"></div>
        <button class="btn sm" style="margin-top:12px" data-post ${classes.length?'':'disabled'}>Post the link</button></div>`;
    $('[data-post]').onclick=async()=>{const cid=$('[data-c]').value;await DB.add(`hubClasses/${cid}/announcements`,{text:'Your KeepMe creature is waiting. Open it and check in today.',url:stLink,createdAt:Date.now(),by:me.name});UI.toast('Posted to the class');};
  }
  async function kneebone(){
    main().innerHTML=intro({img:'instructor-whiteboard.jpg',eyebrow:'Live instruction',title:'Kneebone',
      what:'Kneebone lets you assemble anatomy and biology diagrams from a bank of ready-made parts, label them, and draw on them live while you teach. Worksheet mode turns the labels into numbered blanks and builds the answer key.',
      steps:[['Pick the parts','Cells, nerves, the heart and blood, organs, bones and muscle, and molecules.'],['Arrange and label','Move, resize, rotate, and recolor parts, then add labels and arrows.'],['Present it live','Full screen with a pen, highlighter, and laser pointer. Reveal labels one at a time.'],['Hand it out','Copy the image into your slides, or post the worksheet version as an assignment.']],
      good:'biology, anatomy and physiology, and health science lessons.',
      actions:`<a class="btn gold" href="${L.kneebone||'/kneebone/'}" target="_blank">Open Kneebone</a><a class="btn line" href="${L.kneebone||'/kneebone/'}?present=1" target="_blank">Present to class</a><button class="btn ghost" data-asg>Post a labeling worksheet</button>`})+
      `<div class="panel" style="margin-top:22px"><h3>Start from a template</h3><p class="small muted">Opens Kneebone with a labeled diagram you can edit. It replaces the page you had open there, and Undo brings it back.</p>
        <div class="btn-row" style="margin-top:10px">${[['cell','Animal cell'],['neuron','Neuron'],['body','Major organs'],['synapse','Synapse']].map(([k,l])=>`<a class="btn sm line" href="${L.kneebone||'/kneebone/'}?tmpl=${k}" target="_blank">${l}</a>`).join('')}</div>
        <p class="small muted" style="margin-top:12px">To hand out a diagram: turn on Worksheet in Kneebone, choose Export, save the image, and attach it to an assignment.</p></div>`;
    $('[data-asg]').onclick=()=>go('builder',{type:'project'});
  }
  async function besharp(){
    const BS=L.besharp||'/besharp/';
    main().innerHTML=intro({img:'instructor-whiteboard.jpg',eyebrow:'Live instruction',title:'Be Sharp',
      what:'Be Sharp builds the visuals a music lesson needs. Type notes like C4q D4q E4h and it writes them on a staff with the clef, key, and time signature, plus letter names, solfège, or counts underneath. Add rests, dynamics, repeats, a piano keyboard, guitar and ukulele chord charts, and the circle of fifths. Draw on them live while you teach, or turn the labels into a worksheet.',
      steps:[['Pick the parts','Staves, notes and rests, keys and accidentals, rhythm and meter, dynamics, form, keyboards and instruments, and theory charts.'],['Type the music','Write notes in plain text, set the key and time, and choose letter names, solfège, counts, or blank answer lines.'],['Present it live','Full screen with a pen, highlighter, and laser pointer. Reveal labels one at a time.'],['Hand it out','Copy the image into your slides, or turn on Worksheet for numbered blanks and an answer key.']],
      good:'general music, band, choir, orchestra, piano and guitar lessons, and music theory.',
      actions:`<a class="btn gold" href="${BS}" target="_blank">Open Be Sharp</a><a class="btn line" href="${BS}?present=1" target="_blank">Present to class</a><button class="btn ghost" data-asg>Post it as an assignment</button>`})+
      `<div class="panel" style="margin-top:22px"><h3>Start from a template</h3><p class="small muted">Opens Be Sharp with a ready-made page you can edit. It replaces the page you had open there, and Undo brings it back.</p>
        <div class="btn-row" style="margin-top:10px">${[['staff','The staff and note names'],['values','Note values'],['rhythm','Counting rhythm'],['cmajor','The C major scale'],['fifths','Circle of fifths'],['dynamics','Dynamics'],['chords','Chords in C major'],['guitar','Four guitar chords'],['namenotes','Name the notes']].map(([k,l])=>`<a class="btn sm line" href="${BS}?tmpl=${k}" target="_blank">${l}</a>`).join('')}</div></div>`;
    $('[data-asg]').onclick=()=>go('builder',{type:'project'});
  }
  async function chordflash(){
    const CF=L.chordflash||'/strung/';
    main().innerHTML=intro({img:'instructor-whiteboard.jpg',eyebrow:'Live instruction',title:'Strung',
      what:'Strung is a string trainer for guitar, bass, ukulele, violin, viola, cello, and double bass. Guitarists see a chord, play it, and the microphone checks it, with tab songs scored note by note. Orchestra students read notes on the treble, alto, or bass clef, and in Play your music they scan or import a piece and play it while Strung marks every note for accuracy and intonation. A tuner covers all seven instruments.',
      steps:[['Pick the instrument','Guitar, bass, ukulele, violin, viola, cello, or double bass.'],['Play your music','Orchestra students load a piece or a scale and see how many notes were in tune and which ones drift.'],['Play what flashes','Students strum the chord and Strung checks it by ear.'],['Try tab songs','Students play a song in tab and get scored note by note.'],['Check trouble spots','The Trouble spots list shows which chords each student misses most.']],
      good:'orchestra, guitar, and ukulele classes, general music, and practice at home.',
      actions:`<a class="btn gold" href="${CF}" target="_blank">Open Strung</a><button class="btn ghost" data-asg>Post Strung practice</button>`})+
      `<div class="panel" style="margin-top:22px"><h3>Progress reports</h3><p class="small muted">Post a <b>Strung practice</b> assignment. Students practice, then press <b>Send my progress to my teacher</b> in Strung and turn in a report: how often each chord was played right, the chords still to work on, days practiced, and tab song scores. Students without a class can email or print the same report.</p></div><div class="panel" style="margin-top:16px"><h3>Before class</h3><p class="small muted">Strung needs microphone permission. Students open it on a phone, tablet, or laptop with a microphone and allow access when asked. A quiet room helps it hear each chord.</p></div>`;
    $('[data-asg]').onclick=()=>go('builder',{type:'chordflash'});
  }
  async function notehop(){
    const NH=L.notehop||'/notehop/';
    const link=(c,l)=>`${NH}?clef=${c}&level=${l}`;
    main().innerHTML=intro({img:'students-writing.jpg',pos:'center 62%',eyebrow:'Live instruction',title:'Note Hop',
      what:'Note Hop teaches children to read notes on the treble, bass, and alto staff. A note appears and the student names it with letter buttons or a piano keyboard. Each right answer plays the note and helps the frog hop. Wrong answers bring a hint like Every Good Boy Does Fine.',
      steps:[['Choose the clef','Treble, bass, alto, or a mix of all three.'],['Choose the notes','Lines, spaces, the whole staff, ledger lines, or everything.'],['Practice or race','Practice gives hints. The 60-second challenge keeps a best score.'],['Share the setup','Copy a link that opens Note Hop with your settings for the whole class.']],
      good:'general music, beginning band and orchestra, choir, and piano students.',
      actions:`<a class="btn gold" href="${NH}" target="_blank">Open Note Hop</a><button class="btn ghost" data-asg>Post it as an assignment</button>`})+
      `<div class="panel" style="margin-top:22px"><h3>Ready-made links for your class</h3><p class="small muted">Each one opens Note Hop already set up. Paste it into an assignment or put it on the board.</p>
        <div class="btn-row" style="margin-top:10px">${[['treble','lines','Treble lines'],['treble','spaces','Treble spaces'],['treble','staff','Treble staff'],['bass','staff','Bass staff'],['alto','staff','Alto staff'],['mix','staff','All three clefs'],['treble','ledger','Ledger lines']].map(([c,l,t])=>`<a class="btn sm line" href="${link(c,l)}" target="_blank">${t}</a>`).join('')}</div></div>`;
    $('[data-asg]').onclick=()=>go('builder',{type:'project'});
  }
  async function practiced(){
    const PR=L.practiced||'/practiced/';
    main().innerHTML=intro({img:'students-writing.jpg',pos:'center 62%',eyebrow:'Live instruction',title:'Practiced',
      what:'Practiced is a home practice log. You list what to practice and set a minutes goal. Students log each day: how long and on what. A parent or guardian checks it and signs with a finger or mouse, and the signed log comes back to your gradebook.',
      steps:[['Make the plan','List the practice items, a minutes goal, a days goal, and whether a signature is required.'],['Students log it','Each day they add the minutes and what they worked on, on any device.'],['A parent signs','A parent or guardian confirms the times and signs before it is turned in.'],['It comes back','See minutes, days, time on each item, and the signature in To review.']],
      good:'band, orchestra, choir, piano, guitar, and any class with practice at home.',
      actions:`<button class="btn gold" data-asg>Post a practice log</button><a class="btn line" href="${PR}" target="_blank">Open Practiced</a>`})+
      `<div class="panel" style="margin-top:22px"><h3 style="display:flex;align-items:center;gap:8px"><img src="/courses/assets/img/icons/practiced.svg?v=3" alt="" style="width:26px;height:26px;flex:none">Not using classes here?</h3><p class="small muted">Practiced also works with a plain link. Build the plan in Practiced, copy the student link, and families send you a link to the signed log when they finish. You can print a paper log too.</p></div>`;
    $('[data-asg]').onclick=()=>{try{localStorage.removeItem('ayh.practiced.handoff');}catch(e){}go('builder',{type:'practice'});};
  }
  async function calcupix(){
    const CX=L.calcupix||'/calcupix/';
    main().innerHTML=intro({img:'instructor-whiteboard.jpg',eyebrow:'Live instruction',title:'Calcupix',
      what:'Calcupix builds the visuals a math lesson needs from a bank of adjustable parts: angles you set to any degree, shapes with side labels and tick marks, graphs you type an equation into, number lines, fractions, base-ten blocks, charts from your own numbers, and 3-D solids. Draw on them live while you teach, or turn the labels into a worksheet.',
      steps:[['Pick the parts','Angles and lines, shapes, 3-D solids, graphs, number lines, fractions, data, and math symbols.'],['Set them up','Type an equation, set an angle, enter your data, or change the fraction. The picture updates as you type.'],['Present it live','Full screen with a pen, highlighter, and laser pointer. Reveal labels one at a time.'],['Hand it out','Copy the image into your slides, or turn on Worksheet for numbered blanks and an answer key.']],
      good:'elementary math through algebra, geometry, trigonometry, and statistics.',
      actions:`<a class="btn gold" href="${CX}" target="_blank">Open Calcupix</a><a class="btn line" href="${CX}?present=1" target="_blank">Present to class</a><button class="btn ghost" data-asg>Post it as an assignment</button>`})+
      `<div class="panel" style="margin-top:22px"><h3>Start from a template</h3><p class="small muted">Opens Calcupix with a ready-made page you can edit. It replaces the page you had open there, and Undo brings it back.</p>
        <div class="btn-row" style="margin-top:10px">${[['angles','Types of angles'],['triangles','Classifying triangles'],['quads','Quadrilaterals'],['pythag','Pythagorean theorem'],['quadratic','Graphing a parabola'],['slope','Slope-intercept form'],['fractions','Comparing fractions'],['solids','3-D solids'],['data','Reading a bar graph']].map(([k,l])=>`<a class="btn sm line" href="${CX}?tmpl=${k}" target="_blank">${l}</a>`).join('')}</div></div>`;
    $('[data-asg]').onclick=()=>go('builder',{type:'project'});
  }
  async function biblioteca(){
    const BB=L.biblioteca||'/biblioteca/';
    const items=(await DB.list(`hubTeachers/${me.uid}/library`,{where:['kind','==','biblioteca']}).catch(()=>[])).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
    main().innerHTML=intro({img:'books-stack.jpg',eyebrow:'Curriculum',title:'Build-A-Biblioteca',
      what:'Build-A-Biblioteca turns a Google Drive folder into a class bookcase. Every file becomes a book with its title on the spine, and every subfolder becomes a shelf. Share the bookcase with a class, and assign any book as a video discussion, assignment, reading check, or exit ticket.',
      steps:[['Point it at a Drive folder','Paste the link to the folder you keep your class resources in. Press Sync when you add files. A Google Doc named Links turns each of its links into its own book.'],['Arrange the shelves','Drag books between shelves, rename spines, recolor them, hide some, and add web links and videos.'],['Share with a class','The bookcase itself appears in your class stream and on your students\' portal home page.'],['Assign any book','Open a book and choose a video discussion, assignment, or reading check. It opens here with the link filled in.']],
      good:'keeping a semester of readings, videos, and handouts in one place students can browse.',
      actions:`<a class="btn gold" href="${BB}" target="_blank">Open Build-A-Biblioteca</a><a class="btn line" href="${BB}#/new" target="_blank">New bookcase from a Drive folder</a>`})+
      `<div class="panel" style="margin-top:22px"><div class="panel-head"><h3 style="display:flex;align-items:center;gap:8px"><img src="/courses/assets/img/icons/biblioteca.svg?v=3" alt="" style="width:26px;height:26px;flex:none">Your bookcases</h3></div>${items.length?`<div class="list">${items.map(i=>{ const d=i.data||{}; const n=(d.books||[]).filter(b=>!b.hidden).length; const sh=(d.shared||[]).map(id=>(classes.find(c=>c.id===id)||{}).name).filter(Boolean);
        return `<div class="item"><span class="lead-ic">${ICON('book')}</span><div class="grow"><b>${esc(i.title)}</b><div class="meta">${n} book${n===1?'':'s'} · ${(d.sections||[]).length} shelves · ${sh.length?'shared with '+esc(sh.join(', ')):'not shared yet'}</div></div><a class="btn xs" href="${BB}#/b/${esc(i.id)}" target="_blank">Open</a></div>`; }).join('')}</div>`:'<p class="small muted" style="margin:0">No bookcases yet. Make one from a Google Drive folder.</p>'}</div>`;
  }
  async function notekin(){
    const NK=L.notekin||'/notekin/';
    main().innerHTML=intro({img:'students-writing.jpg',pos:'center 62%',eyebrow:'Create',title:'Notekin',
      what:'Notekin turns any document into flashcards. Drop in a study guide, reading, or slide deck and it pulls out the terms and definitions for you to check. Students study with five games, including Dig-A-Match, and you can send any deck to KeepMe, Retro Review, Retro Party, or a class here.',
      steps:[['Make a deck','Upload a Word file, PDF, or PowerPoint, paste your notes, or type the cards.'],['Check the cards','Every card Notekin finds is shown for you to keep, fix, or drop.'],['Post it to a class','Send the deck here as a Flashcards assignment. Students study, then take an auto-graded check.'],['Students play','Flip, Quick Quiz, Match, Type It, and Dig-A-Match, with missed cards coming back sooner.']],
      good:'vocabulary, unit review, and turning your own study guides into practice.',
      actions:`<a class="btn gold" href="${NK}" target="_blank">Open Notekin</a><a class="btn line" href="${NK}#/import" target="_blank">Cards from a document</a><button class="btn ghost" data-asg>Post a flashcard set</button>`})+
      `<div class="panel" style="margin-top:22px"><h3 style="display:flex;align-items:center;gap:8px"><img src="/courses/assets/img/icons/notekin.svg?v=3" alt="" style="width:26px;height:26px;flex:none">From Notekin to your class</h3><p class="small muted">In Notekin, open a deck and choose <b>Send this deck</b>, then <b>Teacher Hub</b>. The assignment builder opens here with the cards filled in. Students get a <b>Play in Notekin</b> button on the assignment.</p></div>`;
    $('[data-asg]').onclick=()=>go('builder',{type:'flashcards'});
  }
  async function recaps(){ go('home'); }
  async function rollsOf(){
    return (await DB.list('hubRoll',{where:['ownerUid','==',me.uid]}).catch(e=>{console.warn(e);return [];})).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
  }
  async function rollcall(){
    const rolls=await rollsOf();
    const live=[]; for(const r of rolls){const s=await RC.todaysSession(r);if(s&&RC.isOpen(s)){s.count=(await RC.signins(s)).length;live.push({r,s});}}
    main().innerHTML=UI.banner({title:'Call the Roll',sub:'Students scan today’s QR code, then tap their name or type it in, and sign. Attendance, late times, and signatures go straight to your reports.',img:'students-writing.jpg',alt:'Students working together',
        actions:`<button class="btn sm gold" data-take>Take roll from a roster</button><button class="btn sm line" data-sheet>Use a sign-in sheet</button>`})+
      (live.length?live.map(({r,s})=>`<div class="rc-live"><div class="qr">${RC.qrSVG(RC.studentURL(s.id),{size:150})}</div><div>
          <span class="tag green">Live now</span><h3 style="margin:8px 0 4px;font-family:var(--serif);font-size:1.4rem">${esc(r.name)}</h3>
          <p class="small muted" style="margin:0 0 12px">Today's code <span class="code">${s.code}</span> · <b>${s.count}</b> ${s.students.length?`of ${s.students.length} `:''}signed in · open until ${RC.fmtTime(s.endsAt)}</p>
          <div class="btn-row"><a class="btn sm gold" href="${RC.presentURL({token:s.id})}" target="_blank">Show QR on the projector</a><a class="btn sm line" href="${RC.studentURL(s.id)}&kiosk=1" target="_blank">Sign in on this device</a><button class="btn sm line" data-cp="${RC.studentURL(s.id)}">Copy student link</button><a class="btn sm line" href="#/rollreport?id=${r.id}&s=${s.id}">Mark attendance</a><button class="btn sm ghost" data-close="${s.id}">Close roll</button></div></div></div>`).join(''):'')+
      `<div class="panel-head" style="margin:22px 0 10px"><h3 style="margin:0">Your rosters</h3>${rolls.length?'<div class="btn-row"><button class="btn xs gold" data-new>New roster</button><button class="btn xs line" data-imp>Import a roster</button></div>':''}</div>`+
      (rolls.length?rolls.map(r=>{const l=live.find(x=>x.r.id===r.id);return `<div class="cw-row" style="background:#fff;border:1px solid var(--line);border-radius:10px;margin-bottom:10px;padding:14px 16px">
          <span class="lead-ic">${ICON('users')}</span><div class="grow"><b>${esc(r.name)}</b><div class="meta">${(r.students||[]).length?`${r.students.length} students${r.openSignin?' plus write-ins':''}`:'Sign-in sheet: students type their names'} · ${esc(RC.scheduleText(r))}${RC.meetsToday(r)?' · <b>meets today</b>':''}</div></div>
          ${l?'<span class="tag green">Live</span>':`<button class="btn xs gold" data-start="${r.id}">Start today's roll</button>`}
          <a class="btn xs line" href="#/rollreport?id=${r.id}">Reports</a><a class="btn xs ghost" href="#/rolledit?id=${r.id}">Edit</a></div>`;}).join(''):
        `<div class="empty"><b>Add your first roster</b>Type names, paste from a spreadsheet, pull students from a class, or import a RollCall file.<div class="btn-row" style="justify-content:center;margin-top:12px"><button class="btn gold" data-new>New roster</button><button class="btn line" data-imp>Import a roster</button></div></div>`)+
      (rolls.length?`<div class="intro" style="margin-top:28px"><div><span class="eyebrow">Slide Pulse</span><h1 style="font-size:1.6rem">Put roll call in your slides</h1>
          <p class="lead" style="font-size:1rem">Every roster has a permanent class link. On a slide it always shows today's code once you start the roll, so students can sign in while you set up for lecture.</p></div>
          <div class="aside"><h3>For each roster</h3>${rolls.map(r=>`<div class="rc-roster-row"><div class="grow"><b>${esc(r.name)}</b><div class="tiny muted">${esc(RC.presentURL({pk:r.publicKey}))}</div></div><button class="btn xs line" data-cppres="${r.id}">Copy presenter link</button><button class="btn xs" data-slide="${r.id}">Download slide</button></div>`).join('')}
          <p class="small muted" style="margin:14px 0 0"><b>Presenter link:</b> add it to a Slide Pulse deck as a web slide, or open it on the projector. It shows the live QR code and fills in names as students sign in. <b>Slide image:</b> insert it as the first slide in PowerPoint or Google Slides before uploading to Slide Pulse. Its QR code works whenever that class's roll is open.</p></div></div>`:'');
    $$('[data-new]').forEach(b=>b.onclick=()=>go('rolledit'));
    $$('[data-imp]').forEach(b=>b.onclick=importRoll);
    $$('[data-sheet]').forEach(b=>b.onclick=signInSheet);
    $$('[data-take]').forEach(b=>b.onclick=()=>takeRoll(rolls.filter(r=>(r.students||[]).length),live));
    $$('[data-cp]').forEach(b=>b.onclick=()=>navigator.clipboard.writeText(b.dataset.cp).then(()=>UI.toast('Student link copied')));
    $$('[data-close]').forEach(b=>b.onclick=async()=>{const x=live.find(l=>l.s.id===b.dataset.close);if(!await UI.confirmBox('Close roll call? Students will not be able to sign in.','Close roll'))return;await RC.closeSession(x.s);rollcall();});
    $$('[data-start]').forEach(b=>b.onclick=async()=>{const r=rolls.find(x=>x.id===b.dataset.start);
      if((r.students||[]).length&&!RC.meetsToday(r)&&!await UI.confirmBox(`${r.name} is not on today's schedule. Start a roll call anyway?`,'Start roll call'))return;
      await RC.startSession(r);UI.toast('Roll call is open');rollcall();});
    $$('[data-cppres]').forEach(b=>b.onclick=()=>{const r=rolls.find(x=>x.id===b.dataset.cppres);navigator.clipboard.writeText(RC.presentURL({pk:r.publicKey})).then(()=>UI.toast('Presenter link copied'));});
    $$('[data-slide]').forEach(b=>b.onclick=async()=>{const r=rolls.find(x=>x.id===b.dataset.slide);const s=await RC.todaysSession(r);
      const c=RC.slidePNG({title:r.name,url:RC.classURL(r.publicKey),code:''});c.toBlob(bl=>{const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=LMS.slug(r.name)+'-roll-call-slide.png';a.click();});});
  }

  /* Pick a roster and open today's roll */
  function takeRoll(rolls,live){
    if(!rolls.length){
      const m=UI.modal(`<h2>Take roll from a roster</h2><p class="small muted">You don't have a roster with students yet. Make one, or import one, and it will be here next time. To take roll right now without names, use a sign-in sheet.</p>
        <div class="btn-row" style="margin-top:10px"><button class="btn gold" data-n>New roster</button><button class="btn line" data-i>Import a roster</button><button class="btn ghost" data-s>Use a sign-in sheet</button></div>`);
      m.querySelector('[data-n]').onclick=()=>{m.close();go('rolledit');};
      m.querySelector('[data-i]').onclick=()=>{m.close();importRoll();};
      m.querySelector('[data-s]').onclick=()=>{m.close();signInSheet();};
      return;
    }
    const sorted=[...rolls].sort((a,b)=>(RC.meetsToday(b)?1:0)-(RC.meetsToday(a)?1:0));
    const m=UI.modal(`<h2>Take roll from a roster</h2><p class="small muted">Pick the class. Rosters that meet today are listed first.</p>
      <div class="list">${sorted.map(r=>{const l=live.find(x=>x.r.id===r.id);return `<div class="item"><span class="lead-ic">${ICON('users')}</span><div class="grow"><b>${esc(r.name)}</b><div class="meta">${r.students.length} students${RC.meetsToday(r)?' · <b>meets today</b>':''}</div></div>
        ${l?`<a class="btn sm line" href="${RC.presentURL({token:l.s.id})}" target="_blank">Show QR</a>`:`<button class="btn sm gold" data-go="${r.id}">Start roll</button>`}</div>`;}).join('')}</div>`);
    m.querySelectorAll('[data-go]').forEach(b=>b.onclick=async()=>{const r=rolls.find(x=>x.id===b.dataset.go);b.disabled=true;
      try{await RC.startSession(r);m.close();UI.toast('Roll call is open');rollcall();}catch(err){b.disabled=false;UI.toast('Could not start: '+(err.message||err),5000);}});
  }

  /* A sign-in sheet with no roster: students type their own names */
  function signInSheet(){
    const m=UI.modal(`<h2>Use a sign-in sheet</h2><p class="small muted">No roster needed. Students scan the QR code, type their first and last name, and sign. You get the same report, with a PDF you can download or send.</p>
      <div class="field"><label class="f">What is it for?</label><input type="text" data-sn placeholder="Staff meeting, open house, PSY 160 first day"></div>
      <div class="row"><div class="field"><label class="f">Keep it open for</label><select data-sm><option value="60">1 hour</option><option value="120">2 hours</option><option value="180" selected>3 hours</option><option value="480">All day</option></select></div>
      <div class="field"><label class="f">Late after (minutes, 0 for never)</label><input type="number" min="0" data-sl value="0"></div></div>
      <div class="btn-row" style="margin-top:8px"><button class="btn gold" data-go>Open it now</button></div>
      <p class="help">It is saved with your rosters, so you can open it again another day and the report shows every date.</p>`);
    m.querySelector('[data-sn]').focus();
    m.querySelector('[data-go]').onclick=async e=>{
      const name=m.querySelector('[data-sn]').value.trim(); if(!name) return UI.toast('Name the sign-in sheet');
      e.target.disabled=true;
      try{
        const doc={ownerUid:me.uid,name,classId:'',students:[],openSignin:true,welcome:'',messages:{},holidays:[],
          schedule:{days:[],dates:[],start:'',end:'',lateAfter:Number(m.querySelector('[data-sl]').value)||0},publicKey:UI.uid(12),createdAt:Date.now()};
        const id=await DB.add('hubRoll',doc);
        await RC.startSession({...doc,id},{minutes:Number(m.querySelector('[data-sm]').value)||180});
        m.close(); UI.toast('Sign-in sheet is open'); rollcall();
      }catch(err){e.target.disabled=false;UI.toast('Could not open it: '+(err.message||err),5000);}
    };
  }

  async function rollEdit(p){
    let r=p.id?await DB.get('hubRoll/'+p.id):null; if(r) r.id=p.id;
    r=r||{name:'',students:[],schedule:{days:[],start:'08:00',end:'10:00',lateAfter:5},holidays:[],messages:{},welcome:''};
    const students=(r.students||[]).map(s=>({...s}));
    const sc=r.schedule||{};
    main().innerHTML=head(p.id?'Edit roster':'New roster','Names, schedule, and the welcome students see after they sign.',`<a class="btn ghost" href="#/rollcall">Back</a>`)+`
      <div class="panel"><div class="row"><div class="field"><label class="f">Roster name</label><input type="text" data-n value="${esc(r.name)}" placeholder="PSY 160 Human Development"></div>
        <div class="field"><label class="f">Portal class (optional)</label><select data-c><option value="">None</option>${classOpts(r.classId)}</select></div></div>
        <label class="f">Meets on</label><div class="chips" style="margin-bottom:12px">${RC.DAYS.map((d,i)=>`<label class="chip ${(sc.days||[]).includes(i)?'on':''}"><input type="checkbox" class="sr" value="${i}" ${(sc.days||[]).includes(i)?'checked':''}>${d}</label>`).join('')}</div>
        <div class="row3"><div class="field"><label class="f">Class starts</label><input type="time" data-st value="${esc(sc.start||'')}"></div><div class="field"><label class="f">Class ends</label><input type="time" data-en value="${esc(sc.end||'')}"></div><div class="field"><label class="f">Late after (minutes)</label><input type="number" min="0" data-la value="${esc(sc.lateAfter??5)}"></div></div>
        ${(sc.dates||[]).length?`<p class="help">This roster uses ${sc.dates.length} specific class dates from your import. Pick days above to switch to a weekly schedule.</p>`:''}
        <div class="field"><label class="f">No-class days (optional)</label><input type="text" data-hol value="${esc((r.holidays||[]).join(', '))}" placeholder="2026-11-27, 2026-12-24"></div></div>
      <div class="panel"><h3>Welcome message</h3><p class="small muted">Students see this right after they sign, with their first name.</p>
        <div class="field"><label class="f">Everyday message</label><input type="text" data-w value="${esc(r.welcome||'')}" placeholder="${esc(RC.GENERIC)}"></div>
        <div class="field"><label class="f">Messages for specific days (one per line: date | message)</label><textarea data-msg style="min-height:110px;font-family:var(--mono);font-size:.84rem" placeholder="2026-11-20 | Today we dig into memory and how to study for the final.">${esc(Object.entries(r.messages||{}).sort().map(([k,v])=>k+' | '+v).join('\n'))}</textarea></div></div>
      <div class="panel"><label class="chk" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-open ${r.openSignin||!p.id?'checked':''} style="margin-top:4px"><span><b>Students can write in their own names</b><br><span class="small muted">Anyone not on the list types their name and signs. With no students below, this roster works as a sign-in sheet.</span></span></label></div>
      <div class="panel"><div class="panel-head"><h3>Students <span class="muted small" data-cnt></span></h3><div class="btn-row"><button class="btn xs line" data-fromclass>Add from portal class</button><button class="btn xs line" data-paste>Paste or upload a list</button></div></div>
        <div data-list></div>
        <div class="row" style="margin-top:12px;grid-template-columns:2fr 1fr auto"><input type="text" data-an placeholder="Student name"><input type="text" data-ai placeholder="Student ID (optional)"><button class="btn sm" data-add>Add</button></div>
        <p class="help">Click a student's picture to add a photo. Nicknames in quotes are used in the welcome: Madeline "Maddi" Rodriguez.</p></div>
      <div class="btn-row"><button class="btn gold" data-save>Save roster</button>${p.id?'<button class="btn danger" data-del style="margin-left:auto">Delete roster</button>':''}</div>
      <input type="file" accept="image/*" hidden data-photo>`;
    $$('.chips label.chip').forEach(l=>{const i=l.querySelector('input');i.onchange=()=>l.classList.toggle('on',i.checked);});
    let photoFor=null;
    const draw=()=>{$('[data-cnt]').textContent=`(${students.length})`;
      $('[data-list]').innerHTML=students.length?students.map((s,i)=>`<div class="rc-roster-row"><button class="btn ghost" style="padding:0;border:0" data-ph="${i}" title="Add photo">${RC.avatar(s)}</button><div class="grow"><b>${esc(s.name)}</b><div class="tiny muted">${esc(s.sid||'')}</div></div><button class="btn xs ghost" data-rm="${i}">Remove</button></div>`).join(''):'<p class="small muted">No students yet.</p>';
      $$('[data-rm]').forEach(b=>b.onclick=()=>{students.splice(+b.dataset.rm,1);draw();});
      $$('[data-ph]').forEach(b=>b.onclick=()=>{photoFor=+b.dataset.ph;$('[data-photo]').click();});};
    const addStudent=(name,sid)=>{name=String(name||'').trim();if(!name)return;sid=String(sid||'').trim();
      if(students.some(s=>(sid&&s.sid===sid)||(!sid&&s.name===name)))return;students.push({key:sid?('id'+sid.replace(/[^\w]/g,'')):('n'+UI.uid(8)),name,sid});};
    $('[data-photo]').onchange=async e=>{const f=e.target.files[0];if(!f||photoFor==null)return;students[photoFor].photo=await RC.photoFromFile(f);e.target.value='';draw();};
    $('[data-add]').onclick=()=>{addStudent($('[data-an]').value,$('[data-ai]').value);$('[data-an]').value='';$('[data-ai]').value='';$('[data-an]').focus();draw();};
    $('[data-fromclass]').onclick=async()=>{const cid=$('[data-c]').value||(classes[0]&&classes[0].id);if(!cid)return UI.toast('Create a portal class first');const d=await classData(cid,true);d.members.forEach(m=>addStudent(m.name.replace(/\s*\(sample\)$/,''),m.studentId||''));draw();UI.toast(`Added students from ${classes.find(c=>c.id===cid).name}`);};
    $('[data-paste]').onclick=()=>{const m=UI.modal(`<h3>Paste or upload a list</h3><p class="small muted">One student per line: name, then an optional ID, separated by a comma or tab. A CSV export from your LMS or a spreadsheet works too.</p><textarea style="min-height:200px" placeholder="Cortney Brown, 2012456074&#10;Madeline &quot;Maddi&quot; Rodriguez, 2607027726"></textarea><div class="btn-row" style="margin-top:10px"><input type="file" accept=".csv,.txt" data-f><button class="btn" data-ok>Add students</button></div>`);
      m.querySelector('[data-f]').onchange=async e=>{m.querySelector('textarea').value=await e.target.files[0].text();};
      m.querySelector('[data-ok]').onclick=()=>{const before=students.length;
        m.querySelector('textarea').value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).forEach(l=>{const parts=l.split(/\t|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.trim().replace(/^"(.*)"$/,'$1'));
          if(/^(name|student|last name)/i.test(parts[0]))return; let name=parts[0],id=parts[1]||'';
          if(parts.length>=3&&!/\d/.test(parts[1])){name=parts[1]+' '+parts[0];id=parts[2]||'';}
          addStudent(name,/\d/.test(id)?id:'');});
        m.close();draw();UI.toast(`${students.length-before} students added`);};};
    draw();
    $('[data-save]').onclick=async()=>{
      const name=$('[data-n]').value.trim(); if(!name) return UI.toast('Name the roster');
      const days=$$('.chips input:checked').map(i=>+i.value);
      const messages={};$('[data-msg]').value.split(/\r?\n/).forEach(l=>{const m=l.match(/^\s*(\d{4}-\d{2}-\d{2})\s*\|\s*(.+)$/);if(m)messages[m[1]]=m[2].trim();});
      const doc={ownerUid:me.uid,name,classId:$('[data-c]').value,students,welcome:$('[data-w]').value.trim(),messages,
        holidays:$('[data-hol]').value.split(/[,\s]+/).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)),
        schedule:{days,start:$('[data-st]').value,end:$('[data-en]').value,lateAfter:Number($('[data-la]').value)||0,dates:days.length?[]:((r.schedule||{}).dates||[])},
        openSignin:$('[data-open]').checked,publicKey:r.publicKey||UI.uid(12),updatedAt:Date.now()};
      if(p.id) await DB.set('hubRoll/'+p.id,{...doc,createdAt:r.createdAt||Date.now()}); else await DB.add('hubRoll',{...doc,createdAt:Date.now()});
      UI.toast('Roster saved'); go('rollcall');
    };
    const del=$('[data-del]'); if(del) del.onclick=async()=>{if(!await UI.confirmBox('Delete this roster? Past reports stay available until you delete them.','Delete'))return;await DB.del('hubRoll/'+p.id);go('rollcall');};
  }

  /* Import from an existing RollCall file (semesters, rosters, photos, schedule, welcome messages) */
  function importRoll(){
    const m=UI.modal(`<h2>Import a roster</h2>
      <div class="list"><div class="item"><div class="grow"><b>From a RollCall file</b><div class="meta">Upload the index.html of your current RollCall app. Every class comes in with its roster, photos, dates, times, and welcome messages.</div></div><label class="btn sm">Choose file<input type="file" accept=".html,.htm" hidden data-rc></label></div>
      <div class="item"><div class="grow"><b>From a spreadsheet or list</b><div class="meta">Start a new roster and use "Paste or upload a list."</div></div><button class="btn sm line" data-sheet>New roster</button></div></div>`);
    m.querySelector('[data-sheet]').onclick=()=>{m.close();go('rolledit');};
    m.querySelector('[data-rc]').onchange=async e=>{
      const f=e.target.files[0]; if(!f) return; UI.toast('Reading '+f.name+'…',8000);
      try{
        const txt=await f.text();
        const grab=(name,open,close)=>{const i=txt.indexOf('const '+name+' = '+open);if(i<0)return null;let depth=0,j=txt.indexOf(open,i);for(let k=j;k<txt.length;k++){const ch=txt[k];if(ch==='"'||ch==="'"){const q=ch;k++;while(k<txt.length&&txt[k]!==q){if(txt[k]==='\\')k++;k++;}continue;}if(ch===open)depth++;else if(ch===close){depth--;if(!depth)return txt.slice(j,k+1);}}return null;};
        const semTxt=grab('SEMESTERS','[',']'); if(!semTxt) throw new Error('No class list found in that file');
        if(/<script|fetch\(|document\.|window\.|=>|function\s*\(/.test(semTxt.replace(/roster\(/g,''))) throw new Error('That file does not look like a RollCall roster');
        const sems=Function('roster','return '+semTxt)(list=>list.map(([name,id])=>({name,id})));
        const photosTxt=grab('PHOTOS','{','}'); const photos=photosTxt?JSON.parse(photosTxt.replace(/,\s*}$/,'}')):{};
        const msgTxt=grab('SCHEDULE_MESSAGES','{','}'); let msgs={}; try{ if(msgTxt&&!/<script|fetch\(|=>|function\s*\(/.test(msgTxt)) msgs=Function('return '+msgTxt)(); }catch(_){}
        const shrink=src=>new Promise(res=>{if(!src)return res('');const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=160;const s=Math.min(img.width,img.height);c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,160,160);res(c.toDataURL('image/jpeg',0.8));};img.onerror=()=>res('');img.src=src;});
        let n=0;
        for(const sem of sems){
          const students=[]; for(const st of sem.roster||[]) students.push({key:'id'+String(st.id).replace(/[^\w]/g,''),name:st.name,sid:String(st.id),photo:await shrink(photos[st.id])});
          await DB.add('hubRoll',{ownerUid:me.uid,name:[sem.code,sem.title].filter(Boolean).join(' '),classId:'',students,welcome:'',messages:msgs[sem.id]||{},holidays:sem.holidays||[],
            schedule:{days:[],dates:sem.dates||[],start:sem.startTime||'',end:sem.endTime||'',lateAfter:5},publicKey:UI.uid(12),createdAt:Date.now(),room:sem.room||''});
          n++;
        }
        m.close(); UI.toast(`Imported ${n} roster${n===1?'':'s'}`,4000); rollcall();
      }catch(err){ UI.toast('Import failed: '+(err.message||err),6000); }
    };
  }

  /* ---------- Attendance PDFs ---------- */
  let jsPDFp=null;
  const loadPDF=()=>jsPDFp||(jsPDFp=new Promise((res,rej)=>{if(window.jspdf)return res(window.jspdf.jsPDF);
    const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    sc.onload=()=>window.jspdf?res(window.jspdf.jsPDF):rej(new Error('PDF tool did not load'));sc.onerror=()=>{jsPDFp=null;rej(new Error('PDF tool did not load. Check your connection.'));};document.head.appendChild(sc);}));
  const INK=[21,31,44], GOLD=[224,180,76], GREY=[110,118,128], RULE=[221,221,221];
  function pdfHeader(doc,title,sub,W){
    doc.setFillColor(...INK);doc.rect(0,0,W,6,'F');
    doc.setFont('times','bold');doc.setFontSize(20);doc.setTextColor(...INK);
    const t=doc.splitTextToSize(title,W-96);doc.text(t,48,54);
    let y=54+t.length*22;
    doc.setFont('helvetica','normal');doc.setFontSize(10.5);doc.setTextColor(...GREY);doc.text(sub,48,y);
    return y+12;
  }
  function pdfFooter(doc,W,H){
    const n=doc.getNumberOfPages();
    for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...GREY);
      doc.text(`Call the Roll · Ate Your Homework · ${me.name||''}`.replace(/ · $/,''),48,H-28);doc.text(`Page ${i} of ${n}`,W-48,H-28,{align:'right'});}
  }
  async function dayPDF(r,s,people,ins,sigs,status){
    const J=await loadPDF();const doc=new J({unit:'pt',format:'letter'});const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight();
    let y=pdfHeader(doc,r.name,`Attendance report · ${RC.fmtLongDate(s.date)}`,W);
    const counts={P:0,L:0,E:0,A:0};people.forEach(st=>counts[status(st)[0]]++);
    const hasRoster=(s.students||[]).length>0;
    const stats=hasRoster?[[counts.P,'present'],[counts.L,'late'],[counts.E,'excused'],[counts.A,'absent']]:[[people.length,'signed in'],[counts.L,'late']];
    y+=14;let x=48;
    stats.forEach(([n,l])=>{doc.setFont('times','bold');doc.setFontSize(18);doc.setTextColor(...INK);doc.text(String(n),x,y+14);
      const nw=doc.getTextWidth(String(n));doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(...GREY);doc.text(l,x+nw+5,y+14);x+=nw+5+doc.getTextWidth(l)+26;});
    y+=34;
    const cols=[{h:'#',x:48,w:24},{h:'Name',x:72,w:200},{h:'Status',x:276,w:96},{h:'Signed',x:374,w:70},{h:'Signature',x:446,w:118}];
    const headRow=()=>{doc.setFillColor(...INK);doc.rect(48,y,W-96,22,'F');doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.setTextColor(255,255,255);
      cols.forEach(c=>doc.text(c.h,c.x+4,y+15));y+=22;};
    headRow();
    const RH=34;
    people.forEach((st,i)=>{
      if(y+RH>H-56){doc.addPage();y=48;headRow();}
      if(i%2){doc.setFillColor(248,246,240);doc.rect(48,y,W-96,RH,'F');}
      const [c,l]=status(st);const rec=ins[st.key];
      doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(...GREY);doc.text(String(i+1),cols[0].x+4,y+21);
      doc.setTextColor(...INK);doc.setFont('helvetica','bold');
      const nm=doc.splitTextToSize(RC.plainName(st.name),cols[1].w-8)[0];doc.text(nm,cols[1].x+4,y+(st.writeIn&&hasRoster?17:21));
      if(st.writeIn&&hasRoster){doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...GREY);doc.text('wrote in name',cols[1].x+4,y+28);}
      doc.setFont('helvetica','normal');doc.setFontSize(10);
      doc.setTextColor(...(c==='A'?[176,58,46]:c==='L'?[176,120,20]:c==='E'?GREY:[34,120,80]));doc.text(l,cols[2].x+4,y+21);
      doc.setTextColor(...INK);doc.text(rec?RC.fmtTime(rec.time):'',cols[3].x+4,y+21);
      const sg=sigs[st.key];if(sg){try{doc.addImage(sg,'JPEG',cols[4].x+4,y+3,Math.min(110,(RH-6)*3.6),RH-6);}catch(e){}}
      doc.setDrawColor(...RULE);doc.line(48,y+RH,W-48,y+RH);y+=RH;
    });
    if(!people.length){doc.setFont('helvetica','normal');doc.setFontSize(11);doc.setTextColor(...GREY);doc.text('No one signed in.',52,y+22);}
    pdfFooter(doc,W,H);return doc;
  }
  async function gridPDF(r,cols,people,code){
    const J=await loadPDF();const doc=new J({unit:'pt',format:'letter',orientation:'landscape'});const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight();
    const per=16;const chunks=[];for(let i=0;i<Math.max(1,cols.length);i+=per)chunks.push(cols.slice(i,i+per));
    chunks.forEach((ch,ci)=>{
      if(ci)doc.addPage();
      let y=pdfHeader(doc,r.name+': attendance',`${cols.length} class date${cols.length===1?'':'s'}${chunks.length>1?` · dates ${ci*per+1} to ${ci*per+ch.length}`:''} · P present, L late, E excused, A absent`,W);
      y+=14;const nameW=190,pctW=54,cw=Math.min(36,(W-96-nameW-pctW)/Math.max(1,ch.length));
      const headRow=()=>{doc.setFillColor(...INK);doc.rect(48,y,W-96,22,'F');doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(255,255,255);
        doc.text('Name',52,y+15);doc.text('Present',48+nameW+4,y+15);ch.forEach((s,i)=>doc.text(s.date.slice(5),48+nameW+pctW+i*cw+cw/2,y+15,{align:'center'}));y+=22;};
      headRow();
      people.forEach((st,i)=>{
        if(y+20>H-56){doc.addPage();y=48;headRow();}
        if(i%2){doc.setFillColor(248,246,240);doc.rect(48,y,W-96,20,'F');}
        const pr=cols.filter(s=>['P','L','E'].includes(code(s,st))).length;
        doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.setTextColor(...INK);doc.text(doc.splitTextToSize(RC.plainName(st.name),nameW-10)[0],52,y+14);
        doc.setFont('helvetica','normal');doc.text(Math.round(pr/Math.max(1,cols.length)*100)+'%',48+nameW+4,y+14);
        ch.forEach((s,j)=>{const c=code(s,st);doc.setTextColor(...(c==='A'?[176,58,46]:c==='L'?[176,120,20]:c==='E'?GREY:c==='-'?RULE:[34,120,80]));doc.text(c,48+nameW+pctW+j*cw+cw/2,y+14,{align:'center'});});
        doc.setDrawColor(...RULE);doc.line(48,y+20,W-48,y+20);y+=20;
      });
    });
    pdfFooter(doc,W,H);return doc;
  }
  const canSendFile=()=>{try{return !!(navigator.canShare&&navigator.canShare({files:[new File([''],'x.pdf',{type:'application/pdf'})]}));}catch(e){return false;}};
  async function deliverPDF(make,name,send,title){
    UI.toast('Making the PDF…',4000);
    try{
      const doc=await make();const blob=doc.output('blob');
      if(send&&canSendFile()){const file=new File([blob],name,{type:'application/pdf'});
        try{await navigator.share({files:[file],title,text:title});return;}catch(e){if(e&&e.name==='AbortError')return;}}
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);
      UI.toast(send?'PDF downloaded. Attach it to an email to send it.':'PDF downloaded',5000);
    }catch(err){UI.toast('Could not make the PDF: '+(err.message||err),6000);}
  }
  const pdfButtons=()=>`<button class="btn sm gold" data-pdf>Download PDF</button>${canSendFile()?'<button class="btn sm line" data-send>Send PDF</button>':''}`;

  async function rollReport(p){
    const r=await DB.get('hubRoll/'+p.id); if(!r) return go('rollcall'); r.id=p.id;
    const sessions=(await DB.list('hubRollSessions',{where:['ownerUid','==',me.uid]})).filter(s=>s.rollId===r.id).sort((a,b)=>b.startedAt-a.startedAt);
    if(p.s){
      const s=sessions.find(x=>x.id===p.s); if(!s) return go('rollreport',{id:r.id});
      const ins={}; (await RC.signins(s)).forEach(x=>ins[x.key]=x);
      const sigs={}; (await DB.list(`hubRollSessions/${s.id}/sigs`).catch(()=>[])).forEach(x=>sigs[x.id]=x.sig);
      const status=st=>{const x=ins[st.key];if(!x)return ['A','Absent'];if(x.status==='excused')return ['E','Excused'];return x.lateMinutes?['L',`Late (${x.lateMinutes}m)`]:['P','Present'];};
      const list=RC.sessionPeople(s,ins);
      const hasRoster=(s.students||[]).length>0;
      const fname=LMS.slug(r.name)+'-attendance-'+s.date+'.pdf';
      main().innerHTML=head(esc(r.name),RC.fmtLongDate(s.date)+(RC.isOpen(s)?' · <b style="color:var(--green)">open now</b>':''),`<a class="btn ghost" href="#/rollreport?id=${r.id}">All dates</a><button class="btn line sm" data-csv>Download CSV</button>${pdfButtons()}`)+
        (hasRoster?`<div class="statline"><span><b>${list.filter(st=>status(st)[0]==='P').length}</b>present</span><span><b>${list.filter(st=>status(st)[0]==='L').length}</b>late</span><span><b>${list.filter(st=>status(st)[0]==='E').length}</b>excused</span><span><b>${list.filter(st=>status(st)[0]==='A').length}</b>absent</span></div>`
          :`<div class="statline"><span><b>${list.length}</b>signed in</span><span><b>${list.filter(st=>status(st)[0]==='L').length}</b>late</span></div>`)+
        `<div class="t-wrap"><table class="t"><thead><tr><th>${hasRoster?'Student':'Name'}</th><th>Status</th><th>Signed</th><th>Signature</th><th></th></tr></thead><tbody>
        ${list.map(st=>{const [c,l]=status(st);const x=ins[st.key];return `<tr><td><div style="display:flex;gap:10px;align-items:center">${RC.avatar(st)}<div><b>${esc(RC.plainName(st.name))}</b>${st.writeIn&&hasRoster?'<div class="tiny muted">wrote in name</div>':''}</div></div></td><td class="att-${c}">${l}</td><td>${x?RC.fmtTime(x.time)+(x.manual?' (marked by teacher)':''):''}</td><td>${sigs[st.key]?`<img class="sig-thumb" src="${sigs[st.key]}" alt="Signature">`:''}</td>
          <td><div class="btn-row" style="flex-wrap:nowrap">${x?`<button class="btn xs ghost" data-clear="${st.key}">${st.writeIn?'Remove':'Clear'}</button>`:`<button class="btn xs line" data-mark="${st.key}|present">Present</button><button class="btn xs ghost" data-mark="${st.key}|excused">Excused</button>`}</div></td></tr>`;}).join('')||`<tr><td colspan="5" class="muted">No one has signed in yet.</td></tr>`}</tbody></table></div>
        <div class="panel" style="margin-top:18px"><h3>Add someone by hand</h3><p class="small muted">For someone who could not sign in on a device. They are marked present, with no signature.</p>
          <div class="row" style="grid-template-columns:2fr auto"><input type="text" data-hn placeholder="First and last name"><button class="btn sm" data-hadd>Add as present</button></div></div>`;
      $$('[data-mark]').forEach(b=>b.onclick=async()=>{const [k,st]=b.dataset.mark.split('|');const stu=list.find(x=>x.key===k);await DB.set(`hubRollSessions/${s.id}/signins/${k}`,{key:k,name:stu.name,time:Date.now(),lateMinutes:0,status:st,manual:true});rollReport(p);});
      $$('[data-clear]').forEach(b=>b.onclick=async()=>{if(!await UI.confirmBox('Clear this sign-in?','Clear'))return;await DB.del(`hubRollSessions/${s.id}/signins/${b.dataset.clear}`);await DB.del(`hubRollSessions/${s.id}/sigs/${b.dataset.clear}`).catch(()=>{});rollReport(p);});
      $('[data-hadd]').onclick=async()=>{const name=RC.plainName($('[data-hn]').value);if(!name)return UI.toast('Type a name');const k=RC.writeInKey(name);if(ins[k])return UI.toast(name+' is already on this report');
        await DB.set(`hubRollSessions/${s.id}/signins/${k}`,{key:k,name,writeIn:true,time:Date.now(),lateMinutes:0,status:'present',manual:true});rollReport(p);};
      $('[data-csv]').onclick=()=>UI.download(LMS.slug(r.name)+'-'+s.date+'.csv',UI.csv([['Name','Student ID','Status','Signed at','Minutes late','Wrote in name'],...list.map(st=>{const x=ins[st.key];const rs=(r.students||[]).find(y=>y.key===st.key)||{};return [RC.plainName(st.name),rs.sid||'',status(st)[1],x?new Date(x.time).toLocaleTimeString():'',x?x.lateMinutes||0:'',st.writeIn?'yes':''];})]));
      const mk=()=>dayPDF(r,s,list,ins,sigs,status);
      $('[data-pdf]').onclick=()=>deliverPDF(mk,fname,false);
      const sd=$('[data-send]'); if(sd) sd.onclick=()=>deliverPDF(mk,fname,true,`${r.name} attendance, ${RC.fmtLongDate(s.date)}`);
      return;
    }
    const insBy={}; for(const s of sessions){insBy[s.id]={};(await RC.signins(s)).forEach(x=>insBy[s.id][x.key]=x);}
    const cols=[...sessions].reverse();
    const code=(s,st)=>{const x=insBy[s.id][st.key];if(!x)return st.writeIn?'-':'A';if(x.status==='excused')return 'E';return x.lateMinutes?'L':'P';};
    const seen=new Set((r.students||[]).map(x=>x.key));
    const students=[...(r.students||[]).map(x=>({...x}))];
    cols.forEach(s=>Object.values(insBy[s.id]).forEach(x=>{if(!seen.has(x.key)){seen.add(x.key);students.push({key:x.key,name:x.name,writeIn:true});}}));
    students.sort(RC.byLast);
    const fname=LMS.slug(r.name)+'-attendance.pdf';
    main().innerHTML=head(esc(r.name)+': attendance','P present · L late · E excused · A absent'+(students.some(x=>x.writeIn)?' · a dash means they did not sign in that day':''),`<a class="btn ghost" href="#/rollcall">Back</a>${sessions.length?'<button class="btn sm line" data-csv>Download CSV</button>'+pdfButtons():''}`)+
      (sessions.length?`<div class="t-wrap"><table class="t"><thead><tr><th>Name</th><th>Present</th>${cols.map(s=>`<th><a href="#/rollreport?id=${r.id}&s=${s.id}">${s.date.slice(5)}</a></th>`).join('')}</tr></thead><tbody>
        ${students.map(st=>{const pr=cols.filter(s=>['P','L','E'].includes(code(s,st))).length;return `<tr><td><b>${esc(RC.plainName(st.name))}</b></td><td>${Math.round(pr/Math.max(1,cols.length)*100)}%</td>${cols.map(s=>{const c=code(s,st);return `<td class="att-${c==='-'?'A':c}">${c}</td>`;}).join('')}</tr>`;}).join('')}</tbody></table></div>`:
      '<div class="empty"><b>No roll calls yet</b>Start today’s roll from Call the Roll and the reports build themselves.</div>');
    const cv=$('[data-csv]'); if(cv) cv.onclick=()=>UI.download(LMS.slug(r.name)+'-attendance.csv',UI.csv([['Name','Student ID','Attendance %',...cols.map(s=>s.date)],...students.map(st=>{const pr=cols.filter(s=>['P','L','E'].includes(code(s,st))).length;return [RC.plainName(st.name),st.sid||'',Math.round(pr/Math.max(1,cols.length)*100)+'%',...cols.map(s=>code(s,st))];})]));
    const mk=()=>gridPDF(r,cols,students,code);
    const pd=$('[data-pdf]'); if(pd) pd.onclick=()=>deliverPDF(mk,fname,false);
    const sd=$('[data-send]'); if(sd) sd.onclick=()=>deliverPDF(mk,fname,true,`${r.name} attendance`);
  }

  /* ---------------- SETTINGS ---------------- */
  async function settings(){
    const pr=me.profile||{};
    main().innerHTML=head('Settings')+`<div class="panel" style="max-width:720px">
      <div class="row"><div class="field"><label class="f">Name students see</label><input type="text" data-n value="${esc(me.name)}"></div><div class="field"><label class="f">School or program</label><input type="text" data-s value="${esc(pr.school||'')}"></div></div>
      <div class="row"><div class="field"><label class="f">Grades you teach</label><input type="text" data-g value="${esc(pr.grades||'')}" placeholder="9–12, college"></div><div class="field"><label class="f">Subjects</label><input type="text" data-sub value="${esc(pr.subjects||'')}"></div></div>
      <div class="btn-row"><button class="btn" data-save>Save</button><button class="btn line" data-exp>Download my data</button></div></div>
      <div class="panel" style="max-width:720px"><h3>Where your data lives</h3><p class="small muted">${DB.mode==='demo'?'Demo mode: everything is saved in this browser only. Clearing browser data erases it. Connect Firebase in /courses/assets/ayh-config.js to use the hub with real students.':'Your classes are stored in the Ate Your Homework database. Only you and your students can see your classes.'}</p></div>`;
    $('[data-save]').onclick=async()=>{me.name=$('[data-n]').value.trim()||me.name;await DB.saveProfile({school:$('[data-s]').value.trim(),grades:$('[data-g]').value.trim(),subjects:$('[data-sub]').value.trim()});drawSide();UI.toast('Saved');};
    $('[data-exp]').onclick=async()=>{const data=await allData(true);UI.download('ayh-teacher-data.json',JSON.stringify({teacher:{name:me.name,email:me.email},classes:data},null,2),'application/json');};
    const dp=document.createElement('div'); dp.className='panel'; dp.style.maxWidth='720px';
    dp.innerHTML=`<h3>Delete account</h3><p class="small muted">Erase your classes, roll calls, library and sign-in for good. Download your data first if you want a copy.</p><button class="btn line" data-del>Delete my account</button>`;
    main().appendChild(dp);
    dp.querySelector('[data-del]').onclick=async()=>{ if(await UI.deleteAccountFlow(true)){ location.hash=''; location.reload(); } };
  }

  const VIEWS={connected,packs,rollcall,rolledit:rollEdit,rollreport:rollReport,retroparty,home,classes:classesView,class:classView,assignments,builder,grading,gradebook,discussions,worksheets,store,library,research,slidepulse,snapgap,kneebone,calcupix,besharp,chordflash,notehop,practiced,notekin,biblioteca,recaps,settings};
  document.addEventListener('DOMContentLoaded',()=>{
    const st=$('.side-toggle'); if(st) st.onclick=()=>$('#side').classList.toggle('open');
    boot();
  });
})();
