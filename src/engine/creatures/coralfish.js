// Reef: coral fish in three colours. They dart between coral heads and hide
// behind the coral when the fish comes close or a storm rolls through.
// This creature owns the near coral clumps it hides behind (same parallax as the fish).
import { Creature } from './creature.js';
import { stripW } from '../terrain.js';
import { rgb, shade, mix, hsl, hash, rand, TAU } from '../util.js';

const COLS = [[255, 132, 70], [70, 150, 255], [255, 214, 70]];

export class CoralFish extends Creature {
  constructor({ zone, floor, n = 9 }) {
    super({ zone, parallax: 0.85, budget: n });
    this.floor = floor; this.y = floor;
    const SW = stripW();
    this.anchors = Array.from({ length: 7 }, (_, i) => ({ u: SW * (i + 0.3 + hash(i * 9.1) * 0.4) / 7, h: 34 + hash(i * 3.3) * 30, w: 46 + hash(i * 5.7) * 40, hue: [345, 20, 285, 330, 15, 300, 30][i], seed: i * 2.3 }));
    this.fish = Array.from({ length: n }, (_, i) => ({ col: COLS[i % 3], x: 0, y: 0, tx: 0, ty: 0, ox: rand(-40, 40), vx: 0, vy: 0, state: 'pause', timer: rand(0.3, 2), face: 1, home: null, init: false, ph: rand(0, 6) }));
  }
  inst(a, x) { const SW = stripW(); return a.u + SW * Math.round((x - a.u) / SW); }
  nearest(x) { let best = this.anchors[0], bd = Infinity; for (const a of this.anchors) { const d = Math.abs(this.inst(a, x) - x); if (d < bd) { bd = d; best = a; } } return best; }

  update(dt, w) {
    this.t += dt / 60;
    const sec = dt / 60, base = w.camX * this.parallax, scared = w.storm > 0.4;
    for (const f of this.fish) {
      if (!f.init) { f.x = f.tx = base + Math.random() * w.W; f.y = f.ty = this.floor - rand(20, 80); f.init = true; }
      const near = w.fishActive && Math.hypot(f.x - base - w.fish.x, f.y - w.scrollY - w.fish.y) < 150;
      if (near || scared) { if (f.state !== 'hide') f.home = this.nearest(f.x); f.state = 'hide'; f.timer = 1.6; }
      f.timer -= sec;
      if (f.state === 'hide') {
        f.tx = this.inst(f.home, f.x) + f.ox * 0.3; f.ty = this.floor + 8;   // tucked in behind the clump
        if (f.timer <= 0) { f.state = 'pause'; f.timer = rand(0.4, 1.2); }
      } else if (f.state === 'pause') {
        f.vy += Math.sin(this.t * 3 + f.ph) * 0.02 * dt;
        if (f.timer <= 0) {
          const opts = this.anchors.filter(a => Math.abs(this.inst(a, f.x) - f.x) < w.W * 0.8);
          const a = opts.length ? opts[(Math.random() * opts.length) | 0] : this.nearest(f.x);
          f.tx = this.inst(a, f.x) + rand(-a.w / 2, a.w / 2); f.ty = this.floor - a.h - rand(5, 70);
          f.state = 'dart'; f.timer = 3;
        }
      } else if (Math.hypot(f.tx - f.x, f.ty - f.y) < 6 || f.timer <= 0) { f.state = 'pause'; f.timer = rand(0.8, 2.6); }
      const k = f.state === 'pause' ? 0.004 : 0.01;
      f.vx += ((f.tx - f.x) * k - f.vx * 0.09) * dt;
      f.vy += ((f.ty - f.y) * k - f.vy * 0.09) * dt;
      const sp = Math.hypot(f.vx, f.vy); if (sp > 2.2) { f.vx *= 2.2 / sp; f.vy *= 2.2 / sp; }
      const [cu, cv] = w.current(f.x, f.y, w.t); f.vx += cu * 0.01 * dt; f.vy += cv * 0.01 * dt;
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (Math.abs(f.vx) > 0.35) f.face = f.vx > 0 ? 1 : -1;
      const left = base - 260, span = w.W + 520;
      if (f.x < left || f.x > left + span) { const s = f.x < left ? span : -span; f.x += s; f.tx += s; f.state = 'pause'; f.timer = 0.5; }
    }
  }

  draw(c, w) {
    const sy0 = this.floor - w.scrollY;
    if (sy0 < -150 || sy0 > w.H + 150) return;
    const base = w.camX * this.parallax;
    for (const f of this.fish) {
      const x = f.x - base, y = f.y - w.scrollY;
      if (x < -20 || x > w.W + 20) continue;
      const col = mix(f.col, [40, 120, 170], 0.42), tw = Math.sin(w.t * 5 + f.ph) * 1.4;
      c.save(); c.translate(x, y); c.scale(f.face, 1);
      c.fillStyle = rgb(shade(col, -0.15));
      c.beginPath(); c.moveTo(-6, 0); c.lineTo(-11, -4 + tw); c.lineTo(-11, 4 + tw); c.closePath(); c.fill();
      c.fillStyle = rgb(col); c.beginPath(); c.ellipse(0, 0, 8, 5, 0, 0, TAU); c.fill();
      if (f.col === COLS[0]) { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(1, -4.5, 2, 9); }
      if (f.col === COLS[1]) { c.fillStyle = 'rgba(255,220,80,.9)'; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-11, -4 + tw); c.lineTo(-11, 4 + tw); c.closePath(); c.fill(); }
      c.fillStyle = '#0b1a2a'; c.beginPath(); c.arc(4.5, -1.2, 1.2, 0, TAU); c.fill();
      c.restore();
    }
    // the coral clumps go on top, so hiding fish disappear behind them
    const SW = stripW();
    for (const a of this.anchors) {
      let x = ((a.u - base) % SW + SW) % SW; if (x > w.W + 120) x -= SW;
      if (x < -120) continue;
      const col = mix(hsl(a.hue, 42, 50), [40, 110, 160], 0.5), y = sy0 + 14;
      c.fillStyle = rgb(shade(col, -0.35)); c.beginPath(); c.ellipse(x, y, a.w * 0.6, 14, 0, Math.PI, 0); c.fill();
      for (let i = 0; i < 6; i++) {
        const bx = x + (i - 2.5) * a.w * 0.17, bh = a.h * (0.55 + hash(a.seed + i) * 0.5), sw = Math.sin(w.t * 0.8 + i + a.seed) * 2;
        c.fillStyle = rgb(shade(col, (i % 2) * 0.12 - 0.05));
        c.beginPath(); c.ellipse(bx + sw, y - bh / 2, a.w * 0.11, bh / 2, sw * 0.03, 0, TAU); c.fill();
        c.fillStyle = rgb(shade(col, 0.4), 0.9); c.beginPath(); c.arc(bx + sw, y - bh + 3, 2.4, 0, TAU); c.fill();
      }
    }
  }
}
