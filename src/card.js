// A paper card with the planet on it, to send along with the link.
import { medallion } from './wycinanka.js';
import { BIOME } from './planet.js';
import { qr } from './qr.js';
import { t } from './i18n.js';

const W = 1200, H = 1600, PW = 1040, PH = 1010;
/** Render the planet once at card size. The live picture is put back before the browser paints. */
function portrait(G) {
  const { stage, planet } = G, keep = { off: G.viewOff, vo: G.vo, zoom: G.zoom, lat: G.lat, q: stage.quality, s: stage.scale }, grid = planet.groundMat.uniforms.uGrid, g0 = grid.value;
  const c = document.createElement('canvas'); c.width = PW; c.height = PH;
  try {
    stage.dim = [PW, PH]; stage.quality = 2; stage.scale = 1; stage.resize(); grid.value = 0; G.viewOff = [0, 0]; G.vo = [0, 0]; G.zoom = 0.97; G.lat = 0.24;
    G.frame(0.0001); c.getContext('2d').drawImage(stage.renderer.domElement, 0, 0);
  } finally { stage.dim = null; stage.quality = keep.q; stage.scale = keep.s; stage.resize(); grid.value = g0; G.viewOff = keep.off; G.vo = keep.vo; G.zoom = keep.zoom; G.lat = keep.lat; G.frame(0.0001); }
  return c;
}
function wrap(x, text, max) { const out = []; for (const para of text.split('\n')) { let l = ''; for (let word of para.split(/\s+/)) { while (x.measureText(word).width > max) { let n = word.length; while (n > 1 && x.measureText(word.slice(0, n)).width > max) n--; if (l) { out.push(l); l = ''; } out.push(word.slice(0, n)); word = word.slice(n); } const q = l ? l + ' ' + word : word; if (x.measureText(q).width > max) { out.push(l); l = word; } else l = q; } out.push(l); } return out; }

export async function card(G, { name, msg, seed, biome, url }) {
  await Promise.all([document.fonts.load('700 80px Bona', name || 'A'), document.fonts.load('italic 400 40px Bona', msg || 'A')]).catch(() => {});
  const pic = portrait(G), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  x.fillStyle = '#f7e6c4'; x.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(120,80,40,${Math.random() * 0.055})`; x.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1 + Math.random() * 3); }
  x.strokeStyle = '#c81e3a'; x.lineWidth = 3; x.setLineDash([16, 11]); x.strokeRect(34, 34, W - 68, H - 68); x.setLineDash([]);
  // the picture sits in a scalloped window
  const X = (W - PW) / 2, Y = 80, k = 26, nx = Math.round(PW / (k * 2)), ny = Math.round(PH / (k * 2)), sx = PW / nx, sy = PH / ny; x.save(); x.beginPath(); x.rect(X + 14, Y + 14, PW - 28, PH - 28);
  for (let i = 0; i < nx; i++) for (const y of [Y + 14, Y + PH - 14]) { x.moveTo(X + (i + 0.5) * sx + sx * 0.46, y); x.arc(X + (i + 0.5) * sx, y, sx * 0.46, 0, 7); } for (let i = 0; i < ny; i++) for (const q of [X + 14, X + PW - 14]) { x.moveTo(q + sy * 0.46, Y + (i + 0.5) * sy); x.arc(q, Y + (i + 0.5) * sy, sy * 0.46, 0, 7); }
  x.fillStyle = BIOME[biome].top; x.fill(); x.clip(); x.drawImage(pic, X - 12, Y - 12, PW + 24, PH + 24); x.restore();
  for (const [a, b, r] of [[X + 6, Y + PH - 6, 92], [X + PW - 6, Y + PH - 6, 92]]) medallion(x, a, b, r, seed, biome);
  // the way back to the planet, for a card that has been printed or passed on
  const code = url && qr(url), n = code?.length ?? 0, u = n ? Math.max(3, Math.floor(272 / n)) : 0, L = n * u, qx = W - 78 - L, qy = 1236; let mid = W / 2, wide = 1000;
  if (n) { mid = (62 + qx - 24) / 2; wide = qx - 24 - 62 - 20; x.fillStyle = '#2a1a2e'; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (code[j][i]) x.fillRect(qx + i * u, qy + j * u, u, u); }
  x.textAlign = 'center'; if (n) { x.font = 'italic 400 25px Bona, Georgia, serif'; x.fillText(t('cardQr'), qx + L / 2, qy + L + 34); }
  x.fillStyle = '#8e1330'; let size = 92; const T = name || 'Pozytywka'; do { x.font = `700 ${size}px Bona, Georgia, serif`; size -= 4; } while (x.measureText(T).width > wide && size > 34); let y = 1310; if (x.measureText(T).width > wide) { const two = wrap(x, T, wide); two.forEach((l, i) => x.fillText(l, mid, y - 24 + i * 46)); y += 46 * (two.length - 1) - 24; } else x.fillText(T, mid, y);
  x.fillStyle = '#2a1a2e'; let fs = 50, lines; do { x.font = `italic 400 ${fs}px Bona, Georgia, serif`; lines = wrap(x, msg || '', wide - 20); fs -= 2; } while (lines.length * (fs + 2) * 1.22 > 1536 - y - 40 && fs > 22); const lh = (fs + 2) * 1.22; y += 30 + lh * 0.8; for (const l of lines) { x.fillText(l, mid, y); y += lh; }
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
}
