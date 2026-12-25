import * as THREE from 'three';
import { Stage, U, Builder, toyMaterial } from './gfx.js';
import { SONGS, buildCustom, decodePlanet } from './songs.js';
import { planetOfTheDay, dayKey } from './daily.js';
import { Planet, BIOME } from './planet.js';
import { Sky } from './sky.js';
import { Sleigh } from './sleigh.js';
import { Particles } from './fx.js';
import { Orchestra, Transport } from './audio.js';
import { Input } from './input.js';
import { giftBox, PAL } from './models.js';
import { UI } from './ui.js';
import { t, code } from './i18n.js';
import { Composer } from './composer.js';
import { Guests } from './guests.js';
import { TAU, clamp, lerp, damp, smooth, mod, dirOf, latOf, lonOf } from './util.js';

const canvas = document.getElementById('c');
const stage = new Stage(canvas), sky = new Sky(stage), fx = new Particles(stage), sleigh = new Sleigh(stage), input = new Input(canvas), tr = new Transport();
const V = () => new THREE.Vector3(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), q1 = new THREE.Quaternion(), UPY = new THREE.Vector3(0, 1, 0);
/** Everything that belongs to one player: a sleigh, a chase camera, a target, and their own patch of sky. */
const pilot = (k, s) => ({ k, sleigh: s, camF: V(), lightT: V().set(-0.6, 0.3, 0.6), camH: undefined, target: null, n: 0, sky: {} });
const P1 = pilot(0, sleigh); let P2 = null, players = [P1];
const GOLD = new THREE.Color('#ffc65a'), SNOW = new THREE.Color('#cfdcff');
const REACH = 10.5, LEVELS = [0.12, 0.32, 0.55, 0.78, 0.9999];

const WAVE = ['#4f8dff', '#35d58a', '#ff5fb8', '#ffc04a', '#ffe9c0'];
const SHELL = ['#ff3b4e', '#2fd08a', '#4f7dff', '#ffb02e', '#ff5fc0', '#35d5e6'].map((c) => new THREE.Color(c));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('poz.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('poz.' + k, JSON.stringify(v)); } catch { /* ignore */ } } };

export const G = {
  mode: 'home', idx: 0, planet: null, song: null, time: 0, orbit: 1, orbitWant: 1, lon: 0, lat: 0.3, dist: 1,
  auto: store.get('auto', false), muted: store.get('muted', false), vol: store.get('vol', 1), best: store.get('best', {}), store, tr, stage, sleigh, fx, input, sky,
  paused: false, joyWant: 0, aurora: 0, gifts: [], drag: null, spin: 0, elapsed: 0,
};

// ------------------------------------------------------------------ planets

function loadPlanet(song, lit) {
  for (const g of G.gifts) { g.on = false; g.m.visible = false; }   // nothing thrown on the last planet may land on this one
  G.planet?.dispose(); G.song = song; G.planet = new Planet(stage, song, { edit: G.mode === 'compose', found: store.get('guests', {}) });
  sky.biome(G.planet.biome);
  G.planet.houses.forEach((h) => { h.target = h.lit = lit ? 1 : 0; });
  U.uJoy.value = G.joyWant = lit ? 1 : 0; tr.isLit = (n) => G.planet.houses[n.i]?.target > 0.5;
  tr.setSong(song, mod(tr.song ? 0 : 0, song.beats)); tr.level = lit ? 5 : 0; G.lonCam = undefined; slow = -2; frames = fpsT = 0;
}
G.loadPlanet = loadPlanet;
/** Lit houses near the sleigh have a fire going: a puff from a few chimneys on every beat. */
function puffs() {
  const p = G.planet; if (!p || G.mode !== 'fly' || !['pines', 'meadow', 'alps', 'tatry', 'piernik', 'blizzard'].includes(p.song.biome)) return; let n = 0;
  for (const h of p.houses) { if (h.target < 0.5 || n > 5) continue; if (!players.some((q) => q.sleigh.p.distanceTo(h.dir) * p.R < 34)) continue; n++; const r = h.r + h.top + 0.3; fx.emit(h.dir.x * r, h.dir.y * r, h.dir.z * r, h.dir.x * 1.8 + Math.random() - 0.5, h.dir.y * 1.8 + Math.random() - 0.5, h.dir.z * 1.8 + Math.random() - 0.5, SNOW, 3.4, 2.6, { soft: 1 }); }
}
tr.onBeat = () => { puffs(); if (G.mode === 'finale' && G.finT < 40 && (!calm.matches || Math.random() < 0.25)) G.boom = Math.min(3, (G.boom ?? 0) + (Math.random() < 0.3 ? 2 : 1)); /* fireworks keep time */ const T = G.planet?.train; if (T?.smoke) for (let i = 0; i < 3; i++) fx.emit(T.smoke.x, T.smoke.y, T.smoke.z, T.up.x * 2.4 + Math.random() - 0.5, T.up.y * 2.4 + Math.random() - 0.5, T.up.z * 2.4 + Math.random() - 0.5, SNOW, 2.2, 2, { soft: 1 }); };
tr.onNote = (n, lit) => {
  const p = G.planet, h = G.mode === 'compose' ? p.houses.find((q) => q.note === n) : p.houses[n.i]; if (!h) return;
  if (G.concert && G.mode === 'home' && !G.night?.on) h.target = 1;
  p.pluckTine(n.step); p.hit(h.i, lit ? 1 : 0.5);
  if (lit) { v1.copy(h.dir).multiplyScalar(h.r + h.top * 0.9); fx.burst(v1, h.dir, h.tint, 5, 3.2, 0.75, 0.9, { grav: 2 }); if (Math.random() < 0.7) fx.emit(v1.x, v1.y, v1.z, h.dir.x * 2, h.dir.y * 2, h.dir.z * 2, SNOW, 1.6, 1.8, { soft: 1 }); }
  if (G.mode === 'fly') ui.strip.ping(n.i, lit); if (G.mode === 'compose') G.composer.plucked(n.step);
};

// ------------------------------------------------------------------ flow

const level = () => { const f = G.planet.litCount / G.planet.houses.length; let l = 0; for (const x of LEVELS) if (f >= x) l++; return l; };

G.nearest = (d) => (players.length > 1 && players[1].sleigh.p.distanceToSquared(d) < sleigh.p.distanceToSquared(d) ? players[1].sleigh : sleigh);
G.hideSleighs = () => { sleigh.visible(false); P2?.sleigh.visible(false); players = [P1]; G.duo = false; ui.root.classList.remove('duo'); };
/** All three stars on every planet and all eight guests at the table. */
G.whole = () => guests.count === 8 && SONGS.every((s) => G.best[s.id]?.stars === 3);
/** At Christmas the planet of the day comes in paper, until you open it. */
const sealed = (s) => !!s.daily && season() === 'xmas' && store.get('opened', '') !== s.daily;
G.waiting = () => season() === 'xmas' && store.get('opened', '') !== dayKey();
G.unwrap = () => { if (!parcel.on || parcel.going) return false; if (G.song.daily) store.set('opened', G.song.daily); parcel.open(stage.camera.position); G.rustle(); return true; };
export function home(idx = G.idx, own = null) {
  G.mode = 'home'; G.idx = mod(idx, SONGS.length); G.paused = false; input.enabled = false; const s = own ?? SONGS[G.idx];
  tr.setRate(1); if (G.song !== s || !G.homeLit) loadPlanet(s, true); G.homeLit = true; tr.ghost = 0; if (!G.concert && sealed(s)) parcel.wrap(G.planet, s);
  G.orbitWant = 1; G.orbit = 1; G.hideSleighs(); clearDraught(); guests.clear(); tr.guest = s.biome === 'stol' ? guests.count > 0 : !!guests.found[s.id]; G.lat = s.biome === 'stol' ? 0.62 : 0.3; ui.home(s);
}
/** Write the music of a planet to a sound file; the button tells how it goes. On a phone it then turns into a share button. */
G.saveMusic = async (btn, song) => {
  const rest = (ms) => setTimeout(() => { btn.disabled = false; btn.file = null; btn.textContent = t('music'); }, ms), { musicFile, download } = await import('./record.js');
  if (btn.file) { try { await navigator.share({ files: [btn.file] }); } catch (e) { if (e.name !== 'AbortError') download(btn.file); } return rest(0); }
  if (btn.disabled) return; btn.disabled = true; btn.textContent = t('musicing');
  try {
    await G.sound(); const f = (G.lastSave = await musicFile(song, song.custom ? song.name : song.title[code()], { buffers: tr.orch.buffers, guest: !!tr.guest }));
    // sharing needs a fresh tap, so the finished file waits for one
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { btn.file = f; btn.disabled = false; btn.textContent = t('musicGo'); return; }
    download(f); btn.textContent = t('musicOk');
  } catch (e) { console.warn(e); btn.textContent = t('musicNo'); }
  rest(2600);
};
/** The tune as a paper strip to punch for a real music box. */
G.savePaper = async (btn, song) => {
  if (btn.disabled) return; btn.disabled = true; const name = song.custom ? song.name || t('unnamed') : song.title[code()];
  try { const [{ strip }, { fileName, download }] = await Promise.all([import('./strip.js'), import('./record.js')]); download((G.lastPaper = new File([await strip(song, name)], `${fileName(name)}.pdf`, { type: 'application/pdf' }))); btn.textContent = t('musicOk'); } catch (e) { console.warn(e); btn.textContent = t('musicNo'); }
  setTimeout(() => { btn.disabled = false; btn.textContent = t('paper'); }, 2600);
};
G.days = store.get('days', {});
G.today = (now) => {
  home(G.idx, planetOfTheDay(now));
};
export function startFlight(song, duo = G.duo) {
  G.arm = 0; G.armTold = false; G.duo = !!duo; if (song.daily === dayKey()) store.set('opened', song.daily); if (duo) P2 ??= pilot(1, new Sleigh(stage, { paint: PAL.emerald, coat: PAL.magenta, hat: PAL.sapphire, trail: '#7fe0b0' })); players = duo ? [P1, P2] : [P1]; if (!duo) P2?.sleigh.visible(false); G.players = players; ui.root.classList.toggle('duo', G.duo);
  sleigh.gild(G.whole()); G.mode = 'fly'; G.homeLit = false; G.paused = false; loadPlanet(song, false); tr.ghost = 1; tr.jump(-song.bar);
  for (const pl of players) { const s = pl.sleigh; s.visible(true); s.place(dirOf(duo ? 0.12 - 0.24 * pl.k : 0.02, -0.35), v1.set(1, 0, 0)); pl.camF.copy(s.f); pl.camH = undefined; pl.n = 0; pl.lost = 0; pl.target = null; pl.lightT.copy(s.f).addScaledVector(UPY, 0.75).normalize(); }
  G.orbit = 1; G.orbitWant = 0; G.lonCam = -0.35; G.elapsed = 0; G.inTime = 0; G.streak = 0; G.missed = 0; G.thrown = 0; G.lvl = 0; input.enabled = true; input.duo = G.duo; input.clear(); clearDraught(); guests.place(song); if (song.biome === 'stol') tr.guest = guests.count > 0; G.lat = song.biome === 'stol' ? 0.62 : 0.3; G.nextDraught = 14;
  // a touch faster than the comb, so you can ride along with the tune or overtake it
  G.cruise = clamp(((TAU * song.R) / ((song.beats * 60) / song.bpm)) * 1.12, 12.5, 21);
  sky.neighbours(SONGS.map((s, i) => ({ s, i, color: BIOME[s.biome].snow, tone: BIOME[s.biome].sky, done: !!G.best[s.id] })).filter((o) => o.s !== song).slice(0, 5));
  echo.start(song); ui.flight(song);
}
function finale() {
  if (G.paused) G.setPaused(false); G.mode = 'finale'; input.enabled = false; G.orbitWant = 1; if (G.duo) { G.orbit = 1; ui.root.classList.remove('duo'); } G.joyWant = 1; tr.level = 5; G.finT = 0; clearDraught(); stage.mEnd.uniforms.flash.value = calm.matches ? 0 : 0.25;
  const n = G.planet.houses.length, par = parOf(G.song), stars = 1 + (G.elapsed < par ? 1 : 0) + (G.inTime >= n * 0.2 ? 1 : 0);
  const old = G.best[G.song.id]; const res = { stars, time: Math.round(G.elapsed), inTime: G.inTime, n, par, each: G.duo ? players.map((p) => p.n) : null };
  if (G.song.daily) { G.days = { [G.song.daily]: Math.max(stars, G.days[G.song.daily] ?? 0) }; store.set('days', G.days); }
  if (!G.song.custom && (!old || (!G.duo && (stars > old.stars || (stars === old.stars && res.time < old.time))))) { G.best[G.song.id] = res; store.set('best', G.best); }
  res.echo = echo.finish(res); G.result = res; G.close = G.song.biome === 'stol' && guests.count > 0; ui.finale(G.song);   // the table is worth a closer look
}
const parOf = (s) => Math.round(36 + s.notes.length * (s.notes.length > 80 ? 0.72 : 1.15));
function setPaused(p) { if (G.mode !== 'fly') return; G.paused = p; input.enabled = !p; tr.setRate(p ? 0.0001 : 1); ui.pause(p); }
input.onPause = () => { if (G.mode === 'fly') setPaused(!G.paused); else if (G.mode === 'compose') G.composer.escape(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.mode === 'fly' && !G.paused) setPaused(true); if (!away.start()) tr.orch?.ctx.suspend(); } else { away.stop(); if (!G.muted) tr.orch?.ctx.resume(); } });
/** On a computer the concert plays on in a tab that nobody looks at: no pictures, only the music and its programme. */
const away = {
  start() {
    if (!G.concert || G.filming || G.muted || !matchMedia('(hover: hover)').matches || G.night?.over) return false; let last = performance.now();
    this.url ??= URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 200)'], { type: 'text/javascript' })); this.w = new Worker(this.url);
    const write = () => { tr.hide(true, G.night?.on ? undefined : ui.cEnd); tr.tick(); }; write();
    this.w.onmessage = () => { if (!document.hidden) return; const now = performance.now(), dt = (now - last) / 1000; last = now; write(); ui.frame(dt, tr.beatAt()); if (G.night?.over && (this.rest = (this.rest ?? 0) + dt) > 6) { this.stop(); tr.orch?.ctx.suspend(); } };
    return true;
  },
  stop() { this.w?.terminate(); this.w = null; this.rest = 0; tr.hide(false); },
};
Object.assign(G, { parOf, home, startFlight, finale, setPaused, frame });

// ------------------------------------------------------------------ sound

G.sound = async () => {
  if (G.soundP) { tr.orch?.ctx.resume(); return G.soundP; }
  return (G.soundP = (async () => {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); ctx.resume();
    const o = new Orchestra(ctx); await o.load((k) => ui.loading(k)); o.startWind(); o.master.gain.value = G.muted ? 0 : 0.9 * G.vol; tr.attach(o); ui.loading(1);
  })());
};
G.setMuted = (m) => { G.muted = m; store.set('muted', m); const o = tr.orch; if (o) o.master.gain.setTargetAtTime(m ? 0 : 0.9 * G.vol, o.ctx.currentTime, 0.05); };
G.setVol = (v) => { G.vol = v; store.set('vol', v); if (v > 0 && G.muted) G.muted = false; G.setMuted(G.muted); };
let talk = null;
const snd = (inst, midi, vel, d) => tr.orch?.play(inst, midi, tr.orch.ctx.currentTime, vel, 1, d);

// ------------------------------------------------------------------ gifts

const giftMat = toyMaterial({ space: true });
const giftGeos = [[PAL.ruby, PAL.gold], [PAL.sapphire, PAL.gold], [PAL.emerald, PAL.ruby], [PAL.magenta, PAL.gold], [PAL.cream, PAL.ruby]].map((c) => giftBox(...c));
for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(giftGeos[i % 5], giftMat); m.visible = false; m.frustumCulled = false; stage.scene.add(m); G.gifts.push({ m, t: 1, on: false, from: V(), h: null }); }
function throwGift(h, pl) {
  const sleigh = pl.sleigh, g = G.gifts.find((x) => !x.on); if (!g) return; pl.n++;
  if (!pl.k) echo.gift(); h.claimed = true; g.h = h; g.t = 0; g.on = true; g.pl = pl; g.m.visible = true; g.from.set(0, 1.9, -0.6).applyMatrix4(sleigh.tilt.matrixWorld); G.thrown++; g.up = 4 + Math.random() * 2; g.dur = 0.36 + sleigh.pos.distanceTo(h.pos) * 0.014;
  sleigh.look = 0; snd('whoosh', 0, 0.55, Math.random() * 4); return g;
}
function land(h, jumped, pl) {
  h.claimed = false; if (h.target > 0.5) return; h.target = 1; G.planet.hit(h.i, 1.15);
  const N = G.song.beats, db = Math.abs(mod(tr.beatAt() - h.note.beat + N / 2, N) - N / 2), good = db * 60 / G.song.bpm < 0.42;
  snd('box', h.note.midi, 0.95); snd('glock', h.note.midi + 12, good ? 1 : 0.55); snd('bells', 0, 0.8);
  v1.copy(h.dir).multiplyScalar(h.r + h.top * 0.8);
  fx.burst(v1, h.dir, h.tint, good ? 46 : 26, 9, 1.0, 1.2, { grav: 9 }); fx.burst(v1, h.dir, SNOW, 9, 4, 2.4, 1.3, { soft: 1, grav: 1 });
  if (!jumped && (good || (G.duo && G.arm > 0.5) || G.song.notes.length > 80)) spark(h, pl);
  if (jumped) { /* a spark keeps the streak as it was */ } else if (good) { h.gold = true; G.inTime++; G.streak++; fx.burst(v1, h.dir, GOLD, 30, 15, 1.3, 1.1, { grav: 5 }); ui.pop(G.streak > 1 ? t('combo', { n: G.streak }) : t('intime'), pl); } else G.streak = 0;
  if (!G.muted && !calm.matches) { const all = G.planet.litCount === G.planet.houses.length; input.feel(all ? [30, 60, 30, 60, 90] : good && !jumped ? [14, 40, 22] : jumped ? 6 : 12, all ? 0.9 : good && !jumped ? 0.6 : jumped ? 0.2 : 0.4, pl?.k ?? 0); }
  const l = level(); if (l > G.lvl) { G.lvl = l; tr.level = l; if (l < 5) ui.toast(t('l' + l), l); snd('timp', 45, 0.5); G.planet.wave(h.dir, WAVE[l - 1]); G.chime(6, 0.6); }
  G.joyWant = (l / 5) * 0.55; ui.count(G.planet.litCount, G.planet.houses.length);
  if (G.planet.litCount === G.planet.houses.length) finale();
}
/** A gift thrown in time sends a spark on to the next note of the tune. On the longest carols every gift does. */
const sparks = [];
function spark(h, pl) { const H = G.planet.houses, n = H.filter((o) => o.note.beat > h.note.beat).sort((a, b) => a.note.beat - b.note.beat)[0]; if (!n || n.target > 0.5 || n.claimed) return; n.claimed = true; sparks.push({ a: h, b: n, t: 0, p: G.planet, pl }); }
G.sparkTo = (a, b, pl) => { b.claimed = true; sparks.push({ a, b, t: 0, p: G.planet, pl }); };
function updateSparks(dt) {
  for (let i = sparks.length; i--;) {
    const s = sparks[i]; if (s.p !== G.planet || G.mode !== 'fly') { s.b.claimed = false; sparks.splice(i, 1); continue; }
    s.t = Math.min(1, s.t + dt / 0.5); v1.copy(s.a.dir).multiplyScalar(s.a.r + s.a.top); v2.copy(s.b.dir).multiplyScalar(s.b.r + s.b.top); v1.lerp(v2, s.t); v2.copy(v1).normalize(); v1.addScaledVector(v2, Math.sin(s.t * Math.PI) * 4);
    for (let k = 0; k < 3; k++) fx.emit(v1.x, v1.y, v1.z, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, GOLD, 1.5, 0.5);
    if (s.t >= 1) { sparks.splice(i, 1); if (s.pl) s.pl.n++; land(s.b, true, s.pl); }
  }
}
/** A little run of notes from the chord that is sounding now. */
G.chime = (n = 4, vel = 0.8) => {
  const o = tr.orch, S = G.song, b = mod(tr.beatAt(), S.beats), c = S.chords.find((k) => b >= k.beat && b < k.beat + k.dur) ?? S.chords[0]; if (!o || !c) return;
  const up = c.pcs.map((x) => 72 + x % 12).sort((x, y) => x - y); up.push(...up.map((x) => x + 12)); up.slice(0, n).forEach((x, i) => o.play('glock', x, o.ctx.currentTime + i * 0.085, vel)); o.play('bells', 0, o.ctx.currentTime, 1);
};
/** Fly low past the people of a planet and they jump for joy and answer in tune. */
function greet(dt) {
  const p = G.planet; G.greetT = Math.max(0, (G.greetT ?? 0) - dt); if (G.greetT || G.mode !== 'fly') return;
  for (const m of p.folk) for (const q of players) {
    v1.setFromMatrixPosition(m.matrix); v2.copy(v1).normalize(); if (!(v1.length() > p.R * 0.5 && v2.distanceTo(q.sleigh.p) * p.R < 7.5)) continue;
    G.greetT = 9; p.cheer = 1;
    for (const f of p.folk) { v1.setFromMatrixPosition(f.matrix); v2.copy(v1).normalize(); if (v2.distanceTo(q.sleigh.p) * p.R < 24) fx.burst(v1.addScaledVector(v2, 3), v2, GOLD, 14, 7, 1.2, 1.2, { grav: 5 }); }
    G.chime(4); return;
  }
}
function updateGifts(dt) {
  greet(dt);
  updateSparks(dt);
  for (const g of G.gifts) {
    if (!g.on) continue; g.t += dt / g.dur; const k = Math.min(1, g.t), h = g.h;
    v1.copy(h.dir).multiplyScalar(h.r + h.top * 0.75); v2.lerpVectors(g.from, v1, k).addScaledVector(h.dir, Math.sin(k * Math.PI) * g.up);
    g.m.position.copy(v2); g.m.rotation.set(k * 7, k * 9, 0); g.m.scale.setScalar(0.85 * (1 - 0.45 * k * k)); if (Math.random() < 0.7) fx.emit(v2.x, v2.y, v2.z, 0, 0, 0, GOLD, 0.8, 0.5);
    if (k >= 1) { g.on = false; g.m.visible = false; if (G.mode === 'fly') land(h, false, g.pl); else h.claimed = false; }
  }
}

// ------------------------------------------------------------------ the draught

import { Draught } from './draught.js';
import { FallingStar } from './star.js';
import { SnowGlobe } from './globe.js';
import { Parcel } from './parcel.js';
import { Comet } from './comet.js';
import { Talk } from './talk.js';
import { season, newYear, pretend } from './season.js';
G.season = season; G.newYear = newYear; G.pretend = pretend;
import { Echo, unpackFlight } from './echo.js';
const echo = (G.echo = new Echo(G));
const draught = new Draught(stage, G); G.draught = draught; const globe = new SnowGlobe(stage); G.globe = globe; const parcel = new Parcel(stage); G.parcel = parcel; const comet = new Comet(stage, G); G.comet = comet; const star = new FallingStar(stage, G); G.star = star;
const guests = new Guests(stage, G); G.guests = guests;
function clearDraught() { draught.hide(); star.reset(); }

// ------------------------------------------------------------------ camera

const camPose = { p: V(), l: V(), u: V() }, orbPose = { p: V(), l: V(), u: V() };
function flyPose(dt, pl, a) {
  const R = G.planet.R, s = pl.sleigh, tall = a < 0.8;
  pl.camF.addScaledVector(s.p, -pl.camF.dot(s.p)).normalize(); pl.camF.lerp(s.f, 1 - Math.exp(-4.2 * dt)).normalize();
  const back = (tall ? 17 : 14.5) + s.boost * 2.5, high = (tall ? 12.5 : 10.6) - s.boost * 0.8, ahead = 9;
  v1.crossVectors(s.p, pl.camF).normalize(); q1.setFromAxisAngle(v1, -back / R); v2.copy(s.p).applyQuaternion(q1);
  const ch = Math.max(s.alt + high, G.planet.height(v2) + 5); pl.camH = damp(pl.camH ?? ch, ch, 5, dt);
  camPose.p.copy(v2).multiplyScalar(R + pl.camH);
  q1.setFromAxisAngle(v1, ahead / R); v3.copy(s.p).applyQuaternion(q1); camPose.l.copy(v3).multiplyScalar(R + 2.2);
  camPose.u.copy(s.p).addScaledVector(v4.crossVectors(pl.camF, s.p), calm.matches ? 0 : s.bank * 0.16).normalize();
}
function orbitPose(dt, lonComb, a) {
  const R = G.planet.R;
  const follow = lonComb - (a > 1 ? 0.62 : 0.35) + (G.lonOff ?? 0);
  if (!Number.isFinite(G.lonCam)) G.lonCam = follow;   // also after a drag in the very moment the planet changes
  let d = mod(follow - G.lonCam + Math.PI, TAU) - Math.PI; const k = G.mode === 'home' || G.mode === 'compose' ? 6 : 0.9; G.lonCam += d * (1 - Math.exp(-k * dt)) * (G.drag ? 0 : 1);
  if (G.mode === 'compose' && !G.follow) { G.lonCam = G.lonFree ??= follow; } else if (G.mode === 'compose') G.lonFree = G.lonCam;
  const lat = G.lat, half = Math.tan((stage.camera.fov * Math.PI) / 360), fit = Math.min(1, a * (a > 1 ? 1 : 1.0));
  G.zNow = G.mode === 'finale' ? damp(G.zNow ?? 1, G.zoom, 1.1, dt) : G.zoom ?? 1; G.lookY = damp(G.lookY ?? -0.17, G.mode === 'finale' && G.close ? 0.92 : -0.17, G.mode === 'finale' ? 1.1 : 30, dt);
  const D = (R * 2.12) / (half * fit) * G.zNow;
  dirOf(lat, G.lonCam, v1); orbPose.p.copy(v1).multiplyScalar(D); orbPose.l.set(0, R * G.lookY, 0); orbPose.u.set(0, 1, 0);
  // concert: every so often glide down and travel beside the comb, over the roofs
  const down = G.concert && G.mode === 'home' && !calm.matches ? G.cineWant ?? 0 : 0; G.cine ??= 0; G.cine += clamp(down - G.cine, -dt / (G.concert ? 5 : 1.5), dt / 5); if (G.cine > 0.001) {
    const k = smooth(0, 1, G.cine), lift = G.song.biome === 'stol' ? 0.16 : 0; dirOf(0.2 + lift, lonComb - 0.66 + 0.1 * Math.sin(G.time * 0.17), v1); dirOf(-0.02, lonComb + 0.02, v2);
    orbPose.p.normalize().lerp(v1, k).normalize().multiplyScalar(lerp(D, R * 1.4, k)); orbPose.l.lerp(v2.multiplyScalar(R * 1.04), k); orbPose.u.lerp(v3.copy(orbPose.p).normalize(), k).normalize();
  }
  G.orbD = D;
}

// ------------------------------------------------------------------ loop

let last = performance.now(), tried = null, capped = false, slow = 0, fpsT = 0, frames = 0;
/** Keep it playable on a slow machine: first fewer pixels, then the light picture, then fewer pixels still. */
function tune(f) {
  const own = store.get('quality', null) !== null, crawl = f < 22, floor = stage.quality === 0 ? 0.35 : 0.55; if (f >= 45) { slow = 0; return; }
  // a phone saving its battery is held at 30: fewer pixels change nothing there, so give them back and leave it alone
  if (capped && f > 26) return; if (tried && f > 27 && f < 32 && Math.abs(f - tried.f) < 1.5) { capped = true; if (stage.quality !== tried.q) stage.setQuality(tried.q); stage.scale = tried.s; stage.resize(); tried = null; return; }
  if (++slow < 2) return; slow = 0; tried = f > 27 && f < 32 ? { f, s: stage.scale, q: stage.quality } : null;
  if (crawl && !own && stage.quality > 0) { stage.setQuality(0); stage.scale = Math.min(stage.scale, 0.6); stage.resize(); }
  else if (stage.scale > (f < 30 ? floor : 0.55)) { stage.scale = Math.max(f < 30 ? floor : 0.55, stage.scale - (crawl ? 0.25 : 0.15)); stage.resize(); }
  else if (!own && stage.quality > 0 && f < 38) { stage.setQuality(0); stage.resize(); }
}
/** Little pilot: the nearest dark house, preferring the ones ahead. */
function nextGoal(s) {
  let best = null, bs = 1e9; if (star.on && star.t > 0.8 && star.t < 8 && star.d.distanceTo(s.p) * G.planet.R < 60 && star.dir.dot(s.f) > 0) return star;
  if (s === sleigh && guests.state === 'wait' && G.planet.litCount > G.planet.houses.length * 0.35) return guests;
  for (const h of G.planet.houses) { if (h.target > 0.5 || h.claimed || players.some((q) => q.sleigh !== s && q.goal === h)) continue; v1.copy(h.dir).sub(s.p); const d = v1.length() * G.planet.R - v1.dot(s.f) * G.planet.R * 0.5; if (d < bs) { bs = d; best = h; } }
  return best;
}
/** Two sleighs side by side: a string of coloured bulbs swings between them, and every gift sends a spark on. */
let bulbs = null;
const makeBulbs = () => { const mat = toyMaterial({ lit: 1 }), geo = [PAL.ruby, PAL.gold, PAL.emerald, PAL.sapphire, PAL.magenta].map((c) => new Builder().ball(0.3, c, { at: [0, -0.3, 0], scale: [0.85, 1.15, 0.85], glow: 1.5, seg: 8 }).cyl(0.13, 0.13, 0.2, PAL.gold, { at: [0, 0.06, 0], seg: 6, metal: 0.8 }).build()), wire = new Builder().cyl(0.05, 0.05, 1, '#1d5a3c', { seg: 5 }).build();
  return Array.from({ length: 15 }, (_, i) => [geo[i % 5], wire].map((g) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; stage.scene.add(m); return m; })); };
function armInArm(dt) {
  const [a, b] = players.map((q) => q.sleigh), gap = a.pos.distanceTo(b.pos), was = G.arm > 0.5; G.arm = clamp((G.arm ?? 0) + (gap < (was ? 20 : 15) && a.f.dot(b.f) > 0.2 ? dt * 2.2 : -dt * 2.2), 0, 1);
  if (!was && G.arm > 0.5) { G.chime(5, 0.7); if (!G.armTold) { G.armTold = true; ui.toast(t('arm')); } }
  bulbs ??= makeBulbs(); const n = bulbs.length + 1, sag = clamp(5 - gap * 0.18, 0.8, 3.6), at = (u, o) => { o.copy(a.pos).lerp(b.pos, u); v4.copy(o).normalize(); return o.addScaledVector(v4, 1.6 - sag * 4 * u * (1 - u)); };
  bulbs.forEach(([m, w], i) => { const u = (i + 1) / n, on = 1 - Math.abs(u - 0.5) * 2 < G.arm * 1.15 && G.arm > 0.05; m.visible = w.visible = on; if (!on) return; at(u, v1); at(u - 1 / n, v2); m.position.copy(v1); m.scale.setScalar(1 + 0.16 * Math.sin(G.time * 5 + i * 2)); m.quaternion.setFromUnitVectors(UPY, v4.copy(v1).normalize());
    v3.copy(v1).sub(v2); w.position.copy(v1).lerp(v2, 0.5); w.scale.set(1, v3.length(), 1); w.quaternion.setFromUnitVectors(UPY, v3.normalize()); });
}
/** Nothing to light in reach for a while: golden dust curves off towards the nearest dark house. */
function lostWay(pl, dt) {
  const s = pl.sleigh, R = G.planet.R; if (pl.target || G.auto) { pl.lost = 0; return; } pl.lost = (pl.lost ?? 0) + dt; if (pl.lost < 2.6) return;
  let best = null, bd = 1e9; for (const h of G.planet.houses) { if (h.target > 0.5 || h.claimed) continue; const d = h.dir.distanceTo(s.p); if (d < bd) { bd = d; best = h; } } if (!best) return;
  v1.copy(best.dir).addScaledVector(s.p, -best.dir.dot(s.p)); if (v1.lengthSq() < 1e-6) return; v1.normalize(); v2.crossVectors(s.p, s.f); let a = v1.dot(s.f), b = v1.dot(v2);
  if (a < 0.1) { a = 0.1; b = b < 0 ? -1 : 1; }                       // it lies behind: show which way to turn
  const far = Math.min(34, bd * R) / R, k0 = 10 / R; for (let i = 0; i < 3; i++) { if (Math.random() > dt * 50) continue;
    const u = 0.25 + 0.75 * Math.random(), q = 2 * u * (1 - u) * k0, w = u * u * far; v3.copy(s.p).addScaledVector(s.f, q + w * a).addScaledVector(v2, w * b).normalize();
    const h = R + G.planet.height(v3) + lerp(5.2, 4, u) + (Math.random() - 0.5) * 1.2; fx.emit(v3.x * h + Math.random() - 0.5, v3.y * h + Math.random() - 0.5, v3.z * h + Math.random() - 0.5, 0, 0, 0, GOLD, 1.5, 0.75); }
}
function pickTarget(s) {
  let best = null, bs = 1e9; const R = G.planet.R;
  for (const h of G.planet.houses) {
    if (h.target > 0.5 || h.claimed) continue; const d = h.dir.distanceTo(s.p) * R; if (d > REACH) continue;
    v1.copy(h.dir).sub(s.p); const front = v1.dot(s.f) * R; if (front < -5) continue; const sc = d - front * 0.35; if (sc < bs) { bs = sc; best = h; }
  }
  return best;
}
export function frame(dt) {
  G.time += dt; U.uTime.value = G.time; const p = G.planet; if (!p) return;
  tr.tick(); const beat = tr.beatAt(), lonComb = (beat / G.song.beats) * TAU;
  if (G.mode === 'fly' && !G.paused) {
    G.elapsed += dt; for (const pl of players) { const sleigh = pl.sleigh, inp = input.read(pl.k); let steer = inp.steer;
    const ng = G.auto ? nextGoal(sleigh) : null, goal = ng === guests ? ng : G.auto ? pl.target ?? ng : null; pl.goal = goal;
    if (goal) { v1.copy(goal.dir).sub(sleigh.p); const side = v1.dot(sleigh.side) * p.R, gap = v1.length() * p.R, tight = gap < 19 && gap > 6 && v1.dot(sleigh.f) * p.R < gap * 0.45;   // inside the turning circle: fly on and come round again
      if (!tight) steer = clamp(steer + clamp((v1.dot(sleigh.f) < 0 ? Math.sign(side || 1) * 0.8 : side * 0.12), -0.8, 0.8) * (1 - Math.abs(inp.steer)), -1, 1); }
    // the poles are only scenery: nudge the sleigh back towards the staff
    const la = latOf(sleigh.p), over = Math.abs(la) - 0.82; if (over > 0) { const out = sleigh.f.y * Math.sign(la); if (out > -0.1) { const east = sleigh.f.x * sleigh.p.z - sleigh.f.z * sleigh.p.x > 0 ? 1 : -1; steer = clamp(steer + east * Math.sign(la) * clamp(over * 9 * (0.4 + out), 0, 1.2), -1, 1); } }
    sleigh.update(dt, G.time, p, steer, inp.throttle, inp.boost || (G.auto && pl.goal?.dir.distanceTo(sleigh.p) * p.R > 50), G.cruise);
    pl.target = pickTarget(sleigh); lostWay(pl, dt); if (G.auto) draught.shoo(sleigh);
    if (G.auto && pl.target && !G.gifts.some((g) => g.on && g.pl === pl && g.t < 0.8)) { const d = pl.target.dir.distanceTo(sleigh.p) * p.R; if (d < 10) throwGift(pl.target, pl); }
    for (let i = 0; i < Math.min(inp.throws, 2); i++) { if (draught.shoo(sleigh)) continue; const h = pickTarget(sleigh); if (h) throwGift(h, pl); else { snd('bells', 0, 0.9); } }
    if (sleigh.boost > 0.4 && Math.random() < 0.8) { v1.set((Math.random() - 0.5) * 1.6, 0.3, -2).applyMatrix4(sleigh.tilt.matrixWorld); fx.emit(v1.x, v1.y, v1.z, 0, 0, 0, GOLD, 0.7, 0.7); } }
    draught.update(dt, G.time); star.update(dt, G.time); guests.update(dt, G.time); ui.hud(G);
    p.lanterns = players.map((q) => q.sleigh.lantern);
  } else if (G.mode === 'finale') {
    G.finT += dt; for (const pl of players) { pl.sleigh.honour = G.finT > 0.8; pl.sleigh.update(dt, G.time, p, ringSteer(pl.sleigh, pl.k ? 0.02 : 0.38), 0, false, G.finT > 0.8 ? p.R * 1.35 : G.cruise * 0.7); pl.target = null; } p.lanterns = players.map((q) => q.sleigh.lantern); guests.update(dt, G.time);
    if (G.boom) { G.boom--; rocket(0.35); }
    if (G.finT > (G.close ? 11 : 7.5) && !G.shown) { G.shown = true; G.close = false; ui.finale(G.song); ui.result(G.result, G.song); }
  } else {
    if (G.mode === 'home' && !ui.booting && !G.night?.on && season() === 'new' && Math.random() < dt * (calm.matches ? 0.12 : 0.7)) rocket(0.12);
    p.lanterns = null; for (const pl of players) pl.target = null; input.read(0);
    // in the concert the sleigh goes round for pleasure: large in the view from space, small over the roofs
    if (G.concert && G.mode === 'home') { if (!sleigh.root.visible) { sleigh.visible(true); sleigh.place(dirOf(0.3, lonComb - 2.4), v1.set(Math.cos(lonComb - 2.4), 0, -Math.sin(lonComb - 2.4))); sleigh.lap = 1; } sleigh.honour = (G.cine ?? 0) < 0.02; const low = !sleigh.honour, gap = mod(lonComb - 0.1 - lonOf(sleigh.p) + Math.PI, TAU) - Math.PI, turn = TAU / ((G.song.beats * 60) / G.song.bpm);   // low down it catches up and rides beside the comb
      sleigh.update(dt, G.time, p, ringSteer(sleigh, low ? 0.16 : 0.33), 0, false, p.R * (low ? clamp(turn + gap * 0.9, 0.05, 1.5) : 0.62)); p.lanterns = [sleigh.lantern]; }
  }
  if (G.mode !== 'finale') G.shown = false;
  echo.update(dt); if (!G.paused) updateGifts(dt); fx.update(dt); if (G.duo && G.mode === 'fly') { if (!G.paused) armInArm(dt); } else bulbs?.forEach((q) => q.forEach((m) => { m.visible = false; }));
  U.uJoy.value = damp(U.uJoy.value, G.joyWant, 0.8, dt); G.aurora = damp(G.aurora, G.mode === 'compose' ? 0 : G.joyWant > 0.9 ? 1 : G.joyWant * 1.3, 0.7, dt);
  stage.mEnd.uniforms.flash.value *= Math.exp(-dt * 3);
  p.box.visible = G.orbit > 0.02; p.houseMat.uniforms.uBig.value = 1 + 0.75 * smooth(0.3, 1, G.orbit); p.groundMat.uniforms.uMoonAmt.value = lerp(0.5, 0.3, G.orbit);
  p.update(dt, G.time, lonComb, players.map((q) => q.target)); p.critters?.update(dt, tr.beatAt(), G.mode === 'fly' ? players.map((q) => q.sleigh) : [], G.mode === 'fly' ? fx : null);
  ui.frame?.(dt, beat);

  // camera: slide between the chase view and the view from space
  const sp = G.mode === 'finale' ? 0.75 : 1.5; G.orbit = G.orbitWant > G.orbit ? Math.min(1, G.orbit + dt * sp * 0.42) : Math.max(0, G.orbit - dt * sp * 0.42);
  if (tr.orch) tr.orch.setWind(G.mode === 'fly' && !G.paused ? 0.35 + sleigh.boost * 0.6 + (p.biome.storm ? 0.25 : 0) : 0.12, 0.2 + sleigh.boost * 0.7);
  const eyes = G.mode === 'fly' ? players : [P1]; stage.render(G.time, eyes.map((pl, i) => (w, h) => look(pl, i ? 0 : dt, dt, lonComb, w, h))); talk?.update(dt);
}
/** One firework over the edge of the planet. */
function rocket(vol) { const p = G.planet; dirOf((Math.random() - 0.2) * 1.3, G.lonCam + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.8), v1); v2.copy(v1).multiplyScalar(p.R + 30 + Math.random() * 34); fx.shell(v2, v1, SHELL[Math.floor(Math.random() * SHELL.length)], GOLD, 24 + Math.random() * 16); snd('brush', 0, vol, -9); }
G.rocket = rocket; G.uJoy = (v) => { U.uJoy.value = v; };
/** Steer on to a level ring round the planet at height y (sine of the latitude). */
function ringSteer(s, y) { const want = clamp((y - s.p.y) * 1.6, -0.6, 0.6), east = Math.sign(s.f.x * s.p.z - s.f.z * s.p.x) || 1; return clamp((s.f.y - want) * 2.4 * east + 0.25 * y * east, -1, 1); }
/** Put the camera, the moon, the fog and the snowfall where one player needs them. */
function look(pl, dtOrb, dt, lonComb, w, h) {
  const p = G.planet, sleigh = pl.sleigh; p.aim(G.mode === 'compose' ? G.composer.hover : pl.target);
  const k = smooth(0, 1, G.orbit), cam = stage.camera, fly = G.mode === 'fly' || G.mode === 'finale';
  if (fly && k < 1) flyPose(dt, pl, w / h); orbitPose(dtOrb, lonComb, w / h);
  if (!fly || k >= 1) { cam.position.copy(orbPose.p); v3.copy(orbPose.l); cam.up.copy(orbPose.u); }
  else {
    const r = lerp(camPose.p.length(), orbPose.p.length(), k * k * (3 - 2 * k)); v1.copy(camPose.p).normalize().lerp(v2.copy(orbPose.p).normalize(), k).normalize(); cam.position.copy(v1).multiplyScalar(r);
    v3.lerpVectors(camPose.l, orbPose.l, k); cam.up.lerpVectors(camPose.u, orbPose.u, k).normalize();
  }
  cam.lookAt(v3); cam.aspect = w / h; const fov = lerp(60 + (calm.matches ? 0 : sleigh.boost * 9), 42, k); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; }
  // on a tall phone the camera stands very far away: see all the way to the stand, and keep the depth buffer sharp
  const away = cam.position.length(); cam.far = Math.max(900, away + p.R * 3); cam.near = clamp((away - p.R - 30) * 0.05, 0.3, 5);
  // leave room for the words next to the planet
  const off = G.viewOff ?? [0, 0]; G.vo = [damp(G.vo?.[0] ?? off[0], off[0] * k, 5, dt), damp(G.vo?.[1] ?? off[1], off[1] * k, 5, dt)];
  cam.setViewOffset(w, h, -G.vo[0] * w, -G.vo[1] * h, w, h);
  cam.updateMatrixWorld(); if (!G.noCull) p.cull(cam.position, k === 0, !G.duo);

  // moonlight: carried along with the sleigh so that shadows never spin when you turn
  if (k < 0.999) pl.lightT.addScaledVector(sleigh.p, -pl.lightT.dot(sleigh.p)).normalize();
  v1.copy(sleigh.p).multiplyScalar(0.62).addScaledVector(pl.lightT, 0.78).normalize();
  v2.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(-0.62).addScaledVector(v4.setFromMatrixColumn(cam.matrixWorld, 1), 0.62).addScaledVector(v3.setFromMatrixColumn(cam.matrixWorld, 2), 0.55).normalize();
  U.uLight.value.lerpVectors(v1, v2, k).normalize();
  if (k > 0.5) stage.aimLight(v1.set(0, -p.R * 0.2, 0), p.R * 1.3 + 26, U.uLight.value); else stage.aimLight(v1.copy(sleigh.p).multiplyScalar(p.R).addScaledVector(pl.camF, 22), 52, U.uLight.value);
  U.uFog.value = lerp(0.0105, 0, smooth(0, 0.35, k)) * (p.biome.storm ? 1.35 : 1);
  const up = v2.copy(cam.position).normalize().lerp(v4.setFromMatrixColumn(cam.matrixWorld, 1), k).normalize();
  if (!fly) sky.dome.rotation.y = G.lonCam; else sky.dome.rotation.y = 0;
  const md = k > 0.5 ? v3.setFromMatrixColumn(cam.matrixWorld, 2).negate().addScaledVector(v4.setFromMatrixColumn(cam.matrixWorld, 0), -0.52 * Math.min(1.4, cam.aspect) * (G.mode === 'home' && cam.aspect > 1 ? 0.14 : 0.8)).addScaledVector(v1.setFromMatrixColumn(cam.matrixWorld, 1), G.mode === 'home' && cam.aspect > 1 ? 0.3 : 0.24).normalize() : v3.copy(U.uLight.value);
  if (pl === P1) globe.update(G.mode === 'compose' ? dt * 5 : dt, cam.fov, k > 0.5); if (pl === P1) parcel.update(dt, parcel.planet === G.planet && (G.filming || (G.mode === 'home' && !G.cinema && !G.concert))); fx.scale(); sky.update(dt, cam, up, md, pl.sky, { orbit: k, aurora: G.aurora, snowAmt: (1 - smooth(0, 0.3, k)) * (p.biome.storm ? 1 : 0.55), moonSize: lerp(120, cam.aspect < 1 ? 44 : 70, k) }); sky.moon.visible = G.mode !== 'compose'; comet.update(pl === P1 ? dt : 0, cam, k);
  stage.mEnd.uniforms.tilt.value = lerp(1, 0.0, k);
}
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; const dt = Math.min(0.05, raw);
  if (G.freeze) return;
  // adapt the resolution to the machine
  if (raw > 2) { frames = fpsT = 0; slow = Math.min(slow, 0); }   // back from a hidden tab, not a slow machine
  else { frames++; fpsT += raw; } if (fpsT > 2) { const f = frames / fpsT; frames = fpsT = 0; G.fps = f; if (document.visibilityState === 'visible' && !G.lockQ) { tune(f); } }
  frame(dt);
}
addEventListener('resize', () => { stage.resize(); ui.layout(); });

// a tap or any key moves on from the close look at the table
const skip = () => { if (G.mode === 'finale' && G.close && G.finT > 1.2) G.finT = Math.max(G.finT, 11); };
canvas.addEventListener('click', skip); addEventListener('keydown', skip);

// ------------------------------------------------------------------ turning the planet by hand

canvas.addEventListener('pointerdown', (e) => { if (parcel.on && ui.booting) return ui.wind(); if ((G.mode !== 'home' && G.mode !== 'finale') || ui.busy) return; G.drag = { x: e.clientX, y: e.clientY, id: e.pointerId, v: 0, m: 0 }; tr.setManual(true); canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  const d = G.drag; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.m += Math.abs(dx) + Math.abs(dy); if (globe.feel(dx, performance.now())) flurry(dx);
  const ang = (-dx / Math.min(stage.w, stage.h)) * 2.6; tr.crank((ang / TAU) * G.song.beats); G.lonCam += ang; G.lat = clamp(G.lat + dy * 0.004, -0.6, 1.1);
});
/** A shaken planet: the snow flies up, every house chimes and hops. */
function flurry(dx) {
  G.sound(); globe.shake(G.planet.R, Math.sign(dx)); G.chime(6, 0.8); for (let i = 0; i < 6; i++) snd('bells', 0, 0.9 - i * 0.1, i % 3); snd('whoosh', 0, 0.8, -3); G.planet.cheer = 1;
  G.planet.houses.forEach((h, i) => setTimeout(() => (h.pulse = Math.max(h.pulse, 0.8)), (i * 37) % 500));
}
/** Paper torn off a present. */
G.rustle = () => { const o = tr.orch, n = o?.ctx.currentTime; if (o) { o.play('paper', 0, n, 1); o.play('paper', 0, n + 0.23, 0.6, 1, 4); o.play('whoosh', 0, n + 0.05, 0.8, 1, 2); } G.chime(6, 0.8); };
/** Tap a house on the turning planet and it sings its note. */
const ray = new THREE.Raycaster(), ball = new THREE.Sphere();
function tapHouse(e) {
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), stage.camera); ball.radius = G.planet.R + 1.5; const p = ray.ray.intersectSphere(ball, v1); if (!p) return; p.normalize();
  let best = null, bd = 4.5 / G.planet.R; for (const h of G.planet.houses) { const d = h.dir.distanceTo(p); if (d < bd) { bd = d; best = h; } }
  for (const c of G.planet.critters?.all ?? []) if (c.d.distanceTo(p) * G.planet.R < 3.6 && c.d.distanceTo(p) < bd) { G.sound(); c.k = 0; c.len = 0; return talk.say(c); } if (!best) return;
  G.sound(); G.planet.hit(best.i, 1.2); snd('box', best.note.midi, 1); snd('glock', best.note.midi + 12, 0.6); fx.burst(v2.copy(best.dir).multiplyScalar(best.r + best.top), best.dir, best.tint, 26, 9, 1.6, 1.1, { grav: 8 });
}
const drop = (e) => { if (G.drag?.id !== e.pointerId) return; if (e.type === 'pointerup' && G.drag.m < 9 && !ui.unwrap()) tapHouse(e); G.drag = null; tr.setManual(false); };
canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

const ui = new UI(G); G.ui = ui; talk = G.talk = new Talk(G, stage, snd);
G.composer = new Composer(G, canvas); G.openComposer = (s) => ui.go(() => G.composer.open(s)); ui.texts();
stage.setQuality(store.get('quality', 1)); 
{
  const m = /[#&]p=([\w-]+)/.exec(location.hash); let got = null;
  if (m) try { got = buildCustom(decodePlanet(m[1])); if (!got.notes.length) got = null; } catch { got = null; }
  if (/^#day\b/.test(location.hash)) got = planetOfTheDay();
  const e = /[#&]e=([\w-]+)/.exec(location.hash), rival = e && unpackFlight(e[1]); if (rival) { echo.rival = rival; if (rival.idx === null) got = rival.song; }
  if (got) { G.mode = 'home'; G.received = got; loadPlanet(got, true); G.homeLit = true; sleigh.visible(false); if (got.custom && !rival && (!got.daily || sealed(got))) parcel.wrap(G.planet, got); ui.boot(got); } else { home(rival ? rival.idx : store.get('last', 0)); ui.boot(); }
  addEventListener('hashchange', () => { if (/[pe]=/.test(location.hash)) location.reload(); });
}
window.__G = G; window.__frame = frame;
requestAnimationFrame(loop);

// keep a copy for offline play; the network always wins when there is one
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
