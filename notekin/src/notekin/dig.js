/* Notekin: Dig-A-Match. One continuous dig. A clue sits up top; its answer is written on one of the note
   cards buried below. The first clue's cards are under the start, and each later clue's cards are buried
   farther to the right, so the ground scrolls sideways as the game goes on. Bones are bonus points and oil
   (every fifth bone is an extra heart). Rocks fall when you dig out the dirt under them, grubs chase you
   through the tunnels (and sometimes through the dirt), and the lamp oil runs down. Space shines the
   lantern: it stuns grubs ahead, and walking into a stunned grub shoos it away. */
(function(){
'use strict';
const COLS=15, ROWS=13, T=32, W=COLS*T, H=ROWS*T;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

/* ---------- pixel sprites (16x16, drawn at 2x) ---------- */
const PAL={k:'#24160C',y:'#E8BC52',Y:'#B98A24',l:'#FFF6C2',b:'#B0743A',B:'#7E4C22',c:'#F4DFB4',e:'#111111',n:'#2A2A2A',r:'#D2643A',w:'#FFFFFF',o:'#F1E6CF',p:'#B65FB4',P:'#8C3F8E',m:'#5A1E4E',g:'#9A9DA6',G:'#6B6E78',L:'#C9CCD3',s:'#F3C4E8'};
const pad=rows=>rows.map(r=>(r+'................').slice(0,16));
const DOG=pad([
'.....kkkkkkk....',
'....kyyyyyyykll.',
'...kyyyyyyyyykll',
'...kYYYYYYYYYk..',
'..kkkkkkkkkkkk..',
'..kBbbbbbbbbk...',
'.kBBbbbbbekcbk..',
'.kBBbbbbbbbcccck',
'.kBBbbbbbbccccnk',
'..kBbbbbbbcccckk',
'...kbbbbbbbbkk..',
'...krrrrrrrrk...',
'..kbbbbbbbbbbk..',
'..kbbkbbbbbkbbk.',
'..kbk.kbbbk.kbk.',
'..kkk..kkk..kkk.']);
const GRUB=pad([
'................',
'................',
'.....kkkkkk.....',
'...kkppppppkk...',
'..kppppppppppk..',
'.kpwwkppppwwkpk.',
'.kpwkkppppwkkpk.',
'.kppppppppppppk.',
'.kpPPppppppPPpk.',
'.kppppmmmmppppk.',
'.kppppppppppppk.',
'..kppppppppppk..',
'...kkppppppkk...',
'..kPk.kkkk.kPk..',
'................',
'................']);
const ROCK=pad([
'................',
'....kkkkkkk.....',
'...kggggggGkk...',
'..kgggLLgggGGk..',
'.kggLLLggggggGk.',
'.kgggLgggggggGk.',
'kgggggggggggggGk',
'kggggggggLgggGGk',
'kgggggggggggggGk',
'kgGggggggggggGGk',
'.kGGggggggGGGGk.',
'..kGGGGGGGGGGk..',
'...kkkkkkkkkk...',
'................',
'................',
'................']);
function sprite(ctx,rows,x,y,opt){ opt=opt||{}; const flip=opt.flip, tint=opt.tint, only=opt.only;
  for(let r=0;r<16;r++) for(let c=0;c<16;c++){ const ch=rows[r][flip?15-c:c]; if(ch==='.') continue; if(only&&!only.includes(ch)) continue;
    ctx.fillStyle=tint&&ch!=='k'&&ch!=='e'&&ch!=='w'?tint:PAL[ch]; ctx.fillRect(x+c*2,y+r*2,2,2); } }

const STRATA=['#C98A4B','#B5753C','#9A5C30','#7A4426'];
const strat=r=>STRATA[Math.min(3,Math.floor((r-1)/3))];
const hash=(a,b)=>{ let h=(a*374761393+b*668265263)^0x5bf03635; h=(h^(h>>>13))*1274126177; return ((h^(h>>>16))>>>0)/4294967296; };

const BONE=pad([
'................',
'................',
'................',
'.kk..........kk.',
'kook........kook',
'koookkkkkkkkkook',
'.kooooooooooook.',
'.kooooooooooook.',
'koookkkkkkkkkook',
'kook........kook',
'.kk..........kk.',
'................',
'................',
'................',
'................',
'................']);
const CW=4, CH=2;               // a buried note card is 4 tiles wide and 2 tiles tall
const ZONE=12;                  // each new clue's answers are spread across the next 12 columns

function start(stageEl,deck,cards,api){
  /* the longer side is the clue up top; the shorter side is written on the buried cards */
  const avg=k=>cards.reduce((s,c)=>s+String(c[k]).length,0)/cards.length;
  const topK=avg('def')>=avg('term')?'def':'term', buryK=topK==='def'?'term':'def';
  const queue=cards.slice().sort((a,b)=>(a.box||0)-(b.box||0)||Math.random()-.5).slice(0,Math.min(12,cards.length));
  const DPR=2;
  stageEl.innerHTML=`<div class="digwrap digfs" data-dw role="dialog" aria-label="Dig-A-Match">
    <div class="digtop"><div class="digcard nc ruled"><div class="hd"><small>Dig up the match</small></div><div class="ln" data-prompt></div></div>
      <div class="dighud"><a class="digx" href="#/deck/${deck.id}" aria-label="Quit the game">✕ QUIT</a><div>SCORE <span data-score>0</span></div><div class="hearts" data-hearts></div><div>LAMP OIL</div><div class="lamp"><i data-oil></i></div><div>BONES <span data-bones>0</span> &nbsp; CARD <span data-round></span></div></div></div>
    <div class="digstage"><canvas class="digcv" width="${W*DPR}" height="${H*DPR}" data-cv></canvas></div>
    <div class="digpad"><div class="dp"><span></span><button data-d="0,-1" aria-label="Up">▲</button><span></span><button data-d="-1,0" aria-label="Left">◀</button><span></span><button data-d="1,0" aria-label="Right">▶</button><span></span><button data-d="0,1" aria-label="Down">▼</button><span></span></div><button class="lan" data-lan>LAMP</button></div>
    <div class="digover" data-over></div></div>`;
  const $=s=>stageEl.querySelector(s);
  const cv=$('[data-cv]'), ctx=cv.getContext('2d'); ctx.setTransform(DPR,0,0,DPR,0,0); ctx.imageSmoothingEnabled=false;
  const over=$('[data-over]');

  /* world state: tiles grow to the right as the game goes on */
  let camV=0, tiles=[], WW=0, decorated=0, notes=[], rocks=[], grubs=[], bones=[], player=null, camX=0, checkpoint={c:7,r:0};
  let round=-1, lives=3, score=0, oil=1, oilMax=45, found=0, boneCount=0, missed=[], wrongThis=false, zone=[0,ZONE];
  let state='intro', raf=0, last=0, paused=false, flash=null, beam=0, beamCd=0, deathT=0, betweenT=0;
  const held=[]; let lanternQueued=false;

  /* ---------- world building ---------- */
  const inb=(c,r)=>c>=0&&c<WW&&r>=0&&r<ROWS;
  function extend(to){ while(WW<to){ for(let r=0;r<ROWS;r++){ (tiles[r]=tiles[r]||[])[WW]=r===0?0:1; } WW++; } }
  function decorate(c0,c1){
    // rocks and bones scattered through new ground
    for(let c=c0;c<c1;c++){
      if(c<2) continue;
      if(Math.random()<.2){ const r=rnd(2,ROWS-3); if(!(Math.abs(c-7)<=1&&c<9&&r<=4)&&!rocks.some(o=>Math.abs(o.c-c)<=1&&Math.abs(o.r-r)<=1)) rocks.push({c,r,y:r,state:'still',t:0}); }
      if(Math.random()<.24){ const r=rnd(2,ROWS-1); if(!rocks.some(o=>o.c===c&&o.r===r)) bones.push({c,r,gold:Math.random()<.12,got:false}); }
    }
  }
  const inNote=(h,c,r)=>c>=h.c&&c<h.c+CW&&r>=h.r&&r<h.r+CH;
  function clearAround(h){
    rocks=rocks.filter(o=>o.state!=='still'||!(o.c>=h.c-1&&o.c<=h.c+CW&&o.r>=h.r-3&&o.r<=h.r+CH));
    bones=bones.filter(b=>b.got||!inNote(h,b.c,b.r));
  }
  function addGrub(c0,c1,rMin){
    for(let t=0;t<60;t++){ const c=rnd(c0,c1-3), r=rnd(rMin,ROWS-1);
      if(notes.some(h=>h.r-1<=r&&r<=h.r+CH&&c+3>=h.c-1&&c<=h.c+CW)) continue;
      if(rocks.some(o=>o.r>=r-1&&o.r<=r&&o.c>=c-1&&o.c<=c+3)) continue;
      if(grubs.some(g=>g.state!=='pop'&&Math.abs(g.home.r-r)<=1&&Math.abs(g.home.c-c)<=4)) continue;
      if(player&&Math.abs(player.c-(c+1))<5&&Math.abs(player.r-r)<4) continue;
      for(let i=0;i<3;i++) tiles[r][c+i]=0; bones=bones.filter(b=>!(b.r===r&&b.c>=c&&b.c<c+3)); grubs.push(mkGrub(c+1,r)); return; }
  }
  function mkGrub(c,r){ return {c,r,fx:c,fy:r,moving:false,tc:c,tr:r,t:0,dir:{dx:1,dy:0},state:'walk',stun:0,ghostT:7+Math.random()*7,ghostSteps:0,home:{c,r},pop:0}; }

  function startRound(){
    const card=queue[round];
    const others=shuffle(cards.filter(c=>c!==card&&String(c[buryK]).trim().toLowerCase()!==String(card[buryK]).trim().toLowerCase()));
    const opts=[card]; for(const o of others){ if(opts.length>=Math.min(4,cards.length)) break; if(!opts.some(x=>String(x[buryK]).trim().toLowerCase()===String(o[buryK]).trim().toLowerCase())) opts.push(o); }
    // where this card's answers go: right under the start for the first card, then off to the right
    const z0=round===0?1:Math.max(zone[1]-7,(player?player.c:7)+1);
    zone=[z0,z0+ZONE]; extend(zone[1]+COLS+2);
    if(decorated<WW){ decorate(decorated,WW); decorated=WW; }
    notes=notes.filter(h=>h.opened&&h.fade>0);       // older answers are cleared away
    const rMin=round===0?5:3;
    shuffle(opts).forEach(c=>{
      for(let t=0;t<200;t++){ const col=rnd(zone[0]+(round===0?0:1),zone[1]-CW), row=rnd(rMin,ROWS-CH);
        const h={c:col,r:row};
        if(notes.some(o=>!o.opened&&col<o.c+CW+1&&col+CW+1>o.c&&row<o.r+CH+1&&row+CH+1>o.r)) continue;
        if(player&&player.c>=col-1&&player.c<=col+CW&&player.r>=row-1&&player.r<=row+CH) continue;
        let open=0; for(let r=row;r<row+CH;r++) for(let x=col;x<col+CW;x++) if(tiles[r][x]===0) open++; if(open>1) continue;
        if(round===0&&col<=7&&col+CW>7&&row<6) continue;
        notes.push(Object.assign(h,{card:c,right:c===card,cracked:false,opened:false,fade:1})); clearAround(h); return; }
    });
    const nG=round===0?1:Math.min(4,1+Math.floor(round/2));
    grubs=grubs.filter(g=>g.state!=='pop'&&g.fx>camX-6);
    for(let i=grubs.filter(g=>g.fx>=zone[0]).length;i<nG;i++) addGrub(zone[0],zone[1],round===0?6:3);
    oilMax=Math.max(32,52-round*1.5); oil=1; wrongThis=false;
    if(player) checkpoint={c:player.c,r:player.r};
    $('[data-prompt]').textContent=card[topK];
    $('[data-round]').textContent=(round+1)+'/'+queue.length;
    hud();
  }
  function spawnPlayer(at){ const a=at||{c:7,r:0}; player={c:a.c,r:a.r,fx:a.c,fy:a.r,moving:false,tc:a.c,tr:a.r,t:0,face:1,fd:{dx:0,dy:1},speed:5,dead:false}; }
  function resetGrubs(){ grubs.forEach(g=>{ if(g.state==='pop') return; Object.assign(g,mkGrub(g.home.c,g.home.r)); tiles[g.home.r][g.home.c]=0; }); }

  /* ---------- helpers ---------- */
  const rockAt=(c,r)=>rocks.find(k=>k.state!=='gone'&&k.c===c&&Math.round(k.y)===r);
  const open=(c,r)=>inb(c,r)&&tiles[r][c]===0&&!rockAt(c,r);
  function dug(c,r){ tiles[r][c]=0; const k=rocks.find(o=>o.state==='still'&&o.c===c&&o.r===r-1); if(k){ k.state='wobble'; k.t=0.65; } }
  function hud(){ if(state==='over'||!cv.isConnected) return; $('[data-score]').textContent=score.toLocaleString(); $('[data-hearts]').textContent='♥'.repeat(Math.max(0,lives))+'♡'.repeat(Math.max(0,3-lives)); $('[data-oil]').style.width=Math.max(0,oil*100)+'%'; $('[data-bones]').textContent=boneCount; api.status(`Card ${Math.min(round+1,queue.length)}/${queue.length} · ${score.toLocaleString()} pts`); }

  /* ---------- update ---------- */
  /* the dog moves tile to tile; time left over at the end of one step carries into the next,
     so holding a direction gives one smooth glide with no stop at each tile */
  function startMove(){
    const p=player, d=held[held.length-1]; if(!d) return false; p.fd=d; if(d.dx) p.face=d.dx;
    const nc=p.c+d.dx, nr=p.r+d.dy; if(nc<0||nr<0||nr>=ROWS) return false; if(nc>=WW) extend(nc+COLS); if(rockAt(nc,nr)) return false;
    const dirt=tiles[nr][nc]===1; if(dirt) dug(nc,nr); p.moving=true; p.tc=nc; p.tr=nr; p.t=0; p.speed=dirt?3.6:5.4; return true;
  }
  function stepPlayer(dt){
    const p=player; if(p.dead) return;
    let left=dt;
    for(let guard=0;guard<3&&left>0;guard++){
      if(!p.moving&&!startMove()) break;
      const need=(1-p.t)/p.speed;
      if(left<need){ p.t+=p.speed*left; left=0; p.fx=p.c+(p.tc-p.c)*p.t; p.fy=p.r+(p.tr-p.r)*p.t; break; }
      left-=need; p.c=p.tc; p.r=p.tr; p.fx=p.c; p.fy=p.r; p.moving=false; p.t=0; arrive();
      if(p.dead||state!=='play') break;
    }
  }
  function arrive(){
    const b=bones.find(x=>!x.got&&x.c===player.c&&x.r===player.r);
    if(b){ b.got=true; b.pop=.6; boneCount++; const pts=b.gold?250:50; score+=pts; oil=Math.min(1,oil+(b.gold?.35:.12));
      if(boneCount%5===0&&lives<5){ lives++; flash={k:'good',t:1.2,text:'GOOD DOG! EXTRA HEART'}; } else flash={k:'good',t:.8,text:(b.gold?'GOLDEN BONE +':'BONE +')+pts}; hud(); }
    const h=notes.find(x=>!x.opened&&!x.cracked&&inNote(x,player.c,player.r)); if(!h) return;
    for(let r=h.r;r<h.r+CH;r++) for(let c=h.c;c<h.c+CW;c++) tiles[r][c]=0;
    if(h.right){ h.opened=true; const pts=100+h.r*10+Math.round(oil*oilMax*4); score+=pts; found++; api.grade(h.card,!wrongThis); if(wrongThis&&!missed.includes(h.card)) missed.push(h.card);
      flash={k:'good',t:1.1,text:'FOUND IT! +'+pts}; hud(); state='between'; betweenT=1.1; }
    else { h.cracked=true; lives--; wrongThis=true; flash={k:'bad',t:1,text:'NOT THAT ONE'}; hud(); if(lives<=0){ state='between'; betweenT=.9; } }
  }
  function stepRocks(dt){
    rocks.forEach(k=>{
      if(k.state==='wobble'){ k.t-=dt; if(k.t<=0){ k.state='fall'; tiles[k.r][k.c]=0; } }
      else if(k.state==='fall'){ k.y+=7.5*dt; const below=Math.floor(k.y)+1;
        const hitsNote=notes.some(h=>!h.opened&&!h.cracked&&inNote(h,k.c,below));
        if(!inb(k.c,below)||tiles[below][k.c]===1||hitsNote||rocks.some(o=>o!==k&&o.state!=='gone'&&o.state!=='fall'&&o.c===k.c&&Math.round(o.y)===below)){ k.y=Math.min(k.y,below-1); k.state='break'; k.t=.45; }
        if(!player.dead&&Math.abs(player.fx-k.c)<.6&&player.fy>k.y-.2&&player.fy-k.y<.75) die('ROCK!');
        grubs.forEach(g=>{ if(g.state!=='pop'&&Math.abs(g.fx-k.c)<.6&&g.fy>k.y-.2&&g.fy-k.y<.75){ g.state='pop'; g.pop=.5; score+=200; flash={k:'good',t:.8,text:'SQUASH +200'}; hud(); } });
      } else if(k.state==='break'){ k.t-=dt; if(k.t<=0) k.state='gone'; }
    });
    rocks=rocks.filter(k=>k.state!=='gone'||k.c>camX-4);
  }
  function grubNeighbors(g){ return [{dx:1,dy:0},{dx:-1,dy:0},{dx:0,dy:1},{dx:0,dy:-1}].filter(d=>open(g.c+d.dx,g.r+d.dy)&&g.r+d.dy>=1&&!notes.some(h=>!h.opened&&!h.cracked&&inNote(h,g.c+d.dx,g.r+d.dy))); }
  function stepGrubs(dt){
    const sp=1.9+Math.min(1.6,round*.12);
    grubs.forEach(g=>{
      if(g.state==='pop'){ g.pop-=dt; return; }
      if(Math.abs(g.fx-player.fx)>COLS) return;          // grubs far off screen wait
      if(g.state==='stun'){ g.stun-=dt; if(g.stun<=0){ const inDirt=tiles[Math.round(g.fy)][Math.round(g.fx)]===1; g.state=inDirt?'ghost':'walk'; if(!inDirt) g.ghostT=7+Math.random()*7; } return; }
      if(!g.moving){
        if(g.state==='walk'){ g.ghostT-=dt; if(g.ghostT<=0&&state==='play'){ g.state='ghost'; g.ghostSteps=0; } }
        let d=null;
        if(g.state==='ghost'){ const dx=Math.sign(player.c-g.c), dy=Math.sign(player.r-g.r); const opts=[]; if(dx) opts.push({dx,dy:0}); if(dy) opts.push({dx:0,dy}); d=opts.length?opts[Math.floor(Math.random()*opts.length)]:null;
          if(d&&(!inb(g.c+d.dx,g.r+d.dy)||g.r+d.dy<1)) d=null;
          if(g.ghostSteps>=2&&tiles[g.r][g.c]===0&&!rockAt(g.c,g.r)){ g.state='walk'; g.ghostT=7+Math.random()*7; d=null; } }
        else { const ns=grubNeighbors(g); const fwd=ns.filter(n=>!(n.dx===-g.dir.dx&&n.dy===-g.dir.dy)); const pool=fwd.length?fwd:ns;
          if(pool.length){ if(Math.random()<.6){ pool.sort((a,b)=>Math.hypot(g.c+a.dx-player.c,g.r+a.dy-player.r)-Math.hypot(g.c+b.dx-player.c,g.r+b.dy-player.r)); d=pool[0]; } else d=pool[Math.floor(Math.random()*pool.length)]; } }
        if(d){ g.dir=d; g.tc=g.c+d.dx; g.tr=g.r+d.dy; g.moving=true; g.t=0; }
      }
      if(g.moving){ g.t+=(g.state==='ghost'?sp*.62:sp)*dt; if(g.t>=1){ g.c=g.tc; g.r=g.tr; g.fx=g.c; g.fy=g.r; g.moving=false; if(g.state==='ghost') g.ghostSteps++; } else { g.fx=g.c+(g.tc-g.c)*g.t; g.fy=g.r+(g.tr-g.r)*g.t; } }
      if(!player.dead&&Math.hypot(g.fx-player.fx,g.fy-player.fy)<.62){
        if(g.state==='stun'){ g.state='pop'; g.pop=.5; score+=100; flash={k:'good',t:.7,text:'SHOO! +100'}; hud(); }
        else if(g.state!=='pop'&&state==='play') die('GOT YOU!');
      }
    });
  }
  function lantern(){
    if(beamCd>0||player.dead) return; beamCd=.7; beam=.25;
    const d=player.fd&&(player.fd.dx||player.fd.dy)?player.fd:{dx:player.face,dy:0}; const cells=[];
    let c=Math.round(player.fx), r=Math.round(player.fy); cells.push([c,r]);
    for(let i=0;i<4;i++){ c+=d.dx; r+=d.dy; if(!open(c,r)) break; cells.push([c,r]); }
    player.beamCells=cells;
    grubs.forEach(g=>{ if(g.state==='pop') return; if(cells.some(([x,y])=>Math.abs(g.fx-x)<.7&&Math.abs(g.fy-y)<.7)){ g.state='stun'; g.stun=3; } });
  }
  function die(why){ if(player.dead||state!=='play') return; player.dead=true; deathT=1.3; lives--; flash={k:'bad',t:1.2,text:why}; hud(); }
  function afterDeath(){
    if(lives<=0) return gameOver();
    let at=checkpoint; if(rockAt(at.c,at.r)||tiles[at.r][at.c]===1) at={c:at.c,r:0};
    spawnPlayer(at); resetGrubs(); held.length=0;
  }
  function timeUp(){
    const card=queue[round]; api.grade(card,false); if(!missed.includes(card)) missed.push(card);
    lives--; hud(); const h=notes.find(x=>x.right&&!x.opened); if(h) h.reveal=true; flash={k:'bad',t:1.5,text:'OUT OF OIL'}; state='between'; betweenT=1.6;
  }
  function nextRound(){ if(state==='over') return; if(lives<=0) return gameOver(); round++; if(round>=queue.length) return gameOver(true); startRound(); state='play'; }
  function gameOver(cleared){
    if(state==='over') return; stop();
    api.done({title:cleared?'Dig-A-Match: every card found':'Dig-A-Match: game over',big:score.toLocaleString(),line:`${found} of ${queue.length} matches found · ${boneCount} bone${boneCount===1?'':'s'} dug up`,score,missed});
  }

  /* ---------- draw ---------- */
  const handFont=n=>`${n}px "Patrick Hand","Segoe Print","Bradley Hand",cursive`;
  function wrap(text,maxW,maxLines,size){
    ctx.font=handFont(size); const words=String(text).split(/\s+/); const lines=[]; let cur='';
    for(const w of words){ const t=cur?cur+' '+w:w; if(ctx.measureText(t).width<=maxW) cur=t; else { if(cur) lines.push(cur); cur=w; } }
    if(cur) lines.push(cur);
    return lines;
  }
  function noteText(h){
    if(h.lines) return h.lines;
    const text=h.card[buryK], maxW=CW*T-16;
    for(const size of [16,14,12.5]){ const ls=wrap(text,maxW,3,size); if(ls.length<=3&&ls.every(l=>ctx.measureText(l).width<=maxW)) return h.lines={ls,size}; }
    const ls=wrap(text,maxW,3,12.5).slice(0,3); ctx.font=handFont(12.5); let l=ls[2]||''; while(l&&ctx.measureText(l+'…').width>maxW) l=l.slice(0,-1); if(ls.length===3) ls[2]=l+'…'; return h.lines={ls,size:12.5};
  }
  function drawNote(h,t){
    const X=h.c*T+OX, Y=h.r*T; if(X>W||X+CW*T<0) return;
    const x=X+3, y=Y+3, w=CW*T-6, hh=CH*T-6; const buried=!h.opened&&!h.cracked;
    ctx.save();
    if(h.opened){ ctx.globalAlpha=Math.max(0,h.fade); ctx.translate(0,-(1-h.fade)*30); }
    if(h.cracked){ ctx.globalAlpha=.55; }
    ctx.translate(x+w/2,y+hh/2); ctx.rotate(((h.c*7+h.r*3)%5-2)*.012); ctx.translate(-(x+w/2),-(y+hh/2));
    ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillRect(x+2,y+3,w,hh);
    ctx.fillStyle=h.reveal&&Math.floor(t*6)%2?'#FFF3B8':'#FFFDF6'; ctx.fillRect(x,y,w,hh);
    ctx.fillStyle='#E27D6C'; ctx.fillRect(x,y+11,w,1.5);
    ctx.fillStyle='#BCD0E8'; for(let ly=y+11+15;ly<y+hh-2;ly+=15) ctx.fillRect(x,ly,w,1);
    const {ls,size}=noteText(h); ctx.font=handFont(size); ctx.fillStyle='#1E2650'; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
    ls.forEach((l,i)=>ctx.fillText(l,x+7,y+11+13+i*15));
    if(buried){ ctx.fillStyle='rgba(120,70,30,.16)'; ctx.fillRect(x,y,w,hh); ctx.fillStyle='rgba(110,60,25,.35)'; ctx.fillRect(x,y+hh-4,w,4); }
    if(h.cracked){ ctx.strokeStyle='#B23B2E'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(x+w/2-12,y+hh/2-12); ctx.lineTo(x+w/2+12,y+hh/2+12); ctx.moveTo(x+w/2+12,y+hh/2-12); ctx.lineTo(x+w/2-12,y+hh/2+12); ctx.stroke(); }
    ctx.restore();
  }
  // positions snap to whole device pixels and the camera offset is snapped once, so every layer moves together
  const snap=v=>Math.round(v*DPR)/DPR; let OX=0;
  function draw(t){
    OX=-snap(camX*T);
    const c0=Math.max(0,Math.floor(camX)), c1=Math.min(WW,Math.ceil(camX+COLS)+1), ox=OX;
    const sky=ctx.createLinearGradient(0,0,0,T); sky.addColorStop(0,'#0E1330'); sky.addColorStop(1,'#232B52'); ctx.fillStyle=sky; ctx.fillRect(0,0,W,T);
    for(let i=0;i<26;i++){ const x=((hash(i,1)*W*1.6-camX*T*.25)%(W*1.6)+W*1.6)%(W*1.6), y=Math.floor(hash(i,2)*(T-8)); if(x>W) continue; ctx.fillStyle=(Math.floor(t*2+i)%5)?'#9AA3D6':'#FFFFFF'; ctx.fillRect(Math.floor(x),y,2,2); }
    for(let r=1;r<ROWS;r++) for(let c=c0;c<c1;c++){ const x=(c*T+ox),y=r*T;
      if(tiles[r][c]===1){ ctx.fillStyle=strat(r); ctx.fillRect(x,y,T+1,T);
        for(let i=0;i<5;i++){ const hx=Math.floor(hash(c*7+i,r*13)*15)*2, hy=Math.floor(hash(c*3,r*5+i)*15)*2; ctx.fillStyle=i%2?'rgba(0,0,0,.14)':'rgba(255,240,200,.14)'; ctx.fillRect(x+hx,y+hy,2+(i%2)*2,2); } }
      else { ctx.fillStyle='#160F0A'; ctx.fillRect(x,y,T+1,T); } }
    ctx.fillStyle='rgba(0,0,0,.35)';
    for(let r=1;r<ROWS;r++) for(let c=c0;c<c1;c++){ if(tiles[r][c]!==0) continue; const x=(c*T+ox),y=r*T;
      if(r>1&&tiles[r-1][c]===1) ctx.fillRect(x,y,T,3); if(r<ROWS-1&&tiles[r+1][c]===1) ctx.fillRect(x,y+T-3,T,3); if(c>0&&tiles[r][c-1]===1) ctx.fillRect(x,y,3,T); if(c<WW-1&&tiles[r][c+1]===1) ctx.fillRect(x+T-3,y,3,T); }
    for(let c=c0;c<c1;c++){ if(tiles[1][c]===1){ const x=(c*T+ox); ctx.fillStyle='#3F8A3A'; ctx.fillRect(x,T,T+1,4); ctx.fillStyle='#5DAE4E'; ctx.fillRect(x+4,T-2,2,2); ctx.fillRect(x+18,T-2,2,2); } }
    // bones
    bones.forEach(b=>{ const x=(b.c*T+ox), y=b.r*T; if(x<-T||x>W) return;
      if(b.got){ if(b.pop>0){ ctx.globalAlpha=Math.max(0,b.pop/.6); sprite(ctx,BONE,x,y-(1-b.pop/.6)*20,{tint:b.gold?'#FFD45E':null}); ctx.globalAlpha=1; } return; }
      ctx.globalAlpha=tiles[b.r][b.c]===1?.7:1; sprite(ctx,BONE,x,y,{tint:b.gold?'#F2C14E':'#F1E6CF'}); ctx.globalAlpha=1; });
    notes.forEach(h=>drawNote(h,t));
    rocks.forEach(k=>{ if(k.state==='gone') return; const x=(k.c*T+ox); if(x<-T||x>W) return; const wob=k.state==='wobble'?Math.round(Math.sin(t*50)*2):0;
      if(k.state==='break'){ ctx.globalAlpha=Math.max(0,k.t/.45); sprite(ctx,ROCK,x+wob,k.y*T+4); ctx.globalAlpha=1; ctx.fillStyle='#6B6E78'; for(let i=0;i<5;i++) ctx.fillRect(x+4+i*6,k.y*T+T-6+((1-k.t/.45)*8),4,4); return; }
      sprite(ctx,ROCK,x+wob,Math.round(k.y*T)); });
    if(beam>0&&player.beamCells){ ctx.fillStyle=`rgba(255,226,120,${.35*beam/.25})`; player.beamCells.forEach(([c,r],i)=>{ if(i) ctx.fillRect((c*T+ox)+2,r*T+2,T-4,T-4); }); }
    grubs.forEach(g=>{ const x=snap(g.fx*T)+ox, y=snap(g.fy*T); if(x<-T||x>W) return;
      if(g.state==='pop'){ if(g.pop>0){ ctx.fillStyle='#F3C4E8'; const s=(0.5-g.pop)*40; for(let i=0;i<8;i++){ const a=i*Math.PI/4; ctx.fillRect(x+14+Math.cos(a)*s,y+14+Math.sin(a)*s,4,4); } } return; }
      const bob=Math.round(Math.sin(t*10+g.home.c)*1);
      if(g.state==='ghost'&&tiles[Math.round(g.fy)][Math.round(g.fx)]===1) sprite(ctx,GRUB,x,y+bob,{only:'wk',flip:g.dir.dx<0});
      else if(g.state==='stun'){ sprite(ctx,GRUB,x,y,{tint:'#D9D2E6',flip:g.dir.dx<0}); ctx.fillStyle='#FFFFFF'; ctx.font='8px "Press Start 2P", monospace'; ctx.textAlign='left'; ctx.fillText('z',x+22,y+4-((t*20)%8)); }
      else sprite(ctx,GRUB,x,y+bob,{flip:g.dir.dx<0}); });
    const p=player; if(p){ const x=snap(p.fx*T)+ox, y=snap(p.fy*T);
      if(p.dead){ if(Math.floor(t*10)%2) sprite(ctx,DOG,x,y,{flip:p.face<0,tint:'#FFFFFF'}); }
      else sprite(ctx,DOG,x,y+(p.moving?Math.round(Math.sin(t*30)):0),{flip:p.face<0}); }
    // lamp light: darker away from the dog, and darker as the oil runs low
    const px=(p?p.fx:7)*T+ox+16, py=(p?p.fy:0)*T+16; const g2=ctx.createRadialGradient(px,py,50,px,py,200+oil*70);
    g2.addColorStop(0,'rgba(5,6,15,0)'); g2.addColorStop(1,`rgba(5,6,15,${.2+.4*(1-oil)})`); ctx.fillStyle=g2; ctx.fillRect(0,T,W,H-T);
    // arrow toward answers that are off screen
    if(state==='play'){ const live=notes.filter(h=>!h.opened&&!h.cracked); const ahead=live.some(h=>(h.c-camX)*T>W-T), behind=live.some(h=>(h.c+CW-camX)*T<T);
      ctx.fillStyle=`rgba(255,224,138,${.6+.4*Math.sin(t*6)})`; ctx.font='14px "Press Start 2P", monospace'; ctx.textBaseline='middle';
      if(ahead){ ctx.textAlign='right'; ctx.fillText('▶',W-6,H/2); } if(behind){ ctx.textAlign='left'; ctx.fillText('◀',6,H/2); } }
    if(flash&&flash.t>0){ ctx.font='13px "Press Start 2P", monospace'; ctx.textAlign='center'; ctx.textBaseline='middle'; const y=H/2-10-(1-Math.min(1,flash.t))*10;
      ctx.fillStyle='rgba(10,13,32,.78)'; const w=ctx.measureText(flash.text).width+28; ctx.fillRect(W/2-w/2,y-18,w,36); ctx.fillStyle=flash.k==='good'?'#FFE08A':'#FF8A7A'; ctx.fillText(flash.text,W/2,y+1); }
    if(paused&&state==='play'){ ctx.fillStyle='rgba(10,13,32,.7)'; ctx.fillRect(0,0,W,H); ctx.fillStyle='#FFE08A'; ctx.font='16px "Press Start 2P", monospace'; ctx.textAlign='center'; ctx.fillText('PAUSED',W/2,H/2-8); ctx.font='8px "Press Start 2P", monospace'; ctx.fillStyle='#B9C0E6'; ctx.fillText('PRESS P OR TAP TO GO ON',W/2,H/2+16); }
  }

  /* ---------- loop ---------- */
  function frame(now){
    if(!cv.isConnected){ stop(); return; } raf=requestAnimationFrame(frame); const dt=Math.min(.05,(now-(last||now))/1000); last=now; const t=now/1000;
    if(!paused){
      if(flash) flash.t-=dt; if(beam>0) beam-=dt; if(beamCd>0) beamCd-=dt;
      bones.forEach(b=>{ if(b.got&&b.pop>0) b.pop-=dt; }); notes.forEach(h=>{ if(h.opened&&h.fade>0) h.fade-=dt*1.1; });
      if(state==='play'){
        if(lanternQueued){ lanternQueued=false; lantern(); }
        if(player.dead){ deathT-=dt; if(deathT<=0) afterDeath(); }
        else { stepPlayer(dt); oil-=dt/oilMax; if(oil<=0){ oil=0; timeUp(); } }
        if(state!=='over'){ stepRocks(dt); stepGrubs(dt); hud(); }
      } else if(state==='between'){ stepRocks(dt); betweenT-=dt; if(betweenT<=0) nextRound(); }
      // camera follows the dog sideways, keeping some room ahead
      // camera follows the dog sideways and leans toward the buried answers so they stay in view
      if(player){ const zc=(zone[0]+zone[1])/2-COLS/2; const target=Math.max(0,Math.min(WW-COLS,Math.max(player.fx-COLS+3,Math.min(player.fx-2,zc))));
        // glide toward the target: eased near it, capped in speed far from it, so a new clue pans over instead of jumping
        const d=target-camX; camV+=((Math.max(-6,Math.min(6,d*2.6)))-camV)*Math.min(1,dt*6); camX+=camV*dt; if(Math.abs(d)<.002&&Math.abs(camV)<.01){ camX=target; camV=0; } }
    }
    if(state!=='over') draw(t);
  }

  /* ---------- input ---------- */
  const DIRS={ArrowUp:{dx:0,dy:-1},ArrowDown:{dx:0,dy:1},ArrowLeft:{dx:-1,dy:0},ArrowRight:{dx:1,dy:0},w:{dx:0,dy:-1},s:{dx:0,dy:1},a:{dx:-1,dy:0},d:{dx:1,dy:0},W:{dx:0,dy:-1},S:{dx:0,dy:1},A:{dx:-1,dy:0},D:{dx:1,dy:0}};
  const press=d=>{ release(d); held.push(d); }, release=d=>{ for(let i=held.length-1;i>=0;i--) if(held[i].dx===d.dx&&held[i].dy===d.dy) held.splice(i,1); };
  const kd=e=>{ if(e.target.matches&&e.target.matches('input,textarea')) return; const d=DIRS[e.key];
    if(d){ e.preventDefault(); if(!e.repeat) press(d); } else if(e.key===' '||e.key==='Enter'){ e.preventDefault(); if(state==='intro') return begin(); if(state==='play') lanternQueued=true; } else if(e.key==='p'||e.key==='P'||e.key==='Escape'){ if(state==='play') paused=!paused; } };
  const ku=e=>{ const d=DIRS[e.key]; if(d) release(d); };
  addEventListener('keydown',kd); addEventListener('keyup',ku);
  const vis=()=>{ if(document.hidden&&state==='play') paused=true; }; document.addEventListener('visibilitychange',vis);
  const blur=()=>held.length=0; addEventListener('blur',blur);
  stageEl.querySelectorAll('[data-d]').forEach(b=>{ const [dx,dy]=b.dataset.d.split(',').map(Number); const d={dx,dy};
    b.addEventListener('pointerdown',e=>{ e.preventDefault(); b.setPointerCapture(e.pointerId); press(d); }); ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>release(d))); });
  $('[data-lan]').addEventListener('pointerdown',e=>{ e.preventDefault(); if(state==='play') lanternQueued=true; });
  let sw=null, swD=null;
  cv.addEventListener('pointerdown',e=>{ if(paused){ paused=false; return; } sw={x:e.clientX,y:e.clientY,t:performance.now()}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove',e=>{ if(!sw) return; const dx=e.clientX-sw.x, dy=e.clientY-sw.y; if(Math.hypot(dx,dy)<18) return; const d=Math.abs(dx)>Math.abs(dy)?{dx:Math.sign(dx),dy:0}:{dx:0,dy:Math.sign(dy)}; if(swD) release(swD); swD=d; press(d); sw.x=e.clientX; sw.y=e.clientY; });
  const swEnd=()=>{ if(sw&&!swD&&performance.now()-sw.t<250&&state==='play') lanternQueued=true; if(swD) release(swD); sw=null; swD=null; };
  cv.addEventListener('pointerup',swEnd); cv.addEventListener('pointercancel',swEnd);

  /* ---------- intro ---------- */
  function begin(){ if(state!=='intro') return; over.hidden=true; state='play'; hud(); }
  const best=api.best?`<p class="keys">BEST ON THIS DECK: ${api.best.toLocaleString()}</p>`:'';
  over.innerHTML=`<h2>DIG-A-MATCH</h2><p>A clue sits up top. The right answer is written on one of the note cards buried below. Dig down to it, then keep tunneling: each new clue's cards are buried farther along.</p>
    <p class="keys">ARROWS OR WASD: DIG &nbsp; SPACE: LANTERN &nbsp; P: PAUSE<br>ON A PHONE: SWIPE TO DIG, TAP TO SHINE</p>
    <p class="small" style="color:#B9C0E6">Dig up bones for bonus points and lamp oil. Every fifth bone earns an extra heart. Digging under a rock makes it fall, and grubs chase you through the tunnels. Shine the lantern to stun a grub, then walk into it to shoo it off. The wrong card costs a heart.</p>${best}
    <button class="btn gold" data-go>Start digging</button><a class="digx" style="align-self:center" href="#/deck/${deck.id}">BACK TO THE DECK</a>`;
  over.querySelector('[data-go]').onclick=begin;
  // build the first stretch of ground so it shows behind the intro
  extend(COLS+2); round=0; spawnPlayer(); tiles[1][7]=0; tiles[2][7]=0; startRound();
  (document.fonts&&document.fonts.load?Promise.all([document.fonts.load('12px "Press Start 2P"'),document.fonts.load('16px "Patrick Hand"')]):Promise.resolve()).catch(()=>{}).then(()=>{ notes.forEach(h=>delete h.lines); raf=requestAnimationFrame(frame); });

  function stop(){ cancelAnimationFrame(raf); raf=0; state='over'; removeEventListener('keydown',kd); removeEventListener('keyup',ku); removeEventListener('blur',blur); document.removeEventListener('visibilitychange',vis); }
  return stop;
}
window.NKDig={start};
})();
