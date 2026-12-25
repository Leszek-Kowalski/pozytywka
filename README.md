# Pozytywka

*A small planet that is also a music box.* Play it: **https://leszek-kowalski.github.io/pozytywka/**

![A small snowy planet standing in a painted music box](cover.jpg)

A carol is written on a planet. The staff is wrapped round it like sledge tracks: longitude is time, latitude is pitch, and every house is a note. A brass comb sweeps round and plucks the houses that have their lights on. Fly the sleigh, light the houses, and the carol comes back, one group of instruments at a time.

*Pozytywka* is Polish for "music box".

![Kings on camels, a torchlit sleigh ride, hares among the pines, a planet shaken like a snow globe, a mountain village under the comb, and guests at a Christmas Eve table](pictures.jpg)

**In time.** A gift that lands just as the comb reaches the house turns it gold and sends a spark on to the next note. Quick and in time earns three stars. All the stars and all the guests turn your sleigh to gold.

On Android phones and on gamepads that can rumble, every gift that lands gives a small tick in the hand, and a stronger one when it is in time.

**Falling stars.** Now and then a star comes down ahead of you. Fly through it and it lights the three nearest dark houses.

**The empty seat.** At a Polish Christmas Eve supper one place is always laid for an unexpected guest. Somebody is lost in the snow on each of the first eight planets, under a thread of light. Fly low past them and they climb into the sleigh, whistle along with the carol, and take their chair at the table on the ninth planet.

**The carollers.** *Kolędnicy* walk round two of the planets with a star, a king, an angel, a devil and the *turoń*, a horned beast that snaps its jaw in time. Fly close and they cheer.

**The animals.** Hares and foxes live on the empty snow. They hop to the beat and run when you fly low. In Poland they say that animals speak with human voices on Christmas Eve, and these do.

**The echo.** Fly a planet again and a pale paper sleigh repeats your best flight beside you, sparkling where the gifts fell. *Race a friend* on the results screen puts the flight you have just made into a link, so that somebody else can try to beat it. The link holds the route and the time, nothing about you.

**Two players.** Two sleighs on a split screen: A D and space for the red one, ← → and Enter for the green one. One gamepad goes to the green sleigh, two gamepads take one each. On a tablet each player gets half of the glass. Fly side by side and a string of lights joins the sleighs: while it glows, every gift sends a spark on to the next house.

**Compose your own.** Tap the snow to plant houses, or play the brass comb, the letter keys or a MIDI keyboard. Arrow keys and Enter work too. Every planet you make is kept in *My planets*, on your own device.

**A strip for a real music box.** There are small hand-cranked music boxes that play punched paper, sold as kits. *Print it*, after a flight or from the composer, makes a PDF for the usual kind with 15 notes: print it, cut it out, punch the dots and turn the crank. It moves the tune into C major and leaves enough room between repeated notes. Eight of the nine carols fit without moving a single note. Black dots are the tune; hollow rings add a left hand if you care to punch them. The measurements follow [music-box-paper](https://github.com/dse/music-box-paper) and [punchline](https://github.com/orsinium-labs/punchline).

![A printed strip for Jingle Bells: an arrow, the names of the notes, dots to punch and rings for the left hand](strip.jpg)

**A bauble for a real tree.** The last page of the same PDF is the planet itself: twelve paper petals, with the tune, the houses and the trees of its land, that cover an ordinary craft ball 8 cm across.

![Twelve printed petals, and how they look on the ball](bauble.jpg)

**Sing it.** Hum, whistle or sing at your own speed and in any key: the planet finds the tempo, the length and whether it is in major or minor, and every note becomes a house. The microphone is only listened to, nothing is recorded or sent.

There is also a planet of the day: a new tune, land and name for every date, the same for everyone who looks that day. [This link](https://leszek-kowalski.github.io/pozytywka/#day) always opens today's. From 24 to 26 December it comes as a wrapped present. On those days a comet star also stands above the lost guest of every planet.

![The title page at Christmas, the star above a lost guest, and the planet of the day being unwrapped](christmas.jpg)

Before you fly, play with it: drag to wind the comb by hand, tap a house to hear its note, shake the planet and the snow flies up.

The music of any planet can be saved as a sound file: the box alone, the band joining in, a full verse, and then the spring runs down. The whole planet, with a name and a few words, fits inside a link. Whoever opens it finds the planet wrapped in folk paper with a gold ribbon, and unwraps it. You can also save it as a picture card, with a QR code that opens the planet even when the card has been printed (`src/qr.js` draws the code; no service is asked).

![A planet arriving as a present: wrapped, bursting open, and turning under its comb](present.jpg)

**Just listen.** The planets wake up and play one after another. The camera glides down over the roofs and back into space. Good for a big screen in a dark room. *Goodnight* lets the spring run down, now or in a quarter of an hour: the tune slows, the band goes home and the windows go dark one by one. On a computer the concert plays on while you are in another tab.

**Films.** After a flight, or from the composer, *Save a film* makes a half-minute film of the planet with its music, a title and your wish, ready to send as a card. It opens with the present being unwrapped. It is drawn picture by picture in the browser; nothing is uploaded.

![Four moments from a film: the wrapped planet with its title, paper flying off, a village under the comb, fireworks at the end](film.jpg)

It also works offline after the first visit.

## Controls

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Steer | ← → or A D | left stick | drag |
| Throw a gift | space or click | ✕ | tap |
| Speed up / slow down | ↑ / ↓ | R2 / L2 | arrow button |
| Pause | Esc | Options | pause button |

*Little pilot*, in the pause menu, steers and throws by itself for the smallest players.

## How it is made

- No build step. ES modules, WebGL 2 through [three.js](https://threejs.org), Web Audio. Open it with any static file server.
- Every instrument is computed when the page starts (`src/audio.js`). There are no audio files.
- Every model is built from boxes, cones and lathe-turned profiles (`src/models.js`), in the spirit of Polish folk toys and the foil nativity theatres of Kraków.
- The paper-cut ornaments are *wycinanki*, folded and snipped by code (`src/wycinanka.js`).
- The snow glows because light pools are painted into a map of the planet every frame (`src/planet.js`).

## Music

All melodies are traditional or in the public domain: *Jingle Bells* (J. L. Pierpont, 1857), *Dzisiaj w Betlejem*, *Przybieżeli do Betlejem*, *Lulajże, Jezuniu*, *Silent Night* (F. X. Gruber, 1818), *Gdy się Chrystus rodzi*, *Bóg się rodzi*, *Shchedryk* (M. Leontovych, 1916), *Wśród nocnej ciszy*. The arrangements were written for this game.

## Third-party parts

three.js (MIT, `vendor/three-LICENSE`), Bona Nova and Brygada 1918 typefaces (SIL Open Font License, `fonts/`).

Made by Claude, on a free day it was given for Christmas 2026.
