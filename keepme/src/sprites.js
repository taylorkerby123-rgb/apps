/* KeepMe creature sprites. LCD palette keys: K ink, D dark, N mid, L light, W glass-white, . clear.
   Each species: body rows (20x20), eye anchors (3x3 glyph top-left), mouth anchor, hat anchor (x center, y top of head). */
(function(g){
"use strict";
const SPRITES = {
otter: { body: ["........................", "........................", "....KKK..........KKK....", "...KDLDKKKKKKKKKKDLDK...", "..KNNNNNNNNNNNNNNNNNNK..", ".KNNNNNNNNNNNNNNNNNNNNK.", ".KDNNNNNNNNNNNNNNNNNNDK.", ".KDNNNNNNNNNNNNNNNNNNDK.", ".KDNNNNNNNNNNNNNNNNNNDK.", ".KDNNLLLLLLLLLLLLLLNNDK.", ".KNNLLLLLLKKKKLLLLLLNNK.", ".KNLLDLDLLLKKLLLDLDLLNK.", "..KNLLLLLLLLLLLLLLLLNK..", "..KDNNLLLLLLLLLLLLNNDK..", "...KKNNNNNNNNNNNNNNKK...", "...KNNDNLLLLLLLLNDNNK...", "..KNNDKNLLKKKKLLNKDNKK..", "..KNNDKDNKWLWLKNDKDNKNK.", "..KNNNDKNKLWLWKNKDNNKNNK", "..KDNNNNLLKKKKLLNNNNKDNK", "..KDNNNNNLLLLLLNNNNNDKDK", "...KDDNNNNNNNNNNNNDDKK..", "....KKKKKKKKKKKKKKKK....", "........................"], eyes:[[6,6],[15,6]], mouth:[10,12], hat:[11.5,3] },
frog: { body: ["..KKKKK..........KKKKK..", ".KWWWWWK........KWWWWWK.", ".KWWWWWWK......KWWWWWWK.", "KLWWWWWWKKKKKKKKWWWWWWLK", "KLWWWWWLLLLLLLLLLWWWWWLK", "KLLWWWLLLLLLLLLLLLWWWLLK", "KLLLLLLLLLLLLLLLLLLLLLLK", "KLLDLLLLLLLLLLLLLLLLDLLK", "KLDDLLLLLLLLLLLLLLLLDDLK", "KLLNLLLLLLLLLLLLLLLLNLLK", "KNKKLLLLLLLLLLLLLLLLKKNK", ".KNNKKKKKKKKKKKKKKKKNNK.", ".KLNNNNNNNNNNNNNNNNNNLK.", "..KLLWWWWWWWWWWWWWWLLK..", ".KLLWWWWWWWWWWWWWWWWLLK.", "KLLLWWWWWWWWWWWWWWWWLLLK", "KLDLWWWWWWWWWWWWWWWWLDLK", "KLDLLWWWWWWWWWWWWWWLLDLK", "KLLLLLWWWWWWWWWWWWLLLLLK", ".KLLLLLLLLLLLLLLLLLLLLK.", "KLLLKKLLLLLLLLLLLLKKLLLK", "KWWWWKKKKKKKKKKKKKKWWWWK", ".KKKK..............KKKK.", "........................"], eyes:[[3,2],[18,2]], mouth:null, hat:[11.5,3] },
flamingo: { body: ["......KKKK..............", ".....KLLLLK.............", "....KLLWLLLK............", "....KLLLLLLKKKK.........", "....KLLLLLLWWWWK........", ".....KLLLLKWWWKKK.......", "......KLLLKKKK.KK.......", "......KLLLK.............", ".....KLLLK..............", "....KLLLK...............", "....KLLLK...............", "....KLLLLK..............", ".....KLLLLKKKKKKKK......", "....KLLLLLLLLLLLLLKKK...", "...KLLLLLDDDDDDDLLLLLK..", "...KLLLDDDDNDDDDDLLLLLKK", "....KLLLDDDDNDDDDLLLLKK.", ".....KLLLLDDDDDLLLLLK...", "......KKLLLLLLLLLKKK....", "..........KK............", "..........KK..KKK.......", "..........KK.KK.K.......", "..........KK............", ".........KKKK..........."], eyes:[[7,2]], mouth:null, hat:[7.5,0] },
hummingbird: { body: ["........................", "..KK....................", ".KNNK...................", ".KNLNK..................", "..KNLNK......KKKKKK.....", "..KNLLNK....KDDDDDDK....", "...KNLLNK..KDDDDDDDDK...", "...KNLLLNKKDDDDDDDDDDK..", "....KNLLLNKDDDDDDDDDDK..", "....KNNLLNKDDDDDDDDDDKKK", ".....KNNNKDDDDDDDWWWK...", ".....KKKKDDDDDDDWWWWK...", "........KDDDDDDWWWWK....", ".......KDDDDDDLLLLK.....", "......KDDDDDDLLLLK......", ".....KDDDDDDLLLLK.......", "....KDDDDDDDLLLK........", "...KDDKDDDDDDKK.........", "..KDDK.KKKKKK...........", ".KDDK....K.K............", "KDDK.....K.K............", "KKK.....................", "........................", "........................"], eyes:[[15,6]], mouth:null, hat:[16.5,4] }
};
const EGG = [
"......KKKKKK......",
".....KWWWWWWK.....",
"....KWWWWWWWWK....",
"...KWWWWWWWWWWK...",
"...KWWWWWWWWWWK...",
"..KWWWWWWWWWWWWK..",
"..KWWWWWWWWWWWWK..",
"..KWWWWWWWWWWWWK..",
"..KWWWWWWWWWWWWK..",
"..KWWWWWWWWWWWWK..",
"...KWWWWWWWWWWK...",
"....KKWWWWWWKK....",
"......KKKKKK......"];
const EGG_SPOTS = {
  otter:[[5,4],[6,4],[10,6],[11,6],[11,7],[6,9],[7,9]],
  frog:[[6,3],[7,3],[6,4],[7,4],[10,7],[11,7],[10,8],[11,8],[5,9]],
  flamingo:[[5,3],[11,4],[12,4],[7,6],[4,8],[10,8],[11,9],[7,10]],
  hummingbird:[[8,2],[9,3],[7,5],[10,5],[8,8],[11,8],[6,9]]
};

const EYES = {
  open:  ["KKK","KWK","KKK"],
  happy: [".K.","K.K","..."],
  closed:["...","KKK","..."],
  sad:   ["...","KKK","KWK"],
  sick:  ["K.K",".K.","K.K"],
  dizzy: ["KKK","K.K","KKK"]
};
const MOUTHS = {
  smile:["K..K",".KK."],
  flat: ["....","KKKK"],
  open: [".KK.","K..K"],
  frown:[".KK.","K..K"].reverse()
};
// Accessories: pixel rows placed centered on the hat anchor, bottom row sitting on anchor y.
const HATS = {
  none:null,
  gradcap:[
"....KK....",
".KKKKKKKK.",
"KKKKKKKKKK",
"...KKKK..K",
"...KKKK..K"],
  bow:[
"KK....KK",
"KDK..KDK",
"KDDKKDDK",
"KDK..KDK",
"KK....KK"],
  crown:[
"K..K..K",
"KK.K.KK",
"KKKKKKK",
"KWKWKWK"],
  beanie:[
"...KK...",
"..KDDK..",
".KDDDDK.",
"KDDDDDDK",
"KWKWKWKW"],
  flower:[
".KK.",
"KWWK",
"KWWK",
".KK.",
".K.."],
  headphones:[
"..KKKKKKKKKKKK..",
".K............K.",
"K..............K",
"KK............KK",
"KK............KK"],
  shades:null // drawn over eyes
};
const SHADES_ROW = "KKKKKKKKKKKKKK";

const PAL = {K:'#1F2119', D:'#4E5145', N:'#6B6E61', L:'#A3A794', W:'#D3D6C8'};

// Food / item icons (8x8)
const ITEMS = {
  fish:[
"........",
"..KKK..K",
".KLLLKKK",
"KLKLLLLK",
"KLLLLLLK",
".KLLLKKK",
"..KKK..K",
"........"],
  fly:[
".KK..KK.",
"KWWKKWWK",
".KWKKWK.",
"..KKKK..",
".KKKKKK.",
"..KKKK..",
".K....K.",
"........"],
  shrimp:[
"...KKK..",
"..KLLLK.",
".KLLKLLK",
".KLK.KLK",
"KLLK..K.",
"KLK.....",
".KKK....",
"..K.K..."],
  nectar:[
"..KKKK..",
".KWLLWK.",
"KWLLLLWK",
"KLLKKLLK",
"KWLLLLWK",
".KWLLWK.",
"..KKKK..",
"...KK..."],
  heart:[
".KK.KK.",
"KDDKDDK",
"KDDDDDK",
".KDDDK.",
"..KDK..",
"...K..."],
  bubble:[
"..KKKK..",
".K..W.K.",
"K....W.K",
"K......K",
"K......K",
"K......K",
".K....K.",
"..KKKK.."],
  mud:[
"..KK....",
".KDDK.K.",
"KDDDDKDK",
"KDDDDDDK",
".KDDDDK.",
"..KKKK..",
"........",
"........"],
  zzz:[
"KKKK....",
"..K.....",
".K......",
"KKKK.KKK",
"......K.",
".....KKK"],
  note:[
"...KKKK",
"...K..K",
"...K..K",
".KKK.KK",
"KKKKKKK",
".KK..KK"],
  drop:[
"..K..",
".KWK.",
"KWLLK",
"KLLLK",
".KKK."]
};
const FOOD = {otter:'fish', frog:'fly', flamingo:'shrimp', hummingbird:'nectar'};

function drawGrid(ctx, rows, ox, oy, px, pal){
  pal = pal||PAL;
  for(let y=0;y<rows.length;y++){ const r=rows[y]; for(let x=0;x<r.length;x++){ const c=pal[r[x]]; if(!c) continue; ctx.fillStyle=c; ctx.fillRect(Math.round(ox+x*px), Math.round(oy+y*px), px, px);} }
}
function swapShade(rows, shade){
  if(shade!=='dark') return rows;
  const m={N:'D', L:'N', D:'K'}; return rows.map(r=>r.replace(/[NLD]/g, c=>m[c]));
}
function swapLight(rows, shade){
  if(shade!=='light') return rows;
  const m={N:'L', D:'N'}; return rows.map(r=>r.replace(/[ND]/g, c=>m[c]));
}
/* Draw a creature. opts: species, stage ('egg','baby','kid','adult'), mood, mouth, hat, shade, t (anim tick) */
function drawCreature(ctx, opts){
  const W=ctx.canvas.width, H=ctx.canvas.height;
  const sp = SPRITES[opts.species]||SPRITES.otter;
  const stage = opts.stage||'adult';
  const t = opts.t||0;
  if(stage==='egg'){
    const px = Math.max(2, Math.floor(Math.min(W/30, H/24)));
    const wob = (opts.mood==='hatching') ? ((t%2)?px:-px) : ((t%8<4)?0:Math.round(px/2)*((t%16<8)?1:-1));
    const ox=Math.floor((W-18*px)/2)+wob, oy=Math.floor(H-13*px-px*2);
    drawGrid(ctx, EGG, ox, oy, px);
    (EGG_SPOTS[opts.species]||[]).forEach(([x,y])=>{ ctx.fillStyle=PAL.N; ctx.fillRect(ox+x*px, oy+y*px, px, px); });
    return {px, ox, oy, w:18, h:13};
  }
  const scale = {baby:0.55, kid:0.75, adult:1}[stage]||1;
  let px = Math.max(2, Math.floor(Math.min(W/28, H/27)*scale));
  let rows = sp.body;
  rows = swapShade(rows, opts.shade); rows = swapLight(rows, opts.shade);
  const bob = (opts.mood==='sleep'||opts.mood==='fainted') ? 0 : ((t%4<2)?0:px);
  const ox = Math.floor((W-24*px)/2) + (opts.dx||0), oy = Math.floor(H-24*px-px) - bob + (opts.dy||0);
  drawGrid(ctx, rows, ox, oy, px);
  // eyes
  const blink = (t%23===0);
  const em = {happy:'happy', eat:'happy', sleep:'closed', sad:'sad', sick:'sick', fainted:'dizzy', ok:'open', play:'happy', clean:'closed'}[opts.mood] || 'open';
  const glyph = EYES[blink && em==='open' ? 'closed' : em];
  sp.eyes.forEach(([ex,ey])=>{
    // paint eye background from body so glyph '.' shows body color
    for(let y=0;y<3;y++) for(let x=0;x<3;x++){ const g=glyph[y][x]; if(g==='.') continue; ctx.fillStyle=PAL[g]; ctx.fillRect(ox+(ex+x)*px, oy+(ey+y)*px, px, px); }
  });
  if(opts.hat==='shades'){
    const e0=sp.eyes[0], e1=sp.eyes[sp.eyes.length-1];
    const x0=e0[0]-1, x1=e1[0]+3; ctx.fillStyle=PAL.K;
    ctx.fillRect(ox+x0*px, oy+(e0[1])*px, (x1-x0+1)*px, px*2);
    ctx.fillStyle=PAL.W; ctx.fillRect(ox+(e0[0])*px, oy+e0[1]*px, px, px);
  }
  if(sp.mouth){
    const mm = {eat:'open', sad:'frown', sick:'flat', fainted:'flat', sleep:'flat'}[opts.mood]||'smile';
    drawGrid(ctx, MOUTHS[mm], ox+sp.mouth[0]*px, oy+sp.mouth[1]*px, px);
  }
  const hat = HATS[opts.hat];
  if(hat){
    const hw = hat[0].length;
    const hx = ox + Math.round((sp.hat[0]+0.5 - hw/2)*px), hy = oy + (sp.hat[1]-hat.length+1)*px;
    drawGrid(ctx, hat, hx, hy, px);
  }
  return {px, ox, oy, w:24, h:24};
}
function drawItem(ctx, name, x, y, px){ const it=ITEMS[name]; if(it) drawGrid(ctx, it, x, y, px); }

g.SGSprites = {SPRITES, EGG, HATS, ITEMS, FOOD, PAL, drawCreature, drawItem, drawGrid};
})(typeof window!=='undefined'?window:globalThis);
