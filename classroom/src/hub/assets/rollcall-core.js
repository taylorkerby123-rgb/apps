/* Call the Roll: shared logic for the teacher portal, the student sign-in page, and the presenter screen.
   Data:
     hubRoll/{rollId}                       roster, schedule, welcome messages (teacher only)
     hubRollSessions/{token}                one day's roll: roster snapshot, code, times (anyone signed in can read)
     hubRollSessions/{token}/signins/{key}  who signed in and when (public to the session)
     hubRollSessions/{token}/sigs/{key}     signature image (teacher only)
     hubRollCodes/{CODE}                    6-letter code -> token
     hubRollLive/{publicKey}                the class's permanent link -> today's token */
(function(){
  const esc=s=>UI.esc(s);
  const pad=n=>String(n).padStart(2,'0');
  const dateKey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const fmtTime=d=>{d=new Date(d);let h=d.getHours(),m=d.getMinutes(),ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+pad(m)+' '+ap;};
  const fmtLongDate=k=>new Date(k+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  const firstName=n=>{const m=String(n||'').match(/"([^"]+)"/);return m?m[1]:String(n||'').trim().split(/\s+/)[0];};
  const plainName=n=>String(n||'').replace(/\s*"[^"]*"\s*/,' ').replace(/\s+/g,' ').trim();
  const initials=n=>plainName(n).split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
  const colorFor=id=>{let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))%360;return 'hsl('+h+',45%,55%)';};
  const avatar=(st,cls='rc-av')=>st.photo?`<img class="${cls}" src="${esc(st.photo)}" alt="">`:`<span class="${cls} rc-av-fb" style="background:${colorFor(st.key||st.name)}">${esc(initials(st.name))}</span>`;
  const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const GENERIC="We're so happy to have you here! We're going to learn so many interesting things today.";
  const CODE_ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const shortCode=()=>{let s='';crypto.getRandomValues(new Uint8Array(6)).forEach(x=>s+=CODE_ABC[x%CODE_ABC.length]);return s;};
  const base=()=>location.origin;
  const studentURL=token=>`${base()}/rollcall/?s=${token}`;
  const classURL=pk=>`${base()}/rollcall/?r=${pk}`;
  const presentURL=(o)=>`${base()}/rollcall/present/?${o.token?'s='+o.token:'r='+o.pk}`;

  /* QR as SVG markup */
  function qrSVG(text,{size=280,dark='#151F2C',light='#fff',margin=2}={}){
    const q=qrcode(0,'M'); q.addData(text); q.make();
    const n=q.getModuleCount(), t=n+margin*2; let path='';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++) if(q.isDark(r,c)) path+=`M${c+margin} ${r+margin}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="${t}" height="${t}" fill="${light}"/><path d="${path}" fill="${dark}"/></svg>`;
  }
  function qrCanvas(ctx,text,x,y,size){
    const q=qrcode(0,'M'); q.addData(text); q.make(); const n=q.getModuleCount(), m=2, t=n+m*2, s=size/t;
    ctx.fillStyle='#fff'; ctx.fillRect(x,y,size,size); ctx.fillStyle='#151F2C';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++) if(q.isDark(r,c)) ctx.fillRect(Math.floor(x+(c+m)*s),Math.floor(y+(r+m)*s),Math.ceil(s),Math.ceil(s));
  }

  /* Signature pad on a canvas */
  function signaturePad(canvas){
    const ctx=canvas.getContext('2d'); let drawing=false, drawn=false;
    const size=()=>{const r=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=r.width*dpr;canvas.height=r.height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#151F2C';};
    const pos=e=>{const r=canvas.getBoundingClientRect(),t=e.touches?e.touches[0]:e;return {x:t.clientX-r.left,y:t.clientY-r.top};};
    const start=e=>{e.preventDefault();drawing=true;drawn=true;const p=pos(e);ctx.beginPath();ctx.moveTo(p.x,p.y);};
    const move=e=>{if(!drawing)return;e.preventDefault();const p=pos(e);ctx.lineTo(p.x,p.y);ctx.stroke();};
    const end=()=>{drawing=false;};
    canvas.addEventListener('mousedown',start);canvas.addEventListener('mousemove',move);window.addEventListener('mouseup',end);
    canvas.addEventListener('touchstart',start,{passive:false});canvas.addEventListener('touchmove',move,{passive:false});canvas.addEventListener('touchend',end);
    requestAnimationFrame(size);
    return {clear(){size();drawn=false;},isEmpty:()=>!drawn,
      toDataURL(){const o=document.createElement('canvas');const w=360,h=Math.round(360*canvas.height/canvas.width);o.width=w;o.height=h;const c=o.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,w,h);c.drawImage(canvas,0,0,w,h);return o.toDataURL('image/jpeg',0.7);}};
  }

  /* Shrink a photo file to a small square data URL */
  function photoFromFile(file,size=160){
    return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=size;const s=Math.min(img.width,img.height);c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,size,size);res(c.toDataURL('image/jpeg',0.8));};img.onerror=rej;img.src=URL.createObjectURL(file);});
  }

  /* Schedule helpers */
  function meetsToday(roll,d=new Date()){const sc=roll.schedule||{};const k=dateKey(d);if((roll.holidays||[]).includes(k))return false;if((sc.dates||[]).length)return sc.dates.includes(k);return (sc.days||[]).includes(d.getDay());}
  function atTime(k,hhmm){const [h,m]=(hhmm||'00:00').split(':').map(Number);const d=new Date(k+'T00:00:00');d.setHours(h,m,0,0);return d.getTime();}
  function scheduleText(roll){const sc=roll.schedule||{};const days=(sc.days||[]).map(i=>DAYS[i]).join(', ');return [days||((sc.dates||[]).length?(sc.dates.length+' class dates'):''),sc.start&&sc.end?`${fmtTime(atTime(dateKey(),sc.start))} to ${fmtTime(atTime(dateKey(),sc.end))}`:''].filter(Boolean).join(' · ')||'No schedule set';}
  function welcome(session,name){
    const first=firstName(name);
    if(session.message) return `I hope you're excited to be here, ${first}! ${session.message}`;
    return `We're so happy to have you here, ${first}! ${session.generic||"We're going to learn so many interesting things today."}`;
  }

  /* ---------- sessions ---------- */
  async function todaysSession(roll){
    const k=dateKey(); const live=roll.publicKey?await DB.get('hubRollLive/'+roll.publicKey).catch(()=>null):null;
    if(live&&live.token&&live.date===k){const s=await DB.get('hubRollSessions/'+live.token);if(s){s.id=live.token;return s;}}
    return null;
  }
  async function startSession(roll,{minutes}={}){
    const k=dateKey(), now=Date.now(), sc=roll.schedule||{};
    const start=meetsToday(roll)&&sc.start?atTime(k,sc.start):now;
    const end=meetsToday(roll)&&sc.end?Math.max(atTime(k,sc.end),now+15*60000):now+(minutes||180)*60000;
    let code; for(let i=0;i<6;i++){code=shortCode();if(!await DB.get('hubRollCodes/'+code).catch(()=>null))break;}
    const token=UI.uid(14);
    const session={rollId:roll.id,ownerUid:roll.ownerUid,rollName:roll.name,date:k,startedAt:now,startsAt:start,endsAt:end,open:true,code,
      lateAfter:Number(sc.lateAfter??5),message:(roll.messages||{})[k]||'',generic:roll.welcome||'',
      students:(roll.students||[]).map(s=>({key:s.key,name:s.name,photo:s.photo||''})),publicKey:roll.publicKey,
      openSignin:!!roll.openSignin||!(roll.students||[]).length};
    await DB.set('hubRollSessions/'+token,session);
    await DB.set('hubRollCodes/'+code,{token,ownerUid:roll.ownerUid,date:k});
    if(roll.publicKey) await DB.set('hubRollLive/'+roll.publicKey,{token,date:k,open:true,ownerUid:roll.ownerUid,rollName:roll.name});
    session.id=token; return session;
  }
  async function closeSession(s){
    await DB.update('hubRollSessions/'+s.id,{open:false,closedAt:Date.now()});
    if(s.publicKey) await DB.update('hubRollLive/'+s.publicKey,{open:false});
  }
  async function resolve({s,r,code}){
    let token=s;
    if(!token&&code){const c=await DB.get('hubRollCodes/'+String(code).trim().toUpperCase()).catch(()=>null);token=c&&c.token;}
    if(!token&&r){const l=await DB.get('hubRollLive/'+r).catch(()=>null);if(l&&l.open&&l.date===dateKey())token=l.token;}
    if(!token) return null;
    const ses=await DB.get('hubRollSessions/'+token).catch(()=>null); if(!ses) return null; ses.id=token; return ses;
  }
  const isOpen=s=>s&&s.open&&Date.now()<s.endsAt+30*60000;
  async function signins(s){return DB.list(`hubRollSessions/${s.id}/signins`);}
  async function signIn(s,st,sig){
    const prev=await DB.get(`hubRollSessions/${s.id}/signins/${st.key}`).catch(()=>null); if(prev) return prev;
    const now=Date.now(), start=s.startsAt||s.startedAt;
    const rec={key:st.key,name:st.name,writeIn:!!st.writeIn,time:now,lateMinutes:now>start+(s.lateAfter||0)*60000?Math.round((now-start)/60000):0};
    await DB.set(`hubRollSessions/${s.id}/signins/${st.key}`,rec);
    if(sig) await DB.set(`hubRollSessions/${s.id}/sigs/${st.key}`,{sig,ownerUid:s.ownerUid});
    return rec;
  }
  /* Students who type their own name (no roster, or not on it) */
  const writeInKey=n=>'w-'+plainName(n).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
  const lastName=n=>plainName(n).split(' ').slice(-1)[0]||'';
  const byLast=(a,b)=>lastName(a.name).localeCompare(lastName(b.name))||plainName(a.name).localeCompare(plainName(b.name));
  /* Everyone on a day's roll: the roster plus anyone who wrote their name in */
  function sessionPeople(s,ins){
    const out=(s.students||[]).map(x=>({...x}));const have=new Set(out.map(x=>x.key));
    Object.values(ins||{}).forEach(x=>{if(!have.has(x.key)){have.add(x.key);out.push({key:x.key,name:x.name,writeIn:true});}});
    return out.sort(byLast);
  }
  const statusText=rec=>!rec?'Not signed in':`Signed ${fmtTime(rec.time)}${rec.status==='excused'?' · excused':rec.status==='present'?' · marked present':rec.lateMinutes?` · ${rec.lateMinutes}m late`:' · on time'}`;

  /* A 1920x1080 slide image with the class's permanent roll call QR */
  function slidePNG({title,url,code}){
    const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d');
    x.fillStyle='#151F2C';x.fillRect(0,0,1920,1080);
    x.fillStyle='#E0B44C';x.fillRect(140,200,80,6);
    x.fillStyle='#E0B44C';x.font='600 34px "IBM Plex Sans", Arial';x.fillText('CALL THE ROLL',240,214);
    x.fillStyle='#fff';x.font='600 92px "Source Serif 4", Georgia, serif';
    const words=String(title||'Sign in for today').split(' ');let line='',y=340;
    words.forEach(w=>{if(x.measureText(line+w).width>900){x.fillText(line.trim(),140,y);line='';y+=104;}line+=w+' ';});x.fillText(line.trim(),140,y);
    x.fillStyle='#C9D1DB';x.font='400 44px "IBM Plex Sans", Arial';
    x.fillText('Scan the code with your phone camera,',140,y+120);x.fillText('tap your name, and sign.',140,y+180);
    x.fillStyle='#8A93A0';x.font='400 32px "IBM Plex Sans", Arial';
    x.fillText(code?`Or go to ateyourhomework.com/rollcall and enter ${code}`:'Opens when your teacher starts roll call',140,y+290);
    x.fillStyle='#fff';x.fillRect(1180,180,620,620);qrCanvas(x,url,1200,200,580);
    x.fillStyle='#8A93A0';x.font='400 26px "IBM Plex Sans", Arial';x.fillText('Ate Your Homework',1180,860);
    return c;
  }

  window.RC={dateKey,fmtTime,fmtLongDate,firstName,plainName,initials,avatar,DAYS,GENERIC,qrSVG,signaturePad,photoFromFile,meetsToday,atTime,scheduleText,welcome,
    todaysSession,startSession,writeInKey,byLast,sessionPeople,closeSession,resolve,isOpen,signins,signIn,statusText,studentURL,classURL,presentURL,slidePNG};
})();
