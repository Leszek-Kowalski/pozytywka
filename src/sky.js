import * as THREE from 'three';
import { U, LIGHTING } from './gfx.js';
import { moonCanvas } from './wycinanka.js';

export class Sky {
  constructor(stage) {
    this.stage = stage;
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { ...U, uUp: { value: new THREE.Vector3(0, 1, 0) }, uTop: { value: new THREE.Color('#0b1030') }, uHor: { value: new THREE.Color('#3e56a8') }, uAur: { value: 0 }, uTilt: { value: 0 }, uOrbit: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = mat3(modelMatrix)*position; vec4 p = projectionMatrix*viewMatrix*vec4(cameraPosition+d*500.,1.); gl_Position = p.xyww; }',
      fragmentShader: /* glsl */`precision highp float; varying vec3 d; uniform vec3 uUp, uTop, uHor; uniform float uAur, uOrbit; ${LIGHTING}
        float star8(vec2 p, float r){ float a = atan(p.y,p.x); float k = .55+.45*abs(cos(a*4.)); return smoothstep(r*k, r*k*.45, length(p)); }
        void main(){ vec3 n = normalize(d); float h = dot(n,uUp);
          float hh = mix(h, .10+.24*h, uOrbit);
          vec3 c = mix(uFogCol, uTop, smoothstep(-.34,.42,hh)); c += uHor*.55*exp(-abs(hh+.26)*7.)*(1.-uOrbit); c = mix(c, uTop*.8+uFogCol*.12, uOrbit*(1.-.35*max(0.,-h)));
          // cut-paper stars on a cube grid
          vec3 an = abs(n); vec2 q; float f; if(an.x>an.y&&an.x>an.z){ q=n.yz/an.x; f=n.x>0.?1.:2.; } else if(an.y>an.z){ q=n.xz/an.y; f=n.y>0.?3.:4.; } else { q=n.xy/an.z; f=n.z>0.?5.:6.; }
          for(int L=0;L<2;L++){ float s = L==0?9.:26.; vec2 g=q*s; vec2 id=floor(g); vec3 r=hash33(vec3(id,f+float(L)*10.)); if(r.z>(L==0?.7:.45)){ vec2 o=(r.xy-.5)*.55; float tw=.65+.35*sin(uTime*(1.+r.x*2.)+r.y*40.); float sz=L==0?.07+.08*r.x:.07;
            c += star8(fract(g)-.5-o, sz)*tw*(L==0?vec3(1.05,.86,.58):vec3(.55,.62,.95))*smoothstep(-.28,.0,hh); } }
          // aurora: ribbons cut with a scalloped edge
          if(uAur>.005){ vec3 t = normalize(cross(uUp,vec3(.31,.2,.93))); vec3 b = cross(uUp,t); float az = atan(dot(n,t),dot(n,b));
            for(int i=0;i<3;i++){ float fi=float(i); float w = .30+.13*fi+.07*sin(az*3.+uTime*.22+fi*2.)+.035*sin(az*8.-uTime*.35+fi); float scal=.012*abs(sin(az*40.)); float e = (h-w)+scal; float lay = floor(e*22.)/22.; float band = step(0.,e)*exp(-(e*.4+lay*.6)*(8.-fi*2.)); float ray=.45+.55*smoothstep(.2,.8,vnoise(vec3(az*26.,fi*5.,uTime*.4)));
              vec3 col = i==0?vec3(.10,.95,.55):i==1?vec3(.95,.25,.62):vec3(.25,.55,1.); c += col*band*ray*uAur*.62; } }
          gl_FragColor = vec4(c,1.); }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; stage.scene.add(this.dome); stage.noShadow.push(this.dome);
    const tex = new THREE.CanvasTexture(moonCanvas()); tex.anisotropy = 4;
    this.moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: { t: { value: tex }, uMoon: U.uMoon }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 u; void main(){ u=uv; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ vec2 p=(u-.5)*2.6; float l=length(p); vec4 m = texture2D(t,p*.5+.5); float in1 = step(max(abs(p.x),abs(p.y)),1.); float a = m.a*in1; vec3 g = vec3(1.,.86,.62)*exp(-max(0.,l-.9)*5.)*.35*smoothstep(1.3,.9,l); gl_FragColor = vec4(pow(m.rgb,vec3(2.2))*.72*a + g*(1.-a), max(a, dot(g,vec3(.33)))); }',
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }));
    this.moon.frustumCulled = false; this.moon.renderOrder = -9; stage.scene.add(this.moon); stage.noShadow.push(this.moon);
    // snowfall: points wrapped round the camera, falling towards the planet
    const N = 2600, p = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) p[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { ...U, uOff: { value: new THREE.Vector3() }, uAmt: { value: 1 }, uPx: { value: 1 }, uStorm: { value: 0 } }, transparent: true, depthWrite: false,
      vertexShader: `uniform vec3 uOff; uniform float uPx, uTime, uAmt; varying float a; void main(){ vec3 b = vec3(46.); vec3 w = (fract(position - uOff/b)-.5)*b; w += vec3(sin(uTime+position.x*40.),0.,cos(uTime*.8+position.y*40.))*.5;
        vec4 mv = viewMatrix*vec4(cameraPosition+w,1.); gl_Position = projectionMatrix*mv; float d=-mv.z; a = smoothstep(23.,14.,length(w))*smoothstep(1.,3.,d)*step(position.x*.999+fract(position.y*7.)*.001,uAmt); gl_PointSize = clamp(uPx*(.10+.10*position.z)/max(d,.1),1.,14.); }`,
      fragmentShader: 'varying float a; uniform vec3 uMoon; void main(){ float l=length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(mix(uMoon,vec3(1.),.4)*.95, a*smoothstep(1.,.3,l)*.8); }',
    }));
    this.snow.frustumCulled = false; stage.scene.add(this.snow); stage.noShadow.push(this.snow);
    this.off = new THREE.Vector3(); this.pc = new THREE.Vector3(); this.wind = new THREE.Vector3();
  }
  biome(b) { this.mat.uniforms.uTop.value.set(b.top); this.mat.uniforms.uHor.value.set(b.horizon); this.storm = b.storm ?? 0; }
  update(dt, cam, up, moonDir, { orbit, aurora, snowAmt, moonSize }) {
    const u = this.mat.uniforms; u.uUp.value.copy(up); u.uOrbit.value = orbit; u.uAur.value = aurora;
    this.moon.position.copy(cam.position).addScaledVector(moonDir, 400); this.moon.scale.setScalar(moonSize); this.moon.quaternion.copy(cam.quaternion);
    // offset accumulates the fall plus the camera's own movement, so flakes stay put in the world
    this.wind.copy(up).multiplyScalar(-(2.4 + this.storm * 3)); if (this.storm) { this.wind.addScaledVector(moonDir, -9); }
    this.off.addScaledVector(this.wind, -dt); this.off.add(cam.position).sub(this.pc); this.pc.copy(cam.position);
    const s = this.snow.material.uniforms; s.uOff.value.copy(this.off); s.uAmt.value = snowAmt; s.uPx.value = this.stage.H / Math.tan((cam.fov * Math.PI) / 360) / 2 * 1.0;
    this.snow.visible = snowAmt > 0.01;
  }
}
