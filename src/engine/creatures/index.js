// Spawn table per zone, and the update/draw loop.
// Only the visible zone plus one either side updates; at most ~60 creature updates per frame.
import { S, L, colorAt } from '../world.js';
import { current } from '../current.js';
import { F } from '../cursor.js';
import { stripW } from '../terrain.js';
import { School } from './boids.js';
import { Ray } from './ray.js';
import { Jelly } from './jelly.js';
import { Lanternfish } from './lanternfish.js';
import { Whale } from './whale.js';
import { Siphonophore } from './siphonophore.js';
import { Gulper } from './eel.js';
import { CombJelly, VampireSquid, Hatchetfish } from './deepsea.js';

const BUDGET = 60;
const list = [];
let onWhale = null;
export const setWhaleCall = fn => { onWhale = fn; };

// What creatures get to know about the world each frame.
export const world = {
  t: 0, storm: 0, W: 0, H: 0, scrollY: 0, camX: 0, fish: F, fishActive: false, current, colorAt,
  distToFish(c) { return this.fishActive ? Math.hypot(c.sx(this) - F.x, c.sy(this) - F.y) : Infinity; },
};

export function syncWorld() {
  world.t = S.t; world.storm = S.storm; world.W = S.W; world.H = S.H;
  world.scrollY = S.y; world.camX = S.camX;
  world.fishActive = S.fishOn && !F.land && !S.diveOpen;
}

export function spawnCreatures() {
  list.length = 0;
  const { W, H } = S, t = L.tops, fl = L.floors, SW = stripW(), small = W < 700;

  // Restrained: a few creatures per zone, all in the haze (see Creature.tint), none of them
  // cartoon characters. They give the water life without competing with the page.

  // Shallows (1): a school of fish, a ray gliding over the sand
  list.push(new School({ zone: 1, yMin: t[1] + H * 0.2, yMax: fl.shallows - H * 0.2, n: small ? 12 : 16 }));
  list.push(new Ray({ zone: 1, x: W * 0.7, floor: fl.shallows - H * 0.05 }));

  // Reef (2): a second, smaller school among the kelp
  list.push(new School({ zone: 2, yMin: t[2] + H * 0.3, yMax: fl.reef - H * 0.15, n: small ? 8 : 12 }));

  // Twilight (3): two slow jellies and a few lanternfish lights
  const tw = { yMin: t[3] + H * 0.1, yMax: t[4] - H * 0.25 };
  list.push(new Jelly({ zone: 3, x: W * 0.12, y: t[3] + H * 0.3, r: 30, hue: 195, ph: 0 }));
  list.push(new Jelly({ zone: 3, x: W * 0.86, y: t[3] + H * 0.9, r: 24, hue: 205, ph: 2 }));
  for (let i = 0; i < 4; i++) {
    list.push(new Lanternfish({ zone: 3, ...tw, x: W * Math.random(), y: tw.yMin + Math.random() * (tw.yMax - tw.yMin) }));
  }
  // ...a comb jelly shimmering in the lure's light, and a little group of hatchetfish
  list.push(new CombJelly({ zone: 3, x: W * 0.62, y: t[3] + H * 0.55 }));
  list.push(new Hatchetfish({ zone: 3, ...tw, x: W * 0.3, y: t[3] + H * 0.7, n: small ? 3 : 4 }));
  if (!small) list.push(new Hatchetfish({ zone: 3, ...tw, x: W * 0.8, y: t[3] + H * 0.35, n: 3 }));

  // Deep (4): the rare whale far off, a siphonophore chain, a vampire squid drifting with its
  // cape, a gulper eel that sometimes follows the lure, another comb jelly
  const dp = { yMin: t[4] + H * 0.15, yMax: t[4] + H * 0.85 };
  list.push(new Jelly({ zone: 4, x: W * 0.78, y: t[4] + H * 0.25, r: 26, hue: 210, ph: 1.3 }));
  list.push(new Whale({ zone: 4, y: t[4] + H * 0.42, onCall: () => onWhale && onWhale() }));
  list.push(new Siphonophore({ zone: 4, ...dp }));
  list.push(new VampireSquid({ zone: 4, ...dp, x: W * 0.25, y: t[4] + H * 0.55 }));
  list.push(new CombJelly({ zone: 4, x: W * 0.45, y: t[4] + H * 0.3, s: 0.9 }));
  if (!small) list.push(new Gulper({ zone: 4, ...dp, x: W * 0.6, y: t[4] + H * 0.7 }));
}

export function updateCreatures(dt, w) {
  let budget = BUDGET;
  for (const c of list) {
    c.active = Math.abs(c.zone - S.zone) <= 1;
    if (!c.active || c.budget > budget) continue;   // asleep, or over budget this frame
    budget -= c.budget;
    c.update(dt, w);
  }
}

export function drawCreatures(ctx, layer, w) {
  for (const c of list) if (c.active && c.layer === layer) c.draw(ctx, w);
}
