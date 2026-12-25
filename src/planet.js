import * as THREE from 'three';
import { visitors } from './season.js';
import { U, LIGHTING, toyMaterial, toyInstances, Builder } from './gfx.js';
import * as M from './models.js';
import * as S from './supper.js';
import { Critters } from './critters.js';
import { STEP_DEG, MID_STEP } from './songs.js';
import { TAU, clamp, lerp, damp, smooth, rng, dirOf, lonOf, latOf, standAt, noise3, mod } from './util.js';

const P = M.PAL;
/** One even ball for all planets. Neighbouring triangles share their corners, so each point is worked out only once. */
let BALL; const ball = () => {
  if (BALL) return BALL; const p = new THREE.IcosahedronGeometry(1, 56).attributes.position, seen = new Map(), dirs = [], index = new Uint32Array(p.count), k = (x) => Math.round(x * 1e4) + 20000;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), id = (k(x) * 40001 + k(y)) * 40001 + k(z); let n = seen.get(id); if (n === undefined) { seen.set(id, (n = dirs.length / 3)); dirs.push(x, y, z); } index[i] = n; }
  return (BALL = { dirs, index });
};
export const BIOME = {
  pines: { fog: '#334070', shade: '#1b2358', sky: '#4256ad', moon: '#b4c4ff', snow: '#dfe8ff', top: '#0b1030', horizon: '#4e609b', trees: [[P.pine, P.pine2]], density: 1, peaks: 5,
    short: () => [M.cottage('#b5532f', P.emerald), M.cottage(P.cream, P.ruby, '#ffffff'), M.cottage('#8b4a2b', P.sapphire)], long: () => [M.tallHouse(P.ruby, '#5a2a2a'), M.tallHouse('#d9912f', P.emerald)] },
  szopka: { fog: '#473567', shade: '#26184e', sky: '#6a48a8', moon: '#d8baff', snow: '#eadfff', top: '#120a2e', horizon: '#6b4b87', trees: [['#2a5a78', '#357090']], density: 0.7, peaks: 3,
    short: () => [M.szopka(P.ruby, P.sapphire, P.gold), M.szopka(P.emerald, P.magenta, P.gold), M.szopka(P.sapphire, P.ruby, P.emerald)], long: () => [M.szopka(P.magenta, P.emerald, P.gold, true), M.szopka(P.sapphire, P.ruby, P.gold, true)] },
  meadow: { fog: '#294760', shade: '#122c4c', sky: '#357a98', moon: '#bfe6ee', snow: '#dcf0f4', top: '#071a30', horizon: '#3d6c7d', trees: [['#2f7a68', '#3a8a70']], density: 0.45, peaks: 1.5, round: true, sheep: true,
    short: () => [M.cottage('#f1ead6', '#a8672f', P.sky), M.khata(P.sky), M.cottage('#dfeaf0', P.emerald, P.gold)], long: () => [M.chapel('#f1ead6', '#a8672f')] },
  alps: { fog: '#233056', shade: '#121a46', sky: '#3450a8', moon: '#c8d6ff', snow: '#e6eeff', top: '#060a22', horizon: '#394c84', trees: [['#1b4f52', '#246060']], density: 1.1, peaks: 13,
    short: () => [M.cottage('#8b5a34', '#4a2a20'), M.cottage('#f4efe2', '#7a3b22', '#8b5a34')], long: () => [M.chapel('#f7f4ec', P.ruby), M.tallHouse('#f0dfc0', '#7a3b22'), M.chapel('#f7f4ec', '#3f6e8c')] },
  tatry: { fog: '#533350', shade: '#2e1a44', sky: '#9a4a6a', moon: '#ffcfae', snow: '#ffe9e2', top: '#1a0f33', horizon: '#b26d5f', trees: [['#2a5148', '#356152']], density: 1, peaks: 15,
    short: () => [M.highland(P.cream), M.highland(P.ruby), M.highland(P.sky)], long: () => [M.highland(P.gold, true)] },
  piernik: { fog: '#6b3558', shade: '#3a1c3c', sky: '#a85a86', moon: '#ffd9e4', snow: '#fff0f2', top: '#1f0d2c', horizon: '#c06a8a', trees: [['#2f8f7c', '#46a892']], density: 0.55, peaks: 4, sweet: true,
    short: () => [M.piernik('#fff1f0', '#e23350'), M.piernik('#ffc3d2', '#58c7b0'), M.piernik('#c9f0e2', '#a77be0')], long: () => [M.piernik('#ff8fa8', '#ffc94d', true), M.piernik('#fff1f0', '#58c7b0', true)] },
  gdansk: { fog: '#1f3f5c', shade: '#152844', sky: '#3f6f9c', moon: '#c9dcff', snow: '#e2ecf6', top: '#08152c', horizon: '#4a7ea6', trees: [['#1f5a5a', '#2b6c68']], density: 0.6, peaks: 6,
    short: () => [M.tenement('#c9553f', P.cream, 2), M.tenement('#e0a93e', '#fff6e0', 3), M.tenement('#3f8f86', P.cream, 2), M.tenement('#b8648c', '#fff6e0', 3)], long: () => [M.lighthouse(), M.tenement('#4a6fb8', P.gold, 4)] },
  blizzard: { fog: '#3a4f62', shade: '#1a2c42', sky: '#4f7d92', moon: '#cfeaf0', snow: '#e0eef0', top: '#0a1822', horizon: '#577781', trees: [['#23514c', '#2d625a']], density: 0.8, peaks: 7, storm: 1,
    short: () => [M.khata(P.sapphire), M.khata(P.ruby), M.khata(P.emerald)], long: () => [M.khata(P.gold, true), M.chapel('#f4f1e6', P.emerald)] },
  stol: { fog: '#6a3a48', shade: '#4a2a40', sky: '#a87a80', moon: '#ffe6cc', snow: '#fffaf0', top: '#1a0a18', horizon: '#94524a', trees: [[P.pine, P.pine2]], density: 0.4, peaks: 0, feast: true,
    short: () => [S.candle(P.ruby), S.candle('#d2263c', 1), S.candle(P.cream, 2)], long: () => [S.candelabra(P.cream), S.candelabra(P.ruby)] },
};

const TINTS = ['#ff6a3c', '#ff7d3a', '#ff9440', '#ffa648', '#ffb84e', '#ffc552', '#ffd060', '#ffd878', '#ffcf8a', '#ffb98a', '#ffa294', '#ff8fa8', '#f98fc0', '#ee94d8', '#dd9cf0'].map((c) => new THREE.Color(c));
export const tintOf = (step) => TINTS[clamp(step + 1, 0, 14)];

const GLOW_W = 1024, GLOW_H = 512;
export const CLEF = [[0.1, 1.3], [-0.7, 1.9], [-0.5, 3.1], [0.5, 3.6], [1.6, 2.9], [1.8, 1.4], [0.9, 0.1], [-0.7, 0], [-2.1, 1.2], [-2.2, 3.2], [-1.1, 5.2], [0.4, 6.8], [1.2, 8.6], [1.0, 10.4], [0.3, 11.2], [-0.4, 10], [-0.4, 8], [0.1, 4.5], [0.6, 1], [0.9, -1.6], [0.4, -3], [-0.8, -3.2], [-1.4, -2.4]];

const POND = 4.7, EU = new THREE.Euler();
export class Planet {
  constructor(stage, song, { edit = false, found = {} } = {}) {
    this.stage = stage; this.song = song; this.R = song.R; this.edit = edit;
    this.group = new THREE.Group(); stage.scene.add(this.group);
    this.biome = BIOME[song.biome];
    this.mat = toyMaterial(); this.houseMat = toyMaterial(); this.disposables = [this.mat, this.houseMat];
    this.seed = [...song.id + song.biome].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
    this.vibe = new Float32Array(15);
    this.findPond(); this.makeGround(); this.makeGlow(); this.makeHouses(); this.makeScenery(); this.makeComb(); this.makeClef(); this.makeKey(); if (this.biome.feast) this.makeTable(found); this.critters = new Critters(this);
    this.applyBiome();
  }
  applyBiome() {
    const b = this.biome;
    U.uFogCol.value.set(b.fog); U.uShade.value.set(b.shade); U.uSky.value.set(b.sky); U.uMoon.value.set(b.moon);
    U.uGlow.value = this.glowRT.texture;
  }
  /** A clearing just off the staff, with no houses near, becomes a frozen pond. */
  findPond() {
    this.pond = null; if (this.edit || this.biome.feast || this.biome.storm) return;
    const d = new THREE.Vector3(), hs = this.song.notes.map((n) => dirOf(n.lat, n.lon)); let best = POND + 3.2;
    for (const la of [-0.52, 0.52]) { for (let i = 0; i < 160; i++) { const lon = 0.15 + (((i + Math.abs(this.seed)) % 160) / 160) * (TAU - 0.8); dirOf(la, lon, d); let m = 11; for (const h of hs) m = Math.min(m, h.distanceTo(d) * this.R); if (m > best) { best = m; this.pond = { dir: d.clone(), lon, lat: la }; } } if (this.pond) break; }
    if (this.pond) { const p = this.pond; p.h = null; p.h = this.height(p.dir) - 0.25; }
  }
  /** terrain height above R for a unit direction */
  height(d) {
    const p = this.pond; if (!p || p.h === null) return this.land(d); const a = p.dir.distanceTo(d) * this.R; if (a > POND + 3) return this.land(d);
    return lerp(p.h, this.land(d), smooth(POND - 0.2, POND + 3, a)) + 0.3 * Math.exp(-((a - POND - 0.5) ** 2) * 2.2);
  }
  land(d) {
    const b = this.biome, al = Math.abs(latOf(d));
    const k = this.R / 60;
    let h = (noise3(d.x * 4 * k + 9, d.y * 4 * k, d.z * 4 * k) - 0.5) * 1.7;
    const m = smooth(0.74, 1.02, al) * (1 - smooth(1.2, 1.42, al));
    if (m > 0) { const n = noise3(d.x * 7 * k, d.y * 7 * k + 30, d.z * 7 * k); const rid = 1 - Math.abs(n * 2 - 1); h += m * b.peaks * Math.min(1, k) ** 1.7 * (0.25 + rid * rid * 1.1); }
    if (b.feast && d.y > 0.64) { const c = d.y, k2 = smooth(0.86, 0.46, Math.acos(Math.min(1, c))); return h * (1 - k2) + (this.R * (1 / c - 1)) * k2; }   // a level place for the table
    return h - smooth(1.36, 1.48, al) * 1.2;
  }
  makeGround() {
    const b = ball(), n = b.dirs.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), g = new THREE.BufferGeometry(), d = new THREE.Vector3();
    const a = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), q = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), e = 0.012;
    const at = (v, out) => { out.copy(v).normalize(); return out.multiplyScalar(this.R + this.height(out)); };
    for (let i = 0; i < n; i++) {   // the slope is felt out by two small steps to the side
      d.fromArray(b.dirs, i * 3); t1.set(d.z, 0, -d.x); if (t1.lengthSq() < 1e-5) t1.set(1, 0, 0); t1.normalize(); t2.crossVectors(d, t1);
      at(d, p0).toArray(pos, i * 3); at(q.copy(d).addScaledVector(t1, e), p1); at(q.copy(d).addScaledVector(t2, e), p2); a.crossVectors(p1.sub(p0), p2.sub(p0)).normalize().toArray(nor, i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(b.index, 1));
    this.groundMat = new THREE.ShaderMaterial({
      uniforms: { ...U, uWave: { value: new THREE.Vector4(0, 1, 0, -1) }, uWaveC: { value: new THREE.Color() }, uSnow: { value: new THREE.Color(this.biome.snow) }, uMoonAmt: { value: 0.5 }, uBars: { value: this.song.beats / this.song.bar }, uR: { value: this.R }, uGrid: { value: 0 }, uCols: { value: this.song.beats * 2 }, uTarget: { value: new THREE.Vector4(0, 0, 0, 0) }, uPond: { value: this.pond ? new THREE.Vector4(...this.pond.dir, 1) : new THREE.Vector4(0, 0, 0, 0) } },
      vertexShader: 'varying vec3 vN, vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normal; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: /* glsl */`
        precision highp float; varying vec3 vN, vW; uniform vec3 uSnow; uniform float uMoonAmt, uBars, uR, uGrid, uCols; uniform vec4 uTarget, uPond, uWave; uniform vec3 uWaveC;
        ${LIGHTING}
        float line(float x, float w, float f){ f = min(f,.2); return (1.-smoothstep(w, w+f*1.5, abs(x)))*smoothstep(.2,.08,f); }
        void main(){
          vec3 d = normalize(vW), n = normalize(vN), v = normalize(cameraPosition-vW);
          float dist = distance(cameraPosition,vW);
          float gr = vnoise(vW*1.3)*.6+vnoise(vW*4.1)*.4;
          vec3 nn = normalize(n + (vec3(vnoise(vW*2.2),vnoise(vW*2.2+7.),vnoise(vW*2.2+13.))-.5)*.28);
          float sh = shadowAt(vW, n);
          float nl = clamp(dot(nn,uLight)*.75+.25,0.,1.)*mix(.12,1.,sh);
          float up = dot(nn,d);
          vec3 snow = uSnow*(.93+.1*gr);
          float steep = smoothstep(.86,.62,dot(n,d));
          snow = mix(snow, vec3(.30,.33,.52), steep*.75);
          vec3 light = uShade*.62 + uSky*.24*up + uMoon*nl*uMoonAmt;
          vec3 g = glowAt(d);
          // the staff, pressed into the snow like sledge tracks
          float lat = asin(d.y)*180./PI, st = lat/${STEP_DEG.toFixed(2)}+${MID_STEP.toFixed(1)};
          float s2 = st*.5; float ln = fract(s2+.5)-.5;
          float inStaff = step(1.5,st)*step(st,10.5);
          float hw = .16/(uR*${((STEP_DEG * Math.PI) / 180 * 2).toFixed(4)});
          float staff = line(ln,hw,fwidth(s2))*inStaff;
          float lon = atan(d.x,d.z)/(2.*PI)*uBars; float bl = (fract(lon+.5)-.5);
          float bw = .13/(2.*PI*uR*cos(asin(d.y))/uBars);
          float bar = line(bl,bw,fwidth(lon))*step(1.95,st)*step(st,10.05);
          float mark = max(staff,bar);
          float wake = clamp(max(max(g.r,g.g),g.b)*1.2,0.,1.);
          snow *= 1.-mark*.42*(1.-.5*wake);
          vec3 c = snow*(light + g*2.5);
          float pk = max(c.r,max(c.g,c.b)); if(pk>.8) c *= (.8+.75*(1.-exp(-(pk-.8)/.75)))/pk;   // lamplight stays warm, it never burns the snow white
          c += mark*uWarm*(.05+.55*wake + .35*uJoy);
          if(uGrid>.01){
            float cx = atan(d.x,d.z)/(2.*PI)*uCols; 
            float dotm = (1.-smoothstep(.1,.16,length(vec2(fract(cx+.5)-.5,(fract(st+.5)-.5)*1.7))))*step(-1.5,st)*step(st,13.5);
            c += uGrid*dotm*uSky*1.1;
          }
          // the frozen pond: dark glass, the moon in it, and what the skates have written
          if(uPond.w>.5){ vec3 q = d*uR-uPond.xyz*uR; float a = length(q);
            if(a<6.){ vec3 e1 = normalize(vec3(uPond.z,0.,-uPond.x)), e2 = cross(uPond.xyz,e1); vec2 s = vec2(dot(q,e1),dot(q,e2));
              float edge = smoothstep(${(POND + 0.15).toFixed(2)},${(POND - 0.15).toFixed(2)},a+.35*(vnoise(vW*1.7)-.5));
              float cut = 0.; for(int i=0;i<5;i++){ float f = float(i); vec2 o = .9*vec2(cos(f*2.4),sin(f*2.4)); cut = max(cut, 1.-smoothstep(.02,.06,abs(length(s-o)-(2.1+.32*f)))); }
              vec3 r = reflect(-v,d); vec3 ice = mix(uShade*1.15,uSky*.95,.35+.65*pow(max(1.-max(dot(v,d),0.),0.),1.5)); ice += uSky*.22*smoothstep(.45,.7,vnoise(vW*.9+4.));
              ice += uMoon*(pow(max(dot(r,uLight),0.),40.)*1.1) + g*1.6 + cut*uMoon*.22; ice *= mix(.62,1.,sh); c = mix(c, ice, edge); } }
          // the comb's line of light and its warm wake
          vec3 cd = uCombDir; float ahead = dot(d, vec3(cd.z,0.,-cd.x)); float side = dot(vec3(d.x,0.,d.z),cd);
          if(side>0.){ float along = ahead*uR; float band = step(abs(lat),46.);
            c += band*uWarm*(exp(-along*along*5.)*1.1 + step(along,0.)*exp(along*.28)*.20); }
          // a ring of light runs out over the snow when new instruments wake up
          if(uWave.w>0.){ float a = acos(clamp(dot(d,uWave.xyz),-1.,1.))*uR-uWave.w; float k = (exp(-a*a*.3)*.95 + step(a,0.)*exp(a*.12)*.5)*smoothstep(3.,1.8,uWave.w/uR); c = mix(c, uWaveC*(1.15+.5*gr), min(k,.92)); }
          // target ring
          if(uTarget.w>.01){ float a = distance(d*uR, uTarget.xyz*uR); float rr = 3.1+.25*sin(uTime*6.); c += uTarget.w*uWarm*(exp(-(a-rr)*(a-rr)*16.)*1.3+exp(-a*.7)*.25); }
          // glitter
          vec3 cell = floor(vW*5.5); float h = hash31(cell); float dotr = smoothstep(.34,.1,length(fract(vW*5.5)-.5-(hash33(cell+9.)-.5)*.4)); vec3 gn = normalize(hash33(cell+3.)-.5+n*.6);
          float spark = pow(max(dot(gn,normalize(uLight+v)),0.),60.)*step(.8,h)*dotr*1.5*smoothstep(60.,8.,dist);
          c += spark*(uMoon*2.6*sh + g*7.);
          c += uSky*pow(max(1.-max(dot(n,v),0.),0.),4.)*.45;
          c = applyFog(c, dist);
          gl_FragColor = vec4(c,1.);
        }`,
    });
    this.ground = new THREE.Mesh(g, this.groundMat); this.ground.frustumCulled = false; this.group.add(this.ground);
  }
  /** Light pools are painted into an equirectangular map every frame, so the snow answers each note. */
  makeGlow() {
    this.glowRT = new THREE.WebGLRenderTarget(GLOW_W, GLOW_H, { type: THREE.HalfFloatType, depthBuffer: false });
    this.glowRT.texture.wrapS = THREE.RepeatWrapping; this.glowRT.texture.generateMipmaps = false;
    this.glowScene = new THREE.Scene(); this.glowCam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
    const q = new THREE.PlaneGeometry(2, 2), n = (this.edit ? 260 : this.song.notes.length) * 2 + 4;
    const g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position;
    this.gPos = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.gCol = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    this.gPos.setUsage(THREE.DynamicDrawUsage); this.gCol.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('gp', this.gPos); g.setAttribute('gc', this.gCol); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      vertexShader: 'attribute vec4 gp; attribute vec3 gc; varying vec2 q; varying vec3 c; void main(){ q = position.xy; c = gc; gl_Position = vec4((gp.xy+position.xy*gp.zw)*2.-1.,0.,1.); }',
      fragmentShader: 'varying vec2 q; varying vec3 c; void main(){ float r = length(q); float a = max(0.,1.-r); a = a*a*(.45+.55*a*a)+.35*exp(-r*r*22.); a *= smoothstep(1.,.8,r); gl_FragColor = vec4(c*a,1.); }',
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true,
    });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; this.glowScene.add(mesh); this.glowGeo = g;
  }
  makeHouses() {
    const b = this.biome, S = b.short(), L = b.long(), kinds = [...S, ...L];
    this.nShort = S.length; this.nLong = L.length; this.cap = this.edit ? 260 : Math.max(1, this.song.notes.length);
    this.houseMeshes = kinds.map((g) => { const m = toyInstances(g, this.cap, this.houseMat); g.dispose(); this.group.add(m); return m; });
    this.stars = toyInstances(M.paperStar(), this.cap, this.mat); this.group.add(this.stars); this.stage.noShadow.push(this.stars);
    this.houses = []; this.syncHouses();
  }
  /** Match the houses to the notes. In the composer this runs on every edit and keeps what is already standing. */
  syncHouses() {
    const notes = this.song.notes, r = rng(this.seed), old = new Map(this.houses.map((h) => [h.key, h])), used = this.houseMeshes.map(() => 0);
    this.houses = notes.slice(0, this.cap).map((n, i) => {
      const long = n.dur >= 2 || (n.dur >= 1.5 && this.song.bpm < 100), key = this.edit ? `${n.beat},${n.step}` : i, was = old.get(key);
      const q = this.edit ? rng(Math.round(n.beat * 2) * 31 + n.step + 5) : r, dir = dirOf(n.lat, n.lon), h = this.height(dir), size = long ? 1.12 : n.dur >= 1 ? 1.0 : 0.82;
      const kind = long ? this.nShort + Math.floor(q() * this.nLong) : (n.step + (q() < 0.3 ? 1 : 0) + 7) % this.nShort;
      const hs = { i, key, note: n, dir, r: this.R + h - 0.1, yaw: (q() - 0.5) * 1.1 + (q() < 0.25 ? Math.PI / 2 : 0), size, lit: was?.lit ?? 0, target: was?.target ?? (this.edit ? 1 : 0), pulse: was?.pulse ?? 0, kind, slot: used[kind]++, tint: tintOf(n.step), pos: dir.clone().multiplyScalar(this.R + h), top: (long ? 5 : 3.4) * size, seed: q(), grow: this.edit ? was?.grow ?? 0 : 1 };
      const m = this.houseMeshes[kind]; m.setMatrixAt(hs.slot, standAt(dir, hs.r, hs.yaw, hs.grow < 1 ? 0.01 : size)); m.state.setXYZ(hs.slot, hs.lit, 0, hs.seed); m.tint.setXYZ(hs.slot, hs.tint.r, hs.tint.g, hs.tint.b);
      return hs;
    });
    this.houseMeshes.forEach((m, k) => { m.count = used[k]; m.instanceMatrix.needsUpdate = m.tint.needsUpdate = m.state.needsUpdate = true; });
    this.stars.count = this.edit ? 0 : this.houses.length;
    if (this.edit && this.treeSets) this.clearTrees();
  }
  /** Fell the trees under new houses, regrow the ones that are free again. */
  clearTrees() {
    const m4 = new THREE.Matrix4();
    for (const [mesh, list] of this.treeSets) { list.forEach((t, j) => { t.near = this.houses.filter((h) => h.dir.distanceTo(t.dir) * this.R < 15); const cut = t.near.some((h) => h.dir.distanceTo(t.dir) * this.R < 3.3); if (cut !== !!t.cut) { t.cut = cut; mesh.setMatrixAt(j, standAt(t.dir, this.R + this.height(t.dir) - 0.12, t.yaw, cut ? 0.001 : t.s, m4)); } }); mesh.instanceMatrix.needsUpdate = true; }
  }
  makeScenery() {
    const r = rng(this.seed + 99), b = this.biome, d = new THREE.Vector3(), R = this.R;
    const near = (d, u) => (this.pond && this.pond.dir.distanceTo(d) * R < POND + Math.min(u, 3)) || this.houses.some((h) => h.dir.distanceTo(d) * R < u);
    const spots = [];
    const want = Math.round(620 * b.density * (R / 60) ** 2);
    for (let i = 0; i < want * 5 && spots.length < want; i++) {
      d.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); if (d.lengthSq() > 1 || d.lengthSq() < 0.01) continue; d.normalize();
      const lat = Math.abs(latOf(d)); if (lat > (b.feast ? 0.98 : 1.34)) continue;
      const cl = noise3(d.x * 5 + 50, d.y * 5, d.z * 5);
      if (cl < (lat > 0.62 ? 0.36 : 0.56)) continue;
      if (near(d, 3.3)) continue;
      spots.push({ dir: d.clone(), s: 0.7 + r() * 0.75, yaw: r() * TAU, seed: r() });
    }
    const put = (geo, list, opt = {}) => {
      const m = toyInstances(geo, Math.max(1, list.length), this.mat); m.count = list.length; geo.dispose();
      list.forEach((t, j) => { m.setMatrixAt(j, standAt(t.dir, R + this.height(t.dir) - 0.12, t.yaw, t.s)); m.state.setXYZ(j, opt.lit ?? 0, 0, t.seed); m.tint.setXYZ(j, 1, 0.8, 0.45); });
      this.group.add(m); return m;
    };
    this.trees = spots; const half = b.round ? spots.filter((_, i) => i % 3) : [];
    const pines = b.round ? spots.filter((_, i) => !(i % 3)) : spots;
    // planted in patches, so that whatever is behind the horizon or behind the camera need not be drawn
    const N = 20, hubs = Array.from({ length: N }, (_, i) => { const y = 1 - (2 * i + 1) / N, a = i * 2.39996; return new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); });
    const plant = (geo, all) => { const beds = hubs.map(() => []); for (const t of all) { let k = 0; hubs.forEach((h, i) => { if (h.dot(t.dir) > hubs[k].dot(t.dir)) k = i; }); beds[k].push(t); } beds.forEach((list, i) => { if (!list.length) return; const m = put(geo.clone(), list); m.hub = hubs[i]; m.reach = Math.max(...list.map((t) => hubs[i].angleTo(t.dir))); this.treeSets.push([m, list]); }); geo.dispose(); };
    this.treeSets = []; plant(b.sweet ? M.lolly('#ff6f91', '#fff1f0') : M.pine(...b.trees[0]), pines); if (half.length) plant(M.roundTree(b.trees[0][1]), half);
    if (this.edit) this.clearTrees(); else for (const t of spots) t.near = this.houses.filter((h) => h.dir.distanceTo(t.dir) * R < 15);
    // dancers: snowmen or sheep, who hop when the comb passes over them
    const free = (n, u, latMax) => { const out = []; for (let i = 0; i < 4000 && out.length < n; i++) { const la = (r() * 2 - 1) * latMax; dirOf(la, r() * TAU, d); if (near(d, u) || out.some((o) => o.dir.distanceTo(d) * R < 5)) continue; out.push({ dir: d.clone(), s: 0.85 + r() * 0.3, yaw: r() * TAU, seed: r(), hop: 0, lon: 0 }); out.at(-1).lon = lonOf(d); } return out; };
    this.dancers = free(b.sheep ? 26 : 14, 3, 0.6);
    this.dancerMesh = put(b.feast ? S.pierog() : b.sheep ? M.sheep() : b.sweet ? M.piernikMan() : M.snowman(), this.dancers);
    if (b.sheep) put(M.haystack(), free(14, 3.4, 0.65));
    if (b.peaks > 6) put(M.rock(), free(24, 4, 1.1).map((o) => ({ ...o, s: o.s * 1.3 })));
    // a toy train goes round at the edge of the staff, one lap for every turn of the comb
    if (['pines', 'alps', 'gdansk', 'piernik'].includes(this.song.biome)) {
      this.train = { lat: -0.7, cars: [[0, P.ruby], [1, P.emerald], [2, P.sapphire], [1, P.gold], [2, P.ruby]].map(([k, c]) => { const m = new THREE.Mesh(M.trainCar(k, c), this.trainMat ??= toyMaterial({ lit: 1 })); m.frustumCulled = false; m.matrixAutoUpdate = false; this.group.add(m); return m; }) }; this.disposables.push(this.trainMat);
      const rail = []; for (let i = 0; i < Math.round(R * 4.2); i++) rail.push({ dir: dirOf(-0.7, (i / Math.round(R * 4.2)) * TAU), s: 1, yaw: 0, seed: 0 });
      const rb = new Builder(); rb.box(0.22, 0.12, 1.7, '#5b3520', { at: [0, 0.12, 0] }); for (const s of [-1, 1]) rb.box(1.35, 0.1, 0.1, P.brass, { at: [0, 0.24, s * 0.55], metal: 0.8 }); this.railMesh = put(rb.build(), rail);
      for (const [mesh, list] of this.treeSets) list.forEach((t, j) => { if (Math.abs(latOf(t.dir) + 0.7) * R < 2.6) mesh.setMatrixAt(j, standAt(t.dir, R, 0, 0.001)); });
    }
    const own = (g, n) => Array.from({ length: n }, () => { const m = new THREE.Mesh(g, this.lifeMat ??= toyMaterial({ lit: 1 })); m.frustumCulled = false; m.matrixAutoUpdate = false; this.group.add(m); return m; });
    const show = visitors(this.song);   // who passes through: the planet of the day picks its own visitors
    if (show === 'gdansk') { this.ship = own(M.ship(), 1)[0]; for (const [mesh, list] of this.treeSets) list.forEach((t, j) => { if (Math.abs(latOf(t.dir) - 0.6) * R < 5) mesh.setMatrixAt(j, standAt(t.dir, R, 0, 0.001)); }); }
    if (show === 'blizzard') { const B = own(M.swallow(), 9), w = M.wing(), L = own(w, 9), Rr = own(w, 9); this.birds = B.map((m, i) => ({ m, l: L[i], r: Rr[i] })); }
    const line = (geos, gaps, lat, k, o = {}) => { const all = geos.map((g) => own(g, 1)[0]); let a = 0; this.parade = { all, at: gaps.map((g) => (a += g)), lat, k, ...o }; for (const [mesh, list] of this.treeSets) list.forEach((t, j) => { if (Math.abs(latOf(t.dir) - lat) * R < 4) mesh.setMatrixAt(j, standAt(t.dir, R, 0, 0.001)); }); };
    if (show === 'szopka') line([M.paperStar(), M.camel(P.ruby, P.sapphire), M.camel(P.emerald, P.magenta), M.camel(P.sapphire)], [0, 4.5, 4.6, 4.6], 0.57, 1.25, { star: 1, step: 1 });
    if (show === 'meadow') { line([M.turon(), M.starBearer(), M.king(), M.angel(), M.imp()], [0, 3.6, 2.8, 2.8, 2.8], this.biome.feast ? -0.55 : 0.57, 1.45, { step: 1 }); this.jaw = own(M.jaw(), 1)[0]; }
    if (show === 'tatry') line([M.pony(), M.kulig(P.emerald), M.kulig(P.ruby), M.kulig(P.gold), M.kulig(P.sapphire)], [0, 3.1, 3.2, 3.2, 3.2], 0.57, 1.15, {});
    // lamp posts mark the bar lines at the edges of the staff
    const lamps = [], bars = this.song.beats / this.song.bar;
    for (let i = 0; i < bars; i++) for (const st of [1, 11]) lamps.push({ dir: dirOf(((st - MID_STEP) * STEP_DEG * Math.PI) / 180, (i / bars) * TAU), s: 0.9, yaw: 0, seed: r(), lon: (i / bars) * TAU });
    for (let i = lamps.length; i--;) if (this.pond && this.pond.dir.distanceTo(lamps[i].dir) * R < POND + 0.8) lamps.splice(i, 1);
    this.lamps = lamps; this.lampMesh = put(M.lamp(), lamps);
    if (this.pond) this.skaters = [[P.ruby, P.emerald], [P.gold, P.sapphire], [P.emerald, P.ruby]].map(([c, h]) => { const m = new THREE.Mesh(M.skrzat(c, h), this.mat); m.frustumCulled = false; m.matrixAutoUpdate = false; this.group.add(m); return m; });
  }
  makeComb() {
    const R = this.R; this.comb = new THREE.Group(); this.combMat = toyMaterial(); this.disposables.push(this.combMat);
    const b = new Builder(), m = { metal: 1 }, r = R + 20;
    const arc = (r, t, w, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, (i + 0.5) / n); b.push(0, Math.sin(a) * r, Math.cos(a) * r, -a, 0, 0).box(w, (Math.abs(a1 - a0) * r) / n * 1.03, t, P.brass, m).pop(); } };
    arc(r, 1.7, 1.5, -0.84, 0.84, 34); arc(r + 1.05, 0.4, 2.6, -0.84, 0.84, 34);
    arc(r, 1.0, 0.9, 0.84, Math.PI / 2, 12); arc(r, 1.0, 0.9, -0.84, -Math.PI / 2, 12);
    for (let i = -7; i <= 7; i++) { const a = i * 0.105 + 0.05; b.push(0, Math.sin(a) * r, Math.cos(a) * r, -a, 0, 0).cyl(0.26, 0.26, 1.0, P.gold, { rot: [0, 0, Math.PI / 2], at: [0, 0, 0], seg: 8, metal: 0.8 }).pop(); }
    this.comb.add(new THREE.Mesh(b.build(), this.combMat));
    this.tines = [];
    for (let s = -1; s <= 13; s++) {
      const a = ((s - MID_STEP) * STEP_DEG * Math.PI) / 180, t = new Builder(), L = 8.6;
      t.box(0.6, 0.95, L, P.brass, { at: [0, 0, -L / 2], ...m }).box(0.8, 0.7, 1.0, P.cream, { at: [0, 0, -L + 0.2], metal: 0.91 });
      const mesh = new THREE.Mesh(t.build(), toyMaterial()); this.disposables.push(mesh.material);
      mesh.position.set(0, Math.sin(a) * (r - 0.6), Math.cos(a) * (r - 0.6)); mesh.rotation.x = -a; mesh.userData.a = a;
      this.comb.add(mesh); this.tines.push(mesh);
    }
    // a thin curtain of light under the tines
    const cg = new THREE.PlaneGeometry(1, 1, 60, 1), cp = cg.attributes.position, cu = cg.attributes.uv;
    for (let i = 0; i < cp.count; i++) { const a = lerp(-0.72, 0.72, cu.getX(i)), rr = lerp(R - 1, R + 9, cu.getY(i)); cp.setXYZ(i, 0, Math.sin(a) * rr, Math.cos(a) * rr); }
    this.curtain = new THREE.Mesh(cg, new THREE.ShaderMaterial({
      uniforms: { ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 u; uniform vec3 uWarm; uniform float uTime, uJoy; void main(){ float e = smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x); float s = .7+.3*sin(u.x*90.+uTime*1.5)*sin(u.x*37.-uTime); gl_FragColor = vec4(uWarm*e*s*pow(max(0.,1.-u.y),2.2)*(.20+.12*uJoy),1.); }',
    }));
    this.curtain.frustumCulled = false; this.stage.noShadow.push(this.curtain); this.comb.add(this.curtain);
    this.comb.traverse((o) => (o.frustumCulled = false));
    this.group.add(this.comb);
  }
  makeClef() {
    const R = this.R, u = (STEP_DEG * Math.PI) / 180, back = (-1.35 * 6.6) / R;
    const curve = new THREE.CatmullRomCurve3(CLEF.map(([x, y]) => { const d = dirOf((y + 2 - MID_STEP) * u, back + x * u * 0.62); return d.multiplyScalar(R + this.height(d) + 0.12); }));
    const b = new Builder(); b.add(new THREE.TubeGeometry(curve, 160, 0.42, 6), P.brass, { metal: 1 });
    const e = dirOf((-2.4 + 2 - MID_STEP) * u, back - 1.2 * u * 0.62); b.ball(1.0, P.brass, { at: e.multiplyScalar(R + this.height(e) + 0.1).toArray(), metal: 1 });
    this.clef = new THREE.Mesh(b.build(), this.mat); this.group.add(this.clef);
  }
  makeKey() {
    const s = this.R * 0.5;
    this.key = new THREE.Mesh(M.key(s), this.combMat); this.key.position.y = this.R - 1.5 + 0; this.key.scale.setScalar(1);
    this.hub = new THREE.Mesh(M.hub(s), this.combMat); this.hub.position.y = -this.R + 1;
    this.group.add(this.key, this.hub);
    // the drum and its crank belong to the comb: the planet turns, they stand still
    const cols = { pines: [P.emerald, P.ruby, P.gold], szopka: ['#5a2a86', P.ruby, P.gold], meadow: ['#1f6f96', P.coral, P.gold], alps: [P.sapphire, P.ruby, P.gold], tatry: [P.ruby, P.sapphire, P.gold], blizzard: ['#1c5a6e', P.ruby, '#7cc4e8'], piernik: ['#8a4a22', '#ff6f91', '#ffd9e4'], gdansk: ['#1d4d7a', P.coral, P.gold], stol: ['#8e1330', P.emerald, P.gold] }[this.song.biome];
    this.boxMat = toyMaterial({ space: true }); this.disposables.push(this.boxMat); this.box = new THREE.Group(); const box = new THREE.Mesh(M.musicBox(this.R, cols), this.boxMat); this.crank = new THREE.Mesh(M.crank(this.R), this.boxMat);
    this.box.position.y = -this.R * 1.2; this.crank.position.set(Math.sin(0.35) * this.R * 0.6, -this.R * 0.28, Math.cos(0.35) * this.R * 0.6); this.crank.rotation.order = 'YXZ'; this.crank.rotation.y = 0.35; box.frustumCulled = this.crank.frustumCulled = false; this.box.add(box, this.crank); this.comb.add(this.box);
  }
  /** On the Christmas Eve planet the pole carries a table; guests found on other planets are sitting at it. */
  makeTable(found) {
    const y = this.R - 0.1; this.feast = new THREE.Group(); this.feast.position.y = y; this.feast.scale.setScalar(1.32); this.group.add(this.feast); this.key.visible = false;
    this.feastMat = toyMaterial({ lit: 1 }); this.disposables.push(this.feastMat); const add = (g, p = this.feast) => { const o = new THREE.Mesh(g, this.feastMat); o.frustumCulled = false; p.add(o); return o; };
    add(S.table()); this.seated = Object.keys(S.GUEST).map((id, i) => { if (!found[id]) return null; const a = S.seatAngle(i), o = add(S.GUEST[id]()); o.position.set(Math.sin(a) * S.SEAT_R, 2.6, Math.cos(a) * S.SEAT_R); o.rotation.y = a + Math.PI; o.scale.setScalar(2.3); o.userData.hop = 0; return o; });
    const st = M.paperStar(); this.topStar = add(st); this.topStar.position.y = 12.8; this.topStar.scale.setScalar(3);
  }
  aim(target) { this.groundMat.uniforms.uTarget.value.set(target?.dir.x ?? 0, target?.dir.y ?? 0, target?.dir.z ?? 0, target ? 1 : 0); }
  setLit(i, v = 1) { this.houses[i].target = v; }
  /** Send a ring of light round the planet; houses hop and trees flash as it passes. */
  wave(dir, color) { const u = this.groundMat.uniforms; u.uWave.value.set(dir.x, dir.y, dir.z, 0.01); u.uWaveC.value.set(color); }
  hit(i, amt = 1) { this.houses[i].pulse = amt; const t = this.houses[i].note.step + 1; if (this.vibe[t] !== undefined) this.vibe[t] = 1; }
  pluckTine(step) { this.vibe[clamp(step + 1, 0, 14)] = 1; }
  get litCount() { return this.houses.reduce((a, h) => a + (h.target > 0.5 ? 1 : 0), 0); }

  /** Leave out the patches of trees that this camera cannot see. From space (near = false) all of them stay. */
  cull(cam, near, one = true) {
    if (this.edit) return; const c = cam.length(), far = Math.acos(Math.min(1, this.R / c)) + Math.acos(this.R / (this.R + 8 + this.biome.peaks));
    for (const [m] of this.treeSets) { if (!m.boundingSphere) { m.computeBoundingSphere(); m.boundingSphere.radius += 3; m.frustumCulled = true; } m.visible = !near || m.hub.angleTo(cam) < far + m.reach; }
    this.packHouses(cam, near && one ? far + 6 / this.R : 9);
  }
  /** Houses in sight take the first places in their mesh, so that the ones behind the horizon need not be drawn at all. */
  packHouses(cam, reach) {
    const c = Math.cos(Math.min(reach, Math.PI)) * cam.length(), all = reach > Math.PI; let same = true;
    for (const h of this.houses) { const on = all || !(h.dir.dot(cam) < c); if (on !== (h.on ?? true)) { same = false; h.on = on; } }
    if (same) return; const front = this.houseMeshes.map(() => 0), m4 = this._m4 ??= new THREE.Matrix4();
    for (const on of [true, false]) { if (!on) this.houseMeshes.forEach((m, k) => { m.count = front[k]; }); for (const h of this.houses) { if ((h.on ?? true) !== on) continue; const m = this.houseMeshes[h.kind]; h.slot = front[h.kind]++; m.setMatrixAt(h.slot, standAt(h.dir, h.r, h.yaw, h.size, m4)); m.state.setXYZ(h.slot, h.lit * (h.gold ? 1.35 : 1), h.pulse * h.lit + (h.lit < 0.5 ? h.pulse * 0.25 : 0), h.seed); m.tint.setXYZ(h.slot, h.tint.r, h.tint.g, h.tint.b); } }
    for (const m of this.houseMeshes) m.instanceMatrix.needsUpdate = m.tint.needsUpdate = m.state.needsUpdate = true;
  }
  update(dt, time, lonComb, targets) {
    const m4 = this._m4 ??= new THREE.Matrix4(), v = this._v ??= new THREE.Vector3();
    this.comb.rotation.y = lonComb; U.uCombDir.value.set(Math.sin(lonComb), 0, Math.cos(lonComb));
    this.key.rotation.y = lonComb * 2; this.crank.rotation.z = -lonComb * 4;
    this.tines.forEach((t, i) => {
      this.vibe[i] *= Math.exp(-dt * 4.2); const a = this.vibe[i];
      t.rotation.z = Math.sin(time * 62) * a * 0.02; t.position.x = Math.sin(time * 58) * a * 0.32; t.rotation.y = Math.sin(time * 58) * a * 0.035;
      t.material.uniforms.uTint.value.setRGB(1, 0.8, 0.5);
    });
    let gi = 0; const gp = this.gPos.array, gc = this.gCol.array;
    for (const h of this.houses) {
      h.lit = damp(h.lit, h.target, h.target > h.lit ? 5 : 2.5, dt); h.pulse *= Math.exp(-dt * 3.4);
      const mesh = this.houseMeshes[h.kind]; mesh.state.setXYZ(h.slot, h.lit * (h.gold ? 1.35 : 1), h.pulse * h.lit + (h.lit < 0.5 ? h.pulse * 0.25 : 0), h.seed);
      if (h.grow < 1) { h.grow = Math.min(1, h.grow + dt * 3.2); const e = h.grow, s = 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2; mesh.setMatrixAt(h.slot, standAt(h.dir, h.r, h.yaw, h.size * Math.max(0.01, s), m4)); mesh.instanceMatrix.needsUpdate = true; }
      // hovering star over each dark house
      const s = (1 - h.lit) * (targets.includes(h) ? 1.5 : 1) * (this.edit ? 0 : 1);
      v.copy(h.dir); standAt(v, h.r + h.top + 1.3 + Math.sin(time * 2 + h.seed * 9) * 0.25, time * 1.4 + h.seed * 9, Math.max(0.001, s * 0.9), m4); this.stars.setMatrixAt(h.i, m4);
      this.stars.state.setXYZ(h.i, 1, 0, h.seed);
      const big = this.houseMat.uniforms.uBig.value, power = h.lit * (0.62 + (big > 1.3 ? 0.9 : 1.9) * h.pulse), rad = ((6.2 + (h.gold ? 1.8 : 0) + 3.2 * h.pulse) * (0.45 + 0.55 * big)) / this.R;
      const u = mod(h.note.lon / TAU, 1), w = h.note.lat / Math.PI + 0.5, ru = rad / TAU / Math.cos(h.note.lat), rv = rad / Math.PI;
      for (const o of [0, u > 0.5 ? -1 : 1]) { gp.set([u + o, w, ru, rv], gi * 4); gc.set([h.tint.r * power, h.tint.g * power, h.tint.b * power], gi * 3); gi++; }
    }
    for (const L of this.lanterns ?? []) { const u = L.lon / TAU, w = L.lat / Math.PI + 0.5, rad = 9 / this.R; for (const o of [0, u > 0.5 ? -1 : 1]) { gp.set([u + o, w, rad / TAU / Math.max(0.2, Math.cos(L.lat)), rad / Math.PI], gi * 4); gc.set([0.30, 0.19, 0.08], gi * 3); gi++; } }
    this.glowGeo.instanceCount = gi; this.gPos.needsUpdate = this.gCol.needsUpdate = true;
    for (const m of this.houseMeshes) m.state.needsUpdate = true;
    this.stars.instanceMatrix.needsUpdate = this.stars.state.needsUpdate = true;
    // trees wake up with their neighbours; a slice per frame is enough
    this._ti = ((this._ti ?? 0) + 1) % 6;
    const W = this.groundMat.uniforms.uWave.value; for (const [mesh, list] of this.treeSets) { for (let i = this._ti; i < list.length; i += 6) { const t = list[i]; let l = U.uJoy.value * 0.8; for (const h of t.near) l += h.lit * 0.3; if (W.w > 0) { const a = Math.acos(Math.min(1, t.dir.x * W.x + t.dir.y * W.y + t.dir.z * W.z)) * this.R; if (a < W.w && a > W.w - 22) l = 1; } mesh.state.setX(i, Math.min(1, l)); } mesh.state.needsUpdate = true; }
    const prev = this._lon ?? lonComb; const step = mod(lonComb - prev, TAU); this._lon = lonComb;
    const passed = (lon) => step < 1 && mod(lon - prev, TAU) < step;
    this.dancers.forEach((c, i) => {
      if (passed(c.lon)) c.hop = 1;
      if (U.uJoy.value > 0.98 && c.hop <= 0 && Math.random() < dt * 1.2) c.hop = 1;
      if (c.hop > 0) { c.hop = Math.max(0, c.hop - dt * 1.7); c.yaw += dt * 5 * (c.seed > 0.5 ? 1 : -1); }
      const y = Math.abs(Math.sin(c.hop * TAU)) * 1.5; this.dancerMesh.setMatrixAt(i, standAt(c.dir, this.R + this.height(c.dir) - 0.1 + y, c.yaw, c.s, m4));
    }); this.dancerMesh.instanceMatrix.needsUpdate = true;
    if (this.feast) { this.topStar.rotation.y = time * 0.5; const b = Math.floor(mod(lonComb / TAU, 1) * this.song.beats); if (b !== this._fb) { this._fb = b; const c = this.seated.filter(Boolean); if (c.length) c[(b * 5) % c.length].userData.hop = 1; } for (const o of this.seated) if (o) { o.userData.hop = Math.max(0, o.userData.hop - dt * 2); o.position.y = 2.6 + Math.sin(o.userData.hop * Math.PI) * 1.1; } }
    if (this.skaters) {   // one big loop for every four bars, so they waltz when the carol does
      const p = this.pond, up = p.dir, e1 = this._e1 ??= new THREE.Vector3(up.z, 0, -up.x).normalize(), e2 = this._e2 ??= new THREE.Vector3().crossVectors(up, e1), T = this._T ??= new THREE.Vector3(), Z = this._Z ??= new THREE.Vector3(), X = this._X ??= new THREE.Vector3(), Y = this._Y ??= new THREE.Vector3();
      const ph = (lonComb / TAU) * (this.song.beats / this.song.bar / 4) * TAU;
      this.skaters.forEach((m, i) => {
        const at = (a, out) => { const r = 2.7 + 0.75 * Math.sin(a * 2 + i * 1.3); return out.copy(up).multiplyScalar(this.R + p.h).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r); };
        const a = ph + (i * TAU) / 3; at(a, T); at(a + 0.05, Z).sub(T).normalize(); Y.copy(up).addScaledVector(v.copy(up).multiplyScalar(this.R + p.h).sub(T), 0.09 + 0.03 * Math.sin(a * 6)).normalize(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z);
        if (U.uJoy.value > 0.98) { const s = time * 7 + i; const c = Math.cos(s), q = Math.sin(s); v.copy(X); X.multiplyScalar(c).addScaledVector(Z, q); Z.multiplyScalar(c).addScaledVector(v, -q); }
        m.matrix.makeBasis(X.multiplyScalar(1.5), Y.multiplyScalar(1.5), Z.multiplyScalar(1.5)).setPosition(T.addScaledVector(up, Math.abs(Math.sin(this.cheer * 15 + i)) * Math.min(1, this.cheer * 3) * 1.4)); m.matrixWorldNeedsUpdate = true;
      });
    }
    this.cheer = Math.max(0, (this.cheer ?? 0) - dt / 2.2); const joy = Math.abs(Math.sin(this.cheer * 2.2 * 7)) * Math.min(1, this.cheer * 3);
    if (this.ship) {   // under full sail over the drifts, once round for every turn of the comb
      const lon = lonComb + 0.55, la = 0.6 + 0.03 * Math.sin(lon * 3); dirOf(la, lon, v); standAt(v, this.R + this.height(v) + 0.7 + Math.sin(time * 1.4) * 0.25 + joy * 1.1, Math.PI / 2, 1.25, this.ship.matrix); this.ship.matrix.multiply(m4.makeRotationFromEuler(EU.set(Math.sin(time * 1.4 + 0.8) * 0.07, 0, Math.sin(time * 1.05) * 0.09))); this.ship.matrixWorldNeedsUpdate = true;
    }
    if (this.parade) { const q = this.parade, beat = (lonComb / TAU) * this.song.beats; q.all.forEach((m, i) => {   // walking in step with the carol
      const up = q.star && !i, lon = lonComb + 0.75 - q.at[i] / (this.R * Math.cos(q.lat)), la = q.lat + 0.035 * Math.sin(lon * 4); dirOf(la, lon, v);
      const hop = up ? 8.5 + 0.5 * Math.sin(time) : Math.abs(Math.sin((beat + i * 0.5) * Math.PI)) * (q.step ? 0.22 : 0.12) - 0.1 + Math.abs(Math.sin(this.cheer * 15 + i)) * Math.min(1, this.cheer * 3) * 1.3; standAt(v, this.R + this.height(v) + hop, Math.PI / 2, up ? 2.6 : q.k, m.matrix);
      m.matrix.multiply(up ? m4.makeRotationZ(time * 0.4) : m4.makeRotationFromEuler(EU.set(Math.sin((beat + i * 0.5) * TAU) * 0.035, -0.14 * Math.cos(lon * 4), Math.sin((beat + i * 0.5) * Math.PI) * 0.05))); m.matrixWorldNeedsUpdate = true;
    }); if (this.jaw) { const snap = Math.pow(Math.abs(Math.cos(beat * Math.PI)), 3); this.jaw.matrix.copy(q.all[0].matrix).multiply(m4.makeTranslation(0, 1.92, 0.88)).multiply(m4.makeRotationX(0.62 * (1 - snap))); this.jaw.matrixWorldNeedsUpdate = true; } }
    if (this.groundMat.uniforms.uWave.value.w > 0) { const w = this.groundMat.uniforms.uWave.value, was = w.w; w.w += dt * 44; for (const h of this.houses) { const a = Math.acos(Math.min(1, h.dir.x * w.x + h.dir.y * w.y + h.dir.z * w.z)) * this.R; if (a >= was && a < w.w) h.pulse = Math.max(h.pulse, 0.8); } if (w.w > this.R * 3.1) w.w = -1; }
    if (this.birds) this.birds.forEach((o, i) => {   // the swallows keep a little ahead of the comb, over the notes being played
      const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, lon = lonComb + 0.34 - row * 0.05 + 0.02 * Math.sin(time * 0.7 + i), la = 0.2 * Math.sin(lonComb * 5) + sd * row * 0.05 + 0.012 * Math.sin(time * 1.9 + i * 2);
      dirOf(la, lon, v); standAt(v, this.R + 9.5 + 0.9 * Math.sin(time * 1.3 + i * 1.7), Math.PI / 2, 1.25, o.m.matrix); o.m.matrix.multiply(m4.makeRotationZ(-0.35 * Math.cos(lonComb * 5) + 0.1 * Math.sin(time + i)));
      const glide = 0.5 + 0.5 * Math.sin(time * 0.9 + i), f = 0.18 + Math.sin(time * 13 + i * 1.1) * (0.25 + 0.5 * glide);
      o.l.matrix.copy(o.m.matrix).multiply(m4.makeRotationZ(f)); o.r.matrix.copy(o.m.matrix).multiply(m4.makeRotationZ(-f)).multiply(m4.makeRotationY(0)).scale(v.set(-1, 1, 1)); for (const x of [o.m, o.l, o.r]) x.matrixWorldNeedsUpdate = true;
    });
    if (this.train) this.train.cars.forEach((c, i) => {
      const la = this.train.lat, lon = lonComb * 1 + 0.8 - (i * 2.75) / (this.R * Math.cos(la)); dirOf(la, lon, v); standAt(v, this.R + this.height(v) + 0.1, Math.PI / 2, 1.15, c.matrix); c.matrixWorldNeedsUpdate = true;
      if (i === 0) { this.train.smoke = v.clone().multiplyScalar(this.R + this.height(v) + 3.2); this.train.up = v.clone(); }
    });
    this.lamps.forEach((l, i) => { if (passed(l.lon)) l.on = 1; l.on = (l.on ?? 0) * Math.exp(-dt * 1.2); this.lampMesh.state.setXYZ(i, Math.max(0.12 + 0.8 * U.uJoy.value, l.on), 0, l.seed); }); this.lampMesh.state.needsUpdate = true;
    const r = this.stage.renderer; r.setRenderTarget(this.glowRT); r.setClearColor(0, 1); r.clear(); r.render(this.glowScene, this.glowCam);
  }
  /** Whoever is out on this planet and might like to be greeted. */
  get folk() { return this._folk ??= [...(this.parade?.all.slice(this.parade.star ? 1 : 0) ?? []), ...(this.ship ? [this.ship] : []), ...(this.skaters ?? [])]; }
  dispose() {
    this.stage.scene.remove(this.group);
    this.stage.noShadow = this.stage.noShadow.filter((o) => o !== this.stars && o !== this.curtain);
    this.group.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); });
    this.disposables.forEach((d) => d.dispose()); this.groundMat.dispose(); this.glowRT.dispose(); this.glowGeo.dispose();
  }
}
