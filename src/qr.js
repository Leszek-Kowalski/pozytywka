// A QR code drawn from scratch: bytes only, versions 1 to 20, medium correction while it stays small, low above that.
const EC = { M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28] };
const BLOCKS = { M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16], L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8] };
const raw = (v) => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r >> 3; };
const room = (v, e) => raw(v) - EC[e][v - 1] * BLOCKS[e][v - 1];
const mul = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >> 7) * 0x11d); z ^= ((b >> i) & 1) * a; } return z; };
/** Reed and Solomon's spare bytes for one block. */
function spare(data, n) {
  const g = new Array(n).fill(0); g[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { g[j] = mul(g[j], root); if (j + 1 < n) g[j] ^= g[j + 1]; } root = mul(root, 2); }
  const r = new Array(n).fill(0); for (const b of data) { const f = b ^ r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= mul(g[i], f); } return r;
}
const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

/** Rows of true and false, or null when the text is too long. */
export function qr(text) {
  const u = new TextEncoder().encode(text), need = (v) => u.length + (v < 10 ? 2 : 3); let v = 0, e = 'M'; for (let i = 1; i <= 13 && !v; i++) if (room(i, 'M') >= need(i)) v = i; if (!v) { e = 'L'; for (let i = 1; i <= 20 && !v; i++) if (room(i, 'L') >= need(i)) v = i; } if (!v) return null;
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); }; put(4, 4); put(u.length, v < 10 ? 8 : 16); for (const b of u) put(b, 8);
  const cap = room(v, e) * 8; put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0); for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) put(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const nb = BLOCKS[e][v - 1], ne = EC[e][v - 1], short = Math.floor(raw(v) / nb) - ne, few = nb - (raw(v) % nb), D = [], E = []; for (let i = 0, k = 0; i < nb; i++) { const l = short + (i >= few ? 1 : 0); D.push(data.slice(k, k + l)); E.push(spare(D[i], ne)); k += l; }
  const all = []; for (let i = 0; i <= short; i++) for (const d of D) if (i < d.length) all.push(d[i]); for (let i = 0; i < ne; i++) for (const d of E) all.push(d[i]);
  const N = v * 4 + 17, M = Array.from({ length: N }, () => new Array(N).fill(false)), F = Array.from({ length: N }, () => new Array(N).fill(false)), set = (x, y, d) => { if (x >= 0 && y >= 0 && x < N && y < N) { M[y][x] = !!d; F[y][x] = true; } };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  if (v > 1) { const n = Math.floor(v / 7) + 2, st = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, at = [6]; for (let p = N - 7; at.length < n; p -= st) at.splice(1, 0, p); at.forEach((a, i) => at.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(a + x, b + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); })); }
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const a = N - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, (b >> i) & 1); set(c, a, (b >> i) & 1); } }
  const format = (m) => { const d = ((e === 'L' ? 1 : 0) << 3) | m; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412, g = (i) => (b >> i) & 1; for (let i = 0; i < 6; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i)); for (let i = 0; i < 8; i++) set(N - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, g(i)); set(8, N - 8, 1); };
  format(0); let k = 0; for (let right = N - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let q = 0; q < N; q++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? N - 1 - q : q; if (!F[y][x] && k < all.length * 8) { M[y][x] = ((all[k >> 3] >> (7 - (k & 7))) & 1) === 1; k++; } } }
  const flip = (m) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!F[y][x] && MASK[m](x, y) === 0) M[y][x] = !M[y][x]; };
  const ugly = () => { let s = 0, dark = 0; const FI = '10111010000', IF = '00001011101'; for (const t of [0, 1]) for (let y = 0; y < N; y++) { let row = ''; for (let x = 0; x < N; x++) row += (t ? M[x][y] : M[y][x]) ? 1 : 0; for (const r of row.match(/0{5,}|1{5,}/g) || []) s += r.length - 2; for (const p of [FI, IF]) for (let i = row.indexOf(p); i >= 0; i = row.indexOf(p, i + 1)) s += 40; } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (M[y][x]) dark++; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10; };
  let best = 0, bs = 1e9; for (let m = 0; m < 8; m++) { flip(m); format(m); const s = ugly(); if (s < bs) { bs = s; best = m; } flip(m); } flip(best); format(best); return M;
}
