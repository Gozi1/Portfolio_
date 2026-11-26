// What a click does depends on where you are, kept small and quiet:
//  sand      a dent pressed into the sand and a few grains kicked up (washed away by the waves)
//  sunlit    near the surface: a soft refraction ripple, like looking into the water from above
//  reef      deeper, the surface is gone: a faint pressure pulse
//  twilight  disturbed plankton flash blue-green in a widening ring (real bioluminescence)
//  deep      a slow pressure wave; a little silt lifts and drifts
import { S, L, depthAt, colorAt } from './world.js';
import { ripple } from './ripple.js';
import { pressSand } from './beach.js';
import { rand, clamp, TAU, mix } from './util.js';

const P = [];   // short-lived particles, screen space x, document space y

export function envAt(docY) {
  if (docY < L.wl - 6) return 'sand';
  const n = depthAt(docY).n;
  return n < 0.26 ? 'sunlit' : n < 0.58 ? 'reef' : n < 0.86 ? 'twilight' : 'deep';
}

export function clickFx(x, y, section) {
  const wy = S.y + y, env = envAt(wy);
  switch (env) {
    case 'sand': {
      pressSand(x, wy);
      const sand = [[226, 200, 150], [240, 222, 182], [196, 164, 112]];
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI / 2 + rand(-1.1, 1.1), v = rand(1, 3);
        P.push({ k: 'grain', x, y: wy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.22, floor: wy + rand(-3, 8), life: 1, r: rand(0.6, 1.4), col: sand[i % 3] });
      }
      break;
    }
    case 'sunlit': ripple(x, y, section, { amp: 22, reach: 380, ms: 1100 }); break;
    case 'reef': ripple(x, y, section, { amp: 8, reach: 220, ms: 900 }); break;
    case 'twilight':
      for (let i = 0; i < 46; i++) {
        const a = rand(0, TAU), v = rand(0.4, 2.2);
        P.push({ k: 'spark', x, y: wy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, delay: v * 5 + rand(0, 6), r: rand(0.5, 1.5), hue: rand(175, 200) });
      }
      break;
    case 'deep': {
      ripple(x, y, null, { amp: 6, reach: 700, ms: 2200 });
      const silt = mix(colorAt(wy), [80, 90, 100], 0.5);
      for (let i = 0; i < 12; i++) {
        const a = rand(0, TAU), v = rand(0.15, 0.7);
        P.push({ k: 'silt', x: x + rand(-8, 8), y: wy + rand(-6, 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, r: rand(6, 18), col: silt });
      }
      break;
    }
  }
  return env;
}

export function drawClickFx(c) {
  const dt = S.dt;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    if (p.delay > 0) { p.delay -= dt; continue; }
    const sy = p.y - S.y;
    if (p.k === 'grain') {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y >= p.floor && p.vy > 0) { p.y = p.floor; p.vx = 0; p.vy = 0; p.life -= 0.04 * dt; }
      c.fillStyle = `rgba(${p.col[0]},${p.col[1]},${p.col[2]},${clamp(p.life) * 0.9})`;
      c.fillRect(p.x, sy, p.r * 1.3, p.r);
    } else if (p.k === 'spark') {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.96, dt); p.vy *= Math.pow(0.96, dt);
      p.life -= 0.012 * dt;
      const a = clamp(p.life) * (0.6 + 0.4 * Math.sin(S.t * 30 + i)) * 0.8;
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(p.x, sy, 0, p.x, sy, p.r * 6);
      g.addColorStop(0, `hsla(${p.hue},100%,80%,${a})`); g.addColorStop(0.3, `hsla(${p.hue},100%,60%,${a * 0.3})`); g.addColorStop(1, `hsla(${p.hue},100%,50%,0)`);
      c.fillStyle = g; c.fillRect(p.x - p.r * 6, sy - p.r * 6, p.r * 12, p.r * 12);
      c.restore();
    } else if (p.k === 'silt') {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.985, dt); p.vy = p.vy * Math.pow(0.985, dt) + 0.003 * dt;
      p.r += 0.1 * dt; p.life -= 0.005 * dt;
      const a = clamp(p.life) * 0.12, col = `${p.col[0] | 0},${p.col[1] | 0},${p.col[2] | 0}`;
      const g = c.createRadialGradient(p.x, sy, 0, p.x, sy, p.r);
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(p.x, sy, p.r, 0, TAU); c.fill();
    }
    if (p.life <= 0) P.splice(i, 1);
  }
}
