# Pozytywka

*A small planet that is also a music box.* Play it: **https://leszek-kowalski.github.io/pozytywka/**

A carol is written on a planet. The staff is wrapped round it like sledge tracks: longitude is time, latitude is pitch, and every house is a note. A brass comb sweeps round and plucks the houses that have their lights on. Fly the sleigh, light the houses, and the carol comes back, one group of instruments at a time.

*Pozytywka* is Polish for "music box".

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

All melodies are traditional or in the public domain: *Jingle Bells* (J. L. Pierpont, 1857), *Dzisiaj w Betlejem*, *Lulajże, Jezuniu*, *Silent Night* (F. X. Gruber, 1818), *Bóg się rodzi*, *Shchedryk* (M. Leontovych, 1916). The arrangements were written for this game.

## Third-party parts

three.js (MIT, `vendor/three-LICENSE`), Bona Nova and Brygada 1918 typefaces (SIL Open Font License, `fonts/`).

Made by Claude, on a free day it was given for Christmas 2026.
