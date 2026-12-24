// Wycinanki: Polish paper-cuts. Folded, snipped and layered on a canvas, different for every seed.
import { rng, TAU } from './util.js';

const SETS = {
  pines: ['#0e8f63', '#c81e3a', '#e8a824', '#f7e6c4'], szopka: ['#cf2f86', '#2456cf', '#e8a824', '#0e8f63'], meadow: ['#5aa0dc', '#0e8f63', '#f7e6c4', '#e2583e'],
  alps: ['#2456cf', '#f7e6c4', '#c81e3a', '#5aa0dc'], tatry: ['#c81e3a', '#e8a824', '#7a2a5a', '#0e8f63'], blizzard: ['#5aa0dc', '#f7e6c4', '#2456cf', '#e8a824'], piernik: ['#a4602c', '#ff6f91', '#fff1f0', '#58c7b0'], gdansk: ['#1d4d7a', '#c9553f', '#e0a93e', '#3f8f86'], stol: ['#c81e3a', '#0e8f63', '#fff8ea', '#e8a824'],
};
/** Draw a round paper-cut medallion. progress 0..1 leaves later layers uncut (dark). */
export function medallion(ctx, x, y, R, seed, set = 'pines', { dim = 0, base = '#f7e6c4' } = {}) {
  const r = rng(seed), cols = SETS[set] || SETS.pines, n = [8, 12, 10, 16][Math.floor(r() * 4)];
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 1 - dim;
  const petal = (len, w, off, kind) => {
    ctx.beginPath();
    if (kind === 0) { ctx.moveTo(0, -off); ctx.bezierCurveTo(w, -off - len * 0.3, w * 0.7, -off - len * 0.85, 0, -off - len); ctx.bezierCurveTo(-w * 0.7, -off - len * 0.85, -w, -off - len * 0.3, 0, -off); }
    else if (kind === 1) { ctx.moveTo(0, -off); ctx.quadraticCurveTo(w * 1.3, -off - len * 0.5, w * 0.5, -off - len); ctx.quadraticCurveTo(0, -off - len * 0.72, -w * 0.5, -off - len); ctx.quadraticCurveTo(-w * 1.3, -off - len * 0.5, 0, -off); }
    else { ctx.arc(0, -off - len * 0.6, w * 0.62, 0, TAU); }
    ctx.fill();
  };
  const ring = (k, len, w, off, kind, col, half) => { ctx.fillStyle = col; for (let i = 0; i < k; i++) { ctx.save(); ctx.rotate(((i + (half ? 0.5 : 0)) / k) * TAU); petal(len, w, off, kind); ctx.restore(); } };
  const scallop = (rad, k, col) => { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i <= k * 8; i++) { const a = (i / (k * 8)) * TAU, q = rad * (0.955 + 0.045 * Math.abs(Math.cos((a * k) / 2))); ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.fill(); };
  scallop(R, n * 2, base); scallop(R * 0.93, n * 2, cols[0]);
  ring(n, R * 0.34, R * 0.12, R * 0.55, Math.floor(r() * 2), base, false);
  ring(n, R * 0.26, R * 0.085, R * 0.59, 0, cols[1], false);
  ring(n, R * 0.18, R * 0.075, R * 0.72, 2, cols[2], true);
  scallop(R * 0.6, n, base); scallop(R * 0.55, n, cols[1]);
  ring(n, R * 0.3, R * 0.095, R * 0.22, Math.floor(r() * 2), cols[2], true);
  ring(n, R * 0.2, R * 0.06, R * 0.26, 0, cols[3], true);
  ring(n, R * 0.09, R * 0.05, R * 0.42, 2, base, false);
  scallop(R * 0.25, n, base); scallop(R * 0.2, n, cols[0]); ring(n / 2, R * 0.15, R * 0.06, 0, 0, cols[2], false);
  ctx.fillStyle = base; ctx.beginPath(); ctx.arc(0, 0, R * 0.045, 0, TAU); ctx.fill();
  ctx.restore();
}
/** The moon: ivory paper with cut-outs through which the night shows. */
export function moonCanvas(size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), R = size * 0.47; x.translate(size / 2, size / 2);
  const g = x.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#f3dfb4'); x.fillStyle = g;
  x.beginPath(); for (let i = 0; i <= 360; i++) { const a = (i / 360) * TAU, q = R * (0.965 + 0.035 * Math.abs(Math.cos(a * 12))); x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.fill();
  x.globalCompositeOperation = 'destination-out';
  const cut = (k, off, len, w, half) => { for (let i = 0; i < k; i++) { x.save(); x.rotate(((i + (half ? 0.5 : 0)) / k) * TAU); x.beginPath(); x.moveTo(0, -off * R); x.bezierCurveTo(w * R, -(off + len * 0.3) * R, w * R * 0.6, -(off + len * 0.8) * R, 0, -(off + len) * R); x.bezierCurveTo(-w * R * 0.6, -(off + len * 0.8) * R, -w * R, -(off + len * 0.3) * R, 0, -off * R); x.fill(); x.restore(); } };
  x.globalAlpha = 0.8; cut(12, 0.6, 0.27, 0.07); cut(12, 0.3, 0.22, 0.05, true); cut(6, 0.07, 0.2, 0.05);
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; x.beginPath(); x.arc(Math.cos(a) * R * 0.76, Math.sin(a) * R * 0.76, R * 0.035, 0, TAU); x.fill(); }
  return c;
}
