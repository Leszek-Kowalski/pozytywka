// The Christmas Eve table and everyone who may turn up at it. Dolls face +z and are about 2.6 units tall.
import { Builder } from './gfx.js';
import { PAL as P } from './models.js';

const SKIN = '#f3c49b', INK = '#14162a', TAU = Math.PI * 2;
/** A turned wooden doll: coat, sash, head, arms. */
function doll(b, coat, { trim = P.gold, skin = SKIN, hands = P.cream, wide = 1 } = {}) {
  b.lathe([[0, 0], [0.62 * wide, 0.02], [0.6 * wide, 0.35], [0.42 * wide, 1.05], [0.24, 1.45], [0.14, 1.52]], coat, { seg: 16 }).torus(0.595 * wide, 0.05, trim, { at: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0], seg: 18, metal: 0.6 });
  b.ball(0.4, skin, { at: [0, 1.82, 0], seg: 14 });
  for (const s of [-1, 1]) { b.ball(0.05, INK, { at: [s * 0.14, 1.88, 0.365], seg: 7 }).ball(0.075, '#e9806c', { at: [s * 0.23, 1.74, 0.31], scale: [1, 0.8, 0.4], seg: 7 }); b.tube([[s * 0.3, 1.3, 0], [s * 0.6, 0.98, 0.16], [s * 0.52, 0.86, 0.5]], 0.12, coat, { n: 8 }); b.ball(0.13, hands, { at: [s * 0.5, 0.86, 0.56], seg: 8 }); }
  b.torus(0.12, 0.022, '#a33b34', { at: [0, 1.74, 0.36], rot: [0, 0, Math.PI], arc: Math.PI, seg: 8, ts: 4 });
}
const staff = (b, x, h, c = P.wood) => b.cyl(0.05, 0.06, h, c, { at: [x, h / 2, 0.6], seg: 6 });
const lantern = (b, x, y) => b.torus(0.12, 0.025, P.gold, { at: [x, y + 0.3, 0.72], seg: 9, metal: 0.8 }).box(0.26, 0.34, 0.26, '#ffd37a', { at: [x, y, 0.72], glow: 1 }).cone(0.24, 0.18, P.dark, { at: [x, y + 0.24, 0.72], seg: 4 }).box(0.32, 0.06, 0.32, P.dark, { at: [x, y - 0.2, 0.72] });

export const GUEST = {
  jingle() {                                            // carol singer with a star on a pole
    const b = new Builder(); doll(b, P.emerald, { trim: P.ruby });
    b.lathe([[0.42, 0], [0.43, 0.2], [0.34, 0.42], [0, 0.5]], P.ruby, { at: [0, 1.95, -0.02], seg: 14 }).torus(0.41, 0.085, P.cream, { at: [0, 1.98, 0], rot: [Math.PI / 2, 0, 0], seg: 16 }).ball(0.13, P.cream, { at: [0, 2.5, 0], seg: 8 }).torus(0.27, 0.1, P.gold, { at: [0, 1.48, 0], rot: [Math.PI / 2, 0, 0], seg: 14 });
    staff(b, 0.52, 3.0); b.push(0.52, 3.2, 0.6); for (let k = 0; k < 8; k++) b.push(0, 0, 0, 0, 0, (k * TAU) / 8).cone(0.13, 0.62, k % 2 ? P.ruby : P.gold, { at: [0, 0.42, 0], seg: 4, metal: 0.5, scale: [1, 1, 0.5] }).pop(); b.ball(0.2, '#ffd37a', { glow: 1, seg: 9 }).pop(); return b.build();
  },
  dzisiaj() {                                           // a king
    const b = new Builder(); doll(b, '#6a2a9a', { hands: SKIN });
    b.lathe([[0.72, 0], [0.7, 0.2], [0.5, 1.0], [0.3, 1.38]], P.ruby, { at: [0, 0.03, -0.13], seg: 16 }).torus(0.33, 0.11, P.cream, { at: [0, 1.42, -0.02], rot: [Math.PI / 2, 0, 0], seg: 14 });
    b.cyl(0.36, 0.33, 0.24, P.gold, { at: [0, 2.2, 0], seg: 16, metal: 0.8 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; b.cone(0.09, 0.26, P.gold, { at: [Math.sin(a) * 0.33, 2.42, Math.cos(a) * 0.33], seg: 4, metal: 0.8 }).ball(0.055, i % 2 ? P.ruby : P.sapphire, { at: [Math.sin(a) * 0.36, 2.2, Math.cos(a) * 0.36], seg: 6 }); }
    b.lathe([[0, -0.5], [0.17, -0.3], [0.27, -0.02], [0.24, 0.05]], '#8a4a22', { at: [0, 1.72, 0.12], seg: 10 }).box(0.42, 0.3, 0.32, P.gold, { at: [0, 0.98, 0.68], metal: 0.7 }).box(0.46, 0.08, 0.36, P.ruby, { at: [0, 1.15, 0.68] }).ball(0.07, P.gold, { at: [0, 1.24, 0.68], metal: 0.8, seg: 7 }); return b.build();
  },
  przybiezeli() {                                       // gingerbread bride of the fair
    const b = new Builder(), G = '#b06a32', I = '#fff7ee'; doll(b, G, { trim: I, skin: '#c07a3c', hands: '#c07a3c' });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.ball(0.085, I, { at: [Math.sin(a) * 0.62, 0.12, Math.cos(a) * 0.62], seg: 6 }); } for (let i = 0; i < 3; i++) b.ball(0.085, ['#e23350', '#58c7b0', '#ffc94d'][i], { at: [0, 1.28 - i * 0.24, 0.35 + i * 0.09], seg: 7 });
    b.push(0, 2.2, 0, -0.1, 0, 0); for (const s of [-1, 1]) b.cone(0.25, 0.5, '#ff6f91', { at: [s * 0.27, 0.05, 0], rot: [0, 0, s * Math.PI / 2], seg: 8, scale: [1, 1, 0.6] }); b.ball(0.13, I, { at: [0, 0.05, 0], seg: 8 }).pop();
    b.push(0, 0.95, 0.72).ball(0.24, '#e23350', { at: [-0.12, 0.08, 0], scale: [1, 1, 0.45], seg: 9 }).ball(0.24, '#e23350', { at: [0.12, 0.08, 0], scale: [1, 1, 0.45], seg: 9 }).cone(0.31, 0.42, '#e23350', { at: [0, -0.17, 0], rot: [Math.PI, 0, 0], seg: 10, scale: [1, 1, 0.45] }).pop(); return b.build();
  },
  lulajze() {                                           // shepherd with a lamb round the neck
    const b = new Builder(); doll(b, '#8c6a42', { trim: P.cream, hands: SKIN });
    b.lathe([[0.62, 0], [0.6, 0.06], [0.34, 0.1], [0.3, 0.36], [0, 0.42]], P.thatch, { at: [0, 2.08, 0], rot: [-0.08, 0, 0], seg: 16 }).torus(0.32, 0.05, P.ruby, { at: [0, 2.21, 0], rot: [Math.PI / 2 - 0.08, 0, 0], seg: 14 });
    b.ball(0.3, '#f6efe0', { at: [0, 1.52, -0.3], scale: [1.7, 0.75, 0.8], seg: 9 }).ball(0.16, '#3b2d33', { at: [0.55, 1.6, 0.06], scale: [0.8, 0.85, 1.2], seg: 8 }).ball(0.14, '#f6efe0', { at: [0.55, 1.72, -0.03], seg: 7 });
    staff(b, -0.52, 2.5); b.torus(0.17, 0.05, P.wood, { at: [-0.35, 2.5, 0.6], arc: Math.PI * 1.25, rot: [0, 0, -0.5], seg: 12 }); return b.build();
  },
  silent() {                                            // postman with the last letters
    const b = new Builder(); doll(b, P.sapphire, { hands: P.dark });
    b.cyl(0.4, 0.36, 0.26, P.sapphire, { at: [0, 2.26, 0], seg: 16 }).cyl(0.42, 0.42, 0.06, P.gold, { at: [0, 2.16, 0], seg: 16, metal: 0.7 }).box(0.5, 0.05, 0.3, INK, { at: [0, 2.13, 0.38], rot: [0.2, 0, 0] });
    for (const s of [-1, 1]) b.ball(0.13, '#c9c4d0', { at: [s * 0.11, 1.68, 0.36], rot: [0, 0, s * 0.5], scale: [1.2, 0.55, 0.6], seg: 8 });
    b.box(0.26, 0.55, 0.62, '#9a5a2a', { at: [-0.62, 0.72, 0.05] }).box(0.28, 0.26, 0.64, '#7a4526', { at: [-0.62, 0.9, 0.05] }).torus(0.52, 0.045, '#7a4526', { at: [-0.05, 1.05, 0], rot: [0, 0.2, 0], scale: [1, 1.1, 1], seg: 18 });
    b.push(0.05, 1.0, 0.72, -0.25, 0, 0.08).box(0.62, 0.42, 0.05, '#fff7ee').box(0.13, 0.13, 0.07, P.ruby, { at: [0.2, 0.1, 0] }).pop(); return b.build();
  },
  gdy() {                                               // sailor with a concertina
    const b = new Builder(); doll(b, P.cream, { trim: P.sapphire, hands: SKIN });
    for (let i = 0; i < 4; i++) b.torus(0.55 - i * 0.075, 0.045, P.sapphire, { at: [0, 0.52 + i * 0.24, 0], rot: [Math.PI / 2, 0, 0], seg: 18 });
    b.cyl(0.36, 0.3, 0.17, P.cream, { at: [0, 2.2, 0], seg: 16 }).cyl(0.4, 0.4, 0.07, P.cream, { at: [0, 2.3, 0], seg: 16 }).torus(0.32, 0.05, P.sapphire, { at: [0, 2.15, 0], rot: [Math.PI / 2, 0, 0], seg: 14 }).ball(0.09, P.ruby, { at: [0, 2.38, 0], seg: 7 });
    b.lathe([[0, -0.36], [0.2, -0.2], [0.33, 0.02], [0.3, 0.08]], '#d9732e', { at: [0, 1.72, 0.08], seg: 10 });
    for (const s of [-1, 1]) b.cyl(0.24, 0.24, 0.1, P.ruby, { at: [s * 0.33, 0.92, 0.68], rot: [0, 0, Math.PI / 2], seg: 6 }); for (let i = 0; i < 5; i++) b.cyl(0.21, 0.21, 0.06, i % 2 ? P.gold : P.dark, { at: [-0.22 + i * 0.11, 0.92, 0.68], rot: [0, 0, Math.PI / 2], seg: 6 }); return b.build();
  },
  bog() {                                               // highlander with a fiddle
    const b = new Builder(); doll(b, '#f4ecd8', { trim: P.ruby, hands: SKIN });
    b.cyl(0.62, 0.62, 0.06, INK, { at: [0, 2.12, 0], seg: 18 }).lathe([[0.36, 0], [0.33, 0.22], [0, 0.32]], INK, { at: [0, 2.13, 0], seg: 14 }).torus(0.36, 0.04, P.cream, { at: [0, 2.18, 0], rot: [Math.PI / 2, 0, 0], seg: 14 }).cone(0.07, 0.7, P.cream, { at: [0.36, 2.5, -0.1], rot: [-0.3, 0, -0.35], seg: 5 });
    for (const s of [-1, 1]) b.ball(0.15, '#3a2118', { at: [s * 0.12, 1.69, 0.36], rot: [0, 0, s * 0.45], scale: [1.2, 0.45, 0.6], seg: 8 }).ball(0.13, P.ruby, { at: [s * 0.24, 1.1, 0.38], scale: [0.6, 1.1, 0.4], seg: 7 });
    b.push(0.42, 1.25, 0.62, 0.5, 0.5, 0.95).ball(0.2, '#a8541f', { at: [0, -0.14, 0], scale: [1, 1, 0.4], seg: 10 }).ball(0.16, '#a8541f', { at: [0, 0.14, 0], scale: [1, 1, 0.4], seg: 10 }).box(0.06, 0.55, 0.06, P.dark, { at: [0, 0.48, 0.04] }).pop().push(0.1, 1.2, 0.86, 0, 0, -0.75).box(0.035, 1.15, 0.035, P.wood).pop(); return b.build();
  },
  shchedryk() {                                         // a bear that should have been asleep since November
    const b = new Builder(), C = '#8a5a3a', L = '#d9b48a';
    b.ball(0.68, C, { at: [0, 0.78, 0], scale: [1, 1.15, 0.92], seg: 14 }).ball(0.44, L, { at: [0, 0.75, 0.3], scale: [1, 1.2, 0.8], seg: 12 }).ball(0.46, C, { at: [0, 1.82, 0], seg: 14 }).ball(0.22, L, { at: [0, 1.7, 0.36], scale: [1, 0.8, 0.9], seg: 10 }).ball(0.08, INK, { at: [0, 1.78, 0.55], seg: 7 });
    for (const s of [-1, 1]) b.ball(0.16, C, { at: [s * 0.34, 2.17, 0], seg: 8 }).ball(0.09, L, { at: [s * 0.34, 2.18, 0.1], seg: 7 }).ball(0.052, INK, { at: [s * 0.17, 1.95, 0.4], seg: 7 }).ball(0.24, C, { at: [s * 0.36, 0.16, 0.3], scale: [1, 0.8, 1.4], seg: 9 }).ball(0.2, C, { at: [s * 0.64, 1.0, 0.24], rot: [0.5, 0, s * 0.6], scale: [0.9, 1.7, 0.9], seg: 9 });
    b.torus(0.4, 0.13, P.ruby, { at: [0, 1.42, 0.02], rot: [Math.PI / 2, 0, 0], seg: 16 }).box(0.24, 0.62, 0.12, P.ruby, { at: [0.24, 1.08, 0.58], rot: [-0.15, 0, 0.1] }).box(0.25, 0.1, 0.13, P.cream, { at: [0.26, 0.88, 0.6], rot: [-0.15, 0, 0.1] }); lantern(b, -0.62, 0.72); return b.build();
  },
};

// ------------------------------------------------------------------ the table: its houses are candles

const flame = (b, y, x = 0, z = 0, s = 1) => b.ball(0.2 * s, '#ffd37a', { at: [x, y, z], scale: [0.8, 1.9, 0.8], glow: 1, seg: 9 }).ball(0.09 * s, '#fff3cf', { at: [x, y - 0.08 * s, z], glow: 1, scale: [1, 1.6, 1], seg: 7 });
export function candle(c, kind = 0) {
  const b = new Builder(), w = '#fff3dc', m = { metal: 0.85 };
  if (kind === 0) { b.lathe([[1.0, 0], [1.05, 0.12], [0.45, 0.3], [0.28, 0.6], [0.5, 0.78], [0.55, 0.95], [0.4, 1.0]].reverse(), P.brass, { seg: 18, ...m }).cyl(0.34, 0.36, 1.7, c, { at: [0, 1.8, 0], seg: 14 }).torus(0.36, 0.05, P.gold, { at: [0, 2.2, 0], rot: [Math.PI / 2, 0, 0], seg: 14, ...m }).cyl(0.03, 0.03, 0.2, INK, { at: [0, 2.72, 0], seg: 5 }); flame(b, 3.12); }
  else if (kind === 1) { b.ball(0.95, c, { at: [0, 0.82, 0], scale: [1, 0.88, 1], seg: 16 }).ball(0.28, '#ffe9b8', { at: [0.45, 1.1, 0.62], scale: [1, 1, 0.3], seg: 8 }).cyl(0.2, 0.2, 1.1, w, { at: [0, 2.0, 0], seg: 12 }).ball(0.28, '#2fa878', { at: [0.42, 1.6, 0], rot: [0, 0, -0.9], scale: [0.5, 1.5, 0.2], seg: 8 }); flame(b, 2.95); }          // an apple with a candle
  else { b.lathe([[1.15, 0], [1.2, 0.1], [0.8, 0.16]].reverse(), '#f7f4ec', { seg: 20 }).lathe([[0.95, 0], [1.0, 0.5], [0.85, 0.85], [0.4, 0.95], [0.3, 0.7]].reverse(), '#a4602c', { at: [0, 0.14, 0], seg: 18 }).torus(0.72, 0.14, '#fff7ee', { at: [0, 1.02, 0], rot: [Math.PI / 2, 0, 0], seg: 18 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; b.ball(0.1, ['#e23350', '#58c7b0', '#ffc94d'][i % 3], { at: [Math.sin(a) * 0.72, 1.16, Math.cos(a) * 0.72], seg: 6 }); } b.cyl(0.18, 0.18, 1.3, c, { at: [0, 1.6, 0], seg: 12 }); flame(b, 2.65); }   // a cake with a candle
  return b.build();
}
export function candelabra(c) {
  const b = new Builder(), m = { metal: 0.9 };
  b.lathe([[1.1, 0], [1.15, 0.14], [0.5, 0.35], [0.2, 0.7], [0.3, 1.2], [0.16, 1.5], [0.16, 2.3]].reverse(), P.brass, { seg: 18, ...m });
  for (const s of [-1, 1]) b.tube([[0, 1.5, 0], [s * 0.6, 1.25, 0], [s * 1.15, 1.6, 0], [s * 1.2, 2.1, 0]], 0.09, P.brass, { n: 14, ...m });
  for (const [x, y] of [[-1.2, 2.15], [0, 2.4], [1.2, 2.15]]) { b.lathe([[0.32, 0], [0.38, 0.14], [0.2, 0.16]].reverse(), P.brass, { at: [x, y, 0], seg: 12, ...m }).cyl(0.17, 0.18, 1.2, c, { at: [x, y + 0.7, 0], seg: 10 }); flame(b, y + 1.6, x, 0, 0.9); }
  return b.build();
}
/** Dumplings, who dance. */
export function pierog() {
  const b = new Builder(), D = '#f6dfb4';
  b.ball(0.9, D, { at: [0, 0.75, 0], scale: [1.15, 0.8, 0.5], seg: 14 }); for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; b.ball(0.17, '#efd096', { at: [Math.cos(a) * 1.02, 0.78 + Math.sin(a) * 0.72, 0], scale: [1, 1, 0.8], seg: 7 }); }
  for (const s of [-1, 1]) for (const z of [-1, 1]) b.ball(0.075, INK, { at: [s * 0.24, 0.92, z * 0.44], seg: 6 }).ball(0.11, '#f0a08a', { at: [s * 0.45, 0.72, z * 0.4], scale: [1, 0.7, 0.4], seg: 6 });
  for (const z of [-1, 1]) b.torus(0.13, 0.03, '#a33b34', { at: [0, 0.76, z * 0.46], rot: [0, 0, Math.PI], arc: Math.PI, seg: 7, ts: 4 }); return b.build();
}
export const TABLE_R = 9.5, SEAT_R = 14.2, SEATS = 9, seatAngle = (i) => (i / SEATS) * TAU + 0.35;
/** The table laid for everybody who was found, and for one more. */
export function table() {
  const b = new Builder(), R = TABLE_R, H = 4.6, m = { metal: 0.85 };
  b.lathe([[0, H + 0.02], [R, H], [R + 0.25, H - 0.25], [R + 0.3, H - 1.6], [R + 0.05, H - 1.7]].reverse(), '#fff8ea', { seg: 56 }).cyl(1.4, 2.2, H, '#6d3a1f', { at: [0, H / 2 - 0.3, 0], seg: 18 });
  b.torus(R + 0.31, 0.13, P.ruby, { at: [0, H - 1.25, 0], rot: [Math.PI / 2, 0, 0], seg: 64 });
  for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; b.push(0, H - 0.75, 0, 0, a, 0).ball(i % 2 ? 0.22 : 0.3, i % 2 ? P.emerald : P.ruby, { at: [0, 0, R + 0.3], scale: [1, 1, 0.3], seg: 7 }).pop(); }
  // hay under the cloth's edge, a pine wreath, the soup and the carp in the middle
  b.torus(3.3, 0.5, P.pine, { at: [0, H + 0.3, 0], rot: [Math.PI / 2, 0, 0], seg: 28 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; b.ball(0.25, [P.ruby, P.gold][i % 2], { at: [Math.sin(a) * 3.3, H + 0.82, Math.cos(a) * 3.3], seg: 7, metal: i % 2 ? 0.7 : 0 }); }
  b.lathe([[0, 0], [1.3, 0.05], [2.0, 0.8], [2.1, 1.5], [1.9, 1.5]], '#f7f4ec', { at: [0, H, 0], seg: 28 }).cyl(1.92, 1.92, 0.08, '#a3122e', { at: [0, H + 1.38, 0], seg: 26 }); for (let i = 0; i < 5; i++) b.ball(0.32, '#f3dcae', { at: [Math.sin(i * 2.4) * (0.4 + i * 0.22), H + 1.45, Math.cos(i * 2.4) * (0.4 + i * 0.22)], scale: [1, 0.55, 0.8], seg: 8 });
  for (let i = 0; i < SEATS; i++) {
    b.push(0, 0, 0, 0, seatAngle(i), 0).push(0, H, R - 1.75); b.lathe([[1.15, 0], [1.25, 0.14], [0.75, 0.1], [0, 0.08]].reverse(), '#fffaf0', { seg: 22 }).torus(1.16, 0.05, P.sapphire, { at: [0, 0.14, 0], rot: [Math.PI / 2, 0, 0], seg: 24 });
    b.box(0.09, 0.07, 1.4, P.brass, { at: [1.55, 0.06, 0], ...m }).box(0.09, 0.07, 1.4, P.brass, { at: [-1.55, 0.06, 0], ...m }); const k = i % 4;
    if (k === 0) for (let j = 0; j < 4; j++) b.ball(0.3, '#f3dcae', { at: [Math.sin(j * 1.57) * 0.4, 0.25, Math.cos(j * 1.57) * 0.4], scale: [1.2, 0.6, 0.8], seg: 8 }); else if (k === 1) b.ball(0.62, '#e08a3a', { at: [0, 0.22, 0], scale: [1.2, 0.35, 0.55], seg: 10 }).cone(0.35, 0.5, '#c8702a', { at: [0.8, 0.22, 0], rot: [0, 0, 1.57], scale: [1, 1, 0.3], seg: 6 }); else if (k === 2) b.cyl(0.7, 0.7, 0.1, '#a3122e', { at: [0, 0.18, 0], seg: 16 }); else b.box(1.0, 0.36, 0.55, '#6b3a1e', { at: [0, 0.3, 0] }).box(1.02, 0.09, 0.57, '#fff7ee', { at: [0, 0.5, 0] });
    b.cyl(0.13, 0.14, 1.3, P.ruby, { at: [1.55, 0.65, -1.7], seg: 9 }); flame(b, 1.62, 1.55, -1.7, 0.9); b.pop();
    // chair: seat 2.6 high, the back is on the outside
    b.push(0, 0, SEAT_R); const c = i % 2 ? P.emerald : P.sapphire; b.box(3.3, 0.35, 3.0, c, { at: [0, 2.5, 0] }); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(0.18, 0.15, z > 0 ? 6.6 : 2.5, '#6d3a1f', { at: [x * 1.45, z > 0 ? 3.3 : 1.25, z * 1.35], seg: 7 });
    b.box(3.1, 2.2, 0.28, c, { at: [0, 5.2, 1.4] }).ball(0.5, P.ruby, { at: [0, 5.3, 1.56], scale: [0.75, 1, 0.3], seg: 9 }); for (const s of [-1, 1]) b.ball(0.42, P.gold, { at: [s * 0.8, 5.2, 1.56], rot: [0, 0, s * 0.8], scale: [0.45, 1, 0.3], seg: 8 }).ball(0.22, P.gold, { at: [s * 1.45, 6.75, 1.35], seg: 7, ...m }); b.pop().pop();
  }
  return b.build();
}
