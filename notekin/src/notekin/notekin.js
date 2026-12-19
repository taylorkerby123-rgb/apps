/* Notekin: flashcard decks, cards from documents, study games, and hand-offs to other AYH tools.
   Decks live in this browser (localStorage). Share links and the Teacher Hub carry decks between devices. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const rot=(k,m)=>{ let h=0; for(const ch of String(k)) h=(h*31+ch.charCodeAt(0))|0; return (((h>>>0)%1000)/1000*2-1)*(m||1.6); };
const words=s=>(String(s).trim().match(/\S+/g)||[]).length;
const view=()=>$('#view');
const KEY='notekin.decks.v1', HANDOFF='ayh.notekin.handoff';

/* ---------------- storage ---------------- */
let DECKS=[];
function load(){ try{DECKS=JSON.parse(localStorage.getItem(KEY)||'[]');}catch(e){DECKS=[];} if(!Array.isArray(DECKS))DECKS=[]; }
function save(){ try{localStorage.setItem(KEY,JSON.stringify(DECKS));}catch(e){toast('This browser would not save. It may be out of space or in private mode.');} }
const getDeck=id=>DECKS.find(d=>d.id===id);
function newDeck(title,cards){ const d={id:uid(),title:title||'Untitled deck',cards:(cards||[]).map(c=>({id:uid(),term:c.term,def:c.def,box:0})),dir:'term',created:Date.now(),updated:Date.now(),best:{}}; DECKS.unshift(d); save(); return d; }
function touch(d){ d.updated=Date.now(); save(); }
const mastery=d=>d.cards.length?Math.round(d.cards.reduce((s,c)=>s+(c.box||0),0)/(d.cards.length*5)*100):0;
const usable=d=>d.cards.filter(c=>c.term.trim()&&c.def.trim());
function grade(card,right){ card.box=right?Math.min(5,(card.box||0)+1):1; card.seen=Date.now(); }

function seed(){
  if(localStorage.getItem('notekin.seeded')) return; localStorage.setItem('notekin.seeded','1');
  if(DECKS.length) return;
  newDeck('Sample: Parts of the brain',[
    {term:'Hippocampus',def:'Forms new long-term memories'},{term:'Amygdala',def:'Detects threats and drives fear responses'},
    {term:'Cerebellum',def:'Coordinates balance and smooth movement'},{term:'Prefrontal cortex',def:'Plans, decides, and controls impulses'},
    {term:'Occipital lobe',def:'Processes vision'},{term:'Temporal lobe',def:'Processes hearing and stores some memories'},
    {term:'Hypothalamus',def:'Regulates hunger, thirst, and body temperature'},{term:"Broca's area",def:'Produces spoken language'},
    {term:'Thalamus',def:'Relays sensory signals to the cortex'},{term:'Medulla',def:'Controls breathing and heart rate'}]);
}

/* ---------------- UI helpers ---------------- */
function toast(msg){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),2800); }
function modal(html,onOpen){ const b=document.createElement('div'); b.className='modal-back'; b.innerHTML=`<div class="modal" role="dialog">${html}</div>`; document.body.appendChild(b);
  const close=()=>b.remove(); b.addEventListener('click',e=>{if(e.target===b||e.target.closest('[data-close]'))close();}); if(onOpen)onOpen(b.firstChild,close); return close; }
function download(name,text,type){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain'})); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500); }
const safeName=s=>(s||'deck').replace(/[\\/:*?"<>|]+/g,'').trim().slice(0,60)||'deck';
const SVG={
  flip:'<svg viewBox="0 0 34 34" fill="none" stroke="#2F3B73" stroke-width="2"><rect x="4" y="8" width="20" height="14" rx="2" fill="#FFFDF6"/><rect x="10" y="13" width="20" height="14" rx="2" fill="#FFFDF6"/><path d="M10 17.5h20" stroke="#D2643A"/></svg>',
  quiz:'<svg viewBox="0 0 34 34" fill="none" stroke="#2F3B73" stroke-width="2"><circle cx="17" cy="17" r="13"/><path d="M17 9v8l5 4" stroke="#D2643A"/></svg>',
  match:'<svg viewBox="0 0 34 34" fill="none" stroke="#2F3B73" stroke-width="2"><rect x="3" y="5" width="12" height="10" rx="2"/><rect x="19" y="19" width="12" height="10" rx="2"/><rect x="19" y="5" width="12" height="10" rx="2" fill="#E9ECF7"/><rect x="3" y="19" width="12" height="10" rx="2" fill="#E9ECF7"/><path d="M15 10h4M15 24h4" stroke="#D2643A"/></svg>',
  type:'<svg viewBox="0 0 34 34" fill="none" stroke="#2F3B73" stroke-width="2"><rect x="3" y="9" width="28" height="16" rx="3"/><path d="M8 17h12" stroke="#D2643A"/><path d="M24 13v8"/></svg>',
  dig:'<svg viewBox="0 0 34 34"><defs><clipPath id="dgc"><rect width="34" height="34" rx="7"/></clipPath></defs><g clip-path="url(#dgc)"><rect width="34" height="34" fill="#232B52"/><rect y="13" width="34" height="21" fill="#B5793A"/><rect y="20" width="34" height="14" fill="#9A5C30"/><rect y="13" width="34" height="1.6" fill="#4F9A45"/><rect x="15" y="13" width="5" height="12" fill="#1A1208"/><rect x="15" y="22" width="11" height="5" fill="#1A1208"/><rect x="23" y="21" width="7" height="6" rx="1" fill="#8A5A2B" stroke="#E0B44C" stroke-width="1"/><rect x="5" y="26" width="6" height="5" rx="1" fill="#8A5A2B" opacity=".75"/><g transform="rotate(-6 13 7)"><rect x="5" y="2.5" width="17" height="9.5" rx="1" fill="#FFFDF6"/><path d="M5 5.2h17" stroke="#E27D6C" stroke-width=".9"/><path d="M7.5 7.6h11M7.5 9.8h7" stroke="#B9CDE6" stroke-width=".9"/></g></g></svg>',

  hub:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 14a4 4 0 005.7 0l3.6-3.6a4 4 0 00-5.7-5.7L12 6.3"/><path d="M14 10a4 4 0 00-5.7 0l-3.6 3.6a4 4 0 005.7 5.7L12 17.7"/></svg>',
  file:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 10v7M9 14l3 3 3-3"/></svg>',
  print:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 8V3.5h10V8"/><rect x="3.5" y="8" width="17" height="8.5" rx="1.5"/><path d="M7 14h10v6.5H7z"/></svg>'
};

/* ---------------- routing ---------------- */
let stopGame=null;
function route(){
  if(stopGame){ try{stopGame();}catch(e){} stopGame=null; }
  const h=location.hash.replace(/^#\/?/,''); const [v,a,b]=h.split('/');
  window.scrollTo(0,0);
  if(v==='new'){ const d=newDeck('Untitled deck',[]); location.replace('#/deck/'+d.id); return; }
  if(v==='deck'&&getDeck(a)) return deckView(getDeck(a));
  if(v==='import') return importView(a&&getDeck(a)?getDeck(a):null);
  if(v==='play'&&getDeck(a)) return playView(getDeck(a),b||'flip');
  if(v==='shared'&&a) return sharedView(a);
  return library();
}

/* ---------------- library ---------------- */
function library(){
  view().innerHTML=`<h1 class="pg">My decks</h1><p class="sub">Make a deck by hand, or drop in your notes, a reading, or a study guide and Notekin pulls out the terms for you. Then study with a game, or send the deck to KeepMe, Retro Review, Retro Party, or your class in the Teacher Hub.</p>
  <div class="decks">
    <a class="deck nc new" href="#/import" style="--r:-1deg"><b>Cards from a document</b><span>Word, PDF, PowerPoint, or text</span></a>
    <a class="deck nc new" href="#/new" style="--r:.8deg"><b>New blank deck</b><span>Type or paste your own cards</span></a>
    ${DECKS.map(d=>`<div class="dk ${d.cards.length<2?'one':''}" style="--r:${rot(d.id).toFixed(2)}deg"><button class="deck nc ruled" data-d="${d.id}"><div class="hd"><h3>${esc(d.title)}</h3></div><div class="ln"><div>${d.cards.length} card${d.cards.length===1?'':'s'}</div><div>${mastery(d)}% learned<span class="pct"><i style="width:${mastery(d)}%"></i></span></div></div></button></div>`).join('')}
  </div>
  <div class="panel" style="margin-top:26px"><div class="row"><div style="flex:1;min-width:240px"><h2>Bring in a deck file</h2><p class="hint" style="margin:0">Open a .notekin.json file someone shared with you, or a backup you saved.</p></div><label class="btn line sm">Open a deck file<input type="file" accept=".json,application/json" hidden data-open></label></div></div>`;
  $$('[data-d]').forEach(b=>b.onclick=()=>location.hash='#/deck/'+b.dataset.d);
  $('[data-open]').onchange=async e=>{ const f=e.target.files[0]; if(!f)return; try{ const j=JSON.parse(await f.text()); const list=Array.isArray(j)?j:[j]; let n=0; list.forEach(x=>{ if(x&&Array.isArray(x.cards)){ newDeck(x.title,x.cards.filter(c=>c.term&&c.def)); n++; } }); if(!n) throw 0; toast('Added '+n+' deck'+(n>1?'s':'')); library(); }catch(err){ toast('That file is not a Notekin deck.'); } };
}

/* ---------------- deck view ---------------- */
function deckView(d){
  const n=usable(d).length;
  view().innerHTML=`<div class="dhead"><div class="t"><input class="title" type="text" value="${esc(d.title)}" aria-label="Deck title" data-title><div class="muted small" style="margin-top:2px">${d.cards.length} cards · ${mastery(d)}% learned</div></div>
    <div class="row"><span class="small muted">Show first:</span><div class="seg" data-dir><button data-v="term" aria-pressed="${d.dir!=='def'}">Term</button><button data-v="def" aria-pressed="${d.dir==='def'}">Definition</button></div></div></div>
  <div class="panel"><h2>Study and play</h2><p class="hint">Every right answer moves a card up a level. Missed cards come back sooner.</p>
    <div class="modes">
      <button class="mode" data-m="flip" ${n<1?'disabled':''}>${SVG.flip}<b>Flip</b><span>Classic cards. Sort them into got it and still learning.</span></button>
      <button class="mode" data-m="quiz" ${n<2?'disabled':''}>${SVG.quiz}<b>Quick Quiz</b><span>Beat the clock. Streaks multiply your score.</span></button>
      <button class="mode" data-m="match" ${n<3?'disabled':''}>${SVG.match}<b>Match</b><span>Pair each term with its definition, fast.</span></button>
      <button class="mode" data-m="type" ${n<1?'disabled':''}>${SVG.type}<b>Type It</b><span>See the definition, spell the term from memory.</span></button>
      <button class="mode dig" data-m="dig" ${n<2?'disabled':''}>${SVG.dig}<b>Dig-A-Match</b><span>Dig to the buried card with the right answer. Grab bones, dodge rocks and grubs.</span><i class="tag">Arcade</i></button>
    </div>${n<4?`<p class="tiny muted" style="margin:12px 0 0">Add at least 4 cards for the best games.</p>`:''}</div>
  <div class="panel"><h2>Send this deck</h2><p class="hint">Use the same cards in our other tools.</p>
    <div class="sends">
      <button class="send" data-s="snapgap"><img src="/courses/assets/img/icons/snapgap.png" alt=""><div><b>KeepMe</b><span>A care task for your class creatures</span></div></button>
      <button class="send" data-s="retro"><img src="/courses/assets/img/icons/retro-review.png" alt="" style="image-rendering:pixelated"><div><b>Retro Review</b><span>A solo arcade round</span></div></button>
      <button class="send" data-s="sierra"><img src="/courses/assets/img/icons/sierratest.svg?v=3" alt=""><div><b>SierraTest quiz</b><span>A scored quiz, one card per question</span></div></button>
      <button class="send" data-s="party"><img src="/courses/assets/img/icons/retro-party.png" alt="" style="image-rendering:pixelated"><div><b>Retro Party</b><span>A whole-class round on the projector</span></div></button>
      <button class="send" data-s="hub"><span class="ic">${SVG.hub}</span><div><b>Teacher Hub</b><span>Assign it to a class as flashcards</span></div></button>
      <button class="send" data-s="link"><span class="ic">${SVG.link}</span><div><b>Share link</b><span>Anyone with the link can copy it</span></div></button>
      <button class="send" data-s="more"><span class="ic">${SVG.file}</span><div><b>Print or save</b><span>Cut-apart cards, or a deck file</span></div></button>
    </div></div>
  <div class="panel"><div class="row" style="margin-bottom:14px"><div style="flex:1;min-width:200px"><h2>Cards</h2><p class="hint" style="margin:0">Changes save as you type.</p></div>
    <a class="btn line sm" href="#/import/${d.id}">Add from a document</a><button class="btn line sm" data-bulk>Paste a list</button><button class="btn nk sm" data-add>Add a card</button></div>
    <div class="chead"><span></span><span>Term</span><span>Definition</span><span></span></div>
    <div class="ctable" data-cards></div>
    <div class="row" style="margin-top:18px;justify-content:space-between"><button class="btn ghost sm" data-reset>Reset progress</button><button class="btn ghost sm danger" data-del>Delete deck</button></div></div>`;
  const drawCards=()=>{ $('[data-cards]').innerHTML=d.cards.map((c,i)=>`<div class="crow" data-i="${i}"><span class="n">${i+1}</span><textarea data-k="term" placeholder="Term" rows="1">${esc(c.term)}</textarea><textarea data-k="def" placeholder="Definition" rows="1">${esc(c.def)}</textarea><button class="x" title="Remove card" data-x="${i}" aria-label="Remove card">✕</button>
    <div class="lv"><span class="dots">${[1,2,3,4,5].map(k=>`<i class="${(c.box||0)>=k?'on':''}"></i>`).join('')}</span>${['New','Learning','Learning','Getting there','Almost','Learned'][c.box||0]}</div></div>`).join('')||`<p class="muted small" style="margin:0">No cards yet. Add some, paste a list, or pull them from a document.</p>`;
    $$('[data-cards] textarea').forEach(t=>{ t.oninput=()=>{ const c=d.cards[+t.closest('.crow').dataset.i]; c[t.dataset.k]=t.value; touch(d); }; });
    $$('[data-x]').forEach(b=>b.onclick=()=>{ d.cards.splice(+b.dataset.x,1); touch(d); drawCards(); });
  };
  drawCards();
  $('[data-title]').oninput=e=>{ d.title=e.target.value||'Untitled deck'; touch(d); };
  $$('[data-dir] button').forEach(b=>b.onclick=()=>{ d.dir=b.dataset.v; touch(d); $$('[data-dir] button').forEach(x=>x.setAttribute('aria-pressed',x===b)); });
  $('[data-add]').onclick=()=>{ d.cards.push({id:uid(),term:'',def:'',box:0}); touch(d); drawCards(); const r=$$('.crow').pop(); r&&r.querySelector('textarea').focus(); };
  $('[data-bulk]').onclick=()=>bulkModal(d,drawCards);
  $('[data-reset]').onclick=()=>{ if(!confirm('Set every card in this deck back to New?'))return; d.cards.forEach(c=>c.box=0); touch(d); deckView(d); };
  $('[data-del]').onclick=()=>{ if(!confirm('Delete "'+d.title+'"? This cannot be undone.'))return; DECKS=DECKS.filter(x=>x!==d); save(); location.hash='#/'; };
  $$('[data-m]').forEach(b=>b.onclick=()=>location.hash=`#/play/${d.id}/${b.dataset.m}`);
  $$('[data-s]').forEach(b=>b.onclick=()=>SEND[b.dataset.s](d));
}
function parseList(text){
  return text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{ const m=l.match(/^(.+?)\s*(?:\t|\s\|\s|\|| [-–—=] |: )\s*(.+)$/); return m?{term:m[1].trim(),def:m[2].trim()}:null; }).filter(Boolean);
}
function bulkModal(d,after){
  modal(`<h2>Paste a list</h2><p class="small muted">One card per line. Put a tab, a vertical bar, a colon, or a dash between the term and the definition. Columns copied from a spreadsheet work too.</p>
    <textarea data-t style="min-height:200px" placeholder="Neuron | A cell that carries electrical and chemical signals&#10;Synapse: the gap between two neurons"></textarea><p class="tiny muted" data-n></p>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-close>Cancel</button><button class="btn nk sm" data-go>Add cards</button></div>`,(m,close)=>{
    const ta=$('[data-t]',m); ta.focus(); ta.oninput=()=>$('[data-n]',m).textContent=parseList(ta.value).length+' cards found';
    $('[data-go]',m).onclick=()=>{ const add=parseList(ta.value); if(!add.length) return toast('No cards found. Check the separators.'); add.forEach(c=>d.cards.push({id:uid(),term:c.term,def:c.def,box:0})); touch(d); close(); after(); toast('Added '+add.length+' cards'); };
  });
}

/* ---------------- sending ---------------- */
const front=(d,c)=>d.dir==='def'?c.def:c.term, back=(d,c)=>d.dir==='def'?c.term:c.def;
function mcFor(d){
  const cs=usable(d);
  return cs.map(c=>{ const others=shuffle(cs.filter(x=>x!==c).map(x=>back(d,x))).filter((v,i,a)=>a.indexOf(v)===i&&v!==back(d,c)).slice(0,3); return {q:front(d,c),right:back(d,c),wrong:others}; });
}
const clean1=s=>String(s).replace(/\s*\|\s*/g,' / ').replace(/\s+/g,' ').trim();
const retroText=d=>mcFor(d).map(x=>[x.q,x.right,...x.wrong].map(clean1).join(' | ')).join('\n')+'\n';
const notesText=d=>`${d.title}\n\n`+usable(d).map(c=>`${clean1(c.term)}: ${clean1(c.def)}`).join('\n')+'\n';
function handoff(obj){ try{ localStorage.setItem(HANDOFF,JSON.stringify(Object.assign({ts:Date.now()},obj))); return true; }catch(e){ return false; } }
function b64enc(obj){ const s=unescape(encodeURIComponent(JSON.stringify(obj))); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function b64dec(s){ s=s.replace(/-/g,'+').replace(/_/g,'/'); while(s.length%4)s+='='; return JSON.parse(decodeURIComponent(escape(atob(s)))); }
const shareURL=d=>location.origin+'/notekin/#/shared/'+b64enc({t:d.title,c:usable(d).map(c=>[c.term,c.def])});
const SEND={
  snapgap(d){ const cs=usable(d); if(cs.length<2) return toast('Add at least 2 cards first.');
    const questions=mcFor(d).map(x=>({type:'mc',q:x.q,o:[x.right,...x.wrong],a:0}));
    modal(`<h2>Send to KeepMe</h2><p class="small muted">This opens KeepMe's teacher dashboard with a new care task already filled in: ${cs.length} questions from "${esc(d.title)}", played as Match Up. Pick the class, check the dates, and press Assign.</p>
      <ol class="small"><li>Sign in to KeepMe and open the class you want.</li><li>The task builder opens with your cards. Change the activity if you like (Snack Drop and Bubble Bath work too).</li><li>Press <b>Assign to class</b>.</li></ol>
      <div class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-close>Cancel</button><button class="btn nk sm" data-go>Open KeepMe</button></div>`,(m,close)=>{
      $('[data-go]',m).onclick=()=>{ handoff({target:'snapgap',title:d.title,questions}); close(); window.open('/keepme/?notekin=1#/teacher','_blank'); }; });
  },
  retro(d){ if(usable(d).length<2) return toast('Add at least 2 cards first.');
    modal(`<h2>Send to Retro Review</h2><p class="small muted">Retro Review builds a round from a file you upload. Save one of these, then upload it where Retro Review asks for your notes or deck.</p>
      <div class="row" style="margin:14px 0"><button class="btn nk sm" data-q>Save the question file</button><button class="btn line sm" data-n>Save as plain notes</button></div>
      <p class="tiny muted">The question file has one question per line, right answer first: <code>Term | right definition | wrong | wrong | wrong</code>. The notes file lists each term and its definition.</p>
      <div class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-close>Close</button><a class="btn line sm" href="https://retrostudy.netlify.app/" target="_blank" rel="noopener">Open Retro Review</a></div>`,(m)=>{
      $('[data-q]',m).onclick=()=>download(safeName(d.title)+' - Retro Review.txt',retroText(d));
      $('[data-n]',m).onclick=()=>download(safeName(d.title)+' - notes.txt',notesText(d)); });
  },
  party(d){ if(usable(d).length<2) return toast('Add at least 2 cards first.');
    modal(`<h2>Send to Retro Party</h2><p class="small muted">Save the question file, then load it into a Retro Party round.</p>
      <ol class="small"><li>Press <b>Save the question file</b>.</li><li>Open Retro Party and add a round.</li><li>Choose <b>Import a Retro Review deck</b> and pick the file. Turn on <b>Shuffle question order</b> if you like.</li></ol>
      <div class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-close>Close</button><button class="btn nk sm" data-q>Save the question file</button><a class="btn line sm" href="/retroparty/" target="_blank">Open Retro Party</a></div>`,(m)=>{
      $('[data-q]',m).onclick=()=>{ download(safeName(d.title)+' - Retro Party.txt',retroText(d)); toast('Saved. Now import it in Retro Party.'); }; });
  },
  sierra(d){ const cs=usable(d); if(cs.length<2) return toast('Add at least 2 cards first.');
    const id=()=>'nk'+uid();
    const parts=mcFor(d).map(x=>{ const opts=shuffle([x.right,...x.wrong]); return {id:id(),type:'mc',prompt:x.q,points:1,skill:'Vocabulary',choices:opts.map(t=>({text:t})),correct:opts.indexOf(x.right)}; });
    const test={id:id(),title:d.title+' quiz',subject:'Vocabulary',grade:'',instructions:'Choose the best answer for each card.',timeLimit:0,
      tools:{calculator:false,periodic:false,dictionary:false,equations:false,reader:true,zoom:true},settings:{showScore:true,showKey:false,allowSpanish:false,layout:'single'},
      equationSheet:'',glossary:[],es:{},items:[{id:id(),title:'',stimulus:[{id:id(),type:'text',title:'',body:'Cards from the Notekin deck "'+d.title+'".'}],parts}],created:Date.now(),updated:Date.now()};
    modal(`<h2>Send to SierraTest</h2><p class="small muted">SierraTest opens with a ${parts.length}-question quiz from "${esc(d.title)}", one card per screen, and adds it to your tests. From there you can share a code, use secure mode, and see item analysis.</p>
      <div class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-close>Cancel</button><button class="btn nk sm" data-go>Open SierraTest</button></div>`,(m,close)=>{
      $('[data-go]',m).onclick=()=>{ try{ localStorage.setItem('ayh.bridge.sierratest',JSON.stringify({ts:Date.now(),from:'notekin',fromName:'Notekin',test})); }catch(e){} close(); window.open('/sierratest/?teacher=1','_blank'); }; });
  },
  hub(d){ const cs=usable(d); if(cs.length<2) return toast('Add at least 2 cards first.');
    handoff({target:'hub',title:d.title,cards:cs.map(c=>({term:c.term,def:c.def}))});
    window.open('/teachers/hub/#/builder?type=flashcards&from=notekin','_blank');
    toast('Opening the Teacher Hub with your cards');
  },
  link(d){ if(!usable(d).length) return toast('Add some cards first.'); const url=shareURL(d);
    modal(`<h2>Share this deck</h2><p class="small muted">Anyone who opens this link sees the cards and can save their own copy. Their progress stays separate from yours.</p>
      <input type="text" readonly value="${esc(url)}" data-u>${url.length>6000?`<p class="tiny" style="color:var(--bad)">This deck is large, so the link is long. If it gets cut off, save a deck file instead.</p>`:''}
      <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost sm" data-close>Close</button><button class="btn nk sm" data-c>Copy link</button></div>`,(m)=>{
      const u=$('[data-u]',m); u.select(); $('[data-c]',m).onclick=()=>{ (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>toast('Link copied')).catch(()=>{u.select();document.execCommand('copy');toast('Link copied');}); }; });
  },
  more(d){
    modal(`<h2>Print or save</h2>
      <div class="sends" style="grid-template-columns:1fr;margin:14px 0">
        <button class="send" data-p><span class="ic">${SVG.print}</span><div><b>Print cut-apart cards</b><span>Terms on one page, definitions on the next, lined up so they print back to back</span></div></button>
        <button class="send" data-j><span class="ic">${SVG.file}</span><div><b>Save a deck file</b><span>Open it in Notekin on any computer</span></div></button>
        <button class="send" data-t><span class="ic">${SVG.file}</span><div><b>Save as a text list</b><span>Term, tab, definition: pastes into a spreadsheet or the Teacher Hub</span></div></button>
      </div><div class="row" style="justify-content:flex-end"><button class="btn ghost sm" data-close>Close</button></div>`,(m,close)=>{
      $('[data-p]',m).onclick=()=>{ close(); printCards(d); };
      $('[data-j]',m).onclick=()=>download(safeName(d.title)+'.notekin.json',JSON.stringify({title:d.title,cards:usable(d).map(c=>({term:c.term,def:c.def}))},null,1),'application/json');
      $('[data-t]',m).onclick=()=>download(safeName(d.title)+'.txt',usable(d).map(c=>clean1(c.term)+'\t'+clean1(c.def)).join('\n')+'\n'); });
  }
};
function printCards(d){
  const cs=usable(d), pages=[]; for(let i=0;i<cs.length;i+=8) pages.push(cs.slice(i,i+8));
  // backs are mirrored left-right so they line up when printed double-sided (flip on long edge)
  $('#printcards').innerHTML=pages.map((p,k)=>{ const pad=p.concat(Array(8-p.length).fill(null)); const backs=[]; for(let r=0;r<4;r++){ backs.push(pad[r*2+1],pad[r*2]); }
    return `<h4>${esc(d.title)} · sheet ${k+1} · terms</h4>${pad.map(c=>`<div class="t">${c?esc(c.term):''}</div>`).join('')}<h4>${esc(d.title)} · sheet ${k+1} · definitions</h4>${backs.map(c=>`<div>${c?esc(c.def):''}</div>`).join('')}`; }).join('');
  setTimeout(()=>window.print(),50);
}
function sharedView(code){
  let data; try{ data=b64dec(code); }catch(e){ view().innerHTML='<div class="panel"><h2>That link did not open</h2><p class="hint">It may have been cut off when it was copied. Ask for the link again, or for a deck file.</p><a class="btn line sm" href="#/">My decks</a></div>'; return; }
  const cards=(data.c||[]).map(([term,def])=>({term,def}));
  view().innerHTML=`<p class="eyebrow">Shared with you</p><h1 class="pg">${esc(data.t||'Shared deck')}</h1><p class="sub">${cards.length} cards. Save a copy to study and play with it. Your progress stays in this browser.</p>
    <div class="row" style="margin-bottom:18px"><button class="btn nk" data-save>Save to my decks</button><a class="btn line" href="#/">Not now</a></div>
    <div class="panel">${cards.slice(0,60).map(c=>`<div class="prop" style="grid-template-columns:1fr 1.6fr"><b>${esc(c.term)}</b><span>${esc(c.def)}</span></div>`).join('')}${cards.length>60?`<p class="muted small">…and ${cards.length-60} more</p>`:''}</div>`;
  $('[data-save]').onclick=()=>{ const ex=DECKS.find(x=>x.title===data.t&&x.cards.length===cards.length&&x.cards.every((c,i)=>c.term===cards[i].term)); const d=ex||newDeck(data.t,cards); location.hash='#/deck/'+d.id; };
}

/* ---------------- cards from a document ---------------- */
const loaded={};
function loadScript(src){ return loaded[src]||(loaded[src]=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=()=>{delete loaded[src];rej(new Error('Could not load a reader for this file. Check your connection.'));}; document.head.appendChild(s); })); }
const JSZIP='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', PDFW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
/* A block is one paragraph or line: {text, bold (leading bold words, if any), head (true for a heading)} */
async function readFile(f){
  const name=f.name.toLowerCase(), ext=name.split('.').pop();
  if(ext==='docx') return readDocx(await f.arrayBuffer());
  if(ext==='pptx') return readPptx(await f.arrayBuffer());
  if(ext==='pdf') return readPdf(await f.arrayBuffer());
  if(['txt','md','csv','tsv','text','rtf'].includes(ext)||f.type.startsWith('text/')) return readText(await f.text(),ext);
  if(ext==='doc'||ext==='ppt') throw new Error('Older .'+ext+' files cannot be read here. Save it as .'+ext+'x (File, Save As) or as a PDF and try again.');
  throw new Error('Notekin reads Word (.docx), PowerPoint (.pptx), PDF, and text files.');
}
function readText(t,ext){
  if(ext==='rtf') t=t.replace(/\\par[d]?/g,'\n').replace(/\{\\[^{}]*\}|\\[a-z]+-?\d* ?|[{}]/g,'');
  const out=[];
  t.split(/\r?\n/).forEach(line=>{
    let l=line.trim(); if(!l) return;
    if(ext==='csv'||ext==='tsv'){ const cells=splitCSV(l,ext==='tsv'?'\t':','); if(cells.length>=2){ out.push({text:cells[0]+'\t'+cells.slice(1).join(', ')}); return; } }
    let head=false, bold=null;
    const h=l.match(/^#{1,6}\s+(.*)$/); if(h){ l=h[1]; head=true; }
    const b=l.match(/^(?:[-*•]\s+)?(?:\*\*|__)(.+?)(?:\*\*|__)(.*)$/); if(b){ bold=b[1].trim(); l=b[1]+b[2]; }
    out.push({text:l,bold,head});
  });
  return out;
}
function splitCSV(line,sep){ const out=[]; let cur='',q=false; for(let i=0;i<line.length;i++){ const ch=line[i]; if(q){ if(ch==='"'&&line[i+1]==='"'){cur+='"';i++;} else if(ch==='"') q=false; else cur+=ch; } else if(ch==='"') q=true; else if(ch===sep){out.push(cur.trim());cur='';} else cur+=ch; } out.push(cur.trim()); return out.filter((c,i)=>c||i<2); }
async function readDocx(buf){
  await loadScript(JSZIP); const zip=await JSZip.loadAsync(buf); const f=zip.file('word/document.xml'); if(!f) throw new Error('That Word file looks damaged.');
  const xml=new DOMParser().parseFromString(await f.async('string'),'application/xml');
  const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main'; const body=xml.getElementsByTagNameNS(W,'body')[0]; const out=[];
  const isBold=r=>{ const rp=r.getElementsByTagNameNS(W,'rPr')[0]; if(!rp) return false; const b=rp.getElementsByTagNameNS(W,'b')[0]; if(!b) return false; const v=b.getAttribute('w:val'); return !(v==='0'||v==='false'); };
  const para=p=>{ let text='',bold='',leading=true;
    for(const r of p.getElementsByTagNameNS(W,'r')){ let t=''; for(const k of r.childNodes){ if(k.localName==='t') t+=k.textContent; else if(k.localName==='tab') t+='\t'; else if(k.localName==='br') t+=' '; }
      if(leading){ if(isBold(r)) bold+=t; else if(t.trim()) leading=false; } text+=t; }
    const st=p.getElementsByTagNameNS(W,'pStyle')[0], sv=st?st.getAttribute('w:val')||'':'';
    return {text:text.trim(),bold:bold.trim()&&bold.trim()!==text.trim()?bold.trim():null,head:/^(heading|title)/i.test(sv)||(!!bold.trim()&&bold.trim()===text.trim()&&words(text)<=8)}; };
  for(const el of body.children){
    if(el.localName==='p'){ const b=para(el); if(b.text) out.push(b); }
    else if(el.localName==='tbl'){ for(const tr of el.getElementsByTagNameNS(W,'tr')){ const cells=[...tr.children].filter(c=>c.localName==='tc').map(tc=>[...tc.getElementsByTagNameNS(W,'p')].map(p=>para(p).text).filter(Boolean).join(' ')); if(cells.length>=2&&cells[0]&&cells[1]) out.push({text:cells[0]+'\t'+cells.slice(1).filter(Boolean).join(' '),table:true}); else cells.filter(Boolean).forEach(c=>out.push({text:c})); } }
  }
  return out;
}
async function readPptx(buf){
  await loadScript(JSZIP); const zip=await JSZip.loadAsync(buf); const A='http://schemas.openxmlformats.org/drawingml/2006/main';
  const slides=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>parseInt(a.match(/\d+/)[0])-parseInt(b.match(/\d+/)[0])); const out=[];
  for(const n of slides){ const xml=new DOMParser().parseFromString(await zip.file(n).async('string'),'application/xml');
    for(const sp of xml.getElementsByTagName('p:sp')){ const ph=sp.getElementsByTagName('p:ph')[0]; const isTitle=ph&&/title/i.test(ph.getAttribute('type')||'');
      for(const p of sp.getElementsByTagNameNS(A,'p')){ const t=[...p.getElementsByTagNameNS(A,'t')].map(x=>x.textContent).join('').trim(); if(t) out.push({text:t,head:!!isTitle}); } }
    for(const tr of xml.getElementsByTagNameNS(A,'tr')){ const cells=[...tr.getElementsByTagNameNS(A,'tc')].map(tc=>[...tc.getElementsByTagNameNS(A,'t')].map(x=>x.textContent).join(' ').trim()); if(cells.length>=2&&cells[0]&&cells[1]) out.push({text:cells[0]+'\t'+cells[1],table:true}); } }
  return out;
}
async function readPdf(buf){
  await loadScript(PDFJS); pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW;
  const pdf=await pdfjsLib.getDocument({data:buf}).promise; const lines=[];
  for(let i=1;i<=Math.min(pdf.numPages,80);i++){ const pg=await pdf.getPage(i); const tc=await pg.getTextContent(); const rows={};
    tc.items.forEach(it=>{ if(!it.str) return; const y=Math.round(it.transform[5]/3)*3; (rows[y]=rows[y]||[]).push({x:it.transform[4],s:it.str,h:Math.abs(it.transform[3])}); });
    Object.keys(rows).map(Number).sort((a,b)=>b-a).forEach(y=>{ const r=rows[y].sort((a,b)=>a.x-b.x); let t=''; let lastEnd=null; r.forEach(p=>{ t+=(lastEnd!==null&&p.x-lastEnd>40?'\t':(t&&!t.endsWith(' ')&&!p.s.startsWith(' ')?' ':''))+p.s; lastEnd=p.x+p.s.length*p.h*0.5; }); t=t.replace(/ {2,}/g,' ').trim(); if(t) lines.push({text:t,size:Math.max(...r.map(p=>p.h))}); }); }
  if(!lines.length) throw new Error('No text found in that PDF. It may be a scanned image.');
  const sizes=lines.map(l=>l.size).sort((a,b)=>a-b), body=sizes[Math.floor(sizes.length/2)]; const out=[];
  lines.forEach(l=>{ const prev=out[out.length-1];
    if(prev&&!prev.head&&!/[.:;?!]$/.test(prev.text)&&/^[a-z(]/.test(l.text)&&Math.abs(l.size-body)<1) prev.text+=' '+l.text;
    else out.push({text:l.text,head:l.size>body*1.2&&words(l.text)<=10}); });
  return out;
}

const PRON=/^(it|this|that|these|those|they|he|she|we|you|i|there|here|which|what|who|one|each|all|some|many|most|our|your|their|his|her|its|my|if|when|while|because|so|but|and|or|then|also|however|for|in|on|at|to|as)$/i;
const DEFSTART=/^(a|an|the|one|any|when|how|what|where|process|study|type|kind|form|set|group|method|state|condition|ability|tendency|part|area|region|branch|term|idea|theory|principle|measure|unit|system|structure|substance|chemical|cell|organ|disorder|belief|practice|period|event|law|rule|feeling|way|approach|technique|tool)\b/i;
function cleanTerm(s){ return String(s).replace(/^\s*(?:[-*•▪◦·]|\d{1,3}[.)]|[a-z][.)]|\(\w\))\s+/i,'').replace(/^["“'‘*_]+|["”'’*_:]+$/g,'').replace(/\s+/g,' ').trim(); }
function cleanDef(s){ let t=String(s).replace(/^\s*[:\-–—=|,.)]\s*/,'').replace(/\s+/g,' ').trim(); if(t.length>260){ const cut=t.slice(0,260).lastIndexOf('. '); t=cut>80?t.slice(0,cut+1):t.slice(0,257).replace(/\s+\S*$/,'')+'…'; } t=t.replace(/[.;,]$/,''); return t.charAt(0).toUpperCase()+t.slice(1); }
function sentences(t){ return (t.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)||[]).map(s=>s.trim()).filter(Boolean); }
function extractCards(blocks,opts){
  const out=[], seen=new Set(), allSents=[], defSents=new Set();
  const SEP=/^(.{1,70}?)\s*(?:\s[-–—=]\s|:\s+|\s\|\s)(.+)$/;
  const add=(term,def,src,on)=>{ term=cleanTerm(term); def=cleanDef(def); if(!term||!def) return; if(words(term)>8||term.length>70||words(def)<2) return; if(/^[a-z]/.test(term)&&words(term)>4) return; const k=term.toLowerCase(); if(seen.has(k)||k===def.toLowerCase()) return; seen.add(k); out.push({term,def,src,on:on!==false}); };
  blocks.forEach((b,i)=>{
    const t=b.text.replace(/^\s*(?:[-*•▪◦·]|\d{1,3}[.)])\s+/,'').trim(); if(!t) return;
    if(/^(q|question)\s*\d*\s*[:.)]/i.test(t)&&blocks[i+1]&&/^(a|answer)\s*[:.)]/i.test(blocks[i+1].text)){ add(t.replace(/^(q|question)\s*\d*\s*[:.)]\s*/i,''),blocks[i+1].text.replace(/^(a|answer)\s*[:.)]\s*/i,''),'Question and answer'); return; }
    if(b.bold&&t.startsWith(b.bold)&&words(t.slice(b.bold.length))>=2){ add(b.bold,t.slice(b.bold.length),'Bold term at the start of a line'); return; }
    if(b.head){ const nx=blocks[i+1]; if(nx&&!nx.head&&!nx.bold&&!SEP.test(nx.text)&&!/\t/.test(nx.text)&&words(nx.text)>=6){ const s0=sentences(nx.text)[0]; if(s0&&words(s0)<=45) add(t,s0,'Heading and its first sentence',false); } return; }
    let m=t.match(/^([^\t]{1,80})\t+(.+)$/); if(m){ add(m[1],m[2],b.table?'Two-column table':'Term and definition'); return; }
    m=t.match(SEP);
    if(m&&words(m[1])<=7&&!/[.!?]$/.test(m[1])&&!PRON.test(m[1].split(/\s/)[0])){ add(m[1],m[2],'Term and definition'); return; }
    sentences(t).forEach(s=>{ allSents.push(s); if(words(s)>50) return;
      let r=s.match(/^(.{12,}?)\s+(?:is|are)\s+(?:called|known as|termed|referred to as)\s+(?:an?\s+|the\s+)?["“]?([^,;"”]{2,60}?)["”]?[.!]?$/i);
      if(r&&!PRON.test(r[1].split(/\s/)[0])){ defSents.add(s); const tm=r[2].trim(); add(tm.charAt(0).toUpperCase()+tm.slice(1),r[1],'"…is called" sentence'); return; }
      r=s.match(/^(?:An?\s+|The\s+)?([A-Z][\w'’\-]*(?:\s+[\w'’\-]+){0,5}?)(?:\s*\(([^)]{1,40})\))?,?\s+(is|are|was|were|refers to|refer to|is defined as|are defined as|means|describes|is the term for|is known as)\s+(.{10,})$/);
      if(r&&!PRON.test(r[1].split(/\s/)[0])){ const strong=/refer|defin|mean|term|known/.test(r[3])||DEFSTART.test(r[4]); if(strong) defSents.add(s); add(r[1]+(r[2]&&words(r[2])<=4?' ('+r[2]+')':''),r[4],'Definition sentence',strong); }
    });
  });
  if(opts&&opts.cloze){ const terms=out.filter(c=>c.on).map(c=>c.term).filter(x=>x.length>3).sort((a,b)=>b.length-a.length); let n=0; const used=new Set(out.map(c=>c.def.toLowerCase()));
    allSents.forEach(s=>{ if(defSents.has(s)) return; if(n>=25||words(s)<8||words(s)>38) return; const hit=terms.find(x=>new RegExp('\\b'+x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(s)); if(!hit) return; const def=cleanDef(s); if(used.has(def.toLowerCase())) return;
      const blank=s.replace(new RegExp('\\b'+hit.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i'),'_____'); const k=blank.toLowerCase(); if(seen.has(k)) return; seen.add(k); n++; out.push({term:hit,def:blank.replace(/[.]$/,''),src:'Fill in the blank (the answer is the term)',on:false,cloze:true}); }); }
  return out;
}
function importView(intoDeck){
  view().innerHTML=`<p class="eyebrow">Cards from a document</p><h1 class="pg">${intoDeck?'Add cards to "'+esc(intoDeck.title)+'"':'Turn your notes into flashcards'}</h1>
  <p class="sub">Drop in a study guide, a reading, lecture notes, or slides. Notekin finds terms and their definitions: glossary lines, bold terms, two-column tables, and sentences like "Osmosis is the movement of water…". You check every card before it is saved.</p>
  <div class="panel"><label class="drop" data-drop><b>Choose a file or drop it here</b><span class="small muted">Word (.docx), PowerPoint (.pptx), PDF, or text. Files are read in your browser and never uploaded.</span><input type="file" hidden accept=".docx,.pptx,.pdf,.txt,.md,.csv,.tsv,.rtf,text/plain" data-file></label>
    <p class="small muted" style="text-align:center;margin:14px 0">or paste text</p>
    <textarea data-paste style="min-height:150px" placeholder="Paste notes, a glossary, or a reading here."></textarea>
    <div class="row" style="margin-top:12px;justify-content:space-between"><label class="check"><input type="checkbox" data-cloze> Also suggest fill-in-the-blank cards from key sentences</label><button class="btn nk sm" data-go>Find cards</button></div>
    <p class="small" data-status style="margin:10px 0 0"></p></div>
  <div data-review></div>`;
  const drop=$('[data-drop]'), st=$('[data-status]'); let fileName='';
  const run=async(blocks,name)=>{ const cards=extractCards(blocks,{cloze:$('[data-cloze]').checked}); reviewCards(cards,name,intoDeck,blocks); };
  const handle=async f=>{ if(!f) return; fileName=f.name.replace(/\.[^.]+$/,''); st.textContent='Reading '+f.name+'…'; st.style.color='';
    try{ const blocks=await readFile(f); st.textContent=`Read ${blocks.length} lines from ${f.name}.`; run(blocks,fileName); }catch(e){ st.textContent=e.message||'That file could not be read.'; st.style.color='var(--bad)'; } };
  $('[data-file]').onchange=e=>handle(e.target.files[0]);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');}; drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');handle(e.dataTransfer.files[0]);};
  $('[data-go]').onclick=()=>{ const t=$('[data-paste]').value; if(!t.trim()) return $('[data-file]').click(); st.textContent=''; run(readText(t,'txt'),'Pasted notes'); };
}
function reviewCards(cards,name,intoDeck,blocks){
  const box=$('[data-review]');
  if(!cards.length){ box.innerHTML=`<div class="panel"><h2>No cards found yet</h2><p class="hint">Notekin looks for lines like "Term: definition", bold terms, two-column tables, and definition sentences. Try turning on fill-in-the-blank cards, or add cards by hand.</p>${intoDeck?'':`<button class="btn line sm" data-blank>Start a deck by hand</button>`}</div>`; const b=$('[data-blank]'); if(b) b.onclick=()=>location.hash='#/new'; return; }
  box.innerHTML=`<div class="panel"><div class="row" style="margin-bottom:6px"><div style="flex:1;min-width:240px"><h2>${cards.length} possible cards</h2><p class="hint" style="margin:0">Uncheck any you don't want and fix the wording. Cards Notekin is less sure about start unchecked.</p></div>
    ${intoDeck?'':`<div style="min-width:240px"><label class="f">Deck name</label><input type="text" data-name value="${esc(name)}"></div>`}</div>
    <div class="row" style="margin:12px 0 4px"><button class="btn ghost xs" data-all>Check all</button><button class="btn ghost xs" data-none>Uncheck all</button><span class="tiny muted" data-count></span></div>
    <div data-list>${cards.map((c,i)=>`<div class="prop ${c.on?'':'off'}" data-i="${i}"><input type="checkbox" ${c.on?'checked':''} aria-label="Keep this card"><input type="text" value="${esc(c.term)}" data-k="term" aria-label="Term"><textarea data-k="def" rows="2" aria-label="Definition">${esc(c.def)}</textarea><div class="src"><span class="tagline">${esc(c.src)}</span></div></div>`).join('')}</div>
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn nk" data-save></button></div></div>`;
  const count=()=>{ const n=cards.filter(c=>c.on).length; $('[data-count]').textContent=n+' selected'; $('[data-save]').textContent=intoDeck?`Add ${n} cards to the deck`:`Make a deck with ${n} cards`; $('[data-save]').disabled=!n; };
  $$('[data-list] .prop').forEach(r=>{ const c=cards[+r.dataset.i]; r.querySelector('input[type=checkbox]').onchange=e=>{ c.on=e.target.checked; r.classList.toggle('off',!c.on); count(); }; $$('[data-k]',r).forEach(x=>x.oninput=()=>c[x.dataset.k]=x.value); });
  $('[data-all]').onclick=()=>{ cards.forEach(c=>c.on=true); $$('[data-list] .prop').forEach(r=>{r.classList.remove('off');r.querySelector('input').checked=true;}); count(); };
  $('[data-none]').onclick=()=>{ cards.forEach(c=>c.on=false); $$('[data-list] .prop').forEach(r=>{r.classList.add('off');r.querySelector('input').checked=false;}); count(); };
  $('[data-save]').onclick=()=>{ const keep=cards.filter(c=>c.on&&c.term.trim()&&c.def.trim()).map(c=>({term:c.term.trim(),def:c.def.trim()}));
    if(intoDeck){ keep.forEach(c=>intoDeck.cards.push({id:uid(),term:c.term,def:c.def,box:0})); touch(intoDeck); toast('Added '+keep.length+' cards'); location.hash='#/deck/'+intoDeck.id; }
    else { const d=newDeck(($('[data-name]').value||name||'New deck').trim(),keep); toast('Deck made with '+keep.length+' cards'); location.hash='#/deck/'+d.id; } };
  count(); box.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ---------------- play ---------------- */
const MODES={flip:'Flip',quiz:'Quick Quiz',match:'Match',type:'Type It',dig:'Dig-A-Match'};
function playView(d,mode){
  const cs=usable(d);
  view().innerHTML=`<div class="playhead"><a class="btn ghost sm" href="#/deck/${d.id}">← ${esc(d.title)}</a><span class="sp"></span><h1>${MODES[mode]||'Play'}</h1><span class="sp"></span><span class="stat" data-st></span></div><div data-stage></div>`;
  const stage=$('[data-stage]'), st=t=>{ const e=$('[data-st]'); if(e) e.textContent=t; };
  const done=(res)=>{ touch(d); results(stage,d,mode,res); };
  if(mode==='dig'){ if(!window.NKDig){ stage.innerHTML='<div class="stage">The game did not load. Refresh the page.</div>'; return; }
    stopGame=NKDig.start(stage,d,cs,{grade,status:st,done,best:(d.best||{}).dig||0}); return; }
  stage.innerHTML='<div class="stage"></div>'; const el=stage.firstChild;
  stopGame=({flip:playFlip,quiz:playQuiz,match:playMatch,type:playType})[mode||'flip'](el,d,cs,st,done)||null;
}
function results(stage,d,mode,res){
  const isBest=res.score!=null&&res.score>((d.best||{})[mode]||0)&&mode!=='match' || mode==='match'&&res.time&&(!(d.best||{}).match||res.time<d.best.match);
  if(isBest){ d.best=d.best||{}; d.best[mode]=mode==='match'?res.time:res.score; touch(d); }
  stage.innerHTML=`<div class="stage"><div class="res"><p class="eyebrow">${esc(res.title||'Round complete')}</p><div class="big">${esc(res.big)}</div><p class="muted">${esc(res.line||'')}${isBest?' · New best for this deck':''}</p>
    <div class="row" style="justify-content:center;margin-top:16px"><button class="btn nk" data-again>Play again</button>${res.missed&&res.missed.length?`<button class="btn line" data-flipmiss>Study the ${res.missed.length} I missed</button>`:''}<a class="btn line" href="#/deck/${d.id}">Back to the deck</a></div>
    ${res.missed&&res.missed.length?`<div class="misslist"><p class="small muted" style="margin:0 0 4px">To review</p>${res.missed.map(c=>`<div><b>${esc(c.term)}</b> · ${esc(c.def)}</div>`).join('')}</div>`:''}</div></div>`;
  $('[data-again]',stage).onclick=()=>route();
  const fm=$('[data-flipmiss]',stage); if(fm) fm.onclick=()=>{ const el=stage; el.innerHTML='<div class="stage"></div>'; stopGame=playFlip(el.firstChild,d,res.missed,t=>$('[data-st]').textContent=t,r=>{touch(d);results(stage,d,'flip',r);}); };
}
function onKey(fn){ const h=e=>{ if(e.target.matches('input,textarea')&&e.key!=='Enter') return; fn(e); }; addEventListener('keydown',h); return ()=>removeEventListener('keydown',h); }

function playFlip(el,d,cs,st,done){
  let q=cs.slice().sort((a,b)=>(a.box||0)-(b.box||0)||Math.random()-.5), i=0, got=0; const missed=[];
  const draw=()=>{ if(i>=q.length){ off(); return done({title:'Deck complete',big:got+' / '+q.length,line:'cards you knew',missed}); }
    const c=q[i]; st((i+1)+' / '+q.length);
    const defFirst=d.dir==='def';
    el.innerHTML=`<div class="fc${defFirst?' flip':''}" data-fc data-def="${defFirst?1:0}"><div class="in"><div class="face nc blank">${esc(c.term)}</div><div class="face back nc ruled"><div class="hd">${defFirst?'&nbsp;':esc(c.term)}</div><div class="ln">${esc(c.def)}</div></div></div></div>
      <p class="center small muted" style="text-align:center;margin:14px 0 0">Tap the card or press space to flip</p>
      <div class="fcbtns"><button class="btn learn" data-l>Still learning<span class="kbd">1</span></button><button class="btn got" data-g>Got it<span class="kbd">2</span></button></div>`;
    $('[data-fc]',el).onclick=()=>$('[data-fc]',el).classList.toggle('flip');
    $('[data-l]',el).onclick=()=>ans(false); $('[data-g]',el).onclick=()=>ans(true); };
  const ans=r=>{ const c=q[i]; grade(c,r); if(r) got++; else missed.push(c); i++; draw(); };
  const off=onKey(e=>{ if(e.key===' '){e.preventDefault();const f=$('[data-fc]',el);f&&f.classList.toggle('flip');} else if(e.key==='1'||e.key==='ArrowLeft') ans(false); else if(e.key==='2'||e.key==='ArrowRight') ans(true); });
  draw(); return off;
}
function playQuiz(el,d,cs,st,done){
  const q=shuffle(cs).slice(0,Math.min(12,cs.length)); let i=0,score=0,streak=0,right=0,timer=null,locked=false; const missed=[]; const LIMIT=15000;
  const draw=()=>{ if(i>=q.length){ stop(); return done({title:'Quick Quiz',big:score.toLocaleString(),line:right+' of '+q.length+' right',score,missed}); }
    const c=q[i]; const opts=shuffle([c,...shuffle(cs.filter(x=>x!==c&&back(d,x)!==back(d,c))).slice(0,3)]); locked=false;
    st(`${i+1}/${q.length} · ${score.toLocaleString()} pts`);
    el.innerHTML=`<div class="streak">${streak>=2?'STREAK x'+Math.min(3,1+Math.floor(streak/2)*.5).toFixed(1).replace('.0',''):''}</div><div class="timer"><i data-tm></i></div><div class="qprompt">${esc(front(d,c))}</div>
      <div class="qopts">${opts.map((o,k)=>`<button class="qopt" data-k="${k}"><i>${'ABCD'[k]}</i><span>${esc(back(d,o))}</span></button>`).join('')}</div>`;
    const t0=performance.now(); const bar=$('[data-tm]',el);
    const tick=()=>{ const left=Math.max(0,1-(performance.now()-t0)/LIMIT); bar.style.width=(left*100)+'%'; if(left<=0) return pick(-1); timer=requestAnimationFrame(tick); }; timer=requestAnimationFrame(tick);
    const pick=k=>{ if(locked) return; locked=true; cancelAnimationFrame(timer); const ok=k>=0&&opts[k]===c; const btns=$$('.qopt',el);
      btns[opts.indexOf(c)].classList.add('right'); if(k>=0&&!ok) btns[k].classList.add('wrong');
      grade(c,ok); if(ok){ right++; streak++; const mult=Math.min(3,1+Math.floor(streak/2)*.5); score+=Math.round((100+Math.round(100*Math.max(0,1-(performance.now()-t0)/LIMIT)))*mult); } else { streak=0; missed.push(c); }
      setTimeout(()=>{ i++; draw(); },ok?650:1500); };
    $$('.qopt',el).forEach(b=>b.onclick=()=>pick(+b.dataset.k)); el._pick=pick; };
  const off=onKey(e=>{ const k='1234'.indexOf(e.key)>=0?'1234'.indexOf(e.key):'abcd'.indexOf(e.key.toLowerCase()); if(k>=0&&el._pick) el._pick(k); });
  const stop=()=>{ cancelAnimationFrame(timer); off(); };
  draw(); return stop;
}
function playMatch(el,d,cs,st,done){
  const pool=shuffle(cs); const per=Math.min(6,pool.length); let start=performance.now(), penalty=0, round=0, iv=null; const rounds=Math.max(1,Math.ceil(Math.min(pool.length,18)/per)); const missed=new Set();
  const fmt=ms=>(ms/1000).toFixed(1)+'s';
  iv=setInterval(()=>st(`Round ${round+1}/${rounds} · ${fmt(performance.now()-start+penalty)}`),100);
  const draw=()=>{ if(round>=rounds){ clearInterval(iv); const time=Math.round(performance.now()-start+penalty); return done({title:'Match',big:fmt(time),line:missed.size?missed.size+' card'+(missed.size>1?'s':'')+' mixed up':'No mix-ups',time,missed:[...missed]}); }
    let set=pool.slice(round*per,round*per+per); if(set.length<2) set=pool.slice(-per);
    const tiles=shuffle(set.flatMap(c=>[{c,t:true},{c,t:false}])); let sel=null, left=set.length;
    el.innerHTML=`<div class="mgrid">${tiles.map((x,k)=>x.t?`<button class="mtile nc blank t" style="--r:${rot(x.c.id+'t',.9).toFixed(2)}deg" data-k="${k}">${esc(x.c.term)}</button>`:`<button class="mtile nc ruled" style="--r:${rot(x.c.id+'d',.9).toFixed(2)}deg" data-k="${k}"><div class="hd"></div><div class="ln">${esc(x.c.def)}</div></button>`).join('')}</div><p class="tiny muted" style="text-align:center;margin:14px 0 0">Pick a term, then its definition. A wrong pair adds 2 seconds.</p>`;
    $$('.mtile',el).forEach(b=>b.onclick=()=>{ const x=tiles[+b.dataset.k];
      if(!sel){ sel={x,b}; b.classList.add('sel'); return; }
      if(sel.b===b){ b.classList.remove('sel'); sel=null; return; }
      if(sel.x.c===x.c&&sel.x.t!==x.t){ grade(x.c,!missed.has(x.c)); sel.b.classList.add('gone'); b.classList.add('gone'); sel=null; if(--left===0){ round++; setTimeout(draw,350); } }
      else { penalty+=2000; missed.add(sel.x.c); missed.add(x.c); grade(sel.x.c,false); const a=sel.b; a.classList.remove('sel'); a.classList.add('bad'); b.classList.add('bad'); setTimeout(()=>{a.classList.remove('bad');b.classList.remove('bad');},450); sel=null; } }); };
  draw(); return ()=>clearInterval(iv);
}
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\([^)]*\)/g,' ').replace(/[^a-z0-9\s]/g,' ').replace(/\b(the|a|an)\b/g,' ').replace(/\s+/g,' ').trim();
function lev(a,b){ const m=a.length,n=b.length; if(!m)return n; if(!n)return m; let p=Array.from({length:n+1},(_,j)=>j); for(let i=1;i<=m;i++){ const c=[i]; for(let j=1;j<=n;j++) c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=c; } return p[n]; }
function close(a,b){ a=norm(a); b=norm(b); if(!a) return false; if(a===b) return true; return lev(a,b)<=Math.max(1,Math.floor(b.length/7)); }
function playType(el,d,cs,st,done){
  const q=shuffle(cs).slice(0,Math.min(15,cs.length)); let i=0,right=0; const missed=[];
  const draw=()=>{ if(i>=q.length){ off(); return done({title:'Type It',big:right+' / '+q.length,line:'spelled from memory',score:right,missed}); }
    const c=q[i]; let hints=0, answered=false; st((i+1)+' / '+q.length);
    el.innerHTML=`<p class="eyebrow" style="text-align:center">What term matches this?</p><div class="qprompt">${esc(c.def)}</div>
      <form class="tin" data-f><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the term" data-in><button class="btn nk">Check</button></form>
      <div class="fb" data-fb><button class="btn ghost xs" type="button" data-h>Show a hint</button></div>`;
    const inp=$('[data-in]',el), fb=$('[data-fb]',el); inp.focus();
    const hintBtn=()=>{ const b=$('[data-h]',el); if(b) b.onclick=()=>{ hints++; const w=c.term; fb.innerHTML=`<span class="muted small">Starts with <b>${esc(w.slice(0,Math.min(w.length-1,hints*2)))}</b>${'_'.repeat(Math.max(0,w.length-hints*2)).replace(/_/g,' _')}</span> <button class="btn ghost xs" type="button" data-h>More</button>`; hintBtn(); }; }; hintBtn();
    $('[data-f]',el).onsubmit=e=>{ e.preventDefault(); if(answered){ i++; return draw(); } answered=true; const ok=close(inp.value,c.term); inp.readOnly=true;
      if(ok){ right++; grade(c,hints===0); fb.innerHTML=`<p class="ok">Right: ${esc(c.term)}</p><p class="tiny muted">Press Enter for the next card</p>`; setTimeout(()=>{ if(answered&&q[i]===c){ i++; draw(); } },900); }
      else { grade(c,false); missed.push(c); fb.innerHTML=`<p class="no">The answer is <b>${esc(c.term)}</b></p><div class="row" style="justify-content:center"><button class="btn ghost xs" type="button" data-ok>I was right</button><button class="btn line xs" type="button" data-nx>Next card</button></div>`;
        $('[data-ok]',el).onclick=()=>{ missed.pop(); right++; c.box=Math.max(1,(c.box||1)); grade(c,true); i++; draw(); }; $('[data-nx]',el).onclick=()=>{ i++; draw(); }; } };
  };
  const off=()=>{}; draw(); return off;
}

/* ---------------- start ---------------- */
function start(){
  load(); seed();
  // a deck handed over from another tool (the Teacher Hub's "Play in Notekin")
  const m=location.search.match(/[?&]deck=([^&]+)/);
  if(m){ try{ const data=b64dec(decodeURIComponent(m[1])); history.replaceState(null,'',location.pathname+'#/shared/'+m[1]); }catch(e){} }
  addEventListener('hashchange',route); route();
}
window.Notekin={start,toast,esc,shuffle,front,back,save:()=>save()};
})();
