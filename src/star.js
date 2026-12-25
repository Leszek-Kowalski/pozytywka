import * as THREE from 'three';
import { toyMaterial } from './gfx.js';
import { paperStar } from './models.js';
import { Ribbon } from './fx.js';
import { t } from './i18n.js';
import { clamp, standAt, smooth } from './util.js';

const v = new THREE.Vector3(), side = new THREE.Vector3(), GOLD = new THREE.Color('#ffcf70'), FALL = 1.6, STAY = 9;

/** Now and then a star comes down in front of the sleigh. Fly through it and it lights the nearest dark houses. */
export class FallingStar {
  constructor(stage, G) {
    this.G = G; this.mat = toyMaterial({ lit: 1 }); this.mat.uniforms.uState.value.set(1, 0, 0.9);
    this.mesh = new THREE.Mesh(paperStar(), this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; stage.scene.add(this.mesh);
    this.trail = new Ribbon(stage, '#ffdf9a', 0.8, 34); this.d = new THREE.Vector3(0, 0, 1); this.reset();
  }
  reset() { this.hide(); this.wait = 16; }
  hide() { this.on = false; this.mesh.visible = this.trail.mesh.visible = false; }
  get dir() { return this.d; }
  dark() { return this.G.planet.houses.filter((h) => h.target < 0.5 && !h.claimed); }
  spawn() {
    const G = this.G, s = G.players[Math.floor(Math.random() * G.players.length)].sleigh, R = G.planet.R; side.crossVectors(s.f, s.p);
    this.d.copy(s.p).addScaledVector(s.f, 52 / R).addScaledVector(side, ((Math.random() - 0.5) * 26) / R); this.d.y = clamp(this.d.y, -0.45, 0.5); this.d.normalize();
    this.on = true; this.t = 0; this.mesh.visible = this.trail.mesh.visible = true; this.trail.reset();
    if (!G.store.get('star', 0)) { G.store.set('star', 1); G.ui.toast(t('star')); }
    const o = G.tr.orch; if (o) for (let i = 0; i < 5; i++) o.play('bells', 0, o.ctx.currentTime + i * 0.12, 0.35 + i * 0.12);
  }
  update(dt, time) {
    const G = this.G, p = G.planet;
    if (!this.on) { this.wait -= dt; if (this.wait < 0) { this.wait = 4; if (this.dark().length > 5) this.spawn(); } return; }
    this.t += dt; const k = Math.min(1, this.t / FALL), gone = smooth(FALL + STAY, FALL + STAY + 0.8, this.t), h = p.height(this.d) + 6.5 + (1 - k) * (1 - k) * 60 + Math.sin(time * 2.2) * 0.5;
    v.copy(this.d).addScaledVector(side, ((1 - k) * 40) / p.R).normalize(); standAt(v, p.R + h, time * 1.6, (2.5 + 0.25 * Math.sin(time * 5)) * (1 - gone) + 0.001, this.mesh.matrix); this.mesh.matrixWorldNeedsUpdate = true;
    v.setFromMatrixPosition(this.mesh.matrix); this.trail.push(v, side); if (Math.random() < dt * 26) G.fx.emit(v.x + (Math.random() - 0.5) * 2.5, v.y + (Math.random() - 0.5) * 2.5, v.z + (Math.random() - 0.5) * 2.5, 0, 0, 0, GOLD, 1.6, 0.9, { grav: 3 });
    if (gone >= 1) { this.hide(); this.wait = 14; return; }
    if (k > 0.8) for (const pl of G.players) if (pl.sleigh.p.distanceTo(this.d) * p.R < 6.5) { this.take(pl); return; }
  }
  take(pl) {
    const G = this.G, R = G.planet.R; G.fx.burst(v.setFromMatrixPosition(this.mesh.matrix), this.d, GOLD, 50, 14, 1.5, 1.3, { grav: 4 }); this.hide(); this.wait = 22; G.ui.pop(t('starGot')); G.chime(4);
    this.dark().sort((a, b) => a.dir.distanceToSquared(this.d) - b.dir.distanceToSquared(this.d)).slice(0, 3).forEach((h) => G.sparkTo({ dir: this.d.clone(), r: R, top: 7 }, h, pl));
  }
}
