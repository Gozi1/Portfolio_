// Base class: every creature feels the same water, reacts to the fish and to storms.
// Coordinates: x is world x (screen x = x - camX * parallax), y is document y.
// dt is in 60 fps frames; t is in seconds.
import { stripW } from '../terrain.js';
import { colorAt } from '../world.js';
import { mix } from '../util.js';

export class Creature {
  constructor({ x = 0, y = 0, zone = 0, parallax = 0.7, speed = 1, layer = 'back', alertRadius = 140, budget = 1, yMin = -Infinity, yMax = Infinity, drag = 0.96 } = {}) {
    Object.assign(this, { x, y, zone, parallax, speed, layer, alertRadius, budget, yMin, yMax, drag, vx: 0, vy: 0, state: 'idle', t: Math.random() * 100 });
  }

  update(dt, world) {
    const [cx, cy] = world.current(this.x, this.y, world.t);
    this.vx += cx * 0.02 * dt; this.vy += cy * 0.02 * dt;          // everyone feels the same water
    const d = world.distToFish(this);
    if (d < this.alertRadius) this.onFishNear(d, world, dt); else this.wander(dt, world);
    if (world.storm > 0.4) this.onStorm(world.storm, world, dt);
    const k = Math.pow(this.drag, dt);
    this.vx *= k; this.vy *= k;
    this.x += this.vx * dt; this.y += this.vy * dt; this.t += dt / 60;
    this.after(dt, world);
  }

  wander() {}
  onFishNear(d, world, dt) { this.wander(dt, world); }
  onStorm() {}
  after() {}
  draw() {}

  sx(w) { return this.x - w.camX * this.parallax; }
  sy(w) { return this.y - w.scrollY; }
  onScreen(w, m = 150) { const x = this.sx(w), y = this.sy(w); return x > -m && x < w.W + m && y > -m && y < w.H + m; }
  // Infinite ocean: anything that drifts out of the camera window comes back in on the other side, off screen.
  keepInView(w, m = 260) {
    const left = w.camX * this.parallax - m, span = w.W + 2 * m;
    if (this.x < left) this.x += span; else if (this.x > left + span) this.x -= span;
  }
  keepInBand(dt, k = 0.02) { if (this.y < this.yMin) this.vy += k * dt; else if (this.y > this.yMax) this.vy -= k * dt; }
  awayFromFish(w) {
    const dx = this.sx(w) - w.fish.x, dy = this.sy(w) - w.fish.y, d = Math.hypot(dx, dy) || 1;
    return [dx / d, dy / d];
  }
  // Nearest world-space copy of a strip anchor u (for creatures that live on a rock or a coral head).
  anchorX(u, w) { const SW = stripW(), c = w.camX * this.parallax + w.W / 2; return u + SW * Math.round((c - u) / SW); }
  // Atmospheric perspective: everything takes on most of the water's colour, so creatures read
  // as shapes in the haze rather than as illustrations.
  tint(col, k = 0.72) { return mix(col, colorAt(this.y), Math.max(k, 0.55)); }
}
