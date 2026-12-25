import { clamp } from './util.js';
/** Keys, touch and gamepads for one or two players. With two, the left hand (or half of the screen) flies the first sleigh. */
const KEYS = { all: { l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW', 'ShiftLeft', 'ShiftRight'], down: ['ArrowDown', 'KeyS'], go: ['Space'] }, 0: { l: ['KeyA'], r: ['KeyD'], up: ['KeyW', 'ShiftLeft'], down: ['KeyS'], go: ['Space'] }, 1: { l: ['ArrowLeft'], r: ['ArrowRight'], up: ['ArrowUp', 'ShiftRight'], down: ['ArrowDown'], go: ['Enter', 'NumpadEnter'] } };
const OURS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
export class Input {
  /** A small tick in the hand: the gamepad's own motors, or the phone's. `ms` can be a pattern. */
  feel(ms, power = 0.4, k = 0) {
    const one = Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms;
    if (this.kind === 'pad') { const pads = [...(navigator.getGamepads?.() ?? [])].filter((g) => g?.connected), p = this.duo ? (pads.length > 1 ? pads[k] : k ? pads[0] : null) : pads[0]; p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: Math.max(40, one * 2), weakMagnitude: Math.min(1, power * 1.4), strongMagnitude: power * 0.6 })?.catch?.(() => {}); }
    else if (this.kind === 'touch') navigator.vibrate?.(ms);
  }
  constructor(el) {
    this.keys = new Set(); this.q = [0, 0]; this.kind = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; this.touchBoost = false; this.onPause = () => {}; this.onPadMenu = () => {}; this.enabled = false; this.duo = false; this.prev = [];
    addEventListener('keydown', (e) => {
      if (e.target.matches?.('input,textarea')) return; if (this.enabled && (OURS.includes(e.code) || (this.duo && KEYS[1].go.includes(e.code)))) e.preventDefault(); if (e.repeat) return; this.keys.add(e.code); this.kind = 'keys';
      if (this.enabled) for (const k of [0, 1]) if ((this.duo ? KEYS[k] : k ? { go: [] } : KEYS.all).go.includes(e.code)) this.q[k]++;
      if (e.code === 'Escape' || e.code === 'KeyP') this.onPause();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    this.touches = new Map(); const side = (e) => (this.duo ? +(innerWidth > innerHeight ? e.clientX > innerWidth / 2 : e.clientY > innerHeight / 2) : 0);
    el.addEventListener('pointerdown', (e) => { if (!this.enabled) return; if (e.pointerType !== 'mouse') this.kind = 'touch'; else { this.q[side(e)]++; return; } this.touches.set(e.pointerId, { k: side(e), x0: e.clientX, x: e.clientX, y0: e.clientY, y: e.clientY, t: performance.now(), moved: 0 }); });
    addEventListener('pointermove', (e) => { const q = this.touches.get(e.pointerId); if (q) { q.x = e.clientX; q.y = e.clientY; q.moved = Math.max(q.moved, Math.abs(q.x - q.x0)); const lim = this.lim; if (Math.abs(q.x - q.x0) > lim) q.x0 = q.x - Math.sign(q.x - q.x0) * lim; } });
    const up = (e) => { const q = this.touches.get(e.pointerId); if (!q) return; this.touches.delete(e.pointerId); if (q.moved < 14 && performance.now() - q.t < 320) this.q[q.k]++; };
    addEventListener('pointerup', up); addEventListener('pointercancel', (e) => this.touches.delete(e.pointerId));
  }
  get lim() { return Math.min(innerWidth * (this.duo ? 0.09 : 0.16), 90); }
  clear() { this.q = [0, 0]; this.touches.clear(); }
  read(k = 0) {
    const K = this.duo ? KEYS[k] : KEYS.all, on = (n) => K[n].some((c) => this.keys.has(c)); let steer = on('r') - on('l'), thr = on('down') ? -1 : 0, boost = on('up') || (this.touchBoost && !this.duo), up = 0; const lim = this.lim;
    for (const q of this.touches.values()) { if (q.k !== k) continue; const d = (q.x - q.x0) / lim; if (Math.abs(d) > Math.abs(steer)) steer = Math.sign(d) * Math.max(0, Math.abs(d) - 0.06); up = Math.max(up, q.y0 - q.y); }
    if (up > 110) boost = true;
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected) : [], p = this.duo ? (pads.length > 1 ? pads[k] : k === 1 ? pads[0] : null) : pads[0];   // a single pad goes to the second player, the first one has the keys
    if (p) {
      const x = p.axes[0] || 0, b = p.buttons.map((q) => q.pressed), was = this.prev[p.index] ?? [], hit = (i) => b[i] && !was[i];
      if (Math.abs(x) > 0.14) { steer = Math.sign(x) * ((Math.abs(x) - 0.14) / 0.86) ** 1.25; this.kind = 'pad'; }
      if (b[14]) steer = -1; if (b[15]) steer = 1; if ((p.buttons[7]?.value ?? 0) > 0.2 || b[5] || b[1]) boost = true; if ((p.buttons[6]?.value ?? 0) > 0.2) thr = -1;
      if (hit(0) || hit(2)) { this.kind = 'pad'; if (this.enabled) this.q[k]++; else this.onPadMenu('ok'); }
      if (hit(9)) this.onPause(); if (!this.enabled) { if (hit(14)) this.onPadMenu('prev'); if (hit(15)) this.onPadMenu('next'); if (hit(12)) this.onPadMenu('up'); if (hit(13)) this.onPadMenu('down'); if (hit(1)) this.onPadMenu('back'); }
      this.prev[p.index] = b;
    }
    const n = this.q[k]; this.q[k] = 0; return { steer: clamp(steer, -1, 1), throttle: thr, boost, throws: n };
  }
}
