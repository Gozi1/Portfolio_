// World state shared by every layer: depth model, colours, and the camera
// (vertical = scrollY, horizontal = one camX per zone, blended on screen).
import { $, lerp, hex } from './util.js';

export const ZONES = [
  { id: 'surface', label: 'Shore', m: 0 },
  { id: 'shallows', label: 'Work', m: 10 },
  { id: 'reef', label: 'Projects', m: 60 },
  { id: 'twilight', label: 'Hobbies', m: 300 },
  { id: 'abyss', label: 'Contact', m: 1500 },
];

// dt is in 60 fps frames (1 = 16.7 ms); t is in seconds.
export const S = {
  W: innerWidth, H: innerHeight, DPR: 1, lowRes: false,
  t: 0, dt: 1, y: 0, dy: 0, vel: 0, storm: 0, zone: -1,
  mx: innerWidth * 0.5, my: innerHeight * 0.5, hasMouse: false, hover: false,
  fishOn: true, camX: 0, dCam: 0, diveOpen: false,
  edge: { x: 0, y: 0 },   // current edge-scroll speed (tracks.js), px per frame
};

export const L = { wl: 600, tops: [0, 800, 1600, 2400, 3200], ranges: [], docH: 4000, depth: [], colors: [], floors: {} };

// Each row feeds its zone's camera (tracks.js sets target = scrollLeft).
export const zoneCam = {
  shallows: { x: 0, target: 0 },
  reef: { x: 0, target: 0 },
  twilight: { x: 0, target: 0 },
};

const docBottom = sel => { const el = $(sel); return el ? el.getBoundingClientRect().bottom + scrollY : 0; };

export function measureWorld() {
  const main = $('#main'), surf = $('#surface'), H = S.H;
  L.tops = ZONES.map(z => document.getElementById(z.id).offsetTop + main.offsetTop);
  L.wl = main.offsetTop + surf.offsetTop + surf.offsetHeight * 0.78;
  L.docH = document.documentElement.scrollHeight;
  const t = L.tops;
  L.ranges = t.map((y, i) => [y, i < t.length - 1 ? t[i + 1] : L.docH]);
  // Where each zone's seabed / ledge sits (terrain, coral, kelp roots, creatures that live on the floor).
  L.floors = {
    shallows: t[2] - H * 0.1,
    reef: Math.min(t[3] - H * 0.15, docBottom('#reef .entries') + H * 0.25),
    twilight: Math.min(t[4] - H * 0.2, docBottom('#twilight .entries') + H * 0.35),
    abyss: L.docH - H * 0.14,
  };
  L.depth = [[L.wl, 0, 0], [t[1], 10, 0.08], [t[2], 60, 0.3], [t[3], 300, 0.6], [t[4], 1500, 0.88], [L.docH, 4000, 1]];
  // Atmospheric: clear turquoise only right at the shore, then it closes in to a deep, quiet
  // blue within the first screen, and to near-black navy at the bottom. Text under water is
  // one pale ink throughout, so every step here is dark enough to read it on.
  L.colors = [
    [0, '#f4e6c8'], [L.wl - 160, '#eedbb3'], [L.wl - 34, '#dcc493'], [L.wl - 4, '#a9d6d4'], [L.wl + 30, '#7fbfc6'],
    [t[1], '#2f7898'], [t[1] + H * 0.6, '#1c5d80'], [t[2], '#134a6d'], [t[2] + H * 0.6, '#0e3a5b'], [t[3], '#0a2b48'],
    [t[3] + H * 0.9, '#071f37'], [t[4], '#041328'], [L.docH, '#010610'],
  ].map(([y, c]) => [y, hex(c)]);
}

export function colorAt(y) {
  const s = L.colors;
  if (!s.length) return [6, 23, 58];
  if (y <= s[0][0]) return s[0][1];
  for (let i = 1; i < s.length; i++) if (y <= s[i][0]) {
    const k = (y - s[i - 1][0]) / Math.max(1, s[i][0] - s[i - 1][0]);
    return s[i - 1][1].map((v, j) => lerp(v, s[i][1][j], k));
  }
  return s[s.length - 1][1];
}

export function depthAt(y) {
  const s = L.depth;
  if (!s.length || y <= s[0][0]) return { m: 0, n: 0 };
  for (let i = 1; i < s.length; i++) if (y <= s[i][0]) {
    const k = (y - s[i - 1][0]) / Math.max(1, s[i][0] - s[i - 1][0]);
    return { m: lerp(s[i - 1][1], s[i][1], k), n: lerp(s[i - 1][2], s[i][2], k) };
  }
  return { m: 4000, n: 1 };
}

export function zoneAt(y) {
  let z = 0;
  for (let i = 0; i < L.tops.length; i++) if (y >= L.tops[i] - S.H * 0.1) z = i;
  return z;
}

// Ease every zone camera, then mix them by how much of each zone is on screen,
// so the background never snaps when you scroll from a moved row into one you haven't.
export function updateCamera(dt) {
  const k = 1 - Math.pow(1 - 0.12, dt);
  for (const z of Object.values(zoneCam)) z.x += (z.target - z.x) * k;
  const top = S.y, bot = S.y + S.H;
  let sum = 0, acc = 0;
  ZONES.forEach((z, i) => {
    const r = L.ranges[i]; if (!r) return;
    const ov = Math.max(0, Math.min(bot, r[1]) - Math.max(top, r[0]));
    sum += ov; acc += ov * (zoneCam[z.id] ? zoneCam[z.id].x : 0);
  });
  const cam = sum ? acc / sum : 0;
  S.dCam = cam - S.camX;
  S.camX = cam;
}
