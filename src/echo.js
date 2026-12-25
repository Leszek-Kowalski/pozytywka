// The echo: a paper sleigh that flies your best flight again, so that you can ride along with it or beat it.
import * as THREE from 'three';
import { toyMaterial } from './gfx.js';
import { dirOf, latOf, lonOf, clamp, damp } from './util.js';
import { t } from './i18n.js';

const STEP = 0.25, PAPER = [0.78, 0.86, 1], a = new THREE.Vector3(), b = new THREE.Vector3(), x = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), WHITE = new THREE.Color('#dfeaff');

export class Echo {
  constructor(G) { this.G = G; this.on = false; this.p = new THREE.Vector3(); this.f = new THREE.Vector3(1, 0, 0); this.root = new THREE.Group(); this.root.visible = false; G.stage.scene.add(this.root); }
  /** The player's own sleigh, cut out of pale paper. */
  build() {
    if (this.mesh) return; const s = this.G.sleigh; s.tilt.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(s.tilt.matrixWorld).invert(), pos = [], nor = [], col = [], mat = [], n3 = new THREE.Matrix3();
    s.tilt.traverse((o) => {
      if (!o.isMesh) return; m.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m); const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, C = o.geometry.attributes.aCol;
      for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(a.x, a.y, a.z); a.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor.push(a.x, a.y, a.z); const l = 0.62 + 0.38 * Math.sqrt(C.getX(i) * 0.3 + C.getY(i) * 0.6 + C.getZ(i) * 0.1); col.push(PAPER[0] * l, PAPER[1] * l, PAPER[2] * l); mat.push(0.5, 0); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(mat, 2));
    this.mesh = new THREE.Mesh(g, toyMaterial({ lit: 1 })); this.mesh.material.uniforms.uTint.value = new THREE.Color('#b9cdff'); this.mesh.frustumCulled = false; this.root.add(this.mesh);
  }
  /** A flight begins: start writing it down, and send the old one out if there is one. */
  start(song) {
    const G = this.G; this.rec = { p: [], g: [] }; this.own = !G.duo && !song.custom; const d = this.own ? G.store.get('echo', {})[song.id] : null;
    this.old = d?.p?.length > 8 && d.n === song.notes.length ? d : null; this.on = !!this.old && !G.auto; this.root.visible = false; this.size = 0; this.gi = 0; this.fresh = true; this.alt = 8; if (this.on) this.build();
  }
  /** A gift was thrown: the echo will sparkle there. */
  gift() { this.rec?.g.push(Math.round(this.G.elapsed * 10)); }
  /** Where the old flight was after s seconds. */
  at(s, out) {
    const p = this.old.p, n = p.length / 2, k = clamp(s / STEP, 0, n - 1.001), i = Math.floor(k), j = Math.min(i + 1, n - 1); dirOf(p[i * 2] / 1000, p[i * 2 + 1] / 1000, out); dirOf(p[j * 2] / 1000, p[j * 2 + 1] / 1000, b); return out.lerp(b, k - i).normalize();
  }
  update(dt) {
    const G = this.G; if (G.mode !== 'fly' || G.paused) { if (G.mode !== 'fly') this.stop(); return; }
    const s = G.sleigh, r = this.rec; if (this.own) while (r.p.length / 2 <= G.elapsed / STEP && r.p.length < 2400) r.p.push(Math.round(latOf(s.p) * 1000), Math.round(lonOf(s.p) * 1000));
    if (!this.on) return; const now = G.elapsed, end = this.old.time; this.at(now, this.p); this.at(now + 0.5, a).sub(this.at(now - 0.1, x)); a.addScaledVector(this.p, -a.dot(this.p)); if (a.lengthSq() > 1e-7) this.f.lerp(a.normalize(), 1 - Math.exp(-7 * dt)).addScaledVector(this.p, -this.f.dot(this.p)).normalize();
    const R = G.planet.R, near = this.p.distanceTo(s.p) * R, ahead = b.copy(this.p).sub(s.p).dot(s.f) * R;
    // it makes itself small when it would be in the way: right on top of you, or between you and the camera
    const want = now > end ? 0 : near < 4 || (ahead < 0 && ahead > -26 && near < 28) ? 0 : clamp((near - 4) / 5, 0.25, 1); this.size = damp(this.size, want, 6, dt); this.root.visible = this.size > 0.03;
    if (this.fresh && now > 6 && ahead > 6 && near < 70 && this.size > 0.8) { this.fresh = false; const n = G.store.get('echoes', 0); if (n < 2) { G.store.set('echoes', n + 1); G.ui.toast(t('echoHi')); } }
    this.alt = damp(this.alt, Math.max(G.planet.height(this.p), 0) + 7.4 + Math.sin(G.time * 1.9) * 0.3, 3, dt);
    x.crossVectors(this.p, this.f).normalize(); m.makeBasis(x, this.p, this.f); this.root.quaternion.setFromRotationMatrix(m); this.root.position.copy(this.p).multiplyScalar(R + this.alt); this.root.scale.setScalar(Math.max(this.size, 0.001));
    if (this.root.visible && Math.random() < 0.5) { a.copy(this.root.position).addScaledVector(this.f, -2.4 * this.size); G.fx.emit(a.x, a.y, a.z, 0, 0, 0, WHITE, 0.55, 1.3); }
    while (this.gi < this.old.g.length && this.old.g[this.gi] <= now * 10) { this.gi++; if (this.root.visible) G.fx.burst(this.root.position, this.p, WHITE, 10, 5, 0.9, 0.7, { grav: 9 }); }
  }
  /** Keep the flight if it is the best so far, or the first one written down. Tells how many seconds you won or lost. */
  finish(res, best) {
    const G = this.G, id = G.song.id; if (!this.own || !this.rec) return null; const o = G.store.get('echo', {}), d = this.on ? this.old.time - res.time : null; if (best || !o[id] || o[id].n !== res.n) { o[id] = { ...this.rec, time: res.time, n: res.n }; G.store.set('echo', o); } this.rec = null; return d;
  }
  stop() { this.on = false; this.root.visible = false; }
}
