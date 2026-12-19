/* Be Sharp parts. Same contract as Kneebone and Calcupix: part(id,name,cat,w,h,col,fn(c,d,l,u,q),tags,{params,dim}).
   Music symbols use the Noto Music font (self-hosted as "BeSharp Music"). Glyph metrics below were measured at
   100px: [left, top, right, bottom] of the ink relative to the text origin; staff glyphs sit with their baseline
   on the bottom staff line, and the staff is 100 units tall at font-size 100 (one space = 25). */
window.BS_PARTS=function(part,shade,CATS){
'use strict';
const MF="'BeSharp Music'", SERIF="Georgia, 'Times New Roman', serif", SANS='IBM Plex Sans, Arial, sans-serif', INK='#15233f';
const r1=n=>Math.round(n*10)/10;
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const CP={treble:0x1D11E,bass:0x1D122,alto:0x1D121,perc:0x1D125,rwhole:0x1D13B,rhalf:0x1D13C,rquarter:0x1D13D,reighth:0x1D13E,rsixteenth:0x1D13F,flat:0x266D,natural:0x266E,sharp:0x266F,dsharp:0x1D12A,dflat:0x1D12B,
  segno:0x1D10B,coda:0x1D10C,fermata:0x1D110,p:0x1D18F,m:0x1D190,f:0x1D191,s:0x1D18D,z:0x1D18E,r:0x1D18C,common:0x1D134,cut:0x1D135,tr:0x1D196,turn:0x1D197,mordent:0x1D1A0,pedal:0x1D1AE,pedalup:0x1D1AF,dc:0x1D109,ds:0x1D108,breath:0x1D112,caesura:0x1D113};
const GM={treble:[5,-134,67,40],bass:[5,-90,75,-10],alto:[5,-102,73,1],perc:[5,-100,25,0],rwhole:[5,-52,74,-37],rhalf:[5,-38,74,-24],rquarter:[5,-88,31,-12],reighth:[5,-73,32,-26],rsixteenth:[5,-86,38,-14],
  flat:[5,-62,25,6],natural:[5,-49,23,23],sharp:[5,-51,28,25],dsharp:[5,-27,31,0],dflat:[5,-62,42,6],segno:[5,-84,57,-16],coda:[5,-76,50,-24],fermata:[5,-100,71,-64],p:[-9,-64,35,-19],m:[-3,-64,47,-35],f:[-14,-79,39,-19],s:[2,-64,25,-35],z:[-5,-62,26,-35],r:[0,-64,31,-36],
  common:[5,-76,48,-24],cut:[5,-93,48,-7],tr:[5,-76,50,-35],turn:[5,-64,70,-36],mordent:[-2,-72,2,-21],pedal:[5,-73,85,-27],pedalup:[5,-68,42,-32],dc:[5,-69,79,-31],ds:[5,-70,18,-30],breath:[5,-100,23,-70],caesura:[5,-74,84,-26]};
const ch=k=>String.fromCodePoint(CP[k]);
/* a glyph with its baseline at (x,y) */
const gl=(k,x,y,fs,fill)=>`<text x="${r1(x)}" y="${r1(y)}" font-size="${r1(fs)}" fill="${fill}" font-family="${MF}">${ch(k)}</text>`;
/* a glyph scaled so its ink fits a box: centered on (cx,cy) with ink height h */
function glFit(k,cx,cy,h,fill){const g=GM[k],fs=h/((g[3]-g[1])/100);const w=(g[2]-g[0])*fs/100;return gl(k,cx-w/2-g[0]*fs/100,cy-((g[1]+g[3])/2)*fs/100,fs,fill)}
const tx=(x,y,t,fs,f,o={})=>`<text x="${r1(x)}" y="${r1(y)}" font-size="${r1(fs)}" font-weight="${o.w||600}" fill="${f}" text-anchor="${o.a||'middle'}" dominant-baseline="central" font-family="${o.ff||SANS}"${o.it?' font-style="italic"':''}>${esc(t)}</text>`;
const ln=(d,s,w=2,o='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o}/>`;
const NUM=(k,l,v,min,max,step=1)=>({k,l,t:'num',v,min,max,step}),TXT=(k,l,v,ph)=>({k,l,t:'text',v,ph}),BOOL=(k,l,v)=>({k,l,t:'bool',v}),SEL=(k,l,v,opts)=>({k,l,t:'sel',v,opts});

/* ====================== the staff engraver ====================== */
const LET='CDEFGAB';
const BOTTOM={treble:30,bass:18,alto:24,tenor:22,perc:30,none:30};
const KEYNAMES={'-7':'C♭ major','-6':'G♭ major','-5':'D♭ major','-4':'A♭ major','-3':'E♭ major','-2':'B♭ major','-1':'F major','0':'C major','1':'G major','2':'D major','3':'A major','4':'E major','5':'B major','6':'F♯ major','7':'C♯ major'};
const TONIC={'-7':'C','-6':'G','-5':'D','-4':'A','-3':'E','-2':'B','-1':'F','0':'C','1':'G','2':'D','3':'A','4':'E','5':'B','6':'F','7':'C'};
const SHARPS=[38,35,39,36,33,37,34], FLATS=[34,37,33,36,32,35,31]; // treble positions (diatonic numbers) F5 C5 G5 D5 A4 E5 B4 / B4 E5 A4 D5 G4 C5 F4
const keyShift={treble:0,bass:-14,alto:-7,tenor:-5,perc:0,none:0};
const DUR={w:4,h:2,q:1,e:.5,s:.25,t:.125};
function parseNotes(src){
  const ev=[];let t=0,err='';
  const toks=String(src||'').replace(/\[([^\]]*)\]/g,(m,a)=>'['+a.trim().replace(/\s+/g,',')+']').split(/\s+/).filter(Boolean);
  for(const tk of toks){
    if(/^\|+:?$|^:?\|+$|^\|\|$/.test(tk)){ev.push({bar:tk.includes(':')?(tk.startsWith(':')?'rend':'rstart'):tk==='||'?'double':'single',t});continue}
    let m=tk.match(/^(?:\[([^\]]+)\]|([A-Ga-gRr][#bnx]{0,2}\d?))([whqest])?(\.{0,2})(~)?(\^|_)?(>|\.|-|!)?$/);
    if(!m){err=tk;continue}
    const dur=(DUR[(m[3]||'q')])*(m[4]==='.'?1.5:m[4]==='..'?1.75:1);
    const raw=m[1]?m[1].split(','):[m[2]];
    const rest=/^[Rr]$/.test(raw[0]);
    const notes=rest?[]:raw.map(n=>{const k=n.match(/^([A-Ga-g])([#bnx]{0,2})(\d)?$/);if(!k)return null;const L=k[1].toUpperCase(),o=k[3]!==undefined?+k[3]:4;return {L,acc:k[2],o,d:o*7+LET.indexOf(L)}}).filter(Boolean);
    ev.push({t,dur,base:m[3]||'q',dots:m[4].length,rest,notes,tie:!!m[5],dir:m[6]==='^'?'up':m[6]==='_'?'down':'',art:m[7]||''});
    t+=dur;
  }
  return {ev,end:t,err};
}
/* draw a note (head, stem, flags) at x with head centers ys; returns svg and stem tip */
function noteSVG(x,ys,base,dots,up,sp,c,flags=true){
  if(!Array.isArray(ys))ys=[ys];let s='';const hw=sp*.66,hh=sp*.46,open=base==='w'||base==='h';
  const stemX=up?x+hw*.92:x-hw*.92;
  ys.forEach(y=>{s+=`<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(hw*(base==='w'?1.2:1))}" ry="${r1(hh*(base==='w'?1.05:1))}" transform="rotate(${base==='w'?-12:-22} ${r1(x)} ${r1(y)})" fill="${open?'#fff':c}" stroke="${c}" stroke-width="${open?sp*.16:sp*.06}"/>`;
    if(open&&base==='w') s+=`<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(hw*.45)}" ry="${r1(hh*.8)}" transform="rotate(50 ${r1(x)} ${r1(y)})" fill="#fff"/>`;
    for(let i=0;i<dots;i++) s+=`<circle cx="${r1(x+hw*1.7+i*sp*.55)}" cy="${r1(y-((Math.round((y)/(sp/2))%2===0)?sp*.5:0))}" r="${r1(sp*.17)}" fill="${c}"/>`;});
  if(base==='w') return {s,tip:null};
  const top=Math.min(...ys),bot=Math.max(...ys),len=sp*3.4;
  const tipY=up?top-len:bot+len;
  s+=ln(`M${r1(stemX)} ${r1(up?bot:top)}V${r1(tipY)}`,c,sp*.12);
  const nf=base==='e'?1:base==='s'?2:base==='t'?3:0;
  if(flags) for(let i=0;i<nf;i++){const y0=tipY+(up?1:-1)*i*sp*.8;s+=`<path d="M${r1(stemX)} ${r1(y0)}c${r1(sp*.2)} ${r1((up?1:-1)*sp*.9)} ${r1(sp*1.2)} ${r1((up?1:-1)*sp*1.2)} ${r1(sp*.9)} ${r1((up?1:-1)*sp*2.6)}c${r1(sp*.05)} ${r1((up?-1:1)*sp*.9)} ${r1(-sp*.55)} ${r1((up?-1:1)*sp*1.4)} ${r1(-sp*.9)} ${r1((up?-1:1)*sp*1.9)}Z" fill="${c}"/>`}
  return {s,tip:[stemX,tipY],nf};
}
const accKey={'#':'sharp','b':'flat','n':'natural','x':'dsharp','##':'dsharp','bb':'dflat'};
function accSVG(a,x,y,sp,c){const k=accKey[a];if(!k)return '';const g=GM[k],fs=sp*4;const cy={sharp:-13,flat:-10,natural:-13,dsharp:-13,dflat:-10}[k];return gl(k,x-(g[2])*fs/100,y-cy*fs/100,fs,c)}
const restKey={w:'rwhole',h:'rhalf',q:'rquarter',e:'reighth',s:'rsixteenth',t:'rsixteenth'};
function engrave(q,c,o={}){
  const sp=o.sp||12, staves=o.staves||[{clef:q.clef||'treble',notes:q.notes}];
  const key=Math.max(-7,Math.min(7,+q.key||0)), time=String(q.time||'').trim();
  const gapY=sp*9, topPad=sp*5, botPad=sp*(q.names&&q.names!=='none'?7:4.5);
  const H=topPad+staves.length*sp*4+(staves.length-1)*gapY+botPad;
  const parsed=staves.map(st=>parseNotes(st.notes));
  // header widths
  let x=o.brace?sp*2.6:sp*.6; const x0=x;
  const clefW=staves.some(s=>s.clef!=='none')?sp*3.4:sp*.4, keyW=Math.abs(key)*sp*1.05+(key?sp*.6:0);
  let timeW=0; if(time&&time!=='none') timeW=sp*2.8;
  const hdr=x+clefW+keyW+timeW+sp*.8;
  // slots by time
  const slots=new Map();
  parsed.forEach((p,si)=>p.ev.forEach(e=>{const k=e.bar?e.t*2:e.t*2+1;if(!slots.has(k))slots.set(k,{k,bar:!!e.bar,t:e.t,minDur:9,acc:false});const s=slots.get(k);if(!e.bar){s.minDur=Math.min(s.minDur,e.dur);if(e.notes.some(n=>n.acc))s.acc=true;}}));
  const order=[...slots.values()].sort((a,b)=>a.k-b.k); let cx=hdr;
  order.forEach(s=>{ if(s.bar){s.x=cx+sp*.3;cx+=sp*1.6;return}
    if(s.acc)cx+=sp*1.1; s.x=cx+sp*.8; cx+=sp*(1.9+Math.sqrt(s.minDur)*1.7); });
  const endBar=q.end||'final'; const W=Math.max(cx+(endBar==='none'?sp:sp*1.6),o.minW||sp*16);
  let svg='';
  const staffTop=i=>topPad+i*(sp*4+gapY), staffBot=i=>staffTop(i)+sp*4;
  staves.forEach((st,i)=>{
    const top=staffTop(i),bot=staffBot(i),clef=st.clef||'treble',lines=clef==='perc'&&o.oneLine?1:5;
    for(let l=0;l<5;l++) svg+=ln(`M${r1(x0)} ${r1(top+l*sp)}H${r1(W-sp*.4)}`,c,sp*.09);
    if(clef!=='none'){const fs=sp*4,cxx=x0+sp*.35;
      if(clef==='treble')svg+=gl('treble',cxx-GM.treble[0]*fs/100,bot,fs,c);
      else if(clef==='bass')svg+=gl('bass',cxx,bot,fs,c);
      else if(clef==='alto')svg+=gl('alto',cxx,bot,fs,c);
      else if(clef==='tenor')svg+=gl('alto',cxx,bot-sp,fs,c);
      else if(clef==='perc')svg+=gl('perc',cxx+sp*.6,bot,fs,c);}
    // key signature
    const ks=(BOTTOM[clef]||30); const arr=key>0?SHARPS:FLATS;
    for(let k=0;k<Math.abs(key);k++){const d=arr[k]+(keyShift[clef]||0);const y=bot-(d-ks)*sp/2;svg+=accSVG(key>0?'#':'b',x0+clefW+sp*.3+k*sp*1.05+sp*.85,y,sp,c)}
    // time signature
    if(timeW){const tx0=x0+clefW+keyW+sp*1.2;
      if(time==='C'||time==='c')svg+=glFit('common',tx0+sp*.2,top+sp*2,sp*2.1,c);
      else if(time==='¢'||/^cut$/i.test(time))svg+=glFit('cut',tx0+sp*.2,top+sp*2,sp*3.4,c);
      else{const [a,b]=time.split('/');svg+=tx(tx0+sp*.2,top+sp,a||'',sp*2.5,c,{w:700,ff:SERIF})+tx(tx0+sp*.2,top+sp*3,b||'',sp*2.5,c,{w:700,ff:SERIF})}}
  });
  // brace and system line
  if(staves.length>1){svg+=ln(`M${r1(x0)} ${r1(staffTop(0))}V${r1(staffBot(staves.length-1))}`,c,sp*.12);
    if(o.brace){const y0=staffTop(0),y1=staffBot(staves.length-1),m=(y0+y1)/2,bx=x0-sp*.5;svg+=`<path d="M${r1(bx)} ${r1(y0)}C${r1(bx-sp*1.6)} ${r1(y0+sp*2)} ${r1(bx+sp*.2)} ${r1(m-sp*2)} ${r1(bx-sp*1.4)} ${r1(m)}C${r1(bx+sp*.2)} ${r1(m+sp*2)} ${r1(bx-sp*1.6)} ${r1(y1-sp*2)} ${r1(bx)} ${r1(y1)}C${r1(bx-sp*1.1)} ${r1(y1-sp*2)} ${r1(bx+sp*.9)} ${r1(m+sp*2)} ${r1(bx-sp*1.4)} ${r1(m)}C${r1(bx+sp*.9)} ${r1(m-sp*2)} ${r1(bx-sp*1.1)} ${r1(y0+sp*2)} ${r1(bx)} ${r1(y0)}Z" fill="${c}"/>`}}
  // barlines across the system
  const sysTop=staffTop(0),sysBot=staffBot(staves.length-1);
  const barSVG=(type,bx)=>{let b='';const L=(xx,w)=>ln(`M${r1(xx)} ${r1(sysTop)}V${r1(sysBot)}`,c,w,' stroke-linecap="butt"');
    const dots=xx=>staves.map((_,i)=>`<circle cx="${r1(xx)}" cy="${r1(staffTop(i)+sp*1.5)}" r="${r1(sp*.2)}" fill="${c}"/><circle cx="${r1(xx)}" cy="${r1(staffTop(i)+sp*2.5)}" r="${r1(sp*.2)}" fill="${c}"/>`).join('');
    if(type==='single')b+=L(bx,sp*.1);else if(type==='double')b+=L(bx-sp*.2,sp*.1)+L(bx+sp*.2,sp*.1);else if(type==='final')b+=L(bx-sp*.35,sp*.1)+L(bx+sp*.15,sp*.45);
    else if(type==='rstart')b+=L(bx-sp*.3,sp*.45)+L(bx+sp*.15,sp*.1)+dots(bx+sp*.6);else if(type==='rend')b+=dots(bx-sp*.75)+L(bx-sp*.3,sp*.1)+L(bx+sp*.15,sp*.45);return b};
  order.filter(s=>s.bar).forEach(s=>{const ev=parsed.flatMap(p=>p.ev).find(e=>e.bar&&e.t*2===s.k);svg+=barSVG(ev?ev.bar:'single',s.x)});
  if(endBar!=='none')svg+=barSVG(endBar==='repeat'?'rend':endBar,W-sp*.6);
  // notes
  const tonicD=LET.indexOf(TONIC[String(key)]||'C'), SOL=['do','re','mi','fa','sol','la','ti'];
  staves.forEach((st,si)=>{
    const clef=st.clef||'treble',top=staffTop(si),bot=staffBot(si),ks=BOTTOM[clef]||30;
    const evs=parsed[si].ev.filter(e=>!e.bar);const heads=[];
    // beaming: group consecutive eighths/sixteenths within a beat (quarter in simple time, dotted quarter in 6/8)
    const beatLen=/^(6|9|12)\/8$/.test(time)?1.5:1;const groups=[];let cur=[];
    if(q.beam!==false) evs.forEach((e,i)=>{const beamable=!e.rest&&(e.base==='e'||e.base==='s')&&e.notes.length;const prev=cur[cur.length-1];
      const sameBeat=prev&&Math.floor((e.t+1e-6)/beatLen)===Math.floor((prev.t+1e-6)/beatLen)&&Math.abs(prev.t+prev.dur-e.t)<1e-6;
      const barBetween=prev&&parsed[si].ev.some(b=>b.bar&&b.t>prev.t&&b.t<=e.t);
      if(beamable&&prev&&sameBeat&&!barBetween)cur.push(e);else{if(cur.length>1)groups.push(cur);cur=beamable?[e]:[]}});
    if(cur.length>1)groups.push(cur);
    const inGroup=new Map();groups.forEach((g,gi)=>g.forEach(e=>inGroup.set(e,gi)));
    const gDir=groups.map(g=>{const ds=g.flatMap(e=>e.notes.map(n=>n.d-ks));const avg=ds.reduce((a,b)=>a+b,0)/ds.length;return avg>=4?false:true});
    const tips=new Map();let bk=0;
    evs.forEach(e=>{
      const slot=slots.get(e.t*2+1),x=slot.x;
      if(e.rest){const k=restKey[e.base]||'rquarter',fs=sp*4,g=GM[k];const shift=(e.base==='w'||e.base==='h')?-sp:0;svg+=gl(k,x-(g[0]+g[2])/2*fs/100,bot+shift,fs,c);
        for(let i=0;i<e.dots;i++)svg+=`<circle cx="${r1(x+sp*1.1+i*sp*.55)}" cy="${r1(top+sp*1.5)}" r="${r1(sp*.17)}" fill="${c}"/>`;return}
      const pos=e.notes.map(n=>n.d-ks), ys=pos.map(p=>bot-p*sp/2);
      // ledger lines
      const lo=Math.min(...pos),hi=Math.max(...pos);
      for(let p=-2;p>=lo;p-=2)svg+=ln(`M${r1(x-sp*1.05)} ${r1(bot-p*sp/2)}H${r1(x+sp*1.05)}`,c,sp*.09);
      for(let p=10;p<=hi;p+=2)svg+=ln(`M${r1(x-sp*1.05)} ${r1(bot-p*sp/2)}H${r1(x+sp*1.05)}`,c,sp*.09);
      // accidentals
      e.notes.forEach((n,i)=>{if(n.acc)svg+=accSVG(n.acc,x-sp*.95-(i%2)*sp*.9,ys[i],sp,c)});
      const avg=pos.reduce((a,b)=>a+b,0)/pos.length;
      let up=e.dir?e.dir==='up':avg<4; const gi=inGroup.get(e); if(gi!==undefined&&!e.dir)up=gDir[gi];
      const nd=noteSVG(x,ys,e.base,e.dots,up,sp,c,gi===undefined);svg+=nd.s;if(nd.tip)tips.set(e,{tip:nd.tip,up,ys,nf:nd.nf});
      heads.push({e,x,ys,up});
      // articulation
      if(e.art){const ay=up?Math.max(...ys)+sp*1.3:Math.min(...ys)-sp*1.3;
        if(e.art==='.')svg+=`<circle cx="${r1(x)}" cy="${r1(ay)}" r="${r1(sp*.2)}" fill="${c}"/>`;
        if(e.art==='-')svg+=ln(`M${r1(x-sp*.6)} ${r1(ay)}H${r1(x+sp*.6)}`,c,sp*.16);
        if(e.art==='>')svg+=ln(`M${r1(x-sp*.7)} ${r1(ay-sp*.4)}L${r1(x+sp*.7)} ${r1(ay)}L${r1(x-sp*.7)} ${r1(ay+sp*.4)}`,c,sp*.14);
        if(e.art==='!')svg+=ln(`M${r1(x-sp*.5)} ${r1(ay+(up?-1:1)*-sp*.5)}L${r1(x)} ${r1(ay+(up?-1:1)*sp*.5)}L${r1(x+sp*.5)} ${r1(ay+(up?-1:1)*-sp*.5)}`,c,sp*.16);}
      // names under the staff
      const ny=staffBot(staves.length-1)+sp*(hi<-3&&si===staves.length-1?(-lo/2+2.6):3.2);
      if(q.names&&q.names!=='none'&&si===staves.length-1||(q.names&&q.names!=='none'&&staves.length>1&&si<staves.length-1&&false)){
        let label='';
        if(q.names==='letters')label=e.notes.map(n=>n.L+(n.acc==='#'?'♯':n.acc==='b'?'♭':n.acc==='x'||n.acc==='##'?'𝄪':n.acc==='bb'?'𝄫':'')).join(' ');
        if(q.names==='solfege')label=e.notes.map(n=>SOL[(LET.indexOf(n.L)-tonicD+7)%7]).join(' ');
        if(q.names==='degrees')label=e.notes.map(n=>((LET.indexOf(n.L)-tonicD+7)%7)+1).join(' ');
        if(q.names==='blanks')svg+=ln(`M${r1(x-sp*1.1)} ${r1(ny+sp*.6)}H${r1(x+sp*1.1)}`,c,sp*.1)+tx(x,ny+sp*1.5,++bk,sp*.75,'#6b7280',{w:600});
        else svg+=tx(x,ny,label,sp*1.25,c,{w:600,ff:q.names==='letters'?SERIF:SANS});
      }
    });
    // counts (beat numbers) under each note and rest
    if(q.names==='counts'&&si===staves.length-1){const barTimes=parsed[si].ev.filter(b=>b.bar).map(b=>b.t);
      evs.forEach(e=>{const start=Math.max(0,...barTimes.filter(t=>t<=e.t+1e-6));const b=e.t-start;const whole=Math.floor(b+1e-6),fr=Math.round((b-whole)*4)/4;
        const lab=fr===0?String(whole+1):fr===.5?'+':fr===.25?'e':'a';svg+=tx(slots.get(e.t*2+1).x,staffBot(staves.length-1)+sp*3.2,lab,sp*1.25,c,{w:700})})}
    // beams
    groups.forEach((g,gi)=>{const up=gDir[gi],pts=g.map(e=>tips.get(e)).filter(Boolean);if(pts.length<2)return;
      const ext=up?Math.min(...pts.map(p=>p.tip[1])):Math.max(...pts.map(p=>p.tip[1]));
      const x1=pts[0].tip[0],x2=pts[pts.length-1].tip[0];
      // redraw stems to the beam
      pts.forEach(p=>{svg+=ln(`M${r1(p.tip[0])} ${r1(p.tip[1])}V${r1(ext)}`,c,sp*.12)});
      const bh=sp*.5,dy=up?1:-1;
      svg+=`<path d="M${r1(x1)} ${r1(ext)}H${r1(x2)}V${r1(ext+dy*bh)}H${r1(x1)}Z" fill="${c}"/>`;
      if(g.every(e=>e.base==='s'))svg+=`<path d="M${r1(x1)} ${r1(ext+dy*sp*.85)}H${r1(x2)}V${r1(ext+dy*(sp*.85+bh))}H${r1(x1)}Z" fill="${c}"/>`;
      else g.forEach((e,i)=>{if(e.base==='s'){const p=tips.get(e);const xx=p.tip[0],w=i<g.length-1?sp*1.1:-sp*1.1;svg+=`<path d="M${r1(xx)} ${r1(ext+dy*sp*.85)}h${r1(w)}v${r1(dy*bh)}h${r1(-w)}Z" fill="${c}"/>`}})});
    // ties
    heads.forEach((h,i)=>{if(!h.e.tie)return;const nx=heads[i+1];if(!nx)return;h.ys.forEach(y=>{const dy=h.up?sp*.7:-sp*.7,yy=y+dy;svg+=`<path d="M${r1(h.x+sp*.6)} ${r1(yy)}Q${r1((h.x+nx.x)/2)} ${r1(yy+dy*1.4)} ${r1(nx.x-sp*.6)} ${r1(yy)}Q${r1((h.x+nx.x)/2)} ${r1(yy+dy*1.05)} ${r1(h.x+sp*.6)} ${r1(yy)}Z" fill="${c}"/>`})});
  });
  if(q.keyname&&staves.length) svg+=tx(x0,topPad-sp*3.2,KEYNAMES[String(key)]||'',sp*1.15,c,{a:'start',w:600});
  const bad=parsed.map(p=>p.err).filter(Boolean);
  if(bad.length) svg+=tx(W/2,H-sp*.8,'Check this note: '+bad[0],sp*1,'#b3261e',{w:600});
  return {svg,W,H};
}
/* note names for the answer key when a staff shows blank answer lines (used by Send to Hand-it-Out) */
window.BS_NOTE_NAMES=q=>{const acc={'#':'♯','b':'♭','x':'𝄪','##':'𝄪','bb':'𝄫','n':''};return [q.notes2!==undefined?q.notes2:q.notes].filter(Boolean).flatMap(n=>parseNotes(n).ev.filter(e=>!e.bar&&!e.rest).map(e=>e.notes.map(x=>x.L+(acc[x.acc]||'')).join(' ')));};
const cache=new Map();
function eng(q,c,o){const k=JSON.stringify([q,o]);if(!cache.has(k)){if(cache.size>300)cache.clear();cache.set(k,engrave(q,c,o))}const r=cache.get(k);return c===INK?r:engrave(q,c,o)}
const STAFFP=(notes,o={})=>[TXT('notes','Notes',notes,'Like C4q D4q E4h | F4w   (w h q e s; # b n; . dot; ~ tie; [C4 E4 G4]q chord; rq rest)'),
  SEL('clef','Clef',o.clef||'treble',[['treble','Treble'],['bass','Bass'],['alto','Alto'],['tenor','Tenor'],['perc','Percussion'],['none','None']]),
  NUM('key','Key signature (♯ up, ♭ down)',o.key||0,-7,7),TXT('time','Time signature',o.time==null?'4/4':o.time,'4/4, 3/4, 6/8, C, ¢, or blank'),
  SEL('names','Under the notes',o.names||'none',[['none','Nothing'],['letters','Letter names'],['solfege','Solfège'],['degrees','Scale degrees'],['counts','Counts (1 + 2 +)'],['blanks','Blank answer lines']]),
  SEL('end','Ending barline',o.end||'final',[['final','Final'],['double','Double'],['single','Single'],['repeat','Repeat'],['none','None']]),
  BOOL('beam','Beam eighth notes',true),BOOL('keyname','Write the key name',!!o.keyname)];
const staffPart=(id,name,notes,o={},tags='')=>part(id,name,o.cat||'Staff & notation',560,170,'#15233f',(c,d,l,u,q)=>eng(q,c,{sp:12}).svg,tags,{params:STAFFP(notes,o),dim:q=>{const r=eng(q,INK,{sp:12});return [r.W,r.H]}});

/* ====================== STAFF & NOTATION ====================== */
staffPart('staff','Staff (type your notes)','C4q D4q E4q F4q | G4h G4h | A4q A4q A4q A4q | G4w',{},'melody music writing notes');
part('grand','Grand staff','Staff & notation',560,300,'#15233f',(c,d,l,u,q)=>eng(q,c,{sp:12,brace:true,staves:[{clef:'treble',notes:q.notes},{clef:'bass',notes:q.notes2}]}).svg,'piano treble bass brace',{params:[TXT('notes','Treble notes','E5q D5q C5h | [C5 E5 G5]w'),TXT('notes2','Bass notes','C3h G2h | C3w'),NUM('key','Key signature (♯ up, ♭ down)',0,-7,7),TXT('time','Time signature','4/4'),SEL('names','Under the notes','none',[['none','Nothing'],['letters','Letter names (bass staff)'],['blanks','Blank answer lines']]),SEL('end','Ending barline','final',[['final','Final'],['double','Double'],['single','Single'],['repeat','Repeat'],['none','None']]),BOOL('beam','Beam eighth notes',true)],dim:q=>{const r=eng(q,INK,{sp:12,brace:true,staves:[{clef:'treble',notes:q.notes},{clef:'bass',notes:q.notes2}]});return [r.W,r.H]}});
staffPart('blankstaff','Blank staff','',{time:'',end:'none'},'manuscript empty lines');
staffPart('cscale','C major scale','C4q D4q E4q F4q G4q A4q B4q C5q',{names:'letters',time:''},'do re mi scale');
staffPart('keysig','Key signature','',{key:3,time:'',end:'none',keyname:true},'sharps flats key');
staffPart('triads','Triads','[C4 E4 G4]w | [F4 A4 C5]w | [G4 B4 D5]w | [C4 E4 G4]w',{time:'',names:'none'},'chords I IV V root position');
staffPart('intervals','Intervals','[C4 D4]w [C4 E4]w [C4 F4]w [C4 G4]w [C4 A4]w [C4 B4]w [C4 C5]w',{time:'',end:'final'},'second third fourth fifth octave harmonic');
staffPart('ledger','Ledger lines','A3q B3q C4q | A5q B5q C6q',{names:'blanks',time:''},'above below staff note reading');
staffPart('rhythm','Rhythm line','C5q C5e C5e C5q rq | C5h. C5q | C5e C5e C5e C5e C5h',{clef:'perc',names:'counts'},'counting beats rhythm practice');
staffPart('bassline','Bass clef melody','C3q E3q G3q E3q | C3w',{clef:'bass'},'bass f clef');
staffPart('sixeight','Compound meter (6/8)','C5e D5e E5e F5q. | G5q. G5q.',{time:'6/8'},'compound meter dotted');
staffPart('accnotes','Accidentals in a melody','C4q C#4q D4q Eb4q | E4q F4q F#4q G4q | Gn4w',{time:'4/4'},'chromatic sharp flat natural');

/* clefs and symbols as standalone glyphs */
const G1=(id,name,cat,k,w,h,tags,col='#15233f')=>part(id,name,cat,w,h,col,(c)=>glFit(k,w/2,h/2,h*.88,c),tags);
part('treble','Treble clef','Staff & notation',90,170,'#15233f',c=>glFit('treble',45,85,160,c),'g clef');
part('bass','Bass clef','Staff & notation',100,100,'#15233f',c=>glFit('bass',50,50,86,c),'f clef');
part('alto','Alto clef (C clef)','Staff & notation',100,110,'#15233f',c=>glFit('alto',50,55,100,c),'c clef viola');
part('percclef','Percussion clef','Staff & notation',60,100,'#15233f',c=>glFit('perc',30,50,92,c),'drum');
part('brace','Brace','Staff & notation',50,240,'#15233f',c=>`<path d="M40 6C4 50 46 100 8 120C46 140 4 190 40 234C14 190 58 140 20 120C58 100 14 50 40 6Z" fill="${c}"/>`,'grand staff');

/* ====================== NOTES & RESTS ====================== */
const oneNote=(id,name,base,dots,tags)=>part(id,name,'Notes & rests',90,150,'#15233f',(c,d,l,u,q)=>noteSVG(45,q.up!==false?112:38,base,dots,q.up!==false,22,c).s+(q.lab?tx(45,q.up!==false?140:10,q.lab,16,c,{w:600}):''),tags,{params:[BOOL('up','Stem up',true),TXT('lab','Label','')]});
oneNote('nwhole','Whole note','w',0,'semibreve 4 beats');oneNote('nhalf','Half note','h',0,'minim 2 beats');oneNote('nquarter','Quarter note','q',0,'crotchet 1 beat');oneNote('neighth','Eighth note','e',0,'quaver half beat');oneNote('nsixteenth','Sixteenth note','s',0,'semiquaver');
oneNote('ndhalf','Dotted half note','h',1,'3 beats');oneNote('ndquarter','Dotted quarter note','q',1,'one and a half');
part('beam2','Beamed eighths','Notes & rests',120,150,'#15233f',(c)=>{let s='';[30,90].forEach(x=>s+=noteSVG(x,112,'q',0,true,22,c,false).s);return s+`<path d="M${r1(30+20.2)} 37H${r1(90+20.2)}V48H${r1(30+20.2)}Z" fill="${c}"/>`},'two eighths ti-ti');
part('beam4','Beamed sixteenths','Notes & rests',210,150,'#15233f',(c)=>{let s='';[30,80,130,180].forEach(x=>s+=noteSVG(x,112,'q',0,true,22,c,false).s);return s+`<path d="M50 37H200V48H50ZM50 56H200V67H50Z" fill="${c}"/>`},'four sixteenths ti-ka-ti-ka');
part('triplet','Triplet','Notes & rests',170,170,'#15233f',(c)=>{let s='';[30,85,140].forEach(x=>s+=noteSVG(x,132,'q',0,true,22,c,false).s);return s+`<path d="M50 57H160V68H50Z" fill="${c}"/>`+ln('M50 40V30H90M120 30H160V40',c,2)+tx(105,30,'3',20,c,{w:700,ff:SERIF})},'three in the time of two');
const restP=(id,name,k,h,tags)=>part(id,name,'Notes & rests',90,h,'#15233f',c=>glFit(k,45,h/2,h*.8,c),tags);
part('rwhole','Whole rest','Notes & rests',100,60,'#15233f',c=>ln('M10 18H90',c,3)+`<rect x="32" y="18" width="36" height="16" fill="${c}"/>`,'4 beats silence');
part('rhalf','Half rest','Notes & rests',100,60,'#15233f',c=>ln('M10 42H90',c,3)+`<rect x="32" y="26" width="36" height="16" fill="${c}"/>`,'2 beats silence');
restP('rquarter','Quarter rest','rquarter',120,'1 beat silence');restP('reighth','Eighth rest','reighth',90,'half beat silence');restP('rsixteenth','Sixteenth rest','rsixteenth',110,'');
part('notetree','Note value tree','Notes & rests',520,330,'#15233f',(c,d,l,u,q)=>{let s='';const rows=[['w',1],['h',2],['q',4],['e',8]].slice(0,q.rows);const sp=13;rows.forEach(([b,n],r)=>{const y=40+r*82,w=(q.lab?420:490)/n;for(let i=0;i<n;i++){const x=20+w*i+w/2;s+=noteSVG(x,y+30,b,0,true,sp,c,true).s}
  if(q.lab)s+=tx(510,y+18,{w:'4 beats',h:'2 beats',q:'1 beat',e:'½ beat'}[b],12,c,{a:'end',w:600});if(r>0){}});return s},'rhythm pyramid fractions durations',{params:[NUM('rows','Rows',4,2,4),BOOL('lab','Show beats',true)],dim:q=>[520,40+q.rows*82]});

/* ====================== ACCIDENTALS & KEYS ====================== */
part('sharp','Sharp','Keys & accidentals',70,110,'#15233f',c=>glFit('sharp',35,55,96,c),'raise half step');
part('flat','Flat','Keys & accidentals',70,110,'#15233f',c=>glFit('flat',35,55,96,c),'lower half step');
part('natural','Natural','Keys & accidentals',70,110,'#15233f',c=>glFit('natural',35,55,96,c),'cancel');
part('dsharp','Double sharp','Keys & accidentals',70,70,'#15233f',c=>glFit('dsharp',35,35,48,c),'whole step');
part('dflat','Double flat','Keys & accidentals',90,110,'#15233f',c=>glFit('dflat',45,55,96,c),'');
part('fifths','Circle of fifths','Keys & accidentals',420,420,'#2f6fdb',(c,d,l,u,q)=>{const maj=['C','G','D','A','E','B','F♯/G♭','D♭','A♭','E♭','B♭','F'],min=['a','e','b','f♯','c♯','g♯','d♯/e♭','b♭','f','c','g','d'],sig=['','1♯','2♯','3♯','4♯','5♯','6♯/6♭','5♭','4♭','3♭','2♭','1♭'];
  const hi=String(q.hi||'').trim();let s=`<circle cx="210" cy="210" r="200" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`+(q.minor?`<circle cx="210" cy="210" r="125" fill="none" stroke="${INK}" stroke-width="1.6"/>`:'')+`<circle cx="210" cy="210" r="70" fill="${shade(c,.85)}" stroke="${INK}" stroke-width="1.6"/>`;
  for(let i=0;i<12;i++){const a0=(i*30-105)*Math.PI/180,a1=a0+Math.PI/6,am=(a0+a1)/2,on=hi&&maj[i].split('/').some(k=>k.toLowerCase()===hi.toLowerCase().replace('#','♯').replace(/b$/,'♭'));
    if(on)s+=`<path d="M${r1(210+200*Math.cos(a0))} ${r1(210+200*Math.sin(a0))}A200 200 0 0 1 ${r1(210+200*Math.cos(a1))} ${r1(210+200*Math.sin(a1))}L${r1(210+70*Math.cos(a1))} ${r1(210+70*Math.sin(a1))}A70 70 0 0 0 ${r1(210+70*Math.cos(a0))} ${r1(210+70*Math.sin(a0))}Z" fill="${shade(c,.6)}"/>`;
    s+=ln(`M${r1(210+70*Math.cos(a0))} ${r1(210+70*Math.sin(a0))}L${r1(210+200*Math.cos(a0))} ${r1(210+200*Math.sin(a0))}`,INK,1.2);
    s+=tx(210+(q.minor?163:140)*Math.cos(am),210+(q.minor?163:140)*Math.sin(am),maj[i],maj[i].length>2?15:24,INK,{w:700,ff:SERIF});
    if(q.minor)s+=tx(210+98*Math.cos(am),210+98*Math.sin(am),min[i],min[i].length>2?11:16,INK,{w:600,ff:SERIF});
    if(q.sig)s+=tx(210+188*Math.cos(am)*.0+210*0+(210+(q.minor?186:186)*Math.cos(am))-210,210+186*Math.sin(am),sig[i],10,'#46525F',{w:600});}
  // re-draw ring outlines over highlight
  s+=`<circle cx="210" cy="210" r="200" fill="none" stroke="${INK}" stroke-width="2.5"/><circle cx="210" cy="210" r="70" fill="${shade(c,.85)}" stroke="${INK}" stroke-width="1.6"/>`+tx(210,198,'Circle',15,INK,{ff:SERIF})+tx(210,220,'of fifths',15,INK,{ff:SERIF});
  return s},'keys major minor relative',{params:[TXT('hi','Highlight key','G','Like G, Eb, F#'),BOOL('minor','Relative minors (inner ring)',true),BOOL('sig','Number of sharps or flats',true)]});
part('keychart','Key signature chart','Keys & accidentals',560,180,'#15233f',(c,d,l,u,q)=>{let s='';const ks=q.type==='flats'?[-1,-2,-3,-4,-5,-6,-7]:[1,2,3,4,5,6,7];ks.forEach((k,i)=>{const r=eng({notes:'',clef:q.clef,key:k,time:'',end:'none',names:'none'},c,{sp:7,minW:70});s+=`<g transform="translate(${i*78} 0)">${r.svg}</g>`+tx(i*78+40,160,KEYNAMES[k].replace(' major',''),13,c,{w:700,ff:SERIF})});return s},'sharps flats order',{params:[SEL('type','Show','sharps',[['sharps','Sharp keys'],['flats','Flat keys']]),SEL('clef','Clef','treble',[['treble','Treble'],['bass','Bass']])],dim:()=>[560,180]});

/* ====================== RHYTHM & METER ====================== */
part('timesig','Time signature','Rhythm & meter',80,130,'#15233f',(c,d,l,u,q)=>tx(40,36,q.a,58,c,{w:700,ff:SERIF})+tx(40,96,q.b,58,c,{w:700,ff:SERIF}),'meter beats',{params:[TXT('a','Top number','3'),TXT('b','Bottom number','4')]});
part('common','Common time','Rhythm & meter',80,80,'#15233f',c=>glFit('common',40,40,56,c),'4/4 c');
part('cut','Cut time','Rhythm & meter',80,110,'#15233f',c=>glFit('cut',40,55,96,c),'2/2 alla breve');
part('metronome','Metronome mark','Rhythm & meter',180,90,'#15233f',(c,d,l,u,q)=>noteSVG(30,64,q.n==='h'?'h':'q',q.n==='dq'?1:0,true,14,c).s+tx(100,62,'= '+q.bpm,30,c,{w:700,ff:SERIF}),'tempo bpm',{params:[NUM('bpm','Beats per minute',120,20,300),SEL('n','Note','q',[['q','Quarter'],['h','Half'],['dq','Dotted quarter']])]});
part('countrow','Counting syllables','Rhythm & meter',480,70,'#15233f',(c,d,l,u,q)=>{const sets={plus:['1','+','2','+','3','+','4','+'],e:['1','e','+','a','2','e','+','a'],ta:['ta','ta','ti-ti','ta'],trip:['1','trip','let','2','trip','let']};const a=sets[q.style];return a.map((t,i)=>tx(30+i*(420/(a.length-1)),35,t,26,i%2&&q.style!=='ta'?shade(c,.35):c,{w:700})).join('')},'1 and 2 and kodaly',{params:[SEL('style','Style','plus',[['plus','1 + 2 + 3 + 4 +'],['e','1 e + a 2 e + a'],['ta','ta ta ti-ti ta'],['trip','1 trip let 2 trip let']])]});
part('beatboxes','Beat boxes','Rhythm & meter',480,90,'#2f6fdb',(c,d,l,u,q)=>{const n=Math.max(2,Math.min(16,+q.n)),w=440/n,on=new Set(String(q.on).split(/[,\s]+/).map(Number));let s='';for(let i=0;i<n;i++){s+=`<rect x="${r1(20+i*w)}" y="15" width="${r1(w-6)}" height="56" rx="6" fill="${on.has(i+1)?c:'#fff'}" stroke="${INK}" stroke-width="2"/>`+tx(20+i*w+(w-6)/2,43,i+1,18,on.has(i+1)?'#fff':INK,{w:700})}return s},'pulse steady beat grid',{params:[NUM('n','Boxes',8,2,16),TXT('on','Fill boxes','1, 3, 5, 7')]});

/* ====================== DYNAMICS & EXPRESSION ====================== */
const DYN=(id,s,tags)=>part(id,s,'Dynamics & expression',Math.max(60,s.length*34+20),70,'#15233f',c=>{let x=12,o='';for(const k of s){const g=GM[k],fs=60;o+=gl(k,x-g[0]*fs/100,58,fs,c);x+=(g[2]-g[0])*fs/100-2}return o},tags);
DYN('ppp','ppp','pianississimo very very soft');DYN('pp','pp','pianissimo very soft');DYN('p','p','piano soft');DYN('mp','mp','mezzo piano');DYN('mf','mf','mezzo forte');DYN('f','f','forte loud');DYN('ff','ff','fortissimo');DYN('fff','fff','');DYN('sfz','sfz','sforzando accent');DYN('fp','fp','forte piano');
part('cresc','Crescendo','Dynamics & expression',240,60,'#15233f',(c,d,l,u,q)=>ln(`M${r1(230)} 12L10 30L230 48`,c,3)+(q.word?tx(120,30,'cresc.',16,c,{it:1,ff:SERIF,w:400}).replace(/>cresc./,'>'):''),'getting louder hairpin');
part('decresc','Decrescendo','Dynamics & expression',240,60,'#15233f',(c)=>ln('M10 12L230 30L10 48',c,3),'diminuendo getting softer hairpin');
part('slur','Slur','Dynamics & expression',240,70,'#15233f',(c)=>`<path d="M10 56Q120 -6 230 56Q120 6 10 56Z" fill="${c}"/>`,'legato phrase tie');
part('tie','Tie','Dynamics & expression',120,40,'#15233f',(c)=>`<path d="M8 10Q60 40 112 10Q60 30 8 10Z" fill="${c}"/>`,'hold connect');
const ART=(id,name,svg,tags)=>part(id,name,'Dynamics & expression',70,70,'#15233f',svg,tags);
ART('accent','Accent',c=>ln('M10 20L60 35L10 50',c,5),'emphasis >');ART('staccato','Staccato',c=>`<circle cx="35" cy="35" r="8" fill="${c}"/>`,'short detached dot');ART('tenuto','Tenuto',c=>ln('M10 35H60',c,6),'held line');ART('marcato','Marcato',c=>ln('M14 56L35 14L56 56',c,6),'strong accent ^');
part('fermata','Fermata','Dynamics & expression',110,70,'#15233f',c=>glFit('fermata',55,35,48,c),'hold pause bird eye');
part('breath','Breath mark','Dynamics & expression',60,70,'#15233f',c=>glFit('breath',30,35,50,c),'comma breathe');
part('caesura','Caesura','Dynamics & expression',100,80,'#15233f',c=>glFit('caesura',50,40,64,c),'railroad tracks pause');
part('trill','Trill','Dynamics & expression',200,60,'#15233f',c=>glFit('tr',30,30,40,c)+`<path d="M56 30${Array.from({length:9},(_,i)=>`q7 ${i%2?8:-8} 14 0`).join('')}" fill="none" stroke="${c}" stroke-width="3"/>`,'tr ornament');
part('turn','Turn','Dynamics & expression',110,60,'#15233f',c=>glFit('turn',55,30,30,c),'ornament');
part('mordent','Mordent','Dynamics & expression',110,60,'#15233f',c=>`<path d="M10 40L28 18L40 32L58 10L70 24L88 4" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`,'ornament');
part('pedal','Pedal marks','Dynamics & expression',300,70,'#15233f',c=>glFit('pedal',50,35,40,c)+ln('M110 30H250',c,2,' stroke-dasharray="6 6"')+glFit('pedalup',275,35,36,c),'sustain piano ped');
part('ottava','8va bracket','Dynamics & expression',300,60,'#15233f',(c,d,l,u,q)=>tx(30,30,q.t,24,c,{w:700,ff:SERIF,it:1})+ln('M66 22H290V44',c,2,' stroke-dasharray="8 6"'),'octave higher lower 8vb',{params:[SEL('t','Mark','8va',[['8va','8va'],['8vb','8vb'],['15ma','15ma']])]});
part('tempo','Tempo marking','Dynamics & expression',260,70,'#15233f',(c,d,l,u,q)=>tx(10,35,q.t,30,c,{a:'start',w:700,ff:SERIF}),'allegro andante adagio moderato largo presto',{params:[SEL('t','Word','Allegro',['Largo','Adagio','Andante','Moderato','Allegro','Presto','rit.','accel.','a tempo','dolce','legato','cantabile'].map(x=>[x,x]))]});

/* ====================== FORM & NAVIGATION ====================== */
const BAR=(id,name,type,tags)=>part(id,name,'Form & navigation',70,120,'#15233f',(c)=>{const L=(x,w)=>`<rect x="${x}" y="10" width="${w}" height="100" fill="${c}"/>`,D=x=>`<circle cx="${x}" cy="47" r="5" fill="${c}"/><circle cx="${x}" cy="73" r="5" fill="${c}"/>`;
  return ({single:L(33,3),double:L(26,3)+L(40,3),final:L(22,3)+L(32,12),rstart:L(16,12)+L(34,3)+D(50),rend:D(20)+L(33,3)+L(42,12),both:D(12)+L(24,3)+L(31,10)+L(45,3)+D(58)})[type]+ln('M2 10H68M2 35H68M2 60H68M2 85H68M2 110H68',c,1.2,' opacity=".35"')},tags);
BAR('barline','Barline','single','measure');BAR('dblbar','Double barline','double','section');BAR('finalbar','Final barline','final','end');BAR('repstart','Start repeat','rstart','repeat sign');BAR('repend','End repeat','rend','repeat sign');BAR('repboth','Repeat both ways','both','');
part('endings','1st and 2nd endings','Form & navigation',360,70,'#15233f',(c)=>ln('M10 60V14H190V60M200 60V14H350',c,2.5)+tx(28,32,'1.',18,c,{w:700,ff:SERIF})+tx(218,32,'2.',18,c,{w:700,ff:SERIF}),'volta first second ending');
part('segno','Segno','Form & navigation',90,100,'#15233f',c=>glFit('segno',45,50,80,c),'sign d.s.');
part('coda','Coda','Form & navigation',90,90,'#15233f',c=>glFit('coda',45,45,76,c),'to coda');
const WORD=(id,name,t,tags)=>part(id,name,'Form & navigation',Math.max(90,t.length*15+30),60,'#15233f',c=>tx(10,30,t,26,c,{a:'start',w:700,ff:SERIF,it:1}),tags);
WORD('dc','D.C. al Fine','D.C. al Fine','da capo back to the beginning');WORD('ds','D.S. al Coda','D.S. al Coda','dal segno');WORD('fine','Fine','Fine','end');
part('rehearsal','Rehearsal mark','Form & navigation',70,70,'#15233f',(c,d,l,u,q)=>`<rect x="8" y="8" width="54" height="54" rx="4" fill="#fff" stroke="${c}" stroke-width="3"/>`+tx(35,36,q.t,30,c,{w:700,ff:SERIF}),'letter section A B',{params:[TXT('t','Letter','A')]});
part('formboxes','Form diagram','Form & navigation',480,100,'#2f6fdb',(c,d,l,u,q)=>{const L=String(q.f).replace(/\s/g,'').split('').slice(0,12),w=Math.min(80,460/Math.max(1,L.length));const cols={A:'#2f6fdb',B:'#e07a2f',C:'#2e9d5b',D:'#9b7fd1'};return L.map((k,i)=>`<rect x="${r1(10+i*w)}" y="20" width="${r1(w-8)}" height="60" rx="8" fill="${shade(cols[k.toUpperCase()]||c,.55)}" stroke="${INK}" stroke-width="2"/>`+tx(10+i*w+(w-8)/2,50,k,28,INK,{w:700,ff:SERIF})).join('')},'binary ternary rondo ABA verse chorus',{params:[TXT('f','Form letters','ABACA')]});

/* ====================== KEYBOARD & INSTRUMENTS ====================== */
const SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function parsePitch(s){const m=String(s).trim().match(/^([A-Ga-g])([#b]?)(\d)$/);if(!m)return null;return (+m[3]+1)*12+SEMI[m[1].toUpperCase()]+(m[2]==='#'?1:m[2]==='b'?-1:0)}
const SCALES={none:[],major:[0,2,4,5,7,9,11,12],minor:[0,2,3,5,7,8,10,12],harmonic:[0,2,3,5,7,8,11,12],chromatic:[0,1,2,3,4,5,6,7,8,9,10,11,12],pentatonic:[0,2,4,7,9,12],blues:[0,3,5,6,7,10,12],majtriad:[0,4,7],mintriad:[0,3,7],dom7:[0,4,7,10]};
part('keyboard','Piano keyboard','Keyboard & instruments',420,170,'#2f6fdb',(c,d,l,u,q)=>{const oct=Math.max(1,Math.min(4,+q.oct)),start=(+q.start+1)*12,ww=Math.min(40,400/(oct*7+1)),W=(oct*7+1)*ww;let on=new Set(String(q.hi||'').split(/[\s,]+/).map(parsePitch).filter(x=>x!==null));
  if(q.scale&&q.scale!=='none'){const r=parsePitch(q.root+(String(q.root).match(/\d/)?'':String(+q.start)));if(r!==null)SCALES[q.scale].forEach(i=>on.add(r+i))}
  let s='',wi=0;const names='CDEFGAB',H=150;for(let m=start;m<=start+oct*12;m++){const pc=m%12;if([1,3,6,8,10].includes(pc))continue;const x=10+wi*ww;s+=`<rect x="${r1(x)}" y="10" width="${r1(ww)}" height="${H}" rx="3" fill="${on.has(m)?c:'#fff'}" stroke="${INK}" stroke-width="1.6"/>`;
    if(q.lab)s+=tx(x+ww/2,H-6,names[[0,2,4,5,7,9,11].indexOf(pc)]+(q.lab==='oct'?Math.floor(m/12)-1:''),Math.min(14,ww*.4),on.has(m)?'#fff':INK,{w:700});if(q.midc&&m===60)s+=`<circle cx="${r1(x+ww/2)}" cy="${H-30}" r="${r1(ww*.16)}" fill="#d64545"/>`;wi++}
  wi=0;for(let m=start;m<=start+oct*12;m++){const pc=m%12;if([1,3,6,8,10].includes(pc)){const x=10+wi*ww-ww*.3;s+=`<rect x="${r1(x)}" y="10" width="${r1(ww*.6)}" height="${H*.62}" rx="2" fill="${on.has(m)?shade(c,-.25):'#1b2430'}" stroke="${INK}" stroke-width="1.2"/>`}else wi++}
  return s},'piano keys scale chord middle c',{params:[NUM('start','Starting octave (4 = middle C)',4,1,6),NUM('oct','Octaves',2,1,4),TXT('hi','Highlight keys','C4 E4 G4','Like C4 E4 G4, F#4'),SEL('scale','Or highlight a scale or chord','none',[['none','None'],['major','Major scale'],['minor','Natural minor'],['harmonic','Harmonic minor'],['pentatonic','Major pentatonic'],['blues','Blues scale'],['chromatic','Chromatic'],['majtriad','Major triad'],['mintriad','Minor triad'],['dom7','Dominant 7th']]),TXT('root','Scale or chord starts on','C4'),SEL('lab','Key names','oct',[['','None'],['let','Letters'],['oct','Letters with octave']]),BOOL('midc','Mark middle C',true)],dim:q=>{const oct=Math.max(1,Math.min(4,+q.oct)),ww=Math.min(40,400/(oct*7+1));return [(oct*7+1)*ww+20,170]}});
function chordBox(c,q,strings){const frets=String(q.f||'').toLowerCase().replace(/[^0-9x]/g,'').split('').slice(0,strings),fing=String(q.fing||'').replace(/[^0-4x]/g,'').split('');const W=strings===6?170:130,gx=(W-50)/(strings-1),gy=34,x0=25,y0=60,base=Math.max(1,+q.base||1);
  let s=tx(W/2,22,q.name,24,INK,{w:700,ff:SERIF});for(let i=0;i<strings;i++)s+=ln(`M${r1(x0+i*gx)} ${y0}V${y0+gy*4}`,INK,1.6);for(let j=0;j<=4;j++)s+=ln(`M${x0} ${y0+j*gy}H${r1(x0+(strings-1)*gx)}`,INK,j===0&&base===1?6:1.6);
  if(base>1)s+=tx(x0-12,y0+gy/2,base+'fr',12,INK,{a:'end'});
  frets.forEach((f,i)=>{const x=x0+i*gx;if(f==='x')s+=tx(x,y0-12,'×',18,INK,{w:700});else if(f==='0')s+=`<circle cx="${r1(x)}" cy="${y0-12}" r="6" fill="none" stroke="${INK}" stroke-width="1.8"/>`;else{const fr=+f-base+1;s+=`<circle cx="${r1(x)}" cy="${r1(y0+(fr-.5)*gy)}" r="11" fill="${c}"/>`+(fing[i]&&fing[i]!=='x'&&fing[i]!=='0'?tx(x,y0+(fr-.5)*gy,fing[i],13,'#fff',{w:700}):'')}});return s}
part('guitarchord','Guitar chord','Keyboard & instruments',170,210,'#15233f',(c,d,l,u,q)=>chordBox(c,q,6),'fretboard diagram tab',{params:[TXT('name','Chord name','C'),TXT('f','Frets (low E to high E)','x32010','x = muted, 0 = open'),TXT('fing','Fingers','x32010'),NUM('base','Starting fret',1,1,15)]});
part('ukechord','Ukulele chord','Keyboard & instruments',130,210,'#2e9d5b',(c,d,l,u,q)=>chordBox(c,q,4),'uke fretboard diagram',{params:[TXT('name','Chord name','C'),TXT('f','Frets (G C E A)','0003'),TXT('fing','Fingers','0003'),NUM('base','Starting fret',1,1,15)]});
part('tabstaff','Guitar tab','Keyboard & instruments',480,130,'#15233f',(c,d,l,u,q)=>{let s=tx(16,30,'T',16,c,{w:700,ff:SERIF})+tx(16,58,'A',16,c,{w:700,ff:SERIF})+tx(16,86,'B',16,c,{w:700,ff:SERIF});for(let i=0;i<6;i++)s+=ln(`M8 ${18+i*16}H472`,c,1.4);const cols=String(q.tab||'').split(/\s+/).filter(Boolean);
  cols.forEach((col,i)=>{const x=50+i*(410/Math.max(1,cols.length));if(col==='|'){s+=ln(`M${r1(x)} 18V98`,c,1.6);return}col.split('').slice(0,6).forEach((f,si)=>{if(f!=='-')s+=`<rect x="${r1(x-7)}" y="${10+si*16}" width="14" height="16" fill="#fff"/>`+tx(x,18+si*16,f,14,c,{w:700})})});return s},'tablature fret numbers',{params:[TXT('tab','Columns (high e to low E, - for none)','---0-- --1--- --0--- | -2---- -3---- ','Each column lists 6 strings top to bottom')]});
part('recorder','Recorder fingering','Keyboard & instruments',90,300,'#e0b34a',(c,d,l,u,q)=>{const on=String(q.h).replace(/[^01h]/g,'').split('');let s=`<rect x="30" y="10" width="30" height="270" rx="12" fill="${shade(c,.5)}" stroke="${INK}" stroke-width="2"/>`+`<circle cx="14" cy="44" r="9" fill="${on[0]==='1'?INK:'#fff'}" stroke="${INK}" stroke-width="2"/>`+tx(14,62,'T',10,INK);
  for(let i=1;i<8;i++){const y=44+i*28+(i>3?10:0);s+=`<circle cx="45" cy="${y}" r="9" fill="${on[i]==='1'?INK:on[i]==='h'?'url(#h'+u+')':'#fff'}" stroke="${INK}" stroke-width="2"/>`}return `<defs><linearGradient id="h${u}"><stop offset=".5" stop-color="${INK}"/><stop offset=".5" stop-color="#fff"/></linearGradient></defs>`+s+tx(45,292,q.name,14,INK,{w:700})},'soprano recorder holes b a g',{params:[TXT('name','Note','G'),TXT('h','Holes (thumb then top to bottom, 1 = covered)','11110000')]});
const ICON=(id,name,svg,tags,w=140,h=140,col='#8e3b2e')=>part(id,name,'Keyboard & instruments',w,h,col,svg,tags);
ICON('guitar','Guitar',(c,d,l)=>`<path d="M60 80C30 80 18 104 26 126C34 148 60 150 70 140C80 150 106 148 114 126C122 104 110 80 80 80C88 64 86 54 70 54C54 54 52 64 60 80Z" transform="translate(0 -14)" fill="${c}" stroke="${d}" stroke-width="3"/><circle cx="70" cy="104" r="11" fill="${d}"/><rect x="65" y="6" width="10" height="70" fill="${d}"/><rect x="60" y="0" width="20" height="14" rx="3" fill="${d}"/>`,'acoustic strings');
ICON('drum','Drum',(c,d,l)=>`<ellipse cx="70" cy="50" rx="54" ry="16" fill="${l}" stroke="${d}" stroke-width="3"/><path d="M16 50V100C16 110 40 118 70 118S124 110 124 100V50" fill="${c}" stroke="${d}" stroke-width="3"/><path d="M16 50L44 116M60 66L70 118M124 50L96 116M80 66L70 118" stroke="#f3e3c3" stroke-width="2.5"/><path d="M34 20L64 44M110 18L80 44" stroke="${d}" stroke-width="5" stroke-linecap="round"/>`,'percussion snare',140,130,'#d64545');
ICON('tuningfork','Tuning fork',(c,d)=>`<path d="M52 10V70C52 84 88 84 88 70V10" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/><path d="M70 80V136" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`,'pitch a 440',140,140,'#7a7f8c');
ICON('metro','Metronome',(c,d,l)=>`<path d="M44 130L60 14H80L96 130Z" fill="${c}" stroke="${d}" stroke-width="3"/><path d="M70 104L96 30" stroke="#f3e3c3" stroke-width="4" stroke-linecap="round"/><rect x="86" y="44" width="12" height="10" fill="#f3e3c3" transform="rotate(20 92 49)"/>`,'tempo beat',140,140,'#8e3b2e');
ICON('headphones','Headphones',(c,d)=>`<path d="M24 90V70C24 40 44 20 70 20S116 40 116 70V90" fill="none" stroke="${c}" stroke-width="10"/><rect x="14" y="80" width="24" height="44" rx="8" fill="${c}"/><rect x="102" y="80" width="24" height="44" rx="8" fill="${c}"/>`,'listen',140,140,'#15233f');
ICON('mic','Microphone',(c,d,l)=>`<rect x="52" y="12" width="36" height="64" rx="18" fill="${c}"/><path d="M38 64C38 96 102 96 102 64M70 92V124M50 126H90" fill="none" stroke="${d}" stroke-width="6" stroke-linecap="round"/>`,'sing voice choir',140,140,'#2f6fdb');
ICON('trumpet','Trumpet',(c,d,l)=>`<path d="M10 60H100L132 38V102L100 80H10Z" fill="${c}" stroke="${d}" stroke-width="3"/><rect x="40" y="40" width="8" height="22" fill="${d}"/><rect x="56" y="40" width="8" height="22" fill="${d}"/><rect x="72" y="40" width="8" height="22" fill="${d}"/><path d="M30 80C30 104 90 104 90 80" fill="none" stroke="${d}" stroke-width="5"/>`,'brass band',140,130,'#e0b34a');
ICON('violin','Violin',(c,d,l)=>`<path d="M70 40C50 40 46 58 54 70C42 76 40 104 54 116C62 124 78 124 86 116C100 104 98 76 86 70C94 58 90 40 70 40Z" fill="${c}" stroke="${d}" stroke-width="3"/><rect x="66" y="2" width="8" height="70" fill="${d}"/><path d="M62 92c3 -6 3 -10 0 -14M78 92c-3 -6 -3 -10 0 -14" stroke="${d}" stroke-width="2.5" fill="none"/><rect x="62" y="98" width="16" height="4" fill="${d}"/>`,'strings orchestra viola cello',140,130,'#a8572d');

/* ====================== THEORY ====================== */
part('scaleladder','Scale degree ladder','Theory',140,330,'#2f6fdb',(c,d,l,u,q)=>{const sol=['do','re','mi','fa','sol','la','ti','do'],deg=['1','2','3','4','5','6','7','8'],nm=['tonic','supertonic','mediant','subdominant','dominant','submediant','leading tone','tonic'];let s='';for(let i=0;i<8;i++){const y=300-i*40;s+=`<rect x="10" y="${y-17}" width="120" height="34" rx="6" fill="${i===0||i===7?c:shade(c,.8)}" stroke="${INK}" stroke-width="1.5"/>`+tx(70,y,q.mode==='sol'?sol[i]:q.mode==='num'?deg[i]:nm[i],q.mode==='name'?13:18,i===0||i===7?'#fff':INK,{w:700})}return s},'solfege degrees tonic dominant',{params:[SEL('mode','Show','sol',[['sol','Solfège'],['num','Numbers'],['name','Degree names']])]});
part('chordchart','Roman numeral chart','Theory',520,120,'#9b7fd1',(c,d,l,u,q)=>{const R=q.mode==='minor'?['i','ii°','III','iv','v','VI','VII']:['I','ii','iii','IV','V','vi','vii°'];const tq=q.mode==='minor'?['minor','dim','Major','minor','minor','Major','Major']:['Major','minor','minor','Major','Major','minor','dim'];let s='';R.forEach((r,i)=>{const x=10+i*72;s+=`<rect x="${x}" y="10" width="66" height="96" rx="8" fill="${/^[IV]/.test(r)?shade(c,.55):'#fff'}" stroke="${INK}" stroke-width="2"/>`+tx(x+33,46,r,26,INK,{w:700,ff:SERIF})+tx(x+33,84,tq[i],12,INK,{w:600})});return s},'diatonic chords functions',{params:[SEL('mode','Key','major',[['major','Major key'],['minor','Minor key']])]});
part('stepchart','Half and whole steps','Theory',420,110,'#2e9d5b',(c,d,l,u,q)=>{const p=q.mode==='minor'?['W','H','W','W','H','W','W']:['W','W','H','W','W','W','H'];let s='',x=20;p.forEach((k,i)=>{const w=k==='W'?64:40;s+=`<rect x="${x}" y="30" width="${w-6}" height="46" rx="8" fill="${k==='W'?shade(c,.55):'#fff'}" stroke="${INK}" stroke-width="2"/>`+tx(x+(w-6)/2,53,k,22,INK,{w:700});x+=w});return s+tx(210,96,q.mode==='minor'?'Natural minor: W H W W H W W':'Major scale: W W H W W W H',13,INK,{w:600})},'major scale pattern intervals',{params:[SEL('mode','Scale','major',[['major','Major'],['minor','Natural minor']])]});
};
