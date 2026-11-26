// Twilight: lanternfish. Small dark fish with rows of glowing dots.
// When the fish comes close the dots flash, then it goes dark and freezes. Storms dim them.
import { Creature } from './creature.js';
import { turnToward, rand, TAU } from '../util.js';

export class Lanternfish extends Creature {
  constructor(o) {
    super({ ...o, alertRadius: 140, parallax: o.parallax ?? rand(0.8, 0.92) });
    this.head = Math.random() < 0.5 ? 0 : Math.PI; this.flash = 0; this.freeze = 0; this.cool = 0; this.dim = 0;
    this.s = o.layer === 'front' ? 1.6 : 1;
  }
  wander(dt) {
    if (this.freeze > 0) return;
    this.head += Math.sin(this.t * 0.7 + this.y * 0.01) * 0.012 * dt;
    this.head = turnToward(this.head, Math.cos(this.head) > 0 ? 0 : Math.PI, 0.004 * dt);
    this.vx += Math.cos(this.head) * 0.035 * dt; this.vy += Math.sin(this.head) * 0.035 * dt;
  }
  onFishNear(d, w, dt) {
    if (this.cool <= 0 && this.flash <= 0 && this.freeze <= 0) this.flash = 0.45;
    else if (this.freeze <= 0) this.wander(dt);
  }
  after(dt, w) {
    const sec = dt / 60;
    if (this.flash > 0) { this.flash -= sec; if (this.flash <= 0) this.freeze = 2.5; }
    else if (this.freeze > 0) { this.freeze -= sec; this.vx *= 0.85; this.vy *= 0.85; if (this.freeze <= 0) this.cool = 3; }
    if (this.cool > 0) this.cool -= sec;
    this.dim += ((w.storm > 0.4 ? 1 : 0) - this.dim) * 0.05 * dt;
    this.keepInBand(dt, 0.01); this.keepInView(w, 200);
  }
  draw(c, w) {
    if (!this.onScreen(w, 40)) return;
    const s = this.s, frozen = this.freeze > 0;
    c.save(); c.translate(this.sx(w), this.sy(w)); c.rotate(this.head); if (Math.cos(this.head) < 0) c.scale(1, -1);
    c.fillStyle = frozen ? 'rgba(10,16,30,.7)' : 'rgba(22,32,54,.92)';
    c.beginPath(); c.moveTo(-7 * s, 0); c.lineTo(-12 * s, -4 * s); c.lineTo(-12 * s, 4 * s); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(0, 0, 8 * s, 3.4 * s, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(120,170,230,.18)'; c.lineWidth = 0.8; c.stroke();
    const a = frozen ? 0.04 : (this.flash > 0 ? 1 : 0.7 * (1 - this.dim * 0.75)), big = this.flash > 0 ? 1.6 : 1;
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const px = (5 - i * 1.9) * s, py = (i < 2 ? 0.8 : 2.2) * s;
      c.fillStyle = `rgba(110,220,255,${a * 0.25})`; c.beginPath(); c.arc(px, py, 3 * s * big, 0, TAU); c.fill();
      c.fillStyle = `rgba(200,250,255,${a})`; c.beginPath(); c.arc(px, py, 0.8 * s, 0, TAU); c.fill();
    }
    c.restore();
  }
}
