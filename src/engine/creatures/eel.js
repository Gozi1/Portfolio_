// Reef: moray eel peeking out of a hole, mouth breathing; pulls back in for the fish and for storms.
// Deep: gulper eel gliding past with its mouth open; follows the lure for a little while.
import { Creature } from './creature.js';
import { rgb, shade, mix, hash, clamp, turnToward, TAU } from '../util.js';

export class Moray extends Creature {
  constructor({ zone, u, floor }) {
    super({ zone, parallax: 0.7, alertRadius: 150 });
    this.u = u; this.floor = floor; this.y = floor - 26; this.ext = 0; this.hideT = 2; this.face = hash(u) > 0.5 ? 1 : -1;
  }
  update(dt, w) {
    this.t += dt / 60;
    this.x = this.anchorX(this.u, w); this.y = this.floor - 26;
    if (w.distToFish(this) < this.alertRadius || w.storm > 0.4) this.hideT = 3;
    if (this.hideT > 0) this.hideT -= dt / 60;
    const target = this.hideT > 0 ? 0 : 0.72 + Math.sin(this.t * 0.4) * 0.2;
    // snaps back fast, creeps out slowly
    this.ext = clamp(this.ext + (target - this.ext) * (target < this.ext ? 0.25 : 0.025) * dt);
  }
  draw(c, w) {
    const x = this.sx(w), y = this.sy(w);
    if (x < -140 || x > w.W + 140 || y < -140 || y > w.H + 140) return;
    const rock = shade(mix([70, 72, 80], w.colorAt(this.floor), 0.5), -0.15), f = this.face;
    c.fillStyle = rgb(rock);
    c.beginPath(); c.moveTo(x - 64, y + 34); c.quadraticCurveTo(x - 66, y - 18, x - 18, y - 34); c.quadraticCurveTo(x + 40, y - 40, x + 62, y + 2); c.lineTo(x + 66, y + 34); c.closePath(); c.fill();
    const hx = x + f * 12, hy = y - 6;
    c.fillStyle = 'rgba(4,8,14,.85)'; c.beginPath(); c.ellipse(hx, hy, 15, 12, 0, 0, TAU); c.fill();
    if (this.ext > 0.02) {
      const col = mix([128, 140, 58], w.colorAt(this.y), 0.3), L = 72 * this.ext;
      let px = hx, py = hy + 4, ang = 0;
      c.strokeStyle = rgb(shade(col, -0.1)); c.lineCap = 'round';
      for (let k = 1; k <= 10; k++) {
        const t = k / 10;
        const nx = hx + f * t * L + Math.sin(this.t * 1.3 + t * 4) * 4 * t, ny = hy + 4 - t * L * 0.45 - Math.sin(t * 3) * 8 * this.ext;
        c.lineWidth = 15 - t * 3; c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
        ang = Math.atan2(ny - py, nx - px); px = nx; py = ny;
      }
      // mottling
      c.fillStyle = rgb(shade(col, 0.3), 0.5);
      for (let k = 2; k < 9; k += 2) { const t = k / 10; c.beginPath(); c.arc(hx + f * t * L, hy + 4 - t * L * 0.45 - Math.sin(t * 3) * 8 * this.ext, 2, 0, TAU); c.fill(); }
      // head with a breathing jaw
      const jaw = 0.12 + 0.12 * (Math.sin(this.t * 2.4) + 1) / 2;
      c.save(); c.translate(px, py); c.rotate(ang);
      c.fillStyle = rgb(col);
      c.beginPath(); c.moveTo(-6, -7); c.quadraticCurveTo(10, -9, 16, -1); c.lineTo(-4, 1); c.closePath(); c.fill();
      c.save(); c.rotate(jaw); c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(8, 6, 14, 1); c.lineTo(-4, 0); c.closePath(); c.fill(); c.restore();
      c.fillStyle = 'rgba(40,10,10,.7)'; c.beginPath(); c.moveTo(-3, 0); c.lineTo(14, 0); c.lineTo(13, 3 + jaw * 10); c.closePath(); c.fill();
      c.fillStyle = '#f4f0c8'; c.beginPath(); c.arc(6, -4.5, 2, 0, TAU); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(6.4, -4.5, 1, 0, TAU); c.fill();
      c.restore();
    }
    // lower lip of the hole, in front of the eel's body
    c.fillStyle = rgb(shade(rock, 0.08));
    c.beginPath(); c.ellipse(hx, hy + 9, 18, 6, 0, 0, Math.PI); c.fill();
  }
}

export class Gulper extends Creature {
  constructor(o) {
    super({ ...o, parallax: 0.75, alertRadius: 0 });
    this.dir = Math.random() < 0.5 ? -1 : 1; this.head = this.dir > 0 ? 0 : Math.PI; this.follow = 0; this.cool = 6;
  }
  update(dt, w) {
    const sec = dt / 60; this.t += sec;
    const f = w.fish, lureOn = w.fishActive && f.lure > 0.3;
    if (this.cool > 0) this.cool -= sec;
    if (this.follow > 0) {
      this.follow -= sec;
      this.head = turnToward(this.head, Math.atan2(f.ly - this.sy(w), f.lx - this.sx(w)), 0.03 * dt);
      if (this.follow <= 0 || !lureOn) { this.follow = 0; this.cool = 12; this.dir = Math.cos(this.head) > 0 ? 1 : -1; }
    } else {
      if (lureOn && this.cool <= 0 && Math.hypot(f.lx - this.sx(w), f.ly - this.sy(w)) < 320) this.follow = 3.5;
      this.head = turnToward(this.head, (this.dir > 0 ? 0 : Math.PI) + Math.sin(this.t * 0.4) * 0.25, 0.015 * dt);
    }
    const sp = this.follow > 0 ? 1.25 : 0.7;
    this.vx += (Math.cos(this.head) * sp - this.vx) * 0.03 * dt;
    this.vy += (Math.sin(this.head) * sp - this.vy) * 0.03 * dt;
    const [cx, cy] = w.current(this.x, this.y, w.t); this.vx += cx * 0.006 * dt; this.vy += cy * 0.006 * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.keepInBand(dt, 0.02); this.keepInView(w, 280);
  }
  draw(c, w) {
    if (!this.onScreen(w, 200)) return;
    c.save(); c.translate(this.sx(w), this.sy(w)); c.rotate(this.head);
    // whip tail with a glowing tip
    c.strokeStyle = 'rgba(30,36,60,.9)'; c.lineCap = 'round';
    let px = -4, py = 0;
    for (let k = 1; k <= 14; k++) {
      const t = k / 14, nx = -4 - t * 150, ny = Math.sin(this.t * 2.2 - t * 5) * 14 * t;
      c.lineWidth = 7 * (1 - t) + 1; c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); px = nx; py = ny;
    }
    const glow = 0.5 + 0.3 * Math.sin(this.t * 3);
    c.fillStyle = `rgba(255,110,170,${glow * 0.3})`; c.beginPath(); c.arc(px, py, 7, 0, TAU); c.fill();
    c.fillStyle = `rgba(255,190,220,${glow})`; c.beginPath(); c.arc(px, py, 2, 0, TAU); c.fill();
    // huge open mouth
    const gape = 0.85 + Math.sin(this.t * 0.9) * 0.15;
    c.fillStyle = 'rgba(8,10,22,.95)'; c.strokeStyle = 'rgba(120,160,230,.22)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-8, 0); c.lineTo(34, -18 * gape); c.quadraticCurveTo(26, 0, 34, 20 * gape); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(160,200,255,.5)'; c.beginPath(); c.arc(2, -5, 1.6, 0, TAU); c.fill();
    c.restore();
  }
}
