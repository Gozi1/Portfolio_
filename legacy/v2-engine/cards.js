// Cards that belong to the water instead of floating above it.
//  - Material: each card is an object of its zone (materials.js): sea glass in the shallows,
//    reef stone below, nothing but light in the twilight. No floating-UI drop shadow.
//  - Grounding: each card casts a soft shadow onto the seabed below it, and shades the
//    water column under it (back canvas).
//  - Light: drifting caustics are projected onto the cards from the surface (front canvas).
//  - Occlusion: foreground plants pass in front of them (terrain.js, front canvas).
//  - Physics: cards are heavy objects in water. The fish bumping into one hands it some of
//    its momentum (and a little spin if it hits off-centre); water drag slows it and it drifts
//    slowly back to its place. The shared current sways them very slightly.
import { S, L, colorAt, depthAt } from './world.js';
import { F } from './cursor.js';
import { current } from './current.js';
import { clamp, shade, $$, TAU, reduced } from './util.js';
import { material, MATERIAL_OF } from './materials.js';

// How heavy each zone's objects feel: glass drifts a little, stone barely, glowing text most.
// a = idle sway (px), r = idle roll (deg), push = how much the fish moves it.
const MASS = {
  shallows: { ax: 6, ay: 9, r: 0.9, push: 1 },
  reef: { ax: 3, ay: 4.5, r: 0.45, push: 0.55 },
  twilight: { ax: 9, ay: 12, r: 1.4, push: 1.4 },
};

// How each zone's panel relates to its water: a touch lighter in the shallows, darker below.
const PANEL = { shallows: 0.16, reef: -0.38, twilight: -0.55 };

const cards = [];
const glowEls = [];
let caustic = null, pattern = null;

export function initCards() {
  cards.length = 0;
  for (const el of $$('.card')) {
    const zone = el.closest('.zone').id;
    cards.push({
      el, track: el.parentElement, zone,
      lit: 0, litShown: -1, always: el.dataset.always === 'true',
      x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, seed: Math.random() * 6.28, moving: false,
      ox: 0, oy: 0, w: 0, h: 0, tl: 0, tt: 0, depth: 0, left: 0, top: 0, vis: false,
    });
  }
  glowEls.length = 0;
  for (const el of $$('[data-glow]')) glowEls.push({ el, x: 0, y: 0, hw: 0, g: 0, shown: -1 });
  caustic = makeCaustic();
  pattern = null;
}

export function measureCards() {
  const trackPos = new Map();
  for (const c of cards) {
    let tp = trackPos.get(c.track);
    if (!tp) { const r = c.track.getBoundingClientRect(); tp = { left: r.left, top: r.top + scrollY }; trackPos.set(c.track, tp); }
    c.tl = tp.left; c.tt = tp.top;
    c.ox = c.el.offsetLeft; c.oy = c.el.offsetTop; c.w = c.el.offsetWidth; c.h = c.el.offsetHeight;
    const cy = c.tt + c.oy + c.h / 2;
    c.depth = depthAt(cy).n;
    c.el.style.setProperty('--murk', clamp((c.depth - 0.05) * 0.9).toFixed(3));
    c.el.style.setProperty('--panel', shade(colorAt(cy), PANEL[c.zone] ?? -0.3).map(v => v | 0).join(','));
    // the object itself: sea glass in the shallows, reef stone below (none in the twilight)
    const kind = MATERIAL_OF[c.zone];
    if (kind) {
      const inner = c.el.firstElementChild, w = inner.offsetWidth, h = inner.offsetHeight, key = `${w}x${h}`;
      if (key !== c.matKey) {
        c.matKey = key;
        material(kind, w, h, c.seed, colorAt(cy)).then(url => {
          if (c.matKey !== key) return;
          inner.style.backgroundImage = `url("${url}")`;
          inner.classList.add('mat');
        });
      }
    }
  }
  for (const g of glowEls) {
    const r = g.el.getBoundingClientRect();
    g.x = r.left + r.width / 2; g.y = r.top + scrollY + r.height / 2; g.hw = r.width / 2;
  }
}

// A tiling caustic texture (bright thin contour lines), generated once.
function makeCaustic() {
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d'), id = x.createImageData(N, N), d = id.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N * TAU, v = j / N * TAU;
    const s = (Math.sin(2 * u + 1.6 * Math.sin(3 * v + 0.5)) + Math.sin(3 * v + 1.3 * Math.sin(2 * u + 1.1)) + Math.sin(u + 2 * v + Math.sin(2 * u - v))) / 3;
    const val = Math.pow(clamp(1 - Math.abs(s) * 1.6), 7);
    const k = (j * N + i) * 4; d[k] = 225; d[k + 1] = 250; d[k + 2] = 255; d[k + 3] = val * 255;
  }
  x.putImageData(id, 0, 0);
  return cv;
}

const rectDist = (px, py, c) => {
  const l = c.left + c.x, t = c.top + c.y;
  const dx = Math.max(l - px, 0, px - (l + c.w)), dy = Math.max(t - py, 0, py - (t + c.h));
  return Math.hypot(dx, dy);
};

function physics(c, dt) {
  const l = c.left + c.x, t = c.top + c.y, cx = l + c.w / 2, cy = t + c.h / 2;
  // the fish bumps into the card: momentum transfer, plus torque if it hits off-centre
  const M = MASS[c.zone] || MASS.shallows;
  if (S.fishOn && !F.land && !S.diveOpen && F.speed > 0.4) {
    const m = 12;
    if (F.x > l - m && F.x < l + c.w + m && F.y > t - m && F.y < t + c.h + m) {
      const k = 0.012 * M.push * dt;
      c.vx += F.vx * k; c.vy += F.vy * k;
      c.vr += ((F.x - cx) * F.vy - (F.y - cy) * F.vx) * 0.000018 * M.push * dt;
    }
  }
  // the water itself: a slow swell passing through the row (neighbours move together, a little
  // out of step), plus the shared current. Objects never sit perfectly still.
  const wy = cy + S.y, T = S.t;
  const hx = (Math.sin(T * 0.31 + cx * 0.004 + wy * 0.001) * 0.7 + Math.sin(T * 0.13 + c.seed) * 0.3) * M.ax;
  const hy = (Math.sin(T * 0.42 + cx * 0.005 + c.seed * 0.5) * 0.75 + Math.sin(T * 0.19 + c.seed * 2.1) * 0.25) * M.ay;
  const hr = Math.sin(T * 0.27 + c.seed * 1.3 + cx * 0.003) * M.r;
  const [fx, fy] = current(cx, wy, T);
  c.vx += fx * 0.003 * dt; c.vy += fy * 0.003 * dt;
  // heavy and slow: weak pull towards the swelling rest position, strong water drag
  c.vx -= (c.x - hx) * 0.0025 * dt; c.vy -= (c.y - hy) * 0.0025 * dt; c.vr -= (c.rot - hr) * 0.003 * dt;
  const d = Math.pow(0.965, dt), dr = Math.pow(0.95, dt);
  c.vx *= d; c.vy *= d; c.vr *= dr;
  c.x = clamp(c.x + c.vx * dt, -140, 140); c.y = clamp(c.y + c.vy * dt, -70, 70); c.rot = clamp(c.rot + c.vr * dt, -3, 3);
  c.el.style.transform = `translate3d(${c.x.toFixed(2)}px,${c.y.toFixed(2)}px,0) rotate(${c.rot.toFixed(3)}deg)`;
}

// A pressure pulse in the water (a click): cards within reach are pushed away from it.
export function pushCards(x, y, strength, reach) {
  if (reduced) return;
  for (const c of cards) {
    if (!c.vis) continue;
    const cx = c.left + c.x + c.w / 2, cy = c.top + c.y + c.h / 2;
    const d = rectDist(x, y, c), k = clamp(1 - d / reach) * strength * (MASS[c.zone] || MASS.shallows).push;
    if (k <= 0) continue;
    const dx = cx - x, dy = cy - y, l = Math.hypot(dx, dy) || 1;
    c.vx += dx / l * k * 1.6; c.vy += dy / l * k * 1.6;
    c.vr += (dx > 0 ? 1 : -1) * k * 0.05;
  }
}

export function updateCards(dt) {
  for (const c of cards) {
    c.left = c.tl + c.ox - (c.track._sl || 0);
    c.top = c.tt + c.oy - S.y;
    c.vis = c.top < S.H + 200 && c.top + c.h > -200 && c.left < S.W + 60 && c.left + c.w > -60;
    if (c.vis && !reduced) physics(c, dt);
    if (!c.vis || c.zone !== 'twilight') continue;
    // twilight: a cold edge light comes up near the lure or the pointer (content always stays readable)
    let target = c.always ? 1 : 0;
    if (S.hasMouse) target = Math.max(target, clamp(1 - rectDist(S.mx, S.my, c) / 200));
    if (S.fishOn && !F.land && F.lure > 0.05) target = Math.max(target, clamp(1 - rectDist(F.lx, F.ly, c) / 240) * clamp(F.lure * 1.6));
    if (c.el.matches(':focus-within')) target = 1;
    c.lit = clamp(c.lit + (target - c.lit) * (target > c.lit ? 0.1 : 0.03) * dt);
    if (Math.abs(c.lit - c.litShown) > 0.01) { c.el.style.setProperty('--lit', c.lit.toFixed(3)); c.litShown = c.lit; }
  }

  // deep: contact links glow faintly and brighten in the lure's light (or near the pointer if the fish is off)
  for (const g of glowEls) {
    const gy = g.y - S.y;
    if (gy < -100 || gy > S.H + 100) continue;
    const dist = (px, py) => Math.hypot(Math.max(0, Math.abs(px - g.x) - g.hw), py - gy);
    let target = 0;
    if (S.fishOn && !F.land && F.lure > 0.05) target = clamp(1 - dist(F.lx, F.ly) / 240) * F.lure;
    else if (S.hasMouse) target = clamp(1 - dist(S.mx, S.my) / 200) * 0.85;
    if (g.el.matches(':hover, :focus-visible')) target = Math.max(target, 0.9);
    g.g += (target - g.g) * 0.1 * dt;
    if (Math.abs(g.g - g.shown) > 0.01) { g.el.style.setProperty('--glow', g.g.toFixed(3)); g.shown = g.g; }
  }
}

// Back canvas: the water column under each card is shaded, and its shadow lands on the seabed.
export function drawCardShadows(ctx) {
  for (const c of cards) {
    if (c.left + c.w < -60 || c.left > S.W + 60 || !MATERIAL_OF[c.zone]) continue;   // light casts no shadow
    const floor = L.floors[c.zone]; if (floor == null) continue;
    const bottom = c.top + c.y + c.h, fy = floor - S.y, gap = fy - bottom;
    if (gap < 0 || bottom > S.H + 40 || fy < -40) continue;
    const k = clamp(1 - gap / (S.H * 0.9)) * (c.zone === 'shallows' ? 1 : 0.8);
    const cx = c.left + c.x + c.w / 2;
    // soft contact shadow on the seabed, wider and fainter the further away it is
    const rw = c.w * (0.5 + gap / S.H * 0.35), rh = 10 + gap * 0.04;
    ctx.save(); ctx.translate(cx, fy + 6); ctx.scale(1, rh / rw);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rw);
    g.addColorStop(0, `rgba(0,16,36,${0.32 * k})`); g.addColorStop(1, 'rgba(0,16,36,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rw, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

// Front canvas: sunlight caustics drifting across the cards, fading out with depth.
export function drawCardsFront(ctx) {
  if (!caustic) return;
  if (!pattern) pattern = ctx.createPattern(caustic, 'repeat');
  if (!pattern.setTransform) return;
  for (const c of cards) {
    if (!c.vis) continue;
    const ci = clamp(1 - c.depth / 0.5);
    if (ci <= 0.02) continue;
    ctx.save();
    ctx.translate(c.left + c.x + c.w / 2, c.top + c.y + c.h / 2); ctx.rotate(c.rot * Math.PI / 180); ctx.translate(-c.w / 2, -c.h / 2);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(16, 16, c.w - 32, c.h - 32, 28); else ctx.rect(16, 16, c.w - 32, c.h - 32);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16 * ci;
    for (const [ox, oy, s] of [[S.t * 10, S.t * 6, 2.4], [-S.t * 8, S.t * 9, 1.8]]) {
      pattern.setTransform(new DOMMatrix([s, 0, 0, s, ox - c.left, oy - c.top * 0.4]));   // anchored to the world, not the card
      ctx.fillStyle = pattern; ctx.fillRect(0, 0, c.w, c.h);
    }
    ctx.restore();
  }
}
