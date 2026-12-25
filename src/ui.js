import { SONGS } from './songs.js';
import { Goodnight } from './night.js';
import { CLEF, BIOME, tintOf } from './planet.js';
import { medallion } from './wycinanka.js';
import { t, code, lang, setLang } from './i18n.js';
import { TAU, lonOf, latOf, mod, clamp } from './util.js';

const $ = (s, r = document) => r.querySelector(s);
const I = {
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>', mute: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9.5 5 5m0-5-5 5"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>', star: '<svg viewBox="-12 -12 24 24"><path d="M0-11 2.6-6.3 7.8-7.8 6.3-2.6 11 0 6.3 2.6 7.8 7.8 2.6 6.3 0 11-2.6 6.3-7.8 7.8-6.3 2.6-11 0-6.3-2.6-7.8-7.8-2.6-6.3Z"/></svg>', boost: '<svg viewBox="0 0 24 24"><path d="m6 13 6-6 6 6M6 19l6-6 6 6"/></svg>',
};
const seedOf = (id) => [...id].reduce((a, c) => a * 33 + c.charCodeAt(0), 5) >>> 0;

export class UI {
  constructor(G) {
    this.G = G; this.root = $('#ui');
    this.root.innerHTML = `
      <section class="view off" id="home"><div class="copy"><h1>Pozytywka</h1><p class="tag it"></p><div class="song"><h2></h2><p></p><p class="goal it"></p></div><div class="row"><button class="btn main" id="fly"></button><button class="btn" id="mk"></button><i class="brk"></i><button class="link" id="du"></button><button class="link" id="cc"></button><button class="link" id="dy"></button><button class="link" id="fl" hidden></button></div></div><div class="shelf"></div></section>
      <section class="view off" id="conc"><div class="cap"><h2></h2><p></p></div><div class="end"><span id="gnl"></span><button class="link" data-m="0"></button><button class="link" data-m="15"></button><button class="link" data-m="30"></button><button class="btn" id="cs"></button></div></section>
      <section class="view off" id="hud"><div class="cnt"><canvas width="180" height="180"></canvas><div><b></b><div class="band"><i></i><i></i><i></i><i></i><i></i></div></div></div><p id="toast" class="it" aria-live="polite"></p><p id="pop"></p><div id="learn" hidden></div><canvas id="strip"></canvas><button class="tbtn" id="tb" aria-label="Boost">${I.boost}</button></section>
      <section class="view off" id="result"><div class="box"></div></section>
      <section class="view off" id="pausev"><div class="card"></div></section>
      <section class="view" id="boot"><div><h1>Pozytywka</h1><p class="tag it"></p><button class="btn main" id="wind"></button></div></section>
      <div class="top"><button class="ic" id="lang"></button><button class="ic" id="snd"></button><button class="ic" id="pz" hidden>${I.pause}</button></div>`;
    this.views = ['conc', 'home', 'hud', 'result', 'pausev', 'boot'];
    this.strip = new Strip($('#strip'), G);
    $('#fly').onclick = () => { G.sound(); if (this.unwrap()) return; this.go(() => G.startFlight(G.song.custom ? G.song : SONGS[G.idx], false)); };
    $('#du').onclick = () => { G.sound(); this.go(() => G.startFlight(G.song.custom ? G.song : SONGS[G.idx], true)); };
    $('#mk').onclick = () => { G.sound(); G.openComposer?.(G.song.custom ? G.song : undefined); };
    $('#dy').onclick = () => { G.sound(); this.go(() => G.today()); };
    $('#cc').onclick = () => { G.sound(); this.concert(true); }; $('#cs').onclick = () => this.concert(false); this.night = G.night = new Goodnight(G); $('#conc').querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const m = +b.dataset.m; if (b.getAttribute('aria-pressed') === 'true') { this.night.set(null); this.nightMark(-1); return; } this.night.set(m); this.nightMark(m); if (m) this.caption(t('night'), t('nightIn', { n: m })); })); document.getElementById('c').addEventListener('click', () => { if (this.night.over) this.concert(false); }); const wake = () => { if (!G.concert) return; this.root.classList.add('stir'); clearTimeout(this.stirT); this.stirT = setTimeout(() => this.root.classList.remove('stir'), 3200); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake); addEventListener('keydown', (e) => { if (G.concert && e.code === 'Escape') this.concert(false); });
    $('#lang').onclick = () => { setLang(lang ? 0 : 1); this.texts(); };
    $('#snd').onclick = () => { G.sound(); G.setMuted(!G.muted); this.icons(); };
    $('#pz').onclick = () => G.setPaused(!G.paused);
    $('#wind').onclick = () => this.wind();
    const tb = $('#tb'), b = (v) => (e) => { e.preventDefault(); G.input.touchBoost = v; }; tb.addEventListener('pointerdown', b(true)); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) tb.addEventListener(e, b(false));
    addEventListener('keydown', (e) => { if (G.mode !== 'home' || this.booting || G.concert || e.target.matches('input,textarea')) return; if (e.code === 'ArrowRight') this.pick(G.idx + 1); if (e.code === 'ArrowLeft') this.pick(G.idx - 1); });
    G.input.onPadMenu = (a) => this.pad(a);
    this.booting = true; this.texts(); this.icons();
  }
  show(...ids) { this.shown = ids; for (const v of this.views) $('#' + v)?.classList.toggle('off', !ids.includes(v)); $('#pz').hidden = !ids.includes('hud'); this.root.classList.toggle('touch', this.G.input.kind === 'touch'); }
  hello() { const G = this.G, k = G.season?.(); return k === 'new' ? t('newYear', { y: G.newYear() }) : k === 'kings' ? t('kings') : k === 'xmas' ? t('xmas') : t('tagline'); }
  icons() { const s = $('#snd'); s.innerHTML = this.G.muted ? I.mute : I.sound; s.setAttribute('aria-label', t('sound')); s.setAttribute('aria-pressed', !this.G.muted); $('#pz')?.setAttribute('aria-label', t('pause')); }
  texts() {
    $('#boot .tag').textContent = this.G.echo?.rival ? this.rivalText() : this.got ? this.got.daily ? this.got.msg : t('gotT') : this.hello(); $('#home .tag').textContent = this.hello(); $('#wind').textContent = t(this.G.parcel?.on ? 'unwrap' : 'windup'); this.flyText(); $('#mk').textContent = t('compose'); $('#mk').hidden = !this.G.openComposer; $('#cc').textContent = t('concert'); this.dayText(); $('#du').textContent = t('duo'); $('#cs').textContent = t('stop'); $('#gnl').textContent = t('night'); $('#conc').querySelectorAll('[data-m]').forEach((b) => { b.textContent = +b.dataset.m ? `${b.dataset.m} min` : t('nightNow'); b.setAttribute('aria-label', `${t('night')}: ${b.textContent}`); }); $('#lang').textContent = lang ? 'EN' : 'PL'; $('#lang').setAttribute('aria-label', lang ? 'English' : 'Polski');
    if (this.G.song) this.songText(this.G.song); this.extraTexts?.();
  }
  get sealed() { const G = this.G; return !!(G.parcel?.on && !G.parcel.going && G.song?.daily && !this.booting); }
  dayText() { const w = !!this.G.waiting?.(), b = $('#dy'); b.textContent = t(w ? 'giftL' : 'day'); b.classList.toggle('gift', w); }
  flyText() { $('#fly').textContent = t(this.sealed ? 'unwrap' : 'fly'); }
  /** Pull the ribbon of a Christmas present on the home screen. */
  unwrap() { const G = this.G; if (!this.sealed || !G.unwrap()) return false; this.songText(G.song); this.flyText(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { G.globe.shake(G.planet.R, 1); G.planet.wave(G.stage.camera.position.clone().normalize(), '#ffd98a'); } this.layout(); return true; }
  songText(s) { this.root.style.setProperty('--night', BIOME[s.biome].top); $('#home h2').textContent = s.custom ? s.name || t('unnamed') : s.title[code()]; const p = $('#home .song p'); p.textContent = s.custom ? s.msg : s.biome === 'stol' ? (this.G.guests?.count ? t('table', { n: this.G.guests.count }) : t('seats0')) : s.origin[code()]; p.className = s.custom ? 'msg it' : ''; $('#mk').textContent = s.custom ? t('change') : t('compose'); this.dayText(); $('#dy').hidden = !!s.daily; const fl = $('#fl'); fl.hidden = true; if (s.custom) import('./film.js').then(async (F) => { if (!(await F.canFilm()) || this.G.song !== s || this.sealed) return; fl.textContent = t('film'); fl.hidden = false; fl.onclick = () => F.cinema(this.G, s, { name: s.name || t('unnamed'), msg: s.msg, music: (b) => this.G.saveMusic(b, s) }); }).catch(() => {}); $('#home h1').hidden = $('#home .tag').hidden = !!s.custom;
    const w = this.sealed; for (const q of ['#du', '#cc']) $(q).hidden = w; $('#mk').hidden = w || !this.G.openComposer; if (w) { $('#home h2').textContent = t('giftN'); p.textContent = t('giftM', { d: s.date }); }
  }
  /** Fade to night, do the heavy work, fade back in. */
  go(fn, ms = 260) {
    const next = (f) => { let done = false; const once = () => { if (!done) { done = true; f(); } }; requestAnimationFrame(once); setTimeout(once, 400); };   // a hidden tab draws no frames
    if (this.busy || this.G.cinema) return; this.busy = true; const u = this.G.stage.mEnd.uniforms.fade, t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); u.value = Math.max(u.value, k); if (k < 1) return next(step); next(() => { fn(); const t1 = performance.now(); const out = () => { const q = Math.min(1, (performance.now() - t1) / (ms * 1.6)); u.value = 1 - q; if (q < 1) next(out); }; next(() => next(out)); this.busy = false; }); }; step();
  }
  /** The planets wake up and play one after another, with nobody at the reins. */
  concert(on) {
    const G = this.G; if (on === !!G.concert || this.busy) return; G.concert = on; document.title = this.title ??= document.title; this.night.clear(); this.nightMark(-1); G.tr.setRate(1); this.root.classList.toggle('quiet', on);
    if (on) { navigator.wakeLock?.request('screen').then((l) => (this.lock = l)).catch(() => {}); this.go(() => { G.homeLit = false; G.home(G.song.custom ? 0 : G.idx); }); } else { this.lock?.release().catch(() => {}); this.lock = null; this.go(() => { G.homeLit = false; G.home(); }); }
  }
  nightMark(m) { $('#conc').querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.m === m)); }
  caption(h, p, stay) { const c = $('#conc .cap'); $('#conc h2').textContent = h; $('#conc p').textContent = p; c.classList.remove('in', 'stay'); void c.offsetWidth; c.classList.add(stay ? 'stay' : 'in'); }
  concertStart(s) {
    const G = this.G, len = (s.beats * 60) / s.bpm; this.show('conc'); this.layout(); G.zoom = innerWidth > innerHeight ? 0.94 : 1; G.homeLit = false; G.planet.houses.forEach((h) => (h.target = h.lit = 0)); G.joyWant = 0; G.tr.level = 0; G.tr.isLit = () => true; G.tr.jump(-s.bar); G.guestWas = G.tr.guest; G.tr.guest = false; this.cEnd = s.beats * Math.max(2, Math.ceil(48 / len));
    this.caption(s.custom ? s.name : s.title[code()], s.custom ? s.msg : s.origin[code()]);
    document.title = `♪ ${s.custom ? s.name : s.title[code()]}`;
  }
  /** The very first flight keeps the controls in sight until three houses are lit. */
  learn() {
    const G = this.G, e = $('#learn'), on = this.teach && G.mode === 'fly' && !G.paused && !G.auto && G.planet.litCount < 3; if (e.hidden === on) e.hidden = !on; if (!on) { if (this.teach && G.mode === 'fly' && G.planet.litCount >= 3) this.teach = false; return; }
    const k = G.input.kind, id = k + t('back'); if (id !== this.taught) { this.taught = id; const c = { keys: ['<kbd>←</kbd><kbd>→</kbd>', `<kbd class="w">${t('space')}</kbd>`], pad: ['<kbd class="o">L</kbd>', '<kbd class="o">✕</kbd>'], touch: ['<kbd class="o">↔</kbd>', '<kbd class="o">●</kbd>'] }[k]; e.innerHTML = `<span>${c[0]}${t(k === 'touch' ? 'lDrag' : 'lSteer')}</span><span class="th">${c[1]}${t(k === 'touch' ? 'lTap' : 'lThrow')}</span>`; }
    e.classList.toggle('now', !!G.players[0].target);
    if (G.elapsed > 25 && !e.querySelector('button')) { const b = document.createElement('button'); b.className = 'link'; b.textContent = t('help'); b.onclick = () => { G.auto = true; G.store.set('auto', true); this.toast(t('helped')); }; e.append(b); }
  }
  frame(dt, beat) {
    this.learn(); if (this.booting) { const N = this.G.song.beats; for (const h of this.G.planet.houses) h.target = mod(beat - h.note.beat, N) / N < 0.42 ? 1 : 0; }   // a silent promise: the comb leaves lights behind it
    const G = this.G; if (G.filming || !G.concert || G.mode !== 'home' || this.busy || this.night.update(dt)) return; const N = G.song.beats, l = clamp(Math.floor((beat / N) * 6), 0, 5);
    if (l > G.tr.level) { G.tr.level = l; G.joyWant = l / 5; if (l === 5) { G.tr.guest = G.guestWas; } } G.lat = (G.song.biome === 'stol' ? 0.62 : 0.26) + 0.1 * Math.sin(G.time * 0.13);
    const u = mod(beat / N, 1); G.cineWant = beat > 0 && u > 0.3 && u < 0.82 && beat < this.cEnd - N * 0.15 ? 1 : 0;
    if (beat >= this.cEnd && !G.drag) this.go(() => (G.idx === SONGS.length - 1 && !G.song.daily ? G.today() : G.home(G.idx + 1)), 900);
  }
  /** Upright screens: the music box gets the room above the words, however many words there are. */
  above() { const y = $('#home .copy').getBoundingClientRect().top, h = innerHeight, top = 0.07 * h; if (!(y > h * 0.25)) return [0, -0.24]; this.G.zoom = clamp((0.42 * h) / (y - top), 1, 1.7); return [0, (top + y) / 2 / h - 0.5]; }
  layout() { const G = this.G, wide = innerWidth > innerHeight, m = G.mode; this.G.viewOff = this.booting ? [0, wide ? -0.225 : -0.13] : G.concert ? [0, wide ? -0.03 : -0.06] : m === 'home' ? (wide ? [0.2, -0.045] : this.above()) : m === 'finale' ? G.close ? [0, 0.04] : !G.shown ? [0, 0] : wide && innerHeight <= 480 ? [-0.27, -0.02] : [0, wide ? -0.17 : -0.14] : m === 'compose' ? this.composeOff?.() ?? [0, 0] : [0, 0]; this.strip.resize(); }

  boot(got) { this.got = got; if (got || this.G.echo.rival) this.texts(); this.show('boot'); this.booting = true; const p = this.G.planet; p.houses.forEach((h) => { h.target = h.lit = 0; }); this.G.joyWant = 0; this.G.tr.setRate(0.12); this.G.tr.level = 0; this.G.lat = 0.24; this.G.zoom = innerWidth > innerHeight ? 1.52 : 1.1; this.layout(); this.onBoot?.(); }
  wind() {
    if (this.winding) return; this.winding = true; const G = this.G, b = $('#wind'); b.textContent = t('loading');
    G.sound().then(() => {
      this.booting = false; G.tr.setRate(1); G.tr.level = 5; G.joyWant = 1; G.unwrap(); setTimeout(() => { if (G.mode !== 'home' || matchMedia('(prefers-reduced-motion: reduce)').matches) return; G.globe.shake(G.planet.R, 1); G.planet.wave(G.stage.camera.position.clone().normalize(), '#ffd98a'); }, 260); const hs = G.planet.houses; hs.forEach((h, i) => setTimeout(() => { if (G.mode === 'home') { h.target = 1; h.pulse = 0.8; } }, 200 + i * 38));
      this.home(G.song);
    });
  }
  loading(k) { if (this.booting && this.winding) $('#wind').style.backgroundImage = `linear-gradient(90deg,#e8a82488 ${k * 100}%,transparent 0)`; }

  pick(i) { const n = mod(i, SONGS.length); if (n === this.G.idx && this.G.mode === 'home' && !this.G.song.custom) return; if (this.G.song.custom) history.replaceState(null, '', location.pathname); this.go(() => { this.G.store.set('last', n); this.G.home(n); }); }
  rivalText() { const r = this.G.echo.rival; return t('rival', { t: r.song.daily ? r.song.name : r.song.title[code()], m: `${Math.floor(r.d.time / 60)}:${String(r.d.time % 60).padStart(2, '0')}` }); }
  /** One line on what is still to be had on a planet you have already saved. */
  goal(s) {
    const G = this.G; if (G.echo?.rival?.song === s) return this.rivalText(); if (s.daily) { const n = G.days[s.daily]; return n ? '★'.repeat(n) + '☆'.repeat(3 - n) : ''; } const b = !s.custom && G.best[s.id]; if (!b) return !s.custom && !Object.keys(G.best).length ? t('toy') : ''; if (G.whole()) return t('golden'); const n = Math.ceil(s.notes.length * 0.2), par = G.parOf(s);
    if (b.stars < 3) { if (b.time >= par) return t('goalTime', { t: `${Math.floor(par / 60)}:${String(par % 60).padStart(2, '0')}` }); if (b.inTime < n) return t('goalGold', { n }); return t('goalBoth'); }
    return s.biome === 'stol' ? (G.guests.count < 8 ? t('goalSeats', { n: G.guests.count }) : t('tally', { n: SONGS.reduce((a, q) => a + (G.best[q.id]?.stars ?? 0), 0) })) : G.guests.found[s.id] ? t('goalDone') : t('goalGuest');
  }
  home(s) {
    if (this.booting) return; if (this.G.concert) return this.concertStart(s); this.show('home'); this.flyText(); this.G.zoom = 1; this.G.lonOff = 0; this.songText(s); $('#home .goal').textContent = this.goal(s); this.layout(); const sh = $('.shelf'); sh.innerHTML = '';
    SONGS.forEach((q, i) => {
      const b = document.createElement('button'), c = document.createElement('canvas'), best = this.G.best[q.id]; c.width = c.height = 170; medallion(c.getContext('2d'), 85, 85, 80, seedOf(q.id), q.biome); if (!best) c.style.filter = 'saturate(.75) brightness(.7)';
      b.append(c); b.setAttribute('aria-label', q.title[code()]); b.setAttribute('aria-pressed', !s.custom && i === this.G.idx); if (best) { const d = document.createElement('span'); d.className = 'st'; d.textContent = '★'.repeat(best.stars); b.append(d); } if (this.G.guests.found[q.id]) { const d = document.createElement('span'); d.className = 'gs'; b.append(d); }
      b.onclick = () => this.pick(i); sh.append(b);
    });
  }
  flight(s) {
    const G = this.G; this.show('hud'); this.layout(); this.strip.set(s); G.draughty = ['lulajze', 'silent', 'gdy', 'bog', 'shchedryk'].includes(s.id); this.lastN = -1; this.count(0, s.notes.length);
    const k = G.input.kind; this.teach = !G.duo && !G.auto && !Object.keys(G.best).length; this.taught = ''; setTimeout(() => { if (G.mode === 'fly') this.toast(t('howto')); }, 900); setTimeout(() => { if (!this.teach && G.mode === 'fly' && G.planet.litCount < 6) this.toast(t(G.duo ? (k === 'touch' ? 'duoT' : 'duoK') : k === 'touch' ? 'touch' : k === 'pad' ? 'pad' : 'keys')); }, 4300); setTimeout(() => { if (G.mode === 'fly' && G.inTime < 2) this.toast(t('gold')); }, 15000); const fl = (this.flown = {}); let wait = 60;   // at Christmas the hint waits for the star to come into view
    const lost = () => { if (this.flown !== fl || G.mode !== 'fly' || G.song !== s || G.guests.state !== 'wait') return; const x = G.season?.() === 'xmas'; if (G.paused || (x && !G.comet.seen && wait-- > 0)) return setTimeout(lost, 500); this.toast(t(x && G.comet.seen ? 'lostX' : 'lost')); }; setTimeout(lost, 24000);
  }
  count(a, b) {
    $('#hud .cnt b').textContent = `${a} / ${b}`; $('#hud .cnt b').setAttribute('aria-label', t('lit', { a, b }));
    const c = $('#hud .cnt canvas'), x = c.getContext('2d'); x.clearRect(0, 0, 180, 180); const s = this.G.song, sd = seedOf(s.id); medallion(x, 90, 90, 86, sd, s.biome, { dim: 0.78 });
    x.save(); x.beginPath(); x.moveTo(90, 90); x.arc(90, 90, 90, -TAU / 4, -TAU / 4 + TAU * Math.min(0.99999, a / b)); x.closePath(); x.clip(); if (a) medallion(x, 90, 90, 86, sd, s.biome); x.restore();
    const l = [0.12, 0.32, 0.55, 0.78, 0.9999].map((q) => a / b >= q); document.querySelectorAll('.band i').forEach((e, i) => e.classList.toggle('on', l[i]));
  }
  hud() { if (this.G.input.kind !== this._k) { this._k = this.G.input.kind; this.root.classList.toggle('touch', this._k === 'touch'); } this.strip.draw(); }
  anim(e, txt) { e.textContent = txt; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); }
  toast(txt) { const e = $('#toast'); this.anim(e, txt); e.style.animationDuration = `${Math.max(2.6, 1.2 + txt.length * 0.05)}s`; }
  /** A short golden cheer; with two players it lands in the half of the one who earned it. */
  pop(txt, pl) {
    const e = $('#pop'), wide = innerWidth > innerHeight, two = this.G.duo && pl?.sleigh; e.style.left = two && wide ? (pl.k ? '75%' : '25%') : ''; e.style.top = two && !wide ? (pl.k ? '66%' : '18%') : ''; this.anim(e, txt);
  }
  pause(p) {
    if (!p) { this.show('hud'); return; } this.show('hud', 'pausev'); const G = this.G, c = $('#pausev .card');
    c.innerHTML = `<h2>${t('pause')}</h2><div class="opts"><label><input type="checkbox" id="lp" ${G.auto ? 'checked' : ''}>${t('little')}</label><div class="row vol"><label for="vl">${t('volume')}</label><input type="range" id="vl" min="0" max="100" step="5" value="${Math.round(G.vol * 100)}"></div><div class="row" style="padding:.5rem 0"><span>${t('quality')}</span><span class="seg">${[0, 1, 2].map((i) => `<button data-q="${i}" aria-pressed="${G.stage.quality === i}">${t('q' + i)}</button>`).join('')}</span></div></div><div class="row"><button class="btn main" id="rs">${t('resume')}</button><button class="link" id="ro">${t('restart')}</button><button class="link" id="qt">${t('quit')}</button></div>`;
    $('#vl').oninput = (e) => { G.setVol(+e.target.value / 100); this.icons(); }; $('#vl').onchange = () => G.chime?.(3);
    $('#lp').onchange = (e) => { G.auto = e.target.checked; G.store.set('auto', G.auto); };
    c.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => { G.stage.scale = 1; G.stage.setQuality(+b.dataset.q); G.store.set('quality', +b.dataset.q); c.querySelectorAll('[data-q]').forEach((o) => o.setAttribute('aria-pressed', o === b)); }));
    $('#rs').onclick = () => G.setPaused(false); $('#ro').onclick = () => { G.tr.setRate(1); this.go(() => G.startFlight(G.song)); }; $('#qt').onclick = () => { G.tr.setRate(1); this.go(() => (G.song.daily ? G.home(G.idx, G.song) : G.song.custom ? G.openComposer(G.song) : G.home())); }; $('#rs').focus({ preventScroll: true });
  }
  /** Where the browser can write films, "save the music" grows into "save a film"; the music is still offered beside it. */
  filmable(btn, what) { import('./film.js').then(async (F) => { if (!(await F.canFilm()) || !btn.isConnected) return; btn.textContent = t('film'); btn.onclick = () => { const w = what(); F.cinema(this.G, w.song, { ...w, music: (b) => this.G.saveMusic(b, w.song) }); }; }).catch(() => {}); }
  finale(s) { this.show(); const G = this.G; const wide = innerWidth > innerHeight; G.zoom = G.close ? (wide ? 0.42 : 0.36) : !G.shown ? (wide ? 0.92 : 0.82) : wide ? (innerHeight <= 480 ? 1 : 1.3) : 1.12; if (s.biome === 'stol') G.lat = G.close ? 0.62 : 0.8; this.layout(); }
  result(r, s) {
    if (this.G.mode !== 'finale') return; const G = this.G, mm = `${Math.floor(r.time / 60)}:${String(r.time % 60).padStart(2, '0')}`, last = SONGS.indexOf(s) === SONGS.length - 1, need = Math.ceil(r.n * 0.2);
    $('#result .box').innerHTML = `<h2></h2>${s.custom && s.msg ? '<p class="it msg" style="font-size:1.5rem;margin-top:.6rem"></p>' : ''}<div class="stars">${[0, 1, 2].map((i) => I.star.replace('<svg', `<svg style="--i:${i}" class="${i < r.stars ? 'on' : ''}"`)).join('')}</div><p class="tm">${t('time')} ${mm}${r.time >= r.par ? ` <em>${t('starT', { t: `${Math.floor(r.par / 60)}:${String(r.par % 60).padStart(2, '0')}` })}</em>` : ''}, <span style="white-space:nowrap">${t('intimeN').toLowerCase()} ${r.inTime} / ${r.n}</span>${r.inTime < need ? ` <em>${t('starN', { n: need })}</em>` : ''}</p>${r.echo === null || r.echo === undefined ? '' : `<p class="it echo">${t((G.echo.friend ? 'rival' : 'echo') + (r.echo > 0 ? 'Won' : r.echo < 0 ? 'Lost' : 'Tie'), { n: Math.abs(r.echo) })}</p>`}${r.each ? `<p class="each"><i style="--c:#c81e3a"></i>${r.each[0]} <i style="--c:#0e8f63"></i>${r.each[1]}</p><p class="it">${t(r.each[0] > r.each[1] ? 'duoRed' : r.each[1] > r.each[0] ? 'duoGreen' : 'duoTie')}</p>` : ''}${s.custom ? '' : `<p class="it gl">${G.whole() && !G.store.get('golden') ? (G.store.set('golden', 1), t('golden')) : s.biome === 'stol' ? t(G.guests.count === 8 ? 'all' : G.guests.count ? 'seats' : 'seats0') : t(G.guests.state === 'ride' ? 'came' : G.guests.found[s.id] ? 'atTable' : 'left')}</p>`}<div class="row"><button class="btn main" id="nx"></button><button class="btn" id="ag">${t('again')}</button><i class="brk"></i><button class="link" id="hm">${t('home')}</button><button class="link" id="ms">${t('music')}</button><button class="link" id="pp">${t('paper')}</button>${G.echo.link() ? `<button class="link" id="ch">${t('dare')}</button>` : ''}</div>`;
    if ($('#ch')) $('#ch').onclick = () => this.dare(s, mm);
    $('#result h2').textContent = t('done', { t: s.custom ? s.name || t('unnamed') : s.title[code()] }); if (s.custom && s.msg) $('#result .msg').textContent = s.msg;
    if (s.daily) $('#nx').textContent = t('brag'); else $('#nx').textContent = s.custom ? t('compose') : last ? t('compose') : t('next'); $('#nx').onclick = () => (s.daily ? this.brag(r, s, mm) : s.custom ? G.openComposer(s) : last ? G.openComposer?.() : this.go(() => { G.idx++; G.store.set('last', G.idx); G.startFlight(SONGS[G.idx]); }));
    $('#ag').onclick = () => this.go(() => G.startFlight(s)); $('#hm').onclick = () => this.go(() => G.home()); $('#ms').onclick = () => G.saveMusic($('#ms'), s); $('#pp').onclick = () => G.savePaper($('#pp'), s); this.show('result');
    this.filmable($('#ms'), () => ({ song: s, name: s.custom ? s.name || t('unnamed') : s.title[code()], msg: s.custom ? s.msg : '' }));
    this.fitResult();
    if (innerWidth > innerHeight && innerHeight > 480) { const y = $('#result h2').getBoundingClientRect().top / innerHeight + 0.02; if (y > 0.3) { G.zoom = clamp(0.86 / y, 1.3, 2.1); G.viewOff = [0, y / 2 - 0.5]; } }   // long results push the music box up and back
    if (innerWidth <= innerHeight) { const y = $('#result h2').getBoundingClientRect().top / innerHeight, top = 0.05; if (y > 0.2) { G.zoom = clamp(0.44 / (y - top), 1.12, 2.4); G.viewOff = [0, (top + y) / 2 - 0.5]; } }   // upright: whole and clear of the title
  }
  /** Long names and wishes get smaller, and only then shorter, so that the buttons and the title stay on the screen. */
  fitResult() {
    const box = $('#result .box'), h = $('#result h2'), m = $('#result .msg'), low = innerWidth > innerHeight && innerHeight <= 480, room = low ? innerHeight - 18 : innerHeight * (innerWidth > innerHeight ? 0.62 : 0.7), over = () => box.offsetHeight > room;
    const px = (e) => parseFloat(getComputedStyle(e).fontSize), step = (e, min) => { for (let f = px(e); over() && f > min; ) { f = Math.max(min, f - 1); e.style.fontSize = `${f}px`; } };
    if (m) { m.style.lineHeight = 1.25; step(m, 16); } step(h, 22); if (m && over()) { m.classList.add('cut'); }
  }
  /** Send this very flight as a link, for a friend to race. */
  async dare(s, mm) {
    const text = t('dareT', { t: s.daily ? s.name : s.title[code()], m: mm }), url = this.G.echo.link(), b = $('#ch'); if (navigator.share && matchMedia('(pointer: coarse)').matches) return void navigator.share({ text, url }).catch(() => {});
    try { await navigator.clipboard.writeText(`${text}\n${url}`); b.textContent = t('dareOk'); } catch { b.textContent = t('musicNo'); } setTimeout(() => { if (b.isConnected) b.textContent = t('dare'); }, 2600);
  }
  /** Today's flight as a few lines to send: one square for every two bars, yellow where most of the houses were lit in time. */
  async brag(r, s, mm) {
    const w = s.bar * 2, sq = Array.from({ length: s.bars / 2 }, (_, k) => { const hs = this.G.planet.houses.filter((h) => Math.floor(h.note.beat / w) === k); return hs.filter((h) => h.gold).length * 2 > hs.length ? '🟨' : '⬜'; }).join('');
    const text = `Pozytywka: ${s.name}\n${'⭐'.repeat(r.stars)} ${mm}\n${sq}`, url = `${location.origin}${location.pathname}#day`, b = $('#nx');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return void navigator.share({ text, url }).catch(() => {});
    try { await navigator.clipboard.writeText(`${text}\n${url}`); b.textContent = t('copied'); } catch { b.textContent = t('musicNo'); } setTimeout(() => { if (b.isConnected) b.textContent = t('brag'); }, 1800);
  }
  pad(a) {
    const G = this.G; if (this.booting) { if (a === 'ok') this.wind(); return; }
    if (G.mode === 'home' && this.shown.includes('home')) { if (a === 'next') this.pick(G.idx + 1); else if (a === 'prev') this.pick(G.idx - 1); else if (a === 'ok') $('#fly').click(); return; }
    if (G.concert) { if (a === 'ok' || a === 'back') this.concert(false); return; }
    if (G.paused && (a === 'ok' || a === 'back')) return G.setPaused(false); if (this.shown.includes('result')) { if (a === 'ok') $('#nx').click(); if (a === 'back') $('#hm').click(); }
  }
}

/** The carol as sheet music, doubling as the map: houses are notes, the sleigh and the comb move along it. */
class Strip {
  constructor(c, G) { this.c = c; this.G = G; this.x = c.getContext('2d'); this.pings = []; }
  resize() { const d = Math.min(2, devicePixelRatio || 1), r = this.c.getBoundingClientRect(); this.w = r.width; this.h = r.height; this.c.width = r.width * d; this.c.height = r.height * d; this.d = d; }
  set(s) { this.s = s; this.pings = new Array(s.notes.length).fill(0);
    // short notes inside one beat share a beam, as they would on paper
    this.beam = s.notes.map(() => null); let g = []; const close = () => { if (g.length > 1 && new Set(g.map((n) => n.beat)).size > 1) { const up = g.reduce((a, n) => a + n.step, 0) / g.length < 6 ? -1 : 1; for (const n of g) this.beam[n.i] = { g, up }; } g = []; };
    for (const n of s.notes) { if (n.dur >= 1 || (g.length && Math.floor(n.beat) !== Math.floor(g[0].beat))) close(); if (n.dur < 1) g.push(n); } close(); this.resize(); }
  ping(i, lit) { this.pings[i] = lit ? 1 : 0.35; }
  /** On a narrow screen only the part around the sleigh is shown. */
  px(lon) { const l = this.h * 0.62, W = this.w - l - 8; if (this.w >= 620) return l + mod(lon / TAU, 1) * W; const span = Math.max(0.28, 0.42 * (40 / Math.max(40, this.s.notes.length))), d = mod((lon - lonOf(this.G.sleigh.p)) / TAU + 0.5, 1) - 0.5; return l + W * (0.42 + d / span); }
  py(step) { return this.h * 0.52 - (step - 6) * this.u; }
  draw() {
    const { x, w, h, d, s, G } = this; if (!w || !s) return; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); this.u = Math.min(h * 0.062, 5.6);
    x.strokeStyle = '#f7e6c4aa'; x.lineWidth = 1; x.beginPath(); for (const k of [2, 4, 6, 8, 10]) { x.moveTo(4, this.py(k)); x.lineTo(w - 4, this.py(k)); } const nb = s.beats / s.bar; for (let b = 1; b <= nb; b++) { const q = this.px((b / nb) * TAU * 0.99999) - 3; if (q < h * 0.5) continue; x.moveTo(q, this.py(2)); x.lineTo(q, this.py(10)); } x.stroke();
    x.strokeStyle = '#f0b93a'; x.lineWidth = 1.9; x.lineJoin = 'round'; x.beginPath(); CLEF.forEach(([a, b], i) => { const X = h * 0.24 + a * this.u, Y = this.py(b + 2); if (!i) x.moveTo(X, Y); else { const [pa, pb] = CLEF[i - 1]; x.quadraticCurveTo(h * 0.24 + pa * this.u, this.py(pb + 2), (X + h * 0.24 + pa * this.u) / 2, (Y + this.py(pb + 2)) / 2); } }); x.stroke();
    const cb = mod(G.tr.beatAt() / s.beats, 1) * TAU, cx = this.px(cb); const cv = cx > h * 0.5 && cx < w; const g = x.createLinearGradient(cx - 34, 0, cx, 0); g.addColorStop(0, '#ffb84e00'); g.addColorStop(1, '#ffb84e55'); if (cv) { x.fillStyle = g; x.fillRect(cx - 34, 2, 34, h - 4); x.fillStyle = '#ffd77a'; x.fillRect(cx - 1, 2, 2, h - 4); }
    for (const n of s.notes) {
      if (w < 620) { const q = this.px(n.lon) + 4; if (q < h * 0.5 || q > w + 8) continue; }
      const H = G.planet.houses[n.i], lit = H.target > 0.5, X = this.px(n.lon) + 4, Y = this.py(n.step); this.pings[n.i] *= 0.92; const p = this.pings[n.i], r = this.u * (1.02 + p * 0.7);
      x.globalAlpha = lit ? 1 : 0.85; x.fillStyle = x.strokeStyle = lit ? '#' + tintOf(n.step).getHexString() : '#8d97cf'; x.save(); x.translate(X, Y); x.rotate(-0.35); x.beginPath(); x.ellipse(0, 0, r * 1.22, r * 0.88, 0, 0, TAU); if (n.dur >= 2) { x.lineWidth = 1.6; x.stroke(); } else x.fill(); x.restore();
      if (n.dur < 4) { const bm = this.beam[n.i], up = bm ? bm.up : n.step < 6 ? -1 : 1, sx = X - up * this.u * 1.05; let sy = Y + up * this.u * 5.4; x.lineWidth = 1.3; x.beginPath();
        if (bm) { sy = bm.g.reduce((a, q) => (up < 0 ? Math.min(a, this.py(q.step)) : Math.max(a, this.py(q.step))), Y) + up * this.u * 4.4; const j = bm.g.indexOf(n), nx = bm.g[j + 1]; if (nx) { const ex = this.px(nx.lon) + 4 - up * this.u * 1.05; if (ex > sx) x.rect(sx, sy - (up > 0 ? 2.4 : 0), ex - sx, 2.4); } x.fill(); x.beginPath(); }
        x.moveTo(sx, Y); x.lineTo(sx, sy); if (n.dur < 1 && !bm) x.quadraticCurveTo(X - up * r * 1.05 + 5, Y + up * this.u * 4, X - up * r * 1.05 + 5, Y + up * this.u * 2.6); x.stroke(); }
      if (n.step === 0) { x.beginPath(); x.moveTo(X - r * 2, Y); x.lineTo(X + r * 2, Y); x.stroke(); } x.globalAlpha = 1;
    }
    const mark = (p, f, col, r) => { const X = this.px(lonOf(p)) + 4, Y = clamp(this.py((latOf(p) * 180) / Math.PI / 5.4 + 6), 5, h - 5), e = f.x * p.z - f.z * p.x; x.save(); x.translate(X, Y); x.rotate(Math.atan2(-f.y, e)); x.fillStyle = col; x.strokeStyle = '#0b1030'; x.lineWidth = 2; x.beginPath(); x.moveTo(r * 1.5, 0); x.lineTo(-r, r); x.lineTo(-r * 0.4, 0); x.lineTo(-r, -r); x.closePath(); x.stroke(); x.fill(); x.restore(); };
    if (G.star.on && G.star.t > 1) { const X = this.px(lonOf(G.star.d)) + 4, y = h * 0.52, r = 7 + 2 * Math.sin(G.time * 6); if (X > h * 0.5) { x.fillStyle = '#ffe9a8'; x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + G.time, q = i % 2 ? r * 0.42 : r; x.lineTo(X + Math.sin(a) * q, y + Math.cos(a) * q); } x.fill(); } }
    if (G.guests.state === 'wait') { const X = this.px(G.guests.lon) + 4, k = 0.5 + 0.5 * Math.sin(G.time * 4); if (X > h * 0.5 && X < w) { x.strokeStyle = '#ffd77a'; x.globalAlpha = 0.5 + 0.5 * k; x.lineWidth = 2; x.beginPath(); x.arc(X, 7, 4 + k * 1.5, 0, TAU); x.stroke(); x.globalAlpha = 1; } }
    if (G.draught.on) mark(G.draught.p, G.draught.f, '#7cc4ff', 6); if (G.echo?.on) mark(G.echo.p, G.echo.f, '#c9d6ff', 5); if (G.duo) mark(G.players[1].sleigh.p, G.players[1].sleigh.f, '#3fd596', 7); mark(G.sleigh.p, G.sleigh.f, '#ff5a6e', 7);
  }
}
export { medallion, seedOf };
