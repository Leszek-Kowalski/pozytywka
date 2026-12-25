import * as THREE from 'three';
import { Builder, toyMaterial } from './gfx.js';
import { rng, dirOf, latOf, damp } from './util.js';

const TAU = Math.PI * 2, x = new THREE.Vector3(), up = new THREE.Vector3(), a = new THREE.Vector3(), q = new THREE.Matrix4(), SNOW = new THREE.Color('#e8f0ff');
const KIND = { pines: 'hare', meadow: 'hare', alps: 'hare', gdansk: 'hare', szopka: 'fox', tatry: 'fox', blizzard: 'fox' };

function hare() {
  const b = new Builder(), C = '#a9784f', L = '#f3e3cc', D = '#14162a';
  b.ball(0.62, C, { at: [0, 0.62, -0.15], scale: [0.82, 0.88, 1.12], seg: 12 }).ball(0.4, C, { at: [0, 1.2, 0.5], seg: 11 }).ball(0.24, L, { at: [0, 1.08, 0.8], scale: [1, 0.8, 0.8], seg: 8 }).ball(0.24, L, { at: [0, 0.72, -0.85], seg: 8 });
  for (const s of [-1, 1]) b.ball(0.16, C, { at: [s * 0.17, 1.95, 0.32], scale: [0.75, 2.7, 0.45], rot: [-0.18, 0, -s * 0.16], seg: 9 }).ball(0.1, '#e9a3a0', { at: [s * 0.18, 1.95, 0.4], scale: [0.6, 2.9, 0.4], rot: [-0.18, 0, -s * 0.16], seg: 7 }).ball(0.065, D, { at: [s * 0.24, 1.3, 0.8], seg: 7 }).ball(0.22, C, { at: [s * 0.36, 0.22, -0.1], scale: [0.7, 0.8, 1.9], seg: 8 }).ball(0.13, L, { at: [s * 0.2, 0.16, 0.5], scale: [0.9, 0.8, 1.3], seg: 7 });
  b.ball(0.06, '#c8445a', { at: [0, 1.18, 0.98], seg: 6 }).torus(0.34, 0.1, '#c81e3a', { at: [0, 0.92, 0.3], rot: [1.1, 0, 0], seg: 12 }); return b.build();
}
function fox() {
  const b = new Builder(), C = '#d9682a', L = '#fbeedd', D = '#2a1a2e';
  b.ball(0.6, C, { at: [0, 0.78, -0.1], scale: [0.72, 0.76, 1.35], seg: 12 }).ball(0.42, C, { at: [0, 1.28, 0.72], scale: [1, 0.9, 1], seg: 11 }).cone(0.24, 0.62, L, { at: [0, 1.16, 1.18], rot: [Math.PI / 2, 0, 0], seg: 9 }).ball(0.08, D, { at: [0, 1.17, 1.5], seg: 6 });
  for (const s of [-1, 1]) { b.cone(0.17, 0.46, C, { at: [s * 0.25, 1.74, 0.62], rot: [0, 0, -s * 0.15], seg: 6 }).cone(0.09, 0.24, D, { at: [s * 0.28, 1.88, 0.62], rot: [0, 0, -s * 0.15], seg: 5 }).ball(0.06, D, { at: [s * 0.22, 1.38, 1.05], seg: 7 }); for (const z of [-0.6, 0.45]) b.cyl(0.11, 0.09, 0.55, D, { at: [s * 0.26, 0.28, z], seg: 7 }); }
  b.tube([[0, 0.85, -0.8], [0, 1.0, -1.3], [0, 1.45, -1.7]], 0.27, C, { n: 7 }).ball(0.29, L, { at: [0, 1.6, -1.8], scale: [0.9, 1.1, 0.9], seg: 9 }).torus(0.33, 0.1, '#0e8f63', { at: [0, 0.98, 0.5], rot: [1.1, 0, 0], seg: 12 }); return b.build();
}

/** Hares and foxes on the empty snow. They hop when the music says so, and dash off when a sleigh comes low. */
export class Critters {
  constructor(planet) {
    const kind = KIND[planet.song.biome]; this.p = planet; this.kind = kind; this.all = []; if (!kind || planet.edit) return;
    const geo = kind === 'hare' ? hare() : fox(), r = rng(planet.song.notes.length * 31 + 5), R = planet.R; this.mat = toyMaterial(); planet.disposables.push(this.mat);
    for (let i = 0, n = 0; i < 600 && n < 9; i++) {
      const d = dirOf((r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.5), r() * TAU); if (this.all.some((c) => c.d.distanceTo(d) * R < 9) || this.blocked(d, 6)) continue; n++;
      const m = new THREE.Mesh(geo, this.mat); m.matrixAutoUpdate = false; m.frustumCulled = false; planet.group.add(m);
      this.all.push({ m, d, f: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).addScaledVector(d, -0.2).normalize(), r: r(), len: 0, k: 1, beat: -1, run: 0, s: kind === 'hare' ? 1.35 : 1.25 });
    }
  }
  blocked(d, room) { const p = this.p, R = p.R; return p.houses.some((h) => h.dir.distanceTo(d) * R < room) || (p.pond && p.pond.dir.distanceTo(d) * R < 9) || Math.abs(latOf(d)) > 0.95; }
  update(dt, beat, sleighs, fx) {
    const p = this.p, R = p.R;
    for (const c of this.all) {
      let near = null, nd = 17; for (const s of sleighs) { const g = s.p.distanceTo(c.d) * R; if (g < nd) { nd = g; near = s; } }
      if (near && !c.run) { c.run = 2.2; c.beat = -1; c.side = c.d.dot(a.crossVectors(near.p, near.f)) < 0 ? -1 : 1; } c.run = near ? Math.max(c.run, 0.8) : Math.max(0, c.run - dt);
      const step = c.run ? 0.5 : 1, n = Math.floor(beat / step + c.r * 0.12);
      if (n !== c.beat) {   // time for the next hop, or for sitting still
        c.beat = n; const w = Math.abs(Math.sin(n * 12.9898 + c.r * 78.233)) * 43758.5453 % 1; c.k = 0;
        if (c.run) { c.len = 3.1; if (near) { a.crossVectors(near.p, near.f).multiplyScalar(c.side).addScaledVector(near.f, 0.35); c.f.lerp(a, 0.55); } }
        else { c.len = w < 0.45 ? 1 : 0; a.crossVectors(c.d, c.f); c.f.addScaledVector(a, (w - 0.22) * 1.6); }
        c.f.addScaledVector(c.d, -c.f.dot(c.d)).normalize(); x.copy(c.d).addScaledVector(c.f, (c.len * 2.5) / R).normalize(); if (c.len && this.blocked(x, 3.4)) { a.crossVectors(c.d, c.f); c.f.copy(a).normalize(); if (!c.run) c.len = 0; }
        if (Math.abs(latOf(c.d)) > 0.85 && c.f.y * c.d.y > 0) c.f.y *= -1;
        if (c.run && fx) { a.copy(c.d).multiplyScalar(R + p.height(c.d) + 0.2); fx.burst(a, c.d, SNOW, 5, 2.4, 1.1, 0.5, { soft: 1, grav: 3 }); }
      }
      const was = c.k, spb = 60 / p.song.bpm; c.k = Math.min(1, c.k + dt / (spb * step * 0.86)); if (c.len) c.d.addScaledVector(c.f, (c.len * (c.k - was)) / R).normalize(); c.f.addScaledVector(c.d, -c.f.dot(c.d)).normalize();
      const arc = c.len ? Math.sin(c.k * Math.PI) : 0, h = arc * (c.run ? 1.5 : 0.7); c.h = damp(c.h ?? p.height(c.d), p.height(c.d), 14, dt); up.copy(c.d); x.crossVectors(up, c.f);
      const sq = 1 + (c.len ? (arc - 0.4) * 0.16 : 0.03 * Math.sin(beat * TAU)); q.makeBasis(x, up, c.f); q.scale(a.set(c.s / Math.sqrt(sq), c.s * sq, c.s / Math.sqrt(sq)));
      a.copy(c.d).multiplyScalar(R + c.h + h - 0.05); q.setPosition(a.x, a.y, a.z); c.m.matrix.copy(q); c.m.matrixWorldNeedsUpdate = true;
    }
  }
}
