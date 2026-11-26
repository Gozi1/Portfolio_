// More life for the twilight and the deep, in the same language as the rest: shapes that are
// mostly water-coloured haze, plus small points of light. Each one reacts to the fish quietly.
import { Creature } from './creature.js';
import { rgb, shade, clamp, rand, turnToward, TAU } from '../util.js';

// How much of the fish's lure light falls on a creature (0 far away, 1 right next to it).
const litBy = (cr, w, r = 280) => clamp(1 - w.distToFish(cr) / r);

/* ---------------------------------------------------------------------------------------
   Comb jelly (ctenophore). A glassy lemon-shaped body with eight rows of beating combs.
   The combs scatter light into travelling rainbows: faint on their own, brighter in the
   lure's light, and beating faster when the fish comes close.
   --------------------------------------------------------------------------------------- */
export class CombJelly extends Creature {
  constructor(o) {
    super({ ...o, parallax: o.parallax ?? rand(0.6, 0.75), alertRadius: 170, drag: 0.975 });
    this.s = o.s ?? rand(0.85, 1.2); this.y0 = o.y; this.ph = rand(0, TAU);
    this.beat = 0; this.excite = 0; this.rot = 0;
  }
  wander(dt) {
    this.vx += (Math.sin(this.t * 0.1 + this.ph) * 0.18 - this.vx) * 0.01 * dt;
    this.vy += (this.y0 + Math.sin(this.t * 0.25 + this.ph) * 40 - this.y) * 0.0012 * dt;
  }
  onFishNear(d, w, dt) {
    this.excite = Math.min(1, this.excite + 0.05 * dt);
    const [ax, ay] = this.awayFromFish(w);
    this.vx += ax * 0.008 * dt; this.vy += ay * 0.008 * dt;
  }
  after(dt, w) {
    this.excite *= Math.pow(0.99, dt);
    this.beat += (0.9 + this.excite * 2.6) * dt / 60;
    this.rot = Math.sin(this.t * 0.15 + this.ph) * 0.5;
    this.keepInView(w, 200);
  }
  draw(c, w) {
    if (!this.onScreen(w, 60)) return;
    const s = this.s, rx = 11 * s, ry = 18 * s;
    const vis = 0.25 + 0.75 * Math.max(litBy(this, w), this.excite);
    c.save(); c.translate(this.sx(w), this.sy(w)); c.rotate(this.rot);
    c.beginPath(); c.moveTo(0, -ry);
    c.bezierCurveTo(rx * 1.35, -ry * 0.6, rx * 1.35, ry * 0.6, 0, ry);
    c.bezierCurveTo(-rx * 1.35, ry * 0.6, -rx * 1.35, -ry * 0.6, 0, -ry);
    c.fillStyle = `rgba(170,210,255,${0.04 + vis * 0.04})`; c.fill();
    c.strokeStyle = `rgba(170,215,255,${0.1 + vis * 0.12})`; c.lineWidth = 0.8; c.stroke();
    // a faint gut down the middle, two fine trailing tentacles
    c.strokeStyle = `rgba(170,215,255,${0.06 + vis * 0.06})`; c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(0, -ry * 0.55); c.lineTo(0, ry * 0.75); c.stroke();
    for (const sd of [-1, 1]) {
      c.beginPath(); c.moveTo(sd * rx * 0.3, ry * 0.85);
      for (let k = 1; k <= 8; k++) c.lineTo(sd * rx * 0.3 + Math.sin(this.t * 1.2 + k * 0.7 + sd) * k * 0.9 * s, ry * 0.85 + k * 4.5 * s);
      c.stroke();
    }
    // the comb rows seen from the side: meridians from pole to mouth, a rainbow running down each
    c.globalCompositeOperation = 'lighter';
    const rows = [-0.86, -0.45, 0, 0.45, 0.86];
    for (let i = 0; i < rows.length; i++) {
      const u = rows[i], edge = 1 - Math.abs(u) * 0.4;
      for (let k = 0; k < 16; k++) {
        const p = 0.1 + k * 0.045, y = -ry + 2 * ry * p, x = u * rx * 1.02 * Math.sin(Math.PI * p);
        const wave = 0.5 + 0.5 * Math.sin(this.beat * TAU - k * 0.55 - i * 0.4);
        const a = vis * edge * (0.05 + 0.75 * Math.pow(wave, 4));
        const hue = (k * 22 + i * 30 + this.beat * 80) % 360;
        if (wave > 0.6) { c.fillStyle = `hsla(${hue},75%,66%,${a * 0.22})`; c.beginPath(); c.arc(x, y, 2.2 * s, 0, TAU); c.fill(); }
        c.fillStyle = `hsla(${hue},70%,80%,${a})`; c.beginPath(); c.arc(x, y, 0.6 * s, 0, TAU); c.fill();
      }
    }
    c.restore();
  }
}

/* ---------------------------------------------------------------------------------------
   Vampire squid. A dark, caped drifter: the webbed arms open and close in slow strokes.
   Startled, it does what the real one does: leaves a cloud of glowing blue mucus behind,
   pulls its cape over itself, and slips away into the dark.
   --------------------------------------------------------------------------------------- */
export class VampireSquid extends Creature {
  constructor(o) {
    super({ ...o, parallax: o.parallax ?? 0.72, alertRadius: 160, drag: 0.95 });
    this.s = o.s ?? 1; this.dir = Math.random() < 0.5 ? 1 : -1; this.ang = this.dir > 0 ? 0 : Math.PI;
    this.stroke = rand(0, TAU); this.cloak = 0; this.cool = 4; this.cloud = [];
  }
  wander(dt) {
    this.ang = turnToward(this.ang, (this.dir > 0 ? 0 : Math.PI) + Math.sin(this.t * 0.2) * 0.4, 0.006 * dt);
  }
  onFishNear(d, w, dt) {
    if (this.cool > 0) return this.wander(dt);
    const s = this.s, bx = this.x - Math.cos(this.ang) * 26 * s, by = this.y - Math.sin(this.ang) * 26 * s;
    for (let i = 0; i < 40; i++) {
      const a = rand(0, TAU), v = rand(0.1, 0.9);
      this.cloud.push({ x: bx + rand(-6, 6), y: by + rand(-6, 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.7, 1) });
    }
    const [ax, ay] = this.awayFromFish(w);
    this.ang = Math.atan2(ay, ax); this.dir = ax > 0 ? 1 : -1;
    this.vx += ax * 2.4; this.vy += ay * 2.4;
    this.cloak = 1; this.cool = 9;
  }
  after(dt, w) {
    const sec = dt / 60;
    if (this.cool > 0) this.cool -= sec;
    this.cloak = Math.max(0, this.cloak - sec / 2.8);
    // swimming: the thrust comes as the cape closes
    this.stroke += (0.9 + this.cloak * 1.5) * sec * TAU / 2.2;
    const thrust = Math.max(0, Math.sin(this.stroke)) * 0.022 * (1 - this.cloak * 0.6);
    this.vx += Math.cos(this.ang) * thrust * dt; this.vy += Math.sin(this.ang) * thrust * dt;
    for (const p of this.cloud) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.97, dt); p.vy *= Math.pow(0.97, dt); p.life -= sec / 4.5; }
    if (this.cloud.length && this.cloud[0].life <= 0) this.cloud = this.cloud.filter(p => p.life > 0);
    this.keepInBand(dt, 0.015); this.keepInView(w, 240);
  }
  draw(c, w) {
    const base = w.camX * this.parallax;
    if (this.cloud.length) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const p of this.cloud) {
        const x = p.x - base, y = p.y - w.scrollY, a = p.life * p.life;
        c.fillStyle = `rgba(90,190,255,${a * 0.16})`; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill();
        c.fillStyle = `rgba(190,240,255,${a * 0.8})`; c.beginPath(); c.arc(x, y, 1.1, 0, TAU); c.fill();
      }
      c.restore();
    }
    if (!this.onScreen(w, 90)) return;
    const s = this.s, M = 22 * s, A = 22 * s;
    const spread = 0.5 + 0.5 * Math.cos(this.stroke), cl = this.cloak;
    const body = shade(this.tint([70, 14, 26], 0.6), -0.4);
    c.save(); c.translate(this.sx(w), this.sy(w)); c.rotate(this.ang);
    if (Math.cos(this.ang) < 0) c.scale(1, -1);
    // cape: arms joined by a web, behind the body (or swept forward over it when startled)
    const arms = [];
    for (let i = 0; i < 6; i++) {
      const side = (i / 5) * 2 - 1;
      const a = Math.PI + side * (0.2 + 0.6 * spread) * (1 - cl) + side * cl * Math.PI * 0.78;
      const len = A * (0.85 + 0.15 * Math.cos(side * 2)) * (1 - cl * 0.15);
      const wob = Math.sin(this.t * 2 + i) * 2 * s;
      arms.push([-M * 0.2 + Math.cos(a) * len, Math.sin(a) * len + wob]);
    }
    // the web reaches almost to the tips, with a soft scallop between each pair of arms
    const ox = -M * 0.2;
    c.fillStyle = rgb(body, 0.85);
    c.beginPath(); c.moveTo(ox, 0);
    for (let i = 0; i < arms.length; i++) {
      const [x, y] = arms[i];
      if (i) { const [px, py] = arms[i - 1]; c.quadraticCurveTo(ox + ((px + x) / 2 - ox) * 0.86, (py + y) / 2 * 0.86, x, y); }
      else c.lineTo(x, y);
    }
    c.closePath(); c.fill();
    c.strokeStyle = rgb(body, 0.9); c.lineWidth = 1.2 * s; c.lineCap = 'round';
    for (const [x, y] of arms) { c.beginPath(); c.moveTo(-M * 0.2, 0); c.lineTo(x, y); c.stroke(); }
    // mantle, with two small ear-like fins that row slowly
    const fin = Math.sin(this.t * 2.6) * 0.5;
    c.fillStyle = rgb(body, 0.92);
    for (const sd of [-1, 1]) {
      c.save(); c.translate(M * 0.55, sd * 6 * s); c.rotate(sd * (0.6 + fin * 0.5));
      c.beginPath(); c.ellipse(0, sd * 4 * s, 3 * s, 5.5 * s, 0, 0, TAU); c.fill(); c.restore();
    }
    c.beginPath(); c.moveTo(M * 0.8, 0);
    c.quadraticCurveTo(M * 0.6, -9 * s, -M * 0.25, -7.5 * s);
    c.quadraticCurveTo(-M * 0.4, 0, -M * 0.25, 7.5 * s);
    c.quadraticCurveTo(M * 0.6, 9 * s, M * 0.8, 0); c.fill();
    c.strokeStyle = 'rgba(160,120,170,.12)'; c.lineWidth = 0.8; c.stroke();
    // big pale-blue eyes and glowing arm tips
    c.globalCompositeOperation = 'lighter';
    const lit = litBy(this, w);
    c.fillStyle = `rgba(120,190,255,${0.2 + lit * 0.2})`; c.beginPath(); c.arc(-M * 0.12, -3 * s, 4 * s, 0, TAU); c.fill();
    c.fillStyle = `rgba(190,230,255,${0.45 + lit * 0.3})`; c.beginPath(); c.arc(-M * 0.12, -3 * s, 1.5 * s, 0, TAU); c.fill();
    const tipA = 0.35 + 0.25 * Math.sin(this.t * 1.7) + cl * 0.4;
    for (const [x, y] of arms) {
      c.fillStyle = `rgba(100,200,255,${tipA * 0.2})`; c.beginPath(); c.arc(x, y, 3.5 * s, 0, TAU); c.fill();
      c.fillStyle = `rgba(200,245,255,${tipA})`; c.beginPath(); c.arc(x, y, 0.9 * s, 0, TAU); c.fill();
    }
    c.restore();
  }
}

/* ---------------------------------------------------------------------------------------
   Hatchetfish. A small loose group of thin, silvery fish with lights along the belly
   (they use them to erase their own shadow from below). When the fish comes close they
   turn away together and the silver flank catches the light for a moment.
   --------------------------------------------------------------------------------------- */
export class Hatchetfish extends Creature {
  constructor(o) {
    super({ ...o, parallax: o.parallax ?? rand(0.78, 0.9), alertRadius: 150, drag: 0.95, budget: 2 });
    this.dir = Math.random() < 0.5 ? 1 : -1; this.head = this.dir > 0 ? 0 : Math.PI;
    this.flash = 0; this.cool = 0;
    this.m = Array.from({ length: o.n ?? 4 }, () => ({ dx: rand(-42, 42), dy: rand(-24, 24), ph: rand(0, TAU), s: rand(0.8, 1.15) }));
  }
  wander(dt) {
    this.head = turnToward(this.head, (this.dir > 0 ? 0 : Math.PI) + Math.sin(this.t * 0.3) * 0.15, 0.01 * dt);
    this.vx += Math.cos(this.head) * 0.012 * dt;
    this.vy += Math.sin(this.head) * 0.012 * dt + Math.sin(this.t * 0.5) * 0.003 * dt;
  }
  onFishNear(d, w, dt) {
    if (this.cool > 0) return this.wander(dt);
    const [ax, ay] = this.awayFromFish(w);
    this.dir = ax > 0 ? 1 : -1; this.head = Math.atan2(ay * 0.5, ax);
    this.vx += ax * 1.6; this.vy += ay * 0.8; this.flash = 1; this.cool = 4;
  }
  after(dt, w) {
    if (this.cool > 0) this.cool -= dt / 60;
    this.flash *= Math.pow(0.95, dt);
    this.keepInBand(dt, 0.01); this.keepInView(w, 220);
  }
  draw(c, w) {
    if (!this.onScreen(w, 120)) return;
    const f = Math.cos(this.head) > 0 ? 1 : -1;
    const tilt = clamp(Math.atan2(Math.sin(this.head), Math.abs(Math.cos(this.head))), -0.4, 0.4) * f;
    const body = shade(this.tint([150, 172, 198], 0.62), -0.12);
    const lit = Math.max(litBy(this, w, 240), this.flash);
    for (const m of this.m) {
      const x = this.sx(w) + m.dx + Math.sin(this.t * 0.8 + m.ph) * 4, y = this.sy(w) + m.dy + Math.cos(this.t * 0.6 + m.ph) * 3;
      const s = m.s * 1.4;
      c.save(); c.translate(x, y); c.rotate(tilt); c.scale(f * s, s);
      // the hatchet: a deep, thin keel of a body, a small forked tail
      c.beginPath();
      c.moveTo(9, -1); c.quadraticCurveTo(2, -5, -6, -4); c.lineTo(-10, -1.5);
      c.lineTo(-14, -4.5); c.lineTo(-13, 0); c.lineTo(-14, 4); c.lineTo(-10, 1.5);
      c.quadraticCurveTo(-6, 7.5, -1, 7.5); c.quadraticCurveTo(5, 6, 9, -1); c.closePath();
      c.fillStyle = rgb(body, 0.85); c.fill();
      // the silver flank catching the light
      c.strokeStyle = `rgba(205,228,255,${0.1 + lit * 0.55})`; c.lineWidth = 0.7 / s;
      c.beginPath(); c.moveTo(8, -1.5); c.quadraticCurveTo(2, -4.5, -6, -3.5); c.stroke();
      c.fillStyle = `rgba(205,228,255,${lit * 0.18})`;
      c.beginPath(); c.ellipse(0, 1.5, 5.5, 3.2, 0, 0, TAU); c.fill();
      // the big upturned eye
      c.fillStyle = 'rgba(215,232,255,.5)'; c.beginPath(); c.arc(5, -1.8, 1.6, 0, TAU); c.fill();
      // belly lights, pointing down
      c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 5; k++) {
        const px = 4 - k * 2.2, py = 6.4 - Math.abs(k - 2) * 0.5;
        c.fillStyle = 'rgba(110,200,255,.08)'; c.beginPath(); c.arc(px, py + 0.6, 1.3, 0, TAU); c.fill();
        c.fillStyle = 'rgba(190,235,255,.5)'; c.beginPath(); c.arc(px, py, 0.4, 0, TAU); c.fill();
      }
      c.restore();
    }
  }
}
