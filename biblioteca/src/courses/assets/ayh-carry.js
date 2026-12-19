/* Ate Your Homework: hand-offs that arrive from the iPhone apps.
   An app can't share browser storage with the website, so when an app opens a website page to hand
   something over (a Notekin deck to KeepMe, pictures to Hand-it-Out...), it adds the hand-off to the
   link: ...#/route|ayhcarry=<base64 JSON>. This puts it into this browser's storage and cleans the
   address before the page's own scripts run. Only the hand-off keys are accepted. */
(function(){
  var h=location.hash, i=h.indexOf('ayhcarry='); if(i<0) return;
  var rest=h.slice(0,i).replace(/[|&]$/,'');
  try{
    var b=h.slice(i+9).replace(/-/g,'+').replace(/_/g,'/');
    var o=JSON.parse(decodeURIComponent(escape(atob(b))));
    for(var k in o) if(/^ayh\.(bridge\.[a-z]+|notekin\.handoff|practiced\.handoff|bib\.handoff|visuals\.v1)$/.test(k) && typeof o[k]==='string') localStorage.setItem(k,o[k]);
  }catch(e){ console.warn('ayh-carry', e); }
  history.replaceState(null,'',location.pathname+location.search+(rest&&rest!=='#'?rest:''));
})();
