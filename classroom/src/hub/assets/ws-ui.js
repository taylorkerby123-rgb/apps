/* Worksheet generator screen (used in the Teacher Portal and the public /teachers/worksheets/ page) */
(function(){
  const esc=s=>UI.esc(s);
  function mount(el,{onAssign,onSave,signedIn=true,initial}={}){
    const W=Worksheets;
    const VK='ayh.visuals.v1',vis=()=>{try{return JSON.parse(localStorage.getItem(VK)||'[]')}catch(e){return []}};
    const st={custom:[],pics:new Set(),only:false,subject:'math',grade:initial&&initial.grade||'3',codes:new Set(initial&&initial.codes||['3.OA.C.7']),count:20,cols:0,title:'',key:true,name:true,work:false,mix:true,seed:null,ws:null};
    el.innerHTML=`
      <div class="ws-layout ws-fit">
        <div class="panel no-print ws-side">
          <div class="ws-r3">
            <div class="field"><label class="f">Subject</label><select data-subj>${Object.entries(W.SUBJECTS||{math:{label:'Math'}}).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join('')}</select></div>
            <div class="field"><label class="f">Problems</label><select data-count>${[6,10,12,15,20,24,30,40].map(n=>`<option ${n===20?'selected':''}>${n}</option>`).join('')}</select></div>
            <div class="field"><label class="f">Columns</label><select data-cols><option value="0">Auto</option><option>1</option><option>2</option><option>3</option><option>4</option></select></div>
          </div>
          <div class="field"><label class="f">Grade</label><div class="chips" data-grades></div></div>
          <div class="field"><label class="f">Standards <span class="muted" style="font-weight:400">(pick one or more)</span></label><div class="std-list" data-stds></div><div class="help" data-picked></div></div>
          <details class="ws-picbox" data-picbox><summary>Pictures from your diagrams <span data-piccount></span></summary><div class="ws-pics" data-pics></div>
            <label class="check" data-onlyrow style="display:none"><input type="checkbox" data-only> Only the picture questions</label></details>
          <div class="ws-own-box"><button type="button" class="btn sm line" data-addown style="width:100%">+ Add a question, text, or diagram</button><p class="tiny muted" style="margin:6px 0 0">Or click anywhere on the worksheet to add it right there.</p></div>
          <div class="field"><label class="f">Title</label><input type="text" data-title placeholder="Auto from the standards"></div>
          <div class="ws-opts">
            <label class="check"><input type="checkbox" data-key checked> Answer key</label>
            <label class="check"><input type="checkbox" data-name checked> Name line</label>
            <label class="check"><input type="checkbox" data-work> Work space</label>
            <label class="check"><input type="checkbox" data-mix checked> Mix types</label>
          </div>
        </div>
        <div class="ws-main">
          <div class="ws-bar no-print">
            <button class="btn sm line" data-gen title="Same standards, new numbers">↻ New version</button>
            <span class="sp"></span>
            ${signedIn?'<button class="btn sm" data-saveprint>Save and print</button><button class="btn sm ghost" data-save>Save only</button><button class="btn sm ghost" data-print>Print only</button><button class="btn sm gold" data-assign>Assign to students</button>':'<button class="btn sm" data-print>Print</button><a class="btn sm gold" href="/teachers/hub/#/worksheets">Sign in to save or assign</a>'}
          </div>
          <div class="ws-scroll"><div data-preview></div></div>
        </div>
      </div>`;
    /* keep both columns inside the window, below any sticky bars */
    const fit=()=>{const bars=[...document.querySelectorAll('.ayh-nav,.subbar')].filter(b=>getComputedStyle(b).position==='sticky'||getComputedStyle(b).position==='fixed');
      const top=Math.max(0,...bars.map(b=>b.getBoundingClientRect().bottom))+12;const lay=el.querySelector('.ws-fit');if(lay)lay.style.setProperty('--ws-top',Math.round(top)+'px');};
    fit();setTimeout(fit,300);window.addEventListener('resize',fit);
    const q=s=>el.querySelector(s);
    const subjOf=x=>x.subject||'math';
    function drawGrades(){
      const gs=(W.SUBJECTS?W.SUBJECTS[st.subject].grades:W.GRADES);
      q('[data-grades]').innerHTML=gs.map(g=>`<button class="chip" data-g="${g}">${g==='HS'?'HS Alg':g}</button>`).join('');
      el.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{st.grade=b.dataset.g;st.codes=new Set([W.STANDARDS.find(x=>subjOf(x)===st.subject&&x.grade===st.grade).code]);gen();});
    }
    function drawStds(){
      el.querySelectorAll('[data-g]').forEach(b=>b.classList.toggle('on',b.dataset.g===st.grade));
      const list=W.STANDARDS.filter(s=>subjOf(s)===st.subject&&s.grade===st.grade);
      q('[data-stds]').innerHTML=`<div class="grade">${W.GRADE_NAMES[st.grade]}</div>`+list.map(s=>`<label><input type="checkbox" value="${s.code}" ${st.codes.has(s.code)?'checked':''}><code>${s.code}</code><span>${esc(s.title)}</span></label>`).join('');
      q('[data-stds]').querySelectorAll('input').forEach(i=>i.onchange=()=>{i.checked?st.codes.add(i.value):st.codes.delete(i.value);st.seed=null;gen();});
      const picked=[...st.codes];
      q('[data-picked]').textContent=picked.length?'Selected: '+picked.join(', '):'Pick at least one standard.';
    }
    const APPS={kneebone:['Kneebone','/kneebone/'],calcupix:['Calcupix','/calcupix/'],besharp:['Be Sharp','/besharp/']};
    function drawPics(){
      const L=vis();
      q('[data-piccount]').textContent=L.length?`(${L.length})`:'';if(L.length&&!st.picOpened){q('[data-picbox]').open=true;st.picOpened=true}
      q('[data-pics]').innerHTML=(L.length?L.map(v=>`<button type="button" class="ws-pic${st.pics.has(v.id)?' on':''}" data-pic="${esc(v.id)}" title="${esc(v.title||'')}"><span class="wsp-pv">${v.svg}</span><b>${esc(v.title||APPS[v.app]&&APPS[v.app][0]||'Picture')}</b><small>${esc((APPS[v.app]||['Picture'])[0])} · ${(v.key||[]).length} label${(v.key||[]).length===1?'':'s'}</small><i data-del="${esc(v.id)}" title="Remove from this list" aria-label="Remove">×</i></button>`).join(''):`<p class="tiny muted" style="margin:0">Nothing sent yet. Build a diagram, then choose <b>Export</b> and <b>Send to Hand-it-Out</b>.</p>`)
        +`<div class="ws-picapps">${Object.values(APPS).map(([n,u])=>`<a class="btn xs line" href="${u}" target="_blank" rel="noopener">Open ${n} ↗</a>`).join('')}</div>`;
      q('[data-onlyrow]').style.display=st.pics.size?'':'none';
      el.querySelectorAll('[data-pic]').forEach(b=>b.onclick=e=>{const d=e.target.closest('[data-del]');if(d){const id=d.dataset.del;try{localStorage.setItem(VK,JSON.stringify(vis().filter(x=>x.id!==id)))}catch(_){};st.pics.delete(id);drawPics();gen(true);return}
        st.pics.has(b.dataset.pic)?st.pics.delete(b.dataset.pic):st.pics.add(b.dataset.pic);drawPics();gen(true);});
    }
    window.addEventListener('storage',e=>{if(e.key===VK)drawPics()});
    window.addEventListener('focus',()=>{if(el.isConnected)drawPics()});
    /* the teacher's own questions, text, and headings */
    const baseLen=()=>st.ws?st.ws.problems.filter(p=>!p._cid).length:0;
    function ownEditor(item,at,beforeId){
      const it=item||{id:'c'+Date.now().toString(36),kind:'q',text:'',answer:'',alt:'',at};
      const m=UI.modal(`<h2 style="margin-top:0">${item?'Edit':'Add'} your own</h2>
        <div class="seg ws-kind" role="radiogroup">${[['q','Question'],['diagram','Diagram'],['text','Directions or text'],['heading','Heading']].map(([k,l])=>`<button type="button" data-k="${k}" aria-pressed="${it.kind===k}">${l}</button>`).join('')}</div>
        <div data-donly style="margin-top:12px">
          <label class="f">Pick a diagram</label>
          <div class="ws-pics ws-dpick">${vis().length?vis().map(v=>`<button type="button" class="ws-pic${it.vis&&it.vis.svg===v.svg?' on':''}" data-dv="${esc(v.id)}"><span class="wsp-pv">${v.svg}</span><b>${esc(v.title||'Picture')}</b><small>${esc((APPS[v.app]||['Picture'])[0])} · ${(v.key||[]).length} label${(v.key||[]).length===1?'':'s'}</small></button>`).join(''):`<p class="tiny muted" style="margin:0;grid-column:1/-1">Nothing sent yet. Build a diagram in Kneebone, Calcupix, or Be Sharp, then choose <b>Export</b> and <b>Send to Hand-it-Out</b>.</p>`}${it.vis&&!vis().some(v=>v.svg===it.vis.svg)?`<button type="button" class="ws-pic on" data-dv="__kept"><span class="wsp-pv">${it.vis.svg}</span><b>${esc(it.vis.title||'This diagram')}</b><small>Already on this sheet</small></button>`:''}</div>
          <div class="field" style="margin-top:10px"><label class="f">Caption or directions <span class="muted" style="font-weight:400">(optional)</span></label><input type="text" data-cap value="${esc(it.caption||'')}" placeholder="Like: Use the diagram to answer questions 4 to 7."></div>
          <label class="check" data-labrow><input type="checkbox" data-labs ${it.labels!==false?'checked':''}> Turn its numbered labels into fill-in questions</label>
          <label class="f" style="margin-top:10px">Your questions about it</label>
          <div data-qrows></div>
          <button type="button" class="btn xs line" data-addq>+ Add a question</button>
        </div>
        <div class="field" data-txonly style="margin-top:12px"><label class="f" data-tl>Question</label><textarea data-tx rows="3" style="width:100%">${esc(it.text)}</textarea></div>
        <div data-qonly><div class="row"><div class="field"><label class="f">Answer <span class="muted" style="font-weight:400">(optional)</span></label><input type="text" data-an value="${esc(it.answer||'')}" placeholder="Leave blank to grade it yourself"></div>
          <div class="field"><label class="f">Also accept</label><input type="text" data-alt value="${esc(it.alt||'')}" placeholder="Other answers, separated by commas"></div></div>
          <p class="tiny muted" style="margin:0">With an answer, students get a blank and it grades itself. Without one, they get lines to write on and you grade it.</p></div>
        <div class="btn-row" style="margin-top:16px;justify-content:space-between">${item?'<button class="btn ghost sm" data-rm style="color:#b3261e">Remove</button>':'<span></span>'}<span class="btn-row"><button class="btn line sm" data-cancel>Cancel</button><button class="btn gold sm" data-ok>${item?'Save':'Add to the worksheet'}</button></span></div>`,{wide:true});
      let kind=it.kind;
      let dvis=it.vis||null; const qs=(it.qs&&it.qs.length?it.qs:[{text:'',answer:''}]).map(x=>Object.assign({},x));
      const drawQ=()=>{m.querySelector('[data-qrows]').innerHTML=qs.map((x,i)=>`<div class="ws-qrow"><textarea rows="2" data-qt="${i}" placeholder="Question ${i+1}">${esc(x.text||'')}</textarea><input type="text" data-qa="${i}" value="${esc(x.answer||'')}" placeholder="Answer (optional)"><button type="button" data-qx="${i}" aria-label="Remove question" title="Remove">×</button></div>`).join('');
        m.querySelectorAll('[data-qt]').forEach(t=>t.oninput=()=>qs[+t.dataset.qt].text=t.value);m.querySelectorAll('[data-qa]').forEach(t=>t.oninput=()=>qs[+t.dataset.qa].answer=t.value);
        m.querySelectorAll('[data-qx]').forEach(b=>b.onclick=()=>{qs.splice(+b.dataset.qx,1);if(!qs.length)qs.push({text:'',answer:''});drawQ()});};
      drawQ(); m.querySelector('[data-addq]').onclick=()=>{qs.push({text:'',answer:''});drawQ();const t=m.querySelectorAll('[data-qt]');t[t.length-1].focus()};
      const showLab=()=>{m.querySelector('[data-labrow]').style.display=dvis&&(dvis.key||[]).length?'':'none'};showLab();
      m.querySelectorAll('[data-dv]').forEach(b=>b.onclick=()=>{m.querySelectorAll('[data-dv]').forEach(x=>x.classList.toggle('on',x===b));if(b.dataset.dv!=='__kept'){const v=vis().find(x=>x.id===b.dataset.dv);dvis=v?{svg:v.svg,title:v.title,key:v.key||[],keyLabel:v.keyLabel||null,app:v.app}:null}showLab()});
      const setK=k=>{kind=k;m.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));m.querySelector('[data-qonly]').style.display=k==='q'?'':'none';m.querySelector('[data-donly]').style.display=k==='diagram'?'':'none';m.querySelector('[data-txonly]').style.display=k==='diagram'?'none':'';m.querySelector('[data-tl]').textContent=k==='q'?'Question':k==='heading'?'Heading':'Text';};
      setK(kind); m.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>setK(b.dataset.k));
      setTimeout(()=>{const t=m.querySelector('[data-tx]');t&&t.focus()},50);
      m.querySelector('[data-cancel]').onclick=()=>m.close();
      if(item) m.querySelector('[data-rm]').onclick=()=>{st.custom=st.custom.filter(c=>c.id!==it.id);m.close();gen(true);};
      m.querySelector('[data-ok]').onclick=()=>{
        if(kind==='diagram'){if(!dvis){m.querySelector('.ws-dpick').classList.add('need');return}
          Object.assign(it,{kind,vis:dvis,caption:m.querySelector('[data-cap]').value.trim(),labels:m.querySelector('[data-labs]').checked,qs:qs.filter(x=>String(x.text||'').trim()),text:''});
          if(!item) addAt(it,beforeId); m.close(); gen(true); return;}
        const text=m.querySelector('[data-tx]').value.trim();if(!text){m.querySelector('[data-tx]').focus();return}
        Object.assign(it,{kind,text,answer:kind==='q'?m.querySelector('[data-an]').value.trim():'',alt:kind==='q'?m.querySelector('[data-alt]').value.trim():''});
        if(!item) addAt(it,beforeId); m.close(); gen(true);};
    }
    const addAt=(it,beforeId)=>{const i=beforeId?st.custom.findIndex(c=>c.id===beforeId):-1;if(i>=0)st.custom.splice(i,0,it);else st.custom.push(it)};
    /* click anywhere on the sheet to add at that spot; a gold line shows where it will go */
    function spotAt(sheet,x,y){
      const kids=[...sheet.querySelectorAll('.probs > [data-base], .probs > [data-cid]')];
      for(const k of kids){const r=k.getBoundingClientRect();
        if(y<r.top+r.height/2&&!(y>=r.top&&x>r.left+r.width*.6&&r.width<sheet.clientWidth*.8)) return {el:k,before:true};
        if(y>=r.top&&y<=r.bottom&&x<r.left+r.width/2&&r.width<sheet.clientWidth*.8) return {el:k,before:true};}
      return {el:kids[kids.length-1]||null,before:false};
    }
    function anchorOf(sp){
      if(!sp.el||!sp.before) return {at:null,beforeId:null};
      if(sp.el.dataset.base!=null) return {at:+sp.el.dataset.base,beforeId:null};
      const c=st.custom.find(x=>x.id===sp.el.dataset.cid); return c?{at:c.at,beforeId:c.id}:{at:null,beforeId:null};
    }
    function bindOwn(){
      const sheet=q('[data-preview] .sheet'); if(sheet){
        let caret=sheet.querySelector('.ws-caret'); if(!caret){caret=document.createElement('div');caret.className='ws-caret no-print';caret.innerHTML='<span>Click to add here</span>';sheet.appendChild(caret)}
        const skip=t=>t.closest('button,a,input,textarea,select,.ws-cb');
        sheet.onmousemove=e=>{if(skip(e.target)){caret.style.display='none';return}const sp=spotAt(sheet,e.clientX,e.clientY),sr=sheet.getBoundingClientRect();
          if(!sp.el){caret.style.display='none';return}const r=sp.el.getBoundingClientRect(),y=(sp.before?r.top-7:r.bottom+5)-sr.top;
          Object.assign(caret.style,{display:'block',top:y+'px',left:(r.left-sr.left)+'px',width:(sp.before?r.width:sheet.clientWidth-(r.left-sr.left)-40)+'px'})};
        sheet.onmouseleave=()=>caret.style.display='none';
        sheet.onclick=e=>{if(skip(e.target))return;const a=anchorOf(spotAt(sheet,e.clientX,e.clientY));ownEditor(null,a.at,a.beforeId)};
      }
      const pv=q('[data-preview]');
      pv.querySelectorAll('[data-ins]').forEach(b=>b.onclick=()=>ownEditor(null,b.dataset.ins==='end'?null:+b.dataset.ins));
      pv.querySelectorAll('[data-cedit]').forEach(b=>b.onclick=()=>{const c=st.custom.find(x=>x.id===b.dataset.cedit);if(c)ownEditor(c,c.at)});
      pv.querySelectorAll('[data-cdel]').forEach(b=>b.onclick=()=>{st.custom=st.custom.filter(x=>x.id!==b.dataset.cdel);gen(true)});
    }
    function gen(keepSeed){
      if(!keepSeed) st.seed=null;
      const codes=[...st.codes], picked=vis().filter(v=>st.pics.has(v.id));
      if(!codes.length&&!picked.length&&!st.custom.length){q('[data-preview]').innerHTML='<div class="empty"><b>Pick a standard or a picture</b>Choose standards on the left, or a picture from Kneebone, Calcupix, or Be Sharp.</div>';st.ws=null;return;}
      if(codes.length&&!(st.only&&(picked.length||st.custom.length))) st.ws=W.build({codes,count:st.count,seed:st.seed||undefined,title:st.title||undefined,mix:st.mix});
      else st.ws={seed:st.seed||Math.floor(Math.random()*1e9),subject:'picture',title:st.title||(picked.length===1&&picked[0].title)||(picked.length?'Label the picture':'Worksheet'),codes:[],grade:st.grade,directions:picked.length?'Use the picture to fill in each blank.':'Answer each question.',cols:2,problems:[]};
      if(picked.length&&W.addVisuals){W.addVisuals(st.ws,picked);if(!codes.length||st.only)st.ws.directions='Use the picture to fill in each blank.';else st.ws.directions='Use the picture to fill in the labels, then '+st.ws.directions.charAt(0).toLowerCase()+st.ws.directions.slice(1);}
      if(W.applyCustom) W.applyCustom(st.ws,st.custom);
      st.seed=st.ws.seed;
      q('[data-preview]').innerHTML=W.render(st.ws,{key:st.key,name:st.name,cols:st.cols||undefined,work:st.work,edit:true});bindOwn();
      drawStds();
    }
    q('[data-subj]').onchange=e=>{st.subject=e.target.value;const gs=W.SUBJECTS[st.subject].grades;st.grade=gs.includes(st.grade)?st.grade:gs[Math.min(3,gs.length-1)];if(!W.STANDARDS.some(x=>subjOf(x)===st.subject&&x.grade===st.grade))st.grade=gs[0];st.codes=new Set([W.STANDARDS.find(x=>subjOf(x)===st.subject&&x.grade===st.grade).code]);drawGrades();gen();};
    q('[data-count]').onchange=e=>{st.count=+e.target.value;gen();};
    q('[data-cols]').onchange=e=>{st.cols=+e.target.value;gen(true);};
    q('[data-title]').oninput=e=>{st.title=e.target.value.trim();gen(true);};
    q('[data-key]').onchange=e=>{st.key=e.target.checked;gen(true);};
    q('[data-name]').onchange=e=>{st.name=e.target.checked;gen(true);};
    q('[data-work]').onchange=e=>{st.work=e.target.checked;gen(true);};
    q('[data-mix]').onchange=e=>{st.mix=e.target.checked;gen(true);};
    q('[data-gen]').onclick=()=>gen();
    q('[data-addown]').onclick=()=>{const picQs=st.ws?st.ws.problems.filter(p=>!p._cid&&p.std==='picture').length:0;ownEditor(null,picQs);};
    q('[data-only]').onchange=e=>{st.only=e.target.checked;gen(true);};
    q('[data-print]').onclick=()=>window.print();
    if(q('[data-assign]')) q('[data-assign]').onclick=()=>st.ws&&onAssign&&onAssign(st.ws);
    if(q('[data-save]')) q('[data-save]').onclick=()=>st.ws&&onSave&&onSave(st.ws);
    if(q('[data-saveprint]')) q('[data-saveprint]').onclick=async()=>{if(!st.ws||!onSave)return;await onSave(st.ws);setTimeout(()=>window.print(),150);};
    drawGrades();drawStds();drawPics();gen();
  }
  window.WSGen={mount};
})();
