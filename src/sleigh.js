import * as THREE from 'three';
import { toyMaterial, Builder } from './gfx.js';
import * as M from './models.js';
import { Ribbon } from './fx.js';
import { clamp, damp, lonOf, latOf } from './util.js';

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion();

export class Sleigh {
  constructor(stage, { paint = M.PAL.ruby, coat = M.PAL.sapphire, hat = M.PAL.ruby, trail = '#ffb84e' } = {}) {
    this.stage = stage; this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); stage.scene.add(this.root);
    this.mat = toyMaterial({ lit: 1 }); this.mat.uniforms.uState.value.set(1, 0, 0.3);
    const mk = (g) => { const o = new THREE.Mesh(g, this.mat); o.frustumCulled = false; return o; };
    this.body = new THREE.Group(); this.hull = mk(M.sleigh(paint)); this.paint = paint; this.trail = trail; this.body.add(this.hull); this.gnome = mk(M.skrzat(coat, hat)); this.gnome.position.set(-0.12, 0.92, 0.12); this.gnome.scale.setScalar(1.18); this.body.add(this.gnome); this.tilt.add(this.body);
    this.deer = [];
    const lg = M.leg('#b9763f'), lg2 = M.leg('#8f5530');
    [[-0.75, 4.3, '#c07f46', M.PAL.emerald, lg, 0], [0.75, 4.3, '#96592f', M.PAL.sapphire, lg2, 0.5]].forEach(([x, z, c, s, l, ph]) => {
      const d = new THREE.Group(); d.add(mk(M.reindeer(c, s))); d.legs = [];
      for (const lx of [-0.24, 0.24]) for (const lz of [-0.5, 0.5]) { const o = mk(l); o.position.set(lx, 1.0, lz); d.add(o); d.legs.push(o); }
      d.position.set(x, -0.2, z); d.ph = ph; d.x0 = x; this.tilt.add(d); this.deer.push(d);
    });
    const r = new Builder(); for (const s of [-1, 1]) { r.tube([[s * 0.6, 1.0, 1.4], [s * 0.62, 0.95, 2.6], [s * 0.75 + s * 0.35, 1.25, 4.2]], 0.035, M.PAL.gold, { metal: 0.8, n: 12, rs: 5 }).tube([[s * 0.2, 1.35, 0.7], [s * 0.35, 1.2, 2.4], [s * 0.6, 1.75, 4.9]], 0.022, M.PAL.ruby, { n: 12, rs: 4 }); }
    this.tilt.add(mk(r.build()));
    this.trails = [new Ribbon(stage, trail, 0.12), new Ribbon(stage, trail, 0.12)];
    this.p = new THREE.Vector3(0, 0, 1); this.f = new THREE.Vector3(1, 0, 0); this.side = new THREE.Vector3();
    this.speed = 0; this.yaw = 0; this.bank = 0; this.alt = 6; this.boost = 0; this.hop = 0; this.pos = new THREE.Vector3(); this.prow = new THREE.Vector3();
  }
  place(dir, fwd) { this.p.copy(dir).normalize(); this.f.copy(fwd).addScaledVector(this.p, -this.p.dot(fwd)).normalize(); this.speed = 0; this.yaw = this.bank = 0; this.alt = 14; this.honour = false; this.lap = 0; this.trails.forEach((t) => t.reset()); }
  /** The golden sleigh, for whoever has found everything there is to find. */
  gild(on) { if (!!this.gilt === on) return; this.gilt = on; this.hull.geometry.dispose(); this.hull.geometry = on ? M.sleigh('#f2b632', 0.75) : M.sleigh(this.paint); this.trails.forEach((t) => t.mat.uniforms.c.value.set(on ? '#fff0b0' : this.trail)); }
  visible(v) { this.root.visible = v; this.trails.forEach((t) => (t.mesh.visible = v)); }
  update(dt, time, planet, steer, throttle, boosting, cruise) {
    this.boost = damp(this.boost, boosting ? 1 : 0, 4, dt);
    const want = cruise * (1 + 0.85 * this.boost) * (1 + throttle * 0.45);
    this.speed = damp(this.speed, want, 1.6, dt);
    this.yaw = damp(this.yaw, steer, 6.5, dt);
    const turn = this.yaw * 1.75 * (1 - 0.25 * this.boost) * dt;
    this.f.applyAxisAngle(this.p, -turn);
    this.side.crossVectors(this.f, this.p).normalize();            // right-hand side
    const a = (this.speed * dt) / planet.R;
    q.setFromAxisAngle(v1.copy(this.side).negate(), a); this.p.applyQuaternion(q).normalize(); this.f.applyQuaternion(q);
    this.f.addScaledVector(this.p, -this.f.dot(this.p)).normalize();
    // look a little ahead so the sleigh rises before a mountain, not inside it
    v2.copy(this.p).addScaledVector(this.f, 9 / planet.R).normalize();
    const h = Math.max(planet.height(this.p), planet.height(v2), 0);
    const lap = (this.lap = damp(this.lap ?? 0, this.honour ? 1 : 0, 1.4, dt)); this.root.scale.setScalar(1 + lap * 2.4);   // a lap of honour, big enough to be seen from space
    this.alt = damp(this.alt, h + 6.2 + lap * 13 + Math.sin(time * 1.7) * 0.25, 2.6, dt);
    this.bank = damp(this.bank, this.yaw, 5, dt);
    this.pos.copy(this.p).multiplyScalar(planet.R + this.alt);
    m.makeBasis(v1.copy(this.side).negate(), this.p, this.f); this.root.position.copy(this.pos); this.root.quaternion.setFromRotationMatrix(m);
    this.tilt.rotation.z = this.bank * 0.55; this.tilt.rotation.x = Math.sin(time * 1.7) * 0.03 - 0.05 * this.boost; this.body.rotation.y = this.bank * 0.12;
    this.gnome.rotation.z = -this.bank * 0.25; this.gnome.rotation.y = this.look ?? 0; this.gnome.position.y = 0.86 + Math.abs(Math.sin(time * 5)) * 0.04;
    const gait = time * (5 + this.speed * 0.22);
    for (const d of this.deer) {
      const g = gait + d.ph * 2.6; d.position.y = -0.2 + Math.sin(g) * 0.22; d.rotation.x = Math.cos(g) * 0.13; d.position.x = d.x0 - this.bank * 0.5; d.rotation.y = -this.bank * 0.25;
      d.legs.forEach((l, i) => (l.rotation.x = (i % 2 ? -1 : 1) * 0.25 + Math.sin(g + (i % 2 ? 0.4 : Math.PI + 0.2) + (i > 1 ? 0.35 : 0)) * 0.75));
    }
    this.root.updateMatrixWorld(true);
    this.trails.forEach((t, i) => { v1.set(i ? 0.72 : -0.72, 0.1, -1.8).applyMatrix4(this.tilt.matrixWorld); t.push(v1, this.side); t.mat.uniforms.a.value = 0.45 + this.boost * 1.6; t.w = 0.1 + this.boost * 0.12 + lap * 1.1; });
    this.lantern = { lon: lonOf(this.p), lat: latOf(this.p) };
  }
}
