/* Strung: Fretboard notes quiz for guitar, bass, and ukulele.
   Two directions: name the marked fret, or find a note on the fretboard.
   Two answer styles: note names, or notes on the staff.
   Self-check by tapping, no microphone needed.
   Loaded after the main script and strung.js; uses their globals:
   INST, VIEWS, PARENT, store, ikey, show, spellNote, staffSVG, noteSVG, glyph, stepY,
   ST_TOP, ST_BOT, STAFF_COL, NAT_PC, ksNote, midiFreq, logDay, currentView, $. */
(function(){
'use strict';

const FSET = {
  dir:    [['name','Name the marked fret'],['find','Find it on the fretboard']],
  style:  [['name','Note names'],['staff','Staff']],
  range:  [['first','Frets 0-4'],['mid','Frets 0-7'],['high','Frets 0-12']],
  acc:    [['nat','Naturals only'],['sharp','Add sharps'],['flat','Add flats'],['both','Sharps and flats']],
  rounds: [[10,'10'],[20,'20'],[30,'30'],[0,'Endless']],
};
const F_MAX = { first: 4, mid: 7, high: 12 };
const F_DEF = { dir: 'name', style: 'name', range: 'first', acc: 'nat', rounds: 20, strings: null };
const SHARP_N = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const FLAT_N  = ['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const isBlack = m => NAT_PC.indexOf(((m % 12) + 12) % 12) < 0;
let FQ = null, fq = null;

function fqLoad() {
  FQ = Object.assign({}, F_DEF, store.get(ikey('fretset'), {}));
  if (!F_MAX[FQ.range]) FQ.range = 'first';
  if (FQ.strings && (!FQ.strings.length || FQ.strings.some(s => s >= INST.open.length))) FQ.strings = null;
}
const fqSave = () => store.set(ikey('fretset'), FQ);
const fqStrs = () => FQ.strings || INST.open.map((_, i) => i);
const maxF = () => F_MAX[FQ.range];
const prefsFor = m => !isBlack(m) ? ['sharp'] : FQ.acc === 'nat' ? [] : FQ.acc === 'both' ? ['sharp','flat'] : [FQ.acc];
const posName = (s, f) => `${INST.strNames[s]} string, ${f ? 'fret ' + f : 'open'}`;

// Questions. "Name it": one per fret and spelling. "Find it": one per written note.
function fqPool() {
  const out = [], seen = new Set();
  fqStrs().forEach(s => {
    for (let f = 0; f <= maxF(); f++) {
      const m = INST.open[s] + f;
      prefsFor(m).forEach(pref => {
        const sp = spellNote(m + INST.written, pref);
        if (FQ.dir === 'name') {
          // with both spellings, a black-key fret is asked once and spelled at random each time
          const key = `${s}:${f}`;
          if (seen.has(key)) return; seen.add(key);
          out.push({ key, s, f, m, pref: FQ.acc === 'both' && isBlack(m) ? 'any' : pref });
        } else {
          const key = FQ.style === 'staff' ? sp.full : sp.name;
          if (seen.has(key)) return; seen.add(key);
          out.push({ key, m, pref });
        }
      });
    }
  });
  return out;
}
const pickPref = it => it.pref === 'any' ? (Math.random() < 0.5 ? 'sharp' : 'flat') : it.pref;

/* ---------- Fretboard drawing ---------- */
const FB_W = 360, FB_ROW = 30, FB_TOP = 14, OPEN_X = 30, NUT_X = 46;
function fbGeom() {
  const n = INST.open.length, frets = Math.max(maxF(), 5), fw = (FB_W - 8 - NUT_X) / frets;
  const rowY = s => FB_TOP + (n - 1 - s) * FB_ROW; // highest string on top, like tab
  const fx = f => f === 0 ? OPEN_X : NUT_X + (f - 0.5) * fw;
  return { n, frets, fw, rowY, fx, h: FB_TOP + (n - 1) * FB_ROW + 34 };
}
// marks: [{s, f, col, text}]; tappable adds a hit area on every chosen string and fret
function fretboardSVG(marks, tappable) {
  const g = fbGeom(), strs = fqStrs(), yT = g.rowY(g.n - 1), yB = g.rowY(0), mid = (yT + yB) / 2;
  let s = `<svg viewBox="0 0 ${FB_W} ${g.h}" xmlns="http://www.w3.org/2000/svg" font-family="DM Sans,sans-serif" role="img" aria-label="Fretboard">`;
  s += `<rect x="${NUT_X}" y="${yT - 12}" width="${FB_W - 8 - NUT_X}" height="${yB - yT + 24}" rx="4" fill="#2a2119"/>`;
  // inlay dots
  [3,5,7,9,15].filter(f => f <= g.frets).forEach(f => s += `<circle cx="${g.fx(f)}" cy="${mid}" r="5" fill="#4a3d30"/>`);
  if (g.frets >= 12) [(yT + mid) / 2, (mid + yB) / 2].forEach(y => s += `<circle cx="${g.fx(12)}" cy="${y}" r="5" fill="#4a3d30"/>`);
  for (let f = 1; f <= g.frets; f++) {
    const x = NUT_X + f * g.fw;
    s += `<line x1="${x}" x2="${x}" y1="${yT - 12}" y2="${yB + 12}" stroke="#8c7e70" stroke-width="2"/>`;
    if (g.frets <= 7 || [3,5,7,9,12].includes(f)) s += `<text x="${g.fx(f)}" y="${yB + 30}" fill="#8c7e70" font-size="12" text-anchor="middle">${f}</text>`;
  }
  s += `<rect x="${NUT_X - 4}" y="${yT - 12}" width="5" height="${yB - yT + 24}" fill="#e8dccb"/>`;
  for (let i = 0; i < g.n; i++) {
    const y = g.rowY(i), on = strs.includes(i), w = 1 + (g.n - 1 - i) * (INST.id === 'bass' ? 0.6 : 0.35);
    s += `<line x1="${OPEN_X - 8}" x2="${FB_W - 8}" y1="${y}" y2="${y}" stroke="${on ? '#d8cfc4' : '#5a4f45'}" stroke-width="${w.toFixed(2)}"/>`;
    s += `<text x="4" y="${y + 4.5}" fill="${on ? '#d8cfc4' : '#5a4f45'}" font-size="13" font-weight="700">${INST.labels[i]}</text>`;
  }
  s += marks.map(mk => {
    const x = g.fx(mk.f), y = g.rowY(mk.s);
    return `<g class="${mk.cls || ''}"><circle cx="${x}" cy="${y}" r="11.5" fill="${mk.col}" stroke="#15110d" stroke-width="2"/>` +
      (mk.text ? `<text x="${x}" y="${y + 4.5}" fill="#15110d" font-size="${mk.text.length > 1 ? 11 : 13}" font-weight="800" text-anchor="middle">${mk.text}</text>` : '') + '</g>';
  }).join('');
  if (tappable) {
    strs.forEach(si => {
      for (let f = 0; f <= g.frets; f++) {
        const x0 = f === 0 ? 14 : NUT_X + (f - 1) * g.fw, w = f === 0 ? NUT_X - 16 : g.fw;
        s += `<rect class="fbHit" data-s="${si}" data-f="${f}" x="${x0}" y="${g.rowY(si) - FB_ROW / 2}" width="${w}" height="${FB_ROW}" fill="transparent"/>`;
      }
    });
  }
  return s + '</svg>';
}

/* ---------- Small staff for answer choices ---------- */
function miniStaff(sp, y0, y1, col) {
  const W = 150;
  let s = `<svg viewBox="0 ${y0} ${W} ${y1 - y0}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Staff choice">`;
  for (let i = 0; i < 5; i++) s += `<line x1="4" x2="${W - 4}" y1="${ST_TOP + i * 16}" y2="${ST_TOP + i * 16}" stroke="${STAFF_COL}" stroke-width="1.5"/>`;
  s += glyph(INST.clef, 6, ST_BOT, '#f3ebe2');
  s += noteSVG({ sp, x: 104, col: col || '#f3ebe2' });
  return s + '</svg>';
}
// Three wrong staff notes: the octave if it fits, then nearby notes
function staffChoices(m, pref) {
  const right = spellNote(m + INST.written, pref), fits = sp => { const y = stepY(sp.step); return y > 14 && y < 222; };
  const pick = [], used = new Set([right.full]);
  const add = mm => {
    if (pick.length >= 3) return;
    if (FQ.acc === 'nat' && isBlack(mm)) return;
    const p = isBlack(mm) ? (FQ.acc === 'flat' ? 'flat' : FQ.acc === 'sharp' ? 'sharp' : pref) : 'sharp';
    const sp = spellNote(mm + INST.written, p);
    if (used.has(sp.full) || !fits(sp)) return;
    used.add(sp.full); pick.push({ sp, m: mm });
  };
  const octs = [m + 12, m - 12].sort(() => Math.random() - 0.5);
  add(octs[0]); if (!pick.length) add(octs[1]);
  const near = [1, 2, 3, 4, 5, -1, -2, -3, -4, -5].sort(() => Math.random() - 0.5);
  near.forEach(d => add(m + d));
  const all = [{ sp: right, m, ok: true }, ...pick].sort(() => Math.random() - 0.5);
  const ys = all.map(o => stepY(o.sp.step));
  return { all, y0: Math.min(ST_TOP - 16, Math.min(...ys) - 16), y1: Math.max(ST_BOT + 16, Math.max(...ys) + 16) };
}

/* ---------- Setup screen ---------- */
function fqRenderSetup() {
  fqLoad();
  const strs = fqStrs();
  $('fqStrings').innerHTML = INST.open.map((m, s) => `<button class="chip${strs.includes(s) ? ' on' : ''}" data-s="${s}">${INST.labels[s]}</button>`).join('');
  $('fqStrings').querySelectorAll('.chip').forEach(b => b.onclick = () => {
    const s = +b.dataset.s, cur = new Set(fqStrs());
    if (cur.has(s)) { if (cur.size === 1) return; cur.delete(s); } else cur.add(s);
    FQ.strings = cur.size === INST.open.length ? null : [...cur].sort((a, b) => a - b);
    fqSave(); fqRenderSetup();
  });
  document.querySelectorAll('.seg[data-fset]').forEach(seg => {
    const key = seg.dataset.fset; seg.innerHTML = '';
    FSET[key].forEach(([v, label]) => {
      const b = document.createElement('button');
      b.textContent = label; b.className = FQ[key] === v ? 'on' : '';
      b.onclick = () => { FQ[key] = v; fqSave(); fqRenderSetup(); };
      seg.appendChild(b);
    });
  });
  const pool = fqPool();
  $('fqSum').innerHTML = `<b>${pool.length}</b> question${pool.length === 1 ? '' : 's'}`;
  $('fqStart').disabled = !pool.length;
  const clef = INST.clef === 'bass' ? 'bass clef' : 'treble clef';
  const how = FQ.dir === 'name'
    ? (FQ.style === 'staff' ? `A fret lights up. Pick the staff that shows that note on the ${clef}.` : 'A fret lights up. Tap the name of that note.')
    : (FQ.style === 'staff' ? `A note appears on the ${clef}. Tap a fret that plays it, in the octave written.` : 'A note name appears. Tap any fret that plays it.');
  $('fqIntro').textContent = how + ' No mic needed.';
  // preview: every note in range on the chosen strings, labeled
  const marks = [];
  strs.forEach(s => { for (let f = 0; f <= maxF(); f++) { const m = INST.open[s] + f; if (FQ.acc === 'nat' && isBlack(m)) continue;
    const p = prefsFor(m)[0] || 'sharp'; marks.push({ s, f, col: isBlack(m) ? '#8c7e70' : '#e0a458', text: FQ.acc === 'both' && isBlack(m) ? SHARP_N[m % 12].slice(0, 1) + '♯' : spellNote(m, p).name }); } });
  $('fqPreview').innerHTML = fretboardSVG(marks, false);
}

/* ---------- Quiz ---------- */
function fqStart(pool) {
  if (!pool || !pool.length) return;
  fq = { pool, rounds: FQ.rounds, i: 0, results: [], cur: null, dir: FQ.dir, style: FQ.style, start: performance.now() };
  show('fretplay');
  fqNext();
}
function fqNext() {
  const q = fq; if (!q) return;
  if (q.rounds && q.i >= q.rounds) return fqEnd();
  const opts = q.pool.length > 1 ? q.pool.filter(p => !q.cur || p.key !== q.cur.key) : q.pool;
  const it = opts[Math.floor(Math.random() * opts.length)];
  const pref = pickPref(it);
  q.cur = { ...it, pref, sp: spellNote(it.m + INST.written, pref), shownAt: performance.now(), done: false };
  q.i++;
  $('fqRound').textContent = q.rounds ? `Question ${q.i} of ${q.rounds}` : `Question ${q.i}`;
  const ok = q.results.filter(r => r.ok).length;
  $('fqScore').textContent = `${ok} / ${q.results.length} right`;
  $('fqProg').style.width = q.rounds ? ((q.i - 1) / q.rounds * 100) + '%' : '0%';
  fqStatus(q.dir === 'name' ? 'What note is this?' : 'Where is this note?', 'listen');
  fqDraw();
}
function fqStatus(t, cls) { $('fqStatus').textContent = t; $('fqStatus').className = 'status ' + (cls || ''); }

// Every chosen-string fret that answers the "find it" question
function fqTargets(c, style) {
  const g = fbGeom(), out = [];
  fqStrs().forEach(s => { for (let f = 0; f <= g.frets; f++) {
    const m = INST.open[s] + f;
    if (style === 'staff' ? m === c.m : (m - c.m) % 12 === 0) out.push({ s, f });
  } });
  return out;
}
function fqDraw(fb) {
  const q = fq, c = q.cur, box = $('fqPrompt'), ans = $('fqAnswer');
  box.className = 'staffBox fqBox' + (fb ? ' ' + fb.box : '');
  if (q.dir === 'name') {
    const mk = { s: c.s, f: c.f, col: fb ? (fb.ok ? '#5fd38d' : '#ff6b6b') : '#e0a458', text: fb ? c.sp.name : '', cls: fb ? '' : 'tgt' };
    box.innerHTML = fretboardSVG([mk], false);
    if (q.style === 'name') {
      const names = FQ.acc === 'flat' ? FLAT_N : SHARP_N;
      const pcs = FQ.acc === 'nat' ? NAT_PC : [0,1,2,3,4,5,6,7,8,9,10,11];
      ans.className = 'fqNames' + (pcs.length === 7 ? ' seven' : '');
      ans.innerHTML = pcs.map(pc => {
        const label = FQ.acc === 'both' && SHARP_N[pc] !== FLAT_N[pc] ? `${SHARP_N[pc]}<small>${FLAT_N[pc]}</small>` : names[pc];
        const st = fb ? (pc === ((c.m % 12) + 12) % 12 ? ' ok' : pc === fb.pick ? ' no' : '') : '';
        return `<button class="fqName${st}" data-pc="${pc}"${fb ? ' disabled' : ''}>${label}</button>`;
      }).join('');
      if (!fb) ans.querySelectorAll('.fqName').forEach(b => b.onclick = () => fqAnswer(+b.dataset.pc === ((c.m % 12) + 12) % 12, +b.dataset.pc));
    } else {
      if (!c.choices) c.choices = staffChoices(c.m, c.pref);
      const ch = c.choices;
      ans.className = 'fqStaffs';
      ans.innerHTML = ch.all.map((o, i) => {
        const st = fb ? (o.ok ? ' ok' : i === fb.pick ? ' no' : '') : '';
        return `<button class="fqStaff${st}" data-i="${i}"${fb ? ' disabled' : ''}>${miniStaff(o.sp, ch.y0, ch.y1, fb && (o.ok || i === fb.pick) ? (o.ok ? '#5fd38d' : '#ff6b6b') : null)}${fb && (o.ok || i === fb.pick) ? `<span>${o.sp.name}</span>` : ''}</button>`;
      }).join('');
      if (!fb) ans.querySelectorAll('.fqStaff').forEach(b => b.onclick = () => fqAnswer(!!ch.all[+b.dataset.i].ok, +b.dataset.i));
    }
  } else {
    // prompt: the staff or the note name; answer: tap the fretboard
    box.innerHTML = q.style === 'staff'
      ? staffSVG([{ sp: c.sp, x: 200, col: '#f3ebe2', label: fb ? c.sp.name : '' }], 'Note to find')
      : `<div class="fqBig tgt">${c.sp.name}</div>`;
    let marks = [];
    if (fb) {
      marks = fqTargets(c, q.style).map(p => ({ ...p, col: '#5fd38d', text: c.sp.name }));
      if (!fb.ok && fb.pick) marks.push({ ...fb.pick, col: '#ff6b6b', text: spellNote(INST.open[fb.pick.s] + fb.pick.f + INST.written, c.pref).name });
    }
    ans.className = 'staffBox fqBoard';
    ans.innerHTML = fretboardSVG(marks, !fb);
    if (!fb) ans.querySelectorAll('.fbHit').forEach(r => r.addEventListener('click', () => {
      const s = +r.dataset.s, f = +r.dataset.f, m = INST.open[s] + f;
      const ok = q.style === 'staff' ? m === c.m : (m - c.m) % 12 === 0;
      fqAnswer(ok, { s, f });
    }));
  }
}
function fqAnswer(ok, pick) {
  const q = fq, c = q && q.cur; if (!c || c.done) return;
  c.done = true;
  const t = (performance.now() - c.shownAt) / 1000;
  fqRecord(ok, t);
  fqDraw({ ok, pick, box: ok ? 'good' : 'bad' });
  if (ok) fqStatus(`✓ ${c.sp.name} · ${t.toFixed(1)}s`, 'good');
  else fqStatus(q.dir === 'name' ? `✗ That's ${c.sp.name}${c.f !== undefined ? ` (${posName(c.s, c.f)})` : ''}` : `✗ ${c.sp.name} is on the green ${fqTargets(c, q.style).length > 1 ? 'frets' : 'fret'}`, 'bad');
  setTimeout(() => fq === q && fqNext(), ok ? 800 : 2200);
}
function fqRecord(ok, t, why) {
  const q = fq, c = q.cur;
  const label = q.dir === 'name' ? `${c.sp.name} · ${INST.labels[c.s]} ${c.f ? 'fret ' + c.f : 'open'}` : (q.style === 'staff' ? c.sp.full : c.sp.name);
  q.results.push({ key: c.key, label, item: { key: c.key, s: c.s, f: c.f, m: c.m, pref: c.pref === 'any' ? 'any' : c.pref }, ok, t, why });
  const hk = q.dir + '.' + q.style + '.' + c.key;
  const hist = store.get(ikey('frethist'), {}), h = hist[hk] || { n: 0, ok: 0, t: 0 };
  h.n++; if (ok) { h.ok++; h.t += t; }
  hist[hk] = h; store.set(ikey('frethist'), hist);
  if (typeof logDay === 'function') logDay({ secs: Math.min(t, 30) });
}
function fqSkip() {
  const q = fq, c = q && q.cur; if (!c || c.done) return;
  c.done = true;
  fqRecord(false, (performance.now() - c.shownAt) / 1000, 'skip');
  fqDraw({ ok: false, pick: null, box: 'bad' });
  fqStatus(`Skipped. That's ${c.sp.name}.`, 'bad');
  setTimeout(() => fq === q && fqNext(), 2200);
}
let toneCtx = null;
function fqHear() {
  const c = fq && fq.cur; if (!c) return;
  try {
    toneCtx = toneCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (toneCtx.state === 'suspended') toneCtx.resume();
    const sr = toneCtx.sampleRate, buf = toneCtx.createBuffer(1, Math.floor(sr * 1.8), sr);
    ksNote(buf.getChannelData(0), sr, midiFreq(c.m), 0, 1.7);
    const src = toneCtx.createBufferSource(); src.buffer = buf; src.connect(toneCtx.destination); src.start();
  } catch (e) {}
}
function fqEnd() {
  const q = fq; if (!q) return;
  fq = null;
  const res = q.results;
  if (!res.length) { fqRenderSetup(); show('fret'); return; }
  const ok = res.filter(r => r.ok);
  $('fsAcc').textContent = Math.round(ok.length / res.length * 100) + '%';
  $('fsTime').textContent = ok.length ? (ok.reduce((a, r) => a + r.t, 0) / ok.length).toFixed(1) + 's' : '–';
  $('fsCount').textContent = res.length;
  const by = {};
  res.forEach(r => { const b = by[r.key] || (by[r.key] = { label: r.label, n: 0, ok: 0, t: 0, item: r.item }); b.n++; if (r.ok) { b.ok++; b.t += r.t; } });
  const rows = Object.values(by).sort((a, b) => (a.ok / a.n) - (b.ok / b.n) || (b.t / (b.ok || 1)) - (a.t / (a.ok || 1)));
  $('fsTable').innerHTML = rows.map(b => {
    const pct = b.ok / b.n, cls = pct === 1 ? 'g' : pct === 0 ? 'r' : 'y';
    return `<tr><td class="n">${b.label}</td><td><span class="pill ${cls}">${b.ok}/${b.n}</span></td><td>${b.ok ? (b.t / b.ok).toFixed(1) + 's' : '–'}</td></tr>`;
  }).join('');
  const missed = rows.filter(b => b.ok < b.n || b.t / (b.ok || 1) > 5).map(b => b.item);
  $('fsRetry').disabled = !missed.length;
  $('fsRetry').textContent = missed.length ? `Drill the ${missed.length} I missed or was slow on` : 'Nothing missed. Nice!';
  $('fsRetry').onclick = () => { FQ.dir = q.dir; FQ.style = q.style; fqStart(missed); };
  $('fsAgain').onclick = () => { FQ.dir = q.dir; FQ.style = q.style; fqStart(q.pool); };
  show('fretsum');
}

/* ---------- wire up ---------- */
VIEWS.push('fret', 'fretplay', 'fretsum');
Object.assign(PARENT, { fret: 'home', fretplay: 'fret', fretsum: 'fret' });
window.fqRenderSetup = fqRenderSetup;
window.fqAbort = () => { fq = null; };
$('fqStart').onclick = () => fqStart(fqPool());
$('fqHear').onclick = fqHear;
$('fqSkip').onclick = fqSkip;
$('fqEnd').onclick = fqEnd;
$('fsBack').onclick = () => { fqRenderSetup(); show('fret'); };
document.addEventListener('keydown', e => {
  if (!fq || currentView !== 'fretplay') return;
  if (e.code === 'Space') { e.preventDefault(); fqSkip(); }
  else if (e.key === 'h' || e.key === 'H') fqHear();
  else if (e.key === 'Escape') fqEnd();
});
})();
