// The rows of information, and the two ways the world reaches them:
//  - twilight: rows sit almost unseen in the dark and come up as the fish's lure (or the
//    pointer, with the fish off) comes near, like things appearing in a torch beam
//  - deep: the contact details glow faintly and brighten in the same light
// Nothing else moves the text. The ocean is the atmosphere; the information stays still.
import { S } from './world.js';
import { F } from './cursor.js';
import { clamp, $$ } from './util.js';

const lit = [], glow = [];

export function initEntries() {
  lit.length = 0; glow.length = 0;
  for (const el of $$('#twilight .entry')) lit.push({ el, l: 0, t: 0, w: 0, h: 0, v: 0, shown: -1 });
  for (const el of $$('[data-glow]')) glow.push({ el, l: 0, t: 0, w: 0, h: 0, v: 0, shown: -1 });
}

export function measureEntries() {
  for (const o of [...lit, ...glow]) {
    const r = o.el.getBoundingClientRect();
    o.l = r.left; o.t = r.top + scrollY; o.w = r.width; o.h = r.height;
  }
}

const dist = (px, py, o) => {
  const t = o.t - S.y, dx = Math.max(o.l - px, 0, px - (o.l + o.w)), dy = Math.max(t - py, 0, py - (t + o.h));
  return Math.hypot(dx, dy);
};

function light(o, reachLure, reachPtr) {
  let target = 0;
  const lure = S.fishOn && !F.land && F.lure > 0.05;
  if (lure) target = clamp(1 - dist(F.lx, F.ly, o) / reachLure) * clamp(F.lure * 1.5);
  else if (S.hasMouse) target = clamp(1 - dist(S.mx, S.my, o) / reachPtr);
  if (o.el.matches(':focus-within, :hover')) target = 1;
  return target;
}

export function updateEntries(dt) {
  for (const o of lit) {
    const t = o.t - S.y; if (t > S.H + 100 || t + o.h < -100) continue;
    const target = light(o, 260, 220);
    o.v += (target - o.v) * (target > o.v ? 0.12 : 0.025) * dt;   // comes up quickly, fades slowly
    if (Math.abs(o.v - o.shown) > 0.01) { o.el.style.setProperty('--lit', o.v.toFixed(3)); o.shown = o.v; }
  }
  for (const o of glow) {
    const t = o.t - S.y; if (t > S.H + 100 || t + o.h < -100) continue;
    const target = light(o, 240, 200) * 0.9;
    o.v += (target - o.v) * 0.1 * dt;
    if (Math.abs(o.v - o.shown) > 0.01) { o.el.style.setProperty('--glow', o.v.toFixed(3)); o.shown = o.v; }
  }
}
