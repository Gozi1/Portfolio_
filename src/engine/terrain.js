// The seabed, kept quiet: soft silhouettes in the water's own colour.
// Each strip is three screens wide and tiles (ridges are sums of sines whose periods divide
// the strip width).
//   far silhouettes: parallax 0.15 (rock shelves, a sunken ship in the haze)
//   mid terrain:     parallax 0.4  (seabed ridge, kelp silhouettes, faint living light)
import { S, L, colorAt } from './world.js';
import { current } from './current.js';
import { rgb, shade, mix, hash, TAU } from './util.js';

export const FAR = 0.15, MID = 0.4;
export const stripW = () => S.W * 3;

// Screen x of a strip-space point u at a given parallax, or null if off screen.
export function stripX(u, par, margin = 200) {
  const SW = stripW();
  let x = ((u - S.camX * par) % SW + SW) % SW;
  if (x > S.W + margin) x -= SW;
  return x < -margin ? null : x;
}

function ridge(wx, seed, amp) {
  const k = TAU / stripW();
  return amp * (0.5 * Math.sin(wx * k * 2 + seed) + 0.3 * Math.sin(wx * k * 5 + seed * 2.3) + 0.2 * Math.sin(wx * k * 11 + seed * 4.1) + 0.08 * Math.sin(wx * k * 23 + seed));
}

const ZT = [
  { id: 'shallows', seed: 1.1, far: 'shelf', mid: 'sand' },
  { id: 'reef', seed: 2.6, far: 'shelf', mid: 'reef' },
  { id: 'twilight', seed: 4.3, far: 'ship', mid: 'rock' },
];
const MID_AMP = () => S.H * 0.045;

let kelp = [], glows = [];
export const kelpList = () => kelp;

export function buildTerrain() {
  const SW = stripW(), H = S.H;
  kelp = [];
  for (let i = 0; i < 9; i++) {
    const cl = Math.floor(i / 3);
    kelp.push({ u: SW * (cl / 3 + 0.08 + (i % 3) * 0.018 + hash(i + 0.5) * 0.015), h: H * (0.55 + hash(i * 3.1) * 0.5), ph: i * 1.7, w: 9 - (i % 3) * 2 });
  }
  glows = Array.from({ length: 10 }, (_, i) => ({ u: SW * (i + hash(i * 4.1)) / 10, ph: i * 2.1 }));
}

function band(c, sy, seed, amp, par, lift, top, bottom, depth) {
  const off = S.camX * par;
  c.beginPath(); c.moveTo(-10, sy + depth);
  for (let x = -10; x <= S.W + 16; x += 14) c.lineTo(x, sy - lift + ridge(x + off, seed, amp));
  c.lineTo(S.W + 16, sy + depth); c.closePath();
  const g = c.createLinearGradient(0, sy - lift - amp, 0, sy + depth);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.fillStyle = g; c.fill();
}

/* ---------- far silhouettes ---------- */
export function drawFar(c) {
  const H = S.H;
  for (const z of ZT) {
    const fy = L.floors[z.id]; if (fy == null) continue;
    const sy = fy - S.y; if (sy < -H * 0.6 || sy > H * 1.35) continue;
    const col = shade(colorAt(fy - H * 0.35), -0.28);
    band(c, sy, z.seed, H * 0.13, FAR, H * 0.2, rgb(col, 0.32), rgb(col, 0), H * 0.55);
    if (z.far === 'ship') drawShip(c, sy, col, z.seed);
  }
}

function drawShip(c, sy, col, seed) {
  const u = stripW() * 0.62, x = stripX(u, FAR, 420); if (x === null) return;
  const y = sy - S.H * 0.2 + ridge(u, seed, S.H * 0.13) + 4;
  const s = Math.min(1.2, Math.max(0.6, S.W / 1100));
  c.save(); c.translate(x, y); c.rotate(-0.09); c.scale(s, s);
  c.fillStyle = rgb(shade(col, -0.25), 0.35);
  c.beginPath(); c.moveTo(-190, -40); c.lineTo(170, -46); c.quadraticCurveTo(205, -46, 216, -72); c.lineTo(200, -10); c.quadraticCurveTo(120, 18, -150, 12); c.quadraticCurveTo(-186, 5, -190, -40); c.closePath(); c.fill();
  c.fillRect(-120, -80, 92, 40);
  c.strokeStyle = rgb(shade(col, -0.25), 0.3); c.lineWidth = 5;
  c.beginPath(); c.moveTo(-20, -44); c.lineTo(-12, -196); c.moveTo(-60, -150); c.lineTo(30, -158); c.moveTo(92, -46); c.lineTo(104, -124); c.lineTo(130, -108); c.stroke();
  c.restore();
}

/* ---------- mid terrain ---------- */
export function kelpBase(k) {
  const x = stripX(k.u, MID, 160); if (x === null) return null;
  const sy = L.floors.reef - S.y;
  return [x, sy + ridge(k.u, 2.6 + 0.5, MID_AMP()) + 10];
}

export function kelpPoint(k, f, base) {
  const [bx, by] = base;
  const cur = current(bx, by + S.y, S.t)[0];
  return [bx + (Math.sin(S.t * 0.6 + k.ph + f * 2.4) * (14 + S.storm * 30) + cur * 18) * f, by - k.h * f];
}

// Kelp as silhouettes: darker than the water, fading as it rises into it (atmospheric haze).
function drawKelp(c, water) {
  const dark = shade(water, -0.45);
  c.lineCap = 'round';
  for (const k of kelp) {
    const b = kelpBase(k); if (!b) continue;
    if (b[1] - k.h > S.H + 40 || b[1] < -60) continue;
    const segs = 16;
    let [px, py] = b;
    for (let i = 1; i <= segs; i++) {
      const f = i / segs, [nx, ny] = kelpPoint(k, f, b);
      c.strokeStyle = rgb(dark, 0.55 * (1 - f * 0.75));
      c.lineWidth = k.w * (1 - f * 0.6);
      c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
      if (i % 3 === 0) {
        c.fillStyle = rgb(dark, 0.4 * (1 - f * 0.75));
        c.beginPath(); c.ellipse(nx + (i % 2 ? 8 : -8), ny, 9, 3.5, (i % 2 ? 0.6 : -0.6) + Math.sin(S.t * 0.6 + i) * 0.15, 0, TAU); c.fill();
      }
      px = nx; py = ny;
    }
  }
}

function drawGlows(c, sy, seed) {
  const amp = MID_AMP();
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const g of glows) {
    const x = stripX(g.u, MID, 20); if (x === null) continue;
    const y = sy + ridge(g.u, seed, amp) - 2, a = 0.18 + 0.15 * Math.sin(S.t * 0.9 + g.ph);
    c.fillStyle = `rgba(110,220,255,${a * 0.2})`; c.beginPath(); c.arc(x, y - 4, 7, 0, TAU); c.fill();
    c.fillStyle = `rgba(200,250,255,${a})`; c.beginPath(); c.arc(x, y - 4, 1.2, 0, TAU); c.fill();
  }
  c.restore();
}

// Restrained on purpose: the environment sets the mood, it doesn't compete with the page.
export function drawMid(c) {
  const H = S.H;
  for (const z of ZT) {
    const fy = L.floors[z.id]; if (fy == null) continue;
    const sy = fy - S.y, reach = z.mid === 'reef' ? H * 1.1 : H * 0.1;   // kelp rises high above the reef floor
    if (sy < -H * 0.5 || sy - reach > H) continue;
    const water = colorAt(fy), seed = z.seed + 0.5, amp = MID_AMP();
    if (z.mid === 'sand') {
      const sandC = mix(shade(water, -0.15), [150, 140, 110], 0.18);
      band(c, sy, seed, amp, MID, 0, rgb(sandC, 0.7), rgb(sandC, 0), H * 0.45);
    } else if (z.mid === 'reef') {
      drawKelp(c, water);
      band(c, sy, seed, amp, MID, 0, rgb(shade(water, -0.35), 0.85), rgb(shade(water, -0.35), 0), H * 0.45);
    } else {
      band(c, sy, seed, amp, MID, 0, rgb(shade(water, -0.5), 0.9), rgb(shade(water, -0.5), 0), H * 0.45);
      drawGlows(c, sy, seed);
    }
  }
}
