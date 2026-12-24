const T = {
  tagline: ['A small planet that is also a music box', 'Mała planeta, która jest też pozytywką'],
  fly: ['Fly', 'Leć'], listen: ['Listen', 'Posłuchaj'], compose: ['Compose a planet', 'Skomponuj planetę'], back: ['Back', 'Wróć'],
  windup: ['Wind it up', 'Nakręć'], loading: ['Tuning the comb…', 'Stroję grzebień…'],
  howto: ['Every house is a note. Light them and the carol comes back.', 'Każdy domek to nuta. Zapal je, a kolęda wróci.'],
  keys: ['Steer with ← →, throw a gift with space, speed up with ↑', 'Steruj ← →, rzucaj prezenty spacją, przyspieszaj ↑'],
  touch: ['Drag to steer. Tap to throw a gift.', 'Przesuwaj palcem, by skręcać. Stuknij, by rzucić prezent.'],
  pad: ['Steer with the stick, throw with ✕, speed up with R2', 'Steruj gałką, rzucaj ✕, przyspieszaj R2'],
  lit: ['{a} of {b} houses lit', 'Świeci {a} z {b} domków'],
  l1: ['The double bass wakes up', 'Budzi się kontrabas'], l2: ['The strings are plucked', 'Dołączają szarpane struny'], l3: ['The violins join in', 'Dołączają skrzypce'], l4: ['Drums and sleigh bells', 'Bębenki i dzwoneczki'], l5: ['The whole planet sings', 'Śpiewa cała planeta'],
  intime: ['In time!', 'W punkt!'], combo: ['In time ×{n}', 'W punkt ×{n}'],
  draught: ['A draught! Chase it before it blows the candles out', 'Przeciąg! Przegoń go, zanim zdmuchnie świeczki'], draughtGone: ['Off it goes!', 'Uciekł!'], blown: ['The draught blew one out', 'Przeciąg zdmuchnął światło'],
  done: ['{t} plays again', '{t} znów gra'], time: ['Time', 'Czas'], intimeN: ['In time', 'W punkt'], next: ['Next planet', 'Następna planeta'], again: ['Fly it again', 'Leć jeszcze raz'], home: ['All planets', 'Wszystkie planety'], stay: ['Just listen', 'Posłuchaj'],
  pause: ['Paused', 'Pauza'], resume: ['Keep flying', 'Leć dalej'], little: ['Little pilot: gifts fly by themselves', 'Mały pilot: prezenty lecą same'], sound: ['Sound', 'Dźwięk'], quality: ['Picture', 'Obraz'], q0: ['light', 'lekki'], q1: ['normal', 'zwykły'], q2: ['high', 'wysoki'], restart: ['Start this planet over', 'Zacznij planetę od nowa'], quit: ['Leave the planet', 'Opuść planetę'],
  crank: ['Drag the planet to turn it by hand', 'Przeciągnij planetę, by zakręcić nią ręką'],
  dawn: ['3 stars under {t}', '3 gwiazdki poniżej {t}'],
};
export let lang = 0;
try { const s = localStorage.getItem('poz.lang'); lang = s ? +s : (navigator.language || '').startsWith('pl') ? 1 : 0; } catch { /* private mode */ }
export const setLang = (l) => { lang = l; document.documentElement.lang = l ? 'pl' : 'en'; try { localStorage.setItem('poz.lang', l); } catch { /* ignore */ } };
export const code = () => (lang ? 'pl' : 'en');
export const t = (k, v = {}) => (T[k]?.[lang] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
export const extend = (o) => Object.assign(T, o);
