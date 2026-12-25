import * as THREE from 'three';
import { U } from './gfx.js';

/** Shake the planet and the snow flies up all round it, swirls and settles again, as in a snow globe. */
export class SnowGlobe {
  constructor(stage) {
    const N = 2400, a = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) a[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.m = new THREE.ShaderMaterial({
      uniforms: { ...U, uT: { value: 99 }, uR: { value: 30 }, uPx: { value: 1 }, uTurn: { value: 0 } }, transparent: true, depthWrite: false,
      vertexShader: `uniform float uT, uR, uPx, uTurn; varying float a; void main(){
        float lift = 1.-exp(-uT*3.2), fall = smoothstep(.8+position.z*2.,5.5+position.z*3.5,uT), h = lift*(1.-fall)*(.10+.55*fract(position.x*17.+position.z*5.));
        float y = position.y*2.-1.; y = clamp(y+.14*sin(uT*1.7+position.x*40.)*h*2.,-1.,1.); float lon = position.x*6.2832 + uTurn*(1.-exp(-uT*.55))*(1.4+h*2.2) + .25*sin(uT*1.3+position.z*30.)*h;
        vec3 d = vec3(sin(lon)*sqrt(1.-y*y), y, cos(lon)*sqrt(1.-y*y)); vec4 mv = viewMatrix*vec4(d*uR*(1.02+h),1.); gl_Position = projectionMatrix*mv;
        a = smoothstep(0.,.25,uT)*smoothstep(.0,.05,h); gl_PointSize = clamp(uPx*(.55+1.5*position.z*position.z)/max(-mv.z,.1),2.,30.); }`,
      fragmentShader: 'varying float a; uniform vec3 uMoon; void main(){ float l=length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(mix(uMoon,vec3(1.),.6), a*smoothstep(1.,.35,l)*.92); }',
    });
    this.mesh = new THREE.Points(g, this.m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.stage = stage; stage.scene.add(this.mesh); stage.noShadow.push(this.mesh);
  }
  /** Feed it the drag; quick turns back and forth count as a shake. */
  feel(dx, now) {
    const s = Math.sign(dx); this.run = s === this.s ? (this.run ?? 0) + Math.abs(dx) : Math.abs(dx); if (s && s !== this.s && (this.far ?? 0) > 24) { this.turns = (this.turns ?? []).filter((t) => now - t < 900); this.turns.push(now); this.far = 0; }
    if (s) { this.s = s; this.far = this.run; } if ((this.turns?.length ?? 0) >= 3) { this.turns = []; return true; } return false;
  }
  shake(R, dir) { this.m.uniforms.uT.value = 0; this.m.uniforms.uR.value = R; this.m.uniforms.uTurn.value = dir || 1; this.mesh.visible = true; }
  update(dt, fov, on) { if (!this.mesh.visible) return; const u = this.m.uniforms; u.uT.value += dt; u.uPx.value = (this.stage.vh ?? this.stage.H) / Math.tan((fov * Math.PI) / 360) / 2; if (u.uT.value > 10 || !on) this.mesh.visible = false; }
}
