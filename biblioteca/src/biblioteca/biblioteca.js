/* Build-A-Biblioteca: a teacher's Google Drive folder, shown as a class bookcase.
   - Each file in the folder is a book; each subfolder is a shelf (deeper folders fold into their shelf).
   - Teachers can rename, recolor, hide, and rearrange books, add web links, and add shelves.
   - The teacher's copy lives in hubTeachers/{uid}/library/{id} (kind "biblioteca").
   - Sharing with a class writes hubClasses/{cid}/announcements/bib_{id}: a stream post with a link to the bookcase
     and a snapshot of it, which class members can read. Every save refreshes the shared snapshot.
   - Drive: a folder shared "Anyone with the link" is read with the site's Google API key. A private folder is read
     after the teacher connects Google Drive (read-only), which asks Google for a one-hour access token. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const view=()=>$('#view');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const H=window.AYH_HUB||{}, CFG=window.AYH_CONFIG||{};
const API_KEY=H.googleApiKey||(CFG.firebase&&CFG.firebase.apiKey)||'';
const toast=m=>UI.toast(m,3200);
const {hash,KINDS,SWATCHES,shade,light,spine,bookHTML,caseHTML}=window.Bookcase;

/* ---------------- book look ---------------- */
function kindOf(mime,name){
  mime=mime||''; name=(name||'').toLowerCase();
  if(mime.includes('google-apps.document')||/wordprocessingml|msword|opendocument.text|rtf/.test(mime)) return 'doc';
  if(mime.includes('google-apps.presentation')||/presentationml|powerpoint/.test(mime)) return 'slides';
  if(mime.includes('google-apps.spreadsheet')||/spreadsheetml|excel|csv/.test(mime)) return 'sheet';
  if(mime.includes('google-apps.form')) return 'form';
  if(mime.includes('google-apps.site')) return 'site';
  if(mime==='application/pdf') return 'pdf';
  if(mime.startsWith('video/')) return 'video';
  if(mime.startsWith('audio/')) return 'audio';
  if(mime.startsWith('image/')||mime.includes('google-apps.drawing')) return 'image';
  if(/\.(url|webloc)$/.test(name)) return 'link';
  return 'file';
}
function linkKind(url){ return /youtube\.com|youtu\.be|vimeo\.com/.test(url)?'video':/docs\.google\.com\/document/.test(url)?'doc':/docs\.google\.com\/presentation/.test(url)?'slides':/docs\.google\.com\/spreadsheets/.test(url)?'sheet':/\.pdf($|\?)/i.test(url)?'pdf':'link'; }
// file names to readable titles: no extension, no " (1)" copy numbers, and dashes or underscores as spaces in slug-style names
const cleanTitle=n=>{ let t=String(n||'Untitled').replace(/\.(pdf|docx?|pptx?|xlsx?|csv|txt|rtf|odt|mp4|mov|m4v|webm|mp3|m4a|wav|png|jpe?g|gif|webp|url|webloc)$/i,'').replace(/\s*\(\d+\)$/,'').replace(/_+/g,' ').trim();
  if(!/\s/.test(t)&&/[a-z]-[a-z]/i.test(t)) t=t.replace(/-+/g,' '); return (t.charAt(0).toUpperCase()+t.slice(1))||'Untitled'; };

/* ---------------- state ---------------- */
let me=null, MODE='teacher', CASES=[], bc=null, classes=[], preview=false, saveT=null;
const libPath=id=>`hubTeachers/${me.uid}/library/${id}`;
function blank(title){ return {id:'bib'+uid(),title:title||'Class Library',folderUrl:'',folderId:'',folderName:'',sections:[{id:'s_main',name:'Main shelf'}],books:[],shared:[],createdAt:Date.now(),updatedAt:Date.now(),syncedAt:0}; }
async function loadCases(){ const all=await DB.list(`hubTeachers/${me.uid}/library`,{where:['kind','==','biblioteca']}).catch(()=>[]); CASES=all.map(x=>Object.assign(x.data||{},{id:x.id})).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)); }
function snapshot(b){ return {title:b.title,sections:b.sections,style:b.style||'covers',books:b.books.filter(x=>!x.hidden).map(x=>({id:x.id,title:x.label||x.auto||x.title,url:x.url,kind:x.kind,section:x.section,color:x.color||'',addedAt:x.addedAt||0,note:x.note||''})),updatedAt:b.updatedAt,teacher:me.name||''}; }
function studentURL(cid){ return location.origin+'/biblioteca/?c='+encodeURIComponent(cid)+'&b='+encodeURIComponent(bc.id); }
function save(now){
  bc.updatedAt=Date.now(); clearTimeout(saveT);
  const run=async()=>{ try{
      await DB.set(libPath(bc.id),{kind:'biblioteca',title:bc.title,createdAt:bc.createdAt,updatedAt:bc.updatedAt,data:bc});
      await Promise.all((bc.shared||[]).map(cid=>DB.update(`hubClasses/${cid}/announcements/bib_${bc.id}`,{biblioteca:snapshot(bc),updatedAt:bc.updatedAt,text:shareText(),url:studentURL(cid)}).catch(e=>console.warn(e))));
      const s=$('[data-saved]'); if(s) s.textContent='Saved';
    }catch(e){ console.error(e); toast('Could not save: '+(e.message||e)); } };
  const s=$('[data-saved]'); if(s) s.textContent='Saving…';
  if(now) return run(); saveT=setTimeout(run,900);
}
const shareText=()=>`Class library: ${bc.title}. Open the bookcase to find your readings, videos, and resources.`;

/* ---------------- Google Drive ---------------- */
function folderIdFrom(s){ s=String(s||'').trim(); let m=s.match(/\/folders\/([\w-]{10,})/)||s.match(/[?&]id=([\w-]{10,})/); if(m) return m[1]; return /^[\w-]{15,}$/.test(s)?s:''; }
let TOKEN=null;
try{ const t=JSON.parse(sessionStorage.getItem('bib.tok')||'null'); if(t&&t.exp>Date.now()+60000) TOKEN=t; }catch(e){}
const token=()=>TOKEN&&TOKEN.exp>Date.now()+30000?TOKEN.t:null;
async function connectDrive(){
  if(DB.mode!=='firebase') throw new Error('Connecting Google Drive works on the live site with a signed-in account.');
  const app=firebase.apps.find(a=>a.name==='drive')||firebase.initializeApp(CFG.firebase,'drive');
  const p=new firebase.auth.GoogleAuthProvider(); p.addScope('https://www.googleapis.com/auth/drive.readonly'); p.setCustomParameters({prompt:'select_account'});
  const r=await app.auth().signInWithPopup(p);
  const t=r.credential&&r.credential.accessToken; app.auth().signOut().catch(()=>{});
  if(!t) throw new Error('Google did not grant Drive access.');
  TOKEN={t,exp:Date.now()+55*60000,email:r.user&&r.user.email}; try{ sessionStorage.setItem('bib.tok',JSON.stringify(TOKEN)); }catch(e){}
  return t;
}
async function drive(path,params,tok){
  const u=new URL('https://www.googleapis.com/drive/v3/'+path);
  Object.entries(Object.assign({supportsAllDrives:'true'},params||{})).forEach(([k,v])=>u.searchParams.set(k,v));
  if(!tok&&API_KEY) u.searchParams.set('key',API_KEY);
  const r=await fetch(u.toString(),{headers:tok?{Authorization:'Bearer '+tok}:{}});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){ const er=(j.error&&j.error.errors&&j.error.errors[0])||{}; const e=new Error((j.error&&j.error.message)||('Drive returned '+r.status)); e.status=r.status; e.reason=er.reason||(j.error&&j.error.status)||''; throw e; }
  return j;
}
async function driveRaw(path,params,tok){
  const u=new URL('https://www.googleapis.com/drive/v3/'+path); Object.entries(params||{}).forEach(([k,v])=>u.searchParams.set(k,v));
  if(!tok&&API_KEY) u.searchParams.set('key',API_KEY);
  const r=await fetch(u.toString(),{headers:tok?{Authorization:'Bearer '+tok}:{}}); if(!r.ok) throw Object.assign(new Error('Drive returned '+r.status),{status:r.status});
  return r.text();
}
/* A Google Doc or Sheet named "Links" (or "Unit 2 Links", "Links: week 3") is read, and every link in it
   becomes its own book on that shelf, titled with the link's text. */
const isLinksDoc=(name,mime)=>/google-apps\.(document|spreadsheet)/.test(mime||'')&&/(^|[\s_:-])links?([\s_:-]|$)/i.test(String(name||'').trim());
function unwrap(href){ try{ const u=new URL(href); if(/(^|\.)google\.com$/.test(u.hostname)&&u.pathname==='/url'&&u.searchParams.get('q')) return u.searchParams.get('q'); }catch(e){} return href; }
const looksURL=t=>/^(https?:\/\/|www\.)\S+$/i.test(String(t).trim());
const prettyURL=u=>{ try{ const x=new URL(u); return (x.hostname.replace(/^www\./,'')+x.pathname).replace(/\/$/,'').slice(0,60); }catch(e){ return u; } };
/* Reads the links in a document in order. Headings like "Audio" or "Video" set the kind of book;
   text right after a link (the description) is kept as the book's note. */
function linksFromHTML(html){
  const doc=new DOMParser().parseFromString(html,'text/html'), out=[], seen=new Set();
  const clean=t=>String(t||'').replace(/\s+/g,' ').replace(/^[\s*_"“”•–—-]+|[\s*_]+$/g,'').trim();
  const hintFrom=h=>/audio|podcast|listen|radio/i.test(h)?'audio':/video|watch|film|documentar/i.test(h)?'video':/reading|article/i.test(h)?'link':'';
  let heading='', last=null;
  const els=doc.body?doc.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,td'):[];
  els.forEach(el=>{
    if(el.closest('li,td')&&el.tagName==='P') return; // paragraphs inside list items and table cells are read with them
    const txt=clean(el.textContent);
    if(/^H[1-6]$/.test(el.tagName)){ if(txt) heading=txt; last=null; return; }
    const anchors=[...el.querySelectorAll('a[href]')];
    if(!anchors.length){ if(last&&!last.note&&txt.length>25&&!looksURL(txt)) last.note=txt.slice(0,600); return; }
    anchors.forEach(a=>{
      const url=unwrap(a.getAttribute('href')).trim(); if(!/^https?:\/\//i.test(url)||seen.has(url)) return; seen.add(url);
      let t=clean(a.textContent);
      if(!t||looksURL(t)){ const line=clean(txt.replace(a.textContent,'').replace(/[\s:|\-–—]+$/,'').replace(/^[\s:|\-–—•]+/,'')); t=line&&!looksURL(line)?line:''; }
      last={url,title:t||prettyURL(url),hint:hintFrom(heading)}; out.push(last);
    });
    // a description on the same line as a single link becomes its note
    if(anchors.length===1&&last){ const rest=clean(txt.replace(anchors[0].textContent,'')); if(rest.length>25&&!looksURL(rest)&&!last.title.includes(rest)) last.note=rest.slice(0,600); }
  });
  // addresses typed without a link
  doc.querySelectorAll('p,li,br,td,div,h1,h2,h3,h4,h5,h6,tr').forEach(e=>e.append(' \n '));
  (doc.body?doc.body.textContent:'').replace(/https?:\/\/[^\s<>"')]+/g,m=>{ const u=m.replace(/[.,;]+$/,''); if(!seen.has(u)){ seen.add(u); out.push({url:u,title:prettyURL(u),hint:''}); } return m; });
  return out;
}
function linksFromCSV(csv){
  const out=[], seen=new Set();
  csv.split(/\r?\n/).forEach(line=>{ const cells=line.split(',').map(c=>c.replace(/^"|"$/g,'').trim()); const url=cells.find(c=>/^https?:\/\//i.test(c)); if(!url||seen.has(url)) return; seen.add(url);
    const title=cells.find(c=>c&&!/^https?:\/\//i.test(c)); out.push({url,title:title||prettyURL(url)}); });
  return out;
}
async function listChildren(id,tok){
  let out=[], pageToken='';
  do{ const j=await drive('files',Object.assign({q:`'${id}' in parents and trashed=false`,fields:'nextPageToken,files(id,name,mimeType,webViewLink,modifiedTime,shortcutDetails)',pageSize:'1000',includeItemsFromAllDrives:'true',orderBy:'folder,name'},pageToken?{pageToken}:{}),tok);
    out=out.concat(j.files||[]); pageToken=j.nextPageToken||''; }while(pageToken);
  return out;
}
/* Reads the folder: files at the top go on the first shelf; each subfolder becomes a shelf; folders inside
   a subfolder (up to 3 levels) add their files to that subfolder's shelf. */
async function readFolder(rootId,tok,force){
  force=force||{};
  const root=await drive('files/'+rootId,{fields:'id,name,mimeType,webViewLink'},tok);
  if(root.mimeType!=='application/vnd.google-apps.folder') throw Object.assign(new Error('That link is a file, not a folder. Share the folder that holds your resources.'),{reason:'notFolder'});
  const shelves=[{id:'f_'+root.id,name:root.name,folder:root.id}], files=[], linkDocs=[]; let folders=0, links=0;
  async function walk(fid,shelf,depth){
    const kids=await listChildren(fid,tok);
    for(const f of kids){
      const isFolder=f.mimeType==='application/vnd.google-apps.folder'||(f.shortcutDetails&&f.shortcutDetails.targetMimeType==='application/vnd.google-apps.folder');
      if(isFolder){ if(++folders>80||depth>=3) continue; const tid=(f.shortcutDetails&&f.shortcutDetails.targetId)||f.id;
        let sh=shelf; if(depth===0){ sh={id:'f_'+tid,name:f.name,folder:tid}; shelves.push(sh); } await walk(tid,sh,depth+1); continue; }
      const sc=f.shortcutDetails; const mime=sc?sc.targetMimeType:f.mimeType; const fileId=sc?sc.targetId:f.id;
      if(isLinksDoc(f.name,mime)||(force[fileId]&&/google-apps\.(document|spreadsheet)/.test(mime))){ linkDocs.push({id:fileId,name:f.name,mime,shelf:shelf.id,url:f.webViewLink}); continue; }
      files.push({driveId:fileId,title:cleanTitle(f.name),kind:kindOf(mime,f.name),url:sc?`https://drive.google.com/open?id=${fileId}`:(f.webViewLink||`https://drive.google.com/open?id=${fileId}`),shelf:shelf.id,modified:f.modifiedTime});
    }
  }
  await walk(root.id,shelves[0],0);
  for(const d of linkDocs){
    try{
      const sheet=/spreadsheet/.test(d.mime);
      const txt=await driveRaw('files/'+d.id+'/export',{mimeType:sheet?'text/csv':'text/html'},tok);
      const found=sheet?linksFromCSV(txt):linksFromHTML(txt);
      found.forEach(l=>{ links++; const k=linkKind(l.url); files.push({driveId:'L:'+d.id+':'+hash(l.url).toString(36),title:l.title.slice(0,300),kind:k!=='link'?k:(l.hint||'link'),url:l.url,shelf:d.shelf,note:l.note||'',linkDoc:d.id,linkDocName:d.name}); });
    }catch(e){ console.warn('Could not read',d.name,e); files.push({driveId:d.id,title:cleanTitle(d.name),kind:/spreadsheet/.test(d.mime)?'sheet':'doc',url:d.url||`https://drive.google.com/open?id=${d.id}`,shelf:d.shelf}); }
  }
  return {root,shelves,files,links,linkDocs:linkDocs.length};
}
function explain(e,usedToken){
  const r=(e.reason||'')+' '+(e.message||'');
  if(/notFolder/.test(r)) return e.message;
  if(/accessNotConfigured|SERVICE_DISABLED|has not been used|is disabled/i.test(r)) return 'The Google Drive API is not turned on for the site yet. The one-time setup steps are under "Setting up Google Drive" below.';
  if(/API_KEY|keyInvalid|blocked|referer/i.test(r)) return 'The site\'s Google key is not allowed to read Drive yet. The one-time setup steps are under "Setting up Google Drive" below.';
  if(e.status===404||/notFound/i.test(r)) return usedToken?'Drive could not find that folder in the Google account you connected. Check the link, or connect the account that owns the folder.':'That folder is private. Either share it as "Anyone with the link can view", or press Connect Google Drive to read it with your account.';
  if(e.status===401||e.status===403) return usedToken?'Google did not allow access. Connect Google Drive again.':'That folder is private. Share it as "Anyone with the link can view", or press Connect Google Drive.';
  return 'Drive said: '+(e.message||e);
}
async function sync(interactive){
  const say=(t,k)=>{ const st=$('[data-dstatus]'); if(st){ st.textContent=t; st.className='status '+(k||''); } };
  const id=folderIdFrom(bc.folderUrl); if(!id) return say('Paste the link to a Google Drive folder first.','err');
  bc.folderId=id; say('Reading your Drive folder…');
  let data=null, err=null;
  const tries=token()?[token()]:[null];
  for(const tk of tries){ try{ data=await readFolder(id,tk,bc.linkDocs); break; }catch(e){ err=e; } }
  if(!data&&!token()&&interactive&&DB.mode==='firebase'){ /* fall back to the teacher's own Drive */ }
  if(!data){ say(explain(err,!!token()),'err'); return false; }
  const missed=[];
  for(const f of (bc.moreFolders||[])){
    say(`Reading ${f.name||'another folder'}…`);
    try{ const d=await readFolder(f.id,token(),bc.linkDocs); f.name=d.root.name; d.shelves.forEach(x=>x.src=f.id); data.shelves.push(...d.shelves.filter(x=>!data.shelves.some(y=>y.id===x.id))); data.files.push(...d.files); data.links+=d.links; data.linkDocs+=d.linkDocs; }
    catch(e){ missed.push(f.name||'a folder'); console.warn(e);
      /* keep that folder's books rather than dropping them on a failed read */
      bc.books.filter(b=>b.driveId&&bc.sections.some(s=>s.id===b.section&&s.src===f.id)).forEach(b=>data.files.push({driveId:b.driveId,title:b.title,url:b.url,kind:b.kind,shelf:b.section,note:b.note,linkDoc:b.linkDoc,linkDocName:b.linkDocName}));
      bc.sections.filter(s=>s.src===f.id).forEach(s=>data.shelves.push({id:s.id,name:s.name,src:f.id})); }
  }
  merge(data); bc.syncedAt=Date.now(); save(true); editor(); setTimeout(()=>findTitles(),50);
  const nf=data.files.length-data.links;
  const nfo=(bc.moreFolders||[]).length;
  say(`Synced ${nf} file${nf===1?'':'s'}${data.links?` and ${data.links} link${data.links===1?'':'s'} from ${data.linkDocs>1?data.linkDocs+' link lists':'a link list'}`:''} from "${data.root.name}"${nfo?` and ${nfo} more folder${nfo>1?'s':''}`:''} just now.${missed.length?` Could not read ${missed.join(', ')}; its books were kept.`:''}`,missed.length?'err':'ok');
  return true;
}
function merge({root,shelves,files}){
  bc.folderName=root.name;
  if(bc.title==='Class Library'||!bc.title) bc.title=root.name;
  // shelves from Drive: add new ones, keep teacher renames, keep teacher-made shelves
  shelves.forEach((s,i)=>{ let ex=bc.sections.find(x=>x.id===s.id); if(!ex){ if(i===0&&bc.sections.length===1&&bc.sections[0].id==='s_main'&&!bc.books.some(b=>b.section==='s_main')){ bc.sections[0]={id:s.id,name:s.name,drive:true}; } else bc.sections.push({id:s.id,name:s.name,drive:true,src:s.src||''}); } else if(s.src) ex.src=s.src; });
  const seen=new Set(files.map(f=>f.driveId)), now=Date.now();
  // drop Drive books that left the folder; keep links the teacher added
  bc.books=bc.books.filter(b=>!b.driveId||seen.has(b.driveId));
  files.forEach(f=>{
    const ex=bc.books.find(b=>b.driveId===f.driveId);
    const extra={note:f.note||'',linkDoc:f.linkDoc||'',linkDocName:f.linkDocName||''};
    if(ex){ ex.title=f.title; ex.url=f.url; ex.kind=f.kind; Object.assign(ex,extra); if(!ex.moved) ex.section=f.shelf; }
    else bc.books.push(Object.assign({id:'k'+uid(),driveId:f.driveId,title:f.title,url:f.url,kind:f.kind,section:f.shelf,addedAt:bc.syncedAt?now:0},extra));
  });
  // empty Drive shelves for folders that were removed
  const live=new Set(shelves.map(s=>s.id)); bc.sections=bc.sections.filter(s=>!s.drive||live.has(s.id)||bc.books.some(b=>b.section===s.id));
  if(!bc.sections.length) bc.sections=[{id:'s_main',name:'Main shelf'}];
  bc.books.forEach(b=>{ if(!bc.sections.some(s=>s.id===b.section)) b.section=bc.sections[0].id; });
}



/* ---------------- readable titles ----------------
   Files and links whose names look machine-made ("S40596-023-01927-x", "Nihms-1627978", "IMG_2041",
   a bare web address) are opened and given the title found inside: a PDF's own title or the large
   heading on its first page, the first line of a Google Doc or Slides deck, or a web page's title. */
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', PDFW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const loaded={};
function loadScript(src){ return loaded[src]||(loaded[src]=new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=()=>{delete loaded[src];no(new Error('Could not load '+src))}; document.head.appendChild(s); })); }
function messy(t){
  let x=String(t||'').trim().replace(/\.(pdf|docx?|pptx?|xlsx?|txt|rtf|epub|mp4|mov|jpe?g|png)$/i,'').replace(/\s*\(\d+\)$/,'').trim();
  if(!x) return true;
  if(/^(https?:\/\/|www\.)/i.test(x)) return true;
  if(/^[\w-]+(\.[\w-]+)+\.?[a-z]{0,6}(\/\S*)?$/i.test(x)&&/\.(com|org|edu|gov|net|be|io|ly|co|us|uk)(\/|$)/i.test(x)) return true;
  if(/^(img|dsc|pxl|scan|screenshot|screen shot|document|untitled|copy of|new document|file|download)\b[\s_-]*[\w-]*$/i.test(x)&&x.split(/\s+/).length<=4) return true;
  const letters=(x.match(/[a-z]/gi)||[]).length, digits=(x.match(/\d/g)||[]).length;
  if(digits>=4&&digits>=letters*.5) return true;
  if(!/\s/.test(x)&&x.length>12) return true;
  if(/_/.test(x)&&!/\s/.test(x)) return true;
  const words=x.split(/[\s_.-]+/).filter(w=>/[a-z]{3,}/i.test(w)); if(words.length<2&&/\d{3,}/.test(x)) return true;
  return false;
}
function tidy(t){
  t=String(t||'').replace(/\s+/g,' ').replace(/^(microsoft (word|powerpoint) - |untitled - )/i,'').replace(/\s*[|·–—-]\s*(youtube|vimeo)$/i,'').trim();
  t=t.replace(/^["“'‘]+|["”'’]+$/g,'').trim();
  if(t===t.toUpperCase()&&/[A-Z]{4}/.test(t)) t=t.toLowerCase().replace(/(^|[\s:(-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
  return t.length>200?t.slice(0,197).replace(/\s+\S*$/,'')+'…':t;
}
const okTitle=t=>{ t=String(t||'').trim(); return t.length>=6&&t.length<=220&&!messy(t)&&!/^(abstract|introduction|contents|table of contents|title|untitled|page \d+|journal of .{0,40}|vol(ume)?\.? \d+.*|doi:?.*)$/i.test(t)&&/[a-z]{3}/i.test(t); };
async function pdfTitle(id){
  await loadScript(PDFJS); pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW;
  const u=new URL('https://www.googleapis.com/drive/v3/files/'+id); u.searchParams.set('alt','media'); u.searchParams.set('supportsAllDrives','true');
  const tok=token(); if(!tok&&API_KEY) u.searchParams.set('key',API_KEY);
  const opts={url:u.toString(),disableAutoFetch:true,disableStream:true,httpHeaders:tok?{Authorization:'Bearer '+tok}:undefined,isEvalSupported:false};
  let pdf; try{ pdf=await pdfjsLib.getDocument(opts).promise; }catch(e){ const r=await fetch(u.toString(),{headers:tok?{Authorization:'Bearer '+tok}:{}}); if(!r.ok) throw e; pdf=await pdfjsLib.getDocument({data:await r.arrayBuffer(),isEvalSupported:false}).promise; }
  try{ const m=await pdf.getMetadata(); const t=tidy(m&&m.info&&m.info.Title); if(okTitle(t)&&t.split(/\s+/).length>=2) return t; }catch(e){}
  const page=await pdf.getPage(1), vp=page.getViewport({scale:1}), tc=await page.getTextContent();
  const items=tc.items.filter(i=>i.str&&i.str.trim()&&i.transform).map(i=>({s:i.str,h:Math.abs(i.transform[3])||i.height||0,y:i.transform[5]})).filter(i=>i.y>vp.height*.3);
  if(!items.length) return '';
  const sizes=[...new Set(items.map(i=>Math.round(i.h*2)/2))].sort((a,b)=>b-a);
  for(const sz of sizes.slice(0,4)){ // the biggest text that reads like a title
    const run=items.filter(i=>Math.abs(i.h-sz)<.6).sort((a,b)=>b.y-a.y), lines=[]; let last=null;
    for(const i of run){ if(last!==null&&last-i.y>sz*2.6) break; lines.push(i.s); last=i.y; }
    const t=tidy(lines.join(' ').replace(/-\s+(?=[a-z])/g,''));
    if(okTitle(t)&&t.split(/\s+/).length>=2&&t.length<=200) return t;
  }
  return '';
}
async function docTitle(id,kind){
  const txt=await driveRaw('files/'+id+'/export',{mimeType:'text/plain'},token());
  const lines=txt.split(/\r?\n/).map(l=>tidy(l)).filter(Boolean).slice(0,12);
  return lines.find(l=>okTitle(l)&&l.length<=160&&!/^(name|date|period|class|by|running head)\b/i.test(l))||'';
}
async function linkTitle(url){
  if(/youtube\.com|youtu\.be|vimeo\.com/i.test(url)){ try{ const r=await fetch('https://noembed.com/embed?url='+encodeURIComponent(url)); const j=await r.json(); if(j&&j.title) return tidy(j.title); }catch(e){} }
  try{ const r=await fetch('/api/link-title?url='+encodeURIComponent(url)); if(r.ok){ const j=await r.json(); if(j&&j.title) return tidy(j.title); } }catch(e){}
  return '';
}
async function readTitle(b){
  const did=b.driveId&&!String(b.driveId).startsWith('L:')?b.driveId:'';
  if(did&&b.kind==='pdf') return pdfTitle(did);
  if(did&&/^(doc|slides)$/.test(b.kind)) return docTitle(did,b.kind);
  if(!did&&b.url&&/^https?:/i.test(b.url)&&!/drive\.google\.com|docs\.google\.com/.test(b.url)) return linkTitle(b.url);
  if(b.url&&/docs\.google\.com\/(document|presentation)\/d\/([\w-]+)/.test(b.url)){ const id=b.url.match(/\/d\/([\w-]+)/)[1]; return docTitle(id); }
  return '';
}
let titling=false;
async function findTitles(force){
  if(titling||!bc) return; const mine=bc;
  const todo=mine.books.filter(b=>!b.label&&(force?force.includes(b):(messy(b.title)&&b.autoTried!==b.title)));
  if(!todo.length) return;
  titling=true; let done=0, found=0;
  const status=t=>{ const st=$('[data-tstatus]'); if(st) st.textContent=t; };
  const work=async()=>{ while(todo.length&&bc===mine){ const b=todo.shift();
      try{ const t=await readTitle(b); b.autoTried=b.title; if(t&&t!==b.title){ b.auto=t; found++; } }catch(e){ b.autoTried=b.title; console.warn('title',b.title,e); }
      done++; status(`Reading files for readable titles: ${done} done, ${todo.length} to go…`); } };
  status('Reading files for readable titles…');
  await Promise.all([work(),work(),work()]);
  titling=false; if(bc!==mine) return;
  save(); const busy=document.activeElement&&document.activeElement.closest&&document.activeElement.closest('main input,main textarea,main select');
  if(!busy&&!document.querySelector('.modal')) editor();
  status(found?`Found readable titles for ${found} book${found>1?'s':''}. Click a book to change one.`:'');
}

/* ---------------- teacher views ---------------- */
function acts(html){ $('[data-acts]').innerHTML=html; }
function home(){
  bc=null; preview=false;
  acts(`<span class="who">${esc(me.name||me.email||'')}</span><a class="btn line sm" href="/teachers/hub/">Teacher Hub</a>${DB.mode==='firebase'?`<button class="btn ghost sm" data-out>Sign out</button><button class="btn ghost sm" data-delacct>Delete account</button>`:''}`);
  const so=$('[data-out]'); if(so) so.onclick=()=>DB.signOut(); // the page redraws on sign-out
  const da=$('[data-delacct]'); if(da) da.onclick=()=>UI.deleteAccountFlow(true);
  view().innerHTML=`<h1 class="pg">Your bookcases</h1><p class="sub">Point a bookcase at a Google Drive folder and every file becomes a book on the shelf, with each subfolder as its own shelf. Share it with a class, and assign any book as a video discussion, assignment, or reading.</p>
    <a class="grandcta" href="/biblioteca/library/"><span class="gc-pic" aria-hidden="true"></span><span><b>New: the grand library</b><small>Shelve a whole course in a reading room with a fireplace, with summaries on every book and an overview on every shelf. Any bookcase here can become one.</small></span><i>Open the grand library &rarr;</i></a>
    <div class="cases"><a class="newcase" href="#/new"><b>+ New bookcase</b><span class="small">One for each class, each from its own Drive folder</span></a>
    ${CASES.map(c=>`<div class="casewrap"><button class="mini" data-open="${esc(c.id)}">${caseHTML(c,{mini:true})}<div class="meta"><b>${esc(c.title)}</b> · ${c.books.filter(x=>!x.hidden).length} books${(c.shared||[]).length?` · shared with ${(c.shared||[]).length} class${c.shared.length>1?'es':''}`:''}</div></button><button class="cdel" data-delcase="${esc(c.id)}" aria-label="Delete ${esc(c.title)}">Delete</button><a class="cgrand" href="/biblioteca/library/#import=${esc(c.id)}">Make it a grand library</a></div>`).join('')}</div>`;
  $$('[data-open]').forEach(b=>b.onclick=()=>location.hash='#/b/'+b.dataset.open);
  $$('[data-delcase]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); delCase(CASES.find(c=>c.id===b.dataset.delcase)); });
}
async function delCase(c){
  if(!c) return;
  const n=(c.shared||[]).length;
  if(!(await UI.confirmBox(`Delete the bookcase "${c.title}"?${n?` It comes off the ${n} class${n>1?'es':''} it is shared with.`:''} Your Google Drive files are not touched. This can't be undone.`,'Delete'))) return;
  clearTimeout(saveT);
  for(const cid of (c.shared||[])) await DB.del(`hubClasses/${cid}/announcements/bib_${c.id}`).catch(()=>{});
  await DB.del(libPath(c.id)); CASES=CASES.filter(x=>x.id!==c.id); toast('Bookcase deleted');
  if(location.hash==='#/'||location.hash===''||location.hash==='#') home(); else location.hash='#/';
}
function newCase(){
  acts(`<a class="btn line sm" href="#/">All bookcases</a>`);
  view().innerHTML=`<h1 class="pg">New bookcase</h1><p class="sub">Paste the link to the Google Drive folder you keep your class resources in. You can also start empty and add links by hand.</p>
    <div class="panel" style="max-width:720px"><label class="f">Google Drive folder link</label><input type="url" data-furl placeholder="https://drive.google.com/drive/folders/…">
      <p class="tiny muted" style="margin:8px 0 0">In Drive: right-click the folder, choose Share, set General access to <b>Anyone with the link</b> (Viewer), then Copy link. Students need that access to open the files.</p>
      <p class="tiny" style="background:#F6F0E4;border-radius:6px;padding:8px 10px;color:var(--ink2);margin:10px 0 0">Each subfolder becomes a shelf. To shelve web links, add a Google Doc named <b>Links</b> to a folder: every link in it becomes its own book, titled with the link's text.</p>
      <div style="margin-top:14px"><label class="f">Bookcase name (optional)</label><input type="text" data-name placeholder="Uses the folder name if you leave it blank"></div>
      <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn ghost sm" data-empty>Start empty</button><button class="btn wd sm" data-go>Build my bookcase</button></div><p class="status" data-dstatus></p></div>`;
  const mk=async(withDrive)=>{ bc=blank($('[data-name]').value.trim()||'Class Library'); bc.folderUrl=withDrive?$('[data-furl]').value.trim():'';
    if(withDrive&&!folderIdFrom(bc.folderUrl)){ const st=$('[data-dstatus]'); st.textContent='That does not look like a Drive folder link.'; st.className='status err'; return; }
    CASES.unshift(bc); await save(true); history.replaceState(null,'','#/b/'+bc.id); editor(); if(withDrive) sync(true); };
  $('[data-go]').onclick=()=>mk(true); $('[data-empty]').onclick=()=>mk(false);
}
function editor(){
  acts(`<a class="btn line sm" href="#/">All bookcases</a><button class="btn ghost sm" data-delthis style="color:#9B2C2C">Delete</button><button class="btn line sm" data-prev>${preview?'Back to editing':'Student view'}</button><button class="btn wd sm" data-share>Share with a class</button>`);
  $('[data-prev]').onclick=()=>{ preview=!preview; editor(); };
  $('[data-delthis]').onclick=()=>delCase(bc);
  $('[data-share]').onclick=shareModal;
  if(preview){ view().innerHTML=`<p class="small muted" style="margin:0 0 12px">This is what students see. Hidden books are left out.</p>`+caseHTML(bc,{foot:'Click a book to open it.'}); bindBooks(false); return; }
  const synced=bc.syncedAt?`Last synced ${new Date(bc.syncedAt).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}`:'Not synced yet';
  view().innerHTML=`<div class="tools">
    <div class="panel"><h2>Google Drive folder</h2><p class="hint">Files in the folder become books; subfolders become shelves. Press Sync whenever you add files in Drive.</p>
      <p class="tiny" style="background:#F6F0E4;border-radius:6px;padding:8px 10px;color:var(--ink2);margin:0 0 12px"><b>Tip for links:</b> put a Google Doc named <b>Links</b> in any folder and paste your web links into it, one per line. Each link becomes its own book on that shelf, titled with the link's text. A Google Sheet named Links works too. For a document with another name, click its book and choose <b>Turn its links into books</b>.</p>
      <div class="row" style="flex-wrap:nowrap"><input type="url" data-furl value="${esc(bc.folderUrl)}" placeholder="https://drive.google.com/drive/folders/…"><button class="btn wd sm" data-sync>Sync</button></div>
      ${(bc.moreFolders||[]).length?`<ul class="folders">${bc.moreFolders.map((f,i)=>`<li><span title="${esc(f.url)}">+ ${esc(f.name||'Another folder')}</span><a class="tiny" href="${esc(f.url)}" target="_blank" rel="noopener">Open ↗</a><button data-rmf="${i}" aria-label="Remove this folder">Remove</button></li>`).join('')}</ul>`:''}
      <details class="help" style="margin-top:8px"${(bc.moreFolders||[]).length?' open':''}><summary>Add another Drive folder to this bookcase</summary><p class="tiny muted" style="margin:6px 0 8px">Pull from more than one folder. Each extra folder becomes its own shelf, and its subfolders become shelves too.</p><div class="row" style="flex-wrap:nowrap"><input type="url" data-morefurl placeholder="https://drive.google.com/drive/folders/…"><button class="btn line sm" data-addf>Add</button></div></details>
      <p class="status" data-dstatus>${esc(synced)}${bc.folderName?` · ${esc(bc.folderName)}`:''}</p><p class="tiny muted" data-tstatus style="margin:4px 0 0"></p>
      <div class="row" style="margin-top:6px"><button class="btn ghost xs" data-conn>${token()?'Connected to Google Drive'+(TOKEN.email?` (${esc(TOKEN.email)})`:''):'Connect Google Drive for a private folder'}</button>${bc.folderUrl?`<a class="btn ghost xs" href="${esc(bc.folderUrl)}" target="_blank" rel="noopener">Open in Drive ↗</a>`:''}</div>
      <details class="help" style="margin-top:8px"><summary>Setting up Google Drive (one time, for the site owner)</summary><ol>
        <li>Open console.cloud.google.com and choose the <b>ate-your-homework</b> project.</li>
        <li>APIs &amp; Services &gt; Library: search <b>Google Drive API</b> and press Enable.</li>
        <li>APIs &amp; Services &gt; Credentials: open the browser key used by the site. If it has API restrictions, add Google Drive API to the list.</li>
        <li>For private folders: APIs &amp; Services &gt; OAuth consent screen &gt; Data access: add the scope <b>.../auth/drive.readonly</b>. Until Google verifies the app, teachers see an "unverified app" notice and can choose Continue.</li></ol></details></div>
    <div class="panel"><h2>Add to the shelves</h2><p class="hint">Web pages, YouTube videos, and articles sit on the shelf next to your Drive files.</p>
      <div class="row"><button class="btn line sm" data-addlink>Add a link</button><button class="btn line sm" data-addshelf>Add a shelf</button></div>
      <div class="row" style="margin-top:14px"><span class="small muted">Show books as</span><div class="seg" data-style><button data-v="covers" aria-pressed="${(bc.style||'covers')==='covers'}">Covers</button><button data-v="spines" aria-pressed="${bc.style==='spines'}">Spines</button></div></div>
      <p class="tiny muted" style="margin:12px 0 0">Drag books to rearrange them or move them to another shelf. Click a book to open it, assign it, rename it, recolor it, or hide it from students.</p></div>
  </div>`+caseHTML(bc,{edit:true,foot:`${bc.books.length} books · ${bc.sections.length} shelves${(bc.shared||[]).length?` · shared with ${bc.shared.length} class${bc.shared.length>1?'es':''}`:' · not shared yet'}`});
  $('[data-furl]').onchange=e=>{ bc.folderUrl=e.target.value.trim(); save(); };
  $('[data-sync]').onclick=()=>{ bc.folderUrl=$('[data-furl]').value.trim(); sync(true); };
  $('[data-conn]').onclick=async()=>{ try{ await connectDrive(); toast('Google Drive connected for the next hour'); bc.folderUrl=$('[data-furl]').value.trim(); editor(); if(bc.folderUrl) sync(true); }catch(e){ const st=$('[data-dstatus]'); st.textContent=e.code==='auth/popup-blocked'?'Your browser blocked the Google window. Allow pop-ups for this site and try again.':(e.code==='auth/popup-closed-by-user'?'The Google window was closed before finishing.':(e.message||String(e))); st.className='status err'; } };
  $('[data-addlink]').onclick=()=>linkModal();
  $('[data-addf]').onclick=()=>{ const v=$('[data-morefurl]').value.trim(), id=folderIdFrom(v), st=$('[data-dstatus]');
    if(!id){ st.textContent='That does not look like a Drive folder link.'; st.className='status err'; return; }
    if(!folderIdFrom(bc.folderUrl)){ bc.folderUrl=v; save(); editor(); sync(true); return; }
    if(id===folderIdFrom(bc.folderUrl)||(bc.moreFolders||[]).some(f=>f.id===id)){ st.textContent='That folder is already in this bookcase.'; st.className='status err'; return; }
    bc.moreFolders=(bc.moreFolders||[]).concat([{id,url:v,name:''}]); save(); editor(); sync(true); };
  $$('[data-rmf]').forEach(b=>b.onclick=async()=>{ const f=bc.moreFolders[+b.dataset.rmf];
    if(!(await UI.confirmBox(`Remove "${f.name||'this folder'}" from the bookcase? Its books and shelves come off. Nothing changes in Drive.`,'Remove'))) return;
    bc.moreFolders=bc.moreFolders.filter((_,i)=>i!==+b.dataset.rmf); save(); editor(); if(bc.folderUrl) sync(true); else { merge({root:{name:bc.folderName||bc.title},shelves:[],files:[]}); save(); editor(); } });
  $$('[data-style] button').forEach(x=>x.onclick=()=>{ bc.style=x.dataset.v; save(); editor(); });
  $('[data-addshelf]').onclick=()=>{ bc.sections.push({id:'s'+uid(),name:'New shelf'}); save(); editor(); const ins=$$('[data-sname]'); const last=ins[ins.length-1]; if(last){ last.focus(); last.select(); } };
  $('[data-title]').oninput=e=>{ bc.title=e.target.value||'Class Library'; save(); };
  $$('[data-sname]').forEach(inp=>{ inp.oninput=()=>{ const s=bc.sections.find(x=>x.id===inp.dataset.sname); s.name=inp.value||'Shelf'; inp.size=Math.max(8,Math.ceil(inp.value.length*1.25)+1); save(); }; });
  $$('[data-sup]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.sup; if(i>0){ [bc.sections[i-1],bc.sections[i]]=[bc.sections[i],bc.sections[i-1]]; save(); editor(); } });
  $$('[data-sdn]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.sdn; if(i<bc.sections.length-1){ [bc.sections[i+1],bc.sections[i]]=[bc.sections[i],bc.sections[i+1]]; save(); editor(); } });
  $$('[data-sdel]').forEach(b=>b.onclick=async()=>{ const i=+b.dataset.sdel, s=bc.sections[i]; const n=bc.books.filter(x=>x.section===s.id).length;
    if(bc.sections.length===1) return toast('A bookcase needs at least one shelf.');
    if(!(await UI.confirmBox(n?`Remove "${s.name}"? Its ${n} book${n>1?'s move':' moves'} to the shelf above.`:`Remove "${s.name}"?`,'Remove'))) return;
    const to=bc.sections[i-1]||bc.sections[i+1]; bc.books.forEach(x=>{ if(x.section===s.id){ x.section=to.id; x.moved=true; } }); bc.sections.splice(i,1); save(); editor(); });
  bindBooks(true); bindDrag();
}
function linkModal(){
  const m=UI.modal(`<h2>Add a link</h2><p class="small muted">A web page, YouTube video, article, or any Google file link.</p>
    <div style="display:grid;gap:12px"><div><label class="f">Link</label><input type="url" data-u placeholder="https://"></div><div><label class="f">Title on the spine</label><input type="text" data-t placeholder="What students will see"></div>
    <div><label class="f">Shelf</label><select data-s>${bc.sections.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></div></div>
    <details class="help" style="margin-top:12px"><summary>Add several at once</summary><p class="tiny muted">One per line: <code>Title | https://link</code>, or just the link.</p><textarea data-bulk placeholder="Crash Course: Memory | https://youtube.com/…"></textarea></details>
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn wd sm" data-go>Add to the shelf</button></div>`);
  $('[data-u]',m).focus();
  $('[data-u]',m).oninput=()=>{ const t=$('[data-t]',m); try{ const u=new URL($('[data-u]',m).value); t.placeholder=(u.hostname.replace(/^www\./,'')+u.pathname).replace(/\/$/,'').slice(0,60)||'What students will see'; }catch(e){ t.placeholder='What students will see'; } };
  $('[data-go]',m).onclick=()=>{
    const sec=$('[data-s]',m).value, add=[];
    const one=(title,url)=>{ url=url.trim(); if(!/^https?:\/\//i.test(url)) return; let t=(title||'').trim(); if(!t){ try{ const u=new URL(url); t=(u.hostname.replace(/^www\./,'')+u.pathname).replace(/\/$/,'').slice(0,60); }catch(e){ t=url; } } add.push({id:'k'+uid(),title:t,url,kind:linkKind(url),section:sec,addedAt:Date.now(),manual:true}); };
    if($('[data-u]',m).value.trim()) one($('[data-t]',m).value,$('[data-u]',m).value);
    ($('[data-bulk]',m).value||'').split(/\n/).map(l=>l.trim()).filter(Boolean).forEach(l=>{ const p=l.split(/\s*\|\s*/); if(p.length>1) one(p[0],p[p.length-1]); else one('',l); });
    if(!add.length) return toast('Add a link that starts with https://');
    bc.books.push(...add); save(); m.close(); editor(); toast(add.length>1?`Added ${add.length} books`:'Added to the shelf');
  };
}

/* ---------------- drag and drop ---------------- */
let dragId=null;
function bindDrag(){
  $$('.book[draggable=true]').forEach(b=>{
    b.addEventListener('dragstart',e=>{ dragId=b.dataset.book; b.classList.add('dragging'); e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain',dragId); }catch(x){} });
    b.addEventListener('dragend',()=>{ b.classList.remove('dragging'); dragId=null; $$('.dropb').forEach(x=>x.classList.remove('dropb')); $$('.shelf.over').forEach(x=>x.classList.remove('over')); });
  });
  $$('.shelf[data-shelf]').forEach(sh=>{
    sh.addEventListener('dragover',e=>{ if(!dragId) return; e.preventDefault(); sh.classList.add('over'); $$('.dropb').forEach(x=>x.classList.remove('dropb')); const s=slotAt(sh,e.clientX,e.clientY); if(s) s.classList.add('dropb'); });
    sh.addEventListener('dragleave',e=>{ if(!sh.contains(e.relatedTarget)) sh.classList.remove('over'); });
    sh.addEventListener('drop',e=>{ e.preventDefault(); if(!dragId) return; const before=slotAt(sh,e.clientX,e.clientY); moveBook(dragId,sh.dataset.shelf,before?before.querySelector('.book').dataset.book:null); });
  });
}
function slotAt(sh,x,y){ // the book the dragged one should go in front of
  const slots=$$('.slot',sh); let best=null;
  for(const s of slots){ const r=s.getBoundingClientRect(); if(y>=r.top-10&&y<=r.bottom+16&&x<r.left+r.width/2){ if(!best||r.left<best.r.left) best={s,r}; } }
  return best&&best.s;
}
function moveBook(id,secId,beforeId){
  const i=bc.books.findIndex(b=>b.id===id); if(i<0) return; const [b]=bc.books.splice(i,1);
  if(b.section!==secId){ b.section=secId; b.moved=true; }
  let j=beforeId?bc.books.findIndex(x=>x.id===beforeId):-1;
  if(j<0){ let last=-1; bc.books.forEach((x,k)=>{ if(x.section===secId) last=k; }); j=last+1; if(last<0) j=bc.books.length; }
  bc.books.splice(j,0,b); save(); editor();
}

/* ---------------- book details, assigning ---------------- */
const ASG=[
  ['vdiscussion','Colloquy','A video discussion where students connect their videos on a map','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="6.5" width="12.5" height="11" rx="2"/><path d="M15.5 10.5 21 7.5v9l-5.5-3z"/></svg>'],
  ['discussion','Written discussion','Post a response, then reply to others','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h16v10H9l-5 4z"/></svg>'],
  ['project','Assignment','Instructions, then students turn in work','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4"/></svg>'],
  ['reading','Reading check','Questions about it, graded for you','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5.5c3-1.5 5.5-1 8 1 2.5-2 5-2.5 8-1V19c-3-1.5-5.5-1-8 1-2.5-2-5-2.5-8-1z"/><path d="M12 6.5V20"/></svg>'],
  ['video','Video response','A short video explaining it in their own words','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8.5"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/></svg>'],
  ['exit','Exit ticket','Two quick questions before they leave','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16v4a2 2 0 000 4v4H4v-4a2 2 0 000-4z"/></svg>']
];
function bindBooks(edit){
  $$('[data-book]').forEach(el=>el.onclick=()=>{ const b=(MODE==='student'?SNAP.books:bc.books).find(x=>x.id===el.dataset.book); if(!b) return;
    if(!edit){ window.open(b.url,'_blank','noopener'); return; }
    detail(b); });
}
function detail(b){
  const k=KINDS[b.kind]||KINDS.file, c=b.color||shade(k.c,((hash(b.id||b.title)%15)-7)/100);
  const m=UI.modal(`<div class="bk"><div class="cover ${light(c)?'lightc':''}" style="--c:${c}"><span>${esc(spine(b))}</span><span class="k">${esc(k.label)}${b.driveId?' · Drive':''}</span></div>
    <div><h2>${esc(spine(b))}</h2>${spine(b)!==b.title?`<p class="tiny muted" style="margin:0 0 6px">${b.auto&&!b.label?'Read from the file. Its name is ':''}${esc(b.title)}${b.auto&&!b.label?' <button class="btn ghost xs" data-useName style="padding:2px 6px">Use the file name</button>':''}</p>`:''}${b.note?`<p class="small" style="color:var(--ink2);margin:0 0 8px;max-height:7.5em;overflow:auto">${esc(b.note)}</p>`:''}
      ${b.linkDoc?`<p class="tiny muted" style="margin:0 0 8px">From the links in "${esc(b.linkDocName||'a document')}".${bc.linkDocs&&bc.linkDocs[b.linkDoc]?' <button class="btn ghost xs" data-unlinks style="padding:2px 6px">Show that document as one book again</button>':''}</p>`:''}
      ${b.driveId&&!b.linkDoc&&/^(doc|sheet)$/.test(b.kind)?`<div style="background:#F6F0E4;border-radius:8px;padding:10px 12px;margin:0 0 12px"><p class="tiny" style="margin:0 0 6px;color:var(--ink2)">Is this a list of links? Turn each link in it into its own book on this shelf.</p><button class="btn line xs" data-links>Turn its links into books</button></div>`:''}
      <div class="row" style="margin:6px 0 14px"><a class="btn wd sm" href="${esc(b.url)}" target="_blank" rel="noopener">Open ↗</a>${!b.auto&&!b.label&&(b.driveId||b.url)?'<button class="btn line sm" data-readt>Find a readable title</button>':''}<button class="btn line sm" data-post>Post to a class stream</button></div>
      <label class="f">Assign it in the Teacher Hub</label><div class="asg">${ASG.map(([t,n,s,ic])=>`<button data-asg="${t}">${ic}<div><b>${n}</b><span>${s}</span></div></button>`).join('')}</div></div></div>
    <hr style="border:0;border-top:1px solid var(--line2);margin:20px 0">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
      <div><label class="f">Title on the spine</label><input type="text" data-lab value="${esc(spine(b))}"></div>
      <div><label class="f">Shelf</label><select data-sec>${bc.sections.map(s=>`<option value="${esc(s.id)}" ${s.id===b.section?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div></div>
    <div style="margin-top:14px"><label class="f">Spine color</label><div class="sw">${SWATCHES.map(s=>`<button style="background:${s}" data-col="${s}" aria-pressed="${s===c}" aria-label="Color ${s}"></button>`).join('')}<button data-col="" class="btn ghost xs" style="width:auto;height:26px;border:0;box-shadow:none">Default</button></div></div>
    <div class="row" style="margin-top:18px;justify-content:space-between"><label class="check"><input type="checkbox" data-hide ${b.hidden?'checked':''}> Hide from students</label>${b.driveId?'<span class="tiny muted">From your Drive folder</span>':'<button class="btn ghost xs" data-rm style="color:var(--bad)">Remove from the bookcase</button>'}</div>`,{wide:true});
  const done=()=>{ save(); editor(); };
  $('[data-lab]',m).onchange=e=>{ const v=e.target.value.trim(); const auto=spine(Object.assign({},b,{label:''})); b.label=v&&v!==auto?v:''; done(); m.close(); detail(b); };
  $('[data-sec]',m).onchange=e=>{ b.section=e.target.value; b.moved=true; done(); };
  $$('[data-col]',m).forEach(x=>x.onclick=()=>{ b.color=x.dataset.col; done(); m.close(); detail(b); });
  $('[data-hide]',m).onchange=e=>{ b.hidden=e.target.checked; done(); };
  const rm=$('[data-rm]',m); if(rm) rm.onclick=()=>{ bc.books=bc.books.filter(x=>x!==b); done(); m.close(); };
  const un=$('[data-useName]',m); if(un) un.onclick=()=>{ b.auto=''; b.autoTried=b.title; done(); m.close(); detail(b); };
  const rt=$('[data-readt]',m); if(rt) rt.onclick=async()=>{ rt.disabled=true; rt.textContent='Reading…'; let t=''; try{ t=await readTitle(b); }catch(e){ console.warn(e); } b.autoTried=b.title;
    if(t&&t!==b.title){ b.auto=t; done(); m.close(); detail(b); toast('Title found'); } else { rt.textContent='No better title found'; } };
  const lk=$('[data-links]',m); if(lk) lk.onclick=async()=>{ bc.linkDocs=Object.assign({},bc.linkDocs,{[b.driveId]:true}); m.close(); editor(); toast('Reading the links in "'+b.title+'"…'); await sync(true); };
  const ul=$('[data-unlinks]',m); if(ul) ul.onclick=async()=>{ const d=Object.assign({},bc.linkDocs); delete d[b.linkDoc]; bc.linkDocs=d; m.close(); editor(); await sync(true); };
  $$('[data-asg]',m).forEach(x=>x.onclick=()=>{
    try{ localStorage.setItem('ayh.bib.handoff',JSON.stringify({target:'hub',type:x.dataset.asg,title:b.label||b.title,url:b.url,bookcase:bc.title,ts:Date.now()})); }catch(e){}
    window.open('/teachers/hub/#/builder?type='+x.dataset.asg+'&from=biblioteca','_blank'); m.close(); toast('Opening the Teacher Hub with this book filled in');
  });
  $('[data-post]',m).onclick=async()=>{ await loadClasses(); if(!classes.length) return toast('Make a class in the Teacher Hub first.');
    const p=UI.modal(`<h2>Post "${esc(b.label||b.title)}"</h2><p class="small muted">It shows up in the class stream with a link students can open.</p><label class="f">Class</label><select data-c>${classes.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select>
      <label class="f" style="margin-top:12px">Message</label><textarea data-msg style="min-height:80px">From the class library: ${esc(b.label||b.title)}</textarea><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn wd sm" data-go>Post it</button></div>`);
    $('[data-go]',p).onclick=async()=>{ try{ await DB.add(`hubClasses/${$('[data-c]',p).value}/announcements`,{text:$('[data-msg]',p).value,url:b.url,createdAt:Date.now(),by:me.name||''}); p.close(); toast('Posted to the class'); }catch(e){ toast('Could not post: '+(e.message||e)); } }; };
}
async function loadClasses(){ if(classes.length) return classes; classes=(await DB.list('hubClasses',{where:['ownerUid','==',me.uid]}).catch(()=>[])).filter(c=>!c.archived).sort((a,b)=>String(a.name).localeCompare(b.name)); return classes; }
async function shareModal(){
  await loadClasses();
  if(!classes.length) return UI.modal(`<h2>Share with a class</h2><p>You don't have a class yet. Make one in the Teacher Hub, then come back to share this bookcase.</p><a class="btn wd sm" href="/teachers/hub/#/classes">Open the Teacher Hub</a>`);
  const on=new Set(bc.shared||[]);
  const m=UI.modal(`<h2>Share "${esc(bc.title)}"</h2><p class="small muted">Students in these classes see the bookcase in their Student Portal and in the class stream. Changes you make here show up for them automatically.</p>
    <div style="display:grid;gap:8px;margin:14px 0">${classes.map(c=>`<label class="check"><input type="checkbox" value="${esc(c.id)}" ${on.has(c.id)?'checked':''}> ${esc(c.name)}</label>`).join('')}</div>
    <p class="tiny muted">Students open your Drive files with the access the folder already has, so share the folder as "Anyone with the link can view" (or with your school).</p>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn wd sm" data-go>Save sharing</button></div>`);
  $('[data-go]',m).onclick=async()=>{
    const pick=$$('input[type=checkbox]',m).filter(x=>x.checked).map(x=>x.value); const before=new Set(bc.shared||[]);
    try{
      for(const cid of pick) if(!before.has(cid)) await DB.set(`hubClasses/${cid}/announcements/bib_${bc.id}`,{text:shareText(),url:studentURL(cid),kind:'biblioteca',bookcaseId:bc.id,biblioteca:snapshot(bc),createdAt:Date.now(),updatedAt:Date.now(),by:me.name||''});
      for(const cid of before) if(!pick.includes(cid)) await DB.del(`hubClasses/${cid}/announcements/bib_${bc.id}`).catch(()=>{});
      bc.shared=pick; await save(true); m.close(); editor(); toast(pick.length?`Shared with ${pick.length} class${pick.length>1?'es':''}`:'No longer shared');
    }catch(e){ toast('Could not share: '+(e.message||e)); }
  };
}

/* ---------------- student view ---------------- */
let SNAP=null;
async function studentView(cid,bid){
  acts(`<a class="btn line sm" href="/students/hub/#/bookcases">Student Portal</a>`);
  const ann=await DB.get(`hubClasses/${cid}/announcements/bib_${bid}`).catch(e=>{ console.warn(e); return null; });
  if(!ann||!ann.biblioteca){ view().innerHTML=`<div class="panel signin"><h2>This bookcase isn't open to you yet</h2><p class="hint">Sign in to the Student Portal with the account you use for this class, then open the bookcase from there.</p><a class="btn wd sm" href="/students/hub/">Open the Student Portal</a></div>`; return; }
  SNAP=ann.biblioteca;
  const cls=await DB.get('hubClasses/'+cid).catch(()=>null);
  view().innerHTML=`<p class="eyebrow" style="margin-bottom:6px">${esc(cls?cls.name:'Your class')}${SNAP.teacher?` · ${esc(SNAP.teacher)}`:''}</p>`+caseHTML(SNAP,{foot:`Updated ${new Date(SNAP.updatedAt||Date.now()).toLocaleDateString()} · Click a book to open it`})+
    `<p class="tiny muted" style="margin-top:12px">Books open in Google Drive or on the web. If a file asks you to request access, let your teacher know.</p>`;
  bindBooks(false);
}

/* ---------------- sign in, routing ---------------- */
function signInView(){
  acts('');
  view().innerHTML=`<div class="panel signin"><img src="/courses/assets/img/icons/biblioteca.svg?v=3" alt="" style="width:64px;height:64px;margin:0 auto 10px;display:block"><h2>Sign in to build your bookcase</h2><p class="hint">Use your Ate Your Homework teacher account. Your bookcases and classes are shared with the Teacher Hub.</p>
    ${DB.mode==='firebase'?`<button class="btn wd" data-g>Sign in with Google</button><button class="btn wd" data-ap style="margin-top:8px;background:#000;border-color:#000;color:#fff">Sign in with Apple</button>
      <p class="tiny muted" style="margin:14px 0 6px">or use email</p><input type="email" data-em placeholder="Email" autocomplete="email" style="padding:10px 12px;border:1px solid #D8CFBE;border-radius:10px;font:inherit;font-size:15px;box-sizing:border-box;max-width:320px;width:100%"><input type="password" data-pw placeholder="Password" autocomplete="current-password" style="padding:10px 12px;border:1px solid #D8CFBE;border-radius:10px;font:inherit;font-size:15px;box-sizing:border-box;max-width:320px;width:100%;margin-top:8px">
      <div class="row" style="justify-content:center;margin-top:8px"><button class="btn line sm" data-ei>Sign in</button><button class="btn line sm" data-eu>Create account</button></div>`:`<div class="row" style="justify-content:center"><input type="text" data-n placeholder="Your name" style="max-width:240px"><button class="btn wd" data-d>Try it in this browser</button></div>`}</div>`;
  const g=$('[data-g]'); if(g) g.onclick=async()=>{ try{ await DB.google(); }catch(e){ toast(e.message||String(e)); } };
  const ap=$('[data-ap]'); if(ap) ap.onclick=async()=>{ try{ await DB.apple(); }catch(e){ if(!/popup-closed|cancel/i.test(String(e.code||e.message))) toast(e.message||String(e)); } };
  const em=(create)=>async()=>{ const e=$('[data-em]').value.trim(), p=$('[data-pw]').value; if(!e||!p){ toast('Type your email and password.'); return; }
    try{ await DB.teacherEmail(e,p,'',create); }catch(err){ toast(err.message||String(err)); } };
  const ei=$('[data-ei]'); if(ei) ei.onclick=em(false); const eu=$('[data-eu]'); if(eu) eu.onclick=em(true);
  const d=$('[data-d]'); if(d) d.onclick=async()=>{ await DB.demoSignIn($('[data-n]').value.trim()||'Teacher'); };
}
function route(){
  if(!me) return;
  const h=location.hash.replace(/^#\/?/,''); const [v,a]=h.split('/');
  window.scrollTo(0,0);
  if(v==='new') return newCase();
  if(v==='b'&&a){ const c=CASES.find(x=>x.id===a); if(c){ if(bc!==c){ bc=c; preview=false; } editor(); setTimeout(()=>findTitles(),300); return; } }
  return home();
}
async function start(){
  const q=new URLSearchParams(location.search);
  if(q.get('c')&&q.get('b')){ MODE='student'; await DB.init({role:'student'}); me=DB.user;
    if(!me){ view().innerHTML=`<div class="panel signin"><h2>Sign in to see your class library</h2><p class="hint">Open the Student Portal and sign in, then come back to this link.</p><a class="btn wd sm" href="/students/hub/">Open the Student Portal</a></div>`; return; }
    return studentView(q.get('c'),q.get('b')); }
  await DB.init({role:'teacher'});
  const go=async()=>{ me=DB.user; if(!me||me.anonymous) return signInView(); await loadCases(); route(); };
  DB.onAuth(()=>{ if((DB.user&&DB.user.uid)!==(me&&me.uid)) go(); });
  addEventListener('hashchange',route);
  go();
}
start().catch(e=>{ console.error(e); view().innerHTML=`<div class="panel"><h2>Something went wrong loading the bookcase</h2><p class="hint">${esc(e.message||e)}</p></div>`; });
})();
