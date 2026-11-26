// Materials of the place. Every information card is an object found at its depth.
// Each one is rendered procedurally as a height field, lit from the surface:
//  - glass: a slab of frosted sea glass (shallows). Worn smooth, thick rounded edges, frosted
//           surface with tumbling marks, a bright rim where the light catches the edge.
//  - stone: a slab of porous reef limestone (reef). Rough outline, pitted surface, patches of
//           coralline algae creeping in from the edges, shaded by the light from above.
//  - paper: the note from the bottle (surface). Aged paper, fibres, foxing, a torn edge.
// Twilight has no material at all: there the text itself is the light (CSS).
// Rendered once per size into a blob URL and used as the element's background.
import { noise2 } from './noise.js';
import { clamp, lerp, mix, shade } from './util.js';

const cache = new Map();
const LIGHT = (() => { const v = [-0.35, -0.75, 0.56], l = Math.hypot(...v); return v.map(x => x / l); })();

// fractal noise, 0-centred
const fbm = (x, y, oct = 3) => { let a = 0, amp = 0.5, f = 1; for (let i = 0; i < oct; i++) { a += noise2(x * f, y * f) * amp; f *= 2.03; amp *= 0.5; } return a; };

// signed distance to a rounded box centred at (0,0)
const sdBox = (px, py, hx, hy, r) => {
  const qx = Math.abs(px) - hx + r, qy = Math.abs(py) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};

const SPEC = {
  glass: { edgeAmp: 6, edgeF: 0.006, rough: 0.6, radius: 30, bevel: 16 },
  stone: { edgeAmp: 9, edgeF: 0.012, rough: 2.6, radius: 16, bevel: 12 },
  paper: { edgeAmp: 2, edgeF: 0.03, rough: 2.4, radius: 2, bevel: 3 },
};

function render(kind, w, h, seed, water) {
  const sp = SPEC[kind];
  const pad = sp.edgeAmp + sp.rough + 3;
  // big surfaces render at a lower resolution (s < 1) and are scaled up; all maths is in CSS px
  const s = Math.min(1, Math.sqrt(170000 / (w * h)));
  const GW = Math.round(w * s), GH = Math.round(h * s);
  const cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
  const c = cv.getContext('2d'), img = c.createImageData(GW, GH), d = img.data;
  const N = GW * GH, hf = new Float32Array(N), ef = new Float32Array(N);
  const mf = kind === 'stone' ? new Float32Array(N) : null, gf = kind === 'stone' ? new Float32Array(N) : null;
  const ox = seed * 97.3, oy = seed * 41.7;
  const hx = w / 2 - pad, hy = h / 2 - pad;

  // 1. shape + height field
  for (let Y = 0; Y < GH; Y++) for (let X = 0; X < GW; X++) {
    const i = Y * GW + X, x = X / s, y = Y / s;
    let sd = sdBox(x - w / 2, y - h / 2, hx, hy, sp.radius);
    sd += fbm(x * sp.edgeF + ox, y * sp.edgeF + oy, 2) * sp.edgeAmp * 2;
    if (kind !== 'glass') sd += noise2(x * 0.09 + oy, y * 0.09 + ox) * sp.rough;
    const e = -sd;                                        // depth inside the outline, px
    ef[i] = e;
    if (e <= -1) { hf[i] = 0; continue; }
    const k = clamp(e / sp.bevel);
    let hh;
    if (kind === 'glass') {
      hh = k * k * (3 - 2 * k);                           // worn, softly rounded edge on a flat slab
      hh += fbm(x * 0.015 + ox, y * 0.015 + oy, 2) * 0.08; // slight unevenness of a tumbled piece
    } else if (kind === 'stone') {
      hh = Math.pow(k, 0.55);
      const inner = clamp((e - 30) / 60);                 // calmer in the middle so text stays legible
      const relief = fbm(x * 0.012 + ox, y * 0.012 + oy, 3), grit = noise2(x * 0.06 + oy, y * 0.06 + ox);
      mf[i] = relief; gf[i] = grit;                       // reused for colour below
      hh += relief * lerp(0.55, 0.3, inner);              // broad weathered relief
      hh += grit * lerp(0.1, 0.05, inner);                // a little grit
      const pore = noise2(x * 0.16 + ox, y * 0.16 + oy) + noise2(x * 0.41 - oy, y * 0.41 + ox) * 0.35;
      if (pore > 0.62) hh -= (pore - 0.62) * lerp(2.4, 1.1, inner);   // pits of a porous rock
    } else {
      hh = k * 0.4 + fbm(x * 0.05 + ox, y * 0.08 + oy, 2) * 0.06;
    }
    hf[i] = hh;
  }

  // 2. shade
  const strength = kind === 'glass' ? 9 : kind === 'stone' ? 15 : 6;
  // frosted, milky pale-green glass: lighter than the water so it reads as an object in it
  const glassTint = mix([222, 240, 232], water, 0.18), glassDeep = mix([150, 200, 186], water, 0.22);
  const stoneBase = shade(mix([194, 184, 162], water, 0.42), -0.38);
  const algae = shade(mix([164, 104, 128], water, 0.35), -0.32);
  const sponge = shade(mix([178, 132, 84], water, 0.4), -0.35);
  const paperBase = [236, 224, 196];
  for (let Y = 0; Y < GH; Y++) for (let X = 0; X < GW; X++) {
    const i = Y * GW + X, e = ef[i], p = i * 4, x = X / s, y = Y / s;
    if (e <= -1) { d[p + 3] = 0; continue; }
    const cov = clamp(e * s + 0.5);                       // anti-aliased outline
    const hl = hf[X > 0 ? i - 1 : i], hr = hf[X < GW - 1 ? i + 1 : i], hu = hf[Y > 0 ? i - GW : i], hd = hf[Y < GH - 1 ? i + GW : i];
    let nx = (hl - hr) * strength * 0.5 * s, ny = (hu - hd) * strength * 0.5 * s, nz = 1;
    const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    const diff = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
    // specular (view straight on): reflect light about the normal
    const rz = 2 * (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) * nz - LIGHT[2];
    let r, g, b, a;

    if (kind === 'glass') {
      const k = clamp(e / sp.bevel);
      const cloud = fbm(x * 0.012 + ox, y * 0.012 + oy, 3);
      const grain = Math.random() - 0.5;
      // thicker at the rim: more colour, more opaque; frosted, cloudy middle
      const col = mix(glassDeep, glassTint, 0.45 + 0.55 * k);
      const lit = 0.9 + (diff - 0.6) * 0.3 + cloud * 0.07 + grain * 0.06;
      r = col[0] * lit; g = col[1] * lit; b = col[2] * lit;
      a = lerp(0.8, 0.6, k) + cloud * 0.07 + grain * 0.04;
      const spec = Math.pow(Math.max(0, rz), 40) * (1 - k * 0.7) * 0.8;
      r += spec * 255; g += spec * 255; b += spec * 255; a += spec * 0.3;
      // light gathered and focused inside the glass towards the lower edge
      const glow = clamp(1 - Math.abs(e - sp.bevel * 0.6) / 6) * clamp((y / h - 0.5) * 2) * 0.1;
      r += glow * 255; g += glow * 255; b += glow * 240;
    } else if (kind === 'stone') {
      let col = shade(stoneBase, mf[i] * 0.3 + gf[i] * 0.08);
      // coralline algae and the odd sponge creeping in from the edges
      const edgeK = clamp(1 - e / 70);
      const enc = edgeK > 0.05 ? fbm(x * 0.02 - ox, y * 0.02 + oy, 2) + edgeK * 0.55 - 0.45 : -1;
      if (enc > 0) col = mix(col, algae, clamp(enc * 3.2) * 0.85);
      const sp2 = edgeK > 0.3 ? noise2(x * 0.03 + oy * 2, y * 0.03 - ox) + edgeK * 0.4 - 0.78 : -1;
      if (sp2 > 0) col = mix(col, sponge, clamp(sp2 * 4) * 0.7);
      const ao = 0.62 + 0.38 * clamp(e / 10);
      const lit = (0.42 + diff * 0.78) * ao;
      r = col[0] * lit; g = col[1] * lit; b = col[2] * lit; a = 1;
      const spec = Math.pow(Math.max(0, rz), 10) * 0.08;
      r += spec * 200; g += spec * 220; b += spec * 235;
    } else {
      const fib = noise2(x * 0.6 + ox, y * 0.06 + oy) * 0.5 + noise2(x * 0.05, y * 0.7) * 0.3;
      const fox = Math.max(0, fbm(x * 0.03 + ox, y * 0.03 + oy, 3) - 0.28) * 1.6;
      const edgeK = clamp(1 - e / 40);
      let col = shade(paperBase, fib * 0.04 - edgeK * 0.16);
      col = mix(col, [176, 134, 82], clamp(fox + edgeK * 0.25) * 0.5);
      const lit = 0.9 + diff * 0.12 + (Math.random() - 0.5) * 0.04;
      r = col[0] * lit; g = col[1] * lit; b = col[2] * lit; a = 0.97;
    }
    d[p] = clamp(r, 0, 255); d[p + 1] = clamp(g, 0, 255); d[p + 2] = clamp(b, 0, 255); d[p + 3] = clamp(a * cov, 0, 1) * 255;
  }
  c.putImageData(img, 0, 0);

  // tumbling marks: the tiny frosted C-shaped scars every piece of sea glass has
  if (kind === 'glass') {
    c.scale(s, s);
    c.lineCap = 'round';
    const n = Math.round(w * h / 900);
    for (let i = 0; i < n; i++) {
      const x = pad + Math.random() * (w - pad * 2), y = pad + Math.random() * (h - pad * 2), r = 1 + Math.random() * 2.6;
      c.strokeStyle = `rgba(255,255,255,${0.08 + Math.random() * 0.14})`; c.lineWidth = 0.6 + Math.random() * 0.6;
      const a0 = Math.random() * 6.28;
      c.beginPath(); c.arc(x, y, r, a0, a0 + 2 + Math.random() * 2); c.stroke();
    }
  }
  return cv;
}

// Returns a promise of a blob URL for this material at this size.
export function material(kind, w, h, seed, water) {
  w = Math.max(40, Math.round(w)); h = Math.max(40, Math.round(h));
  const key = `${kind}|${w}|${h}|${seed.toFixed(3)}`;
  if (cache.has(key)) return cache.get(key);
  const p = new Promise(res => {
    // yield between renders so a row of cards never blocks a frame for long
    setTimeout(() => {
      const cv = render(kind, w, h, seed, water);
      cv.toBlob(b => res(b ? URL.createObjectURL(b) : cv.toDataURL()));
    }, 0);
  });
  cache.set(key, p);
  return p;
}

export const MATERIAL_OF = { shallows: 'glass', reef: 'stone', surface: 'paper' };
