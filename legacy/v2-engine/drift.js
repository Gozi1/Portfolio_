// Text in the water behaves like things in the water. One rule everywhere below the surface:
// the word is the unit. Every [data-drift] word floats: a slow swell passes through the text
// (neighbouring words move together, slightly out of step), the fish pushes words aside as it
// swims through, a click sends a pressure pulse that nudges them, and they settle back.
// Words are light and move more than the heavy cards (cards.js), so everything shares one physics.
// On the beach the rule is different but just as consistent: text is ink in the sand, it
// doesn't float, it takes footprints and dents (beach.js).
import { S } from './world.js';
import { F } from './cursor.js';
import { current } from './current.js';
import { clamp, reduced, $$ } from './util.js';

const items = [];

export function initDrift() {
  items.length = 0;
  for (const el of $$('[data-drift]')) items.push({ el, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, l: 0, t: 0, w: 0, h: 0, k: 1, seed: Math.random() * 6.28, shown: '' });
}

export function measureDrift() {
  for (const it of items) {
    const r = it.el.getBoundingClientRect();
    it.l = r.left - it.x; it.t = r.top + scrollY - it.y; it.w = r.width; it.h = r.height;
    // smaller words are lighter and get pushed further
    it.k = clamp(900 / Math.max(300, r.width * r.height), 0.3, 1);
  }
}

// A pressure pulse at screen point (x, y): words within reach are pushed away from it.
export function pushDrift(x, y, strength, reach) {
  if (reduced) return;
  for (const it of items) {
    const cx = it.l + it.x + it.w / 2, cy = it.t + it.y - S.y + it.h / 2;
    const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy) || 1;
    if (d > reach) continue;
    const k = (1 - d / reach) * strength * (0.5 + it.k * 0.5);
    it.vx += dx / d * k; it.vy += dy / d * k;
    it.vr += (dx > 0 ? 1 : -1) * k * 0.25;
  }
}

export function updateDrift(dt) {
  if (reduced) return;
  const fishIn = S.fishOn && !F.land && !S.diveOpen, T = S.t;
  for (const it of items) {
    const l = it.l + it.x, t = it.t + it.y - S.y;
    if (t > S.H + 60 || t + it.h < -60) continue;
    const cx = l + it.w / 2, cy = t + it.h / 2, wy = cy + S.y;
    if (fishIn && F.speed > 0.3) {
      const m = 22;
      if (F.x > l - m && F.x < l + it.w + m && F.y > t - m && F.y < t + it.h + m) {
        // carried along with the fish, and nudged out of its path
        const dx = cx - F.x, dy = cy - F.y, d = Math.hypot(dx, dy) || 1, k = 0.035 * it.k * dt;
        it.vx += (F.vx * 0.6 + dx / d * F.speed * 0.5) * k;
        it.vy += (F.vy * 0.6 + dy / d * F.speed * 0.5) * k;
        it.vr += ((F.x - cx) * F.vy - (F.y - cy) * F.vx) * 0.00008 * it.k * dt;
      }
    }
    // the swell: a slow wave travelling through the text
    // (long wavelength, so a line of text rises and falls together and never looks jumbled)
    const hx = Math.sin(T * 0.35 + cx * 0.0016 + wy * 0.001) * 1.8;
    const hy = Math.sin(T * 0.5 + cx * 0.0022 - wy * 0.0012) * 2.2;
    const [fx, fy] = current(cx, wy, T);
    it.vx += fx * 0.002 * dt; it.vy += fy * 0.002 * dt;
    it.vx -= (it.x - hx) * 0.006 * dt; it.vy -= (it.y - hy) * 0.006 * dt; it.vr -= it.rot * 0.008 * dt;
    const d = Math.pow(0.94, dt), dr = Math.pow(0.92, dt);
    it.vx *= d; it.vy *= d; it.vr *= dr;
    it.x = clamp(it.x + it.vx * dt, -80, 80); it.y = clamp(it.y + it.vy * dt, -50, 50); it.rot = clamp(it.rot + it.vr * dt, -8, 8);
    const tf = `translate3d(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px,0) rotate(${it.rot.toFixed(2)}deg)`;
    if (tf !== it.shown) { it.el.style.transform = tf; it.shown = tf; }
  }
}
