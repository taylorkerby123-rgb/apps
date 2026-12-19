/* Discussion boards (written and video), shared by teachers and students */
(function(){
  const esc=s=>UI.esc(s);
  async function render(el,{classId,a,me,moderator=false,onChange}){
    const isVideo=a.type==='vdiscussion';
    const d=a.data||{};
    const minReplies=Number(d.minReplies||0);
    el.innerHTML='<div class="muted small">Loading posts…</div>';
    const posts=(await DB.list(`hubClasses/${classId}/posts`,{where:['aid','==',a.id]})).sort((x,y)=>x.createdAt-y.createdAt);
    const tops=posts.filter(p=>!p.parentId).reverse();
    const kids=id=>posts.filter(p=>p.parentId===id);
    const mine=posts.filter(p=>p.uid===me.uid);
    const myTop=mine.filter(p=>!p.parentId).length, myReplies=mine.filter(p=>p.parentId).length;
    const locked=!moderator && d.postFirst && myTop===0;
    let view='map'; try{ view=localStorage.getItem('cq.view')||'map'; }catch(e){}
    const useMap=isVideo&&!!window.Colloquy&&view==='map';

    const postHTML=(p,isReply)=>{
      if(p.hidden&&!moderator&&p.uid!==me.uid) return '';
      const kidsHTML=isReply?'':kids(p.id).map(k=>postHTML(k,true)).join('');
      return `<div class="vpost" data-id="${p.id}" style="${p.hidden?'opacity:.55':''}">
        <div class="by"><div class="avatar" style="${p.role==='teacher'?'background:var(--gold);color:var(--ink)':''}">${esc(UI.initials(p.name))}</div>
          <div class="grow"><b>${esc(p.name)}${p.role==='teacher'?' <span class="tag gold">Teacher</span>':''}${p.hidden?' <span class="tag red">Hidden</span>':''}</b><div class="meta">${UI.ago(p.createdAt)}${p.seconds?' · '+Media.fmt(p.seconds):''}</div></div>
          ${moderator?`<button class="btn xs line" data-hide="${p.id}">${p.hidden?'Show':'Hide'}</button><button class="btn xs ghost" data-del="${p.id}">Delete</button>`:(p.uid===me.uid?`<button class="btn xs ghost" data-del="${p.id}">Delete</button>`:'')}
        </div>
        ${p.videoRef?`<video controls playsinline preload="metadata" data-ref="${esc(p.videoRef)}"></video>`:''}
        ${p.text?`<p style="margin:${p.videoRef?'10px':'0'} 0 0;white-space:pre-wrap">${esc(p.text)}</p>`:''}
        ${!isReply?`<div class="btn-row" style="margin-top:10px">
            ${isVideo?`<button class="btn xs" data-rv="${p.id}">Reply with video</button>`:''}
            ${(!isVideo||d.textReplies!==false)?`<button class="btn xs line" data-rt="${p.id}">Reply${isVideo?' with text':''}</button>`:''}
            <span class="tiny muted">${kids(p.id).length} repl${kids(p.id).length===1?'y':'ies'}</span></div>
          <div class="reply-box" data-box="${p.id}"></div>
          ${kidsHTML?`<div class="replies">${kidsHTML}</div>`:''}`:''}
      </div>`;
    };

    el.innerHTML=`
      <div class="panel" style="background:var(--paper)">
        <span class="eyebrow" style="margin-bottom:4px">${isVideo?'Colloquy':'Discussion'} prompt</span>
        <div style="white-space:pre-wrap">${esc(a.instructions||'')}</div>
        ${d.resource?`<p style="margin:10px 0 0"><a href="${esc(d.resource)}" target="_blank" rel="noopener">Open the resource ↗</a></p>`:''}
        ${!moderator?`<div class="small" style="margin-top:12px"><b>Your progress:</b> ${myTop?'✓ posted':'not posted yet'}${minReplies?` · replies ${Math.min(myReplies,minReplies)} of ${minReplies}`:''}</div>`:''}
      </div>
      <div class="btn-row" style="margin-bottom:16px">
        ${isVideo?`<button class="btn gold" data-new="v">Record your post</button>`:`<button class="btn gold" data-new="t">Write your post</button>`}
        ${isVideo&&d.textPosts?`<button class="btn line" data-new="t">Write instead</button>`:''}
        <span class="small muted">${tops.length} post${tops.length===1?'':'s'}</span>
        ${isVideo&&window.Colloquy?`<span style="flex:1"></span><div class="cq-seg" role="tablist"><button data-view="map" aria-pressed="${view==='map'}">Map</button><button data-view="thread" aria-pressed="${view==='thread'}">Thread</button></div>`:''}
      </div>
      <div data-compose></div>
      ${locked?`<div class="empty"><b>Post first, then see your classmates</b>Your teacher turned on the post-first rule. Share your own ${isVideo?'video':'post'} to unlock the board.</div>`:
        (useMap?'<div data-map></div>':(tops.length?tops.map(p=>postHTML(p,false)).join(''):`<div class="empty"><b>No posts yet</b>Be the first to share.</div>`))}
    `;
    Media.hydrate(el);
    el.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{ try{localStorage.setItem('cq.view',b.dataset.view);}catch(e){} render(el,{classId,a,me,moderator,onChange}); });
    const rerender=()=>render(el,{classId,a,me,moderator,onChange});
    const allIdeas=()=>[...new Set(posts.flatMap(p=>p.keywords||[]))];
    const myTopPost=()=>posts.find(p=>p.uid===me.uid&&!p.parentId);
    async function place(p){ // edit my ideas and connections
      const r=await Colloquy.placeModal({title:'Your ideas and connections',tops:posts.filter(x=>!x.parentId),me,mine:p,suggest:allIdeas().filter(w=>!(p.keywords||[]).map(Colloquy.norm).includes(Colloquy.norm(w)))});
      if(!r) return; await DB.update(`hubClasses/${classId}/posts/${p.id}`,{keywords:r.keywords,links:r.links}); UI.toast('Map updated'); rerender();
    }
    function open(p){ // watch a video from the map
      const allTops=posts.filter(x=>!x.parentId), reps=kids(p.id), mine=myTopPost();
      const m=UI.modal(`<div class="cq-open"><div class="by" style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><div class="avatar" style="background:${Colloquy.PALETTE[Colloquy.hashN(p.uid)%Colloquy.PALETTE.length]};color:#fff">${esc(UI.initials(p.name))}</div><div><b>${esc(p.name)}</b><div class="tiny muted">${UI.ago(p.createdAt)}${p.seconds?' · '+Media.fmt(p.seconds):''}</div></div></div>
        ${p.videoRef?`<video controls playsinline autoplay preload="metadata" data-ref="${esc(p.videoRef)}"></video>`:''}
        ${p.text?`<p style="white-space:pre-wrap;margin:10px 0 0">${esc(p.text)}</p>`:''}
        ${(p.keywords||[]).length?`<div class="chips" style="margin-top:12px">${p.keywords.map(w=>`<span class="tag">${esc(w)}</span>`).join('')}</div>`:''}
        ${(()=>{ const l=Colloquy.linksHTML(p,allTops); return l?`<ul class="cq-links">${l}</ul>`:''; })()}
        <div class="btn-row" style="margin-top:14px">
          ${isVideo?`<button class="btn sm" data-mrv>Reply with video</button>`:''}${(!isVideo||d.textReplies!==false)?`<button class="btn sm line" data-mrt>Reply with text</button>`:''}
          ${p.uid===me.uid?`<button class="btn sm line" data-mplace>Edit my ideas and connections</button>`:(mine?`<button class="btn sm gold" data-mconn>Connect my video to this</button>`:'')}
          ${moderator?`<button class="btn xs line" data-mhide>${p.hidden?'Show':'Hide'}</button>`:''}</div>
        <div data-mbox></div>
        ${reps.length?`<h4 style="margin:18px 0 8px">Replies (${reps.length})</h4>${reps.map(k=>`<div class="vpost" style="padding:12px"><div class="small"><b>${esc(k.name)}</b> <span class="muted">${UI.ago(k.createdAt)}</span></div>${k.videoRef?`<video controls playsinline preload="metadata" data-ref="${esc(k.videoRef)}" style="max-height:260px;margin-top:8px"></video>`:''}${k.text?`<p style="margin:6px 0 0;white-space:pre-wrap">${esc(k.text)}</p>`:''}</div>`).join('')}`:''}</div>`,{wide:true});
      Media.hydrate(m);
      m.querySelectorAll('[data-goto]').forEach(x=>x.onclick=e=>{ e.preventDefault(); const q=allTops.find(t=>t.id===x.dataset.goto); if(q){ m.close(); open(q); } });
      const q=s=>m.querySelector(s);
      if(q('[data-mrv]')) q('[data-mrv]').onclick=()=>{ m.close(); videoPost(p.id); };
      if(q('[data-mrt]')) q('[data-mrt]').onclick=()=>textPost(q('[data-mbox]'),p.id);
      if(q('[data-mplace]')) q('[data-mplace]').onclick=()=>{ m.close(); place(p); };
      if(q('[data-mhide]')) q('[data-mhide]').onclick=async()=>{ await DB.update(`hubClasses/${classId}/posts/${p.id}`,{hidden:!p.hidden}); m.close(); rerender(); };
      if(q('[data-mconn]')) q('[data-mconn]').onclick=()=>{
        const box=q('[data-mbox]'); const cur=(mine.links||[]).find(l=>l.to===p.id);
        box.innerHTML=`<div class="panel" style="margin-top:12px;background:var(--paper)"><label class="f">How does your video relate to ${esc(p.name.split(' ')[0])}'s?</label><div class="chips">${Object.entries(Colloquy.REL).filter(([k])=>k!=='reply').map(([k,r])=>`<button class="chip ${cur&&cur.rel===k?'on':''}" data-rel="${k}" style="border-color:${r.c}"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${r.c};margin-right:6px"></i>My video ${esc(r.label)} this</button>`).join('')}${cur?'<button class="chip" data-rel="">Remove the connection</button>':''}</div></div>`;
        box.querySelectorAll('[data-rel]').forEach(c=>c.onclick=async()=>{ const links=(mine.links||[]).filter(l=>l.to!==p.id); if(c.dataset.rel) links.push({to:p.id,rel:c.dataset.rel});
          await DB.update(`hubClasses/${classId}/posts/${mine.id}`,{links}); UI.toast(c.dataset.rel?'Connected on the map':'Connection removed'); m.close(); rerender(); });
      };
    }
    if(useMap&&!locked) Colloquy.map(el.querySelector('[data-map]'),{posts,me,moderator,onOpen:open});

    async function save(post){
      await DB.add(`hubClasses/${classId}/posts`,{aid:a.id,uid:me.uid,name:me.name,role:me.role,createdAt:Date.now(),hidden:false,parentId:null,...post});
      if(me.role==='student'){
        const all=(await DB.list(`hubClasses/${classId}/posts`,{where:['aid','==',a.id]})).filter(p=>p.uid===me.uid);
        const t=all.filter(p=>!p.parentId).length, r=all.filter(p=>p.parentId).length;
        const sid=Assign.subId(a.id,me.uid);
        const prev=await DB.get(`hubClasses/${classId}/submissions/${sid}`);
        await DB.set(`hubClasses/${classId}/submissions/${sid}`,{aid:a.id,uid:me.uid,name:me.name,posts:t,replies:r,
          complete:t>0&&r>=minReplies,status:(prev&&prev.status==='returned')?'returned':'submitted',submittedAt:Date.now(),
          score:prev&&prev.score!=null?prev.score:null,feedback:prev?prev.feedback||'':''},false);
      }
      UI.toast('Posted');
      render(el,{classId,a,me,moderator,onChange}); onChange&&onChange();
    }
    async function videoPost(parentId){
      const r=await Media.record({title:parentId?'Reply with video':'Record your video post',prompt:parentId?'':a.instructions,maxSeconds:Number(d.maxSeconds)||undefined,captionLabel:'Add a caption (optional)'});
      if(!r) return;
      UI.toast('Preparing your video…',4000);
      try{
        const thumb=window.Colloquy?await Colloquy.thumbFrom(r.blob):null;
        let extra={}; if(!parentId&&window.Colloquy){ const pl=await Colloquy.placeModal({tops:posts.filter(x=>!x.parentId),me,suggest:[...new Set(posts.flatMap(p=>p.keywords||[]))]}); if(pl) extra={keywords:pl.keywords,links:pl.links}; }
        const ref=await Media.upload(r.blob,{classId,uid:me.uid}); await save({parentId:parentId||null,videoRef:ref,seconds:r.seconds,text:r.caption,...(thumb?{thumb}:{}),...extra}); }
      catch(e){console.error(e);UI.toast('Upload failed: '+(e.message||e),5000);}
    }
    function textPost(box,parentId){
      box.innerHTML=`<div class="panel" style="margin-top:10px"><textarea placeholder="${parentId?'Write a reply…':'Write your post…'}"></textarea><div class="btn-row" style="margin-top:10px"><button class="btn sm">Post</button><button class="btn sm ghost">Cancel</button></div></div>`;
      const ta=box.querySelector('textarea');ta.focus();
      box.querySelector('.btn.ghost').onclick=()=>box.innerHTML='';
      box.querySelector('.btn:not(.ghost)').onclick=()=>{const t=ta.value.trim();if(!t)return UI.toast('Write something first');save({parentId:parentId||null,text:t});};
    }
    el.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>b.dataset.new==='v'?videoPost(null):textPost(el.querySelector('[data-compose]'),null));
    el.querySelectorAll('[data-rv]').forEach(b=>b.onclick=()=>videoPost(b.dataset.rv));
    el.querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>textPost(el.querySelector(`[data-box="${b.dataset.rt}"]`),b.dataset.rt));
    el.querySelectorAll('[data-hide]').forEach(b=>b.onclick=async()=>{const p=posts.find(x=>x.id===b.dataset.hide);await DB.update(`hubClasses/${classId}/posts/${p.id}`,{hidden:!p.hidden});render(el,{classId,a,me,moderator,onChange});});
    el.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!await UI.confirmBox('Delete this post?','Delete'))return;const p=posts.find(x=>x.id===b.dataset.del);if(p.videoRef)await DB.delBlob(p.videoRef);await DB.del(`hubClasses/${classId}/posts/${p.id}`);render(el,{classId,a,me,moderator,onChange});});
  }
  window.Discuss={render};
})();
