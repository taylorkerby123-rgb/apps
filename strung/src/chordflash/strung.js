/* Strung: orchestra strings (violin, viola, cello, double bass) and "Play your music" intonation practice.
   Loaded after the main Strung (formerly Chord Flash) script and uses its globals:
   INSTRUMENTS, INST, STD_NAMES, NSET, VIEWS, PARENT, store, ikey, show, initAudio, listener, listenMode,
   staffSVG, noteSVG, spellNote, refTone, logDay, $. Storage keys keep the chordflash. prefix so earlier practice carries over. */
(function(){
'use strict';

/* ---------- 1. Orchestra instruments ---------- */
const ORCH = {
  violin: { id:'violin', name:'Violin', open:[55,62,69,76], tuning:'G D A E', clef:'treble', written:0,
    labels:['G','D','A','E'], strNames:['G','D','A','E'], shifts:[0], noChords:true, noTabs:true, fretless:true, family:'upper', defaultSel:[], openSet: () => [], presets: [] },
  viola: { id:'viola', name:'Viola', open:[48,55,62,69], tuning:'C G D A', clef:'alto', written:0,
    labels:['C','G','D','A'], strNames:['C','G','D','A'], shifts:[0], noChords:true, noTabs:true, fretless:true, family:'upper', defaultSel:[], openSet: () => [], presets: [] },
  cello: { id:'cello', name:'Cello', open:[36,43,50,57], tuning:'C G D A', clef:'bass', written:0,
    labels:['C','G','D','A'], strNames:['C','G','D','A'], shifts:[0], noChords:true, noTabs:true, fretless:true, family:'cello', defaultSel:[], openSet: () => [], presets: [] },
  dbass: { id:'dbass', name:'Double Bass', open:[28,33,38,43], tuning:'E A D G', clef:'bass', written:12,
    labels:['E','A','D','G'], strNames:['E','A','D','G'], shifts:[0], noChords:true, noTabs:true, fretless:true, family:'bass', defaultSel:[], openSet: () => [], presets: [] }
};
Object.assign(INSTRUMENTS, ORCH);
Object.assign(STD_NAMES, { violin:['G3','D4','A4','E5'], viola:['C3','G3','D4','A4'], cello:['C2','G2','D3','A3'], dbass:['E1','A1','D2','G2'] });

/* Alto (C) clef, drawn in the same units as the other clef glyphs: 250 = one staff space, y up, 0 = bottom line, 500 = middle line (C4) */
(function(){
  const up = [[0,-30],[95,-30],[95,1030],[0,1030]];
  const bar1 = 'M0 -30H95V1030H0Z', bar2 = 'M130 -30H162V1030H130Z';
  const lobe = 'M162 500C230 540 270 610 285 700C300 790 330 900 430 930C520 955 600 905 610 830C618 770 580 735 535 740C495 745 478 780 492 810C500 828 520 834 536 832C520 880 470 895 430 880C370 858 352 790 340 700C322 590 270 535 162 500Z';
  const mirror = d => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, x, y) => x + ' ' + (1000 - parseFloat(y)));
  GLYPH.alto = bar1 + bar2 + lobe + mirror(lobe);
})();

/* Finger names for fretless strings, by half steps above the open string (first position) */
const FINGERS = {
  upper: ['open','low 1st finger','1st finger','low 2nd finger','high 2nd finger','3rd finger','high 3rd or low 4th finger','4th finger'],
  cello: ['open','1st finger, back extension','1st finger','2nd finger','3rd finger','4th finger','4th finger, forward extension'],
  bass:  ['open','1st finger, half position','1st finger','2nd finger','4th finger','4th finger, 2nd position']
};
window.strungFinger = (inst, semis) => {
  const F = FINGERS[inst.family] || FINGERS.upper;
  if (semis < F.length) return F[semis];
  return semis + ' half steps up (shift)';
};

/* ---------- 2. Play your music: intonation and accuracy ---------- */
const MP = { list: null, title: '', src: '', A: store.get('mp.a4', 440), photo: null, wait: true };
const NAMES_SHARP = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const LET = 'CDEFGAB', NATPC = [0,2,4,5,7,9,11];

// "F#4", "Bb3", "C♮5", "rest" -> {w (written midi), sp}
function parseTok(t){
  const m = String(t).trim().match(/^([A-Ga-g])([#♯b♭n♮x]*)(-?\d)(?:[:/]([a-z0-9.]+))?$/);
  if (!m) return null;
  const L = m[1].toUpperCase(), accs = m[2], oct = +m[3];
  let acc = 0; for (const ch of accs) acc += ch === '#' || ch === '♯' ? 1 : ch === 'x' ? 2 : ch === 'b' || ch === '♭' ? -1 : 0;
  const li = LET.indexOf(L), w = 12*(oct+1) + NATPC[li] + acc;
  return { w, sp: { acc, oct, step: li + 7*oct, name: L + (acc>0?'♯'.repeat(acc):acc<0?'♭'.repeat(-acc):''), full: L + (acc>0?'♯'.repeat(acc):acc<0?'♭'.repeat(-acc):'') + oct }, dur: m[4]||'' };
}
function typedNotes(txt){
  const bad = [], out = [];
  String(txt).split(/[\s,|]+/).filter(Boolean).forEach(t => { if (/^(r|rest|-)$/i.test(t)) return; const n = parseTok(t); if (n) out.push(n); else bad.push(t); });
  return { notes: out, bad };
}
// Scale exercises built from the instrument's own open strings
const MAJOR = [0,2,4,5,7,9,11,12], FLATKEYS = new Set([5,10,3,8,1]);
function scaleNotes(rootW, minor){
  const steps = minor ? [0,2,3,5,7,8,10,12] : MAJOR;
  const pref = FLATKEYS.has(((rootW%12)+12)%12) || minor ? 'flat' : 'sharp';
  const up = steps.map(s => rootW + s);
  const seq = up.concat(up.slice(0,-1).reverse());
  // spell along the scale: one letter per degree
  const L0 = spellNote(rootW, pref);
  return seq.map((w, i) => {
    const deg = i < 8 ? i : 14 - i;
    const li = (LET.indexOf(L0.name[0]) + deg) % 7, octShift = Math.floor((LET.indexOf(L0.name[0]) + deg) / 7);
    const oct = L0.oct + octShift, nat = 12*(oct+1) + NATPC[li], acc = w - nat;
    const name = LET[li] + (acc>0?'♯'.repeat(acc):acc<0?'♭'.repeat(-acc):'');
    return { w, sp: { acc, oct, step: li + 7*oct, name, full: name + oct } };
  });
}
function exercises(){
  const I = INST, out = [];
  // written pitch of each open string
  const ow = I.open.map(o => o + I.written);
  out.push({ id:'open', title:'Open strings, low to high and back', notes: ow.concat(ow.slice(0,-1).reverse()).flatMap(w => [w, w]).map(w => ({ w, sp: spellNote(w, 'sharp') })) });
  ow.slice(0, Math.min(3, ow.length)).forEach(w => {
    const nm = spellNote(w, FLATKEYS.has(w%12) ? 'flat' : 'sharp').name;
    out.push({ id:'maj'+w, title:`${nm} major scale, one octave`, notes: scaleNotes(w, false) });
  });
  const w2 = ow[1] !== undefined ? ow[1] : ow[0];
  out.push({ id:'min'+w2, title:`${spellNote(w2,'flat').name} natural minor scale, one octave`, notes: scaleNotes(w2, true) });
  return out;
}

/* MusicXML (.musicxml, .xml) and compressed MusicXML (.mxl) */
async function loadJSZip(){ if (window.JSZip) return window.JSZip; await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load the .mxl reader. Check the connection, or save as uncompressed MusicXML.')); document.head.appendChild(s); }); return window.JSZip; }
async function readMusicXML(file){
  let xml;
  if (/\.mxl$/i.test(file.name)) {
    const Z = await loadJSZip(), zip = await Z.loadAsync(file);
    let path = null; const cont = zip.file('META-INF/container.xml');
    if (cont) { const m = (await cont.async('string')).match(/full-path="([^"]+)"/); if (m) path = m[1]; }
    if (!path) path = Object.keys(zip.files).find(n => /\.(musicxml|xml)$/i.test(n) && !n.startsWith('META-INF'));
    xml = await zip.file(path).async('string');
  } else xml = await file.text();
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('That file is not MusicXML.');
  const title = (doc.querySelector('work-title') || doc.querySelector('movement-title') || {}).textContent || file.name.replace(/\.[^.]+$/, '');
  const parts = [...doc.querySelectorAll('part')];
  const names = {}; doc.querySelectorAll('score-part').forEach(sp => names[sp.id] = (sp.querySelector('part-name') || {}).textContent || sp.id);
  return { title: title.trim(), parts: parts.map(p => ({ id: p.id, name: names[p.id] || p.id, notes: partNotes(p) })).filter(p => p.notes.length) };
}
function partNotes(part){
  const out = []; let tie = false;
  part.querySelectorAll('note').forEach(n => {
    if (n.querySelector('rest') || n.querySelector('chord') || n.querySelector('grace')) return;
    const p = n.querySelector('pitch'); if (!p) return;
    const L = (p.querySelector('step') || {}).textContent, oct = +((p.querySelector('octave') || {}).textContent), alt = Math.round(+((p.querySelector('alter') || {}).textContent || 0));
    if (!L || isNaN(oct)) return;
    const li = LET.indexOf(L), w = 12*(oct+1) + NATPC[li] + alt;
    const stops = [...n.querySelectorAll('tie')].map(t => t.getAttribute('type'));
    if (tie) { tie = stops.includes('start'); return; } // the held-over half of a tied note is not a new note
    tie = stops.includes('start');
    const name = L + (alt>0?'♯'.repeat(alt):alt<0?'♭'.repeat(-alt):'');
    out.push({ w, sp: { acc: alt, oct, step: li + 7*oct, name, full: name + oct } });
  });
  return out.slice(0, 400);
}

/* ---------- views ---------- */
function setupHTML(){
  const ex = exercises();
  return `
  <div class="card">
    <h2>Play your music</h2>
    <div class="sub2">Bring in a piece or pick an exercise. Strung shows the notes on the staff, listens as you play, and marks each note for accuracy and intonation: how many cents sharp or flat you were.</div>
  </div>
  <div class="card">
    <h2 style="margin-bottom:10px">1. Your music</h2>
    <div class="mpSrc">
      <label class="mpOpt"><b>Scan a page</b><span>Take or choose a photo of your music. It stays on screen while you play.</span><input type="file" accept="image/*" capture="environment" id="mpPhoto" hidden></label>
      <label class="mpOpt"><b>Import a music file</b><span>MusicXML (.musicxml, .xml, .mxl) from MuseScore, Finale, Sibelius, Noteflight, Flat, or a scanning app.</span><input type="file" accept=".musicxml,.xml,.mxl,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml" id="mpFile" hidden></label>
      <button class="mpOpt" id="mpTypeBtn"><b>Type the notes</b><span>Note names with octaves, like D4 E4 F#4 G4 A4.</span></button>
    </div>
    <div id="mpPhotoBox" class="hidden" style="margin-top:12px"><img id="mpPhotoImg" alt="Your music" style="width:100%;border-radius:12px;border:1px solid var(--line)"><div class="sub2" style="margin-top:8px">Strung cannot read printed notes from a photo yet. To be scored, add the notes: import the piece as MusicXML (most scanning apps, such as MuseScore's PDF import or PlayScore, can save one), type the notes, or pick an exercise. The photo stays above the staff while you play.</div></div>
    <div id="mpTypeBox" class="hidden" style="margin-top:12px"><textarea id="mpTyped" rows="3" style="width:100%;background:var(--panel2);color:inherit;border:1px solid var(--line);border-radius:12px;padding:10px;font:16px/1.5 inherit" placeholder="D4 E4 F#4 G4 A4 B4 C#5 D5"></textarea><div class="sub2" id="mpTypedMsg">Use # or b for sharps and flats. Middle C is C4.</div><button class="btn small" id="mpTypedGo" style="margin-top:8px">Use these notes</button></div>
    <div id="mpParts" class="hidden" style="margin-top:12px"></div>
  </div>
  <div class="card">
    <h2 style="margin-bottom:10px">2. Or warm up with an exercise</h2>
    <div class="row" style="display:flex;flex-wrap:wrap;gap:8px" id="mpEx">${ex.map(e => `<button class="chip" data-ex="${e.id}">${e.title}</button>`).join('')}</div>
  </div>
  <div class="card">
    <h2 style="margin-bottom:10px">3. Settings</h2>
    <div class="settings">
      <div class="setting"><label>Tuning note</label><div class="seg" id="mpA">${[440,441,442,443].map(a => `<button data-a="${a}" class="${MP.A === a ? 'on' : ''}">A = ${a}</button>`).join('')}</div></div>
      <div class="setting"><label>In tune means within</label><div class="seg" id="mpTol">${[[10,'10 cents'],[15,'15 cents'],[20,'20 cents']].map(([v,l]) => `<button data-t="${v}" class="${(store.get('mp.tol',10)) === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    </div>
  </div>
  <div class="card" id="mpReady"></div>`;
}
window.mpRenderSetup = function(){
  const box = $('music'); if (!box) return;
  box.innerHTML = setupHTML();
  const ex = exercises();
  box.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { const e = ex.find(x => x.id === b.dataset.ex); setList(e.notes, e.title, 'exercise'); });
  $('mpPhoto').onchange = ev => { const f = ev.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { MP.photo = r.result; $('mpPhotoImg').src = r.result; $('mpPhotoBox').classList.remove('hidden'); }; r.readAsDataURL(f); };
  $('mpFile').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    try {
      const d = await readMusicXML(f);
      if (!d.parts.length) throw new Error('No notes found in that file.');
      if (d.parts.length === 1) return setList(d.parts[0].notes, d.title, 'musicxml');
      $('mpParts').classList.remove('hidden');
      $('mpParts').innerHTML = `<div class="sub2" style="margin-bottom:8px">This piece has ${d.parts.length} parts. Pick yours:</div><div style="display:flex;flex-wrap:wrap;gap:8px">${d.parts.map((p, i) => `<button class="chip" data-p="${i}">${p.name} (${p.notes.length} notes)</button>`).join('')}</div>`;
      $('mpParts').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = d.parts[+b.dataset.p]; setList(p.notes, d.title + ' · ' + p.name, 'musicxml'); });
    } catch (e) { mpMsg(e.message || 'That file could not be read.'); }
  };
  $('mpTypeBtn').onclick = () => $('mpTypeBox').classList.toggle('hidden');
  $('mpTypedGo').onclick = () => { const r = typedNotes($('mpTyped').value); if (r.bad.length) { $('mpTypedMsg').textContent = 'Not understood: ' + r.bad.slice(0,5).join(' ') + '. Write notes like F#4 or Bb3.'; return; } if (!r.notes.length) { $('mpTypedMsg').textContent = 'Type at least one note.'; return; } setList(r.notes, 'My notes', 'typed'); };
  $('mpA').querySelectorAll('[data-a]').forEach(b => b.onclick = () => { MP.A = +b.dataset.a; store.set('mp.a4', MP.A); $('mpA').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
  $('mpTol').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { store.set('mp.tol', +b.dataset.t); $('mpTol').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
  renderReady();
};
function mpMsg(t){ const r = $('mpReady'); if (r) r.innerHTML = `<div class="status bad" style="text-align:center">${t}</div>`; }
function setList(notes, title, src){
  // sounding pitch = written pitch minus the instrument's transposition (double bass sounds an octave lower than written)
  MP.list = notes.map(n => ({ ...n, m: n.w - INST.written })); MP.title = title; MP.src = src;
  const lo = Math.min(...INST.open), hi = Math.max(...INST.open) + 24;
  MP.out = MP.list.filter(n => n.m < lo || n.m > hi).length;
  renderReady(); $('mpReady').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function renderReady(){
  const r = $('mpReady'); if (!r) return;
  if (!MP.list) { r.innerHTML = '<div class="sub2" style="text-align:center">Pick an exercise or bring in your music to begin.</div>'; return; }
  const prev = MP.list.slice(0, 6).map((n, i) => ({ sp: n.sp, x: 70 + i * 48, col: '#f3ebe2', label: n.sp.name, lc: STAFF_COL }));
  r.innerHTML = `<h2 style="margin-bottom:6px">${esc(MP.title)}</h2><div class="sub2">${MP.list.length} notes${MP.out ? ` · ${MP.out} may be out of range for ${INST.name.toLowerCase()}` : ''}</div>
    <div class="staffBox" style="margin-top:10px">${staffSVG(prev, 'First notes')}</div>
    <div class="actions" style="margin-top:12px"><button class="btn primary" id="mpGo">Start playing</button></div>`;
  $('mpGo').onclick = mpStart;
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let mp = null;
async function mpStart(){
  if (!MP.list || !MP.list.length) return;
  if (!(await initAudio())) return;
  const tol = store.get('mp.tol', 10);
  mp = { i: 0, res: [], tol, start: performance.now(), cur: null, hist: [], last: null };
  $('mpPhotoPlay').innerHTML = MP.photo ? `<img src="${MP.photo}" alt="Your music" style="width:100%;max-height:42vh;object-fit:contain;border-radius:12px;border:1px solid var(--line);background:#fff">` : '';
  $('mpTitle').textContent = MP.title;
  show('musicplay'); listenMode = 'music'; listener = mpFrame;
  mpNext();
}
function mpNext(){
  if (mp.i >= MP.list.length) return mpEnd();
  const n = MP.list[mp.i];
  // the last note may still be sounding: ignore that pitch until the sound stops, a new bow or pluck starts, or the pitch changes
  mp.cur = { ...n, at: performance.now(), wrong: 0, hold: 0, samples: [], heardOther: null, otherSince: 0, carry: mp.last, guardUntil: performance.now() + (mp.last === n.m ? 260 : 0) };
  mp.hist = [];
  mpDraw();
  $('mpWant').textContent = n.sp.full.replace(/(\d)/, '$1');
  $('mpWantD').textContent = where(n.m);
  $('mpHeard').textContent = '–'; $('mpHeardD').textContent = '';
  needle(null);
  $('mpStatus').textContent = 'Listening… play the gold note'; $('mpStatus').className = 'status listen';
  $('mpProg').style.width = (mp.i / MP.list.length * 100) + '%';
  $('mpCount').textContent = `Note ${mp.i + 1} of ${MP.list.length}`;
}
function where(m){
  const opts = INST.open.map((o, s) => ({ s, f: m - o })).filter(p => p.f >= 0 && p.f <= 12).sort((a, b) => a.f - b.f);
  if (!opts.length) return '';
  const p = opts[0];
  return INST.fretless ? `${INST.strNames[p.s]} string, ${strungFinger(INST, p.f)}` : `${INST.strNames[p.s]} string, ${p.f ? 'fret ' + p.f : 'open'}`;
}
function band(c){ const a = Math.abs(c); return a <= mp.tol ? 'ok' : a <= 25 ? 'mid' : 'low'; }
const COL = { ok: '#6fcf97', mid: '#e0b44c', low: '#eb6f5c', cur: '#e0b44c', next: '#f3ebe2' };
function mpDraw(){
  const start = Math.max(0, mp.i - 2), win = MP.list.slice(start, start + 6);
  const list = win.map((n, k) => {
    const idx = start + k, r = mp.res[idx];
    const col = idx === mp.i ? '#ffd166' : r ? (r.skipped ? '#8c7e70' : COL[band(r.c)]) : '#f3ebe2';
    return { sp: n.sp, x: 60 + k * 50, col, label: n.sp.name, lc: idx === mp.i ? '#ffd166' : STAFF_COL };
  });
  $('mpBox').innerHTML = staffSVG(list, 'Your music');
}
function needle(c){
  const nd = $('mpNeedle'), lab = $('mpCents');
  if (c === null) { nd.style.left = '50%'; nd.className = 'tnNeedle'; lab.textContent = ''; return; }
  const cl = Math.max(-50, Math.min(50, c));
  nd.style.left = (50 + cl) + '%';
  nd.className = 'tnNeedle ' + (Math.abs(c) <= mp.tol ? 'ok' : Math.abs(c) <= 25 ? 'near' : 'far');
  lab.textContent = Math.abs(c) < 1 ? 'right on' : `${c > 0 ? '+' : ''}${Math.round(c)}¢ ${c > 0 ? 'sharp' : 'flat'}`;
}
const aOff = () => 12 * Math.log2(MP.A / 440); // shift every target when the orchestra tunes to A = 441 to 443
function mpFrame({ now, pitch, onset }){
  const c = mp && mp.cur; if (!c) return;
  if (onset) c.carry = null;
  if (now < c.guardUntil) return;
  const lo = Math.min(...INST.open) - 3, hi = Math.max(...INST.open) + 30;
  if (pitch && pitch.clarity > 0.85 && pitch.midi > lo && pitch.midi < hi) { mp.hist.push(pitch.midi); if (mp.hist.length > 6) mp.hist.shift(); c.quiet = 0; }
  else { if (!c.quiet) c.quiet = now; if (now - c.quiet > 80) c.carry = null; if (now - c.quiet > 250) { mp.hist = []; c.hold = 0; c.samples = []; c.heardOther = null; } return; }
  if (mp.hist.length < 3) return;
  const med = mp.hist.slice().sort((a, b) => a - b)[mp.hist.length >> 1];
  const target = c.m + aOff(), dev = med - target;
  const nearest = Math.round(med - aOff());
  if (c.carry != null) { if (nearest === c.carry) return; c.carry = null; mp.hist = mp.hist.slice(-1); return; }
  $('mpHeard').textContent = spellNote(nearest + INST.written, c.sp.acc < 0 ? 'flat' : 'sharp').full;
  if (Math.abs(dev) < 0.5) {
    const cents = dev * 100;
    needle(cents); $('mpHeardD').textContent = Math.abs(cents) <= mp.tol ? 'in tune' : cents > 0 ? 'a little sharp' : 'a little flat';
    c.samples.push(cents); c.hold += 1; c.heardOther = null;
    if (c.hold >= 12) mpHit(now);        // about a fifth of a second of the right note
  } else {
    needle(null); $('mpHeardD').textContent = '';
    c.hold = 0; c.samples = [];
    if (c.heardOther !== nearest) { c.heardOther = nearest; c.otherSince = now; }
    else if (now - c.otherSince > 380 && c.lastWrong !== nearest) {
      c.wrong++; c.lastWrong = nearest;
      $('mpStatus').textContent = `That was ${spellNote(nearest + INST.written, c.sp.acc < 0 ? 'flat' : 'sharp').full}. Aim for ${c.sp.full}.`; $('mpStatus').className = 'status bad';
    }
  }
}
function mpHit(now){
  const c = mp.cur, s = c.samples.slice(-12).sort((a, b) => a - b), cents = s[s.length >> 1];
  mp.res[mp.i] = { name: c.sp.name, full: c.sp.full, w: c.w, m: c.m, c: Math.round(cents), wrong: c.wrong, t: (now - c.at) / 1000 };
  const b = band(cents);
  $('mpStatus').textContent = b === 'ok' ? 'In tune' : `${Math.abs(Math.round(cents))} cents ${cents > 0 ? 'sharp' : 'flat'}`;
  $('mpStatus').className = 'status ' + (b === 'ok' ? 'good' : b === 'mid' ? 'listen' : 'bad');
  mp.last = c.m; mp.i++; mp.cur = null;
  setTimeout(() => { if (mp && currentView === 'musicplay') mpNext(); }, 140);
}
function mpSkip(){ if (!mp || !mp.cur) return; const c = mp.cur; mp.res[mp.i] = { name: c.sp.name, full: c.sp.full, w: c.w, m: c.m, c: null, wrong: c.wrong, skipped: true, t: (performance.now() - c.at) / 1000 }; mp.last = null; mp.i++; mpNext(); }
function mpEnd(){
  const s = mp; if (!s) return;
  listener = null; listenMode = null; mp = null;
  const res = s.res.filter(Boolean), played = res.filter(r => !r.skipped);
  if (!res.length) { mpRenderSetup(); show('music'); return; }
  const inTune = played.filter(r => Math.abs(r.c) <= s.tol).length, close = played.filter(r => Math.abs(r.c) <= 25).length;
  const first = res.filter(r => !r.skipped && r.wrong === 0).length;
  const avgAbs = played.length ? Math.round(played.reduce((a, r) => a + Math.abs(r.c), 0) / played.length) : null;
  const by = {}; played.forEach(r => { const k = r.name; (by[k] = by[k] || []).push(r.c); });
  const tend = Object.entries(by).map(([name, cs]) => ({ name, n: cs.length, mean: Math.round(cs.reduce((a, b) => a + b, 0) / cs.length) })).filter(t => t.n >= 2 && Math.abs(t.mean) >= 8).sort((a, b) => Math.abs(b.mean) - Math.abs(a.mean));
  const secs = Math.round((performance.now() - s.start) / 1000);
  const sess = { inst: INST.id, instName: INST.name, title: MP.title, src: MP.src, at: Date.now(), A: MP.A, tol: s.tol, n: res.length, played: played.length,
    firstTry: Math.round(first / res.length * 100), inTune: played.length ? Math.round(inTune / played.length * 100) : 0, close: played.length ? Math.round(close / played.length * 100) : 0, avgAbs, tend: tend.slice(0, 6), secs,
    notes: res.slice(0, 120).map(r => [r.full, r.skipped ? null : r.c, r.wrong]) };
  const all = store.get('intonation', []); all.unshift(sess); store.set('intonation', all.slice(0, 40));
  if (typeof logDay === 'function') logDay({ secs: Math.min(secs, 1800), n: res.length, ok: first });
  $('msInTune').textContent = sess.inTune + '%'; $('msFirst').textContent = sess.firstTry + '%'; $('msAvg').textContent = avgAbs == null ? '–' : avgAbs + '¢';
  $('msTitle').textContent = `${MP.title} · ${INST.name}`;
  $('msTend').innerHTML = tend.length ? tend.slice(0, 6).map(t => `<span class="${Math.abs(t.mean) <= 15 ? 'mid' : 'low'}">${t.name} runs ${t.mean > 0 ? 'sharp' : 'flat'}<small>${t.mean > 0 ? '+' : ''}${t.mean}¢ on average, ${t.n} times</small></span>`).join('') : '<div class="sub2">No note was consistently sharp or flat. Nice work.</div>';
  $('msNotes').innerHTML = res.map(r => `<span class="${r.skipped ? '' : band2(r.c, s.tol)}">${r.full}<small>${r.skipped ? 'skipped' : (r.c > 0 ? '+' : '') + r.c + '¢'}${r.wrong ? ` · ${r.wrong} miss` : ''}</small></span>`).join('');
  show('musicsum');
}
const band2 = (c, tol) => Math.abs(c) <= tol ? 'ok' : Math.abs(c) <= 25 ? 'mid' : 'low';

/* ---------- wire up ---------- */
window.mpAbort = () => { mp = null; };
// Fretless instruments count positions, not frets, in the staff-notes setup
const FRET_LABELS = NSET.range.map(r => r[1]);
const POS_LABELS = ['Open strings','First position','Up to third position','Up an octave'];
const _load = loadInstrument;
loadInstrument = function(id){ _load(id); NSET.range.forEach((r, i) => r[1] = INST.fretless ? POS_LABELS[i] : FRET_LABELS[i]); };
// The main script picked the saved instrument before these instruments existed: pick it again
{ const saved = store.get('instrument', 'guitar'); if (ORCH[saved]) loadInstrument(saved); }
{ const tsaved = store.get('tunerInst', null); if (tsaved && !INSTRUMENTS[tsaved]) store.set('tunerInst', 'guitar'); }
VIEWS.push('music', 'musicplay', 'musicsum');
Object.assign(PARENT, { music: 'home', musicplay: 'music', musicsum: 'music' });
document.addEventListener('DOMContentLoaded', () => {});
function wire(){
  $('mpSkip').onclick = mpSkip;
  $('mpHear').onclick = () => { if (mp && mp.cur) { refTone(mp.cur.m); mp.cur.guardUntil = performance.now() + 2100; } };
  $('mpStop').onclick = mpEnd;
  $('msAgain').onclick = () => mpStart();
  $('msBack').onclick = () => { mpRenderSetup(); show('music'); };
  $('msSend').onclick = () => { const b = $('reportCard'); if (b) b.click(); };
  $('musicCard').onclick = () => { const last = store.get('instrument', 'violin'); if (!INST || INST.id !== last) loadInstrument(last); mpRenderSetup(); store.set('view', 'music'); show('music'); };
  document.addEventListener('keydown', e => { if (currentView !== 'musicplay') return; if (e.key === ' ') { e.preventDefault(); mpSkip(); } else if (e.key === 'h' || e.key === 'H') $('mpHear').click(); else if (e.key === 'Escape') mpEnd(); });
}
wire();
})();
