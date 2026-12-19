/* Colloquy: video discussions drawn as a map of the class's ideas.
   - Each top-level video post is a node (its thumbnail, or the student's initials).
   - Key ideas the student names when posting float as words; posts that share an idea are tied to the same word.
   - Students connect their video to a classmate's ("builds on", "questions", ...). Those connections are colored arcs,
     stored on the connecting student's own post as links:[{to, rel}]. Replies show as faint gray threads.
   Colloquy.map(el, {posts, me, moderator, onOpen}) draws the map; Colloquy.placeModal(...) asks for ideas and connections. */
(function(){
  const esc=s=>UI.esc(s);
  const REL={
    builds:{label:'builds on',c:'#2F7A55'},
    agrees:{label:'agrees with',c:'#2B5FA8'},
    questions:{label:'questions',c:'#B8862A'},
    disagrees:{label:'pushes back on',c:'#B23B2E'},
    example:{label:'gives an example of',c:'#6B3F8E'},
    reply:{label:'replied to',c:'#9AA0A8'}
  };
  const PALETTE=['#2F5E9E','#B5523A','#2F7A55','#6B3F8E','#B8862A','#1E5B57','#8A4A5C','#3B4470','#7A5A2E','#2B7A8C'];
  const norm=w=>String(w||'').toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu,'').replace(/\s+/g,' ').trim();
  const hashN=s=>{ let h=0; for(const ch of String(s)) h=(h*31+ch.charCodeAt(0))|0; return h>>>0; };

  /* A small square thumbnail from the first second of a recorded video (stored on the post). */
  function thumbFrom(blob){
    return new Promise(res=>{
      try{
        const v=document.createElement('video'); v.muted=true; v.playsInline=true; v.preload='auto';
        const url=URL.createObjectURL(blob); let done=false;
        const finish=x=>{ if(done) return; done=true; URL.revokeObjectURL(url); res(x); };
        v.onloadeddata=()=>{ try{ v.currentTime=Math.min(0.8,(v.duration||1)/3); }catch(e){ finish(null); } };
        v.onseeked=()=>{ try{ const s=Math.min(v.videoWidth,v.videoHeight); const c=document.createElement('canvas'); c.width=c.height=128;
          c.getContext('2d').drawImage(v,(v.videoWidth-s)/2,(v.videoHeight-s)/2,s,s,0,0,128,128); finish(c.toDataURL('image/jpeg',0.72)); }catch(e){ finish(null); } };
        v.onerror=()=>finish(null); setTimeout(()=>finish(null),6000);
        v.src=url;
      }catch(e){ res(null); }
    });
  }

  /* Ask for key ideas and connections. Resolves {keywords, links} or null if cancelled. */
  function placeModal({title='Place your video on the map',tops,me,mine,suggest=[]}){
    return new Promise(resolve=>{
      let done=false;
      const others=tops.filter(p=>p.uid!==me.uid&&!p.hidden&&(!mine||p.id!==mine.id));
      const cur=mine||{keywords:[],links:[]};
      const m=UI.modal(`<h2 style="margin-right:30px">${esc(title)}</h2>
        <p class="small muted" style="margin-top:0">Name the big ideas in your video. Ideas your classmates also name link your videos together on the map.</p>
        <div class="field"><label class="f">Key ideas (up to 4, separated by commas)</label><input type="text" data-kw value="${esc((cur.keywords||[]).join(', '))}" placeholder="attachment, trust, first relationships">
          ${suggest.length?`<div class="chips" style="margin-top:8px">${suggest.slice(0,10).map(w=>`<button type="button" class="chip" data-sug="${esc(w)}">+ ${esc(w)}</button>`).join('')}</div><p class="help">Ideas already on the map. Tap one to add it.</p>`:''}</div>
        ${others.length?`<div class="field"><label class="f">Connect to classmates' videos (optional)</label><div class="cq-pick">${others.map(p=>{ const l=(cur.links||[]).find(x=>x.to===p.id);
          return `<div class="cq-row"><span class="cq-av" style="--c:${PALETTE[hashN(p.uid)%PALETTE.length]}">${p.thumb?`<img src="${esc(p.thumb)}" alt="">`:esc(UI.initials(p.name))}</span><div class="grow"><b>${esc(p.name)}</b><div class="tiny muted">${esc((p.keywords||[]).join(' · ')||UI.ago(p.createdAt))}</div></div>
            <select data-to="${esc(p.id)}"><option value="">Not connected</option>${Object.entries(REL).filter(([k])=>k!=='reply').map(([k,r])=>`<option value="${k}" ${l&&l.rel===k?'selected':''}>My video ${r.label} this</option>`).join('')}</select></div>`; }).join('')}</div></div>`:''}
        <div class="btn-row" style="justify-content:flex-end;margin-top:6px"><button class="btn gold" data-ok>Save to the map</button></div>`,{onClose:()=>{ if(!done) resolve(null); }});
      const kw=m.querySelector('[data-kw]');
      m.querySelectorAll('[data-sug]').forEach(b=>b.onclick=()=>{ const list=kw.value.split(',').map(s=>s.trim()).filter(Boolean); if(!list.map(norm).includes(norm(b.dataset.sug))&&list.length<4) list.push(b.dataset.sug); kw.value=list.join(', '); });
      m.querySelector('[data-ok]').onclick=()=>{
        const keywords=[...new Set(kw.value.split(',').map(s=>s.trim().replace(/\s+/g,' ')).filter(Boolean).map(s=>s.slice(0,40)))].slice(0,4);
        const links=[...m.querySelectorAll('[data-to]')].filter(s=>s.value).map(s=>({to:s.dataset.to,rel:s.value}));
        done=true; m.close(); resolve({keywords,links});
      };
    });
  }

  /* ---------- the map ---------- */
  function layout(nodes,edges,W,H){
    // seed positions on a circle so results are stable, then a short force simulation
    nodes.forEach((n,i)=>{ const a=(i/nodes.length)*Math.PI*2+(hashN(n.id)%100)/100; const r=(n.kind==='word'?0.25:0.38)*Math.min(W,H); n.x=W/2+Math.cos(a)*r; n.y=H/2+Math.sin(a)*r; n.vx=0; n.vy=0; });
    const byId=Object.fromEntries(nodes.map(n=>[n.id,n]));
    const sc=Math.max(0.8,Math.min(W,H)/430)*Math.max(0.75,Math.min(1.25,Math.sqrt(12/Math.max(4,nodes.length))));
    for(let it=0;it<420;it++){
      const t=1-it/360;
      for(let i=0;i<nodes.length;i++) for(let j=i+1;j<nodes.length;j++){
        const a=nodes[i], b=nodes[j]; let dx=b.x-a.x, dy=b.y-a.y; let d2=dx*dx+dy*dy+0.01; const d=Math.sqrt(d2);
        const min=(a.r+b.r)+(a.kind==='post'&&b.kind==='post'?54:18);
        const f=(a.kind==='post'&&b.kind==='post'?16000:a.kind==='word'&&b.kind==='word'?9000:7000)*sc*sc/d2+(d<min?(min-d)*0.6:0);
        dx/=d; dy/=d; a.vx-=dx*f; a.vy-=dy*f; b.vx+=dx*f; b.vy+=dy*f;
      }
      edges.forEach(e=>{ const a=byId[e.a], b=byId[e.b]; if(!a||!b) return; const dx=b.x-a.x, dy=b.y-a.y, d=Math.sqrt(dx*dx+dy*dy)||1;
        const L=(e.kind==='word'?105:e.kind==='reply'?200:175)*sc, k=e.kind==='word'?0.03:0.022; const f=(d-L)*k; a.vx+=dx/d*f; a.vy+=dy/d*f; b.vx-=dx/d*f; b.vy-=dy/d*f; });
      nodes.forEach(n=>{ n.vx+=(W/2-n.x)*0.003; n.vy+=(H/2-n.y)*0.005; n.x+=n.vx*0.55*t; n.y+=n.vy*0.55*t; n.vx*=0.6; n.vy*=0.6;
        n.x=Math.max(n.r+8,Math.min(W-n.r-8,n.x)); n.y=Math.max(n.r+22,Math.min(H-n.r-28,n.y)); });
    }
  }
  function map(el,{posts,me,moderator,onOpen}){
    const tops=posts.filter(p=>!p.parentId&&(!p.hidden||moderator||p.uid===me.uid));
    if(!tops.length){ el.innerHTML='<div class="empty"><b>The map is empty</b>Post the first video and it becomes the first idea on the map.</div>'; return; }
    const W=Math.max(320,el.clientWidth||900), H=Math.max(420,Math.min(680,Math.round(W*0.62)));
    const nodes=[], edges=[], words={};
    tops.forEach(p=>{ const reps=posts.filter(x=>x.parentId===p.id).length; const linkedIn=tops.filter(q=>(q.links||[]).some(l=>l.to===p.id)).length;
      nodes.push({id:'p:'+p.id,kind:'post',post:p,r:Math.min(44,30+reps*2+linkedIn*4)});
      (p.keywords||[]).forEach(w=>{ const k=norm(w); if(!k) return; (words[k]=words[k]||{label:w,posts:[]}).posts.push(p.id); }); });
    Object.entries(words).forEach(([k,w])=>{ const n=w.posts.length; const fs=Math.min(24,13+n*2.6); nodes.push({id:'w:'+k,kind:'word',label:w.label,count:n,fs,r:Math.max(16,w.label.length*fs*0.29)}); w.posts.forEach(pid=>edges.push({a:'p:'+pid,b:'w:'+k,kind:'word'})); });
    tops.forEach(p=>(p.links||[]).forEach(l=>{ if(tops.some(q=>q.id===l.to)) edges.push({a:'p:'+p.id,b:'p:'+l.to,kind:'link',rel:REL[l.rel]?l.rel:'builds'}); }));
    // replies from a student who also has a top post become a faint thread between the two posts
    posts.filter(x=>x.parentId).forEach(r=>{ const from=tops.find(q=>q.uid===r.uid); if(from&&from.id!==r.parentId&&!edges.some(e=>e.a==='p:'+from.id&&e.b==='p:'+r.parentId)) edges.push({a:'p:'+from.id,b:'p:'+r.parentId,kind:'reply',rel:'reply'}); });
    layout(nodes,edges,W,H);
    const byId=Object.fromEntries(nodes.map(n=>[n.id,n]));
    const used=[...new Set(edges.filter(e=>e.kind!=='word').map(e=>e.rel))];
    const curve=(a,b,bend)=>{ const mx=(a.x+b.x)/2, my=(a.y+b.y)/2, dx=b.x-a.x, dy=b.y-a.y; const cx=mx-dy*bend, cy=my+dx*bend; return {d:`M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`,cx,cy}; };
    const arrowAt=(a,b,cx,cy)=>{ // point on the curve where it meets the target's circle, for the arrowhead
      let lo=0.3, hi=1, t=0.5; for(let i=0;i<24;i++){ t=(lo+hi)/2; const x=(1-t)*(1-t)*a.x+2*(1-t)*t*cx+t*t*b.x, y=(1-t)*(1-t)*a.y+2*(1-t)*t*cy+t*t*b.y; if(Math.hypot(x-b.x,y-b.y)>b.r+7) lo=t; else hi=t; } t=lo;
      const x=(1-t)*(1-t)*a.x+2*(1-t)*t*cx+t*t*b.x, y=(1-t)*(1-t)*a.y+2*(1-t)*t*cy+t*t*b.y; const tx=2*(1-t)*(cx-a.x)+2*t*(b.x-cx), ty=2*(1-t)*(cy-a.y)+2*t*(b.y-cy); return {x,y,ang:Math.atan2(ty,tx)*180/Math.PI}; };
    const svgEdges=edges.map((e,i)=>{ const a=byId[e.a], b=byId[e.b]; if(!a||!b) return '';
      if(e.kind==='word'){ const c=curve(a,b,0.08); return `<path class="cq-e w" data-a="${esc(e.a)}" data-b="${esc(e.b)}" d="${c.d}"/>`; }
      const c=curve(a,b,0.18); const ar=arrowAt(a,b,c.cx,c.cy); const col=REL[e.rel].c;
      return `<g class="cq-e ${e.kind}" data-a="${esc(e.a)}" data-b="${esc(e.b)}"><path d="${c.d}" stroke="${col}"/>${e.kind==='link'?`<path class="ah" d="M0,0 L-10,-5 L-10,5 Z" style="fill:${col}" transform="translate(${ar.x.toFixed(1)},${ar.y.toFixed(1)}) rotate(${ar.ang.toFixed(1)})"/>`:''}<title>${esc(a.post.name)} ${esc(REL[e.rel].label)} ${esc(b.post.name)}</title></g>`; }).join('');
    const svgNodes=nodes.map(n=>{
      if(n.kind==='word') return `<g class="cq-n word" data-id="${esc(n.id)}" transform="translate(${n.x.toFixed(1)},${n.y.toFixed(1)})"><text text-anchor="middle" dominant-baseline="central" style="font-size:${n.fs}px">${esc(n.label)}</text></g>`;
      const p=n.post, col=PALETTE[hashN(p.uid)%PALETTE.length], first=(p.name||'').split(' ')[0];
      return `<g class="cq-n post ${p.uid===me.uid?'mine':''} ${p.hidden?'hid':''}" data-id="${esc(n.id)}" data-post="${esc(p.id)}" transform="translate(${n.x.toFixed(1)},${n.y.toFixed(1)})" tabindex="0" role="button" aria-label="${esc(p.name)}'s video">
        <circle class="halo" r="${n.r+7}"/><circle r="${n.r+3}" fill="${col}"/>
        <clipPath id="cqc-${esc(p.id)}"><circle r="${n.r}"/></clipPath>
        ${p.thumb?`<image href="${esc(p.thumb)}" x="${-n.r}" y="${-n.r}" width="${n.r*2}" height="${n.r*2}" clip-path="url(#cqc-${esc(p.id)})" preserveAspectRatio="xMidYMid slice"/>`:`<circle r="${n.r}" fill="#fff" opacity=".12"/><text class="ini" text-anchor="middle" dominant-baseline="central" style="font-size:${Math.round(n.r*0.62)}px">${esc(UI.initials(p.name))}</text>`}
        <g class="play" transform="translate(${(n.r*0.62).toFixed(1)},${(n.r*0.62).toFixed(1)})"><circle r="10"/><path d="M-3,-5 L5,0 L-3,5 Z"/></g>
        <text class="nm" y="${n.r+19}" text-anchor="middle">${esc(first)}${p.uid===me.uid?' (you)':''}</text></g>`; }).join('');
    el.innerHTML=`<div class="cq-wrap"><svg class="cq-map" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Map of the class's videos and ideas"><defs><radialGradient id="cqbg" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#FBF8F1"/><stop offset="1" stop-color="#EFEADF"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#cqbg)" rx="14"/>${svgEdges}${svgNodes}</svg>
      <div class="cq-key">${used.map(r=>`<span><i style="background:${REL[r].c}"></i>${esc(REL[r].label)}</span>`).join('')}<span><i class="wd"></i>shared idea</span><span class="muted">Drag to rearrange · Click a video to watch</span></div></div>`;
    const svg=el.querySelector('svg');
    // hover: light up a node and what it touches
    const focus=id=>{ svg.classList.toggle('focus',!!id); if(!id) return;
      const near=new Set([id]); edges.forEach(e=>{ if(e.a===id) near.add(e.b); if(e.b===id) near.add(e.a); });
      svg.querySelectorAll('.cq-n').forEach(g=>g.classList.toggle('on',near.has(g.dataset.id)));
      svg.querySelectorAll('.cq-e').forEach(g=>g.classList.toggle('on',g.dataset.a===id||g.dataset.b===id)); };
    svg.querySelectorAll('.cq-n').forEach(g=>{ g.addEventListener('mouseenter',()=>focus(g.dataset.id)); g.addEventListener('mouseleave',()=>focus(null)); });
    // drag to rearrange, click to open
    const pt=e=>{ const r=svg.getBoundingClientRect(); return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}; };
    let drag=null;
    svg.addEventListener('pointerdown',e=>{ const g=e.target.closest('.cq-n'); if(!g) return; const n=byId[g.dataset.id]; const p=pt(e); drag={g,n,ox:n.x-p.x,oy:n.y-p.y,moved:false,sx:e.clientX,sy:e.clientY}; g.setPointerCapture(e.pointerId); });
    svg.addEventListener('pointermove',e=>{ if(!drag) return; if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>4) drag.moved=true; if(!drag.moved) return;
      const p=pt(e); const n=drag.n; n.x=Math.max(n.r,Math.min(W-n.r,p.x+drag.ox)); n.y=Math.max(n.r,Math.min(H-n.r,p.y+drag.oy)); drag.g.setAttribute('transform',`translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`); redraw(n.id); });
    svg.addEventListener('pointerup',e=>{ if(!drag) return; const d=drag; drag=null; if(!d.moved&&d.n.kind==='post'&&onOpen) onOpen(d.n.post); });
    svg.addEventListener('keydown',e=>{ const g=e.target.closest&&e.target.closest('.cq-n.post'); if(g&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); onOpen&&onOpen(byId[g.dataset.id].post); } });
    function redraw(id){
      svg.querySelectorAll('.cq-e').forEach(g=>{ if(g.dataset.a!==id&&g.dataset.b!==id) return; const a=byId[g.dataset.a], b=byId[g.dataset.b];
        if(g.classList.contains('w')){ g.setAttribute('d',curve(a,b,0.08).d); return; }
        const c=curve(a,b,0.18); g.querySelector('path').setAttribute('d',c.d); const ah=g.querySelector('.ah'); if(ah){ const ar=arrowAt(a,b,c.cx,c.cy); ah.setAttribute('transform',`translate(${ar.x.toFixed(1)},${ar.y.toFixed(1)}) rotate(${ar.ang.toFixed(1)})`); } });
    }
  }
  function linksHTML(p,tops){
    const out=(p.links||[]).map(l=>{ const q=tops.find(x=>x.id===l.to); return q?`<li><i style="background:${(REL[l.rel]||REL.builds).c}"></i>${esc((p.name||'').split(' ')[0])} ${esc((REL[l.rel]||REL.builds).label)} <a href="#" data-goto="${esc(q.id)}">${esc(q.name)}</a></li>`:''; }).join('');
    const inn=tops.filter(q=>(q.links||[]).some(l=>l.to===p.id)).map(q=>{ const l=q.links.find(x=>x.to===p.id); return `<li><i style="background:${(REL[l.rel]||REL.builds).c}"></i><a href="#" data-goto="${esc(q.id)}">${esc(q.name)}</a> ${esc((REL[l.rel]||REL.builds).label)} this</li>`; }).join('');
    return out+inn;
  }
  window.Colloquy={map,placeModal,thumbFrom,linksHTML,REL,PALETTE,norm,hashN};
})();
