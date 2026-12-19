/* Bookcase drawing, shared by Build-A-Biblioteca and the Student Portal.
   Bookcase.caseHTML(bookcase,{edit,mini,foot}) returns the markup; Bookcase.bindOpen(root,books) makes books open their links. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash=s=>{ let h=0; for(const ch of String(s)) h=(h*31+ch.charCodeAt(0))|0; return h>>>0; };
// natural cloth colors, one per kind of material
const KINDS={
  doc:{label:'Doc',c:'#34506E'}, slides:{label:'Slides',c:'#9A5530'}, sheet:{label:'Sheet',c:'#3F5E3F'}, pdf:{label:'PDF',c:'#6E2E2C'},
  video:{label:'Video',c:'#4F3654'}, audio:{label:'Audio',c:'#874A5A'}, image:{label:'Image',c:'#8A6B3A'}, form:{label:'Form',c:'#5A4A73'},
  link:{label:'Link',c:'#2F5C5E'}, site:{label:'Site',c:'#2F5C5E'}, file:{label:'File',c:'#4C4A45'}
};
const SWATCHES=['#34506E','#2B3A55','#6E2E2C','#8A3B32','#3F5E3F','#2F5C5E','#9A5530','#B08A45','#4F3654','#5A4A73','#4C4A45','#D9CCB0'];
// each book of the same kind gets a slightly different shade, like real cloth bindings
function shade(hex,amt){ const n=parseInt(hex.slice(1),16); let r=n>>16,g=(n>>8)&255,b=n&255; const t=amt<0?0:255, p=Math.abs(amt); r=Math.round(r+(t-r)*p); g=Math.round(g+(t-g)*p); b=Math.round(b+(t-b)*p); return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1); }
const light=c=>{ const n=parseInt(c.slice(1),16); return ((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000>165; };
/* the words on the spine: the teacher's label, or the title without a long citation in parentheses */
function spine(b){ if(b.label) return String(b.label); let t=String(b.auto||b.title||'Untitled').replace(/^["“]+|["”]+$/g,'').trim(); if(t.length>40){ const i=t.indexOf(' ('); if(i>12) t=t.slice(0,i); } return t.replace(/^["“]+|["”]+$/g,'').trim(); }
/* face-out: the front cover with the title across it, like a library display shelf */
function coverHTML(b,k,c,h,opts){
  const t=spine(b), longest=Math.max(...t.split(/\s+/).map(x=>x.length)), isNew=b.addedAt&&Date.now()-b.addedAt<7*864e5;
  // smaller type for long titles or long single words, so words are never split
  const size=(t.length>72||longest>=13)?'s':(t.length>38||longest>=10)?'m':'';
  const ht=152+(h%14)+(t.length>55?16:0), w=132+(h%3)*5;
  return `<button class="book face ${size} ${light(c)?'lightc':''} ${b.hidden?'hid':''}" style="--c:${c};--w:${w}px;--h:${ht}px" data-book="${esc(b.id)}" ${opts.drag?'draggable="true"':''} title="${esc(b.title+(b.note?'\n\n'+b.note:''))}"><span class="hinge"></span><span class="fband"></span><span class="ft">${esc(t)}</span><span class="fk">${esc(k.label)}</span>${isNew?'<i class="new" aria-label="New"></i>':''}</button>`;
}
function bookHTML(b,opts){
  const k=KINDS[b.kind]||KINDS.file, h=hash(b.id||b.title), c=b.color||shade(k.c,((h%15)-7)/100);
  if(opts.covers&&!opts.mini) return coverHTML(b,k,c,h,opts);
  if(opts.mini) return `<span class="mbook" style="--c:${c};height:${44+(h%26)}px;width:${10+(h%5)}px"></span>`;
  const ht=156+(h%30)+(b.kind==='pdf'?6:0), t=spine(b), avail=ht-96;
  // as many title lines as the label needs (about 7.7px per letter, 15.3px per line), without splitting words
  const cols=Math.min(4,Math.max(1,Math.ceil(t.length*7.7/avail),Math.ceil(Math.max(...t.split(/\s+/).map(x=>x.length))*7.7/avail)));
  const w=Math.max(36,Math.round(cols*15.3+8+14))+(h%3);
  const lean=!opts.mini&&h%11===0?`lean" style="--lean:${(h%2?1:-1)*4}deg;`:'" style="';
  const isNew=b.addedAt&&Date.now()-b.addedAt<7*864e5;
  return `<button class="book ${t.length>60?'long':''} ${light(c)?'lightc':''} ${b.hidden?'hid':''} ${lean}--c:${c};--w:${w}px;--h:${ht}px" data-book="${esc(b.id)}" ${opts.drag?'draggable="true"':''} title="${esc(b.title+(b.note?'\n\n'+b.note:''))}"><span class="band"></span><span class="t">${esc(t)}</span><span class="k">${esc(k.label)}</span><span class="band b"></span>${isNew&&!opts.mini?'<i class="new" aria-label="New"></i>':''}</button>`;
}
function caseHTML(b,opts){
  opts=opts||{};
  const vis=b.books.filter(x=>opts.edit||!x.hidden);
  const body=b.sections.map((s,i)=>{ const books=vis.filter(x=>x.section===s.id); if(!opts.edit&&!books.length) return '';
    return `<div class="bsect" data-sect="${esc(s.id)}">${opts.mini?'':`<div class="plaq">${opts.edit?`<input class="lab" data-sname="${esc(s.id)}" value="${esc(s.name)}" aria-label="Shelf name" size="${Math.max(8,Math.ceil(s.name.length*1.25)+1)}">`:`<span class="lab">${esc(s.name)}</span>`}<span class="cnt">${books.length} book${books.length===1?'':'s'}</span>${opts.edit?`<span class="ctl"><button data-sup="${i}" title="Move shelf up" aria-label="Move shelf up">▲</button><button data-sdn="${i}" title="Move shelf down" aria-label="Move shelf down">▼</button><button data-sdel="${i}" title="Remove shelf" aria-label="Remove shelf">✕</button></span>`:''}</div>`}
      <div class="shelf" data-shelf="${esc(s.id)}">${books.length?books.map(x=>`<div class="slot">${bookHTML(x,{drag:opts.edit,mini:opts.mini,covers:(opts.style||b.style||'covers')==='covers'})}</div>`).join(''):`<div class="bempty">${opts.edit?'Drag books here, or add a link to this shelf':'Nothing here yet'}</div>`}</div></div>`; }).join('');
  const kinds=[...new Set(vis.map(x=>x.kind==='site'?'link':x.kind))].filter(k=>KINDS[k]);
  const legend=kinds.length>1?`<div class="legend" aria-label="Book colors">${['doc','slides','sheet','pdf','video','audio','image','form','link','file'].filter(k=>kinds.includes(k)).map(k=>`<span><i style="--c:${KINDS[k].c}"></i>${KINDS[k].label}</span>`).join('')}</div>`:'';
  return `<div class="case">${opts.mini?'':`<div class="crown"><div class="nameplate">${opts.edit?`<input data-title value="${esc(b.title)}" aria-label="Bookcase name">`:esc(b.title)}</div></div>${legend}`}${body||'<div class="shelf"><div class="bempty">This bookcase is empty.</div></div>'}${opts.mini||!opts.foot?'':`<div class="case-foot"><span>${opts.foot}</span><span data-saved></span></div>`}</div>`;
}
function bindOpen(root,books){
  root.querySelectorAll('[data-book]').forEach(el=>el.onclick=e=>{ e.preventDefault(); const b=books.find(x=>x.id===el.dataset.book); if(b&&b.url) window.open(b.url,'_blank','noopener'); });
}
window.Bookcase={esc,hash,KINDS,SWATCHES,shade,light,spine,bookHTML,caseHTML,bindOpen};
})();
