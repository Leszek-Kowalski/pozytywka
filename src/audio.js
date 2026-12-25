// The whole orchestra is computed here at start-up: no samples are downloaded.
import { rng, clamp, mod } from './util.js';

const TAU = Math.PI * 2, SR = 44100;
const buf = (sec) => new Float32Array(Math.floor(sec * SR));
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const noise = rng(5);
const nz = () => noise() * 2 - 1;

function partials(sec, base, list, click = 0, clickT = 0.004) {   // list: [ratio, amp, decay seconds]
  const o = buf(sec), f0 = hz(base);
  for (const [r, a, d] of list) { const w = (TAU * f0 * r) / SR, ph = noise() * 0.6; if (f0 * r > 19000) continue; for (let i = 0; i < o.length; i++) o[i] += a * Math.sin(w * i + ph) * Math.exp(-i / SR / d); }
  if (click) { let lp = 0; for (let i = 0; i < SR * 0.03; i++) { lp += (nz() - lp) * 0.5; o[i] += click * lp * Math.exp(-i / SR / clickT); } }
  for (let i = 0; i < 40; i++) o[i] *= i / 40;
  return tail(o);
}
function tail(o, n = 1200) { for (let i = 0; i < n && i < o.length; i++) o[o.length - 1 - i] *= i / n; return o; }
function norm(o, p = 0.9) { let m = 1e-9; for (const v of o) m = Math.max(m, Math.abs(v)); const k = p / m; for (let i = 0; i < o.length; i++) o[i] *= k; return o; }
/** Seamless loop by building every partial from a whole number of cycles. */
function padLoop(sec, base, voices, spec) {
  const o = buf(sec), L = o.length, f0 = hz(base);
  for (let v = 0; v < voices; v++) {
    const det = 2 ** (((v - (voices - 1) / 2) * 7 + nz() * 3) / 1200);
    for (let h = 1; h < 40; h++) { const f = f0 * det * h; if (f > 9000) break; const a = spec(h, f); if (a < 0.0006) continue; const cyc = Math.round((f * L) / SR), w = (TAU * cyc) / L, ph = noise() * TAU; for (let i = 0; i < L; i++) o[i] += a * Math.sin(w * i + ph); }
  }
  return o;
}
const formant = (f, F) => F.reduce((s, [c, w, a]) => s + a * Math.exp(-(((f - c) / w) ** 2)), 0.015);

const RECIPES = {
  box: () => norm(partials(3.4, 79, [[1, 1, 0.85], [2.0, 0.10, 0.5], [3.01, 0.34, 0.32], [5.42, 0.20, 0.16], [8.9, 0.09, 0.07]], 0.5)),
  glock: () => norm(partials(2.6, 91, [[1, 1, 0.9], [2.76, 0.28, 0.3], [5.4, 0.12, 0.1]], 0.25)),
  tok: () => norm(partials(0.4, 67, [[1, 1, 0.05], [2.7, 0.4, 0.02]], 0.6, 0.002)),
  bass: () => { const o = partials(2.2, 40, [[1, 1, 0.75], [2, 0.55, 0.42], [3, 0.30, 0.25], [4, 0.16, 0.16], [5, 0.08, 0.1], [7, 0.04, 0.05]], 0.35, 0.006); return norm(o); },
  pluck: () => norm(partials(1.6, 60, [[1, 1, 0.42], [2, 0.6, 0.3], [3, 0.35, 0.2], [4, 0.22, 0.14], [5, 0.15, 0.1], [6, 0.08, 0.07], [8, 0.05, 0.05]], 0.4, 0.003)),
  strings: () => norm(padLoop(4, 60, 6, (h, f) => (1 / h) * Math.exp(-f / 2100)), 0.6),
  choir: () => norm(padLoop(4, 65, 5, (h, f) => (1 / h ** 0.35) * formant(f, [[640, 170, 1], [1080, 160, 0.5], [2700, 300, 0.09]])), 0.6),
  reed: () => norm(padLoop(3, 62, 2, (h, f) => (h % 2 ? 1 : 0.55) * (1 / h ** 0.9) * Math.exp(-f / 2800)), 0.5),
  flute: () => norm(padLoop(3, 77, 1, (h, f) => [0, 1, 0.22, 0.10, 0.03][h] ?? 0), 0.5),
  bells: () => { const o = buf(0.5), r = rng(11); for (let k = 0; k < 26; k++) { const f = 4200 + r() * 7000, d = 0.03 + r() * 0.09, a = 0.3 + r() * 0.7, st = Math.floor(r() * 500); for (let i = st; i < o.length; i++) o[i] += a * Math.sin((TAU * f * i) / SR + k) * Math.exp(-(i - st) / SR / d); } return norm(tail(o)); },
  kick: () => { const o = buf(0.5); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += (TAU * (46 + 80 * Math.exp(-t / 0.03))) / SR; o[i] = Math.sin(ph) * Math.exp(-t / 0.13); } return norm(tail(o)); },
  brush: () => { const o = buf(0.3); let l = 0, h = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, x = nz(); l += (x - l) * 0.55; h += (l - h) * 0.12; o[i] = (l - h) * (Math.exp(-t / 0.05) + 0.25 * Math.exp(-((t - 0.05) ** 2) / 0.0012)); } return norm(tail(o)); },
  drum: () => { const o = buf(0.6); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; ph += (TAU * (112 + 40 * Math.exp(-t / 0.02))) / SR; o[i] = Math.sin(ph) * Math.exp(-t / 0.12) + 0.3 * Math.sin(ph * 1.59) * Math.exp(-t / 0.06) + nz() * 0.25 * Math.exp(-t / 0.012); } return norm(tail(o)); },
  timp: () => norm(partials(2.4, 45, [[1, 1, 0.7], [1.5, 0.5, 0.45], [1.98, 0.35, 0.35], [2.44, 0.2, 0.2]], 0.8, 0.012)),
  cym: () => { const o = buf(2.6); let p = 0; for (let i = 0; i < o.length; i++) { const x = nz(), t = i / SR; o[i] = (x - p) * Math.min(1, t * 4 + 0.1) * Math.exp(-t / 0.7); p = x; } return norm(tail(o)); },
  tick: () => { const o = buf(0.08); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = Math.sin(TAU * 2300 * t) * Math.exp(-t / 0.004) + Math.sin(TAU * 820 * t) * 0.5 * Math.exp(-t / 0.009) + nz() * 0.3 * Math.exp(-t / 0.002); } return norm(tail(o, 400)); },
  whoosh: () => { const o = buf(0.7); let l = 0, b = 0; for (let i = 0; i < o.length; i++) { const t = i / o.length, k = 0.03 + 0.22 * Math.sin(Math.PI * t); l += (nz() - l) * k; b += (l - b) * 0.02; o[i] = (l - b) * Math.sin(Math.PI * t) ** 1.5; } return norm(tail(o)); },
  wind: () => { const n = SR * 6, o = new Float32Array(n), x = new Float32Array(n); let l = 0, m = 0; for (let i = 0; i < n * 2; i++) { l += (nz() - l) * 0.045; m += (l - m) * 0.012; x[i % n] = l - m; } const f = 9000; for (let i = 0; i < n; i++) o[i] = i < f ? x[i] * (i / f) ** 0.5 + x[n - f + i] * (1 - i / f) ** 0.5 : x[i]; return norm(o.slice(0, n - f), 0.8); },
  // paper torn off a present: a ragged rip, then the crackle of scraps
  paper: () => {
    const o = buf(1.7), r = rng(77); let h = 0, p = 0, g = 0, gt = 0, l = 0, left = 0;
    for (let i = 0; i < o.length; i++) { const t = i / SR; if (left-- <= 0) { left = 30 + r() * 260; gt = r() ** 2.2; } g += (gt - g) * 0.06; const x = r() * 2 - 1; l += (x - l) * (0.35 + 0.4 * Math.min(1, t * 2.5)); h = 0.86 * (h + l - p); p = l; o[i] = h * g * (Math.min(1, t / 0.02) * Math.exp(-(((t - 0.12) / 0.2) ** 2)) + 0.7 * Math.exp(-(((t - 0.5) / 0.13) ** 2))); }
    for (let k = 0; k < 120; k++) { const st = Math.floor((0.15 + r() ** 1.5 * 1.35) * SR), a = (0.12 + r() ** 3) * (1 - st / o.length), n = 40 + r() * 260, q = 0.25 + r() * 0.6; let z = 0, y = 0; for (let i = 0; i < n && st + i < o.length; i++) { const x = (r() * 2 - 1) * Math.exp((-i / n) * 5); z += (x - z) * q; o[st + i] += a * 1.2 * (z - y); y = z; } }
    return norm(tail(o));
  },
};
const BASE = { box: 79, glock: 91, tok: 67, bass: 40, pluck: 60, strings: 60, choir: 65, reed: 62, flute: 77, timp: 45 };
const SUSTAIN = { strings: [0.16, 0.35], choir: [0.22, 0.45], reed: [0.03, 0.08], flute: [0.05, 0.12] };
//            gain, reverb send, pan
const MIX = { box: [0.3, 0.42, 0], glock: [0.13, 0.5, 0.25], tok: [0.10, 0.25, 0], bass: [0.28, 0.06, 0], pluck: [0.14, 0.2, -0.25], strings: [0.115, 0.45, -0.1], choir: [0.125, 0.6, 0.12], reed: [0.075, 0.2, 0.3], flute: [0.27, 0.5, 0.2], bells: [0.14, 0.2, 0.3], kick: [0.33, 0.05, 0], brush: [0.16, 0.15, -0.15], drum: [0.26, 0.25, 0.1], timp: [0.3, 0.35, -0.1], cym: [0.11, 0.4, 0.1], tick: [0.045, 0.15, 0], whoosh: [0.16, 0.2, 0], paper: [0.2, 0.18, 0], wind: [0.1, 0, 0] };

// ------------------------------------------------------------------ arrangement

const pick = (pc, lo) => lo + mod(pc - lo, 12);
/** Carols that share a metre but should not sound like brothers: a way of playing, and who takes the tune the second time round. */
const STYLE = { przybiezeli: 'pipes', gdy: 'anthem', wsrod: 'vigil', lulajze: 'cradle' }, LEAD = { przybiezeli: ['reed', 0.8], gdy: ['choir', 1.25], wsrod: ['flute', 1], lulajze: ['flute', 1], silent: ['choir', 1.25] };
/** Everything except the tune: [{beat, layer, inst, midi, vel, dur}] sorted by beat. */
export function arrange(song) {
  const ev = [], add = (beat, layer, inst, midi, vel, dur = 1) => ev.push({ beat, layer, inst, midi, vel, dur });
  const { bar, feel, beats } = song, style = STYLE[song.id], lead = LEAD[song.id] ?? ['strings', 0.85], bars = beats / bar, reedy = feel === 'mazur' || feel === 'polonaise';
  for (const c of song.chords) {
    const v = c.pcs.map((pc) => pick(pc, 55)).sort((a, b) => a - b), low = pick(c.bass, 36), fifth = pick(c.pcs[2], 36);
    // strings and choir hold each chord
    v.slice(0, 3).forEach((n, i) => add(c.beat, 3, 'strings', n, 0.8, c.dur)); add(c.beat, 3, 'strings', low + 12, 0.7, c.dur);
    v.slice(0, 3).forEach((n) => add(c.beat, 5, 'choir', n + (n < 60 ? 12 : 0), 0.8, c.dur));
    if (style === 'pipes') { add(c.beat, 3, 'reed', low + 12, 0.42, c.dur); add(c.beat, 3, 'reed', fifth + 12, 0.36, c.dur); }
    for (let b = 0; b < c.dur; b++) {
      const at = c.beat + b, pos = at % bar;
      if (style === 'pipes') {                                            // shepherds on the march: bagpipe drone, skipping lute
        add(at, 1, 'bass', pos % 2 ? fifth : low, pos % 2 ? 0.6 : 0.95); for (const [h, w] of pos % 2 ? [[0, 0.75], [0.5, 0.45]] : [[0.5, 0.6], [0.75, 0.5]]) v.forEach((n) => add(at + h, 2, 'pluck', n, w));
      } else if (style === 'anthem') {                                    // broad and bright: walking bass, full strokes
        add(at, 1, 'bass', [low, v[1] - 12, fifth, v[1] - 12][b % 4], b % 2 ? 0.6 : 0.95); if (pos % 2 === 0) v.forEach((n, i) => add(at + i * 0.04, 2, 'pluck', n + 12, 0.8)); else v.forEach((n) => add(at, 2, 'pluck', n, 0.5));
        add(at, 3, 'strings', v[2] + (b % 2 ? 0 : 12), 0.4, 0.8);
      } else if (style === 'vigil') {                                     // a story told by candlelight
        if (b % 2 === 0) add(at, 1, 'bass', b % 4 ? fifth : low, 0.75, 2); const arp = [low + 12, v[0], v[1], v[2], v[0] + 12, v[2], v[1], v[0]]; for (const h of [0, 0.5]) add(at + h, 2, 'pluck', arp[Math.round((b + h) * 2) % 8], h ? 0.55 : 0.7);
      } else if (style === 'cradle') {                                    // over and back again
        if (b === 0) add(at, 1, 'bass', low, 0.75, c.dur); if (pos > 0) v.forEach((n, i) => add(at + i * 0.05, 2, 'pluck', n, pos === 1 ? 0.6 : 0.42)); else add(at, 2, 'pluck', low + 12, 0.6);
      } else if (feel === 'trot') {
        if (pos % 2 === 0) add(at, 1, 'bass', pos % 4 === 0 || c.dur < bar ? low : fifth, 0.9);
        else v.forEach((n) => add(at, 2, 'pluck', n, 0.75));
        add(at + 0.5, 3, 'pluck', v[(b * 2 + 1) % v.length] + 12, 0.45);
      } else if (feel === 'lullaby') {
        if (b === 0) add(at, 1, 'bass', low, 0.75, c.dur);
        const arp = [low + 12, v[1], v[2], v[0] + 12, v[2], v[1]]; for (const h of [0, 0.5]) add(at + h, 2, 'pluck', arp[Math.round((b + h) * 2) % 6], h ? 0.5 : 0.62);
      } else if (feel === 'mazur' || feel === 'polonaise') {
        if (b === 0) add(at, 1, 'bass', low, 0.95); else if (pos === bar - 1 && feel === 'polonaise') add(at, 1, 'bass', fifth, 0.7);
        if (feel === 'mazur') { if (pos > 0) v.forEach((n) => add(at, 2, 'reed', n, pos === 1 ? 0.95 : 0.7, 0.4)); }
        else for (const [h, w] of pos === 0 ? [[0, 1], [0.5, 0.55], [0.75, 0.55]] : [[0, 0.8], [0.5, 0.6]]) v.forEach((n) => add(at + h, 2, 'pluck', n, w * 0.8));
      } else {                                                            // storm: driving eighths
        add(at, 1, 'bass', low, pos === 0 ? 1 : 0.6); add(at + 0.5, 1, 'bass', low + 12, 0.4);
        add(at, 2, 'pluck', v[b % v.length] + 12, 0.7); add(at + 0.5, 2, 'pluck', v[(b + 1) % v.length] + 12, 0.55);
      }
    }
  }
  for (let b = 0; b < bars; b++) {
    const o = b * bar, last = b === bars - 1, A = (t, inst, vel, layer = 4, midi = 0) => t < bar && add(o + t, layer, inst, midi, vel);
    const root = pick(song.chords.find((c) => o >= c.beat && o < c.beat + c.dur).bass, 40);
    if (style === 'pipes') { for (const [t, v] of [[0, 1], [1, 0.5], [1.5, 0.4], [2, 0.85], [3, 0.55], [3.25, 0.35], [3.5, 0.5]]) A(t, 'drum', v * 0.8); A(0, 'bells', 0.8); A(2, 'bells', 0.6); }
    else if (style === 'anthem') { A(0, 'kick', 0.8); A(2, 'drum', 0.7); A(0, 'bells', 0.7); A(2, 'bells', 0.4); A(0, 'timp', 0.7, 5, root); A(3, 'timp', 0.4, 5, root); if (b % 4 === 0) A(0, 'cym', 0.6, 5); const k = song.chords.find((c) => o >= c.beat && o < c.beat + c.dur).pcs.map((pc) => pick(pc, 72)).sort((x, y) => y - x); for (let t = 0; t < bar; t++) A(t, 'glock', 0.5, 4, k[t % 3]); }
    else if (style === 'vigil') { if (b % 2 === 0) A(0, 'glock', 0.75, 4, root + 12); A(0, 'bells', 0.3); if (b >= bars / 2) { A(0, 'drum', 0.6); A(2, 'drum', 0.4); A(0, 'timp', 0.6, 5, root); A(2, 'bells', 0.4); } }
    else if (feel === 'trot') { for (let t = 0; t < bar; t += 0.5) A(t, 'bells', t % 1 ? 0.5 : t % 2 === 1 ? 1 : 0.8); for (let t = 0; t < bar; t++) A(t, t % 2 ? 'brush' : 'kick', 0.85); if (b % 4 === 3) { A(bar - 0.5, 'brush', 0.6); } }
    if (feel === 'lullaby') { A(0, 'bells', 0.45); A(2, 'bells', 0.25); if (b % 4 === 0) A(0, 'timp', 0.4, 5, root); }
    if (feel === 'mazur') { A(0, 'kick', 1); A(0.5, 'brush', 0.4); A(1, 'drum', 0.95); A(2, 'drum', 0.6); A(2.5, 'brush', 0.35); for (const t of [0, 1, 2, 3]) A(t, 'bells', t === 1 ? 0.9 : 0.5); }
    if (feel === 'polonaise') { for (const [t, v] of [[0, 1], [0.5, 0.5], [0.75, 0.5], [1, 0.8], [1.5, 0.55], [2, 0.8], [2.5, 0.55]]) A(t, 'drum', v); A(0, 'kick', 0.9); A(0, 'timp', 0.8, 5, root); A(2, 'timp', 0.5, 5, root); if (b % 4 === 0) A(0, 'cym', 0.8, 5); }
    if (feel === 'storm') { A(0, 'drum', 1); A(1.5, 'drum', 0.6); A(2, 'drum', 0.7); for (let t = 0; t < bar; t++) A(t, 'bells', t ? 0.5 : 1); A(0, 'timp', 0.9, 5, root); if (b % 4 === 3) for (let t = 0; t < 6; t++) A(t / 2, 'timp', 0.3 + t * 0.09, 5, root); if (b % 8 === 0) A(0, 'cym', 1, 5); }
    if (last && feel !== 'lullaby') A(bar - 1, 'cym', 0.35, 5);
  }
  // the second voice that joins when everything is lit: the nearest chord tone a third or more below
  for (const n of song.notes) {
    const c = song.chords.find((c) => n.beat >= c.beat && n.beat < c.beat + c.dur); if (!c) continue;
    for (let d = 3; d < 10; d++) if (c.pcs.includes(mod(n.midi - d, 12))) { add(n.beat, 5, 'box', n.midi - d, 0.42, n.dur); break; }
    // every other time round the violins take the tune and the chimes run in between
    add(n.beat, 5, 'glock', n.midi + 12, 0.55, n.dur); ev.at(-1).lap = 0; add(n.beat, 5, lead[0], n.midi, lead[1], n.dur); ev.at(-1).lap = 1;
  }
  if (feel !== 'storm') for (const c of song.chords) { const v = c.pcs.map((pc) => pick(pc, 79)).sort((a, b) => a - b), run = [v[0], v[1], v[2], v[1]]; for (let h = 0; h < c.dur * 2; h++) if (h % 2 || feel !== 'lullaby') { add(c.beat + h / 2, 4, 'glock', run[h % 4], h % 2 ? 0.3 : 0.38, 0.5); ev.at(-1).lap = 1; } }
  // whoever rides along whistles a line above the tune: chord tones that climb and come back
  song.chords.forEach((c, i) => {
    const n = [...song.notes].reverse().find((q) => q.beat <= c.beat + 1e-6) ?? song.notes[0]; if (!n) return; let up = n.midi + 3; while (!c.pcs.includes(mod(up, 12))) up++; while (up > 91) up -= 12;
    const next = (x, d) => { do x += d; while (!c.pcs.includes(mod(x, 12))); return x; }, hi = next(up, i % 2 ? -1 : 1);
    if (c.dur < 2) add(c.beat, 6, 'flute', up, 0.7, c.dur * 0.9); else { const h = c.dur / 2; add(c.beat, 6, 'flute', up, 0.8, h * 0.95); if (c.dur >= 4) { add(c.beat + h, 6, 'flute', hi, 0.75, 0.95); add(c.beat + h + 1, 6, 'flute', up, 0.65, h - 1.1); } else add(c.beat + h, 6, 'flute', hi, 0.7, h * 0.9); }
  });
  return ev.map((e) => ({ ...e, beat: mod(e.beat, beats) })).sort((a, b) => a.beat - b.beat);
}

// ------------------------------------------------------------------ engine

export class Orchestra {
  constructor(ctx) {
    this.ctx = ctx; this.buffers = {};
    const master = (this.master = ctx.createGain()); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 2; comp.attack.value = 0.008; comp.release.value = 0.18; comp.knee.value = 12;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08; lim.knee.value = 0;
    const post = ctx.createGain(); post.gain.value = 0.55;   // browsers add make-up gain after a compressor
    const air = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 2800; air.gain.value = 4.5;   // the glitter of the comb
    master.connect(air).connect(comp).connect(post).connect(lim).connect(ctx.destination);
    this.music = ctx.createGain(); this.music.gain.value = 1.15; this.music.connect(master); this.fx = ctx.createGain(); this.fx.connect(master);
    const rv = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, n, ctx.sampleRate), r = rng(3);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (r() * 2 - 1 - l) * (0.75 - 0.6 * t); d[i] = l * Math.exp(-t * 5.2) * Math.min(1, i / 300); } }
    rv.buffer = ir; this.send = ctx.createGain(); this.send.gain.value = 1; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220; const back = ctx.createGain(); back.gain.value = 0.75;
    this.send.connect(hp).connect(rv).connect(back).connect(master);
    this.bus = {};
    for (const k in MIX) { const g = ctx.createGain(); g.gain.value = MIX[k][0]; const p = ctx.createStereoPanner(); p.pan.value = MIX[k][2]; g.connect(p); p.connect(k === 'tick' || k === 'whoosh' || k === 'paper' || k === 'wind' ? this.fx : this.music); if (MIX[k][1]) { const s = ctx.createGain(); s.gain.value = MIX[k][1]; p.connect(s).connect(this.send); } this.bus[k] = g; }
  }
  trim(song) { this.music.gain.value = 1.15 * ({ storm: 0.6, mazur: 0.88, polonaise: 0.88 }[song.feel] ?? 1) * ({ przybiezeli: 0.84, wsrod: 0.82 }[song.id] ?? 1); }
  /** Render the instruments a few at a time, so the page never freezes. */
  async load(onStep) {
    const ks = Object.keys(RECIPES);
    for (let i = 0; i < ks.length; i++) { const d = RECIPES[ks[i]](), b = this.ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); this.buffers[ks[i]] = b; onStep?.((i + 1) / ks.length); await new Promise((r) => setTimeout(r)); }
  }
  play(inst, midi, when, vel = 1, dur = 1, detune = 0) {
    const b = this.buffers[inst]; if (!b) return null;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); when = Math.max(when, c.currentTime);
    s.buffer = b; if (midi && BASE[inst]) s.playbackRate.value = 2 ** ((midi - BASE[inst] + detune) / 12); else if (detune) s.playbackRate.value = 2 ** (detune / 12);
    s.connect(g).connect(this.bus[inst]);
    const env = SUSTAIN[inst];
    if (env) { s.loop = true; const a = Math.min(env[0], dur * 0.4); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel, when + a); g.gain.setValueAtTime(vel, when + Math.max(a, dur * 0.96)); g.gain.linearRampToValueAtTime(0, when + dur + env[1]); s.start(when, (midi * 0.137) % 2); s.stop(when + dur + env[1] + 0.05); }
    else { g.gain.value = vel; s.start(when); }
    return s;
  }
  startWind() { if (this.windSrc) return; const s = (this.windSrc = this.ctx.createBufferSource()); s.buffer = this.buffers.wind; s.loop = true; this.windF = this.ctx.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.Q.value = 0.8; this.windF.frequency.value = 500; this.windG = this.ctx.createGain(); this.windG.gain.value = 0; s.connect(this.windF).connect(this.windG).connect(this.bus.wind); s.start(); }
  setWind(amt, bright) { if (!this.windSrc) return; const t = this.ctx.currentTime; this.windG.gain.setTargetAtTime(amt, t, 0.25); this.windF.frequency.setTargetAtTime(350 + bright * 1100, t, 0.25); }
}

/** Musical time. Runs from the audio clock when there is one, and from the wall clock before the first tap. */
export class Transport {
  constructor() { this.song = null; this.beat0 = 0; this.t0 = performance.now() / 1000; this.rate = 1; this.orch = null; this.queue = []; this.level = 0; this.isLit = () => true; this.onNote = () => {}; this.onBeat = () => {}; this.manual = false; this.ghost = 1; }
  now() { return this.orch ? this.orch.ctx.currentTime : performance.now() / 1000; }
  get bps() { return ((this.song?.bpm ?? 120) / 60) * this.rate; }
  /** absolute beat, never wrapped */
  beatAt(t = this.now()) { return this.manual ? this.beat0 : this.beat0 + (t - this.t0) * this.bps; }
  setSong(song, beat = 0) { this.song = song; this.events = arrange(song); this.orch?.trim(song); this.jump(beat); }
  /** Swap the notes under a running comb. */
  reSong(song) { this.song = song; this.events = arrange(song); }
  jump(beat) { this.beat0 = beat; this.t0 = this.now(); this.done = beat - 1e-4; this.queue.length = 0; }
  setRate(r) { const b = this.beatAt(); this.beat0 = b; this.t0 = this.now(); this.rate = r; }
  attach(orch) { const b = this.beatAt(); this.orch = orch; if (this.song) orch.trim(this.song); this.beat0 = b; this.t0 = this.now(); this.done = b; }
  setManual(on) { const b = this.beatAt(); this.manual = on; this.beat0 = b; this.t0 = this.now(); this.done = b; this.queue.length = 0; }
  crank(d) { this.beat0 += d; }
  /** Out of sight the timers are lazy: write the notes down well ahead, but never past `end`. Coming back, the lead melts away. */
  hide(on, end) { this.away = on; if (on) { this.ahead = 1.3; this.end = end; } }
  ahead = 0.13;
  tick() {
    if (!this.song) return;
    const now = this.now(), N = this.song.beats, vis = this.beatAt(now);
    if (!this.away) this.ahead = Math.max(0.13, this.ahead - Math.max(0, now - (this.was ?? now)) * 0.9); this.was = now;
    const to = this.manual ? this.beat0 : Math.min(vis + this.ahead * this.bps, this.away ? this.end ?? Infinity : Infinity);
    if (to < this.done) this.done = to;                    // wound backwards by hand
    if (to - this.done > 4) this.done = to - 0.05;         // woke up from a pause: skip, do not machine-gun
    const each = (arr, fn) => { const a = this.done, L0 = Math.floor(a / N), L1 = Math.floor(to / N); for (let l = L0; l <= L1; l++) for (const e of arr) { const b = l * N + e.beat; if (b >= a && b < to && (e.lap === undefined || e.lap === mod(l, 2))) fn(e, b); } };
    const when = (b) => (this.manual ? now : this.t0 + (b - this.beat0) / this.bps);
    const o = this.orch, spb = 1 / this.bps;
    each(this.song.notes, (n, b) => { const lit = this.isLit(n); if (o) { if (lit) o.play('box', n.midi, when(b), 0.72 + (n.beat % this.song.bar === 0 ? 0.22 : 0), n.dur * spb); else if (this.ghost) o.play('tok', n.midi, when(b), 0.55 * this.ghost); } this.queue.push({ beat: b, note: n, lit }); });
    if (o) each(this.events, (e, b) => { if (e.layer === 6 ? !this.guest : e.layer > this.level) return; if (this.manual && e.layer > 2) return; o.play(e.inst, e.midi, when(b), e.vel * (e.inst === 'box' ? 0.8 : 1), Math.max(0.08, e.dur * spb)); });
    if (o && !this.manual) for (let b = Math.ceil(this.done); b < to; b++) o.play('tick', 0, when(b), b % this.song.bar === 0 ? 0.9 : 0.5);
    this.done = Math.max(this.done, to);
    while (this.queue.length && this.queue[0].beat <= vis + 1e-6) { const q = this.queue.shift(); this.onNote(q.note, q.lit); }
    const ib = Math.floor(vis); if (ib !== this._ib) { this._ib = ib; this.onBeat(ib); }
  }
}
export { hz, clamp };
