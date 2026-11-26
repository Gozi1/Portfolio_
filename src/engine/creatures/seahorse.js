// Reef: seahorse. Bobs in place with its tail curled round a kelp stem.
// Doesn't react to the fish, it just watches (its eye follows). Clings tighter and sways in storms.
import { Creature } from './creature.js';
import { kelpList, kelpBase, kelpPoint, MID } from '../terrain.js';
import { rgb, shade, mix, hsl, TAU } from '../util.js';

export class Seahorse extends Creature {
  constructor(o) {
    super({ ...o, parallax: MID });   // rides the kelp, which lives in the mid-terrain layer
    this.k = o.kelp; this.f = o.f; this.cling = 0; this.hue = o.hue ?? 38;
  }
  update(dt, w) { this.t += dt / 60; this.cling += ((w.storm > 0.4 ? 1 : 0) - this.cling) * 0.04 * dt; }
  draw(c, w) {
    const k = kelpList()[this.k]; if (!k) return;
    const b = kelpBase(k); if (!b) return;
    const [x, y] = kelpPoint(k, this.f, b), [x2, y2] = kelpPoint(k, this.f + 0.04, b);
    if (y < -60 || y > w.H + 60) return;
    this.y = y + w.scrollY;
    const stem = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;   // 0 when the stem is upright
    const bob = Math.sin(this.t * 1.3 + this.f * 9) * 5 * (1 - this.cling * 0.8);
    const col = mix(hsl(this.hue, 70, 55), w.colorAt(this.y), 0.35);
    c.save(); c.translate(x, y); c.rotate(stem * (0.3 + this.cling * 0.7)); c.translate(0, bob * 0.4);
    c.strokeStyle = rgb(shade(col, -0.15)); c.lineCap = 'round';
    // tail curled round the stem
    c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 4 + this.cling, Math.PI * 0.2, Math.PI * 1.9); c.stroke();
    c.lineWidth = 3.4; c.beginPath(); c.moveTo(4, -1); c.quadraticCurveTo(10, -6, 9, -12 + bob * 0.3); c.stroke();
    // belly
    c.fillStyle = rgb(col); c.beginPath(); c.ellipse(10, -19 + bob * 0.5, 5.5, 8.5, -0.15, 0, TAU); c.fill();
    c.strokeStyle = rgb(shade(col, -0.3), 0.5); c.lineWidth = 0.8;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(6, -14 - i * 3.4 + bob * 0.5); c.lineTo(14, -15 - i * 3.4 + bob * 0.5); c.stroke(); }
    // dorsal fin flutter
    c.strokeStyle = rgb(shade(col, 0.3), 0.7);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(5, -18 + i * 2 + bob * 0.5); c.lineTo(0 + Math.sin(this.t * 14 + i) * 1.5, -20 + i * 2.6 + bob * 0.5); c.stroke(); }
    // neck, head, snout
    c.strokeStyle = rgb(col); c.lineWidth = 4.5; c.beginPath(); c.moveTo(9, -26 + bob * 0.5); c.quadraticCurveTo(6, -31 + bob, 9, -34 + bob); c.stroke();
    c.fillStyle = rgb(col); c.beginPath(); c.ellipse(10, -34 + bob, 4.8, 3.8, 0.3, 0, TAU); c.fill();
    c.lineWidth = 2.4; c.beginPath(); c.moveTo(13, -33 + bob); c.lineTo(19, -31 + bob); c.stroke();
    // the eye watches the fish
    let ex = 0, ey = 0;
    if (w.fishActive) { const dx = w.fish.x - x, dy = w.fish.y - y, d = Math.hypot(dx, dy) || 1; ex = dx / d; ey = dy / d; }
    c.fillStyle = '#fff8e0'; c.beginPath(); c.arc(10.5, -35 + bob, 1.8, 0, TAU); c.fill();
    c.fillStyle = '#111'; c.beginPath(); c.arc(10.5 + ex * 0.8, -35 + bob + ey * 0.8, 0.9, 0, TAU); c.fill();
    c.restore();
  }
}
