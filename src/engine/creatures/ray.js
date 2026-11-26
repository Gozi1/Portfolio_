// Shallows: stingray. Flat glide just above the sand line.
// Lifts off and slides away from the fish; settles flat during storms.
import { Creature } from './creature.js';
import { rgb, shade } from '../util.js';

export class Ray extends Creature {
  constructor(o) {
    super({ ...o, parallax: 0.66, alertRadius: 170 });
    this.floor = o.floor; this.y = this.floor - 16;
    this.dir = Math.random() < 0.5 ? -1 : 1; this.liftT = 0; this.flat = 0; this.flap = 0;
  }
  wander(dt) {
    if (this.liftT > 0) return;
    this.vx += (0.7 * this.dir - this.vx) * 0.02 * dt;
    const ty = this.floor - 16 - Math.sin(this.t * 0.4) * 6;
    this.vy += (ty - this.y) * 0.002 * dt;
  }
  onFishNear(d, w) {
    if (this.liftT > 0) return;
    this.liftT = 2.4;
    this.dir = this.awayFromFish(w)[0] >= 0 ? 1 : -1;
  }
  onStorm(s, w, dt) { this.flat = Math.min(1, this.flat + 0.03 * dt); }
  after(dt, w) {
    const sec = dt / 60;
    if (this.liftT > 0) {
      this.liftT -= sec;
      this.vx += (2.4 * this.dir - this.vx) * 0.05 * dt;
      this.vy += (this.liftT > 1.2 ? -0.05 : 0.02) * dt;
    }
    if (w.storm <= 0.4) this.flat = Math.max(0, this.flat - 0.01 * dt);
    if (this.flat > 0) { this.vx *= 1 - 0.06 * this.flat; this.vy += (this.floor - 5 - this.y) * 0.01 * this.flat * dt; }
    if (this.y > this.floor - 4) { this.y = this.floor - 4; this.vy = Math.min(0, this.vy); }
    this.flap += (0.05 + Math.abs(this.vx) * 0.03) * dt * (1 - this.flat * 0.9);
    this.keepInView(w, 200);
  }
  draw(c, w) {
    if (!this.onScreen(w, 100)) return;
    const x = this.sx(w), y = this.sy(w), s = 46, col = this.tint([150, 134, 108], 0.3);
    const up = Math.sin(this.flap) * s * 0.13 * (1 - this.flat);
    // shadow on the sand shows how high it is
    const h = this.floor - this.y;
    c.fillStyle = `rgba(0,30,40,${0.14 * Math.max(0.2, 1 - h / 120)})`;
    c.beginPath(); c.ellipse(x, this.floor - w.scrollY + 4, s * (0.8 + h / 200), s * 0.12, 0, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(x, y); c.scale(this.dir, 1);
    // tail
    c.strokeStyle = rgb(shade(col, -0.25)); c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-s * 0.45, 0); c.quadraticCurveTo(-s * 1.1, Math.sin(this.t * 2) * 6, -s * 1.65, Math.sin(this.t * 2 + 1) * 8); c.stroke();
    // disc (seen from slightly above: squashed diamond with flapping wing tips)
    const g = c.createLinearGradient(0, -s * 0.4, 0, s * 0.4);
    g.addColorStop(0, rgb(shade(col, 0.12))); g.addColorStop(1, rgb(shade(col, -0.3)));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(s * 0.6, 0);
    c.quadraticCurveTo(s * 0.25, -s * 0.18, -s * 0.05, -s * 0.42 - up);
    c.quadraticCurveTo(-s * 0.3, -s * 0.2, -s * 0.5, 0);
    c.quadraticCurveTo(-s * 0.3, s * 0.2, -s * 0.05, s * 0.42 + up);
    c.quadraticCurveTo(s * 0.25, s * 0.18, s * 0.6, 0); c.fill();
    c.fillStyle = rgb(shade(col, -0.35), 0.5);
    for (const [px, py] of [[0.1, -0.12], [-0.1, 0.1], [0.2, 0.08], [-0.2, -0.05]]) { c.beginPath(); c.arc(px * s, py * s, 2, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = 'rgba(15,20,20,.8)';
    c.beginPath(); c.arc(s * 0.3, -s * 0.07, 1.8, 0, Math.PI * 2); c.arc(s * 0.3, s * 0.07, 1.8, 0, Math.PI * 2); c.fill();
    c.restore();
  }
}
