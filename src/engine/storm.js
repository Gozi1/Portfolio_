// Storms on section change, kept subtle: the water darkens and churns and creatures
// react, but the page itself never shakes.
import { S } from './world.js';
import { clamp, reduced } from './util.js';

const MAX = 0.6;

export function kickStorm(v) { if (!reduced) S.storm = Math.min(MAX, S.storm + v); }

export function updateStorm(dt, zoneChanged) {
  S.vel = S.vel * 0.85 + Math.abs(S.dy) * 0.15;
  if (zoneChanged) S.storm = Math.min(MAX, S.storm + 0.45);
  S.storm = Math.min(MAX, Math.max(S.storm * Math.pow(0.97, dt), clamp(S.vel / 90) * 0.5));
  if (reduced) S.storm = 0;
}
