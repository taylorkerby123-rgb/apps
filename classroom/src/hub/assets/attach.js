/* File attachments: teachers attach handouts to assignments and posts; students turn in files */
(function(){
  const MAX_MB=50;
  const size=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
  const safe=n=>String(n).replace(/[^\w.\-]+/g,'_').slice(-80);

  /* Upload area. files: array kept in sync. Returns {get()} */
  function picker(el,{files=[],path,label='Attach files',hint='PDF, Word, slides, images, or any file up to 50 MB'}={}){
    const list=files.slice();
    const draw=()=>{
      el.innerHTML=`<div class="dropzone" tabindex="0">${ICON('upload',18)} <b>${UI.esc(label)}</b><div class="tiny" style="margin-top:4px">${UI.esc(hint)}. Drop files here or click.</div><input type="file" multiple hidden></div>
        <div class="att">${list.map((f,i)=>`<span class="f">${ICON('doc',16)}${UI.esc(f.name)} <span class="tiny muted">${size(f.size||0)}</span><button class="x" data-rm="${i}" aria-label="Remove">✕</button></span>`).join('')}</div>`;
      const dz=el.querySelector('.dropzone'), inp=el.querySelector('input');
      dz.onclick=()=>inp.click(); dz.onkeydown=e=>{if(e.key==='Enter')inp.click();};
      dz.ondragover=e=>{e.preventDefault();dz.classList.add('over');}; dz.ondragleave=()=>dz.classList.remove('over');
      dz.ondrop=e=>{e.preventDefault();dz.classList.remove('over');add(e.dataTransfer.files);};
      inp.onchange=()=>add(inp.files);
      el.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{list.splice(+b.dataset.rm,1);draw();});
    };
    async function add(fl){
      for(const f of fl){
        if(f.size>MAX_MB*1048576){UI.toast(`${f.name} is over ${MAX_MB} MB`);continue;}
        UI.toast('Uploading '+f.name+'…',8000);
        try{ const ref=await DB.putBlob(`${path}/${Date.now()}_${safe(f.name)}`,f); list.push({name:f.name,ref,size:f.size,type:f.type||''}); }
        catch(e){UI.toast('Upload failed: '+(e.message||e),5000);}
      }
      UI.toast('Attached'); draw();
    }
    draw();
    return {get:()=>list.slice()};
  }

  /* Read-only list of files and links */
  function list(files=[],links=[]){
    if(!files.length&&!links.length) return '';
    return `<div class="att">${files.map((f,i)=>`<a href="#" data-att="${UI.esc(f.ref)}" data-name="${UI.esc(f.name)}">${ICON('doc',16)}${UI.esc(f.name)}</a>`).join('')}${links.filter(Boolean).map(u=>`<a href="${UI.esc(u)}" target="_blank" rel="noopener">${ICON('link',16)}${UI.esc(u.replace(/^https?:\/\//,'').slice(0,48))}</a>`).join('')}</div>`;
  }
  function bind(root){
    root.querySelectorAll('[data-att]').forEach(a=>a.onclick=async e=>{
      e.preventDefault(); const u=await DB.blobURL(a.dataset.att);
      if(!u) return UI.toast('This file is not available on this device');
      const x=document.createElement('a'); x.href=u; x.target='_blank'; x.rel='noopener'; x.download=a.dataset.name||''; document.body.appendChild(x); x.click(); x.remove();
    });
  }
  window.Attach={picker,list,bind,size};
})();
