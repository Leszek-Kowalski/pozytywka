import { clamp } from './util.js';
export class Input {
  constructor(el) {
    this.keys = new Set(); this.throwQ = 0; this.kind = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; this.steerT = 0; this.touchBoost = false; this.onPause = () => {}; this.onPadMenu = () => {}; this.enabled = false; this.prev = [];
    addEventListener('keydown', (e) => { if (e.target.matches?.('input,textarea')) return; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code) && this.enabled) e.preventDefault(); if (e.repeat) return; this.keys.add(e.code); this.kind = 'keys'; if (e.code === 'Space' && this.enabled) this.throwQ++; if (e.code === 'Escape' || e.code === 'KeyP') this.onPause(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    this.touches = new Map();
    el.addEventListener('pointerdown', (e) => { if (!this.enabled) return; if (e.pointerType !== 'mouse') this.kind = 'touch'; else { this.throwQ++; return; } this.touches.set(e.pointerId, { x0: e.clientX, x: e.clientX, y0: e.clientY, y: e.clientY, t: performance.now(), moved: 0 }); });
    addEventListener('pointermove', (e) => { const q = this.touches.get(e.pointerId); if (q) { q.x = e.clientX; q.y = e.clientY; q.moved = Math.max(q.moved, Math.abs(q.x - q.x0)); const lim = Math.min(innerWidth * 0.16, 90); if (Math.abs(q.x - q.x0) > lim) q.x0 = q.x - Math.sign(q.x - q.x0) * lim; } });
    const up = (e) => { const q = this.touches.get(e.pointerId); if (!q) return; this.touches.delete(e.pointerId); if (q.moved < 14 && performance.now() - q.t < 320) this.throwQ++; };
    addEventListener('pointerup', up); addEventListener('pointercancel', (e) => this.touches.delete(e.pointerId));
  }
  read() {
    const k = this.keys; let steer = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0), thr = k.has('ArrowDown') || k.has('KeyS') ? -1 : 0, boost = k.has('ArrowUp') || k.has('KeyW') || k.has('ShiftLeft') || k.has('ShiftRight') || this.touchBoost;
    const lim = Math.min(innerWidth * 0.16, 90); let up = 0;
    for (const q of this.touches.values()) { const d = (q.x - q.x0) / lim; if (Math.abs(d) > Math.abs(steer)) steer = Math.sign(d) * Math.max(0, Math.abs(d) - 0.06); up = Math.max(up, q.y0 - q.y); }
    if (up > 110) boost = true;
    const p = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null;
    if (p) {
      const x = p.axes[0] || 0, b = p.buttons.map((q) => q.pressed), hit = (i) => b[i] && !this.prev[i];
      if (Math.abs(x) > 0.14) { steer = Math.sign(x) * ((Math.abs(x) - 0.14) / 0.86) ** 1.25; this.kind = 'pad'; }
      if (b[14]) steer = -1; if (b[15]) steer = 1; if ((p.buttons[7]?.value ?? 0) > 0.2 || b[5] || b[1]) boost = true; if ((p.buttons[6]?.value ?? 0) > 0.2) thr = -1;
      if (hit(0) || hit(2)) { this.kind = 'pad'; if (this.enabled) this.throwQ++; else this.onPadMenu('ok'); }
      if (hit(9)) this.onPause(); if (!this.enabled) { if (hit(14)) this.onPadMenu('prev'); if (hit(15)) this.onPadMenu('next'); if (hit(12)) this.onPadMenu('up'); if (hit(13)) this.onPadMenu('down'); if (hit(1)) this.onPadMenu('back'); }
      this.prev = b;
    }
    const n = this.throwQ; this.throwQ = 0; return { steer: clamp(steer, -1, 1), throttle: thr, boost, throws: n };
  }
}
