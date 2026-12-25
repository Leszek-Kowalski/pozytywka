// Everything on the planet is a painted wooden or foil toy, built from a few lathe-turned parts.
import { Builder } from './gfx.js';

export const PAL = {
  snow: '#eef3ff', cream: '#f7e6c4', ruby: '#c81e3a', emerald: '#0e8f63', sapphire: '#2456cf', gold: '#e8a824', magenta: '#cf2f86',
  brass: '#d9a441', wood: '#7a4526', dark: '#3a2118', pine: '#1f6b52', pine2: '#2b8060', coral: '#e2583e', sky: '#5aa0dc', thatch: '#b98a4a',
};
const P = PAL;

function win(b, x, y, z, ry, w = 0.42, h = 0.55, trim = P.cream) {
  b.push(x, y, z, 0, ry, 0);
  b.box(w + 0.18, h + 0.18, 0.08, trim).box(w, h, 0.12, '#ffd37a', { glow: 1 });
  b.box(0.06, h, 0.15, trim).box(w, 0.06, 0.15, trim);
  b.pop();
}
function snowRoof(b, w, h, d, y, color) {
  b.roof(w, h, d, color, { at: [0, y, 0] });
  const a = Math.atan2(h, w / 2), L = Math.hypot(h, w / 2);
  // snow lies on the upper part and hangs in scallops, so the painted roof shows from above too
  const n = Math.max(4, Math.round(d / 0.62)), at = (t, s, o) => [s * w * 0.5 * t + s * Math.sin(a) * o, y + h * (1 - t) + Math.cos(a) * o];
  for (const s of [-1, 1]) {
    const [X, Y] = at(0.32, s, 0.09); b.box(L * 0.66, 0.2, d * 0.97, P.snow, { at: [X, Y, 0], rot: [0, 0, -s * a] });
    for (let i = 0; i < n; i++) { const [x2, y2] = at(0.64 + (i % 2) * 0.05, s, 0.08); b.ball(0.5, P.snow, { at: [x2, y2, ((i + 0.5) / n - 0.5) * d * 0.97], rot: [0, 0, -s * a], scale: [0.95, 0.24, (d * 0.97) / n], seg: 9 }); }
  }
}
function chimney(b, x, y, z, c = P.coral) { b.box(0.45, 1.1, 0.45, c, { at: [x, y, z] }).box(0.58, 0.18, 0.58, P.snow, { at: [x, y + 0.6, z] }); }

export function cottage(wall, roof, trim = P.cream) {
  const b = new Builder();
  b.box(2.5, 1.7, 2.9, wall, { at: [0, 0.8, 0] });
  b.box(2.62, 0.25, 3.02, trim, { at: [0, 0.12, 0] });
  snowRoof(b, 3.3, 1.5, 3.4, 1.62, roof);
  chimney(b, 0.75, 2.7, -0.7);
  win(b, -0.55, 0.98, 1.47, 0); b.box(0.55, 1.05, 0.12, roof, { at: [0.55, 0.6, 1.47] });
  win(b, 0, 2.2, 1.52, 0, 0.32, 0.36); win(b, 0, 1.0, -1.47, Math.PI);
  for (const s of [-1, 1]) { win(b, s * 1.27, 1.0, 0.6, s * Math.PI / 2); win(b, s * 1.27, 1.0, -0.6, s * Math.PI / 2); }
  return b.build();
}
export function tallHouse(wall, roof) {       // town house with a stepped gable, for long notes
  const b = new Builder();
  b.box(2.6, 3.4, 2.6, wall, { at: [0, 1.6, 0] });
  snowRoof(b, 3.2, 2.1, 3.0, 3.3, roof);
  chimney(b, 0.8, 4.7, -0.6);
  for (const y of [1.0, 2.3]) for (const s of [-1, 1]) { win(b, s * 0.6, y, 1.32, 0); win(b, s * 1.32, y, 0.55, s * Math.PI / 2); win(b, s * 1.32, y, -0.55, s * Math.PI / 2); win(b, s * 0.6, y, -1.32, Math.PI); }
  win(b, 0, 3.95, 1.52, 0, 0.4, 0.6);
  b.ball(0.2, P.gold, { at: [0, 5.55, 1.45], metal: 0.8 });
  return b.build();
}
const onion = (r, h) => [[0, h], [r * 0.08, h * 0.86], [r * 0.2, h * 0.7], [r * 0.62, h * 0.5], [r, h * 0.28], [r * 0.92, h * 0.1], [r * 0.6, 0]].reverse();
function tower(b, x, z, r, h, c1, c2) {
  b.push(x, 0, z);
  b.cyl(r, r * 1.08, h, c1, { at: [0, h / 2, 0], seg: 8, metal: 0.5, flat: true });
  b.cyl(r * 1.22, r * 1.22, 0.16, P.gold, { at: [0, h, 0], seg: 8, metal: 0.8 });
  b.cyl(r * 1.16, r * 1.16, 0.12, P.gold, { at: [0, h * 0.45, 0], seg: 8, metal: 0.8 });
  b.lathe(onion(r * 1.25, r * 3), c2, { at: [0, h, 0], metal: 0.72, seg: 8, flat: true });
  b.cyl(0.03, 0.03, 0.6, P.gold, { at: [0, h + r * 3.1, 0], seg: 4, metal: 0.8 });
  star(b, 0, h + r * 3.1 + 0.42, 0, 0.26);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 8 * 0; win(b, Math.sin(a) * r * 0.98, h * 0.74, Math.cos(a) * r * 0.98, a, r * 0.5, h * 0.24, P.gold); }
  b.pop();
}
function star(b, x, y, z, r) { for (let k = 0; k < 2; k++) b.box(r, r, r * 0.3, P.gold, { at: [x, y, z], rot: [0, 0, k * Math.PI / 4], metal: 0.8 }); }
export function szopka(a, c, d, big) {       // Krakow nativity theatre in foil
  const b = new Builder(), k = big ? 1 : 0.78;
  b.push(0, 0, 0, 0, 0, 0, k);
  b.box(3.6, 0.3, 2.4, P.gold, { at: [0, 0.1, 0], metal: 0.6 });
  b.box(3.2, 1.6, 2.0, a, { at: [0, 1, 0], metal: 0.45 });
  b.box(3.4, 0.14, 2.2, P.gold, { at: [0, 1.84, 0], metal: 0.8 });
  for (const s of [-1, 1]) win(b, 0, 0.95, s * 1.02, s < 0 ? Math.PI : 0, 0.9, 1.0, P.gold);
  for (const s of [-1, 1]) for (const t of [-1, 1]) win(b, s * 1.05, 0.95, t * 1.02, t < 0 ? Math.PI : 0, 0.32, 0.7, P.gold);
  tower(b, 0, 0, 0.72, big ? 4.6 : 3.4, c, d);
  tower(b, -1.25, 0, 0.42, big ? 3.2 : 2.5, d, a);
  tower(b, 1.25, 0, 0.42, big ? 3.2 : 2.5, d, a);
  b.pop();
  return b.build();
}
export function chapel(wall, roof) {
  const b = new Builder();
  b.box(2.1, 2.0, 3.2, wall, { at: [0, 0.95, -0.3] });
  snowRoof(b, 2.8, 1.8, 3.6, 1.9, roof);
  b.box(1.3, 4.0, 1.3, wall, { at: [0, 1.95, 1.5] });
  b.cone(1.15, 2.6, roof, { at: [0, 5.2, 1.5], seg: 4, rot: [0, Math.PI / 4, 0] });
  b.ball(0.16, P.gold, { at: [0, 6.6, 1.5], metal: 0.8 });
  for (const s of [-1, 1]) { win(b, s * 1.07, 1.1, 0.2, s * Math.PI / 2, 0.36, 0.95); win(b, s * 1.07, 1.1, -1.1, s * Math.PI / 2, 0.36, 0.95); win(b, s * 0.67, 3.3, 1.5, s * Math.PI / 2, 0.45, 0.6); }
  win(b, 0, 3.3, 2.17, 0, 0.45, 0.6); win(b, 0, 1.0, 2.17, 0, 0.5, 1.1); win(b, 0, 1.2, -1.92, Math.PI, 0.5, 0.9);
  return b.build();
}
export function highland(trim, big) {        // Tatra log house, steep shingled roof
  const b = new Builder(), h = big ? 2.9 : 2.2;
  b.box(2.7, 0.4, 3.0, '#8d8fa6', { at: [0, 0.1, 0] });
  for (let i = 0; i < 5; i++) b.box(2.56, 0.26, 2.86, i % 2 ? '#a8672f' : '#8c5226', { at: [0, 0.45 + i * 0.29, 0] });
  snowRoof(b, 3.6, h, 3.5, 1.75, '#5b3520');
  chimney(b, -0.6, 1.75 + h * 0.72, -0.8, '#8d8fa6');
  win(b, -0.62, 1.05, 1.46, 0, 0.42, 0.55, trim); win(b, 0.62, 1.05, 1.46, 0, 0.42, 0.55, trim);
  win(b, 0, 2.35, 1.55, 0, 0.5, 0.5, trim); if (big) win(b, 0, 3.3, 1.5, 0, 0.3, 0.3, trim);
  win(b, 0, 1.05, -1.46, Math.PI, 0.5, 0.55, trim); win(b, 0, 2.35, -1.55, Math.PI, 0.5, 0.5, trim);
  for (const s of [-1, 1]) { win(b, s * 1.3, 1.05, 0.65, s * Math.PI / 2, 0.42, 0.55, trim); win(b, s * 1.3, 1.05, -0.65, s * Math.PI / 2, 0.42, 0.55, trim); }
  star(b, 0, 1.75 + h + 0.25, 1.72, 0.3);
  return b.build();
}
export function khata(stripe, big) {         // whitewashed cottage, thatched roof, painted band
  const b = new Builder(), k = big ? 1.22 : 1;
  b.push(0, 0, 0, 0, 0, 0, k);
  b.box(2.9, 1.5, 2.4, '#f4f1e6', { at: [0, 0.75, 0] }).box(3.0, 0.36, 2.5, stripe, { at: [0, 0.16, 0] });
  b.cyl(0.55, 2.3, 1.7, P.thatch, { at: [0, 2.25, 0], seg: 4, rot: [0, Math.PI / 4, 0], flat: true, scale: [1.05, 1, 0.92] });
  b.cyl(0.2, 1.75, 1.35, P.snow, { at: [0, 2.68, 0], seg: 4, rot: [0, Math.PI / 4, 0], flat: true, scale: [1.05, 1, 0.92] });
  chimney(b, 0.7, 2.9, 0, '#f4f1e6');
  for (const s of [-1, 1]) { win(b, s * 0.75, 0.9, 1.22, 0, 0.45, 0.55, stripe); win(b, s * 0.75, 0.9, -1.22, Math.PI, 0.45, 0.55, stripe); win(b, s * 1.47, 0.9, 0, s * Math.PI / 2, 0.45, 0.55, stripe); }
  b.box(0.5, 0.95, 0.1, stripe, { at: [0, 0.6, 1.22] });
  if (big) star(b, 0, 3.65, 0, 0.32);
  b.pop();
  return b.build();
}

export function pine(c1, c2, bulbs = true) {
  const b = new Builder(), cols = [P.ruby, P.gold, P.sky, P.magenta];
  b.cyl(0.16, 0.22, 0.8, P.wood, { at: [0, 0.3, 0], seg: 5 });
  for (let i = 0; i < 3; i++) {
    const r = 1.15 - i * 0.28, y = 1.15 + i * 0.85;
    b.cone(r, 1.35, i % 2 ? c2 : c1, { at: [0, y, 0], seg: 7, rot: [0, i, 0] });
    b.cone(r * 0.62, 0.78, P.snow, { at: [0, y + 0.33, 0], seg: 7, rot: [0, i, 0] });
    if (bulbs) for (let j = 0; j < 4; j++) { const a = j * 1.57 + i * 0.8; b.box(0.17, 0.17, 0.17, cols[(j + i) % 4], { at: [Math.sin(a) * r * 0.9, y - 0.5, Math.cos(a) * r * 0.9], rot: [0.6, a, 0.6], glow: 2 }); }
  }
  return b.build();
}
export function roundTree(c) {
  const b = new Builder();
  b.cyl(0.13, 0.2, 1.3, P.wood, { at: [0, 0.6, 0], seg: 5 });
  b.ball(0.95, c, { at: [0, 1.9, 0], seg: 9 }).ball(0.74, P.snow, { at: [0, 2.24, 0], seg: 9 });
  for (let j = 0; j < 7; j++) { const a = j * 0.9; b.box(0.16, 0.16, 0.16, [P.ruby, P.gold, P.sky][j % 3], { at: [Math.sin(a) * 0.93, 1.6 + (j % 3) * 0.22, Math.cos(a) * 0.93], rot: [0.6, a, 0], glow: 2 }); }
  return b.build();
}
export function snowman() {
  const b = new Builder();
  b.ball(0.8, P.snow, { at: [0, 0.6, 0] }).ball(0.55, P.snow, { at: [0, 1.65, 0] }).ball(0.38, P.snow, { at: [0, 2.4, 0] });
  b.cone(0.08, 0.5, '#f08a2c', { at: [0, 2.4, 0.55], rot: [Math.PI / 2, 0, 0], seg: 6 });
  for (const s of [-1, 1]) { b.ball(0.055, '#14162a', { at: [s * 0.14, 2.52, 0.33], seg: 6 }); b.cyl(0.04, 0.04, 1.1, P.wood, { at: [s * 0.85, 1.85, 0], rot: [0, 0, -s * 1.0], seg: 4 }); }
  b.cyl(0.3, 0.3, 0.45, '#20244c', { at: [0, 2.9, 0] }).cyl(0.5, 0.5, 0.06, '#20244c', { at: [0, 2.7, 0] }).cyl(0.31, 0.31, 0.12, P.ruby, { at: [0, 2.78, 0] });
  b.torus(0.42, 0.11, P.ruby, { at: [0, 2.04, 0], rot: [Math.PI / 2, 0, 0], seg: 12 }).box(0.2, 0.6, 0.1, P.ruby, { at: [0.25, 1.75, 0.45], rot: [-0.2, 0, 0.1] });
  return b.build();
}
export function sheep() {
  const b = new Builder();
  b.ball(0.62, '#f6efe0', { at: [0, 0.85, 0], scale: [0.85, 0.8, 1.2], seg: 9 }).ball(0.28, '#3b2d33', { at: [0, 1.15, 0.8], scale: [0.8, 1, 1.1], seg: 8 }).ball(0.26, '#f6efe0', { at: [0, 1.38, 0.68], seg: 7 });
  for (const x of [-0.28, 0.28]) for (const z of [-0.4, 0.4]) b.cyl(0.07, 0.07, 0.5, '#3b2d33', { at: [x, 0.25, z], seg: 5 });
  b.torus(0.24, 0.05, P.ruby, { at: [0, 1.0, 0.62], rot: [0.5, 0, 0], seg: 10 }).ball(0.1, P.gold, { at: [0, 0.76, 0.8], metal: 0.9, seg: 7 });
  return b.build();
}
export function haystack() {
  const b = new Builder();
  b.lathe([[1.2, 0], [1.3, 0.7], [0.95, 1.7], [0.3, 2.5], [0, 2.7]], P.thatch, { seg: 9 }).lathe([[0.98, 1.72], [0.62, 2.3], [0, 2.95]], P.snow, { seg: 9 }).cyl(0.05, 0.05, 0.8, P.wood, { at: [0, 3, 0], seg: 4 });
  return b.build();
}
export function rock() {
  const b = new Builder();
  b.cone(1.6, 3.2, '#6e7bb0', { at: [0, 1.3, 0], seg: 5 }).cone(0.95, 1.8, P.snow, { at: [0, 2.2, 0], seg: 5 }).cone(1.0, 1.9, '#5f6ba0', { at: [1.1, 0.7, 0.4], seg: 5 }).cone(0.55, 1, P.snow, { at: [1.1, 1.25, 0.4], seg: 5 });
  return b.build();
}
export function lamp() {
  const b = new Builder();
  b.cyl(0.07, 0.12, 2.6, '#20244c', { at: [0, 1.3, 0], seg: 6 }).box(0.42, 0.5, 0.42, '#ffd37a', { at: [0, 2.8, 0], glow: 1 }).cone(0.42, 0.35, '#20244c', { at: [0, 3.2, 0], seg: 4, rot: [0, Math.PI / 4, 0] }).box(0.5, 0.08, 0.5, '#20244c', { at: [0, 2.52, 0] });
  return b.build();
}
/** Eight-pointed paper star that hovers over a dark house. */
export function paperStar() {
  const b = new Builder();
  for (let k = 0; k < 8; k++) b.push(0, 0, 0, 0, 0, (k * Math.PI) / 4).cone(0.2, 0.78, k % 2 ? P.ruby : P.gold, { at: [0, 0.5, 0], seg: 4, metal: 0.5, scale: [1, 1, 0.5] }).pop();
  b.ball(0.24, P.cream, { seg: 8 });
  return b.build();
}
export function giftBox(c, r) {
  const b = new Builder();
  b.box(1, 0.8, 1, c).box(1.06, 0.2, 1.06, c, { at: [0, 0.42, 0] }).box(0.2, 1.07, 1.1, r, { metal: 0.4, at: [0, 0.03, 0] }).box(1.1, 1.07, 0.2, r, { metal: 0.4, at: [0, 0.03, 0] });
  for (const s of [-1, 1]) b.torus(0.2, 0.06, r, { at: [s * 0.2, 0.68, 0], rot: [0, 0.4, 0], metal: 0.4, seg: 10 });
  return b.build();
}

/** The sleigh faces +z. */
export function sleigh(paint = P.ruby, shine = 0) {   // shine: the golden one, with ruby trim
  const b = new Builder(), T = shine ? P.ruby : P.gold, tm = shine ? 0 : 0.8;
  for (const s of [-1, 1]) {
    b.tube([[s * 0.72, 0.05, -1.7], [s * 0.72, 0, -0.6], [s * 0.72, 0, 0.9], [s * 0.72, 0.18, 1.6], [s * 0.72, 0.75, 1.95], [s * 0.72, 1.1, 1.65], [s * 0.72, 0.98, 1.4]], 0.075, P.gold, { metal: 0.85, n: 26 });
    for (const z of [-1, 0, 0.9]) b.cyl(0.05, 0.05, 0.5, P.gold, { at: [s * 0.68, 0.25, z], seg: 5, metal: 0.8 });
    // side panel
    b.push(s * 0.8, 0.45, 0, 0, 0, 0);
    b.box(0.12, 0.75, 2.6, paint, { metal: shine, at: [0, 0.35, -0.1] }).box(0.14, 0.1, 2.7, T, { at: [0, 0.75, -0.1], metal: tm });
    b.box(0.12, 0.8, 0.6, paint, { metal: shine, at: [0, 0.75, -1.25], rot: [0.35, 0, 0] }).box(0.14, 0.12, 0.7, T, { at: [0, 1.17, -1.38], rot: [0.35, 0, 0], metal: tm });
    for (let i = 0; i < 4; i++) { b.torus(0.15, 0.03, T, { at: [s * 0.075, 0.38, -0.95 + i * 0.52], rot: [0, Math.PI / 2, 0], seg: 10, metal: tm }); b.ball(0.07, P.cream, { at: [s * 0.075, 0.38, -0.95 + i * 0.52], seg: 6 }); }
    b.pop();
  }
  b.box(1.5, 0.12, 2.7, P.dark, { at: [0, 0.48, -0.1] }).box(1.5, 0.75, 0.12, paint, { metal: shine, at: [0, 0.85, 1.15], rot: [0.3, 0, 0] });
  // the back is what the player sees most: a painted folk panel with a curved top
  b.push(0, 1.0, -1.42, -0.2, 0, 0);
  b.box(1.56, 0.95, 0.12, paint, { metal: shine }).cyl(0.78, 0.78, 0.12, paint, { metal: shine, at: [0, 0.46, 0], rot: [Math.PI / 2, 0, 0], seg: 24, scale: [1, 1, 0.5] });
  b.torus(0.78, 0.05, T, { at: [0, 0.46, 0], seg: 24, arc: Math.PI, scale: [1, 0.5, 1], metal: tm }).box(1.62, 0.09, 0.18, T, { at: [0, -0.46, 0], metal: tm });
  for (const s of [-1, 1]) b.box(0.09, 0.95, 0.18, T, { at: [s * 0.78, 0, 0], metal: tm });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.ball(0.13, i % 2 ? P.cream : T, { at: [Math.sin(a) * 0.23, 0.12 + Math.cos(a) * 0.23, -0.07], scale: [0.8, 0.8, 0.3], seg: 8 }); }
  b.ball(0.13, P.sapphire, { at: [0, 0.12, -0.08], scale: [1, 1, 0.4], seg: 8 });
  for (const s of [-1, 1]) for (const [x, y, r] of [[0.52, 0.02, 0.7], [0.5, 0.26, 1.5], [0.45, -0.2, -0.2]]) b.ball(0.13, y > 0.1 ? '#3fae7c' : P.emerald, { at: [s * x, y, -0.07], rot: [0, 0, -s * r], scale: [0.5, 1.25, 0.3], seg: 8 });
  b.pop();
  b.box(1.4, 0.35, 0.7, P.emerald, { at: [0, 0.75, 0.05] });
  // sack and parcels
  b.lathe([[0, 0], [0.5, 0.1], [0.58, 0.5], [0.4, 0.95], [0.17, 1.12], [0.28, 1.3]], '#a8763f', { at: [0.32, 0.5, -0.85], seg: 10 });
  b.torus(0.19, 0.05, P.gold, { at: [0.32, 1.62, -0.85], rot: [Math.PI / 2, 0, 0], seg: 10, metal: 0.8 });
  b.box(0.45, 0.4, 0.45, P.sapphire, { at: [-0.5, 1.0, -0.75], rot: [0, 0.4, 0.1] }).box(0.12, 0.42, 0.47, P.gold, { at: [-0.5, 1.0, -0.75], rot: [0, 0.4, 0.1], metal: 0.6 });
  b.box(0.36, 0.36, 0.36, P.magenta, { at: [-0.45, 1.42, -0.8], rot: [0.2, 0.3, 0.2] });
  // lantern on the prow
  b.cyl(0.03, 0.03, 0.7, P.gold, { at: [0, 1.4, 1.4], seg: 5, metal: 0.8 }).ball(0.17, '#ffd37a', { at: [0, 1.82, 1.4], glow: 1, seg: 8 });
  return b.build();
}
/** Skrzat: the little gnome who drives. */
export function skrzat(coat = P.sapphire, hat = P.ruby) {
  const b = new Builder();
  b.lathe([[0, 0], [0.42, 0.02], [0.4, 0.4], [0.24, 0.78], [0.12, 0.85]], coat, { seg: 12 }).torus(0.37, 0.045, P.gold, { at: [0, 0.34, 0], rot: [Math.PI / 2, 0, 0], seg: 14, metal: 0.7 });
  b.ball(0.29, '#f3c49b', { at: [0, 1.0, 0] }).ball(0.075, '#e58a72', { at: [0, 0.98, 0.3], seg: 7 });
  b.lathe([[0, -0.62], [0.16, -0.4], [0.28, -0.08], [0.27, 0.02]], '#f5f0e4', { at: [0, 0.98, 0.09], seg: 10 });
  for (const s of [-1, 1]) { b.ball(0.035, '#14162a', { at: [s * 0.1, 1.08, 0.26], seg: 6 }); b.tube([[s * 0.28, 0.62, 0], [s * 0.42, 0.5, 0.25], [s * 0.3, 0.52, 0.55]], 0.085, coat, { n: 6 }); b.ball(0.1, hat, { at: [s * 0.3, 0.52, 0.6], seg: 7 }); }
  b.lathe([[0.33, 0], [0.3, 0.12], [0.2, 0.5], [0.09, 0.85], [0, 1.02]], hat, { at: [0, 1.1, -0.02], rot: [-0.22, 0, 0.08], seg: 12 }).torus(0.31, 0.07, P.cream, { at: [0, 1.13, 0], rot: [Math.PI / 2 - 0.2, 0, 0], seg: 14 }).ball(0.1, P.gold, { at: [-0.08, 2.1, -0.24], metal: 0.9, seg: 8 });
  return b.build();
}
/** Rocking wooden reindeer, facing +z. Legs are separate so they can gallop. */
export function reindeer(body, saddle) {
  const b = new Builder();
  b.ball(0.5, body, { at: [0, 1.25, 0], scale: [0.78, 0.85, 1.5], seg: 12 });
  b.cyl(0.18, 0.3, 0.95, body, { at: [0, 1.75, 0.75], rot: [0.55, 0, 0], seg: 9 });
  b.ball(0.27, body, { at: [0, 2.22, 1.08], scale: [0.85, 0.9, 1.35], seg: 10 }).ball(0.1, P.ruby, { at: [0, 2.2, 1.46], seg: 7 });
  b.box(0.85, 0.12, 0.75, saddle, { at: [0, 1.66, -0.05] }).box(0.84, 0.5, 0.65, saddle, { at: [0, 1.42, -0.05] }).box(0.88, 0.08, 0.7, P.gold, { at: [0, 1.2, -0.05], metal: 0.8 });
  b.torus(0.27, 0.06, P.gold, { at: [0, 1.75, 0.76], rot: [2.1, 0, 0], seg: 12, metal: 0.8 });
  for (let i = -2; i <= 2; i++) b.ball(0.075, P.gold, { at: [i * 0.11, 1.6 - Math.abs(i) * -0.04, 1.02 - Math.abs(i) * 0.05], metal: 0.9, seg: 6 });
  for (const s of [-1, 1]) {
    b.ball(0.04, '#14162a', { at: [s * 0.2, 2.3, 1.2], seg: 6 }).cone(0.09, 0.3, body, { at: [s * 0.28, 2.4, 0.95], rot: [0, 0, -s * 1.1], seg: 5 });
    b.tube([[s * 0.1, 2.42, 0.98], [s * 0.32, 2.85, 0.85], [s * 0.5, 3.2, 0.9], [s * 0.42, 3.5, 1.05]], 0.045, P.cream, { n: 10, rs: 5 }).tube([[s * 0.3, 2.8, 0.86], [s * 0.3, 3.05, 1.15]], 0.04, P.cream, { n: 3, rs: 5 }).tube([[s * 0.48, 3.15, 0.89], [s * 0.72, 3.38, 0.85]], 0.04, P.cream, { n: 3, rs: 5 });
  }
  b.ball(0.14, P.cream, { at: [0, 1.5, -0.74], seg: 7 });
  return b.build();
}
export function leg(c) { const b = new Builder(); b.cyl(0.11, 0.07, 1.0, c, { at: [0, -0.45, 0], seg: 7 }).cyl(0.09, 0.1, 0.16, P.dark, { at: [0, -0.98, 0], seg: 7 }); return b.build(); }

/** The big wind-up key at the north pole. */
export function key(s) {
  const b = new Builder(), m = { metal: 1 };
  b.cyl(0.10 * s, 0.10 * s, 0.7 * s, P.brass, { at: [0, 0.35 * s, 0], seg: 16, ...m }).cyl(0.2 * s, 0.24 * s, 0.08 * s, P.brass, { at: [0, 0.03 * s, 0], seg: 24, ...m }).torus(0.13 * s, 0.03 * s, P.brass, { at: [0, 0.62 * s, 0], rot: [Math.PI / 2, 0, 0], ...m });
  for (const k of [-1, 1]) { b.torus(0.2 * s, 0.055 * s, P.brass, { at: [k * 0.27 * s, 0.86 * s, 0], seg: 28, ts: 8, ...m }); }
  b.ball(0.1 * s, P.brass, { at: [0, 0.8 * s, 0], ...m });
  return b.build();
}
export function hub(s) {
  const b = new Builder(), m = { metal: 1 };
  b.cyl(0.10 * s, 0.10 * s, 0.6 * s, P.brass, { at: [0, -0.3 * s, 0], seg: 16, ...m }).cyl(0.26 * s, 0.2 * s, 0.09 * s, P.brass, { at: [0, -0.02 * s, 0], seg: 24, ...m });
  for (let i = 0; i < 16; i++) b.push(0, -0.12 * s, 0, 0, (i / 16) * Math.PI * 2, 0).box(0.07 * s, 0.07 * s, 0.09 * s, P.brass, { at: [0, 0, 0.25 * s], ...m }).pop();
  b.cyl(0.24 * s, 0.24 * s, 0.07 * s, P.brass, { at: [0, -0.12 * s, 0], seg: 24, ...m });
  return b.build();
}

/** The painted drum the planet stands in. Unit: planet radius. y = 0 is its lid. */
export function musicBox(R, cols) {
  const b = new Builder(), [c1, c2, c3] = cols, W = '#6d3a1f', g = { metal: 0.85 };
  b.push(0, 0, 0, 0, 0, 0, R);
  b.lathe([[0, 0.02], [0.16, 0.02], [0.2, -0.02], [0.58, -0.035], [0.64, -0.06], [0.655, -0.1], [0.62, -0.125]].reverse(), W, { seg: 48 });
  b.lathe([[0.62, -0.12], [0.6, -0.14], [0.6, -0.42], [0.62, -0.44]].reverse(), c1, { seg: 48 });
  b.lathe([[0.62, -0.43], [0.7, -0.45], [0.74, -0.5], [0.74, -0.55], [0.7, -0.57], [0, -0.57]].reverse(), W, { seg: 48 });
  for (const [r, y, t] of [[0.655, -0.1, 0.012], [0.612, -0.145, 0.012], [0.612, -0.415, 0.012], [0.742, -0.525, 0.014], [0.21, 0.0, 0.012]]) b.torus(r, t, P.gold, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], seg: 56, ...g });
  const n = 14;
  for (let i = 0; i < n; i++) {
    b.push(0, -0.28, 0, 0, (i / n) * Math.PI * 2, 0).push(0, 0, 0.602);
    const big = i % 2 === 0;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, r = big ? 0.062 : 0.04; b.ball(big ? 0.034 : 0.022, k % 2 ? P.cream : c3, { at: [Math.sin(a) * r, Math.cos(a) * r, 0], rot: [0, 0, -a], scale: [0.62, 1.15, 0.3], seg: 8 }); }
    b.ball(big ? 0.034 : 0.022, big ? c2 : P.cream, { at: [0, 0, 0.004], scale: [1, 1, 0.45], seg: 8 });
    for (const s of [-1, 1]) for (const [x, y, r] of [[0.105, 0.045, 1.1], [0.1, -0.05, 2.0]]) b.ball(0.03, '#2fa878', { at: [s * x, y, 0], rot: [0, 0, -s * r], scale: [0.45, 1.4, 0.3], seg: 8 });
    if (big) for (const y of [-0.108, 0.108]) b.ball(0.016, P.gold, { at: [0, y, 0], ...g, seg: 6 });
    b.pop().pop();
  }
  for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * Math.PI * 2; b.ball(0.065, P.gold, { at: [Math.sin(a) * 0.6, -0.61, Math.cos(a) * 0.6], ...g, seg: 12 }); }
  b.pop();
  return b.build();
}
/** Hand crank; spins round its own z axis. */
export function crank(R) {
  const b = new Builder(), g = { metal: 1 };
  b.push(0, 0, 0, 0, 0, 0, R);
  b.cyl(0.022, 0.022, 0.2, P.brass, { at: [0, 0, 0.06], rot: [Math.PI / 2, 0, 0], ...g }).cyl(0.055, 0.055, 0.03, P.brass, { at: [0, 0, 0], rot: [Math.PI / 2, 0, 0], seg: 16, ...g });
  b.box(0.035, 0.24, 0.025, P.brass, { at: [0, 0.1, 0.16], ...g }).cyl(0.018, 0.018, 0.14, P.brass, { at: [0, 0.2, 0.22], rot: [Math.PI / 2, 0, 0], ...g }).ball(0.052, P.ruby, { at: [0, 0.2, 0.31], scale: [1, 1, 1.5], seg: 12 });
  b.pop();
  return b.build();
}

/** Gingerbread from Torun, with icing. */
export function piernik(roof, dot, big) {
  const b = new Builder(), G = '#a4602c', D = '#7f431d', I = '#fff7ee', k = big ? 1.25 : 1, sw = ['#ff5f7e', '#58c7b0', '#ffc94d', '#a77be0'];
  b.push(0, 0, 0, 0, 0, 0, k);
  b.box(2.6, 1.7, 2.8, G, { at: [0, 0.8, 0] }).box(2.72, 0.2, 2.92, I, { at: [0, 0.08, 0] });
  b.roof(3.3, 1.9, 3.3, D, { at: [0, 1.62, 0] });
  const a = Math.atan2(1.9, 1.65), L = Math.hypot(1.9, 1.65);
  for (const s of [-1, 1]) {
    b.push(s * 0.78, 2.66, 0, 0, 0, -s * a).box(L * 0.98, 0.16, 3.3, roof);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) b.ball(0.15, sw[(i + j + (s > 0 ? 1 : 0)) % 4], { at: [-0.75 + i * 0.75, 0.1, -1.2 + j * 0.8], scale: [1, 0.7, 1], seg: 7 });
    b.pop();
    for (let j = 0; j < 7; j++) b.ball(0.14, I, { at: [s * 1.62, 1.6, -1.5 + j * 0.5], scale: [1, 1.5, 1], seg: 6 });
    for (let j = 0; j < 5; j++) b.ball(0.11, I, { at: [s * (1.45 - j * 0.33), 1.8 + j * 0.38, 1.68], seg: 6 });
    b.cyl(0.11, 0.11, 1.7, I, { at: [s * 1.3, 0.9, 1.42], seg: 8 }); for (let j = 0; j < 4; j++) b.torus(0.115, 0.045, '#e23350', { at: [s * 1.3, 0.35 + j * 0.42, 1.42], rot: [Math.PI / 2 + 0.5, 0, 0], seg: 9, ts: 4 });
    win(b, s * 1.32, 1.0, 0.6, s * Math.PI / 2, 0.45, 0.5, I); win(b, s * 1.32, 1.0, -0.6, s * Math.PI / 2, 0.45, 0.5, I);
  }
  win(b, -0.55, 1.0, 1.42, 0, 0.5, 0.5, I); win(b, 0, 2.35, 1.66, 0, 0.42, 0.42, I); win(b, 0, 1.0, -1.42, Math.PI, 0.5, 0.5, I);
  b.box(0.62, 1.05, 0.14, dot, { at: [0.55, 0.6, 1.42] }).ball(0.06, I, { at: [0.72, 0.6, 1.52], seg: 6 });
  b.ball(big ? 0.4 : 0.26, sw[0], { at: [0, 3.7, 0], seg: 9 }); if (big) b.torus(0.4, 0.09, I, { at: [0, 3.7, 0], rot: [0.6, 0, 0.3], seg: 14 });
  b.pop();
  return b.build();
}
export function piernikMan() {
  const b = new Builder(), G = '#b06a32', I = '#fff7ee';
  b.ball(0.5, G, { at: [0, 2.1, 0], scale: [1, 1, 0.45] }).ball(0.55, G, { at: [0, 1.15, 0], scale: [0.95, 1.25, 0.42] });
  for (const s of [-1, 1]) {
    b.ball(0.26, G, { at: [s * 0.68, 1.45, 0], rot: [0, 0, s * 0.9], scale: [0.85, 1.7, 0.6] }).ball(0.3, G, { at: [s * 0.34, 0.4, 0], rot: [0, 0, -s * 0.2], scale: [0.85, 1.7, 0.6] });
    for (const z of [-1, 1]) b.ball(0.06, '#2a1a2e', { at: [s * 0.17, 2.2, z * 0.2], seg: 6 }).torus(0.16, 0.035, I, { at: [s * 0.36, 0.2, 0], rot: [Math.PI / 2, 0, 0], seg: 8 });
  }
  for (const z of [-1, 1]) { b.torus(0.17, 0.035, I, { at: [0, 2.0, z * 0.21], rot: [0, 0, Math.PI], arc: Math.PI, seg: 8 }); for (let i = 0; i < 3; i++) b.ball(0.075, ['#e23350', '#58c7b0', '#ffc94d'][i], { at: [0, 1.5 - i * 0.3, z * 0.23], seg: 6 }); }
  return b.build();
}
export function lolly(c1, c2) {
  const b = new Builder();
  b.cyl(0.09, 0.09, 1.9, '#fff7ee', { at: [0, 0.9, 0], seg: 6 }).ball(0.85, c1, { at: [0, 2.35, 0], scale: [1, 1, 0.45], seg: 12 });
  for (const z of [-1, 1]) for (const r of [0.2, 0.45, 0.68]) b.torus(r, 0.06, c2, { at: [0, 2.35, z * 0.4 * Math.sqrt(1 - (r / 0.95) ** 2)], seg: r < 0.3 ? 8 : 12, ts: 3 });
  for (let j = 0; j < 5; j++) { const a = j * 1.26; b.box(0.15, 0.15, 0.15, [P.gold, P.sky][j % 2], { at: [Math.sin(a) * 0.86, 2.35 + Math.cos(a) * 0.86, 0], rot: [0.5, a, 0], glow: 2 }); }
  return b.build();
}
/** Merchant's house from the Gdansk waterfront: tall, narrow, stepped gable. */
export function tenement(wall, trim, floors) {
  const b = new Builder(), h = 1.05 * floors;
  b.box(1.9, h + 0.3, 2.5, wall, { at: [0, h / 2, 0] }).box(2.02, 0.35, 2.62, '#6d6a86', { at: [0, 0.1, 0] });
  for (const s of [-1, 1]) b.box(1.35, 0.16, 2.3, P.snow, { at: [s * 0.47, h + 0.62, 0], rot: [0, 0, -s * 0.87] });
  b.roof(1.9, 1.15, 2.3, '#8a3b2a', { at: [0, h + 0.14, 0] });
  for (const z of [-1, 1]) { for (let i = 0; i < 4; i++) b.box(1.96 - i * 0.5, 0.4, 0.22, i % 2 ? trim : wall, { at: [0, h + 0.32 + i * 0.38, z * 1.2] }).box(2.0 - i * 0.5, 0.08, 0.28, P.snow, { at: [0, h + 0.54 + i * 0.38, z * 1.2] }); b.ball(0.13, P.gold, { at: [0, h + 1.8, z * 1.2], metal: 0.9, seg: 7 }); }
  for (let f = 0; f < floors; f++) { const y = 0.75 + f * 1.02; for (const x of [-0.55, 0, 0.55]) if (f || x) { win(b, x, y, 1.27, 0, 0.32, 0.58, trim); win(b, x, y, -1.27, Math.PI, 0.32, 0.58, trim); } for (const s of [-1, 1]) win(b, s * 0.97, y, 0, s * Math.PI / 2, 0.36, 0.58, trim); if (f) b.box(1.98, 0.07, 2.58, trim, { at: [0, y - 0.45, 0] }); }
  b.box(0.42, 0.85, 0.1, trim, { at: [0, 0.6, 1.27] });
  return b.build();
}
export function lighthouse() {
  const b = new Builder();
  for (let i = 0; i < 4; i++) b.cyl(0.95 - i * 0.12, 1.07 - i * 0.12, 1.15, i % 2 ? P.cream : P.ruby, { at: [0, 0.55 + i * 1.15, 0], seg: 14 });
  b.cyl(0.85, 0.85, 0.14, '#20244c', { at: [0, 4.65, 0], seg: 14 }).cyl(0.48, 0.48, 0.8, '#ffd37a', { at: [0, 5.1, 0], glow: 1, seg: 10 }).cone(0.72, 0.75, P.ruby, { at: [0, 5.85, 0], seg: 12 }).ball(0.12, P.gold, { at: [0, 6.3, 0], metal: 0.9, seg: 7 });
  win(b, 0, 1.2, 1.0, 0, 0.4, 0.6); win(b, 0, 2.6, 0.85, 0, 0.34, 0.5); win(b, 0, 1.2, -1.0, Math.PI, 0.4, 0.6);
  return b.build();
}
/** Wooden toy train; every car faces +z. */
export function trainCar(kind, c) {
  const b = new Builder();
  b.box(1.3, 0.25, 2.3, '#3a2118', { at: [0, 0.5, 0] });
  for (const s of [-1, 1]) for (const z of [-0.7, 0.7]) b.cyl(0.33, 0.33, 0.14, P.gold, { at: [s * 0.66, 0.35, z], rot: [0, 0, Math.PI / 2], seg: 12, metal: 0.7 });
  if (kind === 0) { b.cyl(0.52, 0.52, 1.5, c, { at: [0, 1.15, 0.4], rot: [Math.PI / 2, 0, 0], seg: 14 }).torus(0.53, 0.06, P.gold, { at: [0, 1.15, 1.1], seg: 16, metal: 0.8 }).box(1.25, 1.5, 0.95, c, { at: [0, 1.35, -0.75] }).box(1.45, 0.16, 1.15, P.snow, { at: [0, 2.15, -0.75] }).cyl(0.26, 0.17, 0.75, '#20244c', { at: [0, 1.95, 0.75], seg: 10 }).ball(0.2, '#ffd37a', { at: [0, 1.2, 1.2], glow: 1, seg: 8 }).cone(0.55, 0.6, P.gold, { at: [0, 0.55, 1.35], rot: [Math.PI / 2, Math.PI / 4, 0], seg: 4, metal: 0.7 }); for (const s of [-1, 1]) win(b, s * 0.64, 1.5, -0.75, s * Math.PI / 2, 0.45, 0.5); }
  else if (kind === 1) { b.box(1.3, 1.2, 2.2, c, { at: [0, 1.2, 0] }).box(1.45, 0.18, 2.35, P.snow, { at: [0, 1.88, 0] }); for (const s of [-1, 1]) for (const z of [-0.65, 0, 0.65]) win(b, s * 0.67, 1.3, z, s * Math.PI / 2, 0.36, 0.5); }
  else { b.box(1.3, 0.5, 2.2, c, { at: [0, 0.85, 0] }); [[-0.3, -0.6, P.ruby], [0.3, -0.5, P.sapphire], [0, 0.1, P.emerald], [-0.25, 0.7, P.magenta], [0.35, 0.65, P.gold]].forEach(([x, z, k], i) => b.box(0.6, 0.6, 0.6, k, { at: [x, 1.35, z], rot: [0, i, 0] }).box(0.14, 0.62, 0.62, P.cream, { at: [x, 1.35, z], rot: [0, i, 0] })); }
  return b.build();
}

/** A painted toy ship under sail, bow towards +z. */
export function ship() {
  const b = new Builder(), H = '#a8432f', W = '#fff3d6';
  b.ball(1, H, { at: [0, 0.55, 0], scale: [1.15, 1.05, 2.9], seg: 18 }).box(1.9, 0.5, 3.6, P.wood, { at: [0, 1.25, 0] }).box(2.0, 0.16, 3.8, P.gold, { at: [0, 1.52, 0], metal: 0.6 });
  b.box(1.7, 0.9, 1.1, H, { at: [0, 1.95, -1.55] }).box(1.85, 0.14, 1.25, P.gold, { at: [0, 2.45, -1.55], metal: 0.6 }).box(1.2, 0.5, 0.8, H, { at: [0, 1.8, 1.75] });
  for (const s of [-1, 0, 1]) b.box(0.3, 0.36, 0.06, '#ffd98a', { at: [s * 0.5, 2.0, -2.12], glow: 1 });
  b.cyl(0.09, 0.11, 6, P.wood, { at: [0, 4.2, 0.1], seg: 7 }).cyl(0.07, 0.09, 4.2, P.wood, { at: [0, 3.5, 1.7], seg: 7 }).cyl(0.05, 0.08, 2, P.wood, { at: [0, 2.3, 3.1], rot: [1.15, 0, 0], seg: 6 });
  // square sails, each a stack of bands leaning out in the middle as if the wind had them
  const sail = (w, h, y, z, cols) => { const n = 6; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, d = Math.sin(u * Math.PI) * 0.5; b.box(w * (1 - 0.16 * u), h / n + 0.03, 0.1, cols[i % cols.length], { at: [0, y - h / 2 + u * h, z + d], rot: [-(Math.cos(u * Math.PI) * 0.5), 0, 0] }); } b.cyl(0.07, 0.07, w * 1.08, P.wood, { at: [0, y + h / 2, z], rot: [0, 0, Math.PI / 2], seg: 6 }); };
  sail(3.1, 2.4, 3.9, 0.3, [W, P.ruby]); sail(2.1, 1.4, 6.0, 0.25, [W]); sail(2.2, 1.9, 3.9, 1.85, [W, P.sapphire]);
  b.box(0.05, 0.4, 1.0, P.sapphire, { at: [0, 7.2, -0.45] }).ball(0.16, P.gold, { at: [0, 7.45, 0.1], metal: 0.9, seg: 8 });
  return b.build();
}
/** The swallow from the old words of Shchedryk: body and one wing, so that it can beat them. */
export function swallow() {
  const b = new Builder(), N = '#33509e';
  b.ball(0.34, N, { scale: [0.8, 0.75, 1.9], seg: 12 }).ball(0.3, '#fff6e6', { at: [0, -0.09, 0.05], scale: [0.75, 0.7, 1.75], seg: 12 }).ball(0.27, N, { at: [0, 0.1, 0.6], seg: 10 }).ball(0.16, '#d2553a', { at: [0, -0.04, 0.76], seg: 8 }).cone(0.06, 0.24, '#ffc552', { at: [0, 0.08, 0.94], rot: [Math.PI / 2, 0, 0], seg: 6 });
  for (const s of [-1, 1]) b.tube([[s * 0.05, 0, -0.5], [s * 0.16, 0.02, -1.0], [s * 0.4, 0.05, -1.7]], 0.075, N, { n: 6 });
  return b.build();
}
export function wing() {
  const b = new Builder(), N = '#4465b8'; b.ball(1, N, { at: [0.62, 0, 0.04], scale: [0.72, 0.05, 0.34], seg: 12 }).ball(1, N, { at: [1.35, 0, -0.18], scale: [0.78, 0.04, 0.16], rot: [0, 0.62, 0], seg: 12 }); return b.build();
}

/** A camel in a king's saddlecloth, facing +z, with the king up between the humps. */
export function camel(cloth, robe) {
  const b = new Builder(), C = '#c98f52', D = '#8a5a30';
  b.ball(1, C, { at: [0, 2.0, 0], scale: [0.62, 0.66, 1.2], seg: 14 }).ball(0.42, C, { at: [0, 2.6, -0.55], scale: [0.9, 1.1, 0.9], seg: 10 }).ball(0.42, C, { at: [0, 2.6, 0.55], scale: [0.9, 1.1, 0.9], seg: 10 });
  for (const s of [-1, 1]) for (const z of [-0.75, 0.75]) b.cyl(0.13, 0.09, 1.6, C, { at: [s * 0.34, 0.85, z], rot: [z * 0.16 * s, 0, 0], seg: 7 }).cyl(0.15, 0.17, 0.16, D, { at: [s * 0.34, 0.1, z + 0.05], seg: 7 });
  b.tube([[0, 2.0, 1.0], [0, 1.95, 1.6], [0, 2.7, 1.95], [0, 3.2, 1.9]], 0.2, C, { n: 10 }).ball(0.27, C, { at: [0, 3.3, 2.1], scale: [0.8, 0.8, 1.35], seg: 10 });
  for (const s of [-1, 1]) b.ball(0.05, '#14162a', { at: [s * 0.2, 3.4, 2.15], seg: 6 }).cone(0.07, 0.2, D, { at: [s * 0.16, 3.58, 1.9], seg: 5 });
  b.box(1.36, 0.95, 0.85, cloth, { at: [0, 1.98, 0] }).box(1.4, 0.12, 0.9, P.gold, { at: [0, 1.52, 0], metal: 0.8 }).tube([[0, 2.1, -1.15], [0, 1.7, -1.35], [0, 1.3, -1.3]], 0.05, D, { n: 5 });
  if (!robe) return b.build();   // one of the three is lost: he is the guest on this planet
  b.lathe([[0, 0], [0.42, 0.02], [0.36, 0.5], [0.2, 0.95], [0.1, 1.0]], robe, { at: [0, 2.5, 0], seg: 12 }).ball(0.27, '#e0a878', { at: [0, 3.65, 0], seg: 10 }).cyl(0.29, 0.24, 0.24, P.gold, { at: [0, 3.92, 0], seg: 10, metal: 0.9 });
  for (let i = 0; i < 5; i++) b.cone(0.07, 0.2, P.gold, { at: [Math.sin(i * 1.257) * 0.25, 4.12, Math.cos(i * 1.257) * 0.25], seg: 4, metal: 0.9 });
  b.box(0.34, 0.3, 0.3, P.gold, { at: [0, 3.05, 0.42], metal: 0.9 }).ball(0.09, cloth, { at: [0, 3.25, 0.42], seg: 6 });
  return b.build();
}
/** A stocky mountain horse with a bell on its bow. */
export function pony() {
  const b = new Builder(), C = '#b87444', D = '#f0dcb8';
  b.ball(1, C, { at: [0, 1.45, 0], scale: [0.55, 0.58, 1.05], seg: 12 }).tube([[0, 1.6, 0.8], [0, 2.2, 1.15], [0, 2.5, 1.3]], 0.3, C, { n: 6 }).ball(0.28, C, { at: [0, 2.55, 1.5], scale: [0.8, 0.8, 1.4], seg: 10 });
  for (const s of [-1, 1]) { for (const z of [-0.65, 0.65]) b.cyl(0.15, 0.12, 1.1, C, { at: [s * 0.3, 0.6, z], rot: [z * s * 0.35, 0, 0], seg: 7 }).cyl(0.18, 0.2, 0.3, D, { at: [s * 0.3, 0.2, z + s * 0.1], seg: 7 }); b.cone(0.08, 0.24, C, { at: [s * 0.13, 2.86, 1.3], seg: 5 }).ball(0.045, '#14162a', { at: [s * 0.2, 2.65, 1.6], seg: 6 }); }
  for (let i = 0; i < 5; i++) b.ball(0.17, D, { at: [0, 2.7 - i * 0.2, 1.05 - i * 0.09], seg: 7 }); b.tube([[0, 1.7, -0.95], [0, 1.4, -1.3], [0, 0.8, -1.35]], 0.13, D, { n: 6 });
  b.torus(0.62, 0.09, P.ruby, { at: [0, 1.6, 0.75], seg: 16 }).ball(0.13, P.gold, { at: [0, 2.35, 0.72], metal: 0.9, seg: 8 }); return b.build();
}
/** One sleigh of a torchlit kulig: two singers and a burning torch. */
export function kulig(paint) {
  const b = new Builder(); for (const s of [-1, 1]) b.tube([[s * 0.5, 0.12, -1.2], [s * 0.5, 0.12, 0.9], [s * 0.5, 0.5, 1.35], [s * 0.5, 0.85, 1.2]], 0.07, P.wood, { n: 10 });
  b.box(1.2, 0.5, 2.0, paint, { at: [0, 0.65, 0] }).box(1.3, 0.1, 2.1, P.gold, { at: [0, 0.92, 0], metal: 0.6 }).box(1.2, 0.9, 0.16, paint, { at: [0, 1.15, -0.95], rot: [-0.2, 0, 0] });
  [[-0.28, -0.35, '#f5f0e4', '#20244c'], [0.28, 0.25, P.ruby, '#20244c']].forEach(([x, z, c, h]) => b.lathe([[0, 0], [0.34, 0.02], [0.3, 0.4], [0.14, 0.75]], c, { at: [x, 0.9, z], seg: 10 }).ball(0.24, '#f3c49b', { at: [x, 1.78, z], seg: 9 }).cyl(0.42, 0.42, 0.06, h, { at: [x, 1.95, z], seg: 12 }).cyl(0.2, 0.23, 0.22, h, { at: [x, 2.05, z], seg: 10 }));
  b.cyl(0.05, 0.05, 1.7, P.wood, { at: [0.66, 1.75, -0.5], seg: 6 }).ball(0.24, '#ffb84a', { at: [0.66, 2.8, -0.5], scale: [0.8, 1.5, 0.8], glow: 1.6, seg: 9 }); return b.build();
}
/** Kolędnicy: villagers in costume who go from house to house with a star and a horned beast that snaps its jaw. */
const walker = (b, coat, face = '#f3c49b') => { b.lathe([[0, 0], [0.5, 0.03], [0.44, 0.6], [0.27, 1.25], [0.14, 1.36]], coat, { seg: 12 }).ball(0.3, face, { at: [0, 1.6, 0], seg: 11 }); for (const s of [-1, 1]) b.ball(0.04, '#14162a', { at: [s * 0.11, 1.66, 0.27], seg: 6 }); return b; };
export function starBearer() {
  const b = walker(new Builder(), '#8a5a34'); b.cyl(0.3, 0.34, 0.34, '#3b2d33', { at: [0, 1.88, 0], seg: 10 }).torus(0.42, 0.07, P.ruby, { at: [0, 0.72, 0], rot: [Math.PI / 2, 0, 0], seg: 14 }).tube([[0.36, 1.05, 0], [0.5, 1.05, 0.3], [0.3, 1.2, 0.5]], 0.1, '#8a5a34', { n: 6 }).cyl(0.045, 0.045, 2.9, P.wood, { at: [0.3, 1.9, 0.5], seg: 6 });
  for (let k = 0; k < 8; k++) b.push(0.3, 3.7, 0.5, 0, 0, (k * Math.PI) / 4).cone(0.2, 0.8, [P.gold, P.ruby, P.gold, P.emerald][k % 4], { at: [0, 0.62, 0], seg: 4, scale: [1, 1, 0.5], glow: k % 2 ? 0 : 0.5 }).pop();
  b.cyl(0.36, 0.36, 0.2, P.cream, { at: [0.3, 3.7, 0.5], rot: [Math.PI / 2, 0, 0], seg: 12, glow: 1.2 }); return b.build();
}
export function angel() {
  const b = walker(new Builder(), '#fbf6ea'); b.ball(0.33, '#f0c552', { at: [0, 1.68, -0.07], seg: 10 }).torus(0.32, 0.045, P.gold, { at: [0, 2.12, 0], rot: [Math.PI / 2, 0, 0], seg: 18, glow: 0.8 }).torus(0.4, 0.05, P.gold, { at: [0, 0.85, 0], rot: [Math.PI / 2, 0, 0], seg: 14, metal: 0.8 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.ball(0.3, i ? '#ffffff' : '#ffe9b8', { at: [s * (0.45 + i * 0.2), 1.45 + 0.18 - i * 0.3, -0.3], scale: [1.35 - i * 0.2, 0.55, 0.28], rot: [0, 0, s * (0.75 - i * 0.35)], seg: 9 }); return b.build();
}
export function imp() {
  const b = walker(new Builder(), '#2a1a2e', '#c8453a'); b.ball(0.33, '#2a1a2e', { at: [0, 1.7, -0.08], seg: 10 }).lathe([[0.3, 0], [0.42, 0.12]], P.ruby, { at: [0, 1.28, 0], seg: 12 }).tube([[0, 0.6, -0.4], [0, 0.45, -0.85], [0, 1.0, -1.1], [0, 1.25, -0.9]], 0.055, P.ruby, { n: 10 }).cone(0.13, 0.26, P.ruby, { at: [0, 1.4, -0.83], seg: 4 });
  for (const s of [-1, 1]) b.tube([[s * 0.16, 1.88, 0], [s * 0.3, 2.12, 0], [s * 0.24, 2.34, 0.05]], 0.065, P.ruby, { n: 6 }); b.cyl(0.04, 0.04, 2, P.wood, { at: [0.48, 1.1, 0.35], seg: 5 }); for (const x of [-0.17, 0, 0.17]) b.cone(0.05, 0.45, P.gold, { at: [0.48 + x, 2.28, 0.35], seg: 5, metal: 0.8 }); b.box(0.44, 0.07, 0.07, P.gold, { at: [0.48, 2.08, 0.35], metal: 0.8 }); return b.build();
}
export function king() {
  const b = walker(new Builder(), P.ruby); b.cyl(0.31, 0.27, 0.26, P.gold, { at: [0, 1.93, 0], seg: 10, metal: 0.9 }); for (let i = 0; i < 6; i++) b.cone(0.07, 0.24, P.gold, { at: [Math.sin(i * 1.047) * 0.27, 2.16, Math.cos(i * 1.047) * 0.27], seg: 4, metal: 0.9 });
  b.lathe([[0, -0.5], [0.16, -0.3], [0.26, 0]], '#3b2d33', { at: [0, 1.55, 0.12], seg: 9 }).torus(0.46, 0.09, '#fbf6ea', { at: [0, 0.14, 0], rot: [Math.PI / 2, 0, 0], seg: 14 }).torus(0.24, 0.1, '#fbf6ea', { at: [0, 1.28, 0], rot: [Math.PI / 2, 0, 0], seg: 12 }).ball(0.16, P.gold, { at: [0.42, 1.0, 0.36], metal: 0.9, seg: 9 }); return b.build();
}
/** The turoń itself: somebody under a shaggy hide, holding up a horned head. The jaw is a separate piece, hinged at [0, 1.95, 0.75]. */
export function turon() {
  const b = new Builder(), H = '#3a2430', H2 = '#5a3a44'; b.lathe([[0, 0], [0.78, 0.04], [0.72, 0.7], [0.5, 1.35], [0.2, 1.65]], H, { seg: 11, scale: [1, 1, 1.35] }); for (let i = 0; i < 14; i++) { const a = i * 0.449; b.cone(0.17, 0.55, i % 2 ? H : H2, { at: [Math.sin(a) * 0.68, 0.32, Math.cos(a) * 0.92], rot: [Math.PI, 0, 0], seg: 4 }); }
  b.tube([[0, 1.2, 0.35], [0, 1.75, 0.6], [0, 2.1, 0.75]], 0.27, H, { n: 6 }).ball(0.42, H, { at: [0, 2.2, 0.8], scale: [0.9, 0.85, 1], seg: 11 }).box(0.5, 0.26, 0.75, H2, { at: [0, 2.12, 1.25] }).box(0.44, 0.06, 0.66, '#fbf6ea', { at: [0, 1.97, 1.28] });
  for (const s of [-1, 1]) b.tube([[s * 0.28, 2.45, 0.7], [s * 0.75, 2.6, 0.65], [s * 0.95, 3.05, 0.7]], 0.1, '#f1e2c0', { n: 8 }).ball(0.1, '#ffb84a', { at: [s * 0.24, 2.4, 1.1], glow: 1.3, seg: 8 }).cone(0.12, 0.36, H2, { at: [s * 0.45, 2.3, 0.65], rot: [0, 0, -s * 1.7], seg: 5 }).ball(0.05, '#14162a', { at: [s * 0.13, 2.2, 1.63], seg: 6 });
  b.torus(0.36, 0.07, P.ruby, { at: [0, 1.62, 0.55], rot: [1.1, 0, 0], seg: 14 }).ball(0.15, P.gold, { at: [0, 1.42, 0.92], metal: 0.9, seg: 9 }); return b.build();
}
export function jaw() { const b = new Builder(); b.box(0.44, 0.14, 0.72, '#5a3a44', { at: [0, -0.1, 0.42] }).box(0.38, 0.05, 0.62, '#fbf6ea', { at: [0, -0.01, 0.42] }).box(0.22, 0.05, 0.5, P.ruby, { at: [0, 0.04, 0.36] }).cone(0.1, 0.4, '#d9c9b0', { at: [0, -0.35, 0.68], rot: [Math.PI, 0, 0], seg: 5 }); return b.build(); }
