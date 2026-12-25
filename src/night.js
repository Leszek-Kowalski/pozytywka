// Goodnight: the spring of the music box runs down, the band goes home, and the windows go dark one by one.
import { t } from './i18n.js';
import { clamp, smooth } from './util.js';

const LONG = 48, LAST = 5;

export class Goodnight {
  constructor(G) { this.G = G; this.due = 0; this.on = false; this.over = false; }
  /** Minutes until the spring starts to run down: 0 is now, null forgets about it. */
  set(min) { this.due = min === null ? 0 : performance.now() + min * 60000; }
  clear() { this.due = 0; this.on = this.over = false; }
  start() {
    const G = this.G; this.on = true; this.over = false; this.due = 0; this.s = 0; this.nextRate = 0; G.cineWant = 0; G.tr.guest = false; G.tr.isLit = (n) => G.planet.houses[n.i]?.target > 0.5;
    const hs = G.planet.houses; G.tr.level = 5; hs.forEach((h) => { h.target = 1; }); const lit = hs.map((h) => ({ h, r: Math.random() })).sort((a, b) => a.r - b.r), n = lit.length; this.off = lit.map(({ h }, i) => ({ h, at: LONG * (i < n - LAST ? 0.12 + (0.7 * i) / Math.max(1, n - LAST) : 0.84 + (0.15 * (i - n + LAST)) / LAST) }));
    G.ui.caption(t('night'), t('nightT'));
  }
  /** Returns true while the night is in charge of the concert. */
  update(dt) {
    const G = this.G; if (this.due && !this.on && performance.now() >= this.due) this.start(); if (!this.on) return false; if (this.over) return true; this.s += dt; const k = clamp(this.s / LONG);
    while (this.off.length && this.off[0].at <= this.s) { const { h } = this.off.shift(); h.target = 0; h.pulse = 0.5; }
    if (this.s >= this.nextRate) { this.nextRate = this.s + 0.25; G.tr.setRate(1 - 0.84 * smooth(0, 1, k) ** 1.1); G.tr.level = Math.min(G.tr.level, Math.ceil(5 * (1 - k * 2.2))); if (G.tr.level < 0) G.tr.level = 0; }
    G.stage.mEnd.uniforms.fade.value = 0.42 * smooth(0.45, 1, k); G.joyWant = 1 - smooth(0, 0.8, k); G.lat += (0.3 - G.lat) * Math.min(1, dt * 0.4);
    if (k >= 1) { this.over = true; G.tr.setRate(0.0001); G.chime(3, 0.35); G.ui.lock?.release().catch(() => {}); G.ui.lock = null; G.ui.caption(t('nightEnd'), t('nightWake'), true); }
    return true;
  }
}
