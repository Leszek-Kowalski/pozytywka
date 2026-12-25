import * as THREE from 'three';
import { SONGS, buildCustom, encodePlanet, stepToMidi, MOOD_KEYS, FEELS, BIOMES, STEP_DEG, MID_STEP } from './songs.js';
import { tintOf } from './planet.js';
import { medallion, seedOf } from './ui.js';
import { card } from './card.js';
import { t, code } from './i18n.js';
import { inventTune, barOf } from './daily.js';
import { listen, cut, grid, keyOf, fit } from './sing.js';
import { TAU, clamp, mod, dirOf, lonOf, latOf } from './util.js';

const $ = (s) => document.querySelector(s);
const MIN = -1, MAX = 13, LETTERS = { en: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], pl: ['C', 'D', 'E', 'F', 'G', 'A', 'H'] };
const ROWKEYS = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'];
const DEFAULT = { cells: [], bars: 8, bpm: 132, mood: 'bright', feel: 'trot', biome: 'pines', name: '', msg: '' };

export class Composer {
  constructor(G, canvas) {
    this.G = G; this.ray = new THREE.Raycaster(); this.v = new THREE.Vector2(); this.hover = null; this.hist = [];
    const el = (this.el = document.createElement('section')); el.className = 'view off'; el.id = 'comp'; $('#ui').insertBefore(el, $('.top')); G.ui.views.push('comp');
    G.ui.extraTexts = () => { if (G.mode === 'compose') this.panel(); };
    G.ui.composeOff = () => (innerWidth > innerHeight ? [0.14, -0.07] : [0, -0.16]);
    let d = null;
    canvas.addEventListener('pointerdown', (e) => { if (G.mode !== 'compose') return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (G.mode !== 'compose') return;
      if (d && d.id === e.pointerId) { const dx = e.clientX - d.x, dy = e.clientY - d.y; d.m += Math.abs(dx) + Math.abs(dy); d.x = e.clientX; d.y = e.clientY; if (d.m > 9) { G.follow = false; G.lonFree = (G.lonFree ?? G.lonCam) - (dx / Math.min(innerWidth, innerHeight)) * 2.4; G.lat = clamp(G.lat + dy * 0.004, -0.5, 0.9); this.hover = null; } }
      else if (e.pointerType === 'mouse') { const c = this.pick(e); this.hover = c ? { dir: this.dir(c) } : null; }
    });
    canvas.addEventListener('pointerup', (e) => { if (G.mode === 'compose' && d && d.id === e.pointerId && d.m <= 9) { const c = this.pick(e); if (c) { G.sound(); this.toggle(c); } } d = null; });
    canvas.addEventListener('pointercancel', () => (d = null));
    addEventListener('keydown', (e) => {
      if (this.arrows(e)) return e.preventDefault();
      if (G.mode !== 'compose' || e.repeat || e.target.matches('input,textarea') || e.metaKey && e.code !== 'KeyZ' || e.ctrlKey && e.code !== 'KeyZ') return;
      if (e.code === 'KeyZ' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); return this.undo(); } if (!$('#c-sheet')?.classList.contains('off')) return; const i = ROWKEYS.indexOf(e.code); if (i >= 0) this.live(i);
    });
  }
  open(song) {
    const G = this.G; this.adopt(); const mine = this.album(); if (!song) song = mine.find((q) => q.id === G.store.get('cur', '')) ?? G.store.get('draft', null);
    this.id = song ? song.mine ?? (mine.some((q) => q.id === song.id) ? song.id : null) : null; this.swept = null; this.wild = false; this.s = { ...DEFAULT, ...(song ? { cells: song.cells, bars: song.bars, bpm: song.bpm, mood: song.mood, feel: song.feel, biome: song.biome, name: song.name, msg: song.msg } : {}) }; this.sig = this.data(); this.s.cells = this.s.cells.map((c) => [...c]);
    G.mode = 'compose'; G.homeLit = false; G.input.enabled = false; G.paused = false; G.tr.setRate(1); G.hideSleighs(); G.draught.hide(); G.guests.clear(); G.orbit = G.orbitWant = 1; G.lat = 0.16; G.zoom = innerWidth > innerHeight ? 0.9 : 0.6; G.follow = false; G.lonFree = undefined; this.hist = [];
    this.rebuild(0); G.lonFree = 0.75; this.panel(); G.ui.show('comp'); G.ui.layout();
    if (!this.s.cells.length) setTimeout(() => G.mode === 'compose' && this.say(t('cHow'), 6500), 500);
  }
  build() { this.s.bar = barOf(this.s.feel); const o = buildCustom(this.s); o.mine = this.id; return o; }
  /** new ground: needed when the land or the length changes */
  rebuild(beat) { if (this.G.mode !== 'compose') return; const G = this.G, b = beat ?? mod(G.tr.beatAt(), this.s.bars * barOf(this.s.feel)); G.loadPlanet(this.build(), true); G.planet.houses.forEach((h) => (h.grow = 1)); G.planet.syncHouses(); G.planet.houses.forEach((h) => { h.target = h.lit = 1; }); G.tr.jump(b); G.tr.level = 4; G.lonCam = G.lonFree; this.groundGrid(); this.save(); }
  groundGrid() { this.G.planet.groundMat.uniforms.uGrid.value = 1; }
  /** same ground, different houses */
  refresh() { const G = this.G; if (G.mode !== 'compose') return; const s = this.build();   // its buttons still fade out while a flight begins
    G.song = G.planet.song = s; G.planet.syncHouses(); G.tr.isLit = () => true; G.tr.reSong(s); this.save(); const n = $('#c-n'); if (n) n.textContent = s.notes.length; this.bare(); }
  /** An empty planet cannot be flown or sent, so it offers two ways to begin instead. */
  bare() { this.el.classList.toggle('bare', !this.s.cells.length); }
  data() { const { cells, bars, bpm, mood, feel, biome, name, msg } = this.s; return JSON.stringify({ cells, bars, bpm, mood, feel, biome, name, msg }); }
  album() { return this.G.store.get('mine', []); }
  /** Planets made before there was an album had one place to live; give it a page of its own. */
  adopt() { const S = this.G.store, d = S.get('draft', null); if (!d) return; if (d.cells?.length) { const id = Date.now().toString(36); S.set('mine', [{ id, ...d }, ...this.album()].slice(0, 60)); S.set('cur', id); } S.set('draft', null); }
  /** Every planet you touch keeps its own page in the album. Only looking at one changes nothing. */
  save() {
    const d = this.data(), S = this.G.store; if (d === this.sig) return; this.sig = d; if (!this.id && !this.s.cells.length) return;
    this.id ??= Date.now().toString(36) + ((Math.random() * 36) | 0).toString(36); const rest = this.album().filter((q) => q.id !== this.id);
    if (!this.s.cells.length) { S.set('mine', rest); this.id = null; return; } S.set('mine', [{ id: this.id, ...JSON.parse(d) }, ...rest].slice(0, 60)); S.set('cur', this.id);
  }
  /** Start on a fresh page and leave the planet that was here in the album. */
  turnPage() { if (!this.s.cells.length) return; this.swept = { n: this.hist.length, id: this.id, name: this.s.name, msg: this.s.msg, bars: this.s.bars, bpm: this.s.bpm, mood: this.s.mood }; this.id = null; this.s.name = this.s.msg = ''; }
  mark() { this.wild = false; this.hist.push(JSON.stringify(this.s.cells)); if (this.hist.length > 80) this.hist.shift(); }
  undo() { if (!this.hist.length) return; this.s.cells = JSON.parse(this.hist.pop()); const w = this.swept;
    if (w && this.hist.length < w.n) { if (this.id) this.G.store.set('mine', this.album().filter((q) => q.id !== this.id)); this.id = w.id; this.s.name = w.name; this.s.msg = w.msg; this.swept = null; if (w.id) this.G.store.set('cur', w.id); if (w.bars !== this.s.bars || w.bpm !== this.s.bpm || w.mood !== this.s.mood) { const g = w.bars !== this.s.bars; this.s.bars = w.bars; this.s.bpm = w.bpm; this.s.mood = w.mood; this.panel(); if (g) return this.rebuild(0); } } this.refresh(); }
  /** Copy what is there into the empty bars that follow, so a small idea fills the planet. */
  echo() {
    const cs = this.s.cells; if (!cs.length) return this.say(t('echoNone')); const w = barOf(this.s.feel) * 2, len = Math.ceil((Math.max(...cs.map((c) => c[0])) + 1) / w) * w; if (len >= this.cols) return this.say(t('echoFull'));
    this.mark(); const src = [...cs]; for (let o = len; o < this.cols; o += len) for (const [c, st] of src) if (c + o < this.cols && cs.length < 240) { cs.push([c + o, st]); this.puff([c + o, st], true); }
    this.refresh(); this.G.follow = true;
  }
  get cols() { return this.s.bars * barOf(this.s.feel) * 2; }
  dir([c, st]) { return dirOf(((st - MID_STEP) * STEP_DEG * Math.PI) / 180, (c / this.cols) * TAU); }
  pick(e) {
    const G = this.G, r = this.ray; this.v.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); r.setFromCamera(this.v, G.stage.camera);
    const p = r.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), G.planet.R + 0.8), new THREE.Vector3()); if (!p) return null; p.normalize();
    const st = Math.round((latOf(p) * 180) / Math.PI / STEP_DEG + MID_STEP), c = Math.round((lonOf(p) / TAU) * this.cols) % this.cols; return st < MIN || st > MAX ? null : [c, st];
  }
  toggle([c, st]) {
    if (this.ear) return;   // the planet is listening
    const cs = this.s.cells, i = cs.findIndex((q) => q[0] === c && q[1] === st); this.mark();
    if (i >= 0) { cs.splice(i, 1); this.puff([c, st]); this.sound('whoosh', 0, 0.5); } else { if (cs.length >= 240) return this.say(t('full')); cs.push([c, st]); this.sound('box', stepToMidi(st, this.s.mood), 0.8); this.puff([c, st], true); }
    this.refresh();
  }
  /** Arrow keys walk a cursor over the grid; Enter or space builds a house there or takes it away. */
  arrows(e) {
    const G = this.G, step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code], sh = $('#c-sheet'); if (G.mode !== 'compose' || e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input,textarea') || (sh && !sh.classList.contains('off'))) return false;
    if (!step) { if (!this.cur || !this.hover || e.repeat || !['Enter', 'Space'].includes(e.code) || document.activeElement !== document.body) return false; G.sound(); this.toggle(this.cur); return true; }
    document.activeElement?.blur?.(); if (!this.hint) { this.hint = true; this.say(t('cKeys')); }
    const near = Math.round(((G.lonFree ?? G.lonCam) / TAU) * this.cols), at = this.cur && this.hover ? this.cur : [mod(near, this.cols), 5]; this.cur = [mod(at[0] + step[0], this.cols), clamp(at[1] + step[1], MIN, MAX)]; this.hover = { dir: this.dir(this.cur) };
    G.sound(); if (step[1]) this.sound('box', stepToMidi(this.cur[1], this.s.mood), 0.35);
    G.follow = false; const lon = (this.cur[0] / this.cols) * TAU, now = G.lonFree ?? G.lonCam, d = mod(lon - now + Math.PI, TAU) - Math.PI; if (Math.abs(d) > 0.45) G.lonFree = now + d - Math.sign(d) * 0.45; return true;
  }
  /** played on the comb, the letter keys or a MIDI keyboard: plant where the comb is now */
  live(st) {
    if (this.ear) return;
    const G = this.G; G.sound(); st = clamp(st, MIN, MAX); if (!G.follow) { G.follow = true; } this.sound('box', stepToMidi(st, this.s.mood), 0.9); G.planet.pluckTine(st); this.plucked(st);
    const c = Math.round(mod(G.tr.beatAt(), G.song.beats) * 2) % this.cols; if (this.s.cells.some((q) => q[0] === c && q[1] === st) || this.s.cells.length >= 240) return; this.mark(); this.s.cells.push([c, st]); this.puff([c, st], true); this.refresh();
  }
  sound(i, m, v) { const o = this.G.tr.orch; if (o) o.play(i, m, o.ctx.currentTime, v); }
  puff(c, up) { const G = this.G, d = this.dir(c), p = d.clone().multiplyScalar(G.planet.R + 1.5); G.fx.burst(p, d, up ? tintOf(c[1]) : new THREE.Color('#cfdcff'), up ? 26 : 10, 10, 2.2, 0.9, up ? { grav: 8 } : { soft: 1 }); }
  plucked(st) { const b = this.el.querySelector(`[data-s="${st}"]`); if (b) { b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); } }
  say(txt, ms = 3200) { const e = $('#c-say'); if (!e) return; e.textContent = txt; e.classList.add('on'); clearTimeout(this.sayT); this.sayT = setTimeout(() => e.classList.remove('on'), ms); }

  /** Sing it: the planet waits for the first note, listens until the singer stops, and finds the tempo and the length by itself. */
  async sing() {
    const G = this.G, tr = G.tr; if (this.ear) return; this.ear = { stop() {} }; this.el.querySelector('.pan').classList.remove('open'); await G.sound(); this.el.classList.add('singing'); this.say(t('singAsk'), 60000);
    const ear = this.ear, fr = [], dir = new THREE.Vector3(), gold = new THREE.Color('#ffcf5a'); let mid = null, first = 0, last = 0, run = 0, came = 0;
    const over = () => { ear.dead = true; ear.stop(); if (this.ear === ear) this.ear = null; this.el.classList.remove('singing'); };
    ear.off = () => { over(); if (ear.on && G.mode === 'compose') { this.undo(); tr.level = 4; } this.say('', 1); }; ear.done = () => { if (!first) return ear.off(); over(); this.heard(fr); };
    try {
      const stop = await listen(tr.orch.ctx, (q, at) => {
        if (!ear.on || ear.dead) return; if (G.mode !== 'compose') return ear.off(); came ||= at; const midi = q.sure > 0.6 ? q.midi : 0; fr.push({ t: at, midi, rms: q.rms }); run = midi ? run + 1 : 0; if (run > 3) last = at;
        if (!first) { if (run > 6) { first = at; tr.jump(0); this.say(t('singNow'), 90000); } else if (at - came > 20) { over(); return this.heard([]); } return; }
        if (midi) { mid = mid === null ? midi : mid + (midi - mid) * 0.01; const R = G.planet.R + 2.2; dir.copy(this.dir([mod(tr.beatAt() * 2, this.cols), clamp(6 + (midi - mid) / 1.75, MIN, MAX)])).multiplyScalar(R); G.fx.emit(dir.x, dir.y, dir.z, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, gold, 2.6, 2.4); }
        if (at - last > 2.4 || at - first > 60) ear.done();
      });
      if (ear.dead || G.mode !== 'compose') { stop(); return over(); } ear.stop = stop;
    } catch (e) { over(); return this.say(t('singNo'), 6000); }
    this.mark(); this.turnPage(); this.s.cells = []; this.refresh(); tr.level = -1; G.follow = true; ear.on = true; this.say(t('singGo'), 60000);
  }
  heard(fr) {
    const G = this.G, notes = cut(fr, 1); G.tr.level = 4; if (notes.length < 3) { this.undo(); return this.say(t('singNone'), 6000); }
    const T = grid(notes), per = barOf(this.s.feel) * 2, need = Math.ceil((notes.at(-1).c + 1) / per), bars = [4, 8, 12, 16].find((n) => n >= need) ?? 16, bpm = clamp(Math.round(30 / T / 4) * 4, 60, 208), key = keyOf(notes, this.s.mood), { mood } = key, cells = fit(notes, { cols: bars * per, mood, min: MIN, max: MAX }, key);
    const show = () => { if (G.mode !== 'compose') return; const grow = bars !== this.s.bars; Object.assign(this.s, { cells, bars, bpm, mood }); if (grow) this.rebuild(0); else this.refresh(); G.tr.jump(-0.5); G.follow = true; this.panel(); cells.forEach((c, i) => setTimeout(() => { if (G.mode === 'compose') this.puff(c, true); }, i * 30)); this.say(t('singOk'), 6000); };
    if (bars !== this.s.bars) G.ui.go(show); else show();
  }

  surprise() { const again = this.wild; this.mark(); if (!again) this.turnPage(); this.wild = true; this.s.cells = inventTune(Math.random, this.s); this.refresh(); this.G.follow = true; }
  set(k, v) {
    if (this.s[k] === v) return; const old = barOf(this.s.feel); this.s[k] = v;
    if (k === 'feel' && barOf(v) !== old) { this.s.cells = this.s.cells.filter((c) => c[0] < this.cols); this.G.ui.go(() => this.rebuild()); }
    else if (k === 'biome') this.G.ui.go(() => this.rebuild()); else if (k === 'bars') this.G.ui.go(() => this.rebuild());
    else if (k === 'bpm') { const b = this.G.tr.beatAt(); this.refresh(); this.G.tr.jump(b); } else this.refresh();
    this.panel();
  }
  panel() {
    const s = this.s, seg = (k, list, lab) => `<div class="fld"><span id="l-${k}">${t(k === 'bars' ? 'size' : k === 'biome' ? 'land' : k)}</span><div class="seg2" role="group" aria-labelledby="l-${k}">${list.map((v) => `<button data-k="${k}" data-v="${v}" aria-pressed="${s[k] === v}">${lab ? lab(v) : t(String(v))}</button>`).join('')}</div></div>`;
    const L = LETTERS[code()], open = this.el.querySelector('.pan')?.classList.contains('open');
    this.el.innerHTML = `<div class="pan ${open ? 'open' : ''}"><h2>${t('cTitle')}</h2>${seg('mood', MOOD_KEYS)}${seg('feel', FEELS)}${seg('bars', [4, 8, 12, 16], (v) => v)}
      <div class="fld"><label for="c-bpm">${t('tempo')}</label><input id="c-bpm" type="range" min="60" max="208" step="4" value="${s.bpm}"></div>
      <div class="fld"><span>${t('land')}</span><div class="lands">${BIOMES.map((b) => `<button data-k="biome" data-v="${b}" aria-pressed="${s.biome === b}" aria-label="${t(b)}" title="${t(b)}"><canvas width="96" height="96"></canvas></button>`).join('')}</div></div>
      <div class="row tools">${navigator.mediaDevices?.getUserMedia ? `<button class="link" id="c-sg">${t('sing')}</button>` : ''}<button class="link" id="c-sur">${t('surprise')}</button><button class="link" id="c-ec">${t('echo')}</button><button class="link" id="c-un">${t('undo')}</button><button class="link" id="c-cl">${t('clear')}</button><button class="link" id="c-al">${t('mine')}</button>${navigator.requestMIDIAccess ? `<button class="link" id="c-mi">${t('midi')}</button>` : ''}</div>
      <button class="btn cls" id="c-x">${t('close')}</button></div>
      <p id="c-say" class="it" aria-live="polite"></p>
      <div class="dock"><button class="btn ghost" id="c-bk">${t('back')}</button><button class="btn ghost set" id="c-set">${t('settings')}</button>${navigator.mediaDevices?.getUserMedia ? `<button class="btn main new" id="c-s2">${t('sing')}</button>` : ''}<button class="btn new" id="c-r2">${t('surprise')}</button><button class="btn main" id="c-fl">${t('flyit')}</button><button class="btn" id="c-se">${t('send')}</button><button class="btn" id="c-hu">${t('stopSing')}</button></div>
      <div class="tines">${Array.from({ length: 15 }, (_, i) => { const st = i - 1; return `<button data-s="${st}" style="--c:#${tintOf(st).getHexString()};--h:${100 - i * 3}%" aria-label="${L[mod(st, 7)]}"><span>${L[mod(st, 7)]}</span></button>`; }).join('')}</div>
      <div class="sheet off" id="c-sheet"></div>`;
    this.el.querySelectorAll('.lands canvas').forEach((c, i) => medallion(c.getContext('2d'), 48, 48, 45, seedOf(SONGS.find((q) => q.biome === BIOMES[i]).id), BIOMES[i]));
    this.el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => this.set(b.dataset.k, b.dataset.k === 'bars' ? +b.dataset.v : b.dataset.v)));
    $('#c-bpm').oninput = (e) => { this.s.bpm = +e.target.value; const b = this.G.tr.beatAt(); this.refresh(); this.G.tr.jump(b); };
    $('#c-sur').onclick = () => { this.G.sound(); this.surprise(); }; $('#c-un').onclick = () => this.undo(); $('#c-ec').onclick = () => { this.G.sound(); this.echo(); }; $('#c-cl').onclick = () => { if (!this.s.cells.length) return; this.mark(); this.turnPage(); this.s.cells = []; this.refresh(); this.say(t('kept')); }; $('#c-al').onclick = () => this.pages();
    this.bare(); $('#c-r2').onclick = $('#c-sur').onclick; if ($('#c-sg')) $('#c-sg').onclick = $('#c-s2').onclick = () => this.sing(); $('#c-hu').onclick = () => this.ear?.done?.();
    if ($('#c-mi')) $('#c-mi').onclick = () => this.midi();
    $('#c-bk').onclick = () => this.G.ui.go(() => this.G.home()); $('#c-set').onclick = () => this.el.querySelector('.pan').classList.toggle('open'); $('#c-x').onclick = () => this.el.querySelector('.pan').classList.remove('open');
    $('#c-fl').onclick = () => { if (this.s.cells.length < 4) return this.say(t('few')); this.G.sound(); this.G.ui.go(() => this.G.startFlight(this.build())); };
    $('#c-se').onclick = () => (this.s.cells.length < 4 ? this.say(t('few')) : this.sheet());
    this.el.querySelectorAll('.tines button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.live(+b.dataset.s); })); this.el.querySelectorAll('.tines button').forEach((b) => b.addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.live(+b.dataset.s); } }));
  }
  /** The album: a page for every planet made here, the latest first. */
  pages() {
    const e = $('#c-sheet'), list = this.album(); if (!list.length) return this.say(t('mineNone')); this.el.querySelector('.pan').classList.remove('open'); e.classList.remove('off');
    e.innerHTML = `<div class="card album"><h2>${t('mine')}</h2><p class="small">${t('mineInfo')}</p><ul></ul><div class="row"><button class="btn main" id="a-n">${t('mineNew')}</button><button class="link" id="p-x">${t('close')}</button></div></div>`;
    const ul = e.querySelector('ul'); for (const q of list) {
      const li = document.createElement('li'), b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span'), x = document.createElement('button'); c.width = c.height = 150; medallion(c.getContext('2d'), 75, 75, 70, seedOf(q.id), q.biome);
      n.textContent = q.name || t('unnamed'); b.className = 'pg'; b.append(c, n); if (q.id === this.id) b.setAttribute('aria-current', 'true'); b.onclick = () => (q.id === this.id ? this.escape() : this.G.ui.go(() => this.open(q)));
      x.className = 'rm'; x.textContent = '×'; x.setAttribute('aria-label', `${t('mineRm')} ${n.textContent}`); x.onclick = () => { if (!x.classList.contains('sure')) { x.classList.add('sure'); x.textContent = t('mineRm'); setTimeout(() => { x.classList.remove('sure'); x.textContent = '×'; }, 2600); return; }
        this.G.store.set('mine', this.album().filter((k) => k.id !== q.id)); if (q.id === this.id) { this.id = null; this.sig = this.data(); } li.remove(); if (!this.album().length) this.escape(); };
      li.append(b, x); ul.append(li);
    }
    $('#a-n').onclick = () => { this.escape(); if (this.s.cells.length) $('#c-cl').click(); }; $('#p-x').onclick = () => this.escape(); e.onclick = (ev) => { if (ev.target === e) this.escape(); }; $('#a-n').focus({ preventScroll: true });
  }
  url() { return `${location.origin}${location.pathname}#p=${encodePlanet(this.s)}`; }
  sheet() {
    const e = $('#c-sheet'); e.classList.remove('off'); this.s.bar = barOf(this.s.feel);
    e.innerHTML = `<form class="card"><h2>${t('sendT')}</h2><label for="p-n">${t('pname')}</label><input id="p-n" maxlength="36" autocomplete="off"><label for="p-m">${t('pmsg')}</label><textarea id="p-m" rows="3" maxlength="180"></textarea><p class="small">${t('linkInfo')}</p><div class="row"><button class="btn main" id="p-c">${t('copy')}</button>${navigator.share ? `<button type="button" class="link" id="p-s">${t('share')}</button>` : ''}<button type="button" class="link" id="p-i">${t('card')}</button><button type="button" class="link" id="p-a">${t('music')}</button><button type="button" class="link" id="p-r">${t('paper')}</button><button type="button" class="link" id="p-x">${t('close')}</button></div></form>`;
    const n = $('#p-n'), m = $('#p-m'); n.value = this.s.name; m.value = this.s.msg; const up = () => { this.s.name = n.value.trim(); this.s.msg = m.value.trim(); this.save(); }; n.oninput = m.oninput = up;
    e.querySelector('form').onsubmit = async (ev) => { ev.preventDefault(); up(); const u = this.url(); try { await navigator.clipboard.writeText(u); } catch { const x = document.createElement('textarea'); x.value = u; e.append(x); x.select(); document.execCommand('copy'); x.remove(); } $('#p-c').textContent = t('copied'); setTimeout(() => { if ($('#p-c')) $('#p-c').textContent = t('copy'); }, 1800); };
    if ($('#p-s')) $('#p-s').onclick = () => { up(); navigator.share({ title: this.s.name || 'Pozytywka', url: this.url() }).catch(() => {}); };
    $('#p-i').onclick = async () => { up(); this.hover = null; const b = await card(this.G, { name: this.s.name, msg: this.s.msg, seed: seedOf(this.s.name + 'karta'), biome: this.s.biome, url: this.url() }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'pozytywka.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
    $('#p-a').onclick = () => { up(); this.G.saveMusic($('#p-a'), this.build()); }; this.G.ui.filmable($('#p-a'), () => { up(); const G = this.G, song = this.build(), idx = G.idx; this.escape(); G.home(idx, song); return { song, name: song.name || t('unnamed'), msg: song.msg, after: () => G.openComposer(song) }; });
    $('#p-r').onclick = () => { up(); this.G.savePaper($('#p-r'), this.build()); };
    $('#p-x').onclick = () => this.escape(); e.onclick = (ev) => { if (ev.target === e) this.escape(); }; n.focus({ preventScroll: true });
  }
  escape() { if (this.ear?.off) return this.ear.off(); const e = $('#c-sheet'); if (e && !e.classList.contains('off')) { e.classList.add('off'); return; } const p = this.el.querySelector('.pan.open'); if (p) p.classList.remove('open'); }
  async midi() {
    try {
      const a = await navigator.requestMIDIAccess(); if (!a.inputs.size) return this.say(t('midiNo'));
      const on = (m) => { const [s, n, v] = m.data; if ((s & 0xf0) !== 0x90 || !v || this.G.mode !== 'compose') return; let best = 0, bd = 99; for (let st = MIN; st <= MAX; st++) { let q = Math.abs(stepToMidi(st, this.s.mood) - n); while (q > 14) q -= 12; if (q < bd) { bd = q; best = st; } } this.live(best); };
      for (const i of a.inputs.values()) i.onmidimessage = on; this.say(t('midiOn'), 5000);
    } catch { this.say(t('midiNo')); }
  }
}
