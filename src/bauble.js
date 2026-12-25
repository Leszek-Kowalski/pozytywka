// The planet as twelve paper petals that cover an ordinary craft ball 8 cm across: a bauble for a real tree.
import { BIOME, CLEF, tintOf } from './planet.js';
import { STEP_DEG, MID_STEP } from './songs.js';
import { PAL as P } from './models.js';
import { medallion, seedOf } from './ui.js';
import { rng, mod } from './util.js';
import { t } from './i18n.js';

export const BALL = 40, PETALS = 12; const TAU = Math.PI * 2, HALF = Math.PI / PETALS, RAD = Math.PI / 180, PT = 72 / 25.4, f = (n) => +n.toFixed(3);
const WALLS = { pines: ['#b5532f', P.cream, '#8b4a2b', P.ruby], szopka: [P.ruby, P.sapphire, P.emerald, P.magenta], meadow: ['#f1ead6', '#8fc0e0', '#dfeaf0'], alps: ['#8b5a34', '#f4efe2', '#f0dfc0'], tatry: ['#a86a3a', '#8b5230', '#c08448'], piernik: ['#c07a3c', '#ffc3d2', '#c9f0e2', '#ff8fa8'], gdansk: ['#c9553f', '#e0a93e', '#3f8f86', '#b8648c', '#4a6fb8'], blizzard: ['#6f9ccc', '#d98a8a', '#7fb89a'], stol: [P.ruby, P.cream, '#d2263c'] };
const ROOFS = { pines: [P.emerald, P.ruby, P.sapphire], szopka: [P.gold], meadow: ['#a8672f', P.emerald], alps: ['#4a2a20', '#7a3b22'], tatry: ['#4a2f22', '#5a3a28'], piernik: ['#e23350', '#58c7b0', '#a77be0'], gdansk: ['#7a2f28', '#8a4a2a'], blizzard: ['#8a7a5a', '#6a5a48'], stol: [P.gold] };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k))})`; };

/** Everything that stands on the ball, as {lon, lat, draw}; draw paints it upright round its foot, in millimetres. */
function things(song, name) {
  const B = BIOME[song.biome], r = rng(seedOf(name + 'bombka')), out = [], notes = [...song.notes].sort((a, b) => a.beat - b.beat), mm = (TAU * BALL) / song.beats;
  let gap = 9; notes.forEach((n, i) => { if (i) { const d = (n.beat - notes[i - 1].beat) * mm; if (d > 0.2) gap = Math.min(gap, d); } }); const w = Math.max(4.3, Math.min(6.6, gap * 1.35));
  const tree = (s, c) => (x) => { x.fillStyle = '#5a3a28'; x.fillRect(-0.09 * s, -0.25 * s, 0.18 * s, 0.3 * s); for (let i = 0; i < 3; i++) { const y = -0.2 * s - i * 0.42 * s, q = (0.56 - i * 0.13) * s; x.fillStyle = c[i % 2]; x.beginPath(); x.moveTo(-q, y); x.lineTo(0, y - 0.72 * s); x.lineTo(q, y); x.fill(); x.fillStyle = '#ffffffcc'; x.beginPath(); x.moveTo(-q * 0.36, y - 0.46 * s); x.lineTo(0, y - 0.72 * s); x.lineTo(q * 0.36, y - 0.46 * s); x.quadraticCurveTo(0, y - 0.36 * s, -q * 0.36, y - 0.46 * s); x.fill(); } };
  const back = -(1.35 * 6.6) / song.R, clefNear = (lon) => { const d = Math.abs(mod(lon - back + Math.PI, TAU) - Math.PI); return d * BALL < 9; };
  for (let i = 0, k = 0; i < 1500 && k < 150; i++) {
    const s = r() < 0.5 ? 1 : -1, lat = s * (30 + r() * 46) * RAD, lon = r() * TAU; if (s < 0 && lat > -61 * RAD) continue; if (lat < 48 * RAD && s > 0 && (r() < 0.45 || notes.some((n) => { let d = Math.abs(n.lon - lon); if (d > Math.PI) d = TAU - d; return Math.hypot(d * BALL, (n.lat - lat) * BALL) < 8; }) || clefNear(lon))) continue; const y = lat * BALL;
    if (out.some((o) => { let d = Math.abs(o.lon - lon); if (d > Math.PI) d = TAU - d; return Math.hypot(d * Math.cos(lat) * BALL, o.lat * BALL - y) < 3.4; })) continue; out.push({ lon, lat, draw: tree(2.5 + r() * 1.5, B.trees[Math.floor(r() * B.trees.length)]) }); k++;
  }
  const letters = [...(name + ' ✽ ')], turns = Math.max(1, Math.round((TAU * Math.cos(50 * RAD) * BALL) / (letters.length * 3.3)));
  if (letters.length) for (let q = 0, all = turns * letters.length; q < all; q++) out.push({ lon: (q / all) * TAU, lat: -51.5 * RAD, draw: (x) => { x.font = '700 5px Bona'; x.textAlign = 'center'; x.fillStyle = '#8e1330'; x.fillText(letters[q % letters.length], 0, 0); } });
  const W = WALLS[song.biome], F = ROOFS[song.biome];
  notes.forEach((n, i) => {
    const wall = W[(n.step + i) % W.length] ?? W[0], roof = F[i % F.length], long = n.dur >= 2, h = w * (long ? 1.15 : 0.72), c = '#' + tintOf(n.step).getHexString();
    out.push({ lon: n.lon, lat: ((n.step - MID_STEP) * STEP_DEG) * RAD - (h * 0.55) / BALL, note: n, glow: (x) => {
      const g = x.createRadialGradient(0, -h * 0.5, 0, 0, -h * 0.5, w * 1.25); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(-w * 1.3, -h * 0.5 - w * 1.3, w * 2.6, w * 2.6);
    }, draw: (x) => {
      const lit = (a, b, e, d) => { x.fillStyle = '#ffe08a'; x.fillRect(a, b, e, d); x.strokeStyle = '#7a4a1a'; x.lineWidth = 0.12; x.strokeRect(a, b, e, d); };
      if (song.biome === 'stol') { x.fillStyle = P.gold; x.beginPath(); x.ellipse(0, 0, w * 0.4, w * 0.12, 0, 0, TAU); x.fill(); x.fillStyle = wall; x.fillRect(-w * 0.17, -h * 1.1, w * 0.34, h * 1.1); x.fillStyle = '#ffb52e'; x.beginPath(); x.ellipse(0, -h * 1.1 - w * 0.22, w * 0.12, w * 0.25, 0, 0, TAU); x.fill(); x.fillStyle = '#fff3c0'; x.beginPath(); x.ellipse(0, -h * 1.1 - w * 0.16, w * 0.055, w * 0.13, 0, 0, TAU); x.fill(); return; }
      x.fillStyle = wall; x.fillRect(-w * 0.4, -h, w * 0.8, h); x.strokeStyle = '#00000055'; x.lineWidth = 0.14; x.strokeRect(-w * 0.4, -h, w * 0.8, h);
      if (song.biome === 'szopka') { for (const [a, s] of [[-0.3, 0.75], [0.3, 0.75], [0, 1.2]]) { x.fillStyle = a ? P.sapphire : roof; const q = w * 0.17 * s, y = -h - (a ? 0 : w * 0.06); x.beginPath(); x.moveTo(a * w - q, y); x.bezierCurveTo(a * w - q * 1.7, y - q * 1.6, a * w - q * 0.2, y - q * 1.7, a * w, y - q * 3); x.bezierCurveTo(a * w + q * 0.2, y - q * 1.7, a * w + q * 1.7, y - q * 1.6, a * w + q, y); x.fill(); } }
      else if (song.biome === 'gdansk') { x.fillStyle = wall; for (let k = 0; k < 3; k++) x.fillRect(-w * (0.4 - k * 0.13), -h - w * 0.13 * (k + 1), w * (0.8 - k * 0.26), w * 0.14); x.fillStyle = '#fff'; for (let k = 0; k < 3; k++) x.fillRect(-w * (0.4 - k * 0.13), -h - w * 0.13 * (k + 1) - 0.12, w * (0.8 - k * 0.26), 0.24); }
      else { const top = w * (song.biome === 'tatry' ? 0.72 : 0.5); x.fillStyle = roof; x.beginPath(); x.moveTo(-w * 0.55, -h + 0.1); x.lineTo(0, -h - top); x.lineTo(w * 0.55, -h + 0.1); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-w * 0.36, -h - top * 0.34); x.lineTo(0, -h - top - 0.15); x.lineTo(w * 0.36, -h - top * 0.34); for (let k = 0; k < 4; k++) { const a = w * (0.36 - k * 0.18); x.quadraticCurveTo(a - w * 0.09, -h - top * 0.34 + w * 0.13, a - w * 0.18, -h - top * 0.34); } x.fill(); }
      if (long) lit(-w * 0.11, -h * 0.92, w * 0.22, h * 0.24); lit(-w * 0.28, -h * 0.56, w * 0.2, w * 0.2); lit(w * 0.08, -h * 0.56, w * 0.2, w * 0.2);
    } });
  });
  return out;
}

/** One petal, drawn round its middle: every place lands where the ball will carry it. */
function petal(x, song, list, mid, seed) {
  const B = BIOME[song.biome], R = BALL, H = R * Math.PI / 2, put = (lon, lat) => { let d = mod(lon - mid + Math.PI, TAU) - Math.PI; return [d * Math.cos(lat) * R, -lat * R, d]; };
  const g = x.createLinearGradient(0, -H, 0, H), deep = mix(B.snow, B.sky, 0.62), mild = mix(B.snow, B.sky, 0.26); for (const [k, c] of [[0, deep], [0.3, mild], [0.5, mix(B.snow, B.sky, 0.16)], [0.7, mild], [1, deep]]) g.addColorStop(k, c); x.fillStyle = g; x.fillRect(-R, -H - 1, R * 2, H * 2 + 2);
  const r = rng(seed); x.fillStyle = '#ffffffb0'; for (let i = 0; i < 900; i++) { const [a, b, d] = put(r() * TAU, Math.asin(r() * 2 - 1)), s = 0.1 + r() * 0.24; if (Math.abs(d) < HALF * 1.3) { x.beginPath(); x.arc(a, b, s, 0, TAU); x.fill(); } }
  x.strokeStyle = '#c98a1c'; x.lineWidth = 0.42; for (let s = 2; s <= 10; s += 2) { const y = -(s - MID_STEP) * STEP_DEG * RAD * R; x.beginPath(); x.moveTo(-R, y); x.lineTo(R, y); x.stroke(); }
  const line = (lon, a, b) => { x.beginPath(); let on = false; for (let k = 0; k <= 12; k++) { const [px, py, d] = put(lon, a + ((b - a) * k) / 12); if (Math.abs(d) > HALF * 1.5) return; on ? x.lineTo(px, py) : x.moveTo(px, py); on = true; } x.stroke(); }, edge = 4 * STEP_DEG * RAD, start = song.notes[0].lon - (song.notes[0].beat / song.beats) * TAU, off = (TAU / song.beats) * 0.45;
  x.lineWidth = 0.3; for (let b = 0; b < song.beats; b += song.bar) line(start + (b / song.beats) * TAU - off, -edge, edge);
  // the clef, just before the first note
  const u = STEP_DEG * RAD, back = start - (1.35 * 6.6) / song.R; x.lineWidth = 0.85; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#a8690c'; const pts = CLEF.map(([a, b]) => put(back + a * u * 0.62, (b + 2 - MID_STEP) * u)); if (pts.every((q) => Math.abs(q[2]) < HALF * 2.2)) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) x.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); x.stroke(); }
  for (const kind of ['glow', 'draw']) for (const o of list) { if (!o[kind]) continue; const [a, b, d] = put(o.lon, o.lat); if (Math.abs(d) > HALF * 2.4) continue; x.save(); x.translate(a, b); x.rotate(d * Math.sin(o.lat)); o[kind](x); x.restore(); }
}

/** Where the petals and the two flowers lie on a page lying on its side. */
export function place([a, b]) { const W = Math.max(a, b), H = Math.min(a, b), w = 2 * HALF * BALL, x0 = (W - w * PETALS) / 2, cy = H - 11 - (BALL * Math.PI) / 2; return { W, H, w, x0, cy, mids: Array.from({ length: PETALS }, (_, i) => x0 + w * (i + 0.5)), caps: [[W - x0 - 38, 27], [W - x0 - 12, 27]], cap: 11 }; }

export async function bauble(song, name, size) {
  const { W, H, w, x0, cy, mids, caps, cap } = place(size), k = 300 / 25.4, c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d', { alpha: false }); x.scale(k, k); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  const list = things(song, name).sort((p, q) => q.lat - p.lat), seed = seedOf(name + 'snieg'), back = song.notes[0].lon - (song.notes[0].beat / song.beats) * TAU - (1.35 * 6.6) / song.R;
  const lens = (e) => { x.beginPath(); for (let s = -1; s <= 1; s += 2) for (let i = 0; i <= 60; i++) { const v = (-Math.PI / 2 + (Math.PI * i) / 60) * -s; x.lineTo(s * (Math.cos(v) * HALF * BALL + e), v * BALL * (1 + (e / BALL) * 0.6)); } x.closePath(); };
  mids.forEach((m, i) => { x.save(); x.translate(m, cy); lens(0.25); x.clip(); petal(x, song, list, back + 2 * HALF * i, seed); x.restore(); x.font = '400 2.6px Brygada'; x.textAlign = 'center'; x.fillStyle = '#7a7f99'; x.fillText(i + 1, m, cy - (BALL * Math.PI) / 2 - 1.6); });
  const sd = seedOf(song.custom ? name + 'karta' : song.id); caps.forEach(([a, b], i) => { x.save(); x.translate(a, b); x.scale(0.1, 0.1); medallion(x, 0, 0, cap * 10, sd + i, song.biome); x.restore(); });
  let px = 10; do { x.font = `700 ${px}px Bona`; px -= 0.3; } while (x.measureText(name).width > 180 && px > 4); x.fillStyle = '#a3142e'; x.textAlign = 'left'; x.fillText(name, x0, 21); x.fillStyle = '#1b1f3b'; x.font = '400 3.5px Brygada';
  let y = 28; for (const s of [t('bb1'), t('bb2'), t('bb3')]) { let l = ''; for (const q of s.split(' ')) { const n = l ? l + ' ' + q : q; if (x.measureText(n).width > W - x0 * 2 - 58) { x.fillText(l, x0, y); y += 4.2; l = q; } else l = n; } x.fillText(l, x0, y); y += 4.9; }
  x.font = '400 3.4px Brygada'; x.fillText('5 cm', x0 + 52, 60);
  const u = new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer()), wh = [c.width, c.height]; c.width = 1;
  // cutting lines, as true curves
  const X = (v) => f(v * PT), Y = (v) => f((H - v) * PT), o = [`q ${f(W * PT)} 0 0 ${f(H * PT)} 0 0 cm /Im Do Q`, `0 0 0 RG 0.6 w ${X(x0)} ${Y(59)} m ${X(x0 + 50)} ${Y(59)} l S ${X(x0)} ${Y(57.6)} m ${X(x0)} ${Y(60.4)} l S ${X(x0 + 50)} ${Y(57.6)} m ${X(x0 + 50)} ${Y(60.4)} l S`, '0.45 0.45 0.5 RG 0.35 w'];
  for (const m of mids) { const q = []; for (let s = -1; s <= 1; s += 2) for (let i = 0; i <= 60; i++) { const v = (-Math.PI / 2 + (Math.PI * i) / 60) * -s; q.push(`${X(m + s * Math.cos(v) * HALF * BALL)} ${Y(cy + v * BALL)}`); } o.push(q.map((v, i) => `${v} ${i ? 'l' : 'm'}`).join(' ') + ' h S'); }
  return { size: [W, H], u, wh, lines: o.join('\n') };
}
