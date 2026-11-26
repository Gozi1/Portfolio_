// Lateral rows. Each row's scrollLeft drives its zone's camera (Fix 4),
// and a fast sideways swipe stirs a wake into the shared current.
import { S, zoneCam } from './world.js';
import { addWake } from './current.js';
import { reduced } from './util.js';

/* ---------- edge scrolling ----------
   Rest the pointer near an edge of the screen and the world moves that way: top/bottom edges
   scroll the page (dive / resurface), left/right edges slide the row under the pointer.
   Follows the usual edge-autoscroll conventions (drag-and-drop autoscroll in OSes, tldraw,
   Trello), tuned so it reads your intent:
   - a short dwell (~140 ms) before anything happens, so passing through the band does nothing
   - speed starts at once (no dead zone) and grows the deeper you push into the band
   - the longer you hold, the faster it goes (up to ~2.6x over 1.2 s): "I mean to go far"
   - throwing the pointer at the edge starts it faster than drifting into it
   - speed eases in and glides out, so there is never a jolt or a dead stop
   The fish swims with it (cursor.js reads S.edge) instead of stalling at the edge. */
const EDGE_X = 110, EDGE_Y = 80;          // trigger bands, px from the screen edge
const ROW_SPEED = 11, PAGE_SPEED = 8;     // px per frame at the very edge, before hold acceleration
const DWELL = 140, ACCEL_MS = 1400, ACCEL_MAX = 1.2;   // holding builds up to 2.2x (page ~1000 px/s)
const tracks = [];
const ptr = { x: 0, y: 0, on: false, vx: 0, vy: 0, t: 0 };
const edge = { row: null, rowPos: 0, rowV: 0, pageV: 0, pageAcc: 0, since: { x: 0, y: 0 }, boost: { x: 0, y: 0 }, dir: { x: 0, y: 0 } };

addEventListener('pointermove', e => {
  const now = performance.now(), dtm = Math.max(1, now - ptr.t);
  if (dtm < 100) {   // pointer speed, px per ms, smoothed
    ptr.vx = ptr.vx * 0.6 + (e.clientX - ptr.x) / dtm * 0.4;
    ptr.vy = ptr.vy * 0.6 + (e.clientY - ptr.y) / dtm * 0.4;
  } else { ptr.vx = ptr.vy = 0; }
  ptr.t = now;
  ptr.on = e.pointerType === 'mouse' && !e.buttons && !(e.target.closest && e.target.closest('.controls, #dive, #gauge'));
  ptr.x = e.clientX; ptr.y = e.clientY;
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { ptr.on = false; });
addEventListener('blur', () => { ptr.on = false; });
addEventListener('pointerdown', () => { ptr.on = false; });   // clicking or dragging never scrolls by itself

// how far into the band: 0 at its inner edge, 1 at the screen edge; never a dead zone
const depth = (d, band) => Math.min(1, Math.max(0, band - d) / band);
const speedCurve = k => k <= 0 ? 0 : 0.28 + 0.72 * k * k;

// One axis: dir is -1/0/1, k is depth into the band. Returns the target speed multiplier.
function axis(name, dir, k, towardV, now) {
  if (dir !== edge.dir[name]) {
    edge.dir[name] = dir; edge.since[name] = now;
    // thrown at the edge: up to +60% to start with, fading over the first second
    edge.boost[name] = dir ? Math.min(1, Math.max(0, towardV * dir - 0.5) / 3) * 0.6 : 0;
  }
  if (!dir) return 0;
  const held = now - edge.since[name];
  if (held < DWELL * (1 - edge.boost[name])) return 0;   // a fast throw skips most of the dwell
  const hold = 1 + ACCEL_MAX * Math.min(1, (held - DWELL) / ACCEL_MS);
  const throwK = 1 + edge.boost[name] * Math.max(0, 1 - held / 1000);
  return dir * speedCurve(k) * Math.max(hold, throwK);
}

export function updateEdgeScroll(dt) {
  const on = ptr.on && !S.diveOpen, W = innerWidth, H = innerHeight, now = performance.now();
  const ease = 1 - Math.pow(1 - 0.16, dt);     // ease in
  const glide = Math.pow(0.86, dt);            // glide out

  // vertical: the page
  let dy = 0, ky = 0;
  if (on) { if (ptr.y < EDGE_Y) { dy = -1; ky = depth(ptr.y, EDGE_Y); } else if (ptr.y > H - EDGE_Y) { dy = 1; ky = depth(H - ptr.y, EDGE_Y); } }
  const ty = axis('y', dy, ky, ptr.vy, now) * PAGE_SPEED;
  edge.pageV = ty ? edge.pageV + (ty - edge.pageV) * ease : edge.pageV * glide;
  if (Math.abs(edge.pageV) < 0.05) edge.pageV = 0;
  if (edge.pageV) {
    edge.pageAcc += edge.pageV * dt;
    const step = edge.pageAcc < 0 ? Math.ceil(edge.pageAcc) : Math.floor(edge.pageAcc);   // whole pixels; keep the remainder
    if (step) { scrollBy(0, step); edge.pageAcc -= step; }
  } else edge.pageAcc = 0;

  // horizontal: the row under the pointer
  let dx = 0, kx = 0, row = null;
  if (on) {
    if (ptr.x < EDGE_X) { dx = -1; kx = depth(ptr.x, EDGE_X); } else if (ptr.x > W - EDGE_X) { dx = 1; kx = depth(W - ptr.x, EDGE_X); }
    if (dx) for (const tr of tracks) {
      const r = tr.getBoundingClientRect();
      if (ptr.y >= r.top && ptr.y <= r.bottom) { row = tr; break; }
    }
  }
  if (!row) dx = 0;
  const tx = axis('x', dx, kx, ptr.vx, now) * ROW_SPEED;
  if (row && row !== edge.row) {
    if (edge.row) edge.row.classList.remove('auto');
    edge.row = row; edge.rowPos = row.scrollLeft; edge.rowV = 0; row.classList.add('auto');
  }
  edge.rowV = tx ? edge.rowV + (tx - edge.rowV) * ease : edge.rowV * glide;
  if (Math.abs(edge.rowV) < 0.05) edge.rowV = 0;
  const t = edge.row;
  if (t) {
    const max = t.scrollWidth - t.clientWidth;
    if (edge.rowV) {
      edge.rowPos = Math.max(0, Math.min(max, edge.rowPos + edge.rowV * dt));
      t.scrollLeft = edge.rowPos;
      if (edge.rowPos <= 0 || edge.rowPos >= max) edge.rowV = 0;
    }
    if (!edge.rowV) { t.classList.remove('auto'); edge.row = null; }   // snapping comes back and settles on the nearest card
  }
  // the fish reads this to swim with the scroll
  S.edge.x = edge.rowV; S.edge.y = edge.pageV;
}

export function setupTrack(wrap, zoneId) {
  const track = wrap.querySelector('.track'), cards = [...track.children], dots = [...wrap.querySelectorAll('.dots button')];
  tracks.push(track);
  const step = () => cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
  wrap.querySelectorAll('.arrow').forEach(b => b.addEventListener('click', () => track.scrollBy({ left: step() * +b.dataset.dir, behavior: reduced ? 'auto' : 'smooth' })));
  dots.forEach((d, i) => d.addEventListener('click', () => track.scrollTo({ left: step() * i, behavior: reduced ? 'auto' : 'smooth' })));

  track._sl = track.scrollLeft;
  let lastL = track.scrollLeft;
  track.addEventListener('scroll', () => {
    const sl = track.scrollLeft;
    track._sl = sl;
    if (zoneCam[zoneId]) zoneCam[zoneId].target = sl;
    const i = Math.round(sl / step());
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    addWake(-(sl - lastL) * 0.02);   // swimming right pushes the water gently left past you
    lastL = sl;
  }, { passive: true });

  // drag with the mouse
  let down = false, moved = false, sx = 0, sl0 = 0;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; sx = e.clientX; sl0 = track.scrollLeft; });
  addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('dragging'); }
    if (moved) track.scrollLeft = sl0 - dx;
  });
  addEventListener('pointerup', () => { if (!down) return; down = false; if (moved) { track.classList.remove('dragging'); setTimeout(() => moved = false, 0); } });
  track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
}
