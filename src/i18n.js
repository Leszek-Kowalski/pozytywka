const T = {
  tagline: ['A small planet that is also a music box', 'Mała planeta, która jest też pozytywką'],
  fly: ['Fly', 'Leć'], compose: ['Compose a planet', 'Skomponuj planetę'], back: ['Back', 'Wróć'],
  windup: ['Wind it up', 'Nakręć'], loading: ['Tuning the comb…', 'Stroję grzebień…'],
  howto: ['Every house is a note. Light them and the carol comes back.', 'Każdy domek to nuta. Zapal je, a kolęda wróci.'],
  keys: ['Steer with ← →, throw a gift with space, speed up with ↑', 'Steruj ← →, rzucaj prezenty spacją, przyspieszaj ↑'],
  touch: ['Drag to steer. Tap to throw a gift.', 'Przesuwaj palcem, by skręcać. Stuknij, by rzucić prezent.'],
  pad: ['Steer with the stick, throw with ✕, speed up with R2', 'Steruj gałką, rzucaj ✕, przyspieszaj R2'],
  lit: ['{a} of {b} houses lit', 'Świeci {a} z {b} domków'],
  gold: ['Light a house just as the comb reaches it: it turns gold and sends a spark to the next one', 'Zapal domek, gdy sięga go grzebień: będzie złoty i pośle iskrę do następnego'],
  l1: ['The double bass wakes up', 'Budzi się kontrabas'], l2: ['The strings are plucked', 'Dołączają szarpane struny'], l3: ['The violins join in', 'Dołączają skrzypce'], l4: ['Drums and sleigh bells', 'Bębenki i dzwoneczki'], l5: ['The whole planet sings', 'Śpiewa cała planeta'],
  intime: ['In time!', 'W punkt!'], combo: ['In time ×{n}', 'W punkt ×{n}'],
  draught: ['A draught! Chase it away! Only gold houses are safe', 'Przeciąg! Przegoń go! Tylko złote domki są bezpieczne'], draughtGone: ['Off it goes!', 'Uciekł!'], blown: ['The draught blew one out', 'Przeciąg zdmuchnął światło'],
  done: ['{t} plays again', '{t} znów gra'], time: ['Time', 'Czas'], intimeN: ['In time', 'W punkt'], next: ['Next planet', 'Następna planeta'], again: ['Fly it again', 'Leć jeszcze raz'], home: ['All planets', 'Wszystkie planety'],
  pause: ['Paused', 'Pauza'], resume: ['Keep flying', 'Leć dalej'], little: ['Little pilot: the reindeer steer and throw', 'Mały pilot: renifery kierują i rzucają'], sound: ['Sound', 'Dźwięk'], quality: ['Picture', 'Obraz'], q0: ['light', 'lekki'], q1: ['normal', 'zwykły'], q2: ['high', 'wysoki'], restart: ['Start this planet over', 'Zacznij planetę od nowa'], quit: ['Leave the planet', 'Opuść planetę'],
 
  cTitle: ['Compose a planet', 'Skomponuj planetę'], cHow: ['Tap the snow to plant a house. Tap it again to take it away. Drag to look around.', 'Stuknij w śnieg, by postawić domek. Stuknij znowu, by go zabrać. Przeciągnij, by się rozejrzeć.'],
  mood: ['Mood', 'Nastrój'], bright: ['bright', 'jasny'], folk: ['highland', 'góralski'], dusky: ['dusky', 'zmierzch'], deep: ['deep', 'głęboki'],
  feel: ['Rhythm', 'Rytm'], trot: ['trot', 'kłus'], lullaby: ['lullaby', 'kołysanka'], mazur: ['mazur', 'mazur'], polonaise: ['polonaise', 'polonez'], storm: ['storm', 'zamieć'],
  land: ['Land', 'Kraina'], pines: ['Pine hills', 'Świerkowe wzgórza'], szopka: ['Foil city', 'Szopkowe miasto'], meadow: ['Sheep meadow', 'Owcza łąka'], alps: ['High chapels', 'Górskie kaplice'], piernik: ['Gingerbread town', 'Piernikowe miasto'], gdansk: ['Old port', 'Stary port'], tatry: ['Tatra dawn', 'Tatrzański świt'], blizzard: ['White village', 'Biała wioska'],
  tempo: ['Tempo', 'Tempo'], size: ['Bars', 'Takty'], surprise: ['Surprise me', 'Zaskocz mnie'], undo: ['Undo', 'Cofnij'], clear: ['Sweep it clean', 'Zamieć wszystko'], midi: ['Connect a MIDI keyboard', 'Podłącz klawiaturę MIDI'], midiOn: ['MIDI is on. Play along and houses appear under the comb.', 'MIDI działa. Graj, a domki staną pod grzebieniem.'], midiNo: ['No MIDI keyboard found', 'Nie widzę klawiatury MIDI'],
  flyit: ['Fly it', 'Leć'], send: ['Send it', 'Wyślij'], settings: ['Settings', 'Ustawienia'], few: ['Plant at least four houses first', 'Postaw najpierw co najmniej cztery domki'], full: ['The planet is full', 'Planeta jest pełna'],
  sendT: ['Send this planet', 'Wyślij tę planetę'], pname: ['Name of the planet', 'Nazwa planety'], pmsg: ['A few words for whoever opens it', 'Kilka słów dla tego, kto ją otworzy'], copy: ['Copy the link', 'Skopiuj link'], copied: ['Copied', 'Skopiowane'], share: ['Share…', 'Udostępnij…'], linkInfo: ['The whole planet, with your words, is inside the link. Nothing is stored anywhere else.', 'Cała planeta razem z twoimi słowami mieści się w linku. Nic nie jest zapisywane nigdzie indziej.'],
  g_jingle: ['The carol singer climbs in, star and all', 'Wsiada kolędnik z gwiazdą'], g_dzisiaj: ['One of the three kings! He was only looking for his friends', 'Jeden z trzech króli! Szukał tylko kolegów'], g_przybiezeli: ['The gingerbread girl comes along. Please don’t nibble', 'Jedzie z nami piernikowa panna. Proszę nie podgryzać'], g_lulajze: ['The shepherd and his lamb squeeze in', 'Wciska się pasterz z owieczką'],
  g_silent: ['The postman! He has one letter left', 'Listonosz! Został mu jeszcze jeden list'], g_gdy: ['The sailor is home for Christmas', 'Marynarz wraca na święta'], g_bog: ['The highlander tunes his fiddle in the back', 'Góral stroi skrzypce na tylnym siedzeniu'], g_shchedryk: ['A bear. He should have been asleep since November', 'Niedźwiedź. Od listopada powinien spać'],
  lost: ['Someone is out there in the snow. Fly to the thread of light', 'Ktoś stoi tam na śniegu. Leć do świetlnej nitki'], left: ['Someone is still standing out in the snow here', 'Ktoś tu jeszcze stoi na śniegu'], came: ['Your guest is on the way to supper', 'Twój gość jedzie na Wigilię'],
  table: ['{n} of 8 guests have come to supper', 'Na Wigilię przyszło {n} z 8 gości'], seats0: ['The table is laid. The guests are lost out on the other planets', 'Stół nakryty, a goście pobłądzili na innych planetach'], seats: ['Some chairs are still empty. Look for the others on their planets', 'Kilka krzeseł jest pustych. Poszukaj reszty na ich planetach'],
  all: ['Everyone is here. One place is always left empty, and tonight it is yours.', 'Są już wszyscy. Jedno miejsce zawsze zostaje puste, a dziś jest twoje.'],
  duo: ['Two players', 'Na dwa zaprzęgi'], duoK: ['Red: A D and space. Green: ← → and Enter, or a gamepad', 'Czerwone: A D i spacja. Zielone: ← → i Enter albo pad'], duoT: ['One half of the screen each. Drag to steer, tap to throw', 'Każdy ma swoją połowę ekranu. Przesuwaj, by skręcać, stukaj, by rzucać'],
  help: ['Help me fly', 'Pomóż mi lecieć'], helped: ['The reindeer know the way. You can still steer', 'Renifery znają drogę. Nadal możesz skręcać'],
  echo: ['Repeat', 'Powtórz'], echoNone: ['Put up a few houses first', 'Najpierw postaw kilka domków'], echoFull: ['The planet is already full to the last bar', 'Planeta jest już pełna do ostatniego taktu'],
  goalTime: ['Next star: finish within {t}', 'Kolejna gwiazdka: zdąż w {t}'], goalGold: ['Next star: light {n} houses in time', 'Kolejna gwiazdka: traf w punkt {n} razy'], goalBoth: ['Next star: be quick and in time in one flight', 'Kolejna gwiazdka: szybko i w punkt w jednym locie'],
  goalGuest: ['Somebody here is still waiting in the snow', 'Ktoś tu jeszcze czeka na śniegu'], goalDone: ['Everything is done here', 'Tu wszystko już gra'],
  atTable: ['The guest from this planet already has a chair at the table', 'Gość z tej planety ma już swoje krzesło przy stole'],
  star: ['A falling star! Fly through it', 'Spadła gwiazdka! Przeleć przez nią'], starGot: ['The star lights the dark houses nearby', 'Gwiazdka zapala ciemne domki wokół'],
  volume: ['Volume', 'Głośność'],
  cKeys: ['Arrows move, Enter builds a house or takes it away', 'Strzałki przesuwają, Enter stawia domek albo go zabiera'],
  day: ['Planet of the day', 'Planeta dnia'],
  dayMsg: ['Planet of the day, {d}. Tomorrow there will be another', 'Planeta dnia, {d}. Jutro będzie inna'],
  music: ['Save the music', 'Zapisz muzykę'], musicing: ['Playing it in…', 'Nagrywam…'], musicGo: ['Ready, send it', 'Gotowe, wyślij'], musicOk: ['Saved', 'Zapisane'], musicNo: ['That did not work', 'Nie udało się'],
  goalSeats: ['{n} of 8 guests have found the table', 'Do stołu trafiło {n} z 8 gości'], tally: ['{n} of 27 stars. Collect them all and see what happens to your sleigh', '{n} z 27 gwiazdek. Zbierz wszystkie i zobacz, co stanie się z saniami'],
  golden: ['Every star, every guest. The golden sleigh is yours', 'Wszystkie gwiazdki, wszyscy goście. Złote sanie są twoje'],
  space: ['Space', 'Spacja'], lSteer: ['steer', 'skręcaj'], lThrow: ['throw a gift', 'rzuć prezent'], lDrag: ['drag to steer', 'przesuwaj, by skręcać'], lTap: ['tap to throw a gift', 'stuknij, by rzucić prezent'],
  duoRed: ['The red sleigh lit more houses', 'Czerwone sanie zapaliły więcej domów'], duoGreen: ['The green sleigh lit more houses', 'Zielone sanie zapaliły więcej domów'], duoTie: ['A perfect tie', 'Idealny remis'],
  concert: ['Just listen', 'Tylko posłuchaj'], stop: ['Stop the concert', 'Zakończ koncert'], card: ['Save a picture card', 'Zapisz kartkę'], stol: ['Christmas Eve table', 'Stół wigilijny'],
  gotT: ['Someone sent you a planet', 'Ktoś przysłał ci planetę'], unnamed: ['A planet without a name', 'Planeta bez nazwy'], change: ['Change it', 'Przerób ją'], close: ['Close', 'Zamknij'],
 
};
export let lang = 0;
try { const s = localStorage.getItem('poz.lang'); lang = s ? +s : (navigator.language || '').startsWith('pl') ? 1 : 0; } catch { /* private mode */ }
export const setLang = (l) => { lang = l; document.documentElement.lang = l ? 'pl' : 'en'; try { localStorage.setItem('poz.lang', l); } catch { /* ignore */ } };
export const code = () => (lang ? 'pl' : 'en');
export const t = (k, v = {}) => (T[k]?.[lang] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
export const extend = (o) => Object.assign(T, o);
