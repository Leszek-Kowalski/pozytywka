// Small surprises for the days after Christmas.
let clock = () => new Date();
/** For trying out another day. */
export const pretend = (d) => { clock = d ? () => new Date(d) : () => new Date(); };
/** 'xmas' from Christmas Eve to Boxing Day, 'new' on New Year's Eve and New Year's Day, 'kings' on the feast of the Three Kings, otherwise null. */
export function season(d = clock()) { const m = d.getMonth() + 1, n = d.getDate(); return m === 12 && n > 23 && n < 27 ? 'xmas' : (m === 12 && n === 31) || (m === 1 && n === 1) ? 'new' : m === 1 && n === 6 ? 'kings' : null; }
export const newYear = (d = clock()) => d.getFullYear() + (d.getMonth() === 11 ? 1 : 0);
/** Who walks round a planet. On the sixth of January the Three Kings come to all of them; only at the table do the carollers stay. */
export const visitors = (song) => (song.biome === 'stol' ? 'meadow' : season() === 'kings' ? 'szopka' : song.show ?? song.biome);
