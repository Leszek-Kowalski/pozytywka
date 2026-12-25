// A short film of a planet, to send as a card. Every picture is drawn at its exact moment, so a slow machine only takes longer.
import { Orchestra, arrange } from './audio.js';
import { SR, aacParts, fileName } from './record.js';
import { BIOME } from './planet.js';
import { clamp, smooth } from './util.js';
import { t } from './i18n.js';

const W = 864, H = 1080, FPS = 30, LEAD = 2.7, OPEN = 1.5, TAIL = 5.2, RATE = 2.9e6;
const VIDEO = { codec: 'avc1.640028', width: W, height: H, framerate: FPS, bitrate: RATE, avc: { format: 'avc' } };
let ok;
/** Can this browser write films? Asked once. */
export const canFilm = () => (ok ??= (async () => { try { return !!(window.VideoEncoder && window.AudioEncoder && (await VideoEncoder.isConfigSupported(VIDEO)).supported && (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: SR, numberOfChannels: 2, bitrate: 160000 })).supported); } catch { return false; } })());

/** How much of the tune fits: all of it, or as many whole phrases as half a minute holds. */
export function reel(song) { const spb = 60 / song.bpm, N = song.beats, ph = song.bar * 4; const beats = N * spb <= 38 ? N * Math.max(1, Math.floor(20 / (N * spb))) : Math.max(ph, Math.floor(33 / spb / ph) * ph); return { beats, spb, secs: LEAD + beats * spb + TAIL }; }
const level = (b, L) => clamp(Math.floor((b / L) * 6.5), 0, 5);

async function sound(song, { buffers, guest }) {
  const { beats, spb, secs } = reel(song), N = song.beats, at0 = LEAD - 0.046, ctx = new OfflineAudioContext(2, Math.ceil(secs * SR), SR), o = new Orchestra(ctx); o.buffers = buffers; o.trim(song); const todo = [];
  for (let l = 0; l * N < beats; l++) {
    for (const n of song.notes) { const b = l * N + n.beat; if (b < beats) todo.push(['box', n.midi, at0 + b * spb, 0.72 + (n.beat % song.bar === 0 ? 0.22 : 0), n.dur * spb]); }
    for (const e of arrange(song)) { const b = l * N + e.beat; if (b >= beats || (e.lap !== undefined && e.lap !== l % 2) || (e.layer === 6 ? !guest || b < beats * 0.6 : e.layer > level(b, beats))) continue; todo.push([e.inst, e.midi, at0 + b * spb, e.vel * (e.inst === 'box' ? 0.8 : 1), Math.max(0.08, e.dur * spb)]); }
  }
  // the last chord: the box sings it once more, very slowly
  const c = song.chords[0], end = at0 + beats * spb, r = 36 + ((c.bass % 12) + 12) % 12; todo.push(['bass', r, end, 0.85, 2.4], ['bells', 0, end, 0.8], ['timp', r, end, 0.5, 1]);
  [...new Set(c.notes ?? [r + 24, r + 28, r + 31])].slice(0, 4).forEach((m, i) => todo.push(['box', 72 + (((m % 12) + 12) % 12), end + i * 0.16, 0.8, 1]));
  todo.push(['paper', 0, OPEN, 1, 1], ['paper', 0, OPEN + 0.23, 0.6, 1, 4], ['whoosh', 0, OPEN + 0.05, 0.8, 1, 2]);
  todo.sort((a, b) => a[2] - b[2]); let k = 0; const feed = (to) => { while (k < todo.length && todo[k][2] < to) o.play(...todo[k++]); }; feed(2);
  for (let t = 1; t < secs - 0.1; t++) ctx.suspend(t).then(() => { feed(t + 2); ctx.resume(); });
  const out = await ctx.startRendering(); let peak = 1e-3; for (let q = 0; q < 2; q++) for (const x of out.getChannelData(q)) peak = Math.max(peak, Math.abs(x));
  const g = Math.min(1.35, 0.85 / peak), fade = SR * 1.6; for (let q = 0; q < 2; q++) { const d = out.getChannelData(q); for (let i = 0; i < d.length; i++) d[i] *= g * Math.min(1, (d.length - i) / fade); } return out;
}

/** Title and wish in the lower part of the picture. */
function words(x, a, name, msg, lines) {
  if (a <= 0) return; x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.shadowColor = 'rgba(5,8,30,.75)'; x.shadowBlur = 22; x.fillStyle = '#fff4dc';
  let s = 78; do { x.font = `700 ${s}px Bona, Georgia, serif`; s -= 3; } while (x.measureText(name).width > W - 100 && s > 30); const y = H - 76 - lines.length * 42; x.fillText(name, W / 2, y); x.font = 'italic 400 33px Bona, Georgia, serif'; lines.forEach((l, i) => x.fillText(l, W / 2, y + 50 + i * 42)); x.restore();
}
const fold = (x, text, max) => { x.font = 'italic 400 33px Bona, Georgia, serif'; const out = []; for (const p of text.split('\n')) { let l = ''; for (const w of p.split(/\s+/)) { const q = l ? `${l} ${w}` : w; if (l && x.measureText(q).width > max) { out.push(l); l = w; } else l = q; } if (l) out.push(l); } return out.slice(0, 5); };

/** `view` is the canvas the film is drawn on, `tell(0..1)` hears how far it is, `stop()` says whether to give up. */
export async function film(G, song, { name, msg, view, tell, stop }) {
  await Promise.all([document.fonts.load('700 80px Bona', name || 'A'), document.fonts.load('italic 400 33px Bona', msg || 'A')]).catch(() => {});
  const { beats, spb, secs } = reel(song), { tr, stage, planet: P } = G, x = view.getContext('2d', { alpha: false }); view.width = W; view.height = H; const lines = fold(x, msg || '', W - 130);
  const music = sound(song, { buffers: tr.orch.buffers, guest: !!tr.guest }); music.catch(() => {});
  const pics = []; let avcc = null, bad = null; const enc = new VideoEncoder({ output: (c, m) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); pics.push({ u, key: c.type === 'key' }); if (m?.decoderConfig?.description) { const d = m.decoderConfig.description; avcc = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)); } }, error: (e) => (bad = e) }); enc.configure(VIDEO);
  const G0 = Object.fromEntries(['mode', 'concert', 'viewOff', 'vo', 'zoom', 'lat', 'joyWant', 'cineWant', 'cine', 'orbit', 'orbitWant', 'freeze', 'lonCam', 'paused', 'aurora', 'boom', 'shown', 'close'].map((k) => [k, G[k]])), T0 = Object.fromEntries(['orch', 'rate', 'level', 'isLit', 'ghost', 'manual'].map((k) => [k, tr[k]])), Q0 = { quality: stage.quality, scale: stage.scale }, b0 = tr.beatAt(), fade = stage.mEnd.uniforms.fade, grid = P.groundMat.uniforms.uGrid, g0 = grid.value;
  let clock = 0, sent = 0, lap = performance.now(), size = 1, pace = 0;
  try {
    Object.assign(G, { filming: true, freeze: true, mode: 'home', concert: true, paused: false, viewOff: [0, -0.055], vo: [0, -0.055], zoom: 0.98, joyWant: 0, aurora: 0, cineWant: 0, cine: 0, orbit: 1, orbitWant: 1, boom: 0, shown: false, close: false }); const lat = song.biome === 'stol' ? 0.6 : 0.27; G.lat = lat;
    stage.dim = [W, H]; stage.quality = 2; stage.scale = 1; stage.resize(); grid.value = Math.min(g0, 1); P.houses.forEach((h) => { h.target = h.lit = 0; h.pulse = 0; });
    tr.orch = null; tr.now = () => clock; tr.manual = false; tr.isLit = () => true; tr.rate = 1; tr.ghost = 0; tr.level = 0; tr.jump(-LEAD / spb); const n = Math.round(secs * FPS); G.uJoy(0); G.parcel.wrap(P, { name: song.custom ? song.name : song.id, msg: song.custom ? song.msg : '', biome: song.biome });
    for (let i = 0; i < n; i++) {
      if (stop() || bad) break; clock = tr.t0 + i / FPS; const s = i / FPS, b = (s - LEAD) / spb, u = b / beats, over = s - (LEAD + beats * spb);
      if (G.parcel.on && !G.parcel.going && s >= OPEN) { G.parcel.open(stage.camera.position, true); G.globe.shake(P.R, 1); }
      tr.level = level(b, beats); G.joyWant = clamp(u * 1.15); G.cineWant = u > 0.24 && u < 0.74 ? 1 : 0; G.viewOff = [0, -0.055 + 0.185 * smooth(0.25, 1, G.cine ?? 0)]; G.lat = lat + 0.07 * Math.sin(s * 0.21);
      if (over >= 0) { if (over < 1 / FPS) { P.houses.forEach((h) => { h.target = 1; h.pulse = 1; }); P.wave(stage.camera.position.clone().normalize(), '#ffd98a'); } tr.isLit = () => false; if (over < 3.4 && i % 9 === 0) G.rocket(0); }
      fade.value = Math.max(1 - smooth(0, 1.1, s), smooth(secs - 1, secs - 0.1, s)); G.frame(1 / FPS); x.drawImage(stage.renderer.domElement, 0, 0, W, H);
      const a = Math.max(smooth(0.5, 1.4, s) * (1 - smooth(4.6, 5.6, s)), smooth(0.5, 1.6, over)) * (1 - smooth(secs - 1, secs - 0.15, s)); if (a > 0) { const g = x.createLinearGradient(0, H * 0.62, 0, H); g.addColorStop(0, 'rgba(8,12,40,0)'); g.addColorStop(1, `rgba(8,12,40,${0.62 * a})`); x.fillStyle = g; x.fillRect(0, H * 0.62, W, H * 0.38); } words(x, a, name, msg, lines);
      const f = new VideoFrame(view, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: i % (FPS * 2) === 0 }); f.close(); sent++;
      if (i % 20 === 19) {   // a slow phone draws the scene smaller, so that nobody waits for minutes; the film keeps its size
        const now = performance.now(), ms = (now - lap) / 20; lap = now; pace = pace ? pace * 0.6 + ms * 0.4 : ms;
        if (ms > 55 && size > 0.5) { size = Math.max(0.5, size * Math.max(0.7, Math.sqrt(45 / ms))); stage.quality = Math.min(stage.quality, size < 0.7 ? 0 : 1); stage.dim = [Math.round(W * size), Math.round(H * size)]; stage.resize(); pace = 0; }
      }
      if (i % 3 === 0) { tell(i / n, pace && i > 40 ? ((n - i) * pace) / 1000 : 0); await new Promise((r) => setTimeout(r)); } while (enc.encodeQueueSize > 8 && !bad) await new Promise((r) => setTimeout(r, 4));
    }
    if (!stop() && !bad) await enc.flush();
  } finally {
    G.parcel.off(); if (enc.state !== 'closed') enc.close(); delete tr.now; Object.assign(tr, T0); Object.assign(stage, Q0); stage.dim = null; stage.resize(); fade.value = 0; grid.value = g0; Object.assign(G, G0); G.filming = false; tr.jump(b0); P.houses.forEach((h) => { h.target = 1; });
  }
  if (stop()) return null; if (bad || !avcc || pics.length !== sent) throw bad ?? new Error('the film came out short');
  const parts = await aacParts(await music); if (!parts) throw new Error('no sound'); tell(1);
  return new File([mp4(pics, avcc, parts)], `${fileName(name)}.mp4`, { type: 'video/mp4' });
}

const el = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
/** The little cinema: it shows the film while it is being made, then hands it over. `after` runs when it closes. */
export function cinema(G, song, { name, msg = '', music, after }) {
  if (song.daily) msg = msg.split('. ')[0];   // the date, without the word about tomorrow
  if (G.ui.busy || G.cinema) return; G.cinema = true; G.ui.root.inert = true; let file = null, over = false;
  const e = el(`<section id="cinema" role="dialog" aria-modal="true" aria-labelledby="f-h"><div class="card"><h2 id="f-h"></h2><canvas width="${W}" height="${H}"></canvas><p class="small" aria-live="polite"></p><div class="row"><button class="btn main" id="f-go" hidden></button><button class="link" id="f-ms" hidden></button><button class="link" id="f-x"></button></div></div></section>`), $ = (q) => e.querySelector(q), p = $('p'), go = $('#f-go'), ms = $('#f-ms'), back = document.activeElement;
  e.style.setProperty('--night', BIOME[song.biome].top); $('h2').textContent = t('filmT'); p.textContent = t('filming'); $('#f-x').textContent = t('filmStop'); ms.textContent = t('music'); document.body.append(e); $('#f-x').focus({ preventScroll: true });
  const close = () => { if (over) return; over = true; lock?.release().catch(() => {}); removeEventListener('keydown', key, true); $('video')?.pause(); if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); const end = () => { e.remove(); G.cinema = false; G.ui.root.inert = false; after?.(); back?.focus?.({ preventScroll: true }); }; job.then(end, end); }, key = (ev) => { ev.stopPropagation(); if (ev.key === 'Escape') { ev.preventDefault(); close(); } else if (ev.key === 'Tab') { const b = [...e.querySelectorAll('button:not([hidden])')], i = b.indexOf(document.activeElement); ev.preventDefault(); b[(i + (ev.shiftKey ? -1 : 1) + b.length) % b.length].focus(); } };
  let url = null, was = 0, lock = null; navigator.wakeLock?.request('screen').then((l) => { if (over) l.release(); else lock = l; }).catch(() => {}); addEventListener('keydown', key, true); $('#f-x').onclick = close; ms.onclick = () => music(ms);
  const job = (async () => {
    try {
      await G.sound(); file = await film(G, song, { name, msg, view: $('canvas'), tell: (k, left) => { e.style.setProperty('--k', k); const s = left > 8 ? Math.ceil(left / 5) * 5 : 0; if (s !== was) { was = s; p.textContent = t('filming') + (s ? ' ' + t('filmLeft', { s }) : ''); } }, stop: () => over }); if (!file || over) return; G.lastFilm = file; url = URL.createObjectURL(file);
      const v = document.createElement('video'); v.setAttribute('aria-label', `${t('filmT')}: ${name}`); Object.assign(v, { src: url, controls: true, playsInline: true, loop: true, volume: G.muted ? 0 : G.vol }); $('canvas').replaceWith(v); v.play().catch(() => {});
      const send = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] }), save = () => { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); };
      p.textContent = t('filmOk', { mb: Math.max(1, Math.round(file.size / 1e6)) }); go.textContent = t(send ? 'filmSend' : 'filmSave'); go.onclick = () => (send ? navigator.share({ files: [file] }).catch((x) => { if (x.name !== 'AbortError') save(); }) : save()); go.hidden = false; go.focus({ preventScroll: true });
    } catch (x) { console.warn(x); p.textContent = t('filmNo'); }
    lock?.release().catch(() => {}); lock = null; ms.hidden = false; $('#f-x').textContent = t('close'); e.classList.add('done');
  })();
}

/** One film track and one sound track, shuffled together second by second, with the index in front so that it starts at once. */
export function mp4(pics, avcc, parts) {
  const u32 = (x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255], u16 = (x) => [(x >> 8) & 255, x & 255], str = (x) => [...x].map((c) => c.charCodeAt(0)), z = (n) => new Array(n).fill(0);
  const box = (name, ...kids) => { const b = kids.flat(); return [...u32(b.length + 8), ...str(name), ...b]; }, full = (name, ...kids) => box(name, z(4), ...kids), desc = (tag, ...kids) => { const b = kids.flat(); return [tag, 0x80, 0x80, 0x80, b.length, ...b]; };
  const unity = [...u32(0x10000), ...z(12), ...u32(0x10000), ...z(12), ...u32(0x40000000)], nv = pics.length, na = parts.length, ms = Math.round(Math.max((nv / FPS) * 1000, (na * 1024 * 1000) / SR));
  const order = [], cv = [], ca = []; for (let s = 0, iv = 0, ia = 0; iv < nv || ia < na; s++) { const v = pics.slice(iv, (s + 1) * FPS), to = Math.min(na, Math.ceil(((s + 1) * SR) / 1024)), a = parts.slice(ia, to); if (v.length) cv.push([order.length, v.length]); order.push(...v.map((p) => p.u)); if (a.length) ca.push([order.length, a.length]); order.push(...a); iv += v.length; ia = Math.max(ia, to); }
  const pos = [0]; for (const u of order) pos.push(pos.at(-1) + u.length); const stsc = (c) => { const e = []; c.forEach(([, n], i) => { if (!i || n !== c[i - 1][1]) e.push(...u32(i + 1), ...u32(n), ...u32(1)); }); return full('stsc', u32(e.length / 12), e); };
  const trak = (id, vol, w, h, scale, dur, kind, hd, head, table) => box('trak', box('tkhd', [0, 0, 0, 3], z(8), u32(id), z(4), u32(ms), z(8), z(4), u16(vol), z(2), unity, u32(w * 65536), u32(h * 65536)), box('mdia', full('mdhd', z(8), u32(scale), u32(dur), u16(0x55c4), z(2)), full('hdlr', z(4), str(kind), z(12), str(hd), z(1)), box('minf', head, box('dinf', full('dref', u32(1), box('url ', [0, 0, 0, 1]))), box('stbl', ...table))));
  const avc1 = box('avc1', z(6), u16(1), z(16), u16(W), u16(H), u32(0x480000), u32(0x480000), z(4), u16(1), z(32), u16(24), [255, 255], box('avcC', [...avcc]), box('colr', str('nclx'), u16(1), u16(1), u16(1), [0]));
  const esds = full('esds', desc(3, [0, 2, 0], desc(4, [0x40, 0x15, 0, 0, 0], u32(192000), u32(160000), desc(5, [0x12, 0x10])), desc(6, [2]))), mp4a = box('mp4a', z(6), u16(1), z(8), u16(2), u16(16), z(4), u32(SR * 65536), esds), keys = pics.flatMap((p, i) => (p.key ? [i + 1] : []));
  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
  const moov = (off) => { const at = (c) => full('stco', u32(c.length), c.flatMap(([i]) => u32(off + pos[i]))); return box('moov', full('mvhd', z(8), u32(1000), u32(ms), u32(0x10000), u16(0x100), z(10), unity, z(24), u32(3)),
    trak(1, 0, W, H, FPS * 512, nv * 512, 'vide', 'Picture', box('vmhd', [0, 0, 0, 1], z(8)), [full('stsd', u32(1), avc1), full('stts', u32(1), u32(nv), u32(512)), full('stss', u32(keys.length), keys.flatMap(u32)), stsc(cv), full('stsz', u32(0), u32(nv), pics.flatMap((p) => u32(p.u.length))), at(cv)]),
    trak(2, 0x100, 0, 0, SR, na * 1024, 'soun', 'Sound', full('smhd', z(4)), [full('stsd', u32(1), mp4a), full('stts', u32(1), u32(na), u32(1024)), stsc(ca), full('stsz', u32(0), u32(na), parts.flatMap((p) => u32(p.length))), at(ca)])); };
  const head = ftyp.length + moov(0).length + 8; return new Blob([new Uint8Array([...ftyp, ...moov(head), ...u32(pos.at(-1) + 8), ...str('mdat')]), ...order], { type: 'video/mp4' });
}
