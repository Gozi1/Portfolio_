// Short-lived bubble bursts on the front canvas (clicks, the fish, card wakes, panel opening).
import { S, L } from './world.js';

export const B = [];

export function burst(x, y, n, s = 1) {
  for (let i = 0; i < n; i++) B.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 10, r: 1.5 + Math.random() * 4 * s, vy: 0.6 + Math.random() * 1.6 * s, ph: Math.random() * 6, life: 1 });
}

export function emitBubbles(x, y) { if (B.length < 220) burst(x, y, 1, 0.7); }

export function drawBubbles(c) {
  const dt = S.dt;
  for (let i = B.length - 1; i >= 0; i--) {
    const b = B[i];
    b.y -= b.vy * dt; b.x += Math.sin(S.t * 4 + b.ph) * 0.4 + S.storm * 0.8; b.life -= 0.012 * dt;
    if (b.life <= 0 || b.y < -20) { B.splice(i, 1); continue; }
    const land = S.y + b.y < L.wl;
    c.strokeStyle = land ? `rgba(255,255,255,${b.life * 0.9})` : `rgba(235,250,255,${b.life * 0.75})`; c.lineWidth = 1.2;
    c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.stroke();
    c.fillStyle = `rgba(255,255,255,${b.life * 0.7})`; c.beginPath(); c.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.28, 0, Math.PI * 2); c.fill();
  }
}
