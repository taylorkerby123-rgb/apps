/* Explore: student learning platforms and a "learn something new" card */
(function(){
  const esc=s=>UI.esc(s);
  const topics={
    'Space':['Black_hole','Saturn','Aurora','Exoplanet','International_Space_Station','Milky_Way','Solar_eclipse','Mars'],
    'Animals':['Octopus','Tardigrade','Axolotl','Monarch_butterfly','Honey_bee','Blue_whale','Mantis_shrimp','Pangolin'],
    'Earth':['Great_Barrier_Reef','Plate_tectonics','Volcano','Amazon_rainforest','Water_cycle','Grand_Canyon','Coral_reef','Tornado'],
    'Body and mind':['Neuron','Sleep','Memory','Immune_system','Placebo','Circadian_rhythm','Microbiome','Growth_mindset'],
    'History':['Library_of_Alexandria','Silk_Road','Printing_press','Great_Wall_of_China','Machu_Picchu','Rosetta_Stone','Terracotta_Army','Pompeii'],
    'Math and tech':['Fibonacci_sequence','Golden_ratio','Pi','Prime_number','Cryptography','Internet','Fractal','Origami'],
    'Arts and words':['Jazz','Haiku','Alphabet','Stained_glass','Mosaic','Calligraphy','Shadow_play','Blues']
  };
  const RELATED={'Space':['quantum','Quantum Physics'],'Animals':['compbrain','Comparative Brains'],'Earth':['healthcare','American Healthcare and Informatics'],'Body and mind':['psych101','Introduction to Psychology'],'History':['eurohist','European History'],'Math and tech':['stats','Statistics'],'Arts and words':['music','Music Theory']};
  RELATED['Earth']=['sociology','Sociology and Social Determinants of Health'];
  async function load(title){
    const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(title));
    if(!r.ok) throw new Error('not found');
    return r.json();
  }
  function mount(el){
    let cat='';
    el.innerHTML=`<div class="chips" style="margin-bottom:16px"><button class="chip on" data-c="">Surprise me</button>${Object.keys(topics).map(k=>`<button class="chip" data-c="${k}">${k}</button>`).join('')}</div><div data-card></div>`;
    const show=async()=>{
      const pool=cat?topics[cat]:Object.values(topics).flat();
      const t=pool[Math.floor(Math.random()*pool.length)];
      const box=el.querySelector('[data-card]');
      box.innerHTML='<div class="empty">Finding something good…</div>';
      try{
        const d=await load(t);
        const img=d.thumbnail&&d.thumbnail.source;
        const c0=cat||Object.keys(topics).find(k=>topics[k].includes(t)); const rel=RELATED[c0];
        box.innerHTML=`<div class="explore-card"><div class="pic" style="${img?`background-image:url('${esc(img)}')`:'background:var(--gold-soft)'}"></div><div class="body">
          <span class="eyebrow">${esc(c0)}</span><h2>${esc(d.title)}</h2><p>${esc(d.extract)}</p>
          <div class="btn-row"><button class="btn gold" data-next>Show me another</button>${rel?`<a class="btn line" href="/courses/${rel[0]}/">Keep going: ${esc(rel[1])}</a>`:''}<a class="btn ghost" href="/courses/retro-review/">Play Retro Review</a></div>
          <p class="tiny muted" style="margin-top:12px">Summary${img?' and picture':''} from Wikipedia, shared under CC BY-SA.</p></div></div>`;
      }catch(e){
        box.innerHTML=`<div class="explore-card"><div class="pic" style="background:var(--gold-soft)"></div><div class="body"><h2>${esc(t.replace(/_/g,' '))}</h2><p>Look this one up and find one surprising fact to share.</p><div class="btn-row"><button class="btn gold" data-next>Show me another</button><a class="btn line" href="/courses/">Browse our courses</a></div></div></div>`;
      }
      box.querySelector('[data-next]').onclick=show;
    };
    el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{cat=b.dataset.c;el.querySelectorAll('[data-c]').forEach(x=>x.classList.toggle('on',x===b));show();});
    show();
  }
  window.Explore={mount,topics};
})();
