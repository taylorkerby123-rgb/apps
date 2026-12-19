/* Call the Roll: presenter screen (/rollcall/present/). Big QR for the projector or a slide. */
(function(){
  const esc=s=>UI.esc(s), $=UI.$;
  const qp=new URLSearchParams(location.search);
  let ses=null;
  async function boot(){
    await DB.init({role:'roll'}); try{await DB.anon();}catch(e){}
    $('[data-fs]').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
    tick(); setInterval(tick,4000);
  }
  async function tick(){
    if(ses){const f=await DB.get('hubRollSessions/'+ses.id).catch(()=>null);if(!f||!RC.isOpen({...f,id:ses.id}))ses=null;}
    if(!ses){
      const s=await RC.resolve({s:qp.get('s'),r:qp.get('r')});
      if(!s||!RC.isOpen(s)){ $('#pv').innerHTML=`<div class="pv-wait"><span class="eyebrow" style="color:var(--gold)">Call the Roll</span><h1>${s?esc(s.rollName):'Roll call'}</h1><p>${s?'This roll call is closed.':'Roll call opens when your teacher starts class.'}</p></div>`; ses=null; return; }
      ses=s; draw();
    }
    const list=(await RC.signins(ses).catch(()=>[])).sort((a,b)=>b.time-a.time);
    const total=ses.students.length;
    $('[data-n]').textContent=list.length; const bar=$('[data-bar]'); if(bar) bar.style.width=(total?Math.min(100,list.length/total*100):0)+'%';
    $('[data-recent]').innerHTML=list.slice(0,10).map(r=>`<span>${esc(RC.firstName(r.name))}</span>`).join('');
  }
  function draw(){
    const url=RC.studentURL(ses.id);
    $('#pv').innerHTML=`<div class="pv">
      <div class="pv-l"><span class="eyebrow" style="color:var(--gold)">Call the Roll · ${RC.fmtLongDate(ses.date)}</span>
        <h1>${esc(ses.rollName)}</h1>
        <p class="pv-big">Scan the code with your phone camera, ${ses.students.length?'tap your name':'type your name'}, and sign.</p>
        <p class="pv-alt">Or go to <b>${esc(location.host)}/rollcall</b> and enter <span class="pv-code">${esc(ses.code)}</span></p>
        <div class="pv-prog"><div class="pv-count"><b data-n>0</b> ${ses.students.length?`of ${ses.students.length} `:''}signed in</div>${ses.students.length?'<div class="pv-track"><div data-bar></div></div>':''}<div class="pv-recent" data-recent></div></div>
      </div>
      <div class="pv-r"><div class="pv-qr">${RC.qrSVG(url,{size:520})}</div></div></div>`;
  }
  document.addEventListener('DOMContentLoaded',boot);
})();
