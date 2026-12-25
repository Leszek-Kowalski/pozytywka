// Rendering core: one "painted toy" material for everything, a moon shadow map,
// a glow map wrapped round the planet, and a small bloom + tilt-shift finish.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 },
  uLight: { value: new THREE.Vector3(0.4, 0.8, 0.5) },
  uLightVP: { value: new THREE.Matrix4() },
  uShadow: { value: null },
  uShadowOn: { value: 1 },
  uShadowPx: { value: 1 / 2048 },
  uGlow: { value: null },
  uFog: { value: 0.0 },
  uFogCol: { value: new THREE.Color('#1b2a5e') },
  uMoon: { value: new THREE.Color('#aebdff') },
  uShade: { value: new THREE.Color('#1a2050') },
  uSky: { value: new THREE.Color('#3a4a9a') },
  uWarm: { value: new THREE.Color('#ffb04a') },
  uJoy: { value: 0 },              // 0 wound down .. 1 whole carol restored
  uCombDir: { value: new THREE.Vector3(1, 0, 0) },
};

const LIGHTING = /* glsl */`
uniform vec3 uLight, uFogCol, uMoon, uShade, uSky, uWarm, uCombDir;
uniform float uFog, uShadowOn, uShadowPx, uTime, uJoy;
uniform sampler2D uShadow, uGlow;
uniform mat4 uLightVP;
const float PI = 3.14159265;
float hash31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 hash33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vnoise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float shadowAt(vec3 wp, vec3 n){
  if(uShadowOn < .5) return 1.;
  vec4 s = uLightVP * vec4(wp + n*.12, 1.);
  vec3 c = s.xyz/s.w*.5+.5;
  if(c.x<.01||c.x>.99||c.y<.01||c.y>.99||c.z>1.) return 1.;
  float r = 0.; float z = c.z - .0012;
  for(int i=0;i<4;i++){ vec2 o = vec2(float(i&1)*2.-1., float(i>>1)*2.-1.)*uShadowPx*.9;
    r += step(z, texture2D(uShadow, c.xy+o).r); }
  float e = max(abs(c.x-.5),abs(c.y-.5))*2.;
  return mix(r*.25, 1., smoothstep(.8,.98,e));
}
vec2 dirUV(vec3 d){ return vec2(atan(d.x,d.z)/(2.*PI)+ (d.x<0.&&false?1.:0.), asin(clamp(d.y,-1.,1.))/PI+.5); }
vec3 glowAt(vec3 d){ vec2 uv = dirUV(d); uv.x = fract(uv.x); vec3 g = textureLod(uGlow, uv, 0.).rgb; return g/(1.+max(g.r,max(g.g,g.b))*.45); }
vec3 applyFog(vec3 c, float dist){ float f = 1.-exp(-pow(max(dist*uFog,0.),1.6)); return mix(c, uFogCol, f); }
vec3 envMap(vec3 r, vec3 up){           // a painted studio for brass and foil
  float h = dot(r, up);
  vec3 c = mix(vec3(.05,.05,.13), vec3(.30,.34,.62), smoothstep(-.4,.9,h));
  c += vec3(1.,.72,.38)*smoothstep(.10,.0,abs(h-.02))*.5;
  c += vec3(1.,.96,.86)*smoothstep(.86,.97,dot(r,uLight))*1.25;
  c += vec3(.55,.6,1.)*smoothstep(.75,.9,dot(r,normalize(cross(up,uLight)+up*.4)))*.8;
  return c;
}
`;

const TOY_VS = /* glsl */`
attribute vec3 aCol; attribute vec2 aM;
#ifdef USE_INSTANCING
attribute vec3 aState; attribute vec3 aTint;
#endif
varying vec3 vCol, vN, vW, vTint; varying vec2 vM; varying vec3 vState;
uniform vec3 uState, uTint; uniform float uBig;
void main(){
  vec3 p = position*uBig; vec3 st = uState; vTint = uTint;
  #ifdef USE_INSTANCING
    st = aState; vTint = aTint;
  #endif
  float q = st.y;                                   // plucked: squash and stretch like a rubber stamp
  p.y *= 1. + .22*sin(q*9.42)*q; p.xz *= 1. - .10*sin(q*9.42)*q;
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = modelMatrix*instanceMatrix;
  #endif
  vec4 w = m*vec4(p,1.);
  vW = w.xyz; vN = normalize(mat3(m)*normal); vCol = aCol; vM = aM; vState = st;
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

const TOY_FS = /* glsl */`
precision highp float;
varying vec3 vCol, vN, vW, vTint; varying vec2 vM; varying vec3 vState;
${LIGHTING}
uniform float uSpace;    // 1: not standing on the planet (no ground bounce)
void main(){
  vec3 n = normalize(vN), up = normalize(vW);
  vec3 v = normalize(cameraPosition - vW);
  if(dot(n,v)<0. && !gl_FrontFacing) n = -n;
  vec3 col = vCol;
  // vM.x: 0 paint, (0,1] window light, >1 bulb.  vM.y: metal / foil
  float lit = vState.x, pulse = vState.y;
  if(vM.y>.9 && uSpace<.5){ float cd = distance(cameraPosition,vW); if(hash31(vec3(gl_FragCoord.xy,1.))>smoothstep(9.,19.,cd)) discard; }
  float nl = dot(n,uLight);
  float sh = shadowAt(vW, n);
  float wrap = clamp(nl*.7+.3,0.,1.)*mix(.25,1.,sh);
  float sky = .5+.5*dot(n,up);
  vec3 lightv = uShade*(.6+.4*sky) + uSky*.36*sky + uMoon*wrap*.78;
  vec3 g = uSpace>.5 ? vec3(0.) : glowAt(up);
  lightv += g*(.72-.5*dot(n,up))*1.35;
  vec3 c = col*lightv;
  if(vM.y>.01){
    vec3 crinkle = (hash33(floor(vW*3.1)+floor(n*4.))-.5)*.35*step(vM.y,.75);
    vec3 r = reflect(-v, normalize(n+crinkle));
    vec3 e = envMap(r, uSpace>.5?vec3(0.,1.,0.):up);
    float f = pow(max(1.-max(dot(n,v),0.),0.),4.);
    c = mix(c, col*e*2.1 + e*f*.5 + col*lightv*.35 + col*g*.8, vM.y);
  }
  float rim = pow(max(1.-max(dot(n,v),0.),0.),3.)*(.35+.65*sky);
  c += uSky*rim*.35;
  if(vM.x>.01){
    float fl = .92+.08*sin(uTime*7.+vState.z*40.)*sin(uTime*3.1+vState.z*17.);
    if(vM.x>1.5){                                    // fairy bulbs: twinkle once the neighbourhood is awake
      float tw = .55+.45*sin(uTime*2.6+vCol.r*20.+vCol.g*31.+vState.z*50.);
      c = mix(c*.8, vCol*(1.4+2.2*tw)*(.4+lit), clamp(lit*1.3,0.,1.));
    } else {
      vec3 w = mix(uWarm, vTint, .45);
      vec3 on = w*(1.55+2.6*pulse)*fl;
      c = mix(vec3(.05,.07,.17)+uSky*.12*rim, on, clamp(lit,0.,1.)*vM.x)*max(1.,lit);
    }
  }
  c = applyFog(c, distance(cameraPosition,vW));
  gl_FragColor = vec4(c,1.);
}`;

export function toyMaterial(opts = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: TOY_VS, fragmentShader: TOY_FS, side: opts.side ?? THREE.FrontSide,
    uniforms: { ...U, uState: { value: new THREE.Vector3(opts.lit ?? 0, 0, 0) }, uTint: { value: new THREE.Color('#ffc46b') }, uSpace: { value: opts.space ? 1 : 0 }, uBig: { value: 1 } },
  });
}
export { LIGHTING };

// ------------------------------------------------------------------ geometry builder

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _n = new THREE.Matrix3(), _v = new THREE.Vector3();

/** Collects simple shapes into one painted geometry. */
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.stack = [new THREE.Matrix4()]; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
    this.stack.push(this.stack.at(-1).clone().multiply(m)); return this;
  }
  pop() { this.stack.pop(); return this; }
  add(geo, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], glow = 0, metal = 0, flat = false } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (flat) g.computeVertexNormals();
    _m.compose(_v.set(...at), _q.setFromEuler(_e.set(...rot)), new THREE.Vector3(...(typeof scale === 'number' ? [scale, scale, scale] : scale)));
    _m.premultiply(this.stack.at(-1)); _n.getNormalMatrix(_m);
    const c = new THREE.Color(color), P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(c.r, c.g, c.b); this.m.push(glow, metal);
    }
    return this;
  }
  box(w, h, d, color, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, o); }
  cyl(r1, r2, h, color, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg ?? 10, 1, o.open ?? false), color, o); }
  cone(r, h, color, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg ?? 8), color, { flat: (o.seg ?? 8) < 9, ...o }); }
  ball(r, color, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 12, Math.ceil((o.seg ?? 12) * 0.7)), color, o); }
  lathe(pts, color, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.seg ?? 12), color, o); }
  torus(r, t, color, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.ts ?? 6, o.seg ?? 20, o.arc ?? Math.PI * 2), color, o); }
  extrude(shape, depth, color, o = {}) { return this.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }), color, { flat: true, ...o }); }
  tube(pts, r, color, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), o.n ?? 20, r, o.rs ?? 6), color, o); }
  /** gabled roof: ridge along z */
  roof(w, h, d, color, o = {}) {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const at = o.at ?? [0, 0, 0];
    return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), color, { flat: true, ...o, at: [at[0], at[1], at[2] - d / 2] });
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(this.m, 2));
    return g;
  }
}

/** Instanced toy mesh with per-instance light state. */
export function toyInstances(geo, count, mat) {
  const g = geo.clone();
  const st = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3); st.setUsage(THREE.DynamicDrawUsage);
  const ti = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
  g.setAttribute('aState', st); g.setAttribute('aTint', ti);
  const mesh = new THREE.InstancedMesh(g, mat, count);
  mesh.frustumCulled = false; mesh.state = st; mesh.tint = ti;
  return mesh;
}

// ------------------------------------------------------------------ frame: shadow, scene, bloom, finish

const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }';

export class Stage {
  constructor(canvas) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.3, 900);
    this.quality = 1; this.scale = 1;
    this.shadowSize = 2048;
    this.shadowRT = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    U.uShadow.value = this.shadowRT.depthTexture;
    this.lightCam = new THREE.OrthographicCamera(-60, 60, 60, -60, 1, 400);
    this.depthMat = new THREE.ShaderMaterial({
      vertexShader: `void main(){ mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
        m = modelMatrix*instanceMatrix;
        #endif
        gl_Position = projectionMatrix*viewMatrix*m*vec4(position,1.); }`,
      fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }', side: THREE.DoubleSide,
    });
    this.noShadow = [];
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    const mk = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
    this.mDown = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first;
      void main(){ vec3 c = texture2D(t,vUv).rgb*4.;
        c += texture2D(t,vUv+px).rgb + texture2D(t,vUv-px).rgb + texture2D(t,vUv+vec2(px.x,-px.y)).rgb + texture2D(t,vUv+vec2(-px.x,px.y)).rgb; c /= 8.;
        if(first>.5){ float l = max(c.r,max(c.g,c.b)); c = min(c,vec3(6.))*smoothstep(.75,1.7,l); }
        gl_FragColor = vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.mUp = mk(`varying vec2 vUv; uniform sampler2D t, b; uniform vec2 px;
      void main(){ vec3 c = vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ float w = (x==0?2.:1.)*(y==0?2.:1.); c += w*texture2D(t,vUv+vec2(x,y)*px*1.2).rgb; }
        gl_FragColor = vec4(texture2D(b,vUv).rgb + c/16.*1.05,1.); }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    this.mBlur = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); float s=0.;
        for(int i=0;i<12;i++){ float a=float(i)*2.4, r=sqrt(float(i)+.5)*.9; vec3 k=min(texture2D(t,vUv+vec2(cos(a),sin(a))*r*px).rgb,vec3(4.)); c+=k; s+=1.; } gl_FragColor=vec4(c/s,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mEnd = mk(`varying vec2 vUv; uniform sampler2D t, b, s; uniform float uT, tilt, stack, bloom, fade, flash; uniform vec2 res; uniform vec3 fadeCol;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){
        float d = abs((stack>.5?fract(vUv.y*2.):vUv.y)-.46); float k = smoothstep(.2,.52,d)*tilt;
        vec3 c = mix(texture2D(t,vUv).rgb, texture2D(s,vUv).rgb, k);
        c += texture2D(b,vUv).rgb*bloom;
        c *= 1.12; c = aces(c);
        float l = dot(c,vec3(.2126,.7152,.0722)); c = mix(vec3(l),c,1.16);
        vec2 q = (vUv-.5)*vec2(min(res.x/res.y,1.5),1.); c *= 1.-.34*smoothstep(.35,.95,length(q));
        c = pow(max(c,0.),vec3(1./2.2));
        float gr = fract(sin(dot(vUv*res+uT,vec2(12.9898,78.233)))*43758.5453); c += (gr-.5)*.022;
        c = mix(c, fadeCol, fade); c += flash;
        gl_FragColor = vec4(c,1.); }`,
      { t: { value: null }, b: { value: null }, s: { value: null }, uT: { value: 0 }, tilt: { value: 1 }, stack: { value: 0 }, bloom: { value: 0.55 }, fade: { value: 0 }, flash: { value: 0 }, res: { value: new THREE.Vector2() }, fadeCol: { value: new THREE.Color(0.035, 0.04, 0.11) } });
    this.resize();
  }
  setQuality(q) {            // 2 high, 1 normal, 0 light
    this.quality = q; this.resize();
  }
  get w() { return this.dim?.[0] ?? innerWidth; }
  get h() { return this.dim?.[1] ?? innerHeight; }
  resize() {
    const w = this.w, h = this.h;
    const cap = [1, 1.5, 2][this.quality];
    const pr = this.dim ? 1 : Math.min(devicePixelRatio || 1, cap) * this.scale;
    this.renderer.setPixelRatio(1); this.renderer.setSize(Math.round(w * pr), Math.round(h * pr), false);
    const W = Math.round(w * pr), H = Math.round(h * pr);
    this.W = W; this.H = H;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    for (const t of this.rts ?? []) t.dispose();
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: this.quality ? 4 : 0 });
    this.chain = []; this.upc = [];
    let a = W, b = H;
    for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.chain.push(new THREE.WebGLRenderTarget(a, b, o)); this.upc.push(new THREE.WebGLRenderTarget(a, b, o)); }
    this.soft = new THREE.WebGLRenderTarget(W >> 1, H >> 1, o); this.soft2 = new THREE.WebGLRenderTarget(W >> 1, H >> 1, o);
    this.rts = [this.main, this.soft, this.soft2, ...this.chain, ...this.upc];
    this.mEnd.uniforms.res.value.set(W, H);
  }
  pass(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.qs, this.qc); }
  /** centre + half-extent of the lit area */
  aimLight(center, half, dir) {
    const c = this.lightCam;
    c.left = c.bottom = -half; c.right = c.top = half;
    c.position.copy(center).addScaledVector(dir, 180);
    c.up.set(Math.abs(dir.y) > 0.9 ? 1 : 0, Math.abs(dir.y) > 0.9 ? 0 : 1, 0);
    c.lookAt(center); c.updateProjectionMatrix(); c.updateMatrixWorld();
    U.uLightVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }
  /** One view, or two side by side (or above each other on a tall screen). Each view brings its own camera and moonlight. */
  render(time, views = [() => {}]) {
    const r = this.renderer, two = views.length > 1, wide = this.w > this.h;
    U.uShadowOn.value = this.quality > 0 ? 1 : 0;
    this.main.scissorTest = false; this.main.viewport.set(0, 0, this.W, this.H); r.setRenderTarget(this.main); r.setClearColor(0x070a1c, 1); r.clear();
    views.forEach((setup, i) => {
      const w = two && wide ? this.W >> 1 : this.W, h = two && !wide ? this.H >> 1 : this.H, x = two && wide ? i * (this.W - w) : 0, y = two && !wide ? (1 - i) * (this.H - h) : 0;
      this.vh = h; setup(two && wide ? this.w / 2 : this.w, two && !wide ? this.h / 2 : this.h); this.main.viewport.set(x, y, w, h); this.main.scissor.set(x, y, w, h); this.main.scissorTest = two; this.view();
    });
    this.mEnd.uniforms.stack.value = two && !wide ? 1 : 0; this.finish(time);
  }
  view() {
    const r = this.renderer;
    if (this.quality > 0) {
      const vis = this.noShadow.map((o) => o.visible); this.noShadow.forEach((o) => (o.visible = false));
      this.scene.overrideMaterial = this.depthMat;
      r.setRenderTarget(this.shadowRT); r.setClearColor(0x000000, 1); r.clear(); r.render(this.scene, this.lightCam);
      this.scene.overrideMaterial = null; this.noShadow.forEach((o, i) => (o.visible = vis[i]));
    }
    r.setRenderTarget(this.main); r.render(this.scene, this.camera);
  }
  finish(time) {
    let src = this.main;
    this.chain.forEach((t, i) => {
      const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i === 0 ? 1 : 0;
      this.pass(this.mDown, t); src = t;
    });
    let up = this.chain[4];
    for (let i = 3; i >= 0; i--) {
      const u = this.mUp.uniforms; u.t.value = up.texture; u.b.value = this.chain[i].texture; u.px.value.set(1 / up.width, 1 / up.height);
      this.pass(this.mUp, this.upc[i]); up = this.upc[i];
    }
    const e = this.mEnd.uniforms;
    if (e.tilt.value > 0.01) { const u = this.mBlur.uniforms; u.t.value = this.main.texture; const k = (e.stack.value ? 0.6 : 1) * this.H / 260; u.px.value.set(k / this.W, k / this.H); this.pass(this.mBlur, this.soft2);
      const q = this.mDown.uniforms; q.t.value = this.soft2.texture; q.px.value.set((k * 0.7) / this.W, (k * 0.7) / this.H); q.first.value = 0; this.pass(this.mDown, this.soft); }   // closes the gaps between the taps, so thin bright lines do not split
    e.t.value = this.main.texture; e.b.value = up.texture; e.s.value = this.soft.texture; e.uT.value = time % 10;
    this.pass(this.mEnd, null);
  }
}
