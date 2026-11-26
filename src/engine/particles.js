// Bubbles, motes, marine snow and plankton glow, split about 3:1 between the
// back canvas (parallax 0.3–0.7) and the front canvas (1.2–1.5, crossing over the cards).
import { S, L, depthAt } from './world.js';
import { current } from './current.js';
import { F } from './cursor.js';
import { rand, reduced } from './util.js';

const N = reduced ? 30 : (innerWidth < 700 ? 50 : 96);   // fine suspended matter, not a bubble bath
const back = [], front = [];

function spawn(p, y, isFront) {
  p.x = Math.random() * S.W; p.y = y; p.ph = Math.random() * 6.28; p.front = isFront;
  if (isFront) { p.z = 1; p.par = rand(1.2, 1.5); }
  else { p.z = 0.3 + Math.random() * 0.7; p.par = 0.3 + (p.z - 0.3) / 0.7 * 0.4; }
  const d = depthAt(S.y + y).n;
  if (d < 0.5) p.kind = Math.random() < 0.12 ? 'bubble' : 'mote';
  else p.kind = Math.random() < 0.75 ? 'snow' : 'glow';
  const big = isFront ? 1.6 : 1;
  p.r = (p.kind === 'bubble' ? 1.5 + Math.random() * 4 * p.z : p.kind === 'glow' ? 1 + Math.random() * 1.8 : 0.6 + Math.random() * 1.4) * big;
  p.vy = p.kind === 'bubble' ? -(0.3 + Math.random() * 0.9) * p.z * (isFront ? 1.3 : 1) : p.kind === 'snow' ? 0.18 * p.z : (Math.random() - 0.5) * 0.12;
}

export function initParticles() {
  back.length = 0; front.length = 0;
  const nb = Math.round(N * 0.75);
  for (let i = 0; i < N; i++) { const p = {}; spawn(p, Math.random() * S.H, i >= nb); (i >= nb ? front : back).push(p); }
}

function step(p, dt) {
  const t = S.t;
  // vertical: scroll parallax; horizontal: shared current + per-zone camera parallax
  p.y += p.vy * dt - S.dy * (p.front ? p.par : p.z * 0.6);
  const [cx] = current(p.x, S.y + p.y, t);
  p.x += (cx * p.z * 0.35 + Math.sin(t * 2 + p.ph) * 0.15 + S.storm * Math.sin(t * 6 + p.y * 0.02) * 3.2 * p.z) * dt - S.dCam * p.par;
  if (S.fishOn && !F.land && !S.diveOpen) {
    const dx = p.x - F.x, dy = p.y - F.y, d2 = dx * dx + dy * dy;
    if (d2 < 8100 && d2 > 1) { const d = Math.sqrt(d2), f = (90 - d) / 90 * 2.2; p.x += dx / d * f; p.y += dy / d * f; }
  }
  if (p.x < -20) p.x += S.W + 40; else if (p.x > S.W + 20) p.x -= S.W + 40;
  if (p.y < -30) spawn(p, S.H + 10 + Math.random() * 40, p.front);
  else if (p.y > S.H + 30) spawn(p, -10 - Math.random() * 40, p.front);
}

export function updateParticles(dt) {
  for (const p of back) step(p, dt);
  for (const p of front) step(p, dt);
}

function drawP(c, p, am) {
  if (S.y + p.y < L.wl + 10) return;
  if (p.kind === 'bubble') {
    c.strokeStyle = `rgba(255,255,255,${0.32 * p.z * am})`; c.lineWidth = p.front ? 1.4 : 1;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.stroke();
    c.fillStyle = `rgba(255,255,255,${0.6 * p.z * am})`; c.beginPath(); c.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, 0, Math.PI * 2); c.fill();
  } else if (p.kind === 'mote') {
    c.fillStyle = `rgba(255,255,255,${0.3 * p.z * am})`; c.fillRect(p.x, p.y, p.r, p.r);
  } else if (p.kind === 'snow') {
    c.fillStyle = `rgba(215,232,255,${0.45 * p.z * am})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
  } else {
    let a = 0.25 + 0.2 * Math.sin(S.t * 2 + p.ph);
    if (S.fishOn && F.lure > 0) { const d = Math.hypot(p.x - F.lx, p.y - F.ly); a += Math.max(0, 1 - d / 260) * F.lure * 0.9; }
    a *= am;
    c.fillStyle = `rgba(110,240,255,${a * 0.25})`; c.beginPath(); c.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = `rgba(190,255,255,${a})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
  }
}

export function drawBackParticles(c) { for (const p of back) drawP(c, p, 1); }
export function drawFrontParticles(c) { for (const p of front) drawP(c, p, 0.45); }
