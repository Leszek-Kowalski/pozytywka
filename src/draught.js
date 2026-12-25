import * as THREE from 'three';
import { toyMaterial, Builder } from './gfx.js';
import { Ribbon } from './fx.js';
import { t } from './i18n.js';
import { TAU, damp, dirOf } from './util.js';

const v = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), ICE = new THREE.Color('#9fd4ff');

/** The draught (every Polish grandmother's sworn enemy) sneaks about and blows candles out. */
export class Draught {
  constructor(stage, G) {
    this.G = G; const b = new Builder(), C = '#a9cdf5', D = '#5f8fd6';
    b.ball(1.1, C, { seg: 16, scale: [1, 0.95, 1] });
    for (const s of [-1, 1]) { b.ball(0.42, '#c3defa', { at: [s * 0.62, -0.2, 0.68], seg: 10 }).ball(0.17, '#14162a', { at: [s * 0.36, 0.3, 0.98], seg: 8 }).box(0.5, 0.12, 0.14, D, { at: [s * 0.4, 0.62, 0.92], rot: [0, 0, s * 0.45] }); }
    b.torus(0.2, 0.09, D, { at: [0, -0.22, 1.12], seg: 14 }).ball(0.13, '#20244c', { at: [0, -0.22, 1.08], seg: 8 });
    for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, a = u * 7 + k * 2.1, r = 0.95 * (1 - u * 0.72); pts.push([Math.sin(a) * r, Math.cos(a) * r * 0.9, -0.3 - u * 4.6]); } b.tube(pts, 0.2, k % 2 ? D : C, { n: 34, rs: 5 }); }
    b.cone(0.5, 1.3, D, { at: [0, 1.35, -0.25], rot: [-0.5, 0, 0], seg: 10 }).ball(0.2, '#ffffff', { at: [0, 1.95, -0.6], seg: 7 });
    this.mat = toyMaterial(); this.mesh = new THREE.Mesh(b.build(), this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; stage.scene.add(this.mesh);
    this.trail = new Ribbon(stage, '#5aa0ff', 0.7, 40); this.p = new THREE.Vector3(0, 0, 1); this.f = new THREE.Vector3(1, 0, 0); this.on = false; this.hide();
  }
  hide() { this.on = false; this.flee = 0; this.mesh.visible = false; this.trail.mesh.visible = false; }
  spawn() {
    const G = this.G, lit = G.planet.houses.filter((h) => h.target > 0.5 && !h.gold); if (lit.length < 4) return;
    this.on = true; this.flee = 0; this.blow = 0; this.victim = null; for (let i = 0; i < 12; i++) { dirOf(0.75 * (Math.random() < 0.5 ? -1 : 1), Math.random() * TAU, this.p); if (this.p.distanceTo(G.nearest(this.p).p) * G.planet.R > 45) break; } this.f.set(0.3, -this.p.y, 0.2).normalize(); this.mesh.visible = this.trail.mesh.visible = true; this.trail.reset(); this.scale = 0.01;
    if (!G.store.get('draught', 0)) G.store.set('draught', 1); G.ui.toast(t('draught'), 'd'); G.tr.orch?.play('whoosh', 0, G.tr.orch.ctx.currentTime, 1.4, 1, -12);
  }
  /** Called when the player throws: returns true if the draught was close enough to be scared off. */
  shoo(s) { if (!this.on || this.flee) return false; if (this.p.distanceTo(s.p) * this.G.planet.R > 14) return false; this.scare(); return true; }
  scare() {
    const G = this.G; this.flee = 1; this.victim = null; G.ui.pop(t('draughtGone')); G.fx.burst(v.copy(this.mesh.position), this.p, ICE, 60, 13, 1.5, 1.4, { grav: 3 }); G.fx.burst(v, this.p, ICE, 16, 6, 3, 1.5, { soft: 1 });
    const o = G.tr.orch; if (o) { const n = o.ctx.currentTime; [0, 1, 2, 3].forEach((i) => o.play('bells', 0, n + i * 0.09, 1.4)); o.play('whoosh', 0, n, 1.5, 1, 5); }
  }
  update(dt, time) {
    const G = this.G, pl = G.planet;
    if (!this.on) { if (!G.draughty) return; G.nextDraught -= dt; if (G.nextDraught < 0) { const f = pl.litCount / pl.houses.length; G.nextDraught = 5; if (f > 0.25 && f < 0.93) { this.spawn(); G.nextDraught = 22; } } return; }
    this.scale = damp(this.scale, this.flee ? 0 : 1, this.flee ? 1.6 : 3, dt);
    if (this.flee && this.scale < 0.05) { this.hide(); G.nextDraught = G.auto ? 40 : 24; return; }
    if (!this.victim || this.victim.target < 0.5) { let b = null, bd = 9; for (const h of pl.houses) if (h.target > 0.5 && !h.gold) { const d = h.dir.distanceTo(this.p) + Math.random() * 0.3; if (d < bd) { bd = d; b = h; } } this.victim = b; this.blow = 0; }
    let speed = 9, arrived = false;
    if (this.flee) { w.copy(this.p).sub(G.nearest(this.p).p); speed = 46; } else if (this.victim) { w.copy(this.victim.dir).sub(this.p); arrived = w.length() * pl.R < 5; if (arrived) speed = 0; } else w.copy(this.f);
    w.addScaledVector(this.p, -w.dot(this.p)); if (w.lengthSq() > 1e-8) this.f.lerp(w.normalize(), 1 - Math.exp(-2.5 * dt)); this.f.addScaledVector(this.p, -this.f.dot(this.p)).normalize();
    v.crossVectors(this.p, this.f).normalize(); q.setFromAxisAngle(v, (speed * dt) / pl.R); this.p.applyQuaternion(q).normalize(); this.f.applyQuaternion(q);
    if (arrived && !this.flee) {
      this.blow += dt; const h = this.victim; if (Math.random() < 0.6) { v.copy(this.mesh.position); w.copy(h.dir).multiplyScalar(h.r + 2).sub(v).multiplyScalar(1.6); G.fx.emit(v.x, v.y, v.z, w.x, w.y, w.z, ICE, 1.6, 0.6, { soft: 1 }); }
      h.lit = Math.min(h.lit, 0.55 + 0.45 * Math.random());
      if (this.blow > (G.auto ? 7 : 3.2)) { h.target = 0; this.victim = null; G.ui.count(pl.litCount, pl.houses.length); G.ui.toast(t('blown'), 'd'); G.tr.orch?.play('whoosh', 0, G.tr.orch.ctx.currentTime, 1.2, 1, -5); }
    }
    if (!this.flee && this.p.distanceTo(G.nearest(this.p).p) * pl.R < 4.2) this.scare();
    const alt = pl.height(this.p) + 6.4 + Math.sin(time * 2.3) * 0.7; v.crossVectors(this.p, this.f); m.makeBasis(v, this.p, this.f); this.mesh.position.copy(this.p).multiplyScalar(pl.R + Math.max(alt, 5)); this.mesh.quaternion.setFromRotationMatrix(m);
    const puff = arrived ? 1 + 0.12 * Math.sin(time * 9) : 1; this.mesh.scale.setScalar(Math.max(0.01, this.scale * 1.25 * puff)); this.trail.push(w.copy(this.mesh.position).addScaledVector(this.f, -3), v);
  }
}
