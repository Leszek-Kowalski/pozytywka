// A paper strip for a real hand-cranked music box: the common kind with 15 notes, two octaves of C major.
// The strip is 41 mm wide, the notes lie 2 mm apart, the holes are 2 mm, and one note needs 8 mm before it can sound again.
import { mod } from './util.js';
import { medallion, seedOf } from './ui.js';
import { t, code } from './i18n.js';
import { bauble } from './bauble.js';

const WIDE = 41, EDGE = 6.5, GAP = 2, AGAIN = 8, LEAD = 34, TAIL = 24, TAB = 10, WHITE = [0, 2, 4, 5, 7, 9, 11], LET = { en: 'CDEFGAB', pl: 'CDEFGAH' };

/** Move the tune to where most of it fits the box. Returns holes {b (beat), n (0..14)}, how many notes had to be bent, and millimetres for a beat. */
export function holes(song) {
  const at = (m) => { let o = Math.floor(m / 12), i = WHITE.indexOf(mod(m, 12)); const bent = i < 0; if (bent) i = WHITE.indexOf(mod(m, 12) - 1); let n = o * 7 + i, far = 0; while (n < 0) { n += 7; far++; } while (n > 14) { n -= 7; far++; } return { n, bent: bent || far > 0 }; };
  let best = 1e9, T = 0; for (let k = -96; k <= 0; k++) { let e = 0; for (const q of song.notes) { const h = at(q.midi + k); if (h.bent) e++; e += Math.abs(h.n - 7) * 0.001; } if (e < best) { best = e; T = k; } }
  const seen = new Set(), list = []; let bent = 0; for (const q of [...song.notes].sort((a, b) => a.beat - b.beat)) { const h = at(q.midi + T), id = q.beat.toFixed(3) + ':' + h.n; if (h.bent) bent++; if (!seen.has(id)) { seen.add(id); list.push({ b: q.beat, n: h.n }); } }
  const last = {}; let near = 9; for (const h of list) { if (last[h.n] !== undefined) near = Math.min(near, h.b - last[h.n]); last[h.n] = h.b; }
  const mm = Math.min(24, Math.max(8, AGAIN / near)), low = [];
  // a left hand from the chords: the bass on the long teeth, only where that tooth is free and the tune stays above it
  for (const c of song.chords || []) {
    if (!(c.beat >= 0 && c.beat < song.beats)) continue;
    const above = Math.min(15, ...list.filter((h) => h.b >= c.beat - 0.01 && h.b < c.beat + 1).map((h) => h.n));
    for (const pc of [c.bass, c.root, ...c.pcs]) {
      const n = WHITE.indexOf(mod(pc + T, 12)); if (n < 0 || n > above - 2) continue;
      if ([...list, ...low].some((h) => h.n === n && Math.abs(h.b - c.beat) * mm < AGAIN - 0.01)) continue;
      low.push({ b: c.beat, n }); break;
    }
  }
  return { list, low, bent, mm };
}

/** Lay the strips out on pages. All numbers are millimetres from the top left corner. */
export function layout(song, [W, H]) {
  const { list, low, bent, mm } = holes(song), top = 62, L = H - top - 12, per = 4, side = (W - per * WIDE - (per - 1) * 5) / 2, total = LEAD + song.beats * mm + TAIL - mm * 0.5, step = L - TAB, count = Math.max(1, Math.ceil((total - TAB) / step)), strips = [];
  for (let i = 0; i < count; i++) {
    const from = i * step, len = Math.min(L, total - from), x = side + (i % per) * (WIDE + 5), dots = [], rings = [], beats = [];
    for (const [hs, to] of [[list, dots], [low, rings]]) for (const h of hs) { const y = LEAD + h.b * mm - from; if (y > (i ? TAB - 1 : 0) && y < len + 1) to.push([x + EDGE + h.n * GAP, top + y]); }
    for (let b = 0; b <= song.beats; b++) { const y = LEAD + b * mm - from; if (y >= 0 && y <= len) beats.push([top + y, b % song.bar === 0]); }
    strips.push({ i, page: Math.floor(i / per), x, y: top, len, dots, rings, beats });
  }
  return { strips, pages: Math.ceil(count / per), count, bent, mm, total, top, side };
}

const PT = 72 / 25.4, f = (n) => +n.toFixed(3);
/** Words and ornaments of one page, drawn with the game's own letters. */
async function paper(song, name, size, plan, page) {
  const [W, H] = size, k = 300 / 25.4, c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d', { alpha: false }); x.scale(k, k); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  const L = plan.side, text = (s, px, py, font, col = '#1b1f3b', al = 'left') => { x.font = font; x.fillStyle = col; x.textAlign = al; x.fillText(s, px, py); };
  if (page === 0) {
    x.save(); x.translate(L, 11); x.scale(0.1, 0.1); medallion(x, 120, 120, 118, seedOf(song.custom ? name + 'karta' : song.id), song.biome); x.restore();
    let px = 9; do { x.font = `700 ${px}px Bona`; px -= 0.3; } while (x.measureText(name).width > W - L * 2 - 30 && px > 4); x.fillStyle = '#a3142e'; x.textAlign = 'left'; x.fillText(name, L + 29, 20);
    const steps = [t('st1'), t('st2'), t('st3'), t('st4')]; if (plan.bent) text(t('stBent', { n: plan.bent }), W - L, 57, 'italic 400 3.3px Bona', '#7a7f99', 'right'); let y = 26.5; for (const s of steps) { let line = ''; for (const w of s.split(' ')) { const next = line ? line + ' ' + w : w; x.font = '400 3.3px Brygada'; if (x.measureText(next).width > W - L * 2 - 29) { text(line, L + 29, y, x.font); y += 3.9; line = w; } else line = next; } text(line, L + 29, y, '400 3.3px Brygada'); y += 4.4; }
  } else text(`${name}, ${page + 1} / ${plan.pages}`, L, 20, '700 6px Bona', '#a3142e');
  text('5 cm', L + 52, 57, '400 3.4px Brygada');
  for (const s of plan.strips) if (s.page === page) {
    const cx = s.x + WIDE / 2, top = s.i ? s.y + TAB : s.y;
    if (plan.count > 1) text('ABCDEFGHIJKLMNOPQRSTUVWXYZ'[s.i % 26], s.x + 3, top + 6, '700 5px Bona', '#a3142e', 'center');
    if (s.i) text(t('stGlue', { a: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[(s.i - 1) % 26] }), cx, s.y + 6, 'italic 400 3.4px Bona', '#7a7f99', 'center');
    else { x.fillStyle = '#a3142e'; x.beginPath(); x.moveTo(cx, s.y + 4); x.lineTo(cx + 5, s.y + 12); x.lineTo(cx + 1.8, s.y + 12); x.lineTo(cx + 1.8, s.y + 20); x.lineTo(cx - 1.8, s.y + 20); x.lineTo(cx - 1.8, s.y + 12); x.lineTo(cx - 5, s.y + 12); x.fill(); for (let n = 0; n < 15; n++) text(LET[code()][n % 7], s.x + EDGE + n * GAP, s.y + LEAD - 5, '700 2.1px Brygada', '#1b1f3b', 'center'); }
  }
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); const u = new Uint8Array(await b.arrayBuffer()); const wh = [c.width, c.height]; c.width = 1; return { u, wh };
}
/** The cutting lines, the staff and the dots, as true lines and circles. */
function lines(size, plan, page) {
  const [W, H] = size, X = (v) => f(v * PT), Y = (v) => f((H - v) * PT), o = [], ln = (a, b, c, d) => o.push(`${X(a)} ${Y(b)} m ${X(c)} ${Y(d)} l S`), K = 0.5523;
  o.push(`q ${f(W * PT)} 0 0 ${f(H * PT)} 0 0 cm /Im Do Q`, '0 0 0 RG 0.6 w'); const L = plan.side; ln(L, 56, L + 50, 56); ln(L, 54.6, L, 57.4); ln(L + 50, 54.6, L + 50, 57.4);
  for (const s of plan.strips) if (s.page === page) {
    const y0 = s.y, y1 = s.y + s.len, a = s.i ? y0 + TAB : y0 + LEAD - 3;
    o.push('0.72 0.74 0.82 RG 0.25 w'); for (let n = 0; n < 15; n++) ln(s.x + EDGE + n * GAP, a, s.x + EDGE + n * GAP, y1); for (const [y, bar] of s.beats) if (y >= a) { o.push(bar ? '0.35 0.37 0.5 RG 0.6 w' : '0.72 0.74 0.82 RG 0.25 w'); ln(s.x + EDGE, y, s.x + EDGE + 14 * GAP, y); }
    if (s.i) { o.push('0.5 0.52 0.62 RG 0.4 w [3 2] 0 d'); ln(s.x, y0 + TAB, s.x + WIDE, y0 + TAB); o.push('[] 0 d'); }
    o.push('0 0 0 RG 0.5 w', `${X(s.x)} ${Y(y1)} ${f(WIDE * PT)} ${f(s.len * PT)} re S`, '0 0 0 rg');
    const ring = (cx, cy, r, op) => { const q = K * r; o.push(`${X(cx + r)} ${Y(cy)} m ${X(cx + r)} ${Y(cy - q)} ${X(cx + q)} ${Y(cy - r)} ${X(cx)} ${Y(cy - r)} c ${X(cx - q)} ${Y(cy - r)} ${X(cx - r)} ${Y(cy - q)} ${X(cx - r)} ${Y(cy)} c ${X(cx - r)} ${Y(cy + q)} ${X(cx - q)} ${Y(cy + r)} ${X(cx)} ${Y(cy + r)} c ${X(cx + q)} ${Y(cy + r)} ${X(cx + r)} ${Y(cy + q)} ${X(cx + r)} ${Y(cy)} c ${op}`); };
    for (const [cx, cy] of s.dots) ring(cx, cy, 1, 'f');
    o.push('1 1 1 rg 0 0 0 RG 0.8 w'); for (const [cx, cy] of s.rings) ring(cx, cy, 0.86, 'B');
  }
  return o.join('\n');
}

/** The whole thing as a PDF file. */
export async function strip(song, name) {
  const size = /^en-(US|CA)$/.test(navigator.language) ? [215.9, 279.4] : [210, 297], plan = layout(song, size); await Promise.all(['700 80px Bona', 'italic 400 30px Bona', '400 30px Brygada', '700 30px Brygada'].map((q) => document.fonts.load(q, name + 'ąćęłńóśźż'))).catch(() => {});
  const enc = new TextEncoder(), parts = [], at = []; let pos = 0; const put = (d) => { const u = typeof d === 'string' ? enc.encode(d) : d; parts.push(u); pos += u.length; }, obj = (n, ...d) => { at[n] = pos; put(`${n} 0 obj\n`); d.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>'); obj(2, `<< /Type /Pages /Count ${plan.pages + 1} /Kids [${Array.from({ length: plan.pages + 1 }, (_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  for (let p = 0; p <= plan.pages; p++) {   // the strips, then the bauble on a page of its own
    const n = 3 + p * 3, last = p === plan.pages, page = last ? await bauble(song, name, size) : { size, ...(await paper(song, name, size, plan, p)), lines: lines(size, plan, p) }, { u, wh } = page, c = enc.encode(page.lines);
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(page.size[0] * PT)} ${f(page.size[1] * PT)}] /Resources << /XObject << /Im ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${wh[0]} /Height ${wh[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${u.length} >>\nstream\n`, u, '\nendstream'); obj(n + 2, `<< /Length ${c.length} >>\nstream\n`, c, '\nendstream');
  }
  const x = pos, n = at.length; put(`xref\n0 ${n}\n0000000000 65535 f \n${at.slice(1).map((q) => String(q).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
