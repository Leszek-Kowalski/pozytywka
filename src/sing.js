// Sing, hum or whistle to a planet, at any speed and in any key, and every note becomes a house.
// Nothing is recorded: the microphone is only listened to, pitch by pitch, on this device.
import { stepToMidi, MOODS } from './songs.js';
import { clamp } from './util.js';

const LO = 75, HI = 1900;
/** How high is this moment? YIN with a parabolic touch-up. Returns [midi, 0..1 certainty] or null. */
export function pitch(x, sr) {
  const n = x.length, w = n >> 1, maxL = Math.min(w - 2, Math.floor(sr / LO)), minL = Math.max(2, Math.floor(sr / HI)); let e = 0; for (let i = 0; i < n; i++) e += x[i] * x[i]; const rms = Math.sqrt(e / n); if (!(rms > 0.004)) return { rms, midi: 0, sure: 0 };
  let sum = 0, best = 0, low = 9; const d = pitch.d ??= new Float32Array(4096);
  d[0] = 1; for (let l = 1; l <= maxL; l++) { let s = 0; for (let i = 0; i < w; i += 2) { const q = x[i] - x[i + l]; s += q * q; } sum += s; d[l] = sum ? (s * l) / sum : 1; }
  for (let l = minL; l < maxL; l++) if (d[l] < 0.16 && d[l] <= d[l + 1]) { best = l; low = d[l]; break; } if (!best) { for (let l = minL; l < maxL; l++) if (d[l] < low) { low = d[l]; best = l; } if (low > 0.32) return { rms, midi: 0, sure: 0 }; }
  const a = d[best - 1], b = d[best], c = d[best + 1], q = a + c - 2 * b, at = best + (q ? clamp((a - c) / (2 * q), -0.5, 0.5) : 0); return { rms, midi: 69 + 12 * Math.log2(sr / at / 440), sure: 1 - low };
}

/** Cut a line of moments {t, midi, rms} into notes {t, end, midi}. A new note starts after a gap, a dip in loudness, or a step in pitch that lasts. */
export function cut(fr, bps) {
  const S = (ms) => (ms / 1000) * bps, out = []; let cur = null, off = null; const med = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];
  const end = () => { if (cur && cur.end - cur.t >= S(85)) out.push({ t: cur.t, end: cur.end, midi: med(cur.p.slice(Math.min(3, cur.p.length >> 2))) }); cur = null; off = null; };
  for (const f of fr) {
    if (!f.midi) { if (cur && f.t - cur.end > S(55)) end(); continue; }
    if (cur && f.t - cur.end > S(70)) end();
    if (cur) {
      if (f.rms < cur.loud * 0.42) cur.dip = true; else if (cur.dip && f.rms > cur.loud * 0.62) { end(); }   // the same pitch sung again: "la-la"
    }
    if (cur) {
      const m = med(cur.p.slice(-9)); if (Math.abs(f.midi - m) > 0.8) { off ??= { t: f.t, p: [], r: f.rms }; if (off.p.length && Math.abs(f.midi - off.p.at(-1)) > 0.8) off = { t: f.t, p: [], r: f.rms }; off.p.push(f.midi); if (f.t - off.t > S(65)) { const o = off; cur.end = o.t; end(); cur = { t: o.t, end: f.t, p: o.p, loud: Math.max(o.r, f.rms) }; } else cur.end = f.t; continue; }
      off = null; cur.p.push(f.midi); cur.end = f.t; cur.loud = Math.max(cur.loud * 0.995, f.rms);
    } else cur = { t: f.t, end: f.t, p: [f.midi], loud: f.rms };
  }
  end(); return out;
}

/** Find the singer's own beat. `notes` in seconds. Gives every note a column (half a beat each) and returns the length of one column in seconds. */
export function grid(notes) {
  const n = notes.length; if (n < 2) { notes.forEach((q) => (q.c = 0)); return 0.27; }
  const walk = (T0, put) => { let T = T0, c = 0, at = notes[0].t, e = 0, w = 0; if (put) notes[0].c = 0;
    for (let i = 1; i < n; i++) { const d = (notes[i].t - at) / T, k = Math.max(1, Math.round(d)), off = d - k; e += Math.min(1, Math.abs(off) / Math.min(1.6, Math.sqrt(k))); w++; c += k; at += k * T + off * T * 0.4; if (k <= 8) T = clamp(T * (1 + (off / k) * 0.12), T0 * 0.88, T0 * 1.12); if (put) notes[i].c = c; } return e / w; };
  let best = 9, T = 0.27; for (let q = 0.145; q <= 0.5; q *= 1.012) { const e = walk(q) + 0.03 * Math.log2(q / 0.3) ** 2; if (e < best) { best = e; T = q; } } walk(T, true); return T;
}

// How much each degree of a key is heard in ordinary tunes (Temperley's version of the Krumhansl profiles).
const MAJOR = [5, 2, 3.5, 2, 4.5, 4, 2, 4.5, 2, 3.5, 1.5, 4], MINOR = [5, 2, 3.5, 4.5, 2, 4, 2, 4.5, 3.5, 2, 1.5, 4];
/** Which key is this sung in, and which mood suits it? Returns {tonic (with the singer's own tuning), mood}. `now` is the mood already chosen; it wins when it is nearly as good. */
export function keyOf(notes, now = 'bright') {
  const pc = (m) => ((Math.round(m) % 12) + 12) % 12, len = (n) => Math.min(1.2, n.end - n.t) + 0.1, K = { out: 2, rare: 0.06, end: 0.1, start: 0.05, now: 0.04 };
  let sx = 0, cx = 0; for (const n of notes) { const a = n.midi * Math.PI * 2; sx += Math.sin(a) * len(n); cx += Math.cos(a) * len(n); } const off = Math.atan2(sx, cx) / (Math.PI * 2);
  const h = Array(12).fill(0); let all = 0; for (const n of notes) { h[pc(n.midi - off)] += len(n); all += len(n); } const mean = all / 12, first = pc(notes[0].midi - off), last = pc(notes.at(-1).midi - off);
  const like = (p, k) => { const mp = p.reduce((a, b) => a + b) / 12; let a = 0, b = 0, c = 0; for (let i = 0; i < 12; i++) { const u = h[(i + k) % 12] - mean, v = p[i] - mp; a += u * v; b += u * u; c += v * v; } return a / (Math.sqrt(b * c) || 1); };
  let best = -9, out; for (const mood in MOODS) { const { minor, scale } = MOODS[mood], rest = (d) => ({ 0: 1, 7: 0.5, [minor ? 3 : 4]: 0.5 })[(d + 12) % 12] ?? 0; for (let k = 0; k < 12; k++) {
    let odd = 0; for (let i = 0; i < 12; i++) if (!scale.includes(i)) odd += h[(i + k) % 12]; const e = like(minor ? MINOR : MAJOR, k) - (odd / all) * K.out - (mood === 'folk' || mood === 'dusky' ? K.rare : 0) + rest(last - k) * K.end + rest(first - k) * K.start + (mood === now ? K.now : 0);
    if (e > best) { best = e; out = { tonic: k + off, mood }; } } }
  return out;
}

/** Bring the tune home: its own key note lands on the planet's. Notes need a column `c`. Returns cells [column, step]. */
export function fit(notes, { cols, mood, min = -1, max = 13 }, key = keyOf(notes, mood)) {
  if (!notes.length) return []; const steps = []; for (let s = min; s <= max; s++) steps.push([s, stepToMidi(s, mood)]);
  const len = (n) => Math.min(1, n.end - n.t), near = (m) => { let b = steps[0], d = 99; for (const s of steps) { const q = Math.abs(s[1] - m); if (q < d) { d = q; b = s; } } return [b[0], d]; };
  const cost = (T) => { let e = 0, w = 0, mid = 0, out = 0; for (const n of notes) { const [s, d] = near(n.midi + T), l = 0.15 + len(n); if (d > 1.2) out++; e += l * Math.min(3, d) ** 2; mid += s * l; w += l; } return [e / w + 0.0025 * Math.abs(mid / w - 6) ** 2, out]; };
  const T0 = MOODS[mood].tonic - key.tonic; let T = T0, best = 1e9, out = 0; for (let o = -72; o <= 72; o += 12) { const [e, x] = cost(T0 + o); if (e < best) { best = e; T = T0 + o; out = x; } }
  if (out) for (let q = T - 12; q <= T + 12; q += 0.2) { const [e] = cost(q); if (e < best) { best = e; T = q; } }   // too wide for the staff in its own key: the notes matter more than the key
  const by = new Map(); for (const n of notes) { if (n.c >= cols) continue; const was = by.get(n.c); if (!was || len(n) > len(was)) by.set(n.c, n); }
  return [...by].map(([c, n]) => { let m = n.midi + T; while (m > steps.at(-1)[1] + 1) m -= 12; while (m < steps[0][1] - 1) m += 12; return [c, near(m)[0]]; }).sort((a, b) => a[0] - b[0]);
}

/** Listens through the microphone until stop(). `each` hears every moment. */
export async function listen(ctx, each) {
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }), src = ctx.createMediaStreamSource(mic), an = ctx.createAnalyser(), hp = ctx.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 70; an.fftSize = 2048; src.connect(hp).connect(an); const x = new Float32Array(2048), id = setInterval(() => { an.getFloatTimeDomainData(x); each(pitch(x, ctx.sampleRate), ctx.currentTime - 1024 / ctx.sampleRate); }, 12);
  return () => { clearInterval(id); src.disconnect(); hp.disconnect(); mic.getTracks().forEach((k) => k.stop()); };
}
