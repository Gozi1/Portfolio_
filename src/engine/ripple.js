// Click ripple: a refraction wave, like looking into the water from above (clickfx.js picks
// how strong and wide it is for each depth, or skips it where there's no surface to bend light).
// A ring-shaped displacement map spreads from the click point and fades, bending
// both the ocean (back canvas) and the section you clicked in (cards, text) as it passes.
// Built from SVG filters (feImage + feDisplacementMap), active only while a ripple runs.
import { reduced } from './util.js';

const NS = 'http://www.w3.org/2000/svg';
const DURATION = 1100;
let tex = null, run = null;
const filters = {};

// Ring texture: R/G encode a radial push/pull, 128 = no displacement.
function makeTexture() {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d'), id = c.createImageData(N, N), d = id.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const nx = i / (N / 2) - 1, ny = j / (N / 2) - 1, r = Math.hypot(nx, ny), k = (j * N + i) * 4;
    if (r >= 1 || r < 1e-3) { d[k] = d[k + 1] = 128; d[k + 2] = 128; d[k + 3] = 0; continue; }
    const env = Math.pow(r, 1.4) * (1 - r) * 3.2;                 // strongest just behind the leading edge
    const wave = Math.sin(r * Math.PI * 7) * env;
    d[k] = 128 + 127 * Math.max(-1, Math.min(1, nx / r * wave));
    d[k + 1] = 128 + 127 * Math.max(-1, Math.min(1, ny / r * wave));
    d[k + 2] = 128;
    d[k + 3] = 255 * Math.min(1, (1 - r) / 0.12);                // soft outer edge
  }
  c.putImageData(id, 0, 0);
  return cv.toDataURL();
}

function makeFilter(id, svg) {
  const f = document.createElementNS(NS, 'filter');
  f.setAttribute('id', id);
  f.setAttribute('filterUnits', 'userSpaceOnUse');
  f.setAttribute('primitiveUnits', 'userSpaceOnUse');
  f.setAttribute('color-interpolation-filters', 'sRGB');
  const flood = document.createElementNS(NS, 'feFlood');
  flood.setAttribute('flood-color', 'rgb(128,128,128)'); flood.setAttribute('result', 'flat');
  const img = document.createElementNS(NS, 'feImage');
  img.setAttribute('href', tex); img.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', tex);
  img.setAttribute('preserveAspectRatio', 'none'); img.setAttribute('result', 'ring');
  const comp = document.createElementNS(NS, 'feComposite');
  comp.setAttribute('in', 'ring'); comp.setAttribute('in2', 'flat'); comp.setAttribute('operator', 'over'); comp.setAttribute('result', 'map');
  const disp = document.createElementNS(NS, 'feDisplacementMap');
  disp.setAttribute('in', 'SourceGraphic'); disp.setAttribute('in2', 'map');
  disp.setAttribute('xChannelSelector', 'R'); disp.setAttribute('yChannelSelector', 'G'); disp.setAttribute('scale', '0');
  f.append(flood, img, comp, disp);
  svg.appendChild(f);
  filters[id] = { f, img, disp };
}

export function initRipple() {
  if (reduced) return;
  tex = makeTexture();
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  makeFilter('rip-bg', svg);
  makeFilter('rip-zone', svg);
  document.body.prepend(svg);
}

// opts: amp (px of bend at the start), reach (final radius), ms (duration)
export function ripple(clientX, clientY, section, opts = {}) {
  if (reduced || !tex) return;
  stop();
  run = { t0: performance.now(), x: clientX, y: clientY, section, bg: document.getElementById('ocean'),
    amp: opts.amp ?? 46, reach: opts.reach ?? 520, ms: opts.ms ?? DURATION };
  run.bg.style.filter = 'url(#rip-bg)';
  if (section) section.style.filter = 'url(#rip-zone)';
}

function stop() {
  if (!run) return;
  run.bg.style.filter = '';
  if (run.section) run.section.style.filter = '';
  run = null;
}

function place(fl, el, x, y, R, amp) {
  const w = el.offsetWidth, h = el.offsetHeight;
  fl.f.setAttribute('x', -40); fl.f.setAttribute('y', -40);
  fl.f.setAttribute('width', w + 80); fl.f.setAttribute('height', h + 80);
  fl.img.setAttribute('x', (x - R).toFixed(1)); fl.img.setAttribute('y', (y - R).toFixed(1));
  fl.img.setAttribute('width', (R * 2).toFixed(1)); fl.img.setAttribute('height', (R * 2).toFixed(1));
  fl.disp.setAttribute('scale', amp.toFixed(1));
}

export function updateRipple(now) {
  if (!run) return;
  const p = (now - run.t0) / run.ms;
  if (p >= 1) { stop(); return; }
  const R = 40 + (1 - Math.pow(1 - p, 2)) * run.reach, amp = run.amp * Math.pow(1 - p, 1.5);
  place(filters['rip-bg'], run.bg, run.x, run.y, R, amp);
  if (run.section) {
    const r = run.section.getBoundingClientRect();
    place(filters['rip-zone'], run.section, run.x - r.left, run.y - r.top, R, amp);
  }
}
