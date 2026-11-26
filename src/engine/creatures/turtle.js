// Shallows: sea turtle. Glides slowly across, flippers paddling.
// Curious about the fish: turns towards it, then carries on. Rides the current faster in storms.
import { Creature } from './creature.js';
import { rgb, shade, turnToward } from '../util.js';

export class Turtle extends Creature {
  constructor(o) {
    super({ ...o, parallax: 0.62, alertRadius: 210, speed: 0.6 });
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.head = this.dir > 0 ? 0 : Math.PI;
    this.cool = 0; this.curT = 0;
  }
  cruise(dt, k = 1) {
    const sp = this.speed * k;
    this.vx += (Math.cos(this.head) * sp - this.vx) * 0.03 * dt;
    this.vy += (Math.sin(this.head) * sp - this.vy) * 0.03 * dt;
  }
  wander(dt) {
    const want = (this.dir > 0 ? 0 : Math.PI) + Math.sin(this.t * 0.35) * 0.18;
    this.head = turnToward(this.head, want, 0.02 * dt);
    this.cruise(dt);
  }
  onFishNear(d, w, dt) {
    if (this.cool > 0) return this.wander(dt);
    if (this.state !== 'curious') { this.state = 'curious'; this.curT = 2.6; }
    this.head = turnToward(this.head, Math.atan2(w.fish.y - this.sy(w), w.fish.x - this.sx(w)), 0.035 * dt);
    this.cruise(dt, 0.4);
  }
  onStorm(s, w, dt) { const [cx] = w.current(this.x, this.y, w.t); this.vx += cx * 0.03 * s * dt; }
  after(dt, w) {
    if (this.state === 'curious') { this.curT -= dt / 60; if (this.curT <= 0) { this.state = 'idle'; this.cool = 7; } }
    else if (this.cool > 0) this.cool -= dt / 60;
    this.keepInBand(dt, 0.01); this.keepInView(w, 260);
  }
  draw(c, w) {
    if (!this.onScreen(w, 120)) return;
    const s = 30, col = this.tint([104, 128, 78], 0.3), pad = Math.sin(this.t * 2.2);
    c.save(); c.translate(this.sx(w), this.sy(w)); c.rotate(this.head); if (Math.cos(this.head) < 0) c.scale(1, -1);
    c.fillStyle = rgb(shade(col, -0.3));
    // far flippers
    c.save(); c.translate(s * 0.35, s * 0.18); c.rotate(0.9 + pad * 0.5); c.beginPath(); c.ellipse(-s * 0.35, 0, s * 0.55, s * 0.12, 0, 0, Math.PI * 2); c.fill(); c.restore();
    c.save(); c.translate(-s * 0.7, s * 0.25); c.rotate(0.5 + pad * 0.25); c.beginPath(); c.ellipse(-s * 0.12, 0, s * 0.26, s * 0.1, 0, 0, Math.PI * 2); c.fill(); c.restore();
    // head
    c.fillStyle = rgb(shade(col, 0.12)); c.beginPath(); c.ellipse(s * 1.02, -s * 0.02, s * 0.3, s * 0.2, 0.1, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(10,20,20,.85)'; c.beginPath(); c.arc(s * 1.16, -s * 0.08, 2.2, 0, Math.PI * 2); c.fill();
    // belly + shell
    c.fillStyle = rgb(this.tint([214, 196, 140], 0.35)); c.beginPath(); c.ellipse(0, s * 0.16, s * 0.88, s * 0.2, 0, 0, Math.PI * 2); c.fill();
    const g = c.createLinearGradient(0, -s * 0.66, 0, s * 0.2);
    g.addColorStop(0, rgb(shade(col, 0.15))); g.addColorStop(1, rgb(shade(col, -0.25)));
    c.fillStyle = g; c.beginPath(); c.ellipse(0, -s * 0.06, s, s * 0.56, 0, Math.PI, 0); c.quadraticCurveTo(0, s * 0.22, -s, -s * 0.06); c.fill();
    c.strokeStyle = rgb(shade(col, -0.4), 0.55); c.lineWidth = 1.3;
    for (const k of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(k * s - s * 0.18, -s * 0.12); c.quadraticCurveTo(k * s, -s * 0.55, k * s + s * 0.18, -s * 0.12); c.stroke(); }
    // near flipper
    c.fillStyle = rgb(shade(col, -0.12));
    c.save(); c.translate(s * 0.42, s * 0.12); c.rotate(0.55 + pad * 0.6); c.beginPath(); c.ellipse(-s * 0.36, 0, s * 0.58, s * 0.13, 0, 0, Math.PI * 2); c.fill(); c.restore();
    c.restore();
  }
}
