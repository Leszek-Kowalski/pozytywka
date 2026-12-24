// Carols as data. Melodies use a LilyPond-like shorthand (absolute octaves, sticky durations).
// Every tune here is traditional or long out of copyright.

const STEP = { c: 0, d: 1, e: 2, f: 3, g: 4, a: 5, b: 6 };
const SEMI = [0, 2, 4, 5, 7, 9, 11];

/** Parse "g'8 a' bes'4. r4" into [{beat, dur, midi, step}] (beat = quarter note). */
export function parseLily(src) {
  const notes = [];
  let beat = 0, dur = 1;
  for (const tok of src.replace(/\|/g, ' ').trim().split(/\s+/)) {
    const m = /^([a-gr])(isis|eses|is|es|s)?('*)(,*)(\d+)?(\.*)$/.exec(tok);
    if (!m) throw new Error('bad note ' + tok);
    if (m[5]) {
      dur = 4 / +m[5];
      if (m[6]) dur *= 1.5;
    }
    if (m[1] !== 'r') {
      const oct = 3 + m[3].length - m[4].length; // c' = C4
      const acc = m[2] === 'is' ? 1 : m[2] ? -1 : 0;
      const st = STEP[m[1]];
      notes.push({ beat, dur, midi: 12 * (oct + 1) + SEMI[st] + acc, step: (oct - 4) * 7 + st });
    }
    beat += dur;
  }
  return { notes, beats: beat };
}

const ROOT = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], sus: [0, 5, 7] };

/** "G G C:2 D:1 Gm/F" with a default length of one bar -> [{beat, dur, pcs, bass}] */
export function parseChords(src, bar) {
  const out = [];
  let beat = 0;
  for (const tok of src.replace(/\|/g, ' ').trim().split(/\s+/)) {
    const m = /^([A-G][b#]?)(m7|maj7|m|7|dim|sus)?(?:\/([A-G][b#]?))?(?::([\d.]+))?$/.exec(tok);
    if (!m) throw new Error('bad chord ' + tok);
    const dur = m[4] ? +m[4] : bar;
    const root = ROOT[m[1]];
    out.push({ beat, dur, root, pcs: QUAL[m[2] || ''].map((i) => (root + i) % 12), bass: m[3] ? ROOT[m[3]] : root, name: tok.split(':')[0] });
    beat += dur;
  }
  return { chords: out, beats: beat };
}

const RAW = [
  {
    id: 'jingle', bar: 4, bpm: 176, feel: 'trot', biome: 'pines',
    title: { en: 'Jingle Bells', pl: 'Jingle Bells' },
    origin: { en: 'J. L. Pierpont, 1857', pl: 'J. L. Pierpont, 1857' },
    tune: `b'4 b' b'2 | b'4 b' b'2 | b'4 d'' g'4. a'8 | b'1 | c''4 c'' c''4. c''8 | c''4 b' b' b'8 b' | b'4 a' a' b' | a'2 d'' |
           b'4 b' b'2 | b'4 b' b'2 | b'4 d'' g'4. a'8 | b'1 | c''4 c'' c''4. c''8 | c''4 b' b' b'8 b' | d''4 d'' c'' a' | g'1`,
    chords: 'G G G G C G A7 D7 G G G G C G D7 G',
  },
  {
    id: 'dzisiaj', bar: 3, bpm: 132, feel: 'mazur', biome: 'szopka',
    title: { en: 'Today in Bethlehem', pl: 'Dzisiaj w Betlejem' },
    origin: { en: 'Polish carol', pl: 'Kolęda polska' },
    tune: `g'4 g'8 d' g' a' | b'4 b'8 a' b' c'' | d'' e'' d''4 c'' | b' a' r | g'4 g'8 d' g' a' | b'4 b'8 a' b' c'' | d'' e'' d''4 c'' | b' a' r |
           d''4 d''8 c'' b' a' | g'4 g'8 d' g' b' | d''4 d''8 c'' b' a' | g'4 g'8 d' g' b' | c'' e'' d'' c'' b' c'' | c'' e'' d'' c'' b' c'' | d'' d'' e''4 d'' | c'' b' a' | g'2 r4`,
    chords: 'G G G:2 C:1 G:1 D:2 G G G:2 C:1 G:1 D:2 G G G G C C G D7 G',
  },
  {
    id: 'przybiezeli', bar: 4, bpm: 126, feel: 'trot', biome: 'piernik',
    title: { en: 'Shepherds Came to Bethlehem', pl: 'Przybieżeli do Betlejem' },
    origin: { en: 'Polish carol', pl: 'Kolęda polska' },
    tune: `es'8 d' es' f' g' f' g' as' | bes'4 c'' bes'2 | es'8 d' es' f' g' f' g' as' | bes'4 c'' bes'2 |
           es''4 bes'8 bes' c'' bes' as' g' | as'4 as'8 as' bes' as' g' f' | g'4 as' bes'2 | g'4 f' es'2 |
           es''4 bes'8 bes' c'' bes' as' g' | as'4 as'8 as' bes' as' g' f' | g'4 as' bes'2 | g'4 f' es'2`,
    chords: 'Eb Eb:1 Ab:1 Eb:2 Eb Eb:1 Ab:1 Eb:2 Eb:2 Ab:1 Eb:1 Bb7 Eb:1 Ab:1 Eb:2 Eb:1 Bb7:1 Eb:2 Eb:2 Ab:1 Eb:1 Bb7 Eb:1 Ab:1 Eb:2 Eb:1 Bb7:1 Eb:2',
  },
  {
    id: 'lulajze', bar: 3, bpm: 84, feel: 'lullaby', biome: 'meadow',
    title: { en: 'Hush, Little Jesus', pl: 'Lulajże, Jezuniu' },
    origin: { en: 'Polish lullaby, before 1705', pl: 'Kolęda polska, przed 1705' },
    tune: `a'4 a' a' | bes' bes'4. a'8 | g'4 g' g' | bes' a' r | f' f' f' | g' g'4. f'8 | e'4 d' e' | g' f' r |
           c'' c'' c'' | d'' d''4. c''8 | bes'4 bes' d'' | d'' c'' r | a' a' a' | bes' bes'4. a'8 | g'4 c''4. bes'8 | bes'4 a' r`,
    chords: 'F Bb C7 F Dm Gm C7 F F Bb Gm F F Gm C7 F',
  },
  {
    id: 'silent', bar: 3, bpm: 92, feel: 'lullaby', biome: 'alps',
    title: { en: 'Silent Night', pl: 'Cicha noc' },
    origin: { en: 'F. X. Gruber, 1818', pl: 'F. X. Gruber, 1818' },
    tune: `g'4. a'8 g'4 | e'2. | g'4. a'8 g'4 | e'2. | d''2 d''4 | b'2. | c''2 c''4 | g'2. |
           a'2 a'4 | c''4. b'8 a'4 | g'4. a'8 g'4 | e'2. | a'2 a'4 | c''4. b'8 a'4 | g'4. a'8 g'4 | e'2. |
           d''2 d''4 | f''4. d''8 b'4 | c''2. | e''2. | c''4 g' e' | g'4. f'8 d'4 | c'2. | r2.`,
    chords: 'C C C C G7 G7 C C F F C C F F C C G7 G7 C C C G7 C C',
  },
  {
    id: 'gdy', bar: 4, bpm: 112, feel: 'trot', biome: 'gdansk',
    title: { en: 'When Christ Is Born', pl: 'Gdy się Chrystus rodzi' },
    origin: { en: 'Polish carol, 19th century', pl: 'Kolęda polska, XIX wiek' },
    tune: `a'4 fis' d''4. b'8 | b'2 a'4 r | fis'4 fis' g'4. e'8 | e'2 d'4 r | a'4 fis' d''4. b'8 | b'2 a'4 r | fis'4 fis' g'4. e'8 | e'2 d'4 r |
           e'4 e' g' e' | fis' fis' a' fis' | e' e' g' e' | fis' fis' a' fis' |
           a'4. a'8 a'2 | b'4. b'8 b'2 | cis''4. cis''8 cis''2 | b'4 a' b' g' | fis'2 e' | d'2. r4`,
    chords: 'D:2 G:2 G:2 D:2 D:2 Em:2 A7:2 D:2 D:2 G:2 G:2 D:2 D:2 Em:2 A7:2 D:2 A7 D A7 D D G A G:1 D:1 G:2 D:2 A7:2 D',
  },
  {
    id: 'bog', bar: 3, bpm: 104, feel: 'polonaise', biome: 'tatry',
    title: { en: 'God Is Born', pl: 'Bóg się rodzi' },
    origin: { en: 'Polish carol in polonaise time, 1792', pl: 'Kolęda w rytmie poloneza, 1792' },
    tune: `es'8 es'' es''4 d''8 c'' | c'' c'' c''4 bes'8 as' | g' bes' es'' bes' as' g' | g'4 f' r |
           es'8 es'' es''4 d''8 c'' | c'' c'' c''4 bes'8 as' | g' bes' es'' bes' as' g' | g'4 f' r |
           as'4. f'8 g' as' | bes' bes' g'4 bes' | as'4. f'8 g' as' | bes' bes' g'4 bes' |
           as'4. f'8 g' as' | bes' bes' g'4 bes' | as'4. f'8 g' as' | bes' d' f'4 es'`,
    chords: 'Eb Ab Eb Bb Eb Ab Eb Bb Bb7 Eb Bb7 Eb Bb7 Eb Bb7 Bb7:2 Eb:1',
  },
  {
    id: 'shchedryk', bar: 3, bpm: 168, feel: 'storm', biome: 'blizzard',
    title: { en: 'Shchedryk (Carol of the Bells)', pl: 'Szczedryk' },
    origin: { en: 'M. Leontovych, 1916, on a Ukrainian chant', pl: 'M. Łeontowycz, 1916, ukraińska szczedriwka' },
    tune: `bes'4 a'8 bes' g'4 | bes' a'8 bes' g'4 | bes' a'8 bes' g'4 | bes' a'8 bes' g'4 |
           bes'4 a'8 bes' g'4 | bes' a'8 bes' g'4 | bes' a'8 bes' g'4 | bes' a'8 bes' g'4 |
           d''4 c''8 d'' bes'4 | d'' c''8 d'' bes'4 | d'' c''8 d'' bes'4 | d'' c''8 d'' bes'4 |
           g'' g''8 g'' f'' es'' | d''4 d''8 d'' c'' bes' | c''4 c''8 c'' d'' c'' | g'4 g'8 g' g'4 |
           d'8 e' fis' g' a' bes' | c'' d'' c''4 bes' | d'8 e' fis' g' a' bes' | c'' d'' c''4 bes' |
           bes' a'8 bes' g'4 | bes' a'8 bes' g'4 | bes' a'8 bes' g'4 | bes' a'8 bes' g'4`,
    chords: 'Gm Gm/F Eb Gm/D Gm Gm/F Eb Gm/D Eb Bb Cm Gm Cm Gm/D Cm Gm D D7:2 Gm:1 D D7:2 Gm:1 Gm Gm/F Eb Gm/D',
  },
  {
    id: 'wsrod', bar: 4, bpm: 92, feel: 'trot', biome: 'stol',
    title: { en: 'In the Still of the Night', pl: 'Wśród nocnej ciszy' },
    origin: { en: 'The Christmas Eve table', pl: 'Stół wigilijny' },
    tune: `bes'4 c''8 a' bes'4 f' | d''8 d'' es'' c'' d''4 r | bes'4 c''8 a' bes'4 f' | d''8 d'' es'' c'' d''4 r |
           bes'8 d'' bes' d'' es''8. c''16 a'8 f' | bes'8 d'' bes' d'' es''8. c''16 a'8 f' | bes'8 bes' c'' c'' bes'4 r |
           bes'8 d'' bes' d'' es''8. c''16 a'8 f' | bes'8 d'' bes' d'' es''8. c''16 a'8 f' | bes'8 bes' c'' c'' bes'4 r`,
    chords: 'Bb:1 F7:1 Bb:2 Bb:1 F7:1 Bb:2 Bb:1 F7:1 Bb:2 Bb:1 F7:1 Bb:2 Bb:2 F7:2 Bb:2 F7:2 Bb:1 F7:1 Bb:2 Bb:2 F7:2 Bb:2 F7:2 Bb:1 F7:1 Bb:2',
  },
];

export const STEP_DEG = 5.4;          // degrees of latitude per staff step
export const MID_STEP = 6;            // B4 sits on the equator, as it sits on the middle line
export const UNITS_PER_BEAT = 6.6;    // world units along the equator

function finish(s) {
  s.beats = s.notes.length ? s.beats : s.bar * 4;
  s.R = Math.max(44, (s.beats * UNITS_PER_BEAT) / (2 * Math.PI));
  s.notes.forEach((n, i) => {
    n.i = i;
    n.lat = ((n.step - MID_STEP) * STEP_DEG * Math.PI) / 180;
    n.lon = (n.beat / s.beats) * Math.PI * 2;
  });
  return s;
}

export const SONGS = RAW.map((r) => {
  const t = parseLily(r.tune), c = parseChords(r.chords, r.bar);
  if (Math.abs(t.beats - c.beats) > 1e-6 || t.beats % r.bar) throw new Error(`${r.id}: tune ${t.beats} beats, chords ${c.beats}`);
  return finish({ ...r, notes: t.notes, chords: c.chords, beats: t.beats });
});

// ---------------------------------------------------------------- composing

export const MOODS = {
  bright: { tonic: 7, minor: false, scale: [0, 2, 4, 5, 7, 9, 11] },   // G major
  folk: { tonic: 5, minor: false, scale: [0, 2, 4, 6, 7, 9, 11] },     // F lydian, the highland sound
  dusky: { tonic: 2, minor: true, scale: [0, 2, 3, 5, 7, 9, 10] },     // D dorian
  deep: { tonic: 4, minor: true, scale: [0, 2, 3, 5, 7, 8, 10] },      // E minor
};
export const MOOD_KEYS = Object.keys(MOODS);
export const FEELS = ['trot', 'lullaby', 'mazur', 'polonaise', 'storm'];

/** Chromatic pitch of a staff step inside a mood's scale. */
export function stepToMidi(step, mood) {
  const M = MOODS[mood];
  const letter = ((step % 7) + 7) % 7, oct = Math.floor(step / 7);
  const natural = 60 + oct * 12 + SEMI[letter];
  const inScale = (m) => M.scale.includes((((m - M.tonic) % 12) + 12) % 12);
  if (inScale(natural)) return natural;
  // sharps for sharp keys, flats for flat ones: choose the neighbour that keeps the letter unique
  const flat = M.tonic === 5;
  return inScale(natural + (flat ? -1 : 1)) ? natural + (flat ? -1 : 1) : natural + (flat ? 1 : -1);
}

/** Pick a chord for each bar that agrees with what was planted there. */
function harmonise(notes, bars, bar, mood) {
  const M = MOODS[mood], s = M.scale;
  const triad = (d) => [s[d % 7], s[(d + 2) % 7], s[(d + 4) % 7]].map((x) => (x + M.tonic) % 12);
  const degrees = M.minor ? [0, 3, 4, 5, 6, 2] : [0, 3, 4, 5, 1];
  const chords = [];
  let prev = -1;
  for (let b = 0; b < bars; b++) {
    const here = notes.filter((n) => n.beat >= b * bar && n.beat < (b + 1) * bar);
    let best = 0, bestScore = -1e9;
    for (const d of degrees) {
      const pcs = triad(d);
      let sc = d === 0 ? 0.35 : 0;
      for (const n of here) {
        const w = (n.beat - b * bar < 0.01 ? 1.6 : 1) * Math.min(2, n.dur);
        sc += pcs.includes(n.midi % 12) ? w : -w * 0.6;
      }
      if (d === prev) sc -= 0.5;
      if (b === 0 && d === 0) sc += 1.2;
      if (b === bars - 1 && d === (M.minor ? 4 : 4)) sc += 0.7;   // lean back towards the start of the loop
      if (!here.length && b % 4 === [0, 5, 3, 4].indexOf(d)) sc += 0.6;
      if (sc > bestScore) { bestScore = sc; best = d; }
    }
    prev = best;
    const pcs = triad(best);
    chords.push({ beat: b * bar, dur: bar, root: pcs[0], bass: pcs[0], pcs, name: '' });
  }
  return chords;
}

/** cells: [[column (eighths), step], ...] */
export function buildCustom({ cells, bars = 8, bar = 4, bpm = 120, mood = 'bright', feel = 'trot', biome = 'pines', name = '', msg = '' }) {
  const beats = bars * bar, cols = beats * 2;
  const sorted = cells.filter(([c]) => c < cols).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const starts = [...new Set(sorted.map((c) => c[0]))];
  const notes = sorted.map(([c, step]) => {
    const nx = starts.find((x) => x > c) ?? cols;
    return { beat: c / 2, dur: Math.min(2, (nx - c) / 2), midi: stepToMidi(step, mood), step };
  });
  const s = {
    id: 'custom', custom: true, bar, bars, bpm, mood, feel, biome, name, msg, cells: sorted,
    title: { en: name || 'Your planet', pl: name || 'Twoja planeta' }, origin: { en: '', pl: '' },
    notes, beats, chords: harmonise(notes, bars, bar, mood),
  };
  finish(s);
  s.beats = beats;
  return s;
}

// Link format: version, header bytes, then column deltas + steps, base64url. Text is UTF-8.
export function encodePlanet(s) {
  const b = [1, s.bars, s.bar, Math.round(s.bpm / 2), MOOD_KEYS.indexOf(s.mood), FEELS.indexOf(s.feel), BIOMES.indexOf(s.biome)];
  const te = new TextEncoder();
  for (const t of [s.name || '', s.msg || '']) { const u = te.encode(t).slice(0, 250); b.push(u.length, ...u); }
  let c = 0;
  for (const [col, step] of [...s.cells].sort((p, q) => p[0] - q[0] || p[1] - q[1])) { b.push(col - c, step + 20); c = col; }
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodePlanet(str) {
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  const b = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  if (b[0] !== 1) throw new Error('unknown planet version');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const s = { bars: clamp(b[1], 2, 16), bar: b[2] === 3 ? 3 : 4, bpm: clamp(b[3] * 2, 50, 220), mood: MOOD_KEYS[b[4]] || 'bright', feel: FEELS[b[5]] || 'trot', biome: BIOMES[b[6]] || 'pines' };
  let i = 7;
  const td = new TextDecoder();
  const read = () => { const n = b[i++] || 0; const t = td.decode(b.slice(i, i + n)); i += n; return t; };
  s.name = read().slice(0, 40); s.msg = read().slice(0, 200);
  s.cells = [];
  for (let c = 0; i + 1 < b.length && s.cells.length < 400; i += 2) { c += b[i]; s.cells.push([c, clamp(b[i + 1] - 20, -1, 13)]); }
  return s;
}

export const BIOMES = ['pines', 'szopka', 'meadow', 'alps', 'tatry', 'blizzard', 'piernik', 'gdansk', 'stol'];
