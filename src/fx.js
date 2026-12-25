import * as THREE from 'three';
import { U } from './gfx.js';

/** One pool of additive sparks and one of soft puffs. */
export class Particles {
  constructor(stage, n = 1800) {
    this.n = n; this.i = 0; this.stage = stage;
    this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n);
    this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.g = new Float32Array(n); this.sz = new Float32Array(n); this.base = new Float32Array(n * 3); this.soft = new Float32Array(n); this.drag = new Float32Array(n);
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('c', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('s', new THREE.BufferAttribute(this.s, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('f', new THREE.BufferAttribute(this.soft, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 c; attribute float s, f; varying vec4 vc; varying float vf; uniform float uPx; void main(){ vc=c; vf=f; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(uPx*s/max(-m.z,.1),220.); }',
      fragmentShader: 'varying vec4 vc; varying float vf; void main(){ vec2 q=(gl_PointCoord-.5)*2.; float l=length(q); float a; if(vf>.5){ a=smoothstep(1.,0.,l); a*=a; gl_FragColor=vec4(vc.rgb*a*vc.a,a*vc.a); } else { float an=atan(q.y,q.x); float k=.35+.65*pow(abs(cos(an*2.)),6.); a=smoothstep(k,0.,l); a=a*a*1.2+smoothstep(.35,0.,l); gl_FragColor=vec4(vc.rgb*a*vc.a*1.5,0.); } }',
    });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; stage.scene.add(this.mesh); stage.noShadow.push(this.mesh);
  }
  emit(x, y, z, vx, vy, vz, col, size, life, { grav = 0, soft = 0, drag = 0.6 } = {}) {
    const i = this.i; this.i = (i + 1) % this.n;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.base.set([col.r, col.g, col.b], i * 3); this.sz[i] = size; this.life[i] = this.max[i] = life; this.g[i] = grav; this.soft[i] = soft; this.drag[i] = drag;
  }
  burst(pos, up, col, n, speed, size = 0.9, life = 1.1, opt) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, z = Math.random() * 2 - 1, s = Math.sqrt(1 - z * z), k = speed * (0.4 + Math.random() * 0.7); this.emit(pos.x, pos.y, pos.z, Math.cos(a) * s * k + up.x * speed * 0.5, z * k + up.y * speed * 0.5, Math.sin(a) * s * k + up.z * speed * 0.5, col, size * (0.5 + Math.random()), life * (0.6 + Math.random() * 0.7), opt); }
  }
  /** A firework: an even ball of sparks that opens fast, hangs and falls, with a few gold ones in the heart. */
  shell(pos, up, col, heart, r) {
    for (let i = 0; i < 84; i++) { const z = 1 - (2 * (i + 0.5)) / 84, a = i * 2.39996, s = Math.sqrt(1 - z * z), core = i % 6 === 0, k = r * (core ? 0.9 : 2) * (0.93 + Math.random() * 0.14), dx = Math.cos(a) * s, dy = z, dz = Math.sin(a) * s, o = r * 0.16; this.emit(pos.x + dx * o, pos.y + dy * o, pos.z + dz * o, dx * k + up.x * 2, dy * k + up.y * 2, dz * k + up.z * 2, core ? heart : col, core ? 5.6 : 4.6, 1.8 + Math.random() * 0.9, { grav: 7, drag: 1.9 }); }
  }
  scale() { this.mat.uniforms.uPx.value = (this.stage.vh ?? this.stage.H) / Math.tan((this.stage.camera.fov * Math.PI) / 360) / 2; }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.s[i] = 0; continue; }
      this.life[i] -= dt; const j = i * 3, k = Math.max(0, this.life[i] / this.max[i]), x = this.p[j], y = this.p[j + 1], z = this.p[j + 2], l = Math.hypot(x, y, z) || 1, g = (this.g[i] * dt) / l, d = Math.exp(-this.drag[i] * dt);
      this.v[j] = this.v[j] * d - x * g; this.v[j + 1] = this.v[j + 1] * d - y * g; this.v[j + 2] = this.v[j + 2] * d - z * g;
      this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
      this.s[i] = this.sz[i] * (this.soft[i] > 0.5 ? 1.6 - k : 0.35 + 0.65 * k); this.c.set([this.base[j], this.base[j + 1], this.base[j + 2], this.soft[i] > 0.5 ? k * 0.35 : k], i * 4);
    }
    for (const a of ['position', 'c', 's', 'f']) this.geo.attributes[a].needsUpdate = true;
  }
}

/** A ribbon that trails behind the sleigh. */
export class Ribbon {
  constructor(stage, color, w = 0.28, n = 60) {
    this.n = n; this.w = w; this.pts = []; const g = (this.geo = new THREE.BufferGeometry()); this.pos = new Float32Array(n * 6); const u = new Float32Array(n * 2), idx = [];
    for (let i = 0; i < n; i++) { u[i * 2] = u[i * 2 + 1] = i / (n - 1); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('k', new THREE.BufferAttribute(u, 1)); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) }, a: { value: 1 }, uTime: U.uTime }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'attribute float k; varying float v; void main(){ v=k; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float v; uniform vec3 c; uniform float a, uTime; void main(){ float e=pow(max(1.-v,0.),1.8); gl_FragColor=vec4(c*e*a*(1.+.4*sin(v*60.+uTime*14.)),1.); }' });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; stage.scene.add(this.mesh); stage.noShadow.push(this.mesh);
  }
  reset() { this.pts.length = 0; }
  push(p, side) {
    this.pts.unshift([p.x, p.y, p.z, side.x, side.y, side.z]); if (this.pts.length > this.n) this.pts.pop();
    for (let i = 0; i < this.n; i++) { const q = this.pts[Math.min(i, this.pts.length - 1)], w = this.w * (1 - i / this.n); for (const s of [0, 1]) for (let k = 0; k < 3; k++) this.pos[i * 6 + s * 3 + k] = q[k] + q[3 + k] * w * (s ? 1 : -1); }
    this.geo.attributes.position.needsUpdate = true;
  }
}
