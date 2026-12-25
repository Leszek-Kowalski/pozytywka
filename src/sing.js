// Sing, hum or whistle to an empty planet while the comb goes round once, and every note becomes a house.
// Nothing is recorded: the microphone is only listened to, pitch by pitch, on this device.
import { stepToMidi } from './songs.js';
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

/** Cut a line of moments {t (in beats), midi, rms} into notes {t, end, midi}. A new note starts after a gap, a dip in loudness, or a step in pitch that lasts. */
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

/** Fit the notes to the planet: any key and a slightly late voice are fine. Returns cells [column, step]. */
export function fit(notes, { cols, mood, bps, min = -1, max = 13 }) {
  if (!notes.length) return []; const steps = []; for (let s = min; s <= max; s++) steps.push([s, stepToMidi(s, mood)]);
  const len = (n) => Math.min(2, n.end - n.t), near = (m) => { let b = steps[0], d = 99; for (const s of steps) { const q = Math.abs(s[1] - m); if (q < d) { d = q; b = s; } } return [b[0], d]; };
  let key = 0, best = 1e9; for (let T = -40; T <= 40; T += 0.2) { let e = 0, w = 0, mid = 0; for (const n of notes) { const [s, d] = near(n.midi + T), l = 0.3 + len(n); e += l * Math.min(3, d) ** 2; mid += s * l; w += l; } e = e / w + 0.0025 * Math.abs(mid / w - 6) ** 2; if (e < best) { best = e; key = T; } }
  let late = 0; best = 1e9; const reach = Math.min(0.13, 0.42 / bps / 2); for (let s = 0.06 - reach; s <= 0.06 + reach; s += 0.01) { const o = s * bps; let e = Math.abs(s - 0.06) * 0.3;   // never so far that a late tune could pass for an early one
    for (const n of notes) { const q = (n.t - o) * 2; e += Math.abs(q - Math.round(q)) / notes.length; } if (e < best) { best = e; late = o; } }
  const by = new Map(); for (const n of notes) { const c = Math.round((n.t - late) * 2); if (c < 0 || c >= cols) continue; const was = by.get(c); if (!was || len(n) > len(was)) by.set(c, n); }
  return [...by].map(([c, n]) => [c, near(n.midi + key)[0]]).sort((a, b) => a[0] - b[0]);
}

/** Listens through the microphone until stop(). `each` hears every moment. */
export async function listen(ctx, each) {
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }), src = ctx.createMediaStreamSource(mic), an = ctx.createAnalyser(), hp = ctx.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 70; an.fftSize = 2048; src.connect(hp).connect(an); const x = new Float32Array(2048), id = setInterval(() => { an.getFloatTimeDomainData(x); each(pitch(x, ctx.sampleRate), ctx.currentTime - 1024 / ctx.sampleRate); }, 12);
  return () => { clearInterval(id); src.disconnect(); hp.disconnect(); mic.getTracks().forEach((k) => k.stop()); };
}
