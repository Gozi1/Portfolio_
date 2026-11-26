// Twilight + deep: jellyfish (from v1). Pulse and drift; the bell glows brighter
// when the fish comes close; storms make them tumble.
import { Creature } from './creature.js';
import { clamp } from '../util.js';
import { depthAt } from '../world.js';

export function drawJelly(c, x, y, r, hue, t, ph, glow) {
  const pulse = 1 + Math.sin(t * 1.6 + ph) * 0.09, w = r * pulse, h = r * 0.78 / pulse;
  c.save(); c.translate(x, y);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.6);
  g.addColorStop(0, `hsla(${hue},90%,70%,${Math.min(1, 0.2 * glow)})`); g.addColorStop(1, 'hsla(0,0%,0%,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 2.6, 0, Math.PI * 2); c.fill();
  c.strokeStyle = `hsla(${hue},90%,82%,${Math.min(1, 0.35 * glow + 0.1)})`; c.lineWidth = 1.3;
  for (let i = 0; i < 6; i++) {
    const tx = (-0.68 + i * 0.27) * w;
    c.beginPath(); c.moveTo(tx, 0);
    for (let s = 1; s <= 11; s++) c.lineTo(tx + Math.sin(t * 1.8 + s * 0.55 + i + ph) * s * 1.5, s * r * 0.27);
    c.stroke();
  }
  const bg = c.createLinearGradient(0, -h, 0, h * 0.2);
  bg.addColorStop(0, `hsla(${hue},90%,84%,${Math.min(1, 0.5 * glow + 0.1)})`); bg.addColorStop(1, `hsla(${hue},90%,62%,${Math.min(1, 0.15 * glow)})`);
  c.fillStyle = bg;
  c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w, -h * 1.35, w, -h * 1.35, w, 0);
  c.quadraticCurveTo(w * 0.5, h * 0.25, 0, h * 0.1); c.quadraticCurveTo(-w * 0.5, h * 0.25, -w, 0); c.fill();
  c.strokeStyle = `hsla(${hue},100%,92%,${Math.min(1, 0.45 * glow)})`; c.stroke();
  c.restore();
}

export class Jelly extends Creature {
  constructor(o) {
    super({ ...o, parallax: 0.6 + clamp((42 - o.r) / 20) * 0.15, alertRadius: 160, drag: 0.97 });
    this.r = o.r; this.hue = o.hue; this.ph = o.ph; this.y0 = o.y; this.glowB = 0; this.tumble = 0; this.rot = 0;
  }
  wander(dt) {
    this.vx += (Math.sin(this.t * 0.12 + this.ph) * 0.3 - this.vx) * 0.01 * dt;
    this.vy += (this.y0 + Math.sin(this.t * 0.35 + this.ph) * 34 - this.y) * 0.0015 * dt;
  }
  onFishNear(d, w, dt) { this.glowB = Math.min(1, this.glowB + 0.06 * dt); this.wander(dt); }
  onStorm(s, w, dt) { this.tumble = Math.min(1, this.tumble + 0.04 * dt); }
  after(dt, w) {
    this.glowB *= Math.pow(0.985, dt);
    if (w.storm < 0.4) this.tumble *= Math.pow(0.98, dt);
    this.rot = Math.sin(this.t * 3 + this.ph) * 1.1 * this.tumble;
    this.keepInView(w, 200);
  }
  draw(c, w) {
    if (!this.onScreen(w, this.r * 3)) return;
    const glow = clamp(depthAt(this.y).n * 1.4 - 0.3, 0.2, 1) + this.glowB * 0.9;
    c.save(); c.translate(this.sx(w), this.sy(w)); c.rotate(this.rot);
    drawJelly(c, 0, 0, this.r, this.hue, w.t, this.ph, glow);
    c.restore();
  }
}
