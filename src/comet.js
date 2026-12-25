// The star with a tail from the carols. At Christmas it stands on the title page, and in flight above the guest who is still out in the snow.
import * as THREE from 'three';
import { U } from './gfx.js';
import { damp } from './util.js';

const V = new THREE.Vector3();

const TAU = Math.PI * 2, W = 1024, H = 512, CX = 235, CY = 330;
function picture() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  // tail: paper ribbons, one on another, with a scalloped edge
  const ribbon = (dy, wide, len, col) => {
    const at = (u) => [CX + u * len, CY + dy * u - 230 * u * u * 0.6 - 95 * u, wide * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) ** 0.8]; const top = [], low = [];
    for (let i = 0; i <= 120; i++) { const u = i / 120, [px, py, w] = at(u), s = 1 + 0.16 * Math.abs(Math.sin(u * 26)); top.push([px, py - w * s]); low.push([px, py + w * s]); }
    const g = x.createLinearGradient(CX, 0, CX + len, 0); g.addColorStop(0, col); g.addColorStop(0.45, col); g.addColorStop(1, `${col}00`); x.fillStyle = g; x.beginPath(); for (const p of top.concat(low.reverse())) x.lineTo(...p); x.fill();
  };
  ribbon(70, 46, 740, '#c4452f'); ribbon(-10, 40, 770, '#e8942c'); ribbon(26, 22, 690, '#ffd977');
  const star = (n, R, r, col, turn = 0) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + turn, q = i % 2 ? r : R; x.lineTo(CX + Math.sin(a) * q, CY - Math.cos(a) * q); } x.fill(); };
  star(8, 158, 62, '#d9862a', TAU / 16); star(8, 170, 58, '#ffc64a'); star(8, 118, 48, '#fff0bd'); star(8, 56, 26, '#cf3b2c', TAU / 16);
  x.fillStyle = '#fff6da'; x.beginPath(); x.arc(CX, CY, 17, 0, TAU); x.fill(); return c;
}

export class Comet {
  constructor(stage, G) {
    this.G = G; this.a = 0; const t = new THREE.CanvasTexture(picture()); t.anisotropy = 4;
    const g = new THREE.PlaneGeometry(W / H, 1); g.translate(0.5 * (W / H) - CX / H, 0.5 - (1 - CY / H), 0);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { t: { value: t }, a: { value: 0 }, uTime: U.uTime }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = vec4(p.xy, p.w*.9996, p.w); }',
      fragmentShader: `varying vec2 u; uniform sampler2D t; uniform float a, uTime; void main(){
        vec4 m = texture2D(t,u); vec2 q = (u-vec2(${(CX / W).toFixed(4)},${(1 - CY / H).toFixed(4)}))*vec2(2.,1.); float l = length(q), e = smoothstep(.5,.4,abs(u.x-.5))*smoothstep(.5,.36,abs(u.y-.5));
        float shimmer = .92+.1*sin(uTime*2.1-q.x*9.); vec3 g = vec3(1.,.74,.36)*(.30*exp(-l*7.)*(.85+.15*sin(uTime*1.7)))*e;
        gl_FragColor = vec4((pow(m.rgb,vec3(2.2))*1.15*shimmer*m.a + g*(1.-m.a))*a, m.a*a); }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -8; this.mesh.visible = false; stage.scene.add(this.mesh); stage.noShadow.push(this.mesh);
  }
  /** k: how far the camera is in orbit. */
  update(dt, cam, k) {
    const G = this.G, m = this.mesh, here = G.season() === 'xmas' && !G.filming, title = here && G.ui.booting, lead = here && G.mode === 'fly' && G.guests.state === 'wait' && k < 0.5;
    this.seen = false; this.a = damp(this.a, title || lead ? 1 : 0, 2.5, dt); m.visible = this.a > 0.01; if (!m.visible) return; m.material.uniforms.a.value = this.a; m.quaternion.copy(cam.quaternion);
    if (title) {
      const wide = cam.aspect > 1, ty = Math.tan((cam.fov * Math.PI) / 360), sx = wide ? -0.66 : -0.42, tall = !wide && cam.aspect > 0.55, sy = wide ? 0.42 : tall ? 0.85 : 0.68, d = 400;
      m.position.set((sx - 2 * G.vo[0]) * ty * cam.aspect * d, (sy + 2 * G.vo[1]) * ty * d, -d).applyQuaternion(cam.quaternion).add(cam.position); m.scale.setScalar(2 * ty * d * (wide ? 0.26 : tall ? 0.12 : 0.15));
    } else if (lead) {
      m.position.copy(G.guests.dir).multiplyScalar(G.planet.R + 21); const far = m.position.distanceTo(cam.position); m.scale.setScalar(5 + far * 0.1);
      const R2 = G.planet.R ** 2, over = far < Math.sqrt(Math.max(0, cam.position.lengthSq() - R2)) + Math.sqrt(m.position.lengthSq() - R2); V.copy(m.position).project(cam); this.seen = over && V.z < 1 && Math.abs(V.x) < 0.75 && Math.abs(V.y) < 0.85;
    }
  }
}
