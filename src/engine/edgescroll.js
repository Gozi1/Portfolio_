/* Edge scrolling: rest the pointer near the top or bottom edge and the page dives or
   resurfaces. Follows the usual edge-autoscroll conventions (OS drag-and-drop autoscroll,
   tldraw, Trello), tuned to read intent:
   - a short dwell (~140 ms) before anything happens, so passing through the band does nothing
   - speed starts at once (no dead zone) and grows the deeper you push into the band
   - the longer you hold, the faster it goes (up to 2.2x over 1.4 s): "I mean to go far"
   - throwing the pointer at the edge starts it a little faster than drifting into it
   - speed eases in and glides out, so there is never a jolt or a dead stop
   The fish swims with it (cursor.js reads S.edge) instead of stalling at the edge. */
import { S } from './world.js';

const EDGE = 80;                           // trigger band, px from the screen edge
const SPEED = 8;                           // px per frame at the very edge, before hold acceleration
const DWELL = 140, ACCEL_MS = 1400, ACCEL_MAX = 1.2;
const ptr = { y: 0, on: false, vy: 0, t: 0 };
const st = { v: 0, acc: 0, dir: 0, since: 0, boost: 0 };

addEventListener('pointermove', e => {
  const now = performance.now(), dtm = Math.max(1, now - ptr.t);
  ptr.vy = dtm < 100 ? ptr.vy * 0.6 + (e.clientY - ptr.y) / dtm * 0.4 : 0;   // px per ms, smoothed
  ptr.t = now;
  ptr.on = e.pointerType === 'mouse' && !e.buttons && !(e.target.closest && e.target.closest('.controls, #gauge'));
  ptr.y = e.clientY;
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { ptr.on = false; });
addEventListener('blur', () => { ptr.on = false; });
addEventListener('pointerdown', () => { ptr.on = false; });   // clicking or dragging never scrolls by itself

export function updateEdgeScroll(dt) {
  const H = innerHeight, now = performance.now();
  let dir = 0, k = 0;
  if (ptr.on) {
    if (ptr.y < EDGE) { dir = -1; k = (EDGE - ptr.y) / EDGE; }
    else if (ptr.y > H - EDGE) { dir = 1; k = (ptr.y - (H - EDGE)) / EDGE; }
  }
  k = Math.min(1, Math.max(0, k));
  if (dir !== st.dir) {
    st.dir = dir; st.since = now;
    st.boost = dir ? Math.min(1, Math.max(0, ptr.vy * dir - 0.5) / 3) * 0.6 : 0;   // thrown at the edge
  }
  let target = 0;
  const held = now - st.since;
  if (dir && held >= DWELL * (1 - st.boost)) {
    const hold = 1 + ACCEL_MAX * Math.min(1, (held - DWELL) / ACCEL_MS);
    const thrown = 1 + st.boost * Math.max(0, 1 - held / 1000);
    target = dir * (0.28 + 0.72 * k * k) * Math.max(hold, thrown) * SPEED;
  }
  st.v = target ? st.v + (target - st.v) * (1 - Math.pow(0.84, dt)) : st.v * Math.pow(0.86, dt);
  if (Math.abs(st.v) < 0.05) st.v = 0;
  if (st.v) {
    st.acc += st.v * dt;
    const step = st.acc < 0 ? Math.ceil(st.acc) : Math.floor(st.acc);   // whole pixels; keep the remainder
    if (step) { scrollBy(0, step); st.acc -= step; }
  } else st.acc = 0;
  S.edge.x = 0; S.edge.y = st.v;
}
