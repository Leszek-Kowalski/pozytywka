import * as THREE from 'three';
import { code } from './i18n.js';
import { clamp } from './util.js';
import { visitors } from './season.js';

/** In Poland they say that animals speak with human voices on Christmas Eve. These ones do. */
const SAY = {
  first: [['Yes, we talk. Only at Christmas.', 'Tak, mówimy. Ale tylko w święta.']],
  // the processions: who speaks (place in the line), then what they say
  meadow: [
    [1, 'Hey, a carol, a carol!', 'Hej, kolęda, kolęda!'], [0, 'Clack!', 'Kłap!'], [2, 'I am King Herod. On weekdays I bake bread.', 'Jestem król Herod. Na co dzień piekę chleb.'],
    [3, 'My wings are borrowed.', 'Skrzydła mam pożyczone.'], [4, 'I am the nice devil.', 'Ja jestem ten miły diabeł.'], [0, 'It is hot in here. Clack!', 'Gorąco tu w środku. Kłap!'], [1, 'Next house, second verse!', 'Następny dom, druga zwrotka!'],
  ],
  szopka: [
    [1, 'Follow the star. It has never been wrong.', 'Za gwiazdą. Jeszcze się nie pomyliła.'], [2, 'Has anyone seen Balthazar?', 'Czy ktoś widział Baltazara?'], [3, 'Snow! Nobody told the camels.', 'Śnieg! Wielbłądom nikt nie powiedział.'], [1, 'We brought gold. Do you have change?', 'Mamy złoto. Można rozmienić?'], [2, 'Are we there yet?', 'Daleko jeszcze?'],
  ],
  tatry: [
    [1, 'Hey! Room for one more!', 'Hej! Jeszcze jeden się zmieści!'], [2, 'Hold on to your hat!', 'Trzymaj czapkę!'], [3, 'Faster, the horse knows the way!', 'Szybciej, koń zna drogę!'], [4, 'Who has the hot tea?', 'Kto ma gorącą herbatę?'], [1, 'Race you to the inn!', 'Kto pierwszy w karczmie!'],
  ],
  hare: [
    ['Do you have a carrot in there?', 'Masz tam może marchewkę?'],
    ['I know the second verse!', 'A ja znam drugą zwrotkę!'],
    ['Fly lower, I can\'t hear the bells!', 'Leć niżej, nie słyszę dzwonków!'],
    ['I hop on the beat. Mostly.', 'Skaczę do rytmu. Przeważnie.'],
    ['The snowman has my carrot.', 'Bałwan ma moją marchewkę.'],
    ['We live on a music box. Nobody asked us.', 'Mieszkamy na pozytywce. Nikt nas nie pytał.'],
    ['Mind the ears!', 'Uwaga na uszy!'],
    ['Is it midnight yet?', 'Czy już północ?'],
    ['That house over there is flat. No, wait, that\'s me.', 'Tamten domek fałszuje. A nie, to ja.'],
    ['Left a bit. My left.', 'Trochę w lewo. W moje lewo.'],
  ],
  fox: [
    ['Good evening. I was never here.', 'Dobry wieczór. Mnie tu nie było.'],
    ['I only came for the singing.', 'Przyszłam tylko pośpiewać.'],
    ['Is there herring at your table?', 'A śledzik na stole jest?'],
    ['Truce with the hares until morning.', 'Z zającami rozejm do rana.'],
    ['Nice sleigh. Is it fast?', 'Ładne sanie. Szybkie?'],
    ['I hum the low part.', 'Ja mruczę drugi głos.'],
    ['Leave a light on for me.', 'Zostaw mi jedno światełko.'],
    ['Red suits you. It suits me too.', 'Do twarzy ci w czerwieni. Mnie też.'],
    ['Tomorrow I say nothing. I promise.', 'Jutro nie powiem ani słowa. Obiecuję.'],
  ],
};
/** Table talk, one line for every guest. */
const TABLE = {
  jingle: ['Shall we sing before the beetroot soup?', 'Śpiewamy przed barszczem?'], dzisiaj: ['Balthazar here. Sorry I am late.', 'Baltazar. Przepraszam za spóźnienie.'], przybiezeli: ['Please nibble something else.', 'Proszę podgryzać coś innego.'],
  lulajze: ['The lamb would like some hay.', 'Owieczka prosi o sianko.'], silent: ['A letter for you. It says: stay a while.', 'List do ciebie. Piszą: zostań jeszcze.'], gdy: ['I sailed all night for these pierogi.', 'Płynąłem całą noc na te pierogi.'],
  bog: ['One more dance after the poppy seed cake!', 'Po makowcu jeszcze jeden taniec!'], shchedryk: ['Wake me in March.', 'Obudźcie mnie w marcu.'],
};
const v = new THREE.Vector3(), f = new THREE.Vector3();

export class Talk {
  constructor(G, stage, snd) {
    this.G = G; this.stage = stage; this.snd = snd; this.el = document.createElement('p'); this.el.id = 'talk'; this.el.setAttribute('aria-hidden', 'true'); document.body.append(this.el); this.wait = 9; this.said = {}; this.any = false;
  }
  hush() { if (this.who) { this.who = null; this.el.classList.remove('in'); } }
  /** Give one animal the floor: the bubble hangs over its head and a small voice chatters in the key of the carol. */
  say(c) {
    const kind = c.kind ?? this.G.planet.critters.kind, list = SAY[kind]; let line = SAY.first[0];
    if (c.kind && c.kind !== 'table') { this.turn ??= {}; const i = this.turn[kind] = ((this.turn[kind] ?? -1) + 1) % list.length; line = list[i].slice(1); c.m = c.line[list[i][0]]; c.heard = true; this.track(c); } else if (c.kind === 'table') { line = TABLE[c.id]; this.track(c); } else if (this.any) { this.said[kind] ??= list.map((_, i) => i).sort(() => Math.random() - 0.5); const q = this.said[kind], i = q.shift(); q.push(i); line = list[i]; } if (!c.kind) this.any = true;
    this.who = c; this.t = 0; this.side = 0; this.el.textContent = line[code() === 'pl' ? 1 : 0]; this.life = 2 + this.el.textContent.length * 0.055; this.w = this.el.offsetWidth; this.h = this.el.offsetHeight; this.wait = 17 + Math.random() * 9;
    const notes = this.G.song.notes, n = Math.min(9, 3 + (this.el.textContent.length / 6) | 0); this.voice = Array.from({ length: n }, (_, i) => ({ at: 0.09 * i + Math.random() * 0.03, m: notes[(Math.random() * notes.length) | 0].midi + (kind === 'hare' ? 12 : c.kind ? -12 : 0) }));
  }
  track(c) { if (c.kind === 'table') { c.d.setFromMatrixPosition(c.m.matrixWorld); c.h = c.d.length() - this.G.planet.R + 2.2; c.d.normalize(); return; } const e = c.m.matrix.elements; c.d.set(e[12], e[13], e[14]); c.h = c.d.length() - this.G.planet.R + 1.6; c.d.normalize(); }
  update(dt) {
    const G = this.G, P = G.planet, all = P?.critters?.all ?? [], show = P && visitors(P.song);
    if (P?.parade && SAY[show] && this.crowd?.line !== P.parade.all) this.crowd = { kind: show, line: P.parade.all, d: new THREE.Vector3(), m: P.parade.all[1], P }; if (this.who?.kind) this.track(this.who);
    if (this.who && (!(this.who.kind ? this.who.P === P : all.includes(this.who)) || G.concert || !(G.mode === 'fly' || G.mode === 'home' || (G.mode === 'finale' && G.close)))) this.hush();
    if (G.mode === 'fly' && !G.duo && !G.paused) {
      this.wait -= dt; const news = this.crowd?.P === P && !this.crowd.heard; if (!this.who && this.wait < (news ? 13 : 0) && !document.querySelector('#toast')?.getAnimations().some((a) => a.playState === 'running')) {
        const s = G.players[0].sleigh; let best = null, bd = 44; const who = this.crowd?.P === P ? [...all, this.crowd] : all; if (who.length > all.length) { this.crowd.m = this.crowd.line[1]; this.track(this.crowd); } for (const c of this.wait < 0 ? who : [this.crowd]) { f.copy(c.d).sub(s.p); const d = f.length() * P.R; if (d > 19 && d < bd && f.dot(s.f) * P.R > d * 0.78) { bd = d; best = c; } } if (best) this.say(best);
      }
    }
    if (G.mode === 'finale' && G.close && P.seated) {   // the company at the table chats while the camera looks in
      const ids = Object.keys(TABLE).filter((_, i) => P.seated[i]); if (G.finT < 1) this.told = 0; if (!this.who && ids.length && G.finT > 2.4 + (this.told ?? 0) * 2.9 && G.finT < 9) { this.first ??= 0; const id = ids[this.first++ % ids.length]; this.told = (this.told ?? 0) + 1; this.say({ kind: 'table', id, P, d: new THREE.Vector3(), m: P.seated[Object.keys(TABLE).indexOf(id)] }); this.life = Math.min(this.life, 2.7); }
    }
    const c = this.who; if (!c) return; if (!G.paused) this.t += dt;
    while (this.voice.length && this.voice[0].at < this.t) { const n = this.voice.shift(); this.snd('flute', n.m, 0.34, -5 + Math.random() * 10); }
    v.copy(c.d).multiplyScalar(P.R + (c.h ?? 0) + 4.6).project(this.stage.camera); const W = innerWidth, H = innerHeight, seen = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
    if (this.t > this.life || (!seen && this.t > 0.2)) return this.hush();
    const x = (v.x * 0.5 + 0.5) * W, y = (0.5 - v.y * 0.5) * H, fly = G.mode === 'fly'; if (this.t <= dt || !this.side) this.side = x < W / 2 ? -1 : 1;
    let want = x; if (fly) { const free = Math.min(H * 0.09, W * 0.1), open = x + this.side * (this.w / 2 - 24); want = this.side > 0 ? Math.max(open, W / 2 + free + this.w / 2) : Math.min(open, W / 2 - free - this.w / 2); }   // opens away from the sleigh
    const bx = clamp(want, this.w / 2 + 12, W - this.w / 2 - 12), by = clamp(c.kind === 'table' && W < H ? y - H * 0.055 : y, this.h + 84, H - 120);
    this.el.style.translate = `${bx - this.w / 2}px ${by - this.h}px`; this.el.style.setProperty('--tail', `${clamp(x - bx + this.w / 2, 16, this.w - 16)}px`); if (!this.el.classList.contains('in')) this.el.classList.add('in');
  }
}
