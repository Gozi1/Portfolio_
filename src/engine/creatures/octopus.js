// Reef: octopus. Sits on a rock, slowly changing colour. When the fish gets close it
// flashes, then jets away in a puff of ink (a rare event: long cooldown), and later
// creeps back. Storms squeeze it into a crack in its rock.
import { Creature } from './creature.js';
import { rgb, shade, mix, hsl, lerp, rand, TAU, clamp } from '../util.js';

export class Octopus extends Creature {
  constructor({ zone, u, floor }) {
    super({ zone, parallax: 0.7, alertRadius: 120 });
    this.u = u; this.floor = floor; this.y = floor - 30;
    this.state = 'sit'; this.flash = 0; this.squeeze = 0; this.cool = 4; this.timer = 0; this.ink = []; this.spread = 1; this.ang = -Math.PI / 2;
  }
  home(w) { return [this.anchorX(this.u, w), this.floor - 30]; }
  puff() {
    for (let i = 0; i < 16; i++) this.ink.push({ x: this.x + rand(-6, 6), y: this.y + rand(-6, 6), vx: -this.vx * 0.15 + rand(-0.5, 0.5), vy: -this.vy * 0.15 + rand(-0.5, 0.5), r: rand(6, 14), a: 0.75 });
  }
  update(dt, w) {
    const sec = dt / 60; this.t += sec;
    const [hx, hy] = this.home(w);
    const d = w.distToFish(this);
    if (this.cool > 0) this.cool -= sec;
    if (w.storm > 0.4 && this.state === 'sit') this.state = 'squeeze';
    switch (this.state) {
      case 'sit':
        this.x = hx; this.y = hy; this.spread += (1 - this.spread) * 0.05 * dt;
        if (d < this.alertRadius) {
          if (this.cool <= 0) { this.state = 'flash'; this.timer = 0.35; }
          else this.flash = Math.max(this.flash, 0.25);   // wary blush
        }
        break;
      case 'flash':
        this.flash = 1; this.timer -= sec;
        if (this.timer <= 0) {
          const [ax, ay] = this.awayFromFish(w);
          this.vx = ax * 4; this.vy = ay * 3 - 1.2; this.ang = Math.atan2(this.vy, this.vx);
          this.puff(); this.state = 'jet'; this.timer = 0.9; this.cool = 25;
        }
        break;
      case 'jet':
        this.timer -= sec; this.spread += (0 - this.spread) * 0.2 * dt;
        if (this.timer <= 0) { this.state = 'away'; this.timer = rand(4, 6); }
        break;
      case 'away':
        this.timer -= sec; this.spread += (0.6 - this.spread) * 0.03 * dt;
        if (this.timer <= 0) this.state = 'return';
        break;
      case 'return': {
        const dx = hx - this.x, dy = hy - this.y, dd = Math.hypot(dx, dy);
        if (dd > 600) { this.x = hx; this.y = hy; this.state = 'sit'; break; }   // home moved with the camera: just be there
        this.vx = dx / (dd || 1) * 1.2; this.vy = dy / (dd || 1) * 1.2;
        this.ang = Math.atan2(this.vy, this.vx); this.spread += (0.3 - this.spread) * 0.05 * dt;
        if (dd < 4) { this.state = 'sit'; this.vx = this.vy = 0; }
        break;
      }
      case 'squeeze':
        this.x = hx; this.y = hy; this.squeeze = Math.min(1, this.squeeze + 0.05 * dt);
        if (w.storm < 0.3) { this.squeeze = Math.max(0, this.squeeze - 0.08 * dt); if (this.squeeze <= 0) this.state = 'sit'; }
        break;
    }
    if (this.state !== 'squeeze') this.squeeze = Math.max(0, this.squeeze - 0.05 * dt);
    if (this.state === 'jet' || this.state === 'away' || this.state === 'return') {
      if (this.state !== 'return') { const k = Math.pow(0.95, dt); this.vx *= k; this.vy *= k; const [cx, cy] = w.current(this.x, this.y, w.t); this.vx += cx * 0.01 * dt; this.vy += cy * 0.01 * dt; }
      this.x += this.vx * dt; this.y += this.vy * dt;
    }
    this.flash *= Math.pow(0.95, dt);
    for (let i = this.ink.length - 1; i >= 0; i--) {
      const p = this.ink[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 0.25 * dt; p.a -= 0.004 * dt;
      if (p.a <= 0) this.ink.splice(i, 1);
    }
  }
  draw(c, w) {
    const [hx, hy] = this.home(w), base = w.camX * this.parallax;
    const rx = hx - base, ry = hy - w.scrollY + 26;
    if (ry < -200 || ry > w.H + 200) return;
    const water = mix([60, 70, 80], w.colorAt(this.floor), 0.55);
    // the rock, with its crack
    if (rx > -120 && rx < w.W + 120) {
      c.fillStyle = rgb(shade(water, -0.2));
      c.beginPath(); c.moveTo(rx - 62, ry + 10); c.quadraticCurveTo(rx - 58, ry - 26, rx - 20, ry - 30); c.quadraticCurveTo(rx + 30, ry - 38, rx + 56, ry - 8); c.quadraticCurveTo(rx + 66, ry + 6, rx + 60, ry + 12); c.closePath(); c.fill();
      c.strokeStyle = rgb(shade(water, -0.55), 0.8); c.lineWidth = 2;
      c.beginPath(); c.moveTo(rx - 4, ry - 32); c.lineTo(rx + 2, ry - 18); c.lineTo(rx - 3, ry - 6); c.stroke();
    }
    const x = this.sx(w), y = this.sy(w);
    if (x > -120 && x < w.W + 120 && y > -120 && y < w.H + 120) {
      const s = 17 * (1 - this.squeeze * 0.6);
      const hue = 12 + Math.sin(this.t * 0.12) * 26, light = 42 + Math.sin(this.t * 0.07 + 1) * 8;
      const col = mix(mix(hsl(hue, 45, light), w.colorAt(this.y), 0.5), [255, 255, 255], this.flash * 0.5);
      const td = lerp(this.ang + Math.PI, Math.PI / 2, clamp(this.spread)), spread = lerp(0.35, 1.35, clamp(this.spread));
      c.save(); c.translate(x, y);
      c.strokeStyle = rgb(shade(col, -0.1)); c.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        let a = td + (i / 7 - 0.5) * spread * 2, px = Math.cos(a) * s * 0.3, py = Math.sin(a) * s * 0.3;
        const side = i < 4 ? -1 : 1;
        for (let k = 1; k <= 8; k++) {
          a += Math.sin(this.t * 1.6 + i + k * 0.5) * 0.12 + (k > 5 ? 0.3 * side : 0);
          const nx = px + Math.cos(a) * s * 0.3, ny = py + Math.sin(a) * s * 0.3;
          c.lineWidth = Math.max(1, s * 0.24 * (1 - k / 9));
          c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
          px = nx; py = ny;
        }
      }
      const mx = -Math.cos(td) * s * 0.75, my = -Math.sin(td) * s * 0.75;
      c.fillStyle = rgb(col); c.beginPath(); c.ellipse(mx, my, s * 0.7, s * 0.95, td - Math.PI / 2, 0, TAU); c.fill();
      c.fillStyle = rgb(shade(col, 0.25), 0.5); c.beginPath(); c.ellipse(mx - s * 0.2, my - s * 0.2, s * 0.22, s * 0.3, td - Math.PI / 2, 0, TAU); c.fill();
      c.fillStyle = '#fff6d8';
      for (const sd of [-1, 1]) { c.beginPath(); c.arc(sd * s * 0.32 + Math.cos(td) * s * 0.05, Math.sin(td) * s * 0.05 - s * 0.05, s * 0.14, 0, TAU); c.fill(); }
      c.fillStyle = '#111';
      for (const sd of [-1, 1]) { c.fillRect(sd * s * 0.32 - s * 0.08, -s * 0.07, s * 0.16, s * 0.05); }
      c.restore();
    }
    for (const p of this.ink) {
      const ix = p.x - base, iy = p.y - w.scrollY;
      c.fillStyle = `rgba(16,12,26,${p.a * 0.6})`; c.beginPath(); c.arc(ix, iy, p.r, 0, TAU); c.fill();
    }
  }
}
