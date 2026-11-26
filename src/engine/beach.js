// Fix 3: a beach worth looking at.
//  1. Base sand painted ONCE to an offscreen canvas (gradient, noise blotches, grain, wind ripples), blitted each frame.
//  2. Waves run up and pull back, leaving a wet, glossy band that fades over ~3 s.
//  3. Marks that get erased: crab-cursor footprints and the name written in the sand.
//     Each wave's run-up smooths away whatever it covers; the name's groove slowly comes back.
//  4. Small life: sand crabs that pop out of holes, foam bubbles popping on the waterline.
import { S, L, colorAt } from './world.js';
import { F } from './cursor.js';
import { noise2 } from './noise.js';
import { clamp, hash, rand, rgb, TAU } from './util.js';

let sand = null, sandKey = '';
const TRAINS = [
  { T: 7.2, k: 0.075, off: 0, seed: 1.3, fill: 'rgba(196,244,242,', foam: 0.9 },
  { T: 9.7, k: 0.05, off: 0.45, seed: 4.1, fill: 'rgba(170,232,238,', foam: 0.6 },
];
const BW = 8;            // wet-sheen bucket width (px)
const UNDER = 90;        // how far the sand runs on under the water before the sea gradient takes over
let wet = [];
const prints = [];
let lastPrint = null;
const foam = [];
let crabs = [];
let nameEl = null, nameText = '', nameBox = null, nameImg = null, strips = [];
const NPAD = 12;

export function initBeach(el, name) {
  nameEl = el;
  nameText = name;
}

export function measureBeach() {
  paintSand();
  wet = Array.from({ length: Math.ceil(S.W / BW) + 2 }, () => ({ reach: 0, touch: -99, h: 0 }));
  if (nameEl) {
    const r = nameEl.getBoundingClientRect();
    nameBox = { left: r.left, top: r.top + scrollY, h: r.height, fs: parseFloat(getComputedStyle(nameEl).fontSize) || 160 };
    paintName();
  }
  placeCrabs();
}

/* ---------- 1. base sand, painted once ---------- */
function paintSand() {
  const w = S.W, h = Math.ceil(L.wl + UNDER), dpr = S.DPR;   // sand continues under the shallow water
  const key = `${w}x${h}@${dpr}`;
  if (key === sandKey) return;
  sandKey = key;
  sand = sand || document.createElement('canvas');
  sand.width = Math.ceil(w * dpr); sand.height = Math.ceil(h * dpr);
  const c = sand.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);

  // warm gradient: dry up top, darker damp sand near the water
  const g = c.createLinearGradient(0, 0, 0, h);
  const wk = L.wl / h;
  g.addColorStop(0, '#f3dfb4'); g.addColorStop(wk * 0.6, '#ecd5a6'); g.addColorStop(wk * 0.88, '#e2c793'); g.addColorStop(wk, '#d9bf8a'); g.addColorStop(1, '#c9ae7a');
  c.fillStyle = g; c.fillRect(0, 0, w, h);

  // large soft colour blotches: low-res noise, scaled up smoothly
  const bw = Math.ceil(w / 10), bh = Math.ceil(h / 10);
  const low = document.createElement('canvas'); low.width = bw; low.height = bh;
  const lc = low.getContext('2d'), id = lc.createImageData(bw, bh), d = id.data;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const n = noise2(x * 0.045, y * 0.06) * 0.65 + noise2(x * 0.14 + 40, y * 0.16) * 0.35;
    const i = (y * bw + x) * 4;
    if (n > 0) { d[i] = 255; d[i + 1] = 246; d[i + 2] = 220; d[i + 3] = n * 70; }
    else { d[i] = 150; d[i + 1] = 110; d[i + 2] = 60; d[i + 3] = -n * 55; }
  }
  lc.putImageData(id, 0, 0);
  c.imageSmoothingEnabled = true;
  c.drawImage(low, 0, 0, w, h);

  // fine grain at device-pixel scale, from a tiling texture
  const tile = document.createElement('canvas'); tile.width = tile.height = 128;
  const tc = tile.getContext('2d'), td = tc.createImageData(128, 128), q = td.data;
  for (let i = 0; i < q.length; i += 4) {
    const r = Math.random();
    if (r < 0.18) { q[i] = 120; q[i + 1] = 85; q[i + 2] = 45; q[i + 3] = 35 + Math.random() * 55; }
    else if (r < 0.3) { q[i] = 255; q[i + 1] = 252; q[i + 2] = 240; q[i + 3] = 45 + Math.random() * 65; }
    else if (r > 0.996) { q[i] = 90; q[i + 1] = 60; q[i + 2] = 35; q[i + 3] = 150; }
  }
  tc.putImageData(td, 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = c.createPattern(tile, 'repeat'); c.fillRect(0, 0, sand.width, sand.height);
  c.restore();

  // wind ripples: wavy lines whose phase is bent by noise, so they curve and break
  for (let y = 0; y < h; y += 7) {
    const fade = clamp((L.wl - 50 - y) / 140);   // damp sand near the water is smooth
    if (fade <= 0) continue;
    const pts = [];
    for (let x = 0; x <= w; x += 6) {
      const bend = noise2(x * 0.004, y * 0.01) * 40;
      const yy = y + Math.sin(x * 0.03 + bend * 0.1) * 3 + noise2(x * 0.02, y * 0.05) * 2;
      const on = noise2(x * 0.008 + 7, y * 0.04) > -0.35;  // gaps make the ripples break
      pts.push([x, yy, on]);
    }
    const stroke = (dy, style, lw) => {
      c.beginPath(); let pen = false;
      for (const [x, yy, on] of pts) { if (!on) { pen = false; continue; } pen ? c.lineTo(x, yy + dy) : c.moveTo(x, yy + dy); pen = true; }
      c.strokeStyle = style; c.lineWidth = lw; c.stroke();
    };
    stroke(1.6, `rgba(255,248,228,${0.1 * fade})`, 1);                                // light lip
    stroke(0, `rgba(150,110,60,${(0.06 + noise2(y, 3) * 0.05) * fade})`, 1.4);       // ripple
  }

  // a scatter of pebbles and shell grit
  for (let i = 0; i < Math.round(w / 18); i++) {
    const x = Math.random() * w, y = Math.random() * (h - 30);
    c.fillStyle = Math.random() < 0.5 ? 'rgba(255,250,238,.55)' : 'rgba(140,100,60,.32)';
    c.beginPath(); c.ellipse(x, y, rand(0.8, 2.4), rand(0.6, 1.6), rand(0, 3), 0, TAU); c.fill();
  }

  // the sand under the water fades out into the sea floor gradient instead of ending in a line
  c.save(); c.globalCompositeOperation = 'destination-out';
  const fo = c.createLinearGradient(0, h - UNDER * 0.85, 0, h);
  fo.addColorStop(0, 'rgba(0,0,0,0)'); fo.addColorStop(1, 'rgba(0,0,0,1)');
  c.fillStyle = fo; c.fillRect(0, h - UNDER, w, UNDER);
  c.restore();

  // a few real shells half sunk in the sand: cockles and broken fragments, sun-bleached
  const shells = Math.round(w / 260);
  for (let i = 0; i < shells; i++) {
    const x = w * (0.45 + Math.random() * 0.5), y = L.wl * (0.2 + Math.random() * 0.62), s = rand(7, 13), a = rand(0, TAU), broken = Math.random() < 0.4;
    c.save(); c.translate(x, y); c.rotate(a);
    // contact shadow, the sand slightly heaped against it
    c.fillStyle = 'rgba(110,80,40,.22)'; c.beginPath(); c.ellipse(1.5, 2, s * 1.05, s * 0.85, 0, 0, TAU); c.fill();
    c.beginPath();
    if (broken) { c.moveTo(-s, 0); c.quadraticCurveTo(-s, -s * 0.9, 0, -s * 0.95); c.quadraticCurveTo(s * 0.9, -s * 0.9, s, -s * 0.1); c.lineTo(s * 0.3, s * 0.2); c.lineTo(-s * 0.2, -s * 0.1); c.closePath(); }
    else c.ellipse(0, 0, s, s * 0.82, 0, 0, TAU);
    const sg = c.createRadialGradient(-s * 0.3, -s * 0.4, 1, 0, 0, s * 1.1);
    sg.addColorStop(0, '#fbf3e6'); sg.addColorStop(0.7, '#eadbc4'); sg.addColorStop(1, '#cdb594');
    c.fillStyle = sg; c.fill();
    c.save(); c.clip();
    c.strokeStyle = 'rgba(150,118,84,.35)'; c.lineWidth = 0.8;
    for (let k = -5; k <= 5; k++) { c.beginPath(); c.moveTo(0, s * 0.9); c.quadraticCurveTo(k * s * 0.12, 0, k * s * 0.2, -s); c.stroke(); }   // radial ribs
    c.restore();
    c.restore();
  }
}

/* ---------- 2. waves ---------- */
function trainH(tr, x, t) {
  const ph = t / tr.T + tr.off, cyc = Math.floor(ph), p = ph - cyc;
  const big = 0.72 + 0.7 * hash(cyc * 7.31 + tr.seed);   // the odd big wave reaches the name
  const env = (p < 0.3 ? Math.sin(p / 0.3 * Math.PI / 2) : Math.cos((p - 0.3) / 0.7 * Math.PI / 2)) * 1.15 - 0.15;
  const shape = 1 + 0.22 * Math.sin(x * 0.0045 + cyc * 1.7 + tr.seed) + 0.12 * Math.sin(x * 0.013 - cyc * 2.3 + tr.seed * 2);
  return S.H * tr.k * big * (1 + S.storm * 0.9) * env * shape;
}
export function runup(x, t = S.t) { let h = -1e9; for (const tr of TRAINS) h = Math.max(h, trainH(tr, x, t)); return h; }
const bucketH = x => { const b = wet[clamp(Math.round(x / BW), 0, wet.length - 1)]; return b ? b.h : 0; };

/* ---------- 4. sand crabs ---------- */
function placeCrabs() {
  crabs = [];
  const n = S.W < 700 ? 2 : 4;
  for (let i = 0; i < n; i++) {
    const hx = S.W * (0.5 + 0.42 * (i + 0.2 + Math.random() * 0.6) / n), hy = L.wl * (0.42 + Math.random() * 0.28);
    crabs.push({ hx, hy, x: hx, y: hy, tx: hx, state: 'hidden', timer: rand(1, 5), s: 0, leg: 0, face: 1 });
  }
}

function updateCrabs(dt) {
  const sec = dt / 60;
  for (const c of crabs) {
    const near = S.fishOn && F.land && Math.hypot(F.x - c.x, F.y + S.y - c.y) < 140;
    if ((near || S.storm > 0.3) && c.state !== 'hidden') { c.state = 'diving'; c.timer = Math.max(c.timer, 3); }
    switch (c.state) {
      case 'hidden':
        c.s = 0; c.timer -= sec;
        if (c.timer <= 0 && !near && S.storm < 0.3) { c.state = 'emerging'; c.x = c.hx; c.y = c.hy; }
        break;
      case 'emerging':
        c.s = Math.min(1, c.s + 0.05 * dt);
        if (c.s >= 1) { c.state = 'out'; c.timer = rand(2.5, 6); c.tx = c.hx + rand(-44, 44); }
        break;
      case 'out': {
        const dx = c.tx - c.x;
        if (Math.abs(dx) > 1.5) { c.x += Math.sign(dx) * 0.8 * dt; c.leg += 0.5 * dt; c.face = Math.sign(dx); }
        else if (Math.random() < 0.01 * dt) c.tx = c.hx + rand(-44, 44);
        c.timer -= sec;
        if (c.timer <= 0) c.state = 'diving';
        break;
      }
      case 'diving': {
        const dx = c.hx - c.x;
        if (Math.abs(dx) > 2) { c.x += Math.sign(dx) * Math.min(Math.abs(dx), 2.6 * dt); c.leg += 0.9 * dt; }
        else { c.s -= 0.09 * dt; if (c.s <= 0) { c.state = 'hidden'; c.timer = Math.max(c.timer, rand(3, 8)); } }
        break;
      }
    }
  }
}

function drawSandCrab(c, x, y, s, leg) {
  c.save(); c.translate(x, y); c.scale(0.5 * s, 0.5 * s);
  c.strokeStyle = '#b98a5c'; c.lineWidth = 2.4; c.lineCap = 'round';
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
    const a = Math.sin(leg + i * 1.4 + (sd > 0 ? 1.4 : 0)) * 3;
    c.beginPath(); c.moveTo(sd * 7, i * 3 - 1); c.quadraticCurveTo(sd * 14, i * 3 - 4 + a, sd * 18, i * 3 + 4 + a); c.stroke();
  }
  c.fillStyle = '#f2d9b0'; c.beginPath(); c.ellipse(0, 0, 11, 8, 0, 0, TAU); c.fill();
  c.fillStyle = '#e6c596'; c.beginPath(); c.ellipse(0, 2, 9, 4.5, 0, 0, TAU); c.fill();
  c.strokeStyle = '#a77b4f'; c.lineWidth = 1.6;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 4, -6); c.lineTo(sd * 5, -12); c.stroke(); c.fillStyle = '#2a1e12'; c.beginPath(); c.arc(sd * 5, -13, 2.2, 0, TAU); c.fill(); }
  c.restore();
}

/* ---------- footprints ---------- */
export function trackCrab() {
  if (!S.fishOn || !F.land || S.diveOpen) { lastPrint = null; return; }
  const x = F.x, y = F.y + S.y;
  if (y > L.wl - 4) return;
  if (!lastPrint) { lastPrint = { x, y, side: 1 }; return; }
  const dx = x - lastPrint.x, dy = y - lastPrint.y, d = Math.hypot(dx, dy);
  if (d < 13) return;
  const ang = Math.atan2(dy, dx), nx = -Math.sin(ang), ny = Math.cos(ang);
  for (const sd of [-1, 1]) {
    const o = 9 + lastPrint.side * 2;
    prints.push({ x: x + nx * o * sd + rand(-1.5, 1.5), y: y + ny * o * sd + rand(-1.5, 1.5), ang: ang + rand(-0.4, 0.4), a: 1 });
  }
  lastPrint = { x, y, side: -lastPrint.side };
  while (prints.length > 200) prints.shift();
}

/* ---------- update ---------- */
export function updateBeach(dt) {
  if (S.y > L.wl + S.H * 0.3 || !wet.length) return;   // off screen: nothing to do
  const t = S.t, sec = dt / 60;
  // wet sheen buckets: remember the highest reach and when water last touched it
  for (let i = 0; i < wet.length; i++) {
    const b = wet[i], h = runup(i * BW, t);
    b.h = h;
    if (h > b.reach) b.reach = h;
    if (h >= b.reach - 3) b.touch = t;
    if (t - b.touch > 3.2) b.reach = h;
  }
  // footprints: washed away by the run-up, slowly fade anyway
  for (let i = prints.length - 1; i >= 0; i--) {
    const p = prints[i];
    if (p.y > L.wl - bucketH(p.x)) p.a -= 0.12 * dt;
    p.a -= 0.0005 * dt;
    if (p.a <= 0) prints.splice(i, 1);
  }
  // the name: the run-up smooths away whatever part of the groove it covers (by area, the way
  // water really does it, not letter by letter); the groove comes back slowly once the sand drains
  if (nameBox && nameImg) {
    const base = nameBox.top + nameBox.h * 0.5 + nameBox.fs * 0.33, lh = nameBox.fs * 0.72;
    for (let i = 0; i < strips.length; i++) {
      const s = strips[i], x = nameBox.left - NPAD + (i + 0.5) * BW;
      const cover = (bucketH(x) - (L.wl - base)) / lh;
      if (cover > 0.04) { s.e = Math.max(s.e, clamp(cover * 2.4)); s.washT = t; }
      else if (s.e > 0 && t > s.washT + 3) s.e = Math.max(0, s.e - 0.006 * dt);
    }
  }
  // foam bubbles along the waterline
  if (foam.length < 70 && Math.random() < 0.6 * dt) {
    const x = Math.random() * S.W;
    foam.push({ x, y: L.wl - runup(x, t) + rand(-1, 5), r: rand(0.8, 2.6), life: rand(0.5, 1.6), age: 0, pop: 0 });
  }
  for (let i = foam.length - 1; i >= 0; i--) {
    const f = foam[i];
    f.age += sec;
    if (f.age > f.life) { f.pop += sec / 0.16; if (f.pop >= 1) foam.splice(i, 1); }
  }
  updateCrabs(dt);
}

/* ---------- footprints (front canvas) ----------
   Drawn above the page, so the crab's tracks run straight across the name and the
   intro text as well as the open sand: everything on the beach is the same surface. */
export function drawPrints(c) {
  if (!prints.length || S.y > L.wl + 40) return;
  for (const p of prints) {
    const y = p.y - S.y; if (y < -10 || y > S.H + 10) continue;
    c.save(); c.translate(p.x, y); c.rotate(p.ang);
    if (p.dent) {
      const r = p.dent;
      c.fillStyle = `rgba(255,248,230,${0.5 * p.a})`; c.beginPath(); c.ellipse(0.6, 1.6, r * 1.15, r * 0.62, 0, 0, TAU); c.fill();   // pushed-up rim
      const g = c.createRadialGradient(0, -0.8, 0, 0, -0.8, r);
      g.addColorStop(0, `rgba(110,76,38,${0.42 * p.a})`); g.addColorStop(1, `rgba(110,76,38,0)`);
      c.fillStyle = g; c.beginPath(); c.ellipse(0, -0.8, r, r * 0.55, 0, 0, TAU); c.fill();
      c.restore(); continue;
    }
    c.fillStyle = `rgba(255,248,230,${0.45 * p.a})`; c.beginPath(); c.ellipse(0.8, 1, 2.7, 1.3, 0, 0, TAU); c.fill();
    c.fillStyle = `rgba(100,68,32,${0.5 * p.a})`; c.beginPath(); c.ellipse(0, 0, 2.5, 1.15, 0, 0, TAU); c.fill();
    c.restore();
  }
}

/* ---------- draw (on the back canvas) ---------- */
// The groove is drawn once to its own canvas, then blitted strip by strip with each strip's erosion.
function paintName() {
  nameImg = null; strips = [];
  if (!nameBox || !nameText) return;
  const fs = nameBox.fs, dpr = S.DPR, font = `300 ${fs}px "Geist", system-ui, sans-serif`, ls = `${(-0.06 * fs).toFixed(1)}px`;
  const m = document.createElement('canvas').getContext('2d'); m.font = font; m.letterSpacing = ls;
  const w = Math.ceil(m.measureText(nameText).width + NPAD * 2), h = Math.ceil(fs * 1.25);
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
  const c = cv.getContext('2d'); c.scale(dpr, dpr); c.font = font; c.letterSpacing = ls; c.textBaseline = 'alphabetic';
  const base = fs * 0.95;
  c.fillStyle = 'rgba(255,249,232,.7)'; c.fillText(nameText, NPAD + 1.6, base + 2);   // lip of pushed-up sand
  c.fillStyle = 'rgba(112,78,38,.5)'; c.fillText(nameText, NPAD, base);               // the groove
  c.fillStyle = 'rgba(70,46,18,.22)'; c.fillText(nameText, NPAD - 1, base - 1.3);     // shadowed upper wall
  nameImg = { cv, w, h, base };
  strips = Array.from({ length: Math.ceil(w / BW) }, () => ({ e: 0, washT: -99 }));
}

function drawName(c) {
  if (!nameBox || !nameImg) return;
  const { cv, w, h, base } = nameImg, dpr = S.DPR;
  const x0 = nameBox.left - NPAD, y0 = nameBox.top + nameBox.h * 0.5 + nameBox.fs * 0.33 - base - S.y;
  for (let i = 0; i < strips.length; i++) {
    const a = 1 - strips[i].e; if (a < 0.01) continue;
    const sx = i * BW, sw = Math.min(BW, w - sx);
    c.globalAlpha = a;
    c.drawImage(cv, sx * dpr, 0, sw * dpr, h * dpr, x0 + sx, y0, sw, h);
  }
  c.globalAlpha = 1;
}

// A press into the sand: a click leaves a shallow dent with a rim, washed away like the footprints.
export function pressSand(x, wy) {
  prints.push({ x, y: wy, ang: rand(0, 3), a: 1, dent: rand(6, 9) });
  while (prints.length > 200) prints.shift();
}

export function drawBeach(c) {
  const top = S.y;
  if (!sand || top > L.wl + 90) return;
  const W = S.W, wlS = L.wl - top, t = S.t;
  c.drawImage(sand, 0, -top, sand.width / S.DPR, sand.height / S.DPR);

  drawName(c);

  // wet sheen: darker glossy band between the current front and the highest recent reach
  for (let i = 0; i < wet.length; i++) {
    const b = wet[i], a = clamp(1 - (t - b.touch) / 3);
    if (a <= 0.01 || b.reach <= b.h + 1) continue;
    const y0 = wlS - b.reach, y1 = wlS - Math.max(b.h, -8);
    c.fillStyle = `rgba(120,86,44,${0.24 * a})`; c.fillRect(i * BW - BW / 2, y0, BW + 0.5, y1 - y0);
    c.fillStyle = `rgba(255,252,240,${0.22 * a})`; c.fillRect(i * BW - BW / 2, y0, BW + 0.5, Math.min(5, y1 - y0));
  }

  // sand crabs and their holes
  for (const k of crabs) {
    const hy = k.hy - top; if (hy < -20 || hy > S.H + 20) continue;
    c.fillStyle = 'rgba(90,62,30,.5)'; c.beginPath(); c.ellipse(k.hx, hy, 7, 3.6, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,248,230,.45)'; c.beginPath(); c.ellipse(k.hx, hy + 2.2, 7.5, 2, 0, 0, Math.PI); c.fill();
    if (k.s > 0.02) drawSandCrab(c, k.x, k.y - top - 3 * k.s, k.s, k.leg);
  }

  // the waves themselves: see-through over the sand at the front, deepening into the sea colour
  const sea = colorAt(L.wl + UNDER), bottom = wlS + UNDER + 2;
  for (let k = TRAINS.length - 1; k >= 0; k--) {
    const tr = TRAINS[k];
    const g = c.createLinearGradient(0, wlS - S.H * 0.15, 0, bottom);
    if (k) { g.addColorStop(0, tr.fill + '.5)'); g.addColorStop(0.7, tr.fill + '.4)'); g.addColorStop(1, tr.fill + '0)'); }
    else { g.addColorStop(0, tr.fill + '.55)'); g.addColorStop(0.55, tr.fill + '.6)'); g.addColorStop(0.8, rgb(sea, 0.5)); g.addColorStop(1, rgb(sea, 0)); }
    c.beginPath(); c.moveTo(-10, bottom);
    for (let x = -10; x <= W + 10; x += 10) c.lineTo(x, wlS - trainH(tr, x, t));
    c.lineTo(W + 10, bottom); c.closePath();
    c.fillStyle = g; c.fill();
    c.beginPath();
    for (let x = -10; x <= W + 10; x += 10) { const y = wlS - trainH(tr, x, t) + 1.5; x > -10 ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.strokeStyle = `rgba(255,255,255,${tr.foam * 0.75})`; c.lineWidth = k ? 1.5 : 2.5; c.lineCap = 'round'; c.stroke();
  }

  // foam bubbles popping
  for (const f of foam) {
    const y = f.y - top;
    if (f.pop > 0) { c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - f.pop)})`; c.lineWidth = 0.8; c.beginPath(); c.arc(f.x, y, f.r * (1 + f.pop * 2.5), 0, TAU); c.stroke(); }
    else { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.beginPath(); c.arc(f.x, y, f.r, 0, TAU); c.stroke(); }
  }
}
