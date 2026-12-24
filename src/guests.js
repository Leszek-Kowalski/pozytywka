import * as THREE from 'three';
import { U, toyMaterial } from './gfx.js';
import { GUEST } from './supper.js';
import { t } from './i18n.js';
import { TAU, damp, smooth, mod, dirOf, standAt } from './util.js';

export const GUEST_IDS = Object.keys(GUEST);
const v = new THREE.Vector3(), w = new THREE.Vector3(), m4 = new THREE.Matrix4(), GOLD = new THREE.Color('#ffc65a');

/** Somebody is out in the snow on every planet. Fly low past them and they come along to supper. */
export class Guests {
  constructor(stage, G) {
    this.G = G; this.stage = stage; this.mat = toyMaterial({ lit: 1 }); this.geo = {};
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; stage.scene.add(this.mesh);
    // a thread of light, so that the traveller can be seen from over the horizon
    const g = new THREE.CylinderGeometry(0.5, 0.12, 1, 10, 1, true); g.translate(0, 0.5, 0);
    this.beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { a: { value: 1 }, uTime: U.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: 'varying float h; void main(){ h = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform float a, uTime; void main(){ float k = pow(max(1.-h,0.),1.6)*smoothstep(0.,.04,h)*(.8+.2*sin(h*40.-uTime*5.)); gl_FragColor = vec4(vec3(1.,.72,.34)*k*a*.75,1.); }' }));
    this.beam.frustumCulled = false; this.beam.matrixAutoUpdate = false; stage.scene.add(this.beam); stage.noShadow.push(this.beam); this.clear();
  }
  get found() { return this.G.store.get('guests', {}); }
  get count() { const f = this.found; return GUEST_IDS.filter((k) => f[k]).length; }
  clear() { this.id = null; this.state = 'none'; this.mesh.visible = this.beam.visible = false; this.G.tr.guest = false; if (this.host) this.host.gnome.position.x = -0.12; this.host = null; }
  place(song) {
    this.clear(); if (!GUEST[song.id]) return; this.id = song.id; this.state = 'wait'; const k = [...song.id].reduce((a, c) => a * 7 + c.charCodeAt(0), 0) % 100 / 100;
    this.lon = (0.38 + 0.4 * k) * TAU; this.dir = dirOf(0.655, this.lon); this.yaw = 0; this.t = 0; this.mesh.geometry = this.geo[song.id] ??= GUEST[song.id](); this.mesh.visible = this.beam.visible = true; this.wave = 0;
  }
  update(dt, time) {
    const G = this.G, p = G.planet; if (this.state === 'none') return; const s = this.state === 'ride' ? this.host : G.nearest(this.dir);
    if (this.state === 'wait') {
      const d = this.dir.distanceTo(s.p) * p.R, near = 1 - smooth(12, 30, d); this.wave = damp(this.wave, near, 3, dt);
      // turn to face the sleigh, jump and wave when it comes close
      const want = Math.atan2(v.copy(s.p).sub(this.dir).dot(w.set(this.dir.z, 0, -this.dir.x).normalize()), -v.y / Math.max(0.2, Math.cos(0.655))); this.yaw += (mod(want - this.yaw + Math.PI, TAU) - Math.PI) * (1 - Math.exp(-4 * dt));
      const hop = Math.abs(Math.sin(time * (2.4 + this.wave * 3))) * (0.12 + this.wave * 1.3), r = p.R + p.height(this.dir) - 0.1;
      standAt(this.dir, r + hop, this.yaw, 1.45, this.mesh.matrix); standAt(this.dir, r + 3.4, 0, 1, this.beam.matrix).scale(v.set(1, 38, 1)); this.beam.material.uniforms.a.value = 1 - this.wave * 0.75;
      if (Math.random() < dt * 5) { v.copy(this.dir).multiplyScalar(r + 5 + Math.random() * 6); G.fx.emit(v.x, v.y, v.z, this.dir.x * 3, this.dir.y * 3, this.dir.z * 3, GOLD, 0.9, 1.5); }
      if (d < 6.4) this.board(s);
    } else {
      this.t = Math.min(1, this.t + dt / 0.85); const k = this.t, e = k * k * (3 - 2 * k), g = s.gnome; g.position.x = damp(g.position.x, -0.4, 5, dt);
      m4.makeRotationY(Math.sin(time * 1.3) * 0.22); m4.scale(v.setScalar(0.62)); m4.setPosition(0.36, 0.8 + Math.abs(Math.sin(time * 5 + 1)) * 0.05, 0.12); m4.premultiply(s.body.matrixWorld);
      if (k >= 1) this.mesh.matrix.copy(m4); else { const q0 = this.q0, q1 = this.q1, sc = this.sc; m4.decompose(v, q1, sc); w.lerpVectors(this.from, v, e).addScaledVector(this.dir, Math.sin(k * Math.PI) * 5); q1.copy(q0).slerp(this.q1b.setFromRotationMatrix(m4.scale(w2.setScalar(1 / 0.62))), e); this.mesh.matrix.compose(w3.copy(w), q1, sc.setScalar(1.45 + (0.62 - 1.45) * e)); }
    }
    this.mesh.matrixWorldNeedsUpdate = true; this.beam.matrixWorldNeedsUpdate = true;
  }
  board(s) {
    const G = this.G; this.host = s; this.state = 'ride'; this.t = 0; this.from = new THREE.Vector3(); this.q0 = new THREE.Quaternion(); this.q1 = new THREE.Quaternion(); this.q1b = new THREE.Quaternion(); this.sc = new THREE.Vector3(); this.mesh.matrix.decompose(this.from, this.q0, this.sc); this.q0.setFromRotationMatrix(m4.extractRotation(this.mesh.matrix)); this.beam.visible = false;
    const f = this.found; this.fresh = !f[this.id]; f[this.id] = 1; G.store.set('guests', f); G.tr.guest = true;
    G.fx.burst(this.from, this.dir, GOLD, 70, 13, 1.6, 1.4, { grav: 5 }); G.ui.toast(t('g_' + this.id)); const o = G.tr.orch; if (o) { const n = o.ctx.currentTime, c = G.song.chords[0]; [0, 1, 2, 3].forEach((i) => o.play('flute', 72 + ((c.pcs[i % 3] - 0 + 12) % 12) + (i > 2 ? 12 : 0), n + i * 0.1, 0.9, 0.16)); o.play('bells', 0, n, 1.2); }
  }
}
const w2 = new THREE.Vector3(), w3 = new THREE.Vector3();
