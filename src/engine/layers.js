// The layer sandwich: back canvas (behind the cards) and front canvas (in front of them).
// About a quarter of the particles, some light rays and the odd creature go on the front
// canvas, so the ocean passes in front of your content, not only behind it.
import { S, L, colorAt, depthAt } from './world.js';
import { $, rgb, clamp } from './util.js';
import { drawBeach, drawPrints } from './beach.js';
import { drawFar, drawMid } from './terrain.js';
import { drawCreatures, world } from './creatures/index.js';
import { drawBackParticles, drawFrontParticles } from './particles.js';
import { drawBubbles } from './bubbles.js';
import { drawCursor, F } from './cursor.js';
import { drawClickFx } from './clickfx.js';

export const backCanvas = $('#ocean'), frontCanvas = $('#fx');
const bctx = backCanvas.getContext('2d'), fctx = frontCanvas.getContext('2d');

export function resizeLayers() {
  S.DPR = S.lowRes ? 1 : Math.min(2, devicePixelRatio || 1);   // cap DPR at 2
  S.W = innerWidth; S.H = innerHeight;
  for (const c of [backCanvas, frontCanvas]) { c.width = Math.round(S.W * S.DPR); c.height = Math.round(S.H * S.DPR); }
  bctx.setTransform(S.DPR, 0, 0, S.DPR, 0, 0);
  fctx.setTransform(S.DPR, 0, 0, S.DPR, 0, 0);
}

// Performance budget: drop to DPR 1 when frame time goes over 14 ms.
let avg = 8, frames = 0;
export function watchFrame(ms) {
  avg = avg * 0.95 + ms * 0.05; frames++;
  if (!S.lowRes && frames > 90 && avg > 14 && S.DPR > 1) { S.lowRes = true; resizeLayers(); }
}

function rays(c, front) {
  const top = S.y, wlS = L.wl - top, W = S.W, H = S.H;
  const rayI = clamp(1 - (top - L.wl + H * 0.6) / (H * 2.6)) * (1 - S.storm * 0.55 * (0.5 + 0.5 * Math.sin(S.t * 22)));
  if (rayI <= 0.01 || wlS >= H) return;
  const sy = Math.max(0, wlS);
  c.save(); c.globalCompositeOperation = 'lighter';
  // each shaft is three nested, fainter-at-the-edge layers, so it has no hard edge, and it fades
  // in just below the surface instead of starting as a solid shape at the waterline
  const fadeIn = wlS > -H ? 70 : 0;
  for (let i = 0; i < 7; i++) {
    if ((i % 3 === 1) !== front) continue;
    const bx = W * (0.06 + i * 0.15) + Math.sin(S.t * 0.3 + i * 1.7) * W * 0.04;
    const spread = W * (0.07 + (i % 3) * 0.03), len = H * 1.15, sway = Math.sin(S.t * 0.25 + i) * W * 0.07;
    const flicker = 0.75 + 0.25 * Math.sin(S.t * 0.9 + i * 2.3);
    const peak = (front ? 0.035 : 0.06) * rayI * flicker;
    const rg = c.createLinearGradient(0, sy, 0, sy + len);
    rg.addColorStop(0, 'rgba(255,255,235,0)');
    rg.addColorStop(Math.min(0.2, fadeIn / len + 0.001), `rgba(255,255,235,${peak})`);
    rg.addColorStop(1, 'rgba(255,255,235,0)');
    c.fillStyle = rg;
    for (const s of [1, 0.66, 0.33]) {
      const top = 6 + 22 * s;
      c.beginPath(); c.moveTo(bx - top, sy); c.lineTo(bx + top, sy); c.lineTo(bx + sway + spread * s, sy + len); c.lineTo(bx + sway - spread * 0.5 * s, sy + len); c.closePath(); c.fill();
    }
  }
  c.restore();
}

export function drawBack() {
  const c = bctx, top = S.y, W = S.W, H = S.H;
  // water / sand gradient for exactly this slice of the page
  const g = c.createLinearGradient(0, 0, 0, H);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, rgb(colorAt(top + H * i / 8)));
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  drawFar(c);                         // parallax 0.15: shelves, the sunken ship
  drawCreatures(c, 'far', world);     // the whale, the siphonophore
  drawBeach(c);                       // procedural sand, waves, marks, sand crabs
  rays(c, false);
  drawMid(c);                         // parallax 0.4: seabed ridges, kelp silhouettes
  drawCreatures(c, 'back', world);
  drawBackParticles(c);

  // deep: vignette + lure light
  const viewDepth = depthAt(top + H * 0.5).n, dk = clamp((viewDepth - 0.55) / 0.4);
  if (dk > 0) {
    const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,3,12,0)'); vg.addColorStop(1, `rgba(0,3,12,${0.65 * dk})`);
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (S.fishOn && F.lure > 0) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const lg = c.createRadialGradient(F.lx, F.ly, 0, F.lx, F.ly, 240);
      lg.addColorStop(0, `rgba(90,220,255,${0.22 * F.lure})`); lg.addColorStop(1, 'rgba(90,220,255,0)');
      c.fillStyle = lg; c.fillRect(F.lx - 240, F.ly - 240, 480, 480);
      c.restore();
    }
  }

  // fast scrolling stirs the water: it darkens slightly (no drawn lines, just the light dropping)
  const wlS = L.wl - top;
  if (S.storm > 0.03 && wlS < H * 0.9) {
    c.fillStyle = `rgba(0,10,28,${S.storm * 0.14})`; c.fillRect(0, Math.max(0, wlS), W, H);
  }
}

export function drawFront() {
  const c = fctx;
  c.clearRect(0, 0, S.W, S.H);
  rays(c, true);
  drawFrontParticles(c);          // a few motes between you and the page
  drawCreatures(c, 'front', world);
  drawClickFx(c);
  drawPrints(c);                  // crab tracks run across the beach text too
  drawBubbles(c);
  drawCursor(c);
}
