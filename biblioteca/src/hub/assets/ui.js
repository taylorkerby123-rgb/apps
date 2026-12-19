/* Small UI helpers shared by the hubs */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const $ = (sel,root=document)=>root.querySelector(sel);
  const $$ = (sel,root=document)=>Array.from(root.querySelectorAll(sel));
  function toast(msg,ms=2600){
    document.querySelectorAll('.toast').forEach(x=>x.remove());const t=document.createElement('div');t.className='toast';t.textContent=msg;document.body.appendChild(t);
    setTimeout(()=>t.remove(),ms);
  }
  function modal(html,{wide=false,onClose}={}){
    const back=document.createElement('div');back.className='modal-back';
    back.innerHTML=`<div class="modal ${wide?'wide':''}" role="dialog" aria-modal="true"><button class="x" aria-label="Close">×</button>${html}</div>`;
    const close=()=>{back.remove();document.removeEventListener('keydown',key);onClose&&onClose();};
    const key=e=>{if(e.key==='Escape')close();};
    back.addEventListener('mousedown',e=>{if(e.target===back)close();});
    back.querySelector('.x').onclick=close;
    document.addEventListener('keydown',key);
    document.body.appendChild(back);
    const m=back.querySelector('.modal'); m.close=close;
    return m;
  }
  function confirmBox(msg,yes='Yes'){
    return new Promise(res=>{
      const m=modal(`<h3>${esc(msg)}</h3><div class="btn-row" style="margin-top:18px"><button class="btn" data-y>${esc(yes)}</button><button class="btn line" data-n>Cancel</button></div>`,{onClose:()=>res(false)});
      m.querySelector('[data-y]').onclick=()=>{res(true);m.close();};
      m.querySelector('[data-n]').onclick=()=>m.close();
    });
  }
  /* Delete account: confirm, ask for the password when Firebase needs a fresh sign-in, then DB.deleteAccount. */
  async function deleteAccountFlow(isTeacher){
    const what=isTeacher?'every class you own, with its posts, assignments, student work and roll calls, plus your library':'your class memberships, the work you turned in, your saved items and your files';
    if(!await confirmBox(`Delete your account? This erases ${what}, and your sign-in. It can't be undone.`,'Delete my account')) return false;
    let password;
    if(DB.accountProvider()==='password'){
      password=await new Promise(res=>{
        const m=modal(`<h3>Confirm it's you</h3><p class="small muted">Enter your password to delete this account.</p><div class="field"><input type="password" data-pw autocomplete="current-password"></div><div class="btn-row"><button class="btn" data-y>Delete my account</button><button class="btn line" data-n>Cancel</button></div>`,{onClose:()=>res(null)});
        m.querySelector('[data-pw]').focus();
        m.querySelector('[data-y]').onclick=()=>{const v=m.querySelector('[data-pw]').value;res(v);m.close();};
        m.querySelector('[data-n]').onclick=()=>m.close();
      });
      if(password==null) return false;
    }
    toast('Deleting your account...',8000);
    try{
      const missed=await DB.deleteAccount({password});
      toast(missed?'Your account was deleted. A few items could not be removed; email admin@ateyourhomework.com and we will finish.':'Your account and its data were deleted.',8000);
      return true;
    }catch(e){
      if(/popup-closed|cancel/i.test(String(e&&(e.code||e.message)))) return false;
      toast(e&&(e.code==='auth/wrong-password'||e.code==='auth/invalid-credential')?'That password is not right.':'Could not delete the account: '+((e&&e.message)||e),6000);
      return false;
    }
  }
  const fmtDate = ts => { if(!ts) return ''; const d=new Date(ts); return d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' '+d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}); };
  const fmtDay = ts => ts? new Date(ts).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}):'';
  const ago = ts => { const s=(Date.now()-ts)/1000; if(s<60) return 'just now'; if(s<3600) return Math.floor(s/60)+' min ago'; if(s<86400) return Math.floor(s/3600)+' hr ago'; return Math.floor(s/86400)+' days ago'; };
  const initials = n => (n||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const uid = (n=12) => { const a='abcdefghijkmnpqrstuvwxyz23456789'; let s=''; const r=crypto.getRandomValues(new Uint8Array(n)); r.forEach(x=>s+=a[x%a.length]); return s; };
  const classCode = () => { const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s=''; const r=crypto.getRandomValues(new Uint8Array(6)); r.forEach(x=>s+=a[x%a.length]); return s; };
  function download(name,text,type='text/csv'){
    const blob=new Blob([text],{type}); const a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
  }
  const csv = rows => rows.map(r=>r.map(v=>{v=v==null?'':String(v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',')).join('\r\n');
  function catalog(){
    const raw = window.AYH_CATALOG;
    if(Array.isArray(raw) && raw.length){
      return raw.map(g=>({title:g.title||g.name, courses:(g.courses||g.items||[]).map(c=>Array.isArray(c)?c:[c.id,c.name||c.title])}));
    }
    return window.AYH_HUB_CATALOG||[];
  }
  const allCourses = () => catalog().flatMap(g=>g.courses.map(([id,name])=>({id,name,group:g.title})));
  function mobileNav(){
    const b=$('.menu-btn'), n=$('.nav'); if(b&&n) b.onclick=()=>n.classList.toggle('open');
  }
  /* Portal sub bar. items: {k,label,badge} or {label,k?,menu:[{k|href,label,sub,icon}|'-']}. onGo(k) */
  function subbar({role,items,right,onGo}){
    let bar=document.querySelector('.subbar');
    if(!bar){bar=document.createElement('div');bar.className='subbar';const shell=document.querySelector('.app-shell');shell.parentNode.insertBefore(bar,shell);}
    const keysOf=it=>it.menu?it.menu.filter(m=>m!=='-'&&m.k).map(m=>m.k.split('?')[0]):[it.k];
    bar.innerHTML=`<div class="wrap"><span class="role">${esc(role)}</span><button type="button" class="sb-mob" aria-expanded="false"><small>${esc(role)}</small><b data-cur>Menu</b><span class="car" aria-hidden="true"></span></button><div class="tabs-x">${items.map((it,i)=>it.menu?
      `<div class="sb-m" data-m="${i}"><button type="button">${esc(it.label)}</button></div>`:
      `<a class="sb-i" href="#/${it.k}" data-k="${it.k}">${esc(it.label)}${it.badge?`<span class="n" data-badge="${it.k}" hidden></span>`:''}</a>`).join('')}</div><div class="sb-right">${right||''}</div></div>`;
    let open=null;
    const close=()=>{if(open){open.remove();open=null;}};
    document.addEventListener('click',e=>{if(open&&!open.contains(e.target)&&!e.target.closest('.sb-m'))close();});
    window.addEventListener('scroll',close,{passive:true});
    bar.querySelectorAll('.sb-m').forEach(m=>m.querySelector('button').onclick=e=>{
      e.stopPropagation(); const was=open&&open.dataset.for===m.dataset.m; close(); if(was) return;
      const it=items[+m.dataset.m]; const r=m.getBoundingClientRect();
      const menu=document.createElement('div');menu.className='sb-menu';menu.dataset.for=m.dataset.m;
      menu.innerHTML=it.menu.map(x=>x==='-'?'<hr>':`<a href="${x.href||('#/'+x.k)}" ${x.href&&/^https?:/.test(x.href)?'target="_blank" rel="noopener"':''}>${x.icon?ICON(x.icon,18):''}<span>${esc(x.label)}${x.sub?`<small>${esc(x.sub)}</small>`:''}</span></a>`).join('');
      menu.style.top=(r.bottom+4)+'px';menu.style.left=Math.min(r.left,window.innerWidth-260)+'px';
      document.body.appendChild(menu);open=menu;menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));
    });
    const mob=bar.querySelector('.sb-mob');let sheet=null;
    const closeSheet=()=>{if(sheet){sheet.remove();sheet=null;mob.setAttribute('aria-expanded','false');document.documentElement.classList.remove('sb-open');}};
    mob.onclick=()=>{if(sheet)return closeSheet();const r=bar.getBoundingClientRect();
      sheet=document.createElement('div');sheet.className='sb-sheet';sheet.style.top=r.bottom+'px';
      sheet.innerHTML=`<div class="in">${items.map(it=>it.menu?`<div class="grp"><h4>${esc(it.label)}</h4>${it.menu.filter(x=>x!=='-').map(x=>`<a href="${x.href||('#/'+x.k)}" ${x.href&&/^https?:/.test(x.href)?'target="_blank" rel="noopener"':''} class="${x.k&&x.k.split('?')[0]===cur?'on':''}">${x.icon?ICON(x.icon,20):''}<span>${esc(x.label)}${x.sub?`<small>${esc(x.sub)}</small>`:''}</span></a>`).join('')}</div>`:`<a class="top ${it.k===cur?'on':''}" href="#/${it.k}"><span>${esc(it.label)}</span>${it.badge?`<em data-sb="${it.k}"></em>`:''}</a>`).join('')}</div>`;
      document.body.appendChild(sheet);mob.setAttribute('aria-expanded','true');document.documentElement.classList.add('sb-open');
      sheet.querySelectorAll('[data-sb]').forEach(e=>{const b=bar.querySelector(`[data-badge="${e.dataset.sb}"]`);if(b&&!b.hidden)e.textContent=b.textContent;else e.remove();});
      sheet.addEventListener('click',e=>{if(e.target===sheet||e.target.closest('a'))closeSheet();});};
    window.addEventListener('hashchange',closeSheet);
    let cur='';
    const labelOf=v=>{for(const it of items){if(!it.menu&&it.k===v)return it.label;if(it.menu){const x=it.menu.find(m=>m!=='-'&&m.k&&m.k.split('?')[0]===v);if(x)return x.label;}}return '';};
    return {
      mark(view){cur=view;const l=labelOf(view);mob.querySelector('[data-cur]').textContent=l||'Menu';bar.querySelectorAll('.sb-i').forEach(a=>a.classList.toggle('on',a.dataset.k===view));
        bar.querySelectorAll('.sb-m').forEach(m=>m.classList.toggle('on',keysOf(items[+m.dataset.m]).includes(view)));},
      badge(k,n){const b=bar.querySelector(`[data-badge="${k}"]`);if(b){b.hidden=!n;b.textContent=n;}},
      el:bar
    };
  }
  const IMG='/courses/assets/img/';
  function banner({title,sub='',img,actions='',meta='',slim=false,alt=''}){
    return `<div class="pbanner ${slim?'slim':''}"><div class="txt"><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}${meta?`<div class="meta-row">${meta}</div>`:''}${actions?`<div class="btn-row">${actions}</div>`:''}</div><div class="img"><img src="${IMG}${img}" alt="${esc(alt)}"></div></div>`;
  }
  window.UI={banner,IMG,subbar,esc,$,$$,toast,modal,confirmBox,deleteAccountFlow,fmtDate,fmtDay,ago,initials,uid,classCode,download,csv,catalog,allCourses,mobileNav};
  document.addEventListener('DOMContentLoaded',mobileNav);
})();
