// Twilight: squid. Hovers, then jets backwards. Jets away from the fish and from storms.
import { Creature } from './creature.js';
import { turnToward, rand, TAU } from '../util.js';

export class Squid extends Creature {
  constructor(o) {
    super({ ...o, alertRadius: 170, parallax: o.parallax ?? 0.75 });
    this.ang = Math.random() < 0.5 ? 0 : Math.PI;   // direction the mantle tip points (= direction of a jet)
    this.jetT = rand(3, 7); this.pulse = 0; this.cool = 0; this.s = o.layer === 'front' ? 1.4 : 1;
  }
  jet(a, f) { this.ang = a; this.vx += Math.cos(a) * f; this.vy += Math.sin(a) * f; this.pulse = 1; }
  wander(dt) {
    this.vy += Math.sin(this.t * 1.1) * 0.004 * dt;
    this.jetT -= dt / 60;
    if (this.jetT <= 0) { this.jet(this.ang + rand(-0.5, 0.5), 1.8); this.jetT = rand(5, 9); }
  }
  onFishNear(d, w, dt) {
    if (this.cool > 0) return this.wander(dt);
    const [ax, ay] = this.awayFromFish(w);
    this.jet(Math.atan2(ay, ax), 3); this.cool = 2.5;
  }
  onStorm(s) { if (this.cool <= 0) { this.jet(this.ang + Math.PI + rand(-0.6, 0.6), 2.5 + s * 2); this.cool = 2.2; } }
  after(dt, w) {
    if (this.cool > 0) this.cool -= dt / 60;
    this.pulse *= Math.pow(0.93, dt);
    if (Math.hypot(this.vx, this.vy) < 0.6) this.ang = turnToward(this.ang, Math.cos(this.ang) > 0 ? 0 : Math.PI, 0.01 * dt);
    this.keepInBand(dt, 0.02); this.keepInView(w, 220);
  }
  draw(c, w) {
    if (!this.onScreen(w, 80)) return;
    const s = this.s, L = 34 * s, squeeze = 1 - this.pulse * 0.3;
    c.save(); c.translate(this.sx(w), this.sy(w)); c.rotate(this.ang);
    // arms trail behind the head
    c.strokeStyle = 'rgba(90,36,60,.75)'; c.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const long = i >= 8, len = (long ? 34 : 18) * s, off = (i - 4.5) * 1.2 * s;
      c.lineWidth = long ? 1 : 1.6;
      c.beginPath(); c.moveTo(-L * 0.5, off * 0.4);
      c.quadraticCurveTo(-L * 0.5 - len * 0.5, off + Math.sin(this.t * 3 + i) * 3, -L * 0.5 - len, off * 1.4 + Math.sin(this.t * 3 + i + 1) * 4);
      c.stroke();
    }
    // mantle + fins at the tip
    c.fillStyle = 'rgba(80,30,52,.9)';
    c.beginPath(); c.moveTo(L * 0.5, 0); c.lineTo(L * 0.26, -9 * s); c.lineTo(L * 0.2, 0); c.lineTo(L * 0.26, 9 * s); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(L * 0.55, 0); c.quadraticCurveTo(L * 0.1, -7 * s * squeeze, -L * 0.5, -5 * s * squeeze); c.lineTo(-L * 0.5, 5 * s * squeeze); c.quadraticCurveTo(L * 0.1, 7 * s * squeeze, L * 0.55, 0); c.fill();
    c.strokeStyle = 'rgba(200,140,180,.18)'; c.lineWidth = 0.8; c.stroke();
    c.fillStyle = 'rgba(230,240,255,.6)'; c.beginPath(); c.arc(-L * 0.42, -2 * s, 1.8 * s, 0, TAU); c.fill();
    // a few photophores
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const px = L * (0.3 - i * 0.2), a = 0.5 + 0.3 * Math.sin(this.t * 2 + i);
      c.fillStyle = `rgba(255,120,190,${a * 0.25})`; c.beginPath(); c.arc(px, 2.5 * s, 3 * s, 0, TAU); c.fill();
      c.fillStyle = `rgba(255,210,235,${a})`; c.beginPath(); c.arc(px, 2.5 * s, 0.8 * s, 0, TAU); c.fill();
    }
    c.restore();
  }
}
