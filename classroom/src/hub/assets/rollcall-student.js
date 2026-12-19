/* Call the Roll: student sign-in page (/rollcall/) */
(function(){
  const esc=s=>UI.esc(s), $=UI.$, $$=UI.$$;
  const qp=new URLSearchParams(location.search);
  const kiosk=qp.get('kiosk')==='1';
  let ses=null, done={}, timer=null, filter='';
  const root=()=>$('#rc');

  async function boot(){
    await DB.init({role:'roll'});
    try{ await DB.anon(); }catch(e){}
    if(!qp.get('s')&&!qp.get('r')&&!qp.get('code')) return codeForm();
    ses=await RC.resolve({s:qp.get('s'),r:qp.get('r'),code:qp.get('code')});
    if(!ses) return codeForm(qp.get('r')?'Roll call for this class has not started yet. Check back when class begins.':'That code did not match an open roll call.');
    if(!RC.isOpen(ses)) return closed();
    if(!qp.get('s')) history.replaceState(null,'',`?s=${ses.id}${kiosk?'&kiosk=1':''}`);
    await draw(); timer=setInterval(refresh,5000);
  }
  function codeForm(msg){
    root().innerHTML=`<div class="rc-card" style="max-width:460px;margin:40px auto;text-align:center">
      <span class="eyebrow" style="justify-content:center">Call the Roll</span><h1 style="font-size:2rem">Sign in to class</h1>
      <p class="muted">Scan the QR code on the board, or type the 6-letter code.</p>
      ${msg?`<p class="small" style="color:var(--red)">${esc(msg)}</p>`:''}
      <form data-f class="btn-row" style="flex-wrap:nowrap;margin-top:16px"><input name="c" placeholder="ABC123" required style="flex:1 1 auto;min-width:0;width:100%;text-transform:uppercase;font-family:var(--mono);letter-spacing:.2em;font-size:1.3rem;text-align:center"><button class="btn gold" style="flex:none">Go</button></form></div>`;
    $('[data-f]').onsubmit=e=>{e.preventDefault();location.href='?code='+encodeURIComponent(e.target.c.value.trim().toUpperCase());};
  }
  function closed(){
    root().innerHTML=`<div class="rc-card" style="max-width:520px;margin:40px auto;text-align:center"><h1 style="font-size:1.8rem">This roll call is closed</h1><p class="muted">${esc(ses.rollName)} · ${RC.fmtLongDate(ses.date)}</p><p>If you are in class and still need to sign in, ask your teacher.</p></div>`;
  }
  async function refresh(){
    const fresh=await DB.get('hubRollSessions/'+ses.id).catch(()=>null);
    if(fresh&&!RC.isOpen({...fresh,id:ses.id})){clearInterval(timer);ses={...fresh,id:ses.id};return closed();}
    const list=await RC.signins(ses).catch(()=>[]); const next={}; list.forEach(r=>next[r.key]=r);
    if(Object.keys(next).length!==Object.keys(done).length){done=next;drawTiles();}
  }
  async function draw(){
    (await RC.signins(ses).catch(()=>[])).forEach(r=>done[r.key]=r);
    const mine=!kiosk&&localStorage.getItem('rc:'+ses.id);
    const hasRoster=ses.students.length>0, open=ses.openSignin||!hasRoster;
    const writeForm=`<form data-wf class="rc-card rc-write"><label class="f" for="rc-wn">${hasRoster?'Not on the list? Type your first and last name.':'Type your first and last name, then sign.'}</label>
        <div class="btn-row" style="flex-wrap:nowrap;margin-top:8px"><input id="rc-wn" name="n" type="text" autocomplete="name" maxlength="80" required placeholder="First and last name"><button class="btn gold">Sign in</button></div></form>`;
    root().innerHTML=`<div class="rc-head">
        <div><span class="eyebrow" style="color:var(--gold)">Call the Roll${kiosk?' · class device':''}</span><h1>${esc(ses.rollName)}</h1><p>${RC.fmtLongDate(ses.date)}</p></div>
        <div class="rc-count"><b data-n>0</b><span>${hasRoster?`of ${ses.students.length} signed in`:'signed in'}</span></div></div>
      ${mine&&done[mine]?`<div class="rc-mine">${RC.avatar(ses.students.find(x=>x.key===mine)||{name:done[mine].name,key:mine})}<div><b>You're signed in, ${esc(RC.firstName(done[mine].name))}.</b><div class="small muted">${esc(RC.statusText(done[mine]))}</div></div></div>`:''}
      ${hasRoster?`<div class="rc-tools"><b>Tap your name, then sign.</b><input type="search" data-q placeholder="Find your name"></div>`:writeForm}
      ${hasRoster?'':'<h3 class="rc-sub">Signed in so far</h3>'}
      <div class="rc-grid" data-g></div>
      ${hasRoster&&open?writeForm:''}`;
    const q=$('[data-q]'); if(q) q.oninput=e=>{filter=e.target.value.toLowerCase();drawTiles();};
    const wf=$('[data-wf]'); if(wf) wf.onsubmit=e=>{e.preventDefault();writeIn(wf.n.value);};
    drawTiles();
  }
  function drawTiles(){
    const g=$('[data-g]'); if(!g) return;
    const n=$('[data-n]'); if(n) n.textContent=Object.keys(done).length;
    const hasRoster=ses.students.length>0;
    const list=RC.sessionPeople(ses,done).filter(s=>(hasRoster&&!s.writeIn)||done[s.key]).filter(s=>!filter||s.name.toLowerCase().includes(filter));
    if(!hasRoster&&!list.length){g.innerHTML='<p class="muted small">No one yet. Be the first.</p>';return;}
    g.innerHTML=list.map(s=>{const r=done[s.key];return `<button class="rc-tile ${r?'done':''}" data-k="${esc(s.key)}" ${r?'disabled':''}>${RC.avatar(s)}<div><div class="nm">${esc(RC.plainName(s.name))}</div><div class="st">${esc(RC.statusText(r))}</div></div></button>`;}).join('')||'<p class="muted">No names match.</p>';
    $$('.rc-tile:not(.done)',g).forEach(b=>b.onclick=()=>sign(ses.students.find(s=>s.key===b.dataset.k)));
  }
  async function writeIn(raw){
    const name=RC.plainName(String(raw||'').replace(/[<>]/g,''));
    if(name.length<2) return UI.toast('Type your name first');
    if(!/\s/.test(name)&&!await UI.confirmBox(`Sign in as just "${name}"? Your teacher's report is easier to read with a first and last name.`,'Use this name')) return;
    const st={key:RC.writeInKey(name),name,writeIn:true};
    if(st.key==='w-') return UI.toast('Use letters or numbers in your name');
    const prev=await DB.get(`hubRollSessions/${ses.id}/signins/${st.key}`).catch(()=>null);
    if(prev) return UI.toast(`${name} is already signed in. If that is not you, add your middle initial.`,6000);
    sign(st);
  }
  function sign(st){
    const m=UI.modal(`<div class="rc-sign"><div class="who">${RC.avatar(st,'rc-av lg')}<div><h2 style="margin:0">${esc(RC.plainName(st.name))}</h2><p class="muted small" style="margin:2px 0 0">${st.writeIn?'Check the spelling. Close this to fix it.':'Not you? Close this and tap your own name.'}</p></div></div>
      <label class="f" style="margin-top:16px">Sign with your finger or mouse</label><canvas class="rc-canvas"></canvas>
      <div class="btn-row" style="margin-top:14px;justify-content:space-between"><button class="btn ghost" data-clear>Clear</button><button class="btn gold" data-ok>Sign in</button></div></div>`);
    const pad=RC.signaturePad(m.querySelector('canvas'));
    m.querySelector('[data-clear]').onclick=()=>pad.clear();
    m.querySelector('[data-ok]').onclick=async e=>{
      if(pad.isEmpty()) return UI.toast('Please sign first');
      e.target.disabled=true;
      try{
        const rec=await RC.signIn(ses,st,pad.toDataURL());
        done[st.key]=rec; if(!kiosk) localStorage.setItem('rc:'+ses.id,st.key);
        m.close(); welcomeMsg(st);
      }catch(err){e.target.disabled=false;UI.toast('Could not sign in: '+(err.message||err),5000);}
    };
  }
  function welcomeMsg(st){
    const w=document.createElement('div'); w.className='rc-welcome';
    w.innerHTML=`<div class="box">${RC.avatar(st,'rc-av xl')}<p>${esc(RC.welcome(ses,st.name))}</p><button class="btn gold">Sounds good</button></div>`;
    document.body.appendChild(w);
    const close=()=>{w.remove();draw();};
    w.querySelector('button').onclick=close; w.onclick=e=>{if(e.target===w)close();};
    setTimeout(()=>{if(document.body.contains(w))close();},kiosk?6000:9000);
  }
  document.addEventListener('DOMContentLoaded',boot);
})();
