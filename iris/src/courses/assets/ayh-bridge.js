/* Ate Your Homework: tool-to-tool hand-offs.
   One tool leaves a package in this browser and opens the next tool, which picks it up once.
   Key: ayh.bridge.<target>  (targets: hub, sierratest, practiced, notekin, snapgap)
   Package: {ts, from, fromName, ...payload}. Packages older than a day are ignored.
   Older hand-offs (ayh.notekin.handoff, ayh.bib.handoff, ayh.practiced.handoff) keep working alongside this. */
(function(){
  const PRE = 'ayh.bridge.', DAY = 864e5;
  function send(target, payload, url, opts){
    opts = opts || {};
    try{ localStorage.setItem(PRE+target, JSON.stringify(Object.assign({ts:Date.now()}, payload))); }
    catch(e){ return false; }
    if(url){ if(opts.sameTab) location.href = url; else { const w = window.open(url, '_blank'); if(!w) location.href = url; } }
    return true;
  }
  function read(target){
    try{ const h = JSON.parse(localStorage.getItem(PRE+target) || 'null'); return h && Date.now()-h.ts < DAY ? h : null; }catch(e){ return null; }
  }
  function take(target){ const h = read(target); try{ localStorage.removeItem(PRE+target); }catch(e){} return h; }
  /* Pictures made in Calcupix, Kneebone, and Be Sharp (shared with Hand-it-Out) */
  function pictures(){ try{ return JSON.parse(localStorage.getItem('ayh.visuals.v1') || '[]'); }catch(e){ return []; } }
  const svgURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  window.AYHBridge = {send, read, take, pictures, svgURL};
})();
