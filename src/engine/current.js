// ONE current field shared by everything: particles, kelp, creatures, cards
// and the fish all read current(x, y, t), so the water moves as one body.
// A fast sideways swipe adds a short "wake" burst in the opposite direction.
import { S } from './world.js';
import { clamp } from './util.js';

let wake = 0;

export function addWake(v) { wake = clamp(wake + v, -6, 6); }

export function updateCurrent(dt) { wake *= Math.pow(0.93, dt); }

// x: screen/world x, y: document y, t: seconds. Returns [fx, fy] in px/frame-ish units.
export function current(x, y, t) {
  const s = 1 + S.storm * 3.5;
  const fx = (Math.sin(t * 0.23 + y * 0.0018) * 1.1 + 0.35 + Math.sin(t * 0.5 + x * 0.004 + y * 0.002) * 0.25) * s + wake;
  const fy = Math.sin(t * 0.7 + y * 0.01 + x * 0.003) * 0.35 * (1 + S.storm * 5);
  return [fx, fy];
}
