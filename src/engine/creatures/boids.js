// Shallows: a school of silver fish. Flocks in a loose ball and wanders;
// splits around the fish and regroups; storms scatter it, then it tightens.
import { Creature } from './creature.js';
import { rgb } from '../util.js';

export class School extends Creature {
  constructor({ zone, yMin, yMax, n = 20, color = [228, 244, 255] }) {
    super({ zone, y: (yMin + yMax) / 2, parallax: 0.75, budget: n, yMin, yMax });
    this.col = color; this.scatter = 0; this.placed = false;
    this.m = Array.from({ length: n }, () => ({ x: (Math.random() - 0.5) * 120, y: this.y + (Math.random() - 0.5) * 60, vx: 1 + Math.random(), vy: 0, ph: Math.random() * 6 }));
  }

  update(dt, w) {
    this.t += dt / 60;
    const base = w.camX * this.parallax;
    const tx = base + w.W * (0.5 + 0.36 * Math.sin(this.t * 0.16 + 1.3));
    const ty = (this.yMin + this.yMax) / 2 + (this.yMax - this.yMin) * 0.38 * Math.sin(this.t * 0.29);
    if (!this.placed) { for (const f of this.m) f.x += tx; this.placed = true; }
    const storm = w.storm > 0.4;
    this.scatter = storm ? Math.min(1, this.scatter + 0.04 * dt) : Math.max(0, this.scatter - 0.005 * dt);
    const coh = storm ? 0.0002 : 0.0011 * (1 + this.scatter * 2.5);   // after a storm the ball pulls in tight
    const n = this.m.length;
    let cx = 0, cy = 0, avx = 0, avy = 0;
    for (const f of this.m) { cx += f.x; cy += f.y; avx += f.vx; avy += f.vy; }
    cx /= n; cy /= n; avx /= n; avy /= n;
    for (const f of this.m) {
      let ax = (cx - f.x) * coh + (tx - f.x) * 0.0005 + (avx - f.vx) * 0.035;
      let ay = (cy - f.y) * coh + (ty - f.y) * 0.0007 + (avy - f.vy) * 0.035;
      for (const o of this.m) {
        if (o === f) continue;
        const dx = f.x - o.x, dy = f.y - o.y, d2 = dx * dx + dy * dy;
        if (d2 < 400 && d2 > 0.01) { ax += dx / d2 * 1.1; ay += dy / d2 * 1.1; }
      }
      const [cu, cv] = w.current(f.x, f.y, w.t); ax += cu * 0.008; ay += cv * 0.008;
      if (w.fishActive) {
        const dx = f.x - base - w.fish.x, dy = f.y - w.scrollY - w.fish.y, d = Math.hypot(dx, dy) || 1;
        if (d < 130) { const k = (130 - d) / 130 * 0.9; ax += dx / d * k; ay += dy / d * k; }
      }
      if (storm) { ax += Math.sin(this.t * 1.3 + f.ph * 5) * w.storm * 0.12; ay += Math.cos(this.t * 1.1 + f.ph * 7) * w.storm * 0.12; }
      f.vx += ax * dt * 0.6; f.vy += ay * dt * 0.6;
      const sp = Math.hypot(f.vx, f.vy), max = 1.7 + w.storm, min = 0.55;
      if (sp > max) { f.vx *= max / sp; f.vy *= max / sp; } else if (sp < min && sp > 0) { f.vx *= min / sp; f.vy *= min / sp; }
      f.x += f.vx * dt; f.y += f.vy * dt;
      // body angle eases towards the heading, so turns are smooth instead of twitchy
      const want = Math.atan2(f.vy, f.vx);
      if (f.a === undefined) f.a = want;
      let da = want - f.a; da = Math.atan2(Math.sin(da), Math.cos(da));
      f.a += da * Math.min(1, 0.08 * dt);
    }
  }

  draw(c, w) {
    const base = w.camX * this.parallax;
    for (const f of this.m) {
      const x = f.x - base, y = f.y - w.scrollY;
      if (x < -20 || x > w.W + 20 || y < -20 || y > w.H + 20) continue;
      const a = f.a ?? Math.atan2(f.vy, f.vx), shimmer = 0.72 + 0.12 * Math.sin(w.t * 0.8 + f.ph);
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = rgb(this.tint(this.col, 0.55), 0.7 * shimmer);   // silvery, but in the haze
      c.beginPath(); c.ellipse(0, 0, 7, 2.6, 0, 0, Math.PI * 2); c.fill();
      const tw = Math.sin(w.t * 4.5 + f.ph * 20) * 0.8;
      c.beginPath(); c.moveTo(-6, 0); c.lineTo(-11, -3.2 + tw); c.lineTo(-11, 3.2 + tw); c.closePath(); c.fill();
      c.restore();
    }
  }
}
