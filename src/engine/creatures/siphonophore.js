// Deep: a siphonophore chain, a long slowly coiling string of lights.
// Lights ripple along it when the fish comes near; storms make it coil tighter.
import { Creature } from './creature.js';
import { turnToward, TAU } from '../util.js';

export class Siphonophore extends Creature {
  constructor(o) {
    super({ ...o, parallax: 0.5, alertRadius: 0, layer: 'far' });
    this.n = 34; this.nodes = []; this.a = 0; this.ripT = -99; this.coil = 0;
  }
  update(dt, w) {
    this.t += dt / 60;
    const base = w.camX * this.parallax, cx = base + w.W * 0.5, cy = (this.yMin + this.yMax) / 2;
    const reset = !this.nodes.length || Math.abs(this.nodes[0].x - cx) > w.W * 2;
    if (reset) { this.nodes = Array.from({ length: this.n }, (_, i) => ({ x: base + w.W * 0.65 - i * 9, y: cy })); this.a = Math.PI; }
    this.coil += ((w.storm > 0.4 ? 1 : 0) - this.coil) * 0.02 * dt;
    const h = this.nodes[0];
    this.a += (0.004 + Math.sin(this.t * 0.13) * 0.006 + this.coil * 0.03) * dt;
    // drift back towards the middle of the view and the band
    if (Math.abs(h.x - cx) > w.W * 0.45 || h.y < this.yMin || h.y > this.yMax) this.a = turnToward(this.a, Math.atan2(cy - h.y, cx - h.x), 0.02 * dt);
    h.x += Math.cos(this.a) * 0.45 * dt; h.y += Math.sin(this.a) * 0.45 * dt;
    const seg = 9 * (1 - this.coil * 0.3);
    for (let i = 1; i < this.n; i++) {
      const p = this.nodes[i - 1], q = this.nodes[i], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
      q.x = p.x + dx / d * seg; q.y = p.y + dy / d * seg;
    }
    if (w.fishActive && this.t - this.ripT > 2.5) {
      for (let i = 0; i < this.n; i += 6) {
        const q = this.nodes[i];
        if (Math.hypot(q.x - base - w.fish.x, q.y - w.scrollY - w.fish.y) < 180) { this.ripT = this.t; break; }
      }
    }
  }
  draw(c, w) {
    if (!this.nodes.length) return;
    const base = w.camX * this.parallax, h = this.nodes[0];
    if (h.y - w.scrollY < -400 || h.y - w.scrollY > w.H + 400) return;
    c.strokeStyle = 'rgba(140,200,255,.14)'; c.lineWidth = 1;
    c.beginPath();
    this.nodes.forEach((q, i) => { const x = q.x - base, y = q.y - w.scrollY; i ? c.lineTo(x, y) : c.moveTo(x, y); });
    c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter';
    const front = (this.t - this.ripT) * 14;
    this.nodes.forEach((q, i) => {
      const x = q.x - base, y = q.y - w.scrollY;
      if (x < -10 || x > w.W + 10 || y < -10 || y > w.H + 10) return;
      const rip = Math.exp(-Math.pow(front - i, 2) / 6);
      const a = Math.min(1, 0.25 + 0.2 * Math.sin(w.t * 1.4 - i * 0.45) + rip * 0.85);
      const pink = i % 5 === 0;
      c.fillStyle = pink ? `rgba(255,140,200,${a * 0.2})` : `rgba(110,220,255,${a * 0.18})`; c.beginPath(); c.arc(x, y, 6 + rip * 4, 0, TAU); c.fill();
      c.fillStyle = pink ? `rgba(255,210,235,${a})` : `rgba(200,255,255,${a})`; c.beginPath(); c.arc(x, y, pink ? 2.2 : 1.5, 0, TAU); c.fill();
    });
    c.restore();
  }
}
