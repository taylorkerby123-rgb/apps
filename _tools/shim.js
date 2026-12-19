/* Ate Your Homework teacher tool apps: the app-only layer, loaded before the tool's own code.
   On the website this file is never loaded. In the app (Capacitor) it covers what a web page
   can't do inside an iPhone app:
   - links to other ateyourhomework.com pages open in an in-app Safari window
   - downloads (a[download]) open the share sheet, so files can be saved or sent
   - window.print() and print-from-a-popup use AirPrint
   AYH_APP_LOCAL (set by the build) lists the site paths that are bundled in this app. */
(function(){
"use strict";
var SITE='https://ateyourhomework.com';
var CAP=window.Capacitor;
var NATIVE=!!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
var LOCAL=window.AYH_APP_LOCAL||[];
var P=function(){ return (CAP && CAP.Plugins) || {}; };
document.documentElement.classList.add('ayh-app');

/* ---------- links ---------- */
function outside(u){
  if(!u || /^(javascript:|mailto:|tel:|sms:|blob:|data:|#)/i.test(u)) return null;
  var url; try{ url=new URL(u, location.href); }catch(e){ return null; }
  if(url.origin===location.origin){
    if(LOCAL.some(function(p){ return url.pathname.indexOf(p)===0; })) return null; // bundled in the app
    return SITE+url.pathname+url.search+url.hash;
  }
  return /^https?:$/.test(url.protocol)? url.href : null;
}
/* Hand-offs: tools pass data to each other in browser storage (Notekin deck to KeepMe, pictures to
   Hand-it-Out...). The website can't see this app's storage, so hand-offs written in the last two minutes
   ride along in the link; the website's ayh-carry.js puts them back. */
var HANDOFF=/^ayh\.(bridge\.[a-z]+|notekin\.handoff|practiced\.handoff|bib\.handoff|visuals\.v1)$/, recent={};
try{ var setItem=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(this===window.localStorage && HANDOFF.test(k)) recent[k]=Date.now(); return setItem.apply(this,arguments); }; }catch(e){}
function withHandoff(href){
  if(href.indexOf(SITE+'/')!==0) return href;
  var o={}, n=0, now=Date.now();
  for(var k in recent){ if(now-recent[k]<120000){ var v=localStorage.getItem(k); if(v!=null){ o[k]=v; n+=v.length; } } }
  recent={};
  if(!Object.keys(o).length || n>1500000) return href;
  var b=btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return href+(href.indexOf('#')>=0?'|':'#')+'ayhcarry='+b;
}
function openOutside(href){
  href=withHandoff(href);
  var B=P().Browser;
  if(B) B.open({url:href, presentationStyle:'popover'}); else location.href=href;
}
/* go(u): the build rewrites the tools' location.href='/...' to this, so website pages open outside the app */
function go(u){ var o=NATIVE && outside(String(u)); if(o) openOutside(o); else location.href=u; }
window.AYHApp={native:NATIVE, site:SITE, open:openOutside, outside:outside, go:go};
if(!NATIVE) return;

document.addEventListener('click', function(e){
  var a=e.target && e.target.closest && e.target.closest('a[href]'); if(!a) return;
  if(a.hasAttribute('download')){ e.preventDefault(); saveDownload(a); return; }
  var o=outside(a.getAttribute('href')); if(!o) return;
  e.preventDefault(); openOutside(o);
}, true);

/* ---------- website functions ----------
   fetch('/api/...') means a Netlify function on ateyourhomework.com (e.g. Biblioteca's link titles). */
var wFetch=window.fetch;
window.fetch=function(input, init){
  if(typeof input==='string' && /^\/(api|\.netlify)\//.test(input)) input=SITE+input;
  return wFetch.call(this, input, init);
};

/* ---------- downloads -> share sheet ---------- */
function blobToBase64(b){ return new Promise(function(res,rej){ var r=new FileReader(); r.onload=function(){ res(String(r.result).split(',')[1]||''); }; r.onerror=rej; r.readAsDataURL(b); }); }
function saveDownload(a){
  var name=(a.getAttribute('download')||'download').replace(/[\\/:*?"<>|]+/g,'-')||'download';
  var FS=P().Filesystem, SH=P().Share; if(!FS||!SH) return;
  fetch(a.href).then(function(r){ return r.blob(); }).then(blobToBase64).then(function(data){
    return FS.writeFile({path:name, data:data, directory:'CACHE'});
  }).then(function(w){ return SH.share({title:name, files:[w.uri]}); })
    .catch(function(e){ if(!/cancel/i.test(String(e&&e.message))) console.warn('download', e); });
}
var aClick=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){
  if(this.hasAttribute('download') && this.href){ saveDownload(this); return; }
  var o=outside(this.getAttribute('href')); if(o){ openOutside(o); return; }
  return aClick.apply(this, arguments);
};

/* ---------- printing -> AirPrint ---------- */
function printer(){ return P().Printer; }
window.print=function(){ var p=printer(); if(p) p.printWebView({name:document.title||'Print'}).catch(function(e){ console.warn('print', e); }); };
/* window.open('') is how some tools build a page just for printing: hand back a hidden frame
   whose print() sends its HTML to AirPrint. Any other address opens outside the app. */
var wOpen=window.open;
window.open=function(u, target, feat){
  if(!u || u==='about:blank'){
    var f=document.createElement('iframe'); f.setAttribute('aria-hidden','true');
    f.style.cssText='position:fixed;left:-10000px;top:0;width:800px;height:1000px;border:0;visibility:hidden';
    document.body.appendChild(f);
    var w=f.contentWindow;
    w.print=function(){ var p=printer(); var html='<!doctype html>'+w.document.documentElement.outerHTML;
      if(p) p.printHtml({name:w.document.title||document.title||'Print', html:html}).catch(function(e){ console.warn('print', e); });
      setTimeout(function(){ f.remove(); }, 60000); };
    w.close=function(){ f.remove(); };
    return w;
  }
  var o=outside(String(u)); if(o){ openOutside(o); return {closed:false, close:function(){}, focus:function(){}, document:null}; } // opened outside; a stand-in so callers don't retry
  return wOpen.apply(window, arguments);
};
})();
