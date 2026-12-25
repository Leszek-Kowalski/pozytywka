import { Orchestra, arrange } from './audio.js';

export const SR = 44100;
/** Play a planet into memory: the box alone, the band joining bar by bar, one full verse, then the spring runs down. */
export async function perform(song, { buffers, guest = false }) {
  const spb = 60 / song.bpm, N = song.beats, bar = song.bar, at0 = 0.6, tail = Math.min(N, bar * 2), coda = song.notes.filter((n) => n.beat >= N - tail);
  // the spring runs down: every beat of the coda is a little longer than the one before
  const slow = (b) => spb * (b * 1.15 + (b * b) / tail * 0.75), end = at0 + 2 * N * spb + 0.35 * bar * spb, len = end + slow(tail) + 4;
  const ctx = new OfflineAudioContext(2, Math.ceil(len * SR), SR), o = new Orchestra(ctx); o.buffers = buffers; o.trim(song);
  const todo = [], put = (inst, midi, t, vel, dur) => todo.push([inst, midi, t, vel, dur]);
  const box = (n, t, v = 1) => put('box', n.midi, t, (0.72 + (n.beat % bar === 0 ? 0.22 : 0)) * v, n.dur * spb);
  for (let l = 0; l < 2; l++) {
    const t = at0 + l * N * spb; for (const n of song.notes) box(n, t + n.beat * spb);
    for (const e of arrange(song)) {
      if (e.lap !== undefined && e.lap !== l) continue; if (e.layer === 6 ? !(guest && l) : l === 0 && e.layer > Math.floor((e.beat / N) * 5)) continue;
      put(e.inst, e.midi, t + e.beat * spb, e.vel * (e.inst === 'box' ? 0.8 : 1), Math.max(0.08, e.dur * spb));
    }
  }
  const last = song.chords.at(-1); put('bass', 36 + ((last.bass % 12) + 12) % 12, at0 + 2 * N * spb, 0.8, bar * spb); put('bells', 0, at0 + 2 * N * spb, 0.7);
  for (const n of coda) box(n, end + slow(n.beat - (N - tail)), 0.95);
  for (let b = 0; b < tail; b++) put('tick', 0, end + slow(b), 0.8);
  // Hand the notes over a second at a time: some browsers crawl when thousands of players wait in line from the start.
  todo.sort((a, b) => a[2] - b[2]); let k = 0; const STEP = 1, feed = (to) => { while (k < todo.length && todo[k][2] < to) o.play(...todo[k++]); }; feed(STEP * 2);
  for (let t = STEP; t < len - 0.1; t += STEP) ctx.suspend(t).then(() => { feed(t + STEP * 2); ctx.resume(); });
  const out = await ctx.startRendering(); let peak = 0; for (let c = 0; c < 2; c++) for (const x of out.getChannelData(c)) peak = Math.max(peak, Math.abs(x));
  const g = Math.min(1.35, 0.85 / Math.max(peak, 1e-3)), fade = SR * 1.5; for (let c = 0; c < 2; c++) { const d = out.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= g * Math.min(1, (d.length - i) / fade); }
  return out;
}

/** The smallest honest .m4a: one sound track, one chunk. */
function m4a(parts, asc, total) {
  const u32 = (x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255], u16 = (x) => [(x >> 8) & 255, x & 255], str = (x) => [...x].map((c) => c.charCodeAt(0)), z = (n) => new Array(n).fill(0);
  const box = (name, ...kids) => { const b = kids.flat(); return [...u32(b.length + 8), ...str(name), ...b]; }, full = (name, ...kids) => box(name, z(4), ...kids);
  const desc = (tag, ...kids) => { const b = kids.flat(); return [tag, 0x80, 0x80, 0x80, b.length, ...b]; }, unity = [...u32(0x10000), ...z(12), ...u32(0x10000), ...z(12), ...u32(0x40000000)];
  const ftyp = box('ftyp', str('M4A '), u32(0), str('M4A mp42isom')), bytes = parts.reduce((a, p) => a + p.length, 0), n = parts.length;
  const esds = full('esds', desc(3, [0, 1, 0], desc(4, [0x40, 0x15, 0, 0, 0], u32(192000), u32(160000), desc(5, [...asc])), desc(6, [2])));
  const mp4a = box('mp4a', z(6), u16(1), z(8), u16(2), u16(16), z(4), u32(SR * 65536), esds);
  const stbl = box('stbl', full('stsd', u32(1), mp4a), full('stts', u32(1), u32(n), u32(1024)), full('stsc', u32(1), u32(1), u32(n), u32(1)), full('stsz', u32(0), u32(n), parts.flatMap((p) => u32(p.length))), full('stco', u32(1), u32(ftyp.length + 8)));
  const minf = box('minf', full('smhd', z(4)), box('dinf', full('dref', u32(1), box('url ', [0, 0, 0, 1]))), stbl);
  const mdia = box('mdia', full('mdhd', z(8), u32(SR), u32(n * 1024), u16(0x55c4), z(2)), full('hdlr', z(4), str('soun'), z(12), str('Sound'), z(1)), minf), dur = Math.min(total, n * 1024);
  const moov = box('moov', full('mvhd', z(8), u32(SR), u32(dur), u32(0x10000), u16(0x100), z(10), unity, z(24), u32(2)), box('trak', box('tkhd', [0, 0, 0, 7], z(8), u32(1), z(4), u32(dur), z(8), z(4), u16(0x100), z(2), unity, z(8)), mdia));
  return new Blob([new Uint8Array(ftyp), new Uint8Array([...u32(bytes + 8), ...str('mdat')]), ...parts, new Uint8Array(moov)], { type: 'audio/mp4' });
}
export async function aacParts(buf) {
  const cfg = { codec: 'mp4a.40.2', sampleRate: SR, numberOfChannels: 2, bitrate: 160000 };
  if (!window.AudioEncoder || !(await AudioEncoder.isConfigSupported(cfg)).supported) return null;
  const parts = []; let bad = null; const enc = new AudioEncoder({ output: (c) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); parts.push(u); }, error: (e) => (bad = e) }); enc.configure(cfg);
  const L = buf.getChannelData(0), R = buf.getChannelData(1), F = 1024 * 32;
  for (let i = 0; i < L.length; i += F) { const n = Math.min(F, L.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n)); d.set(R.subarray(i, i + n), n); const a = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / SR) * 1e6), data: d }); enc.encode(a); a.close(); }
  await enc.flush(); enc.close();
  if (bad || Math.abs(parts.length * 1024 - L.length) > 8192) return null;   // anything odd: fall back to a plain wav
  return parts;   // AAC-LC, 44.1 kHz, stereo
}
async function aac(buf) { const parts = await aacParts(buf); return parts && m4a(parts, [0x12, 0x10], buf.length); }   // browsers wrap their own description in different ways
export const fileName = (title) => (title || '').replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 60) || 'Pozytywka';

function wav(buf) {
  const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, v = new DataView(new ArrayBuffer(44 + n * 4)), s = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
  return new Blob([v], { type: 'audio/wav' });
}

/** The music of a planet as a sound file, with a name that is safe on any disk. */
export async function musicFile(song, title, opt) {
  const buf = await perform(song, opt); let b = null; try { b = await aac(buf); } catch { b = null; } const ext = b ? 'm4a' : 'wav'; b ??= wav(buf);
  return new File([b], fileName(title) + '.' + ext, { type: b.type });
}
export function download(file) { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
