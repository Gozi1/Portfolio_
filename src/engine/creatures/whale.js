// Deep: a whale silhouette (rare). Passes far behind everything every 60–90 s,
// with a low call in the audio. Too big to care about the fish or the weather.
import { Creature } from './creature.js';
import { rand } from '../util.js';

export class Whale extends Creature {
  constructor(o) {
    super({ ...o, parallax: 0.15, layer: 'far' });
    this.next = rand(18, 30);   // the first pass comes sooner, so a visitor who lingers sees it
    this.passing = false; this.dir = 1; this.onCall = o.onCall;
  }
  len(w) { return Math.max(380, w.W * 0.42); }
  update(dt, w) {
    const sec = dt / 60; this.t += sec;
    const L = this.len(w);
    if (!this.passing) {
      this.next -= sec;
      if (this.next <= 0) {
        this.passing = true; this.dir = Math.random() < 0.5 ? 1 : -1;
        this.x = w.camX * this.parallax + (this.dir > 0 ? -L : w.W + L);
        this.speed = (w.W + 2 * L) / (32 * 60);
        if (this.onCall) this.onCall();
      }
      return;
    }
    this.x += this.speed * this.dir * dt;
    const sx = this.sx(w);
    if ((this.dir > 0 && sx > w.W + L * 1.1) || (this.dir < 0 && sx < -L * 1.1)) { this.passing = false; this.next = rand(60, 90); }
  }
  draw(c, w) {
    if (!this.passing) return;
    const L = this.len(w), x = this.sx(w), y = this.sy(w) + Math.sin(this.t * 0.25) * 20;
    if (y < -L * 0.5 || y > w.H + L * 0.5) return;
    const fl = Math.sin(this.t * 0.8) * 0.12;
    c.save(); c.translate(x, y); c.scale(this.dir * L / 500, L / 500);
    c.fillStyle = 'rgba(0,4,12,.42)'; c.strokeStyle = 'rgba(120,170,230,.07)'; c.lineWidth = 3;
    c.beginPath();
    c.moveTo(250, 0);
    c.bezierCurveTo(245, -48, 150, -66, 40, -60);
    c.bezierCurveTo(-80, -52, -170, -30, -215, -8);
    c.lineTo(-240, -6);
    // flukes
    c.lineTo(-300, -40 + fl * 200); c.quadraticCurveTo(-285, -6, -305, 30 + fl * 200); c.lineTo(-240, 6);
    c.bezierCurveTo(-170, 26, -60, 54, 60, 56);
    c.bezierCurveTo(170, 54, 250, 40, 250, 0);
    c.closePath(); c.fill(); c.stroke();
    // long pectoral fin
    c.beginPath(); c.moveTo(90, 40); c.quadraticCurveTo(40, 120 + fl * 60, -30, 128 + fl * 80); c.quadraticCurveTo(30, 90, 50, 46); c.closePath(); c.fill();
    c.restore();
  }
}
