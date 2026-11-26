// Crab + fish cursor, ported from v1. Behaviour unchanged except:
//  - drift now comes from the shared current (current.js)
//  - the fish leaves a faint wake line on the front canvas
//  - the anglerfish lure starts a little higher, so it can light the twilight cards
import { S, L, depthAt } from './world.js';
import { current } from './current.js';
import { burst, B } from './bubbles.js';
import { clamp, lerp, rgb, shade, mixStops } from './util.js';

export const F = { x: innerWidth * 0.5, y: innerHeight * 0.6, vx: 0, vy: 0, ang: 0, tail: 0, land: true, lx: -999, ly: -999, lure: 0, deep: 0, speed: 0 };
const FISH_COLS = [[0, [255, 138, 66]], [0.35, [255, 208, 64]], [0.65, [120, 205, 255]], [1, [38, 56, 92]]];
const trail = [];

export function nudgeFish(x, y) {
  const dx = x - F.x, dy = y - F.y, d = Math.hypot(dx, dy) || 1;
  F.vx += dx / d * 5; F.vy += dy / d * 5;
}

// v1 behaviour, about 30% quicker (top speed and acceleration) so it lags less.
const SPEED = 1.3;

export function updateFish(dt) {
  let tx = S.mx, ty = S.my;
  const W = S.W, H = S.H;
  if (!S.hasMouse) { tx = W * 0.5 + Math.sin(S.t * 0.4) * W * 0.25; ty = H * 0.55 + Math.sin(S.t * 0.7) * H * 0.15; }
  const wy = S.y + F.y, land = wy < L.wl - 6;
  if (land !== F.land) { burst(F.x, F.y, 14, 1.2); F.land = land; trail.length = 0; }
  const deep = depthAt(wy).n;
  const dx = tx - F.x, dy = ty - F.y, dist = Math.hypot(dx, dy) || 1;
  const maxV = (land ? 7 : lerp(10, 5.5, deep)) * SPEED;
  const acc = (land ? 0.9 : lerp(0.75, 0.42, deep)) * SPEED;
  let ax = dx / dist * Math.min(acc, dist * 0.02 * SPEED), ay = dy / dist * Math.min(acc, dist * 0.02 * SPEED);
  if (land) { ax *= 1.3; ay *= 0.45; } // crabs scuttle sideways
  F.vx += ax * dt; F.vy += ay * dt;
  if (!land) {
    const [cx, cy] = current(F.x, wy, S.t);
    F.vx += cx * 0.055 * dt;
    F.vy += cy * 0.085 * dt;
  }
  const damp = Math.pow(land ? 0.8 : 0.9, dt);
  F.vx *= damp; F.vy *= damp;
  const sp = Math.hypot(F.vx, F.vy);
  if (sp > maxV) { F.vx *= maxV / sp; F.vy *= maxV / sp; }
  F.x = clamp(F.x + F.vx * dt, 0, W); F.y = clamp(F.y + F.vy * dt, 0, H);
  F.speed = Math.min(sp, maxV);
  // edge scrolling: the world moves past, so the fish swims into it instead of sitting still
  const ex = S.edge.x, ey = S.edge.y, es = Math.hypot(ex, ey);
  F.tail += (0.14 + (sp + es * 0.6) * 0.09 / SPEED) * dt;   // same tail beat as v1 at the same relative speed
  if (!land && es > 0.6) {
    let d = Math.atan2(ey, ex) - F.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
    F.ang += d * Math.min(1, 0.12 * dt);
  } else if (sp > 0.25 && !land) {
    const target = Math.atan2(F.vy, F.vx);
    let d = target - F.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
    F.ang += d * Math.min(1, 0.15 * dt);
  }
  if (!land && sp > 2.2 && Math.random() < 0.08 * dt) B.push({ x: F.x + Math.cos(F.ang) * 18, y: F.y + Math.sin(F.ang) * 18, r: 1.2 + Math.random() * 2.2, vy: 0.7 + Math.random(), ph: Math.random() * 6, life: 1 });
  F.deep = deep;
  // wake line: points behind the tail, stored in document space so they stay put while you scroll
  if (!land && sp > 0.8) trail.push({ x: F.x - Math.cos(F.ang) * 26, wy: wy - Math.sin(F.ang) * 26, t: S.t });
  while (trail.length && (trail.length > 34 || S.t - trail[0].t > 1.3)) trail.shift();
}

function drawWake(c) {
  if (trail.length < 3) return;
  c.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i], k = clamp(1 - (S.t - b.t) / 1.3);
    c.strokeStyle = `rgba(235,250,255,${0.22 * k * k})`; c.lineWidth = 0.6 + 1.6 * k;
    c.beginPath(); c.moveTo(a.x, a.wy - S.y); c.lineTo(b.x, b.wy - S.y); c.stroke();
  }
}

function drawFish(c, x, y, ang, tail, deep) {
  const col = mixStops(FISH_COLS, deep), s = 17;
  const lure = clamp((deep - 0.58) / 0.14);
  c.save(); c.translate(x, y); c.rotate(ang);
  const flip = Math.cos(ang) < 0; if (flip) c.scale(1, -1);
  // tail
  c.save(); c.translate(-s * 0.85, 0); c.rotate(Math.sin(tail) * 0.45);
  c.fillStyle = rgb(shade(col, -0.18));
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-s * 0.5, -s * 0.2, -s * 0.78, -s * 0.58); c.quadraticCurveTo(-s * 0.55, 0, -s * 0.78, s * 0.58); c.quadraticCurveTo(-s * 0.5, s * 0.2, 0, 0); c.fill();
  c.restore();
  // dorsal
  c.fillStyle = rgb(shade(col, -0.12), 0.95);
  c.beginPath(); c.moveTo(-s * 0.35, -s * 0.42); c.quadraticCurveTo(-s * 0.05, -s * 1.0 + Math.sin(tail * 0.5) * 2, s * 0.35, -s * 0.46); c.closePath(); c.fill();
  // body
  const g = c.createLinearGradient(0, -s * 0.55, 0, s * 0.55);
  g.addColorStop(0, rgb(shade(col, -0.1))); g.addColorStop(0.55, rgb(col)); g.addColorStop(1, rgb(shade(col, 0.5)));
  c.fillStyle = g;
  c.beginPath(); c.moveTo(s, 0); c.bezierCurveTo(s * 0.85, -s * 0.62, -s * 0.5, -s * 0.64, -s * 0.95, 0); c.bezierCurveTo(-s * 0.5, s * 0.6, s * 0.85, s * 0.57, s, 0); c.fill();
  // gill
  c.strokeStyle = rgb(shade(col, -0.3), 0.5); c.lineWidth = 1.2;
  c.beginPath(); c.arc(s * 0.32, 0, s * 0.38, -1.1, 1.1); c.stroke();
  // pectoral fin
  c.save(); c.translate(s * 0.12, s * 0.16); c.rotate(0.6 + Math.sin(tail * 1.3) * 0.35);
  c.fillStyle = rgb(shade(col, 0.25), 0.85); c.beginPath(); c.ellipse(-s * 0.18, 0, s * 0.23, s * 0.08, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  // eye
  c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 0.6, -s * 0.13, s * 0.15, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#0b1a2a'; c.beginPath(); c.arc(s * 0.64, -s * 0.13, s * 0.08, 0, Math.PI * 2); c.fill();
  // anglerfish lure in the deep
  if (lure > 0.01) {
    c.strokeStyle = `rgba(180,220,255,${0.6 * lure})`; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(s * 0.45, -s * 0.44); c.quadraticCurveTo(s * 0.9, -s * 1.4, s * 1.45, -s * 0.98); c.stroke();
    const lg = c.createRadialGradient(s * 1.45, -s * 0.98, 0, s * 1.45, -s * 0.98, s * 1.2);
    lg.addColorStop(0, `rgba(215,255,255,${lure})`); lg.addColorStop(0.25, `rgba(90,230,255,${0.6 * lure})`); lg.addColorStop(1, 'rgba(90,230,255,0)');
    c.fillStyle = lg; c.beginPath(); c.arc(s * 1.45, -s * 0.98, s * 1.2, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  const ly = -s * 0.98 * (flip ? -1 : 1), lx = s * 1.45;
  F.lx = x + lx * Math.cos(ang) - ly * Math.sin(ang);
  F.ly = y + lx * Math.sin(ang) + ly * Math.cos(ang);
  F.lure = lure;
}

// A ghost crab (Ocypode), seen from above: the pale, sand-coloured crab that actually lives on
// tropical beaches. Square-ish carapace, long thin legs that blur when it runs sideways, one
// claw a little bigger than the other, and club-shaped eyes on tall stalks. It casts a soft
// shadow on the sand and is nearly the colour of it, the way the real ones are.
function drawCrab(c, x, y, t, vx) {
  const run = Math.min(1, Math.abs(vx) / 4);
  c.save(); c.translate(x, y); c.rotate(clamp(vx * 0.02, -0.12, 0.12)); c.scale(1.3, 1.3);
  // shadow on the sand
  c.fillStyle = 'rgba(90,64,30,.22)'; c.beginPath(); c.ellipse(2, 4, 15, 9, 0, 0, Math.PI * 2); c.fill();
  // legs: four pairs, thin, jointed, cycling faster as it runs
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
    const ph = t * (2 + run * 6) + i * 1.6 + (sd > 0 ? Math.PI : 0), a = Math.sin(ph) * (1.5 + run * 2.5);
    const bx = sd * 7, by = -3 + i * 2.6, kx = sd * (14 + i * 0.6), ky = by - 3 + a * 0.6 + i * 0.6, fx = sd * (19 + i), fy = by + 4 + a + i * 1.2;
    c.strokeStyle = 'rgba(176,150,108,.95)'; c.lineWidth = 1.7;
    c.beginPath(); c.moveTo(bx, by); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
    c.strokeStyle = 'rgba(236,224,196,.6)'; c.lineWidth = 0.6;   // light catching the upper edge of each leg
    c.beginPath(); c.moveTo(bx, by - 0.5); c.lineTo(kx, ky - 0.6); c.stroke();
  }
  // claws: the right one bigger
  for (const sd of [-1, 1]) {
    const big = sd > 0 ? 1.25 : 0.9;
    c.strokeStyle = 'rgba(176,150,108,.95)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(sd * 6, -6); c.lineTo(sd * 9, -11); c.stroke();
    const cg = c.createRadialGradient(sd * 10 - 1, -14, 0.5, sd * 10, -13, 4.5 * big);
    cg.addColorStop(0, '#f1e5c9'); cg.addColorStop(1, '#bfa47a');
    c.fillStyle = cg; c.beginPath(); c.ellipse(sd * 10, -13.5, 3 * big, 4 * big, sd * 0.35, 0, Math.PI * 2); c.fill();
  }
  // carapace: squarish, domed, a faint H-shaped groove
  const g = c.createRadialGradient(-2, -3, 1, 0, 0, 12);
  g.addColorStop(0, '#f3e8cf'); g.addColorStop(0.65, '#e0cda5'); g.addColorStop(1, '#bea47a');
  c.fillStyle = g;
  c.beginPath();
  if (c.roundRect) c.roundRect(-9, -7.5, 18, 14.5, [6, 6, 5, 5]); else c.ellipse(0, 0, 9, 7.5, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(150,120,80,.35)'; c.lineWidth = 0.7;
  c.beginPath(); c.moveTo(-3, -4); c.quadraticCurveTo(0, 1, -3, 5); c.moveTo(3, -4); c.quadraticCurveTo(0, 1, 3, 5); c.stroke();
  // eye stalks: tall, with dark club-shaped tips
  for (const sd of [-1, 1]) {
    const sway = Math.sin(t * 1.3 + sd) * 0.6;
    c.strokeStyle = 'rgba(200,180,140,1)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(sd * 3.5, -7); c.lineTo(sd * 4.5 + sway, -12.5); c.stroke();
    c.fillStyle = '#2e261c'; c.beginPath(); c.ellipse(sd * 4.6 + sway, -13.4, 1.3, 1.9, 0, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

export function drawCursor(c) {
  if (!S.fishOn) { F.lure = 0; return; }
  if (F.land) { F.lure = 0; drawCrab(c, F.x, F.y, F.tail, F.vx); }
  else { drawWake(c); drawFish(c, F.x, F.y, F.ang, F.tail, F.deep || 0); }
  if (S.hasMouse) {
    const r = S.hover ? 13 : 5, onLand = S.y + S.my < L.wl;
    c.strokeStyle = onLand ? 'rgba(74,52,24,.85)' : (depthAt(S.y + S.my).n < 0.2 ? 'rgba(4,48,77,.85)' : 'rgba(225,245,255,.9)');
    c.lineWidth = 1.5; c.beginPath(); c.arc(S.mx, S.my, r, 0, Math.PI * 2); c.stroke();
    if (S.hover) { c.beginPath(); c.arc(S.mx, S.my, 2, 0, Math.PI * 2); c.fillStyle = c.strokeStyle; c.fill(); }
  }
}
