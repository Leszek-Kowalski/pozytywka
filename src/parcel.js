// A planet somebody sent you comes wrapped: folk paper, a gold ribbon and a bow round the key. Pull it and the paper flies off.
import * as THREE from 'three';
import { U } from './gfx.js';
import { medallion, seedOf } from './ui.js';

const PAPERS = [['#b0162f', '#8c0f26'], ['#0b7a55', '#075c42'], ['#23449c', '#18327a'], ['#7a2a80', '#5b1d63']], CELLS = 150;

const VS = /* glsl */`
attribute vec3 aC, aN; attribute vec4 aR; uniform float uT, uR; uniform vec3 uPull; varying vec3 vD, vN, vW; varying float vK, vU;
vec3 turn(vec3 v, vec3 a, float t){ float c = cos(t), s = sin(t); return v*c + cross(a,v)*s + a*dot(a,v)*(1.-c); }
void main(){
  vec3 p = position, n = aN; vK = aR.w; vD = normalize(position); vU = aR.x;
  if (uT > 0.) {
    if (vK < .5) {        // scraps of paper: those near the pull go first
      float t = max(0., uT - .14*(1.-dot(aC,uPull)) - .06*aR.x), e = 1.-exp(-2.6*t), z = 1.-smoothstep(1.0+.7*aR.y, 1.7+.9*aR.y, t); vec3 ax = normalize(aR.xyz-.5+vec3(.01));
      p = aC*(1.+e*(.55+.75*aR.x)) + turn((p-aC)*z, ax, t*(2.5+5.*aR.z)); p.y -= .38*t*t*(.6+.6*aR.y); n = turn(n, ax, t*(2.5+5.*aR.z));
    } else if (vK < 2.5) { // the ribbon slips off
      float e = 1.-exp(-3.4*uT); vec3 ax = vK < 1.5 ? vec3(.8,.1,.6) : vec3(-.6,.2,.8); ax = normalize(ax); p = turn(p*(1.+.42*e), ax, 1.3*e); p.y -= .5*uT*uT; p *= 1.; n = turn(n, ax, 1.3*e);
    } else {               // the bow comes undone
      float e = 1.-exp(-4.*uT); vec3 o = vec3(0.,1.1,0.); p = o + turn(p-o, vec3(0.,1.,0.), 2.6*e)*(1.+.8*e)*(1.-smoothstep(.5,1.2,uT)); p.y += .9*uT-1.1*uT*uT; }
  }
  vN = n; vW = p*uR; gl_Position = projectionMatrix*viewMatrix*vec4(p*uR,1.);
}`;
const FS = /* glsl */`
uniform sampler2D uArt; uniform vec3 uA, uB, uLight, uMoon, uShade, uSky; uniform float uT; varying vec3 vD, vN, vW; varying float vK, vU;
void main(){
  vec3 n = normalize(vN), V = normalize(cameraPosition-vW); bool back = dot(n,V) < 0.; if (back) n = -n; float l = dot(n,uLight), k = smoothstep(-.25,.95,l); vec3 c;
  if (vK < .5) {
    vec3 d = normalize(vD); float lat = asin(clamp(d.y,-1.,1.))/3.14159+.5, row = floor(lat*7.), v = fract(lat*7.), m = max(3., floor(14.*cos(((row+.5)/7.-.5)*3.14159)+.5)), u = atan(d.x,d.z)/6.28318*m + .5*mod(row,2.);
    vec4 a = textureLod(uArt, vec2(fract(u), v), 0.); c = mix(mix(uB,uA,.5+.5*sin(lat*88.)), a.rgb, a.a); if (back) c = vec3(.66,.52,.34);
  } else { c = mix(vec3(.86,.36,.03), vec3(1.,.60,.10), .5+.5*cos(vU*18.85)); }
  vec3 lit = uMoon*1.25+vec3(.22,.16,.06), col = c*mix(uShade*1.6+uSky*.35, lit, k); if (vK > .5) col = c*mix(vec3(.42,.36,.40), vec3(1.02,.86,.8), k);
  col += (vK < .5 ? .05 : .5)*pow(max(0.,dot(n,normalize(uLight+V))),vK < .5 ? 12. : 40.)*vec3(1.,.85,.5);
  float pk = max(col.r,max(col.g,col.b)), top = vK < .5 ? .62 : .85; if (pk > top) col *= (top+.3*(1.-exp(-(pk-top)/.3)))/pk;   // paper, not a light bulb
  gl_FragColor = vec4(col, 1.);
}`;

export class Parcel {
  constructor(stage) { this.stage = stage; this.on = false; }
  /** Put the planet in paper. */
  wrap(planet, s) {
    this.off(); this.planet = planet; const seed = seedOf((s.name || '') + (s.msg || '') + 'papier'), [a, b] = PAPERS[seed % PAPERS.length], P = [], C = [], N = [], Q = [], at = new THREE.Vector3();
    const put = (p, c, n, q) => { P.push(p.x, p.y, p.z); C.push(c.x, c.y, c.z); N.push(n.x, n.y, n.z); Q.push(...q); };
    // paper: a ball of flat little faces, crumpled a bit and torn into scraps
    const cells = Array.from({ length: CELLS }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / CELLS, r = Math.sqrt(1 - y * y), f = i * 2.399963; return { c: new THREE.Vector3(Math.cos(f) * r, y, Math.sin(f) * r), q: [Math.random(), Math.random(), Math.random(), 0] }; });
    const g0 = new THREE.IcosahedronGeometry(1, 13), src = g0.attributes.position, T = [0, 1, 2].map(() => new THREE.Vector3()), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
    const crease = (v) => { const h = Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7) * 43758.5; v.multiplyScalar(1 + (h - Math.floor(h) - 0.5) * 0.014); };
    for (let i = 0; i < src.count; i += 3) {
      T.forEach((v, k) => { v.fromBufferAttribute(src, i + k); for (const x of 'xyz') v[x] = Math.round(v[x] * 1e4) / 1e4; crease(v); }); n.crossVectors(e1.subVectors(T[1], T[0]), e2.subVectors(T[2], T[0])).normalize();
      at.copy(T[0]).add(T[1]).add(T[2]).normalize(); let best = cells[0], bd = -2; for (const q of cells) { const d = q.c.dot(at); if (d > bd) { bd = d; best = q; } } for (const v of T) put(v, best.c, n, best.q);
    }
    g0.dispose();
    // ribbon: a band is a list of points with the direction of its width; aR.x runs across it
    const Z = new THREE.Vector3(), band = (pts, wide, k) => {
      const E = []; for (const [p, w, h = 1] of pts) E.push([p.clone().addScaledVector(w, -wide * h), p.clone().addScaledVector(w, wide * h)]);
      const nr = pts.map((_, i) => { const p0 = pts[Math.max(0, i - 1)][0], p1 = pts[Math.min(pts.length - 1, i + 1)][0]; return new THREE.Vector3().crossVectors(e1.subVectors(p1, p0), pts[i][1]).normalize(); });
      for (let i = 0; i + 1 < pts.length; i++) for (const [j, s] of [[i, 0], [i, 1], [i + 1, 1], [i, 0], [i + 1, 1], [i + 1, 0]]) put(E[j][s], Z, nr[j], [s, 0, 0, k]);
    };
    const ring = (ax, k) => band(Array.from({ length: 97 }, (_, i) => { const f = (i / 96) * Math.PI * 2, w = new THREE.Vector3(ax ? 0 : 1, 0, ax ? 1 : 0); return [new THREE.Vector3(ax ? Math.sin(f) : 0, Math.cos(f), ax ? 0 : Math.sin(f)).multiplyScalar(1.014), w]; }), 0.075, k); ring(0, 1); ring(1, 2);
    for (let q = 0; q < 6; q++) {
      const tail = q > 3, f = tail ? 0.35 + (q - 4) * 0.95 : 0.4 + q * Math.PI / 2 + (q % 2) * 0.25, d = new THREE.Vector3(Math.sin(f), 0, Math.cos(f)), w = new THREE.Vector3(Math.cos(f), 0, -Math.sin(f)), pts = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28; if (tail) { const a = 0.12 + u * 0.72; pts.push([d.clone().multiplyScalar(Math.sin(a) * 1.035).setY(Math.cos(a) * 1.035 + 0.02 * Math.sin(u * 9)), w, 0.7 + 0.3 * u]); }
        else { const r = Math.sin(Math.PI * u) * 0.44, y = 1.03 + Math.sin(Math.PI * u) * 0.10 - Math.sin(2 * Math.PI * u) * 0.13 * (1 - u * 0.25); pts.push([d.clone().multiplyScalar(r).setY(y), w, 0.45 + 0.65 * Math.sin(Math.PI * u)]); }
      }
      band(pts, 0.085, 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(Q, 4));
    const c = document.createElement('canvas'); c.width = c.height = 256; medallion(c.getContext('2d'), 128, 128, 92, seed, s.biome); this.art = new THREE.CanvasTexture(c); this.art.colorSpace = THREE.SRGBColorSpace; this.art.generateMipmaps = false; this.art.minFilter = THREE.LinearFilter;
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, uT: { value: 0 }, uR: { value: planet.R + 11.5 }, uPull: { value: new THREE.Vector3(0, 0, 1) }, uArt: { value: this.art }, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) } }, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.stage.scene.add(this.mesh); this.stage.noShadow.push(this.mesh); this.on = true; this.going = false; this.arch(false);
    // mountains higher than the paper are pressed in with the rest of the planet, which springs back when it is opened
    let top = 0; const v = new THREE.Vector3(); for (let i = 0; i < 4000; i++) { const y = 1 - (2 * (i + 0.5)) / 4000, r = Math.sqrt(1 - y * y), f = i * 2.399963; top = Math.max(top, planet.height(v.set(Math.cos(f) * r, y, Math.sin(f) * r))); }
    this.tight = Math.min(1, (planet.R + 9.5) / (planet.R + top + 4)); this.kept = planet.group.children.filter((o) => o !== planet.comb && o !== planet.key && o !== planet.hub).map((o) => [o, o.scale.clone(), o.position.clone()]); this.press(this.tight);
  }
  press(k) { for (const [o, s, p] of this.kept) { o.scale.copy(s).multiplyScalar(k); o.position.copy(p).multiplyScalar(k); } }
  /** The comb would stick through the paper, so it waits outside the picture. */
  arch(v) { for (const o of this.planet.comb.children) if (o !== this.planet.box) o.visible = v; }
  open(from, film) { if (!this.on || this.going) return; if (!film && matchMedia('(prefers-reduced-motion: reduce)').matches) return this.off(); this.going = true; this.mesh.material.uniforms.uPull.value.copy(from).normalize(); this.mesh.material.uniforms.uT.value = 0.001; }
  update(dt, here = true) { if (this.on && !here) return this.off(); if (!this.going) return; const u = this.mesh.material.uniforms.uT; u.value += dt; if (u.value > 0.3) this.arch(true); const e = Math.min(1, u.value / 0.8) - 1; this.press(this.tight + (1 - this.tight) * (1 + 2.4 * e * e * e + 1.4 * e * e)); if (u.value > 3) this.off(); }
  off() { if (!this.on) return; this.on = this.going = false; this.press(1); this.kept = []; this.arch(true); this.stage.scene.remove(this.mesh); this.stage.noShadow = this.stage.noShadow.filter((o) => o !== this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.art.dispose(); this.mesh = null; }
}
