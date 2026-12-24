import * as THREE from 'three';
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mod = (a, n) => ((a % n) + n) % n;
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** lon grows to the east, lat to the north; lon 0 faces +z */
export const dirOf = (lat, lon, out = new THREE.Vector3()) => out.set(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
export const lonOf = (d) => mod(Math.atan2(d.x, d.z), TAU);
export const latOf = (d) => Math.asin(clamp(d.y, -1, 1));
const _x = new THREE.Vector3(), _z = new THREE.Vector3(), _mm = new THREE.Matrix4();
/** Matrix standing on the sphere: y away from the centre, turned by yaw (0 = facing south). */
export function standAt(d, r, yaw, scale, out = new THREE.Matrix4()) {
  _x.set(d.z, 0, -d.x); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize();   // east
  _z.crossVectors(_x, d);                                                              // south
  out.makeBasis(_x, d, _z).multiply(_mm.makeRotationY(yaw));
  out.scale(_z.set(scale, scale, scale)); out.setPosition(d.x * r, d.y * r, d.z * r);
  return out;
}
// value noise on the CPU for terrain
const H = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let f = x - i, g = y - j, h = z - k;
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); h = h * h * (3 - 2 * h);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(H(i, j, k), H(i + 1, j, k), f), L(H(i, j + 1, k), H(i + 1, j + 1, k), f), g), L(L(H(i, j, k + 1), H(i + 1, j, k + 1), f), L(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), f), g), h);
}
