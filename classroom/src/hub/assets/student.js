/* Ate Your Homework: Student Portal */
(function(){
  const H=window.AYH_HUB, L=H.links, esc=UI.esc, $=UI.$, $$=UI.$$;
  if(!L.sierraTest) L.sierraTest='/sierratest/';
  const T=Assign.TYPES;
  let me=null, classes=[];
  const main=()=>$('#main');
  const goHash=h=>{ if(location.hash===h) route(); else location.hash=h; };
  const qp=new URLSearchParams(location.search);

  async function boot(){
    try{ await DB.init({role:'student'}); }catch(e){ main().innerHTML=`<div class="empty"><b>Could not connect</b>${esc(e.message)}</div>`; return; }
    if(DB.mode==='demo') $('#demo-bar').hidden=false;
    if(!DB.user||!DB.user.name) return joinScreen(qp.get('code')||'');
    me=DB.user;
    const code=(qp.get('code')||'').toUpperCase();
    if(code){ await loadClasses(); if(!classes.find(c=>c.code===code)) await join(code); history.replaceState(null,'',location.pathname+location.hash); }
    await start();
  }

  /* ---------- join / sign in ---------- */
  function joinScreen(code){
    $('#side').hidden=true; $('.app-shell').style.gridTemplateColumns='1fr';
    const fire=DB.mode==='firebase';
    main().innerHTML=`<div class="signin">
      <div class="side-photo"><img src="${UI.IMG}college-class.jpg" alt="Students working in a classroom"><div class="cap"><h2>Your classroom, online.</h2><p>Assignments, discussions, grades, and study games in one place.</p></div></div>
      <div class="form"><div>
      <span class="eyebrow">Student Portal</span><h1 style="font-size:2rem;margin-bottom:6px">Join your class</h1><p class="muted" style="margin-bottom:20px">Your teacher gave you a 6-letter code.</p>
      <div>
        ${fire?`<button class="btn" style="width:100%" data-g>Continue with Google</button><button class="btn" style="width:100%;margin-top:10px;background:#000;border-color:#000;color:#fff" data-ga>Continue with Apple</button><p class="help center" style="margin:8px 0 0">Your classes and work follow you to any device. Add your class code below first if you have one.</p><div class="center small muted" style="margin:16px 0 12px">or join with just a code</div>`:''}
        <div class="field"><label class="f">Class code</label><input type="text" data-c value="${esc(code)}" placeholder="ABC123" style="text-transform:uppercase;font-family:var(--mono);letter-spacing:.15em;font-size:1.2rem"></div>
        <div class="field"><label class="f">Your name (first and last)</label><input type="text" data-n autocomplete="name"></div>
        <div class="field"><label class="f">School email <span class="muted" style="font-weight:400">(optional)</span></label><input type="email" data-e></div>
        <div class="field"><label class="f">Student ID or LMS username <span class="muted" style="font-weight:400">(optional, helps your teacher's gradebook)</span></label><input type="text" data-i></div>
        <button class="btn gold" style="width:100%" data-go>Join class</button>
        <p class="help center" style="margin-top:14px">${fire?'Joining with just a code keeps you signed in on this device only. You can connect Google later in Settings.':'Demo mode: your work is saved in this browser.'}</p>
        <p class="small muted center" style="margin-top:16px">Teacher? <a href="/teachers/hub/">Go to the Teacher Portal</a></p>
      </div></div></div></div>`;
    const v=s=>(main().querySelector(s)||{}).value?.trim()||'';
    const after=async()=>{me=DB.user;$('#side').hidden=false;$('.app-shell').style.gridTemplateColumns='';const c=v('[data-c]').toUpperCase();if(c){const ok=await join(c);if(!ok)return;}history.replaceState(null,'',location.pathname+location.hash);await start();};
    main().querySelector('[data-go]').onclick=async()=>{
      const name=v('[data-n]'); if(!name) return UI.toast('Add your name');
      const c=v('[data-c]').toUpperCase(); if(!c) return UI.toast('Add the class code');
      const found=await DB.get('codes/'+c).catch(()=>null);
      if(DB.mode==='demo'&&!found) return UI.toast('No class has that code. Check with your teacher.',4000);
      try{ await DB.studentSignIn(name,v('[data-e]'),v('[data-i]')); }catch(e){ return UI.toast(e.message,5000); }
      after();
    };
    const ga=main().querySelector('[data-ga]'); if(ga) ga.onclick=()=>DB.apple().then(async()=>{if(!DB.user.profile.studentId&&v('[data-i]'))await DB.saveProfile({studentId:v('[data-i]')});after();}).catch(e=>UI.toast(e.message,5000));
    const g=main().querySelector('[data-g]'); if(g) g.onclick=()=>DB.google().then(async()=>{if(!DB.user.profile.studentId&&v('[data-i]'))await DB.saveProfile({studentId:v('[data-i]')});after();}).catch(e=>UI.toast(e.message,5000));
  }
  async function join(code){
    const found=await DB.get('codes/'+code).catch(()=>null);
    if(!found){UI.toast('No class has that code. Check with your teacher.',4000);return false;}
    const prof=me.profile||{};
    await DB.set(`hubClasses/${found.classId}/members/${me.uid}`,{name:me.name,email:me.email||'',studentId:prof.studentId||'',joinedAt:Date.now()});
    const ids=[...new Set([...(prof.classIds||[]),found.classId])];
    await DB.saveProfile({classIds:ids});
    UI.toast('You joined '+found.name);
    return true;
  }
  async function quickJoin(code){
    code=code.toUpperCase(); history.replaceState(null,'',location.pathname+location.hash);
    if(classes.find(c=>c.code===code)) return;
    if(await join(code)){await loadClasses();drawSide();route();}
  }

  async function start(){ await loadClasses(); drawSide(); window.addEventListener('hashchange',route); route(); }
  async function loadClasses(){
    const prof=(await DB.get('hubStudents/'+me.uid))||{}; me.profile=prof;
    classes=[];
    for(const id of prof.classIds||[]){ const c=await DB.get('hubClasses/'+id).catch(()=>null); if(c) classes.push(c); }
  }
  async function myWork(){
    const out=[];
    for(const c of classes){
      const [asg,subs,ann]=await Promise.all([DB.list(`hubClasses/${c.id}/assignments`),DB.list(`hubClasses/${c.id}/submissions`,{where:['uid','==',me.uid]}),DB.list(`hubClasses/${c.id}/announcements`)]);
      asg.forEach(a=>out.push({...a,c,sub:subs.find(s=>s.aid===a.id)}));
      c._ann=ann;
    }
    return out;
  }
  const isDone=a=>!!(a.sub&&(['discussion','vdiscussion'].includes(a.type)?a.sub.complete:true));
  const dueTag=a=>{if(!a.due) return '<span class="due muted">No due date</span>';const late=!isDone(a)&&Date.now()>a.due;return `<span class="due ${late?'late':''}">${late?'Late · was due ':'Due '}${UI.fmtDate(a.due)}</span>`;};

  /* ---------- sidebar ---------- */
  let bar=null;
  function drawSide(){
    bar=UI.subbar({role:'Student Portal',items:[
      {k:'home',label:'Home'},{k:'todo',label:'Classwork',badge:true},{k:'turnin',label:'Turn in work'},{k:'discussions',label:'Discussions'},{k:'grades',label:'Grades'},
      {label:'Learn',menu:[{k:'courses',label:'Courses and study guides',icon:'book'},{k:'games',label:'Study games',sub:'Retro Review',icon:'game'},{href:'/notekin/',label:'Notekin',sub:'Make flashcards and play Dig-A-Match',icon:'cards'},{k:'bookcases',label:'Class libraries',sub:'Your teachers\' bookcases',icon:'book'},{k:'testprep',label:'Test prep',icon:'target'}]},
      {label:'Live',menu:[{href:'/rollcall/',label:'Sign in to class',sub:'Call the Roll',icon:'check'},{k:'live',label:'Join a Slide Pulse',sub:'Answer along with the lesson',icon:'present'},{k:'snapgap',label:'KeepMe',sub:'Your creature',icon:'leaf'}]},
      {label:(me.name||'Account').split(' ')[0],menu:[{k:'classes',label:'My classes',icon:'users'},{k:'saved',label:'Saved',icon:'folder'},{k:'settings',label:'Settings',icon:'sliders'},{href:'#signout',label:'Sign out',icon:'logout'}]}
    ]});
    badge();
  }
  function badge(){ myWork().then(w=>{if(bar)bar.badge('todo',w.filter(a=>!isDone(a)).length);}); }
  function route(){
    const h=location.hash.replace(/^#\/?/,''); const [v,qs]=h.split('?'); const p=Object.fromEntries(new URLSearchParams(qs||''));
    const view=VIEWS[v]?v:'home';
    if(v==='signout'){(async()=>{if(!await UI.confirmBox(DB.mode==='firebase'&&me.anonymous?'Sign out? You joined with a code, so you will need the code again to get back in.':'Sign out?','Sign out'))return location.hash='#/home';await DB.signOut();location.hash='';location.reload();})();return;}
    if(bar) bar.mark(view==='a'?'todo':view);
    main().innerHTML='<div class="muted">Loading…</div>'; window.scrollTo(0,0); badge();
    VIEWS[view](p).catch(e=>{console.error(e);main().innerHTML=`<div class="empty"><b>Something went wrong</b>${esc(e.message||e)}</div>`;});
  }
  const head=(t,s,a='')=>`<div class="page-head"><div><h1>${t}</h1>${s?`<p>${s}</p>`:''}</div><div class="btn-row">${a}</div></div>`;
  const card=a=>`<a class="item click" href="#/a?cid=${a.c.id}&aid=${a.id}" style="color:inherit;text-decoration:none"><span class="lead-ic">${T[a.type].e}</span><div class="grow"><b>${esc(a.title)}</b><div class="meta">${T[a.type].name} · ${esc(a.c.name)}</div>${dueTag(a)}</div>${a.sub?(a.sub.status==='returned'?'<span class="tag green">Graded</span>':isDone(a)?'<span class="tag green">Turned in</span>':'<span class="tag gold">In progress</span>'):'<span class="tag">To do</span>'}</a>`;
  const noClass=()=>`<div class="empty"><b>Join a class to get started</b>Your teacher's 6-letter code brings in your assignments.<div style="margin-top:12px"><button class="btn gold" data-join>Join a class</button></div></div>`;
  const bindJoin=()=>$$('[data-join]').forEach(b=>b.onclick=joinModal);
  function joinModal(){const m=UI.modal(`<h3>Join another class</h3><div class="field"><input type="text" data-c placeholder="Class code" style="text-transform:uppercase;font-family:var(--mono);letter-spacing:.15em"></div><button class="btn gold" data-ok>Join</button>`);
    m.querySelector('[data-ok]').onclick=async()=>{const c=m.querySelector('[data-c]').value.trim().toUpperCase();if(!c)return;if(await join(c)){m.close();await loadClasses();drawSide();route();}};}

  /* ---------- views ---------- */
  async function home(){
    const work=await myWork();
    const todo=work.filter(a=>!isDone(a)).sort((a,b)=>(a.due||9e15)-(b.due||9e15));
    const ann=classes.flatMap(c=>(c._ann||[]).map(x=>({...x,c}))).sort((a,b)=>b.createdAt-a.createdAt).slice(0,5);
    const homeShelves=classes.flatMap(c=>(c._ann||[]).filter(x=>x.kind==='biblioteca'&&x.biblioteca).map(x=>({...x,c}))).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,2);
    main().innerHTML=UI.banner({title:`Hi, ${esc(me.name.split(' ')[0])}`,sub:todo.length?`You have ${todo.length} thing${todo.length===1?'':'s'} to do.`:classes.length?'You are all caught up. Nice work.':'Join a class to see your assignments.',img:'students-tablet.jpg',alt:'Two students studying with a tablet',
      actions:`<a class="btn sm gold" href="#/todo">Classwork</a><a class="btn sm line" href="#/turnin">Turn in work</a><button class="btn sm line" data-join>Join a class</button>`})+`
      ${classes.length?'':noClass()}
      <div class="grid g2">
        <div class="panel"><div class="panel-head"><h3>Up next</h3><a class="small" href="#/todo">All assignments →</a></div>${todo.length?`<div class="list">${todo.slice(0,6).map(card).join('')}</div>`:'<p class="small muted">Nothing due right now.</p>'}</div>
        <div class="panel"><div class="panel-head"><h3>From your teachers</h3></div>${ann.length?ann.map(a=>a.kind==='biblioteca'?`<div class="rs-item"><div><b>${esc((a.biblioteca||{}).title||'Class library')}</b> is on your class bookcase. <a href="#/bookcases">Browse the shelves</a></div><div class="tiny muted">${esc(a.c.name)} · ${UI.ago(a.updatedAt||a.createdAt)}</div></div>`:`<div class="rs-item"><div style="white-space:pre-wrap">${esc(a.text)}</div>${Attach.list(a.files||[],[a.url])}<div class="tiny muted">${esc(a.c.name)} · ${UI.ago(a.createdAt)}</div></div>`).join(''):'<p class="small muted">No announcements yet.</p>'}</div>
      </div>
      ${shelvesHTML(homeShelves,true)}
      <h3 style="margin:26px 0 12px">Your tools</h3>${toolsGrid()}`;
    bindShelves(homeShelves);
    bindJoin(); Attach.bind(main());
  }
  function toolsGrid(){
    return `<div class="grid g3">${[
      ['#/courses','book','Courses and study guides','Readings and study guides for every course.'],
      ['#/games','game','Study games','Retro Review rounds for your courses.'],
      ['#/live','present','Join a Slide Pulse','Type the code on your teacher’s screen.'],
      ['#/snapgap','leaf','KeepMe','Check on your creature.'],
      ['#/testprep','target','Test prep','KNAT prep, with more on the way.']].map(([u,e,t,d])=>`<a class="card" href="${u}" style="display:flex;gap:14px;align-items:flex-start"><div class="ico" style="margin:0;flex:none">${ICON(e)}</div><div><h3 style="margin:2px 0 4px">${t}</h3><p style="margin:0">${d}</p></div></a>`).join('')}
      <div class="card" style="display:flex;gap:14px;align-items:flex-start;background:var(--ink);color:#fff;border-color:var(--ink)"><div class="ico" style="margin:0;flex:none;background:var(--gold);border-color:var(--gold)">${ICON('upload')}</div><div><h3 style="margin:2px 0 4px;color:#fff">Turn in work</h3><p style="margin:0 0 10px;color:#C3CBD6">Upload files for an assignment.</p><a class="btn xs gold" href="#/turnin">Turn in</a></div></div></div>`;
  }
  async function todo(p){
    const f=p.f||'todo'; const work=await myWork();
    const list=work.filter(a=>f==='all'||(f==='todo'?!isDone(a):isDone(a))).sort((a,b)=>f==='todo'?(a.due||9e15)-(b.due||9e15):(b.createdAt-a.createdAt));
    main().innerHTML=UI.banner({title:'Classwork',sub:'Everything your teachers sent.',img:'laptop-pointing.jpg',slim:true})+`<div class="chips" style="margin-bottom:16px">${[['todo','To do'],['done','Turned in'],['all','All']].map(([k,n])=>`<button class="chip ${k===f?'on':''}" data-f="${k}">${n}</button>`).join('')}</div>`+
      (classes.length?(list.length?`<div class="list">${list.map(card).join('')}</div>`:`<div class="empty"><b>${f==='todo'?'All caught up':'Nothing here yet'}</b></div>`):noClass());
    $$('[data-f]').forEach(b=>b.onclick=()=>location.hash='#/todo?f='+b.dataset.f); bindJoin();
  }
  async function discussions(){
    const work=(await myWork()).filter(a=>['vdiscussion','discussion'].includes(a.type));
    main().innerHTML=head('Colloquy','Explain your thinking on camera, name your big ideas, and connect your video to your classmates\' on the map.')+(work.length?`<div class="list">${work.map(card).join('')}</div>`:`<div class="empty"><b>No discussions yet</b>When your teacher posts one, it shows up here.</div>`);
  }
  async function grades(){
    const work=await myWork();
    main().innerHTML=UI.banner({title:'Grades',sub:'Scores and comments from your teachers.',img:'books-stack.jpg',slim:true})+(classes.length?classes.map(c=>{const w=work.filter(a=>a.c.id===c.id);
      return `<div class="panel"><h3>${esc(c.name)}</h3>${w.length?`<div class="t-wrap"><table class="t"><thead><tr><th>Assignment</th><th>Status</th><th>Score</th><th>Feedback</th></tr></thead><tbody>${w.map(a=>{const s=a.sub;let sc='';if(s){if(s.score!=null)sc=`${s.score} / ${a.points}`;else if(s.auto&&!s.auto.pending&&(s.engine!=='sierratest'||s.released))sc=`${s.auto.percent}% (auto)`;}
        return `<tr><td><a href="#/a?cid=${c.id}&aid=${a.id}">${T[a.type].e} ${esc(a.title)}</a></td><td>${s?(s.status==='returned'?'Graded':'Turned in'):(a.due&&Date.now()>a.due?'<span style="color:var(--red)">Missing</span>':'To do')}</td><td>${sc}</td><td class="small">${esc(s&&s.feedback||'')}</td></tr>`;}).join('')}</tbody></table></div>`:'<p class="small muted">No assignments yet.</p>'}</div>`;}).join(''):noClass());
    bindJoin();
  }
  async function classesView(){
    main().innerHTML=head('My classes','',`<button class="btn gold" data-join>+ Join a class</button>`)+(classes.length?`<div class="grid g3">${classes.map(c=>`<div class="card"><div class="ico ink">${esc(UI.initials(c.name))}</div><h3>${esc(c.name)}</h3><p>${esc(c.ownerName||'')}${c.subject?' · '+esc(c.subject):''}</p>${(c.courseIds||[]).length?`<div class="btn-row">${UI.allCourses().filter(x=>c.courseIds.includes(x.id)).map(x=>`<a class="btn xs line" href="/courses/${x.id}/" target="_blank">${esc(x.name)}</a>`).join('')}</div>`:''}</div>`).join('')}</div>`:noClass());
    bindJoin();
  }
  /* ---------- learning resources ---------- */
  const myCourseIds=()=>[...new Set(classes.flatMap(c=>c.courseIds||[]))];
  async function saveItem(kind,title,url){
    const list=await DB.list(`hubStudents/${me.uid}/saved`);
    if(list.find(x=>x.url===url)) return UI.toast('Already saved');
    await DB.add(`hubStudents/${me.uid}/saved`,{kind,title,url,createdAt:Date.now()}); UI.toast('Saved');
  }
  const courseRow=x=>`<div class="item"><div class="grow"><b>${esc(x.name)}</b><div class="meta">${esc(x.group)}</div></div>
    <a class="btn xs" href="/courses/${x.id}/" target="_blank">Open course</a><a class="btn xs line" href="/courses/${x.id}/materials/study-guide.pdf" target="_blank">Study guide</a><a class="btn xs line" href="${L.retroReview}?course=${x.id}" target="_blank">Play</a><button class="btn xs ghost" data-savec="${x.id}">Save</button></div>`;
  function bindSaveCourse(){ $$('[data-savec]').forEach(b=>b.onclick=()=>{const x=UI.allCourses().find(c=>c.id===b.dataset.savec);saveItem('course',x.name,'/courses/'+x.id+'/');}); }
  async function courses(){
    const mine=myCourseIds(); const all=UI.allCourses();
    main().innerHTML=UI.banner({title:'Courses and study guides',sub:'Readings, practice questions, study guides, and a review game for every course.',img:'teacher-reading.jpg',slim:true})+
      (mine.length?`<div class="panel"><div class="panel-head"><h3>From your classes</h3></div><div class="list">${all.filter(x=>mine.includes(x.id)).map(courseRow).join('')}</div></div>`:'')+
      `<div class="panel"><div class="panel-head"><h3>All courses</h3><input type="text" data-s placeholder="Search courses" style="max-width:260px"></div><div data-l></div></div>`;
    const draw=()=>{const q=$('[data-s]').value.toLowerCase();
      $('[data-l]').innerHTML=UI.catalog().map(g=>{const cs=g.courses.filter(([,n])=>!q||n.toLowerCase().includes(q));return cs.length?`<h3 style="margin:16px 0 8px;font-size:.95rem;color:var(--grey)">${esc(g.title)}</h3><div class="list">${cs.map(([id,n])=>courseRow({id,name:n,group:g.title})).join('')}</div>`:'';}).join('')||'<p class="muted small">No courses match.</p>';
      bindSaveCourse();};
    $('[data-s]').oninput=draw; draw(); bindSaveCourse();
  }
  async function practice(p){
    const W=Worksheets; const grade=p.g||((me.profile||{}).practiceGrade)||'5';
    const stds=W.STANDARDS.filter(x=>x.grade===grade); const code=p.s&&W.byCode(p.s)?p.s:stds[0].code;
    const hist=(await DB.list(`hubStudents/${me.uid}/practice`).catch(()=>[])).sort((a,b)=>b.createdAt-a.createdAt).slice(0,6);
    main().innerHTML=head('Practice math','Pick a skill, fill in the page, and check your answers. Practice is just for you, so it never counts against your grade.')+`
      <div class="panel no-print"><div class="field"><label class="f">Grade</label><div class="chips">${W.GRADES.map(g=>`<button class="chip ${g===grade?'on':''}" data-g="${g}">${g==='HS'?'Algebra':g==='K'?'K':'Grade '+g}</button>`).join('')}</div></div>
        <div class="row"><div class="field"><label class="f">Skill</label><select data-s>${stds.map(x=>`<option value="${x.code}" ${x.code===code?'selected':''}>${esc(x.title)} (${x.code})</option>`).join('')}</select></div>
        <div class="field"><label class="f">Problems</label><select data-n>${[6,10,15,20].map(n=>`<option ${n===10?'selected':''}>${n}</option>`).join('')}</select></div></div></div>
      <div data-ws></div>
      ${hist.length?`<div class="panel no-print"><h3>Recent practice</h3>${hist.map(h=>`<div class="item" style="margin-bottom:8px"><div class="grow"><b>${esc(h.title)}</b><div class="meta">${UI.fmtDate(h.createdAt)}</div></div><span class="tag ${h.percent>=80?'green':h.percent>=60?'gold':'red'}">${h.percent}%</span></div>`).join('')}</div>`:''}`;
    $$('[data-g]').forEach(b=>b.onclick=()=>{DB.saveProfile({practiceGrade:b.dataset.g});location.hash='#/practice?g='+b.dataset.g;});
    $('[data-s]').onchange=e=>location.hash=`#/practice?g=${grade}&s=${e.target.value}`;
    const box=$('[data-ws]');
    const fresh=()=>{
      const ws=W.build({codes:[$('[data-s]').value],count:+$('[data-n]').value});
      box.innerHTML=`<div class="wb-bar no-print"><span class="small muted">Answers check when you press Check my answers.</span><div class="btn-row"><button class="btn sm line" data-pr>Print</button><button class="btn sm line" data-new>New set</button><button class="btn sm gold" data-ck>Check my answers</button></div></div>`+W.renderDigital(ws,{name:me.name});
      $('[data-new]',box).onclick=fresh; $('[data-pr]',box).onclick=()=>window.print();
      $('[data-ck]',box).onclick=async()=>{
        const answers=W.readDigital(box); const r=Assign.scoreWorksheet(ws,answers);
        box.querySelector('.sheet').outerHTML=W.renderDigital(ws,{answers,results:r.detail,locked:true,name:me.name,showKey:true});
        $('[data-ck]',box).outerHTML=`<span class="tag ${r.percent>=80?'green':'gold'}" style="font-size:.9rem;padding:6px 12px">${r.got} of ${r.max} right (${r.percent}%)</span>`;
        await DB.add(`hubStudents/${me.uid}/practice`,{title:ws.title,code:ws.codes[0],percent:r.percent,createdAt:Date.now()}).catch(()=>{});
      };
    };
    $('[data-n]').onchange=fresh; fresh();
  }
  /* Notekin opens a teacher's flashcard set from a share code in the address */
  function nkLink(a){ try{ const j=JSON.stringify({t:a.title,c:((a.data||{}).cards||[]).map(x=>[x.term,x.def])}); return '/notekin/#/shared/'+btoa(unescape(encodeURIComponent(j))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }catch(e){ return '/notekin/'; } }
  /* Bookcases your teachers share, drawn right in the portal. Books open their files in a new tab. */
  function shelvesHTML(list,onHome){
    if(!list.length||!window.Bookcase) return '';
    return list.map(a=>{ const b=a.biblioteca; return `<div class="bk-wrap" data-bk="${esc(a.c.id+'/'+a.id)}" style="margin-top:${onHome?26:0}px;margin-bottom:22px">
      <div class="panel-head" style="margin-bottom:10px"><h3 style="display:flex;align-items:center;gap:8px;margin:0"><img src="/courses/assets/img/icons/biblioteca.svg?v=3" alt="" style="width:24px;height:24px">${esc(b.title||'Class library')}</h3><span class="small muted">${esc(a.c.name)}${b.teacher?' · '+esc(b.teacher):''}</span></div>
      ${Bookcase.caseHTML(b,{foot:'Click a book to open it. Updated '+UI.fmtDay(a.updatedAt||a.createdAt)})}</div>`; }).join('');
  }
  function bindShelves(list){
    if(!window.Bookcase) return;
    list.forEach(a=>{ const el=main().querySelector(`[data-bk="${CSS.escape(a.c.id+'/'+a.id)}"]`); if(el) Bookcase.bindOpen(el,(a.biblioteca||{}).books||[]); });
  }
  async function bookcases(){
    const lists=await Promise.all(classes.map(c=>DB.list(`hubClasses/${c.id}/announcements`,{where:['kind','==','biblioteca']}).then(r=>r.map(x=>({...x,c}))).catch(()=>[])));
    const all=lists.flat().filter(a=>a.biblioteca).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
    main().innerHTML=UI.banner({title:'Class libraries',sub:'Bookcases your teachers share: readings, videos, slides, and handouts, shelf by shelf.',img:'books-stack.jpg',slim:true})+
      (all.length?shelvesHTML(all,false):`<div class="empty"><b>No class libraries yet</b>When a teacher shares a bookcase with your class, it shows up here.</div>`);
    bindShelves(all);
  }
  async function games(){
    const mine=myCourseIds(); const all=UI.allCourses();
    const cards=(await myWork()).filter(a=>a.type==='flashcards');
    main().innerHTML=UI.banner({title:'Study games',sub:'Retro Review turns every course into an arcade round. Quizzing yourself is one of the best ways to remember.',img:'classroom-hands-up.jpg',slim:true,actions:`<a class="btn sm gold" href="${L.retroReview}" target="_blank">Open Retro Review</a>`})+
      `<div class="panel"><div class="panel-head"><h3 style="display:flex;align-items:center;gap:8px"><img src="/courses/assets/img/icons/notekin.svg?v=3" alt="" style="width:26px;height:26px;flex:none">Notekin flashcards</h3><a class="btn sm line" href="/notekin/" target="_blank">Open Notekin</a></div><p class="small muted" style="margin-top:0">Turn your notes into flashcards, then play Flip, Quick Quiz, Match, Type It, or Dig-A-Match.</p>${cards.length?`<div class="list">${cards.map(a=>`<div class="item"><span class="lead-ic">${ICON('cards')}</span><div class="grow"><b>${esc(a.title)}</b><div class="meta">${esc(a.c.name)} · ${(a.data.cards||[]).length} cards from your teacher</div></div><a class="btn xs gold" href="${nkLink(a)}" target="_blank">Play in Notekin</a><a class="btn xs line" href="#/a?cid=${a.c.id}&aid=${a.id}">Open</a></div>`).join('')}</div>`:''}</div>`+
      `<div class="panel"><div class="panel-head"><h3>Play a course round</h3></div><div class="grid g3">${[...all.filter(x=>mine.includes(x.id)),...all.filter(x=>!mine.includes(x.id))].map(x=>`<a class="card" href="${L.retroReview}?course=${x.id}" target="_blank"><h3>${esc(x.name)}</h3><p style="margin:0">${mine.includes(x.id)?'From your class':esc(x.group)}</p></a>`).join('')}</div></div>`;
  }
  async function testprep(){
    main().innerHTML=UI.banner({title:'Test prep',sub:'Practice for the tests that open doors.',img:'professor-lecture.jpg',slim:true})+`<div class="grid g3">
      <a class="card" href="/test-prep/knat/" target="_blank"><div class="ico">${ICON('target')}</div><h3>KNAT Prep</h3><p>Reading, math, science, and more for the Kaplan Nursing Admission Test.</p></a>
      <div class="card"><div class="ico">${ICON('calendar')}</div><h3>SAT and ACT</h3><p>Coming soon. Until then, Algebra practice covers the core math.</p><a class="textlink" href="#/practice?g=HS">Practice algebra</a></div>
      <a class="card" href="${L.testPrep}" target="_blank"><div class="ico">${ICON('grid')}</div><h3>All test prep</h3><p>Everything we offer, in one place.</p></a></div>`;
  }
  async function live(){
    const lessons=(await myWork()).filter(a=>a.type==='live').sort((a,b)=>(a.due||0)-(b.due||0));
    main().innerHTML=UI.banner({title:'Join a Slide Pulse',sub:'When your teacher presents with Slide Pulse or runs Retro Party, you answer right here.',img:'audience-presentation.jpg',slim:true})+`
      <div class="panel" style="max-width:520px"><label class="f">Code on your teacher's screen</label><div class="btn-row" style="flex-wrap:nowrap"><input type="text" data-c placeholder="Code" style="text-transform:uppercase;font-family:var(--mono);letter-spacing:.15em;font-size:1.2rem"><button class="btn gold" data-go>Join</button></div></div>
      ${lessons.length?`<div class="panel"><h3>Scheduled by your teachers</h3><div class="list">${lessons.map(a=>`<a class="item click" style="color:inherit" href="#/a?cid=${a.c.id}&aid=${a.id}"><span class="lead-ic">${ICON('live')}</span><div class="grow"><b>${esc(a.title)}</b><div class="meta">${esc(a.c.name)}${a.due?' · '+UI.fmtDate(a.due):''}</div></div>${a.data.joinCode?`<span class="code">${esc(a.data.joinCode)}</span>`:''}</a>`).join('')}</div></div>`:''}`;
    $('[data-go]').onclick=()=>{const c=$('[data-c]').value.trim();window.open(L.slidePulseJoin+(c?'&code='+encodeURIComponent(c):''),'_blank');};
  }
  async function snapgap(){
    main().innerHTML=UI.banner({title:'KeepMe',sub:'Your creature stays healthy when you finish the activities your teacher sends.',img:'kids-backpacks.jpg',slim:true,actions:`<a class="btn sm gold" href="${L.snapGapStudent}" target="_blank">Open my creature</a>`})+`
      <div class="split" style="gap:32px"><div class="panel"><h3>How it works</h3><ol class="numbered" style="margin:0"><li><div><b>Pick and name your creature</b><span>An otter, frog, flamingo, or hummingbird.</span></div></li><li><div><b>Check in every day</b><span>Your teacher sends messages and short activities.</span></div></li><li><div><b>Keep it thriving all semester</b><span>Finished work keeps it healthy and happy.</span></div></li></ol></div>
      <div class="panel"><h3>Language practice</h3><p class="muted">Taking Spanish or Chinese? KeepMe has daily conjugation and vocabulary drills built in.</p></div></div>`;
  }
  async function saved(){
    const items=(await DB.list(`hubStudents/${me.uid}/saved`)).sort((a,b)=>b.createdAt-a.createdAt);
    main().innerHTML=head('Saved','Courses and links you want to come back to.',`<button class="btn line" data-add>Save a link</button>`)+
      (items.length?`<div class="list">${items.map(i=>`<div class="item"><span class="lead-ic">${ICON(i.kind==='course'?'book':'link')}</span><div class="grow"><b>${esc(i.title)}</b><div class="meta">Saved ${UI.fmtDay(i.createdAt)}</div></div><a class="btn xs" href="${esc(i.url)}" target="_blank" rel="noopener">Open</a><button class="btn xs ghost" data-rm="${i.id}">Remove</button></div>`).join('')}</div>`:'<div class="empty"><b>Nothing saved yet</b>Save courses from Courses and study guides, or add your own links.</div>');
    $$('[data-rm]').forEach(b=>b.onclick=async()=>{await DB.del(`hubStudents/${me.uid}/saved/${b.dataset.rm}`);saved();});
    $('[data-add]').onclick=()=>{const m=UI.modal(`<h3>Save a link</h3><div class="field"><label class="f">Title</label><input type="text" data-t></div><div class="field"><label class="f">URL</label><input type="url" data-u></div><button class="btn" data-ok>Save</button>`);
      m.querySelector('[data-ok]').onclick=async()=>{const u=m.querySelector('[data-u]').value.trim();if(!u)return;await saveItem('link',m.querySelector('[data-t]').value.trim()||u,u);m.close();saved();};};
  }
  async function explore(){
    main().innerHTML=head('Explore','A new thing to learn, every time you click.')+'<div data-ex></div>';
    Explore.mount($('[data-ex]'));
  }
  async function settings(){
    const pr=me.profile||{};
    main().innerHTML=head('Settings')+`<div class="panel" style="max-width:600px"><div class="field"><label class="f">Your name</label><input type="text" data-n value="${esc(me.name)}"></div><div class="field"><label class="f">Student ID or LMS username</label><input type="text" data-i value="${esc(pr.studentId||'')}"></div><button class="btn" data-s>Save</button></div>`+
      (DB.mode==='firebase'&&me.anonymous?`<div class="panel" style="max-width:600px"><h3 style="margin-top:0">Use your work on any device</h3><p class="small muted">Right now you are signed in on this device only. Connect your Google account to keep your classes, work, and grades when you switch computers or phones.</p><button class="btn gold" data-gl>Connect Google</button> <button class="btn" style="background:#000;border-color:#000;color:#fff" data-gla>Connect Apple</button></div>`:'');
    const gl=$('[data-gl]'); if(gl) gl.onclick=()=>DB.google().then(()=>{me=DB.user;UI.toast('Google account connected');settings();}).catch(e=>UI.toast(e.message,5000));
    const gla=$('[data-gla]'); if(gla) gla.onclick=()=>DB.apple().then(()=>{me=DB.user;UI.toast('Apple account connected');settings();}).catch(e=>UI.toast(e.message,5000));
    $('[data-s]').onclick=async()=>{me.name=$('[data-n]').value.trim()||me.name;const sid=$('[data-i]').value.trim();await DB.saveProfile({studentId:sid});for(const c of classes)await DB.update(`hubClasses/${c.id}/members/${me.uid}`,{name:me.name,studentId:sid});drawSide();UI.toast('Saved');};
    const dp=document.createElement('div'); dp.className='panel'; dp.style.maxWidth='600px';
    dp.innerHTML=`<h3 style="margin-top:0">Delete account</h3><p class="small muted">Leave your classes and erase the work you turned in, your saved items and your sign-in for good.</p><button class="btn line" data-del>Delete my account</button>`;
    main().appendChild(dp);
    dp.querySelector('[data-del]').onclick=async()=>{ if(await UI.deleteAccountFlow(false)){ location.hash=''; location.reload(); } };
  }

  function projectForm(s,d,returned){
    return `<div class="panel">${s?`<p class="small" style="margin-top:0"><span class="tag green">Turned in ${UI.fmtDate(s.submittedAt)}</span></p>`:''}
      ${d.allowFile!==false?`<div class="field"><label class="f">Files</label><div data-fp></div></div>`:''}
      ${d.allowLink!==false?`<div class="field"><label class="f">Link to your work</label><input type="url" data-l value="${esc(s&&s.link||'')}" placeholder="https://"></div>`:''}
      ${d.allowText!==false?`<div class="field"><label class="f">Written work or a note to your teacher</label><textarea data-w style="min-height:120px">${esc(s&&s.text||'')}</textarea></div>`:''}
      ${returned?'':`<button class="btn gold" data-go>${s?'Turn in again':'Turn in'}</button>`}</div>`;
  }
  /* Turn in work: one place to upload for any assignment that takes files */
  async function turnin(p){
    const work=(await myWork()).filter(a=>a.type==='project').sort((x,y)=>(isDone(x)-isDone(y))||((x.due||9e15)-(y.due||9e15)));
    main().innerHTML=UI.banner({title:'Turn in work',sub:'Choose the assignment, add your files, links, or writing, and turn it in.',img:'writing-notebook.jpg',slim:true})+
      (work.length?`<div class="panel"><div class="field"><label class="f">Assignment</label><select data-a>${work.map(a=>`<option value="${a.c.id}|${a.id}" ${p.aid===a.id?'selected':''}>${esc(a.title)} · ${esc(a.c.name)}${isDone(a)?' (turned in)':''}</option>`).join('')}</select></div><div data-form></div></div>`:
      `<div class="empty"><b>Nothing to upload right now</b>When a teacher posts an assignment that takes files, it shows up here.</div>`);
    if(!work.length) return;
    const draw=async()=>{const [cid,aid]=$('[data-a]').value.split('|');const a=work.find(x=>x.id===aid&&x.c.id===cid);const d=a.data||{};const s=a.sub;const returned=s&&s.status==='returned';
      const box=$('[data-form]');
      box.innerHTML=`${a.instructions?`<p class="small" style="white-space:pre-wrap">${esc(a.instructions)}</p>`:''}${Attach.list(d.files||[])}<div style="margin-top:14px"></div>`+projectForm(s,d,returned).replace('<div class="panel">','<div>');
      Attach.bind(box);
      const pk=d.allowFile!==false?Attach.picker($('[data-fp]',box),{files:(s&&s.files)||[],path:`hubFiles/${a.c.id}/${me.uid}`,label:'Add your files',hint:'Documents, slides, photos of your work'}):null;
      const g=$('[data-go]',box); if(g) g.onclick=async()=>{const files=pk?pk.get():[];const l=$('[data-l]',box)?.value.trim()||'';const w=$('[data-w]',box)?.value.trim()||'';
        if(!files.length&&!l&&!w) return UI.toast('Add a file, a link, or your written work');
        await submit(a.c,a,{files,link:l,text:w});UI.toast('Turned in');turnin({aid:a.id});};
    };
    $('[data-a]').onchange=draw; draw();
  }

  /* ---------- one assignment ---------- */
  async function submit(c,a,payload){
    const sid=Assign.subId(a.id,me.uid);
    const prev=await DB.get(`hubClasses/${c.id}/submissions/${sid}`);
    await DB.set(`hubClasses/${c.id}/submissions/${sid}`,{...(prev||{}),aid:a.id,uid:me.uid,name:me.name,status:'submitted',submittedAt:Date.now(),attempts:((prev&&prev.attempts)||0)+1,score:null,feedback:prev&&prev.feedback||'',...payload});
  }
  async function aView(p){
    const c=classes.find(x=>x.id===p.cid); if(!c) return location.hash='#/todo';
    const a=await DB.get(`hubClasses/${c.id}/assignments/${p.aid}`); if(!a) return location.hash='#/todo';
    a.id=p.aid;
    const s=await DB.get(`hubClasses/${c.id}/submissions/${Assign.subId(a.id,me.uid)}`);
    const d=a.data||{};
    const returned=s&&s.status==='returned';
    main().innerHTML=`<a href="#/todo" class="small">← Assignments</a>`+head(`${T[a.type].e} ${esc(a.title)}`,`${esc(c.name)} · ${T[a.type].name} · ${a.points} points`,'')+
      `<div style="margin:-12px 0 16px">${dueTag({...a,sub:s})}</div>`+
      (returned?`<div class="panel" style="border-color:var(--green);background:#F3FBF7"><b>Graded${s.score!=null?`: ${s.score} / ${a.points}`:''}</b>${s.feedback?`<p style="margin:6px 0 0;white-space:pre-wrap">${esc(s.feedback)}</p>`:''}</div>`:'')+
      (!['discussion','vdiscussion'].includes(a.type)&&(a.instructions||(d.files||[]).length)?`<div class="panel"><div style="white-space:pre-wrap">${esc(a.instructions||'')}</div>${Attach.list(d.files||[])}${a.rubric?`<p class="small muted" style="margin:10px 0 0"><b>Success criteria:</b> ${esc(a.rubric)}</p>`:''}${d.resource&&!['reading'].includes(a.type)?`<p style="margin:10px 0 0"><a href="${esc(d.resource)}" target="_blank" rel="noopener">Open the resource ↗</a></p>`:''}</div>`:'')+
      `<div data-body></div>`;
    const body=$('[data-body]'); Attach.bind(main());
    if(['discussion','vdiscussion'].includes(a.type)&&(d.files||[]).length) body.insertAdjacentHTML('beforebegin',`<div class="panel"><b class="small">Files from your teacher</b>${Attach.list(d.files)}</div>`), Attach.bind(main());
    const reload=()=>aView(p);
    const t=a.type;

    if(d.engine==='sierratest'){
      const back=`/students/hub/#/a?cid=${c.id}&aid=${a.id}`;
      const url=`${L.sierraTest}?code=${encodeURIComponent(d.sierraCode||'')}&hub=${encodeURIComponent(c.id+'.'+a.id)}&n=${encodeURIComponent(me.name||'')}&back=${encodeURIComponent(back)}`;
      const showSc=s&&s.auto&&!s.auto.pending&&s.released;
      body.innerHTML=`<div class="panel center" style="padding:32px"><img src="/courses/assets/img/icons/sierratest.svg?v=3" alt="" style="width:64px;height:64px;display:block;margin:0 auto">
        <h2 style="font-size:1.5rem;margin:10px 0 6px">${s?'Turned in':'This quiz opens in SierraTest'}</h2>
        <p class="muted" style="max-width:520px;margin:0 auto 16px">${s?(showSc?`Your score: ${s.auto.got} / ${s.auto.max} (${s.auto.percent}%)`:'Your teacher will share your score when it is ready.'):'Passages and graphs appear beside the questions. Tools like the calculator are in the top bar. If your teacher turned on exam mode, stay on the test screen until you submit.'}</p>
        ${s?`<a class="btn line" href="${esc(url)}">See my result</a>`:(d.sierraCode?`<a class="btn gold" href="${esc(url)}">Start the quiz</a><p class="tiny muted" style="margin-top:10px">Class code: ${esc(d.sierraCode)}</p>`:'<p class="small">Your teacher has not finished setting up this quiz yet.</p>')}</div>`;
      return;
    }
    if(['quiz','exit','reading','flashcards'].includes(t)){
      if(t==='flashcards'&&!p.check){
        const cards=d.cards||[];let i=0;
        body.innerHTML=`<div class="panel"><div class="flash" data-fl><div class="flash-in"><div class="flash-f"></div><div class="flash-b"></div></div></div>
          <div class="btn-row" style="justify-content:center"><button class="btn line sm" data-pv>←</button><span class="small muted" data-pos></span><button class="btn line sm" data-nx>→</button><button class="btn ghost sm" data-sh>Shuffle</button></div>
          <p class="center small muted">Tap the card to flip it.</p></div>
          <div class="btn-row"><a class="btn line" href="${nkLink(a)}" target="_blank">Play these in Notekin</a><a class="btn gold" href="#/a?cid=${c.id}&aid=${a.id}&check=1">${s?'Take the check again':'I\'m ready: take the check'}</a>${s&&s.auto?`<span class="tag green">Best so far: ${s.auto.percent}%</span>`:''}</div>`;
        const draw=()=>{$('.flash-f',body).textContent=cards[i].term;$('.flash-b',body).textContent=cards[i].def;$('[data-pos]',body).textContent=(i+1)+' / '+cards.length;$('[data-fl]',body).classList.remove('flip');};
        $('[data-fl]',body).onclick=()=>$('[data-fl]',body).classList.toggle('flip');
        $('[data-pv]',body).onclick=()=>{i=(i-1+cards.length)%cards.length;draw();};$('[data-nx]',body).onclick=()=>{i=(i+1)%cards.length;draw();};
        $('[data-sh]',body).onclick=()=>{cards.sort(()=>Math.random()-.5);i=0;draw();};
        if(cards.length) draw(); return;
      }
      let qs=t==='flashcards'?Assign.flashQuiz(d.cards||[],a.createdAt%1000):(d.questions||[]).slice();
      const canRetake=t==='flashcards'||d.retakes;
      const locked=!!s&&!p.retake;
      if(d.shuffle&&!locked){let seed=[...me.uid].reduce((n,ch)=>n+ch.charCodeAt(0),0)+(a.createdAt||0)%997;const r=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};for(let i=qs.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[qs[i],qs[j]]=[qs[j],qs[i]];}}
      if(d.timeLimit&&!locked&&!p.started){
        body.innerHTML=`<div class="panel center" style="padding:36px"><h2 style="font-size:1.6rem">${qs.length} question${qs.length===1?'':'s'} · ${d.timeLimit} minutes</h2><p class="muted">The timer starts when you press Start. When time runs out, your answers turn in automatically.</p><a class="btn gold" href="#/a?cid=${c.id}&aid=${a.id}${p.retake?'&retake=1':''}&started=1">Start the quiz</a></div>`;
        return;
      }
      const showRes=s&&(d.showAnswers!==false||t==='flashcards');
      const ans=(s&&s.answers)||{};
      body.innerHTML=(t==='reading'?`${d.resource?`<div class="panel"><a class="btn line sm" href="${esc(d.resource)}" target="_blank" rel="noopener">Open the reading ↗</a></div>`:''}${d.passage?`<div class="panel" style="white-space:pre-wrap;line-height:1.7">${esc(d.passage)}</div>`:''}`:'')+
        (s&&s.auto?`<div class="panel"><b>Your score: ${s.auto.got} / ${s.auto.max} (${s.auto.percent}%)</b>${s.auto.pending?'<span class="small muted"> · written answers are graded by your teacher</span>':''}</div>`:'')+
        `<form data-f>${qs.map((q,i)=>{const res=locked&&showRes&&s.auto?s.auto.detail[q.id]:null;
          return `<div class="q-block ${res===true?'right':res===false?'wrong':''}"><b>${i+1}. ${esc(q.text)}</b>
          ${q.kind==='mc'?`<div class="opts">${q.options.map((o,j)=>`<label><input type="radio" name="${q.id}" value="${j}" ${String(ans[q.id])===String(j)&&locked?'checked':''} ${locked?'disabled':''}> ${esc(o)}</label>`).join('')}</div>`:''}
          ${q.kind==='tf'?`<div class="opts"><label><input type="radio" name="${q.id}" value="true" ${locked&&String(ans[q.id])==='true'?'checked':''} ${locked?'disabled':''}> True</label><label><input type="radio" name="${q.id}" value="false" ${locked&&String(ans[q.id])==='false'?'checked':''} ${locked?'disabled':''}> False</label></div>`:''}
          ${q.kind==='short'?`<input type="text" name="${q.id}" style="margin-top:8px" value="${locked?esc(ans[q.id]||''):''}" ${locked?'disabled':''}>`:''}
          ${q.kind==='open'?`<textarea name="${q.id}" style="margin-top:8px" ${locked?'disabled':''}>${locked?esc(ans[q.id]||''):''}</textarea>`:''}
          ${res===false&&q.kind!=='open'?`<div class="small muted" style="margin-top:6px">Correct answer: ${esc(q.kind==='mc'?q.options[q.correct]:q.kind==='tf'?(String(q.correct)==='false'?'False':'True'):(q.accept||'').split('|')[0])}</div>`:''}
          </div>`;}).join('')}
        ${locked?(canRetake?`<a class="btn" href="#/a?cid=${c.id}&aid=${a.id}&retake=1">Try again</a>`:''):`<button class="btn gold" type="submit">Turn in</button>`}</form>`;
      const form=$('[data-f]',body);
      let auto_submit=false, tick=null;
      if(d.timeLimit&&!locked){
        const end=Date.now()+d.timeLimit*60000; const tm=document.createElement('div'); tm.className='timer'; form.before(tm);
        const upd=()=>{const left=Math.max(0,end-Date.now());tm.textContent='Time left '+Media.fmt(Math.ceil(left/1000));tm.classList.toggle('low',left<60000);if(!left){clearInterval(tick);auto_submit=true;form.requestSubmit();}};
        tick=setInterval(upd,500);upd(); window.addEventListener('hashchange',()=>clearInterval(tick),{once:true});
      }
      if(!locked) form.onsubmit=async e=>{e.preventDefault(); if(tick&&!auto_submit){} 
        const fd=new FormData(form);const answers={};qs.forEach(q=>{const v=fd.get(q.id);if(v!=null&&v!=='')answers[q.id]=q.kind==='tf'?v==='true':q.kind==='mc'?Number(v):v;});
        const blank=qs.filter(q=>answers[q.id]==null&&q.kind!=='open').length;
        if(blank&&!auto_submit&&!await UI.confirmBox(`${blank} question${blank>1?'s are':' is'} blank. Turn in anyway?`,'Turn in'))return;
        if(tick) clearInterval(tick); if(auto_submit) UI.toast('Time is up. Your answers were turned in.',4000);
        const auto=Assign.scoreQuestions(qs,answers);
        if(s&&s.auto&&canRetake&&s.auto.percent>auto.percent&&!auto.pending){UI.toast(`You scored ${auto.percent}%. Your best (${s.auto.percent}%) still counts.`,4000);await submit(c,a,{attemptsLog:[...(s.attemptsLog||[]),auto.percent]});}
        else{await submit(c,a,{answers,auto,attemptsLog:[...((s&&s.attemptsLog)||[]),auto.percent]});UI.toast(auto.pending?'Turned in':`Turned in: ${auto.percent}%`);}
        goHash(`#/a?cid=${c.id}&aid=${a.id}${t==='flashcards'?'&check=1':''}`);
      };
      return;
    }
    if(t==='worksheet'){
      const W=Worksheets, ws=d.ws, canRetry=d.retakes!==false&&!returned;
      const locked=!!s&&!p.retake; const ans=locked?((s&&s.answers)||{}):{};
      body.innerHTML=(s&&s.auto?`<div class="panel no-print"><b>Your score: ${s.auto.got} of ${s.auto.max} (${s.auto.percent}%)</b>${s.attemptsLog&&s.attemptsLog.length>1?`<span class="small muted"> · tries: ${s.attemptsLog.join('%, ')}%</span>`:''}</div>`:'')+
        `<div class="wb-bar no-print"><span class="small muted">${locked?'Your turned-in page.':'Fill in each blank, then turn it in. It grades itself.'}</span><div class="btn-row"><button class="btn sm line" data-pr>Print this page</button>
          ${locked?(canRetry?`<a class="btn sm" href="#/a?cid=${c.id}&aid=${a.id}&retake=1">Practice it again</a>`:''):'<button class="btn sm gold" data-go>Turn in</button>'}</div></div>`+
        W.renderDigital(ws,{answers:ans,results:locked&&s.auto?s.auto.detail:null,locked,name:me.name,showKey:locked&&d.showAnswers!==false});
      $('[data-pr]',body).onclick=()=>window.print();
      const first=$('.wb-in:not([disabled])',body); if(first) first.focus();
      $$('.wb-in',body).forEach((inp,i,all)=>inp.onkeydown=e=>{if(e.key==='Enter'&&inp.tagName!=='TEXTAREA'){e.preventDefault();(all[i+1]||$('[data-go]',body)||inp).focus();}});
      const go=$('[data-go]',body); if(go) go.onclick=async()=>{
        const answers=W.readDigital(body);
        const blank=ws.problems.length-Object.keys(answers).length;
        if(blank&&!await UI.confirmBox(`${blank} blank${blank>1?'s are':' is'} empty. Turn in anyway?`,'Turn in'))return;
        const auto=Assign.scoreWorksheet(ws,answers); const log=[...((s&&s.attemptsLog)||[]),auto.percent];
        if(s&&s.auto&&s.auto.percent>auto.percent){await submit(c,a,{attemptsLog:log});UI.toast(`This try: ${auto.percent}%. Your best (${s.auto.percent}%) still counts.`,4500);}
        else{await submit(c,a,{answers,auto,attemptsLog:log});UI.toast(`Turned in: ${auto.percent}%`);}
        goHash(`#/a?cid=${c.id}&aid=${a.id}`);};
      return;
    }
    if(t==='video'){
      body.innerHTML=`${s&&s.videoRef?`<div class="panel"><h3>Your video</h3><div class="vid-box"><video controls playsinline data-ref="${esc(s.videoRef)}"></video></div>${s.text?`<p style="margin-top:10px">${esc(s.text)}</p>`:''}</div>`:''}
        <div class="btn-row">${returned?'':`<button class="btn gold" data-rec>${s?'↺ Record a new version':'Record your explanation'}</button>`}<span class="small muted">Up to ${Media.fmt(d.maxSeconds||120)}. You can also upload a video from your phone.</span></div>
        ${d.share?`<h3 style="margin:26px 0 12px">Class gallery</h3><div data-gal><p class="small muted">Loading…</p></div>`:''}`;
      Media.hydrate(body);
      const rb=$('[data-rec]',body); if(rb) rb.onclick=async()=>{
        const r=await Media.record({title:'Explain it on video',prompt:a.instructions,maxSeconds:d.maxSeconds});if(!r)return;
        UI.toast('Uploading…',8000);
        try{const ref=await Media.upload(r.blob,{classId:c.id,uid:me.uid});
          if(s&&s.videoRef) await DB.delBlob(s.videoRef);
          await submit(c,a,{videoRef:ref,seconds:r.seconds,text:r.caption});
          if(d.share){const old=(await DB.list(`hubClasses/${c.id}/posts`,{where:['aid','==',a.id]})).filter(x=>x.uid===me.uid);for(const o of old)await DB.del(`hubClasses/${c.id}/posts/${o.id}`);
            await DB.add(`hubClasses/${c.id}/posts`,{aid:a.id,uid:me.uid,name:me.name,role:'student',parentId:null,videoRef:ref,seconds:r.seconds,text:r.caption,createdAt:Date.now(),hidden:false});}
          UI.toast('Turned in');reload();}catch(e){UI.toast('Upload failed: '+(e.message||e),5000);}
      };
      if(d.share){const g=$('[data-gal]',body);
        if(!s){g.innerHTML='<div class="empty"><b>Turn in yours to see classmates\' videos</b></div>';}
        else{const posts=(await DB.list(`hubClasses/${c.id}/posts`,{where:['aid','==',a.id]})).filter(x=>!x.parentId&&x.uid!==me.uid&&!x.hidden);
          g.innerHTML=posts.length?`<div class="grid g2">${posts.map(x=>`<div class="vpost"><div class="by"><div class="avatar">${esc(UI.initials(x.name))}</div><b>${esc(x.name)}</b></div><video controls playsinline preload="metadata" data-ref="${esc(x.videoRef)}"></video>${x.text?`<p class="small" style="margin:8px 0 0">${esc(x.text)}</p>`:''}</div>`).join('')}</div>`:'<p class="small muted">No classmates have shared yet.</p>';
          Media.hydrate(g);}}
      return;
    }
    if(['discussion','vdiscussion'].includes(t)){ return Discuss.render(body,{classId:c.id,a,me:{uid:me.uid,name:me.name,role:'student'},moderator:false}); }
    if(t==='journal'){
      body.innerHTML=`<div class="panel"><p class="small muted">Only your teacher sees this.</p><textarea data-t style="min-height:220px" ${returned?'disabled':''}>${esc(s&&s.text||'')}</textarea>${returned?'':`<button class="btn gold" style="margin-top:12px" data-go>${s?'Update':'Turn in'}</button>`}</div>`;
      const g=$('[data-go]',body); if(g) g.onclick=async()=>{const v=$('[data-t]',body).value.trim();if(!v)return UI.toast('Write your reflection first');await submit(c,a,{text:v});UI.toast('Turned in');reload();};
      return;
    }
    if(t==='project'){
      body.innerHTML=projectForm(s,d,returned);
      const pk=d.allowFile!==false?Attach.picker($('[data-fp]',body),{files:(s&&s.files)||[],path:`hubFiles/${c.id}/${me.uid}`,label:'Add your files',hint:'Documents, slides, photos of your work'}):null;
      Attach.bind(body);
      const g=$('[data-go]',body); if(g) g.onclick=async()=>{
        const files=pk?pk.get():[]; const l=$('[data-l]',body)?.value.trim()||''; const w=$('[data-w]',body)?.value.trim()||'';
        if(!files.length&&!l&&!w) return UI.toast('Add a file, a link, or your written work');
        await submit(c,a,{files,link:l,text:w}); UI.toast('Turned in'); reload();};
      return;
    }
    if(t==='practice'){
      body.innerHTML='<div class="panel" data-pq></div>';
      Practiced.logForm($('[data-pq]',body),{plan:d,value:s&&s.log?{log:s.log,parent:s.parent}:null,locked:returned,draftKey:`ayh.practiced.draft.${c.id}.${a.id}.${me.uid}`,toast:m=>UI.toast(m),
        submitLabel:s?'Turn in again':'Turn in to my teacher',
        onSubmit:async r=>{await submit(c,a,{log:r.log,parent:r.parent,totals:r.totals});UI.toast('Turned in');reload();}});
      return;
    }
    if(t==='chordflash'){
      const CF=L.chordflash||'/strung/';const hubq=encodeURIComponent(c.id+'.'+a.id);
      const goal=[d.chords?`<b>Chords:</b> ${esc(d.chords)}`:'',d.instrument&&d.instrument!=='either'?`<b>Instrument:</b> ${d.instrument==='ukulele'?'Ukulele':'Guitar'}`:'',d.goal?`<b>Goal:</b> ${esc(d.goal)}`:''].filter(Boolean).join('<br>');
      body.innerHTML=`<div class="panel"><div class="btn-row" style="align-items:center"><img src="/courses/assets/img/icons/chordflash.svg?v=3" alt="" style="width:44px;height:44px"><a class="btn gold" href="${CF}?hub=${hubq}" target="_blank">Practice in Strung ↗</a></div>${goal?`<p style="margin:12px 0 0">${goal}</p>`:''}</div>
        ${s&&s.cf?`<div class="panel"><h3>What you turned in</h3>${Practiced.cfHTML(s.cf)}</div>`:''}
        ${returned?'':`<div class="panel"><h3>${s?'Send a newer report':'Turn in your progress'}</h3><p class="small muted">This reads your Strung practice on this device. Practice on the same device you turn it in from.</p><div data-prev></div>
        <div class="field"><label class="f">A note for your teacher (optional)</label><input type="text" data-t value="${esc(s&&s.text||'')}"></div><button class="btn gold" data-go>Turn in my progress</button></div>`}`;
      const pv=$('[data-prev]',body);if(pv){const rep=Practiced.cfRead(me.name);pv.innerHTML=Practiced.cfEmpty(rep)?'<div class="empty"><b>No Strung practice on this device yet</b>Open Strung, play some chords, then come back.</div>':Practiced.cfHTML(rep);}
      const g=$('[data-go]',body);if(g)g.onclick=async()=>{const rep=Practiced.cfRead(me.name);if(Practiced.cfEmpty(rep))return UI.toast('Practice in Strung first');await submit(c,a,{cf:rep,text:$('[data-t]',body).value.trim()});UI.toast('Turned in');reload();};
      return;
    }
    if(t==='game'){
      const course=UI.allCourses().find(x=>x.id===d.course);
      body.innerHTML=`<div class="panel"><a class="btn gold" href="${L.retroReview}${d.course?'?course='+d.course:''}" target="_blank">Play ${course?esc(course.name):'Retro Review'} ↗</a>${d.target?`<p class="small" style="margin-top:10px">Target score: <b>${esc(d.target)}</b></p>`:''}</div>
        <div class="panel"><div class="row"><div class="field"><label class="f">Your best score</label><input type="number" data-sc value="${esc(s&&s.gameScore||'')}"></div><div class="field"><label class="f">What was hardest? (optional)</label><input type="text" data-t value="${esc(s&&s.text||'')}"></div></div>${returned?'':`<button class="btn" data-go>Report my score</button>`}</div>`;
      const g=$('[data-go]',body); if(g) g.onclick=async()=>{const v=$('[data-sc]',body).value;if(v==='')return UI.toast('Enter your score');await submit(c,a,{gameScore:Number(v),text:$('[data-t]',body).value.trim()});UI.toast('Reported');reload();};
      return;
    }
    if(t==='recap'||t==='live'){
      const url=t==='recap'?(d.link||(d.course?`/courses/${d.course}/`:L.courses)):(L.slidePulseJoin+(d.joinCode?'&code='+encodeURIComponent(d.joinCode):''));
      body.innerHTML=`<div class="panel">${t==='live'&&d.joinCode?`<p>Join code: <span class="code" style="font-size:1.3rem">${esc(d.joinCode)}</span></p>`:''}
        <div class="btn-row"><a class="btn gold" href="${esc(url)}" target="_blank" rel="noopener">${t==='recap'?'Open the Lecture Recap ↗':'Join the live lesson ↗'}</a>${s?'<span class="tag green">Marked done</span>':`<button class="btn line" data-done>${t==='recap'?'I finished it':'I was there'}</button>`}</div></div>`;
      const dn=$('[data-done]',body); if(dn) dn.onclick=async()=>{await submit(c,a,{text:''});UI.toast('Marked done');reload();};
      return;
    }
  }

  /* Strung sends students here to turn in a progress report */
  async function cfsend(p){
    const rep=Practiced.cfRead(me.name);
    const all=(await myWork()).filter(a=>a.type==='chordflash');
    if(p&&p.to){const [cid,aid]=String(p.to).split('.');if(all.find(a=>a.c.id===cid&&a.id===aid))return goHash(`#/a?cid=${cid}&aid=${aid}`);}
    const open=all.filter(a=>!(a.sub&&a.sub.status==='returned'));
    main().innerHTML=head('Send your Strung progress','Pick the assignment to turn it in to.','')+
      (Practiced.cfEmpty(rep)?'<div class="empty"><b>No Strung practice on this device yet</b>Practice in Strung on this device, then come back.</div>':
       open.length?`<div class="list">${open.map(a=>`<a class="item click" href="#/a?cid=${a.c.id}&aid=${a.id}"><span>${T.chordflash.e}</span><div class="grow"><b>${esc(a.title)}</b><div class="meta">${esc(a.c.name)}${a.sub?' · turned in, you can send a newer report':''}</div></div></a>`).join('')}</div>`:
       '<div class="empty"><b>No Strung assignments right now</b>Your teacher has not posted one yet. You can still email or print your report from Strung.</div>')+
      (Practiced.cfEmpty(rep)?'':`<div class="panel" style="margin-top:18px"><h3>Your report</h3>${Practiced.cfHTML(rep)}</div>`);
  }

  const VIEWS={home,todo,a:aView,discussions,grades,classes:classesView,courses,practice,games,bookcases,testprep,live,snapgap,turnin,cfsend,saved,learn:courses,explore,settings};
  document.addEventListener('DOMContentLoaded',()=>{const st=$('.side-toggle');if(st)st.onclick=()=>$('#side').classList.toggle('open');boot();});
})();
