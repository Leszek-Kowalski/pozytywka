import { buildCustom, MOOD_KEYS, FEELS, BIOMES } from './songs.js';
import { rng, clamp } from './util.js';
import { t, code } from './i18n.js';

export const barOf = (feel) => (feel === 'trot' ? 4 : 3);
/** A tune with a shape: motif, answer, contrast, motif. The same random source gives the same tune. */
export function inventTune(R, o) { let t; for (let i = 0; i < 40; i++) if (sings(t = draft(R, o))) break; return t; }
/** Easy to sing: no wide leaps, no long stay on one note, never squeezed against the top of the staff, and it does move about. */
function sings(cells) {
  const st = cells.map((c) => c[1]), d = st.slice(1).map((x, i) => Math.abs(x - st[i])), hi = Math.max(...st), lo = Math.min(...st);
  return Math.max(...d) <= 6 && hi - lo <= 10 && hi - lo >= 5 && hi <= 12 && lo >= 0 && !d.some((x, i) => !x && !d[i + 1] && i + 1 < d.length) && d.filter((x) => x > 1).length >= d.length * 0.25;
}
function draft(R, { mood, feel, bars }) {
    const bar = barOf(feel), n = bars, tonicStep = { bright: 4, folk: 3, dusky: 1, deep: 2 }[mood];
    const rhythms = bar === 4 ? [[0, 2, 4, 6], [0, 2, 3, 4, 6], [0, 3, 4, 6], [0, 4], [0, 1, 2, 4, 6], [0, 2, 4]] : [[0, 2, 4], [0, 3, 4], [0, 1, 2, 4], [0, 2, 3, 4, 5], [0, 4], [0, 3, 4, 5]];
    const chordTones = [0, 2, 4, 7, 9, 11], phrase = (start) => { const out = []; let p = start; for (let b = 0; b < 2; b++) { const r = rhythms[Math.floor(R() * rhythms.length)]; for (const c of r) { if (c === 0) p = chordTones.reduce((a, q) => (Math.abs(q - p) < Math.abs(a - p) ? q : a), 99); out.push([b * bar * 2 + c, p]); const j = R(); p += j < 0.36 ? 1 : j < 0.7 ? -1 : j < 0.8 ? 2 : j < 0.9 ? -2 : 0; if (p > 9) p -= 2; if (p < -2) p += 2; } } return out; };
    const A = phrase([0, 2, 4][Math.floor(R() * 3)]), B = phrase(4 + Math.floor(R() * 4)), out = [], half = bar * 2 * 2;
    for (let k = 0; k < n / 2; k++) { const src = k % 4 === 2 ? B : A, last = k === n / 2 - 1; src.forEach(([c, s], i) => { let q = s + (k % 4 === 1 && c >= bar * 2 ? 1 : 0); if (last && c >= bar * 2) { if (c > bar * 2) return; q = 0; } out.push([k * half + c, clamp(q + tonicStep, -1, 13)]); }); }
    return [...new Map(out.map((c) => [c.join(), c])).values()];
}

const NAMES = [["Copper kettle", "Miedziany czajnik"], ["Lamplighter’s round", "Obchód latarnika"], ["Three warm mittens", "Trzy ciepłe rękawiczki"], ["The baker is up early", "Piekarz wstał wcześnie"], ["Snow on the piano", "Śnieg na pianinie"], ["A fox at the crossroads", "Lis na rozstajach"], ["Honey and cloves", "Miód i goździki"], ["The last tram home", "Ostatni tramwaj do domu"], ["Grandfather clock", "Zegar po dziadku"], ["Paper lanterns", "Papierowe latarenki"], ["Orange peel", "Skórka pomarańczy"], ["The owl’s errand", "Sowa ma sprawę"], ["Skates over the shoulder", "Łyżwy na ramieniu"], ["Poppy seed moon", "Makowy księżyc"], ["A letter without a stamp", "List bez znaczka"], ["Hay under the tablecloth", "Siano pod obrusem"], ["The cat by the stove", "Kot przy piecu"], ["Frost flowers", "Kwiaty na szybie"], ["Juniper smoke", "Dym z jałowca"], ["The long way round", "Dłuższą drogą"], ["Walnut boats", "Łódki z orzecha"], ["Eleven sheep and a dog", "Jedenaście owiec i pies"], ["Tin soldiers’ day off", "Wolne ołowianych żołnierzyków"], ["Plum jam", "Powidła"], ["Someone is whistling", "Ktoś pogwizduje"], ["The church mouse", "Mysz kościelna"], ["Wool socks", "Wełniane skarpety"], ["The first star", "Pierwsza gwiazdka"], ["Icicle choir", "Chór sopli"], ["Sleigh in the wrong garden", "Sanie w cudzym ogrodzie"], ["Morning, still blue", "Ranek, jeszcze niebieski"]];
const PACE = { trot: [138, 168], lullaby: [92, 112], mazur: [132, 156], polonaise: [92, 108], storm: [150, 176] };
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
/** One new planet for every date, the same for everyone who looks that day. */
export function planetOfTheDay(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), n = Math.round(Date.UTC(y, m, d) / 864e5), R = rng(n * 7919 + 11); R(); R();
  const lands = BIOMES.filter((b) => b !== 'stol'), feel = FEELS[Math.floor(R() * FEELS.length)], mood = MOOD_KEYS[Math.floor(R() * MOOD_KEYS.length)], [lo, hi] = PACE[feel];
  // step through lands and names so that two days in a row never look alike
  const s = { bars: 16, bar: barOf(feel), feel, mood, biome: lands[(n * 3) % lands.length], bpm: Math.round((lo + R() * (hi - lo)) / 2) * 2 };
  const song = buildCustom({ ...s, cells: inventTune(R, s) }), name = NAMES[(n * 12) % NAMES.length];
  song.daily = dayKey(now);
  song.show = ['meadow', 'szopka', 'gdansk', 'tatry', 'blizzard'][n % 5];
  Object.defineProperty(song, 'name', { enumerable: true, get: () => name[code() === 'pl' ? 1 : 0] });
  Object.defineProperty(song, 'msg', { enumerable: true, get: () => t('dayMsg', { d: song.date }) });
  Object.defineProperty(song, 'date', { get: () => new Intl.DateTimeFormat(code() === 'pl' ? 'pl' : 'en-GB', { day: 'numeric', month: 'long' }).format(new Date(y, m, d)) });
  return song;
}
