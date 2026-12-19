/* Practiced: practice logs with a parent signature, plus Strung progress reports.
   Shared by /practiced/, /chordflash/, and the Teacher and Student portals. No dependencies. */
(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
  const fmtDay=s=>{try{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});}catch(e){return s;}};
  const fmtWhen=t=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
  const uid=()=>Math.random().toString(36).slice(2,9);

  /* ---------- styles (scoped with .pq-) ---------- */
  const CSS=`.pq{--pq-ink:#15233f;--pq-mut:#5b6573;--pq-line:#E2DED2;--pq-paper:#F7F5EF;--pq-green:#2E7D5B;--pq-gold:#C99A2E;--pq-red:#C8473A;color:var(--pq-ink)}
.pq h4{font-weight:700;font-size:12px;line-height:1.2;letter-spacing:.09em;text-transform:uppercase;color:var(--pq-mut);margin:18px 0 8px}
.pq-items{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.pq-items li{border:1px solid var(--pq-line);border-radius:12px;padding:10px 12px;background:#fff}
.pq-items b{display:block}.pq-items span{color:var(--pq-mut);font-size:14px}
.pq-goal{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0}
.pq-meter{flex:1 1 220px;background:var(--pq-paper);border-radius:12px;padding:10px 12px}
.pq-meter b{font-size:20px}.pq-meter small{display:block;color:var(--pq-mut);font-size:13px}
.pq-bar{height:8px;border-radius:9px;background:#e6e1d4;margin-top:6px;overflow:hidden}.pq-bar i{display:block;height:100%;background:var(--pq-green);border-radius:9px}
.pq-rows{display:grid;gap:8px}
.pq-row{display:grid;grid-template-columns:150px 96px 1fr 1fr 34px;gap:8px;align-items:center}
.pq-row input,.pq-row select,.pq-sigf input{font:inherit;font-size:15px;border:1px solid var(--pq-line);border-radius:10px;padding:8px 10px;background:#fff;width:100%;box-sizing:border-box;color:inherit}
.pq-row .x{border:0;background:none;font-size:20px;color:var(--pq-mut);cursor:pointer}
.pq-rowh{display:grid;grid-template-columns:150px 96px 1fr 1fr 34px;gap:8px;font-size:12px;font-weight:700;color:var(--pq-mut);text-transform:uppercase;letter-spacing:.06em}
@media(max-width:640px){.pq-row{grid-template-columns:1fr 80px 30px;}.pq-row .w{grid-column:1/3}.pq-row .n{grid-column:1/3}.pq-rowh{display:none}.pq-row{border:1px solid var(--pq-line);border-radius:12px;padding:8px}}
.pq-add{margin-top:8px;border:1.5px dashed var(--pq-line);background:#fff;border-radius:10px;padding:8px 12px;font:inherit;font-weight:600;cursor:pointer;color:var(--pq-ink)}
.pq-sig{border:1px solid var(--pq-line);border-radius:14px;padding:14px;background:#FFFCF4;margin-top:8px}
.pq-sigf{display:grid;grid-template-columns:1fr;gap:8px;max-width:520px}
.pq-pad{position:relative;max-width:520px}
.pq-pad canvas{display:block;width:100%;height:140px;background:#fff;border:1px solid var(--pq-line);border-radius:10px;touch-action:none;cursor:crosshair}
.pq-pad .ln{position:absolute;left:16px;right:16px;bottom:34px;border-bottom:1.5px solid #c9c2b0;pointer-events:none}
.pq-pad .hint{position:absolute;left:18px;bottom:12px;font-size:12px;color:#9a917c;pointer-events:none}
.pq-pad button{position:absolute;right:8px;top:8px;border:1px solid var(--pq-line);background:#fff;border-radius:8px;font:inherit;font-size:12px;padding:4px 8px;cursor:pointer}
.pq-chk{display:flex;gap:8px;align-items:flex-start;font-size:14px;margin:6px 0}
.pq-chk input{margin-top:3px;width:17px;height:17px}
.pq-t{width:100%;border-collapse:collapse;font-size:14px}.pq-t th,.pq-t td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--pq-line);vertical-align:top}.pq-t th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--pq-mut)}
.pq-signed{display:flex;gap:14px;align-items:center;flex-wrap:wrap;border:1px solid var(--pq-line);border-radius:12px;padding:10px 14px;background:#FFFCF4;margin-top:12px}
.pq-signed svg{width:220px;height:66px;background:#fff;border-radius:8px;border:1px solid var(--pq-line)}
.pq-tag{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:3px 9px;background:#E7F4EC;color:var(--pq-green)}.pq-tag.no{background:#FBE9E6;color:var(--pq-red)}
.pq-chords{display:flex;flex-wrap:wrap;gap:6px}.pq-chords span{border-radius:9px;padding:5px 9px;font-weight:700;font-size:14px;background:var(--pq-paper)}
.pq-chords span.ok{background:#E7F4EC;color:var(--pq-green)}.pq-chords span.mid{background:#FFF4D9;color:#8a6510}.pq-chords span.low{background:#FBE9E6;color:var(--pq-red)}
.pq-chords span small{font-weight:500;opacity:.8;margin-left:4px}`;
  function css(){if(document.getElementById('pq-css'))return;const s=document.createElement('style');s.id='pq-css';s.textContent=CSS;document.head.appendChild(s);}

  /* ---------- plan helpers ---------- */
  function parseItems(text){return String(text||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.split(/\s*\|\s*/);return {name:m[0],detail:m.slice(1).join(' | ')};});}
  function itemsText(items){return (items||[]).map(i=>i.name+(i.detail?' | '+i.detail:'')).join('\n');}
  function totals(log,plan){
    const rows=(log||[]).filter(r=>Number(r.min)>0);
    const min=rows.reduce((a,r)=>a+Number(r.min),0);
    const days=new Set(rows.map(r=>r.date)).size;
    const by={};rows.forEach(r=>{const k=r.what||'Other';by[k]=(by[k]||0)+Number(r.min);});
    return {min,days,by,goalMin:Number(plan&&plan.goalMin)||0,goalDays:Number(plan&&plan.days)||0};
  }
  const pct=(a,b)=>b?Math.min(100,Math.round(a/b*100)):0;

  function planHTML(plan){
    const it=(plan.items||[]);
    return (it.length?`<h4>Practice these</h4><ul class="pq-items">${it.map(i=>`<li><b>${esc(i.name)}</b>${i.detail?`<span>${esc(i.detail)}</span>`:''}</li>`).join('')}</ul>`:'')+
      (plan.goalMin||plan.days?`<p style="margin:10px 0 0;font-size:14px;color:#5b6573">Goal: ${plan.goalMin?`<b>${esc(plan.goalMin)} minutes</b>`:''}${plan.goalMin&&plan.days?' over ':''}${plan.days?`<b>${esc(plan.days)} days</b>`:''}${plan.due?`, signed and turned in by ${esc(fmtDay(plan.due))}`:''}.</p>`:'');
  }
  function meters(t){
    return `<div class="pq-goal"><div class="pq-meter"><b>${t.min}</b>${t.goalMin?` of ${t.goalMin}`:''} minutes<small>Total practice</small>${t.goalMin?`<div class="pq-bar"><i style="width:${pct(t.min,t.goalMin)}%"></i></div>`:''}</div>
      <div class="pq-meter"><b>${t.days}</b>${t.goalDays?` of ${t.goalDays}`:''} days<small>Days practiced</small>${t.goalDays?`<div class="pq-bar"><i style="width:${pct(t.days,t.goalDays)}%"></i></div>`:''}</div></div>`;
  }

  /* ---------- signature pad: strokes on a 300 x 100 grid ---------- */
  function sigSVG(strokes,w,h){
    const d=(strokes||[]).map(s=>{let p='';for(let i=0;i<s.length;i+=2)p+=(i?'L':'M')+s[i]+' '+s[i+1];if(s.length===2)p+='l.1 .1';return p;}).join('');
    return `<svg viewBox="0 0 300 100" ${w?`width="${w}" height="${h}"`:''} xmlns="http://www.w3.org/2000/svg"><path d="${d}" fill="none" stroke="#15233f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  function pad(el,initial){
    el.innerHTML=`<canvas width="900" height="300" aria-label="Signature pad"></canvas><div class="ln"></div><div class="hint">Sign here with a finger or mouse</div><button type="button">Clear</button>`;
    const cv=el.querySelector('canvas'),ctx=cv.getContext('2d');let strokes=JSON.parse(JSON.stringify(initial||[])),cur=null;
    const draw=()=>{ctx.clearRect(0,0,900,300);ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#15233f';
      strokes.forEach(s=>{ctx.beginPath();for(let i=0;i<s.length;i+=2){const x=s[i]*3,y=s[i+1]*3;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}if(s.length===2)ctx.lineTo(s[0]*3+.5,s[1]*3+.5);ctx.stroke();});
      el.querySelector('.hint').style.display=strokes.length?'none':'';};
    const pt=e=>{const r=cv.getBoundingClientRect();return [Math.round((e.clientX-r.left)/r.width*300),Math.round((e.clientY-r.top)/r.height*100)];};
    cv.onpointerdown=e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);cur=pt(e);strokes.push(cur);draw();};
    cv.onpointermove=e=>{if(!cur)return;const [x,y]=pt(e);const n=cur.length;if(Math.abs(x-cur[n-2])+Math.abs(y-cur[n-1])<2)return;cur.push(x,y);draw();};
    cv.onpointerup=cv.onpointercancel=()=>{cur=null;};
    el.querySelector('button').onclick=()=>{strokes=[];draw();};
    draw();
    return {get:()=>strokes.filter(s=>s.length),disable(){cv.style.pointerEvents='none';el.querySelector('button').hidden=true;}};
  }

  /* ---------- the student + parent form ---------- */
  /* opts: {plan, value:{log,parent,studentName}, locked, askName, draftKey, submitLabel, onSubmit(payload)} */
  function logForm(el,opts){
    css();
    const plan=opts.plan||{};const items=(plan.items||[]).map(i=>i.name);
    let draft=null;try{draft=opts.draftKey&&!opts.value?JSON.parse(localStorage.getItem(opts.draftKey)||'null'):null;}catch(e){}
    const v=opts.value||draft||{};
    let log=(v.log&&v.log.length?v.log:[{id:uid(),date:today(),min:'',what:items[0]||'',note:''}]).map(r=>({...r}));
    const parent=v.parent||{};const locked=!!opts.locked;
    const opt=(sel)=>[...items,'Something else'].map(n=>`<option ${n===sel?'selected':''}>${esc(n)}</option>`).join('');
    el.classList.add('pq');
    el.innerHTML=planHTML(plan)+
      (opts.askName?`<h4>Student</h4><div class="pq-sigf"><input data-sn placeholder="Student's first and last name" value="${esc(v.studentName||'')}" ${locked?'disabled':''}></div>`:'')+
      `<h4>Practice log</h4><div data-m></div><div class="pq-rowh"><span>Day</span><span>Minutes</span><span>What I practiced</span><span>Notes (optional)</span><span></span></div><div class="pq-rows" data-rows></div>
      ${locked?'':'<button type="button" class="pq-add" data-add>+ Add another practice</button>'}
      <h4>Parent or guardian</h4><div class="pq-sig">${locked&&parent.name?signedHTML(parent):`<label class="pq-chk"><input type="checkbox" data-ok ${parent.ok?'checked':''}> I saw or heard this practice, and these times are right.</label>
        <div class="pq-sigf"><input data-pn placeholder="Parent or guardian name" value="${esc(parent.name||'')}"><div class="pq-pad" data-pad></div></div>`}</div>
      ${locked?'':`<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button type="button" class="btn gold" data-go>${esc(opts.submitLabel||'Turn in to my teacher')}</button>${opts.draftKey?'<span style="font-size:13px;color:#5b6573;align-self:center">Your log saves on this device as you go.</span>':''}</div>`}`;
    const rowsEl=el.querySelector('[data-rows]');
    const sp=!locked&&el.querySelector('[data-pad]')?pad(el.querySelector('[data-pad]'),parent.sig):null;
    const save=()=>{if(!opts.draftKey||locked)return;try{localStorage.setItem(opts.draftKey,JSON.stringify(read(true)));}catch(e){}};
    const drawM=()=>{el.querySelector('[data-m]').innerHTML=meters(totals(log,plan));};
    function drawRows(){
      rowsEl.innerHTML=log.map((r,i)=>`<div class="pq-row" data-i="${i}"><input type="date" data-k="date" value="${esc(r.date)}" ${locked?'disabled':''}><input type="number" min="0" max="600" inputmode="numeric" data-k="min" value="${esc(r.min)}" placeholder="min" ${locked?'disabled':''}>
        ${items.length?`<select class="w" data-k="what" ${locked?'disabled':''}>${opt(r.what)}</select>`:`<input class="w" data-k="what" value="${esc(r.what)}" placeholder="What did you practice?" ${locked?'disabled':''}>`}
        <input class="n" data-k="note" value="${esc(r.note)}" placeholder="${items.length?'Anything tricky?':'Notes'}" ${locked?'disabled':''}>${locked||log.length<2?'<span></span>':`<button type="button" class="x" data-del="${i}" aria-label="Remove this row">&times;</button>`}</div>`).join('');
      rowsEl.querySelectorAll('[data-k]').forEach(inp=>inp.oninput=inp.onchange=()=>{const i=+inp.closest('[data-i]').dataset.i;log[i][inp.dataset.k]=inp.value;drawM();save();});
      rowsEl.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{log.splice(+b.dataset.del,1);drawRows();drawM();save();});
    }
    const add=el.querySelector('[data-add]');if(add)add.onclick=()=>{const last=log[log.length-1];let nd=today();if(last&&last.date){const [y,m,d]=last.date.split('-').map(Number);const x=new Date(y,m-1,d+1);nd=new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);}
      log.push({id:uid(),date:nd,min:'',what:items[0]||'',note:''});drawRows();drawM();save();rowsEl.lastElementChild.querySelector('[data-k=min]').focus();};
    function read(loose){
      const pn=el.querySelector('[data-pn]'),ok=el.querySelector('[data-ok]'),sn=el.querySelector('[data-sn]');
      return {studentName:sn?sn.value.trim():v.studentName,log:log.map(r=>({...r,min:r.min===''?'':Number(r.min)})),parent:{name:pn?pn.value.trim():'',ok:ok?ok.checked:false,sig:sp?sp.get():[],at:loose?parent.at:Date.now()}};
    }
    ['[data-pn]','[data-ok]','[data-sn]'].forEach(s=>{const e=el.querySelector(s);if(e)e.addEventListener('input',save);});
    if(sp)el.querySelector('[data-pad] canvas').addEventListener('pointerup',save);
    const go=el.querySelector('[data-go]');if(go)go.onclick=async()=>{
      const r=read();const filled=r.log.filter(x=>Number(x.min)>0);
      const warn=m=>{(opts.toast||alert)(m);};
      if(opts.askName&&!r.studentName)return warn('Add the student\'s name');
      if(!filled.length)return warn('Add at least one day with minutes');
      if(plan.needSig!==false){if(!r.parent.ok)return warn('A parent or guardian needs to check the box');if(!r.parent.name)return warn('Add the parent or guardian name');if(!r.parent.sig.length)return warn('A parent or guardian needs to sign');}
      r.log=filled;r.totals=totals(filled,plan);
      const res=await opts.onSubmit(r);
      if(res!==false&&opts.draftKey){try{localStorage.removeItem(opts.draftKey);}catch(e){}}
    };
    drawRows();drawM();
  }
  function signedHTML(p){
    return `<div class="pq-signed">${p.sig&&p.sig.length?sigSVG(p.sig):''}<div><b>${esc(p.name||'')}</b><div style="font-size:13px;color:#5b6573">Parent or guardian${p.at?' · signed '+esc(fmtWhen(p.at)):''}</div>${p.ok?'<div style="font-size:13px;margin-top:4px">Confirmed the practice times are right.</div>':''}</div></div>`;
  }
  /* read-only view for teachers */
  function view(sub,plan){
    css();plan=plan||{};const log=(sub.log||[]).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));const t=totals(log,plan);
    const by=Object.entries(t.by).sort((a,b)=>b[1]-a[1]);
    return `<div class="pq">${meters(t)}
      ${by.length?`<h4>Time on each item</h4><div class="pq-chords">${by.map(([k,m])=>`<span>${esc(k)}<small>${m} min</small></span>`).join('')}</div>`:''}
      <h4>Practice log</h4><table class="pq-t"><thead><tr><th>Day</th><th>Minutes</th><th>What</th><th>Notes</th></tr></thead><tbody>${log.map(r=>`<tr><td>${esc(fmtDay(r.date))}</td><td>${esc(r.min)}</td><td>${esc(r.what)}</td><td>${esc(r.note||'')}</td></tr>`).join('')||'<tr><td colspan="4">No practice logged.</td></tr>'}</tbody></table>
      ${sub.parent&&sub.parent.name?signedHTML(sub.parent):'<p><span class="pq-tag no">Not signed by a parent</span></p>'}</div>`;
  }
  function summary(sub){const t=sub.totals||totals(sub.log,{});return `${t.min} min · ${t.days} day${t.days===1?'':'s'}${sub.parent&&sub.parent.sig&&sub.parent.sig.length?' · signed':''}`;}
  function plainText(sub,plan){
    const t=totals(sub.log,plan||{});
    return [`Practice log${plan&&plan.title?': '+plan.title:''}`,sub.studentName?`Student: ${sub.studentName}`:'',`Total: ${t.min} minutes on ${t.days} day${t.days===1?'':'s'}${t.goalMin?` (goal ${t.goalMin} minutes)`:''}`,'',
      ...(sub.log||[]).map(r=>`${fmtDay(r.date)}: ${r.min} min, ${r.what}${r.note?' ('+r.note+')':''}`),'',
      sub.parent&&sub.parent.name?`Signed by ${sub.parent.name}, parent or guardian`:'Not signed'].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n');
  }

  /* ---------- Strung (formerly Strung) progress ---------- */
  function cfRead(name){
    const g=k=>{try{const v=localStorage.getItem('chordflash.'+k);return v?JSON.parse(v):null;}catch(e){return null;}};
    const titles=g('titles')||{};const best=g('tabbest')||{};const days=g('days')||{};
    const inst={};
    [['guitar','Guitar',''],['bass','Bass','bass.'],['ukulele','Ukulele','ukulele.'],['violin','Violin','violin.'],['viola','Viola','viola.'],['cello','Cello','cello.'],['dbass','Double bass','dbass.']].forEach(([id,label,pre])=>{
      const h=g(pre+'history')||{};
      const chords=Object.entries(h).filter(([,v])=>v&&v.n).map(([c,v])=>({name:c,n:v.n,ok:v.ok,acc:Math.round(v.ok/v.n*100),avg:v.ok?Math.round(v.t/v.ok*10)/10:null})).sort((a,b)=>b.n-a.n);
      const tabs=Object.entries(best).filter(([k])=>k.startsWith(id+'.')).map(([k,v])=>{const sid=k.slice(id.length+1);return {id:sid,title:titles[sid]||sid.replace(/^w-/,'').replace(/-/g,' '),acc:Math.round((v.acc||0)*100),speed:Math.round((v.speed||1)*100),mode:v.mode};}).sort((a,b)=>b.acc-a.acc);
      const nh=g(pre+'notehist')||{};const notes=Object.entries(nh).filter(([,v])=>v&&v.n).map(([k,v])=>({name:k,n:v.n,ok:v.ok,acc:Math.round(v.ok/v.n*100)}));
      const ints=(g('intonation')||[]).filter(x=>x.inst===id).slice(0,8);
      if(chords.length||tabs.length||notes.length||ints.length)inst[id]={label,chords,tabs,notes,ints};
    });
    const dk=Object.keys(days).sort();const since=new Date(Date.now()-13*864e5);const s0=new Date(since-since.getTimezoneOffset()*6e4).toISOString().slice(0,10);
    const recent=dk.filter(d=>d>=s0);
    const secs=recent.reduce((a,d)=>a+(days[d].secs||0),0);
    return {kind:'chordflash',app:'Strung',name:name||'',at:Date.now(),inst,recentDays:recent.length,recentMin:Math.round(secs/60),lastDay:dk[dk.length-1]||null,daysLog:recent.map(d=>({date:d,...days[d]}))};
  }
  function cfStats(rep){let n=0,ok=0;Object.values(rep.inst||{}).forEach(i=>i.chords.forEach(c=>{n+=c.n;ok+=c.ok;}));return {n,ok,acc:n?Math.round(ok/n*100):0};}
  function cfEmpty(rep){return !Object.keys(rep.inst||{}).length;}
  const cfInts=rep=>Object.values(rep.inst||{}).flatMap(i=>i.ints||[]);
  function cfHTML(rep){
    css();const st=cfStats(rep);
    const band=a=>a>=80?'ok':a>=50?'mid':'low';
    const ints=cfInts(rep);
    const intHTML=i=>(i.ints&&i.ints.length)?`<table class="pq-t" style="margin-top:10px"><thead><tr><th>Play your music</th><th>In tune</th><th>First try</th><th>Avg off</th><th>Drifts</th></tr></thead><tbody>${i.ints.map(x=>`<tr><td>${esc(x.title)}<div style="font-size:12px;color:#5b6573">${esc(fmtWhen(x.at))} · ${x.n} notes · A=${x.A}</div></td><td>${x.inTune}%</td><td>${x.firstTry}%</td><td>${x.avgAbs==null?'–':x.avgAbs+'¢'}</td><td style="font-size:13px">${(x.tend||[]).map(t=>`${esc(t.name)} ${t.mean>0?'+':''}${t.mean}¢`).join(', ')||'none'}</td></tr>`).join('')}</tbody></table>`:'';
    const noteHTML=i=>(i.notes&&i.notes.length)?`<p style="font-size:14px;margin:8px 0 0"><b>Staff notes:</b> ${i.notes.reduce((a,n)=>a+n.ok,0)} of ${i.notes.reduce((a,n)=>a+n.n,0)} right${i.notes.filter(n=>n.n>=3&&n.acc<70).length?'; still working on '+i.notes.filter(n=>n.n>=3&&n.acc<70).slice(0,6).map(n=>esc(n.name)).join(', '):''}</p>`:'';
    return `<div class="pq"><div class="pq-goal">${st.n?`<div class="pq-meter"><b>${st.acc}%</b><small>Chords played right (${st.ok} of ${st.n})</small></div>`:''}${ints.length?`<div class="pq-meter"><b>${Math.round(ints.reduce((a,x)=>a+x.inTune,0)/ints.length)}%</b><small>Notes in tune, across ${ints.length} Play your music session${ints.length>1?'s':''}</small></div>`:''}<div class="pq-meter"><b>${rep.recentDays||0}</b> day${rep.recentDays===1?"":"s"}<small>Practiced in the last 2 weeks${rep.recentMin?`, about ${rep.recentMin} minutes of chord time`:''}</small></div></div>
      ${Object.values(rep.inst||{}).map(i=>{const trouble=i.chords.filter(c=>c.n>=3&&c.acc<70).sort((a,b)=>a.acc-b.acc).slice(0,5);
        return `<h4>${esc(i.label)}</h4>${i.chords.length?`<div class="pq-chords">${i.chords.map(c=>`<span class="${band(c.acc)}">${esc(c.name)}<small>${c.acc}% of ${c.n}${c.avg?` · ${c.avg}s`:''}</small></span>`).join('')}</div>`:''}
        ${trouble.length?`<p style="font-size:14px;margin:8px 0 0"><b>Still working on:</b> ${trouble.map(c=>esc(c.name)).join(', ')}</p>`:''}
        ${noteHTML(i)}${intHTML(i)}
        ${i.tabs.length?`<table class="pq-t" style="margin-top:10px"><thead><tr><th>Tab song</th><th>Best score</th><th>Speed</th></tr></thead><tbody>${i.tabs.map(t=>`<tr><td>${esc(t.title)}</td><td>${t.acc}%</td><td>${t.speed}%${t.mode==='play'?', play along':''}</td></tr>`).join('')}</tbody></table>`:''}`;}).join('')||'<p>No Strung practice on this device yet.</p>'}
      <p style="font-size:12px;color:#5b6573;margin-top:10px">Chord percent is how often the chord was played right; seconds is the average time to play it. In tune means within the student's chosen tolerance (10 cents unless changed); 100 cents is a half step.${rep.at?' Report made '+esc(fmtWhen(rep.at))+'.':''}</p></div>`;
  }
  function cfText(rep){
    const st=cfStats(rep);const L=[`Strung progress report${rep.name?' for '+rep.name:''}`,st.n?`Chords played right: ${st.acc}% (${st.ok} of ${st.n})`:'',`Days practiced in the last 2 weeks: ${rep.recentDays||0}`];
    Object.values(rep.inst||{}).forEach(i=>{L.push('',i.label.toUpperCase());if(i.chords.length)L.push('Chords: '+i.chords.map(c=>`${c.name} ${c.acc}%`).join(', '));
      const tr=i.chords.filter(c=>c.n>=3&&c.acc<70).map(c=>c.name);if(tr.length)L.push('Still working on: '+tr.join(', '));
      i.tabs.forEach(t=>L.push(`Tab: ${t.title}, best ${t.acc}% at ${t.speed}% speed`));
      if(i.notes&&i.notes.length)L.push(`Staff notes: ${i.notes.reduce((a,n)=>a+n.ok,0)} of ${i.notes.reduce((a,n)=>a+n.n,0)} right`);
      (i.ints||[]).forEach(x=>L.push(`Play your music: ${x.title}, ${x.inTune}% in tune, ${x.firstTry}% right on first try, average ${x.avgAbs==null?'-':x.avgAbs} cents off${(x.tend||[]).length?'; drifts: '+x.tend.map(t=>`${t.name} ${t.mean>0?'+':''}${t.mean}`).join(', '):''}`));});
    return L.join('\n');
  }

  /* ---------- share codes for the no-account link mode ---------- */
  const b64u=u8=>{let s='';u8.forEach(b=>s+=String.fromCharCode(b));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
  const unb64u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s);return Uint8Array.from(b,c=>c.charCodeAt(0));};
  async function pipe(u8,stream){const r=new Response(new Blob([u8]).stream().pipeThrough(stream));return new Uint8Array(await r.arrayBuffer());}
  async function encode(obj){const u8=new TextEncoder().encode(JSON.stringify(obj));
    if(window.CompressionStream){try{return 'z'+b64u(await pipe(u8,new CompressionStream('deflate-raw')));}catch(e){}}return 'j'+b64u(u8);}
  async function decode(code){if(!code)return null;try{let u8=unb64u(code.slice(1));if(code[0]==='z')u8=await pipe(u8,new DecompressionStream('deflate-raw'));return JSON.parse(new TextDecoder().decode(u8));}catch(e){return null;}}

  window.Practiced={css,esc,today,fmtDay,fmtWhen,parseItems,itemsText,totals,planHTML,logForm,view,summary,plainText,signedHTML,sigSVG,cfRead,cfHTML,cfText,cfStats,cfEmpty,encode,decode};
})();
