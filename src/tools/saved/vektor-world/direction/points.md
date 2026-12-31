# The switch, with sparks

**Decided by the owner, Thursday 11:15.** Two versions were shown. The one where the car breaks into points is **out**. "I like the older one far better", with the six pictures of it: "was way better", and "particle effects is something that you can just put in there". So: **the older version, picture for picture, and particles only on top.** This page wins over `script.md` 1, `screens.md` 6 and `spec/lobby-music.md` 3 where they differ.

## The pictures that count
`screens/film/` draws every moment (`film(T)`); the film made from it is the thing to hold the game against. Seen from the side, he lies flat on the machine, black helmet, thin lines. The switch is **orange** `#ff8839` as in the owner's picture, always, and stays lit through everything. **No tower in the lobby**, as in his picture; the tower with the leader's colour stays in the race.

| T, ms | Picture (unchanged) | Particles (added) |
|---|---|---|
| 0 | knob over in 120; city and panel go dark in four steps of 125 | none |
| 500 to 700 | black; one white line crosses the floor from left to right | sparks off its tip, thrown forward, low, falling back on the glass; 180 to 700 ms each |
| 640 to 1010 | the net, a little haze | fine dust lifts off the line the moment the line has passed that spot |
| 700 to 1420 | the lines run out from the rider to both wheels | **the dust gathers into each line just before it lights.** It is the light the line is made of. It flashes as it arrives and is gone in 60 ms |
| 1000 to 1625 | VEKTOR, Colour, Place, START draw themselves | a few sparks at the drawing tip |
| 1340 to 1880 | body and skin close, black | none: he needs the quiet |
| 2000 | everything full, music | one flat ring of dust runs out over the glass, sinks within 800 ms |
| after | rest | about 45 slow motes in the air, for ever |

## Rules
- The line is the star. At no moment may particles hide a line, the rider or a word. If in doubt, fewer.
- Colours: the player's light, white only in the brightest tenth. Never the colour of the car.
- Every particle has its own clock, starts and ends on something that is there, and is a short stroke, as long as 1/65 s of its way.

## How it is made
- `field/points.js` (B): one `THREE.Points`, one draw, all motion in the vertex shader. Laptop 7,000, LOW 2,500. Goals are taken from the line material's own triangles, by area.
- Clock of a goal: `|along the machine from the rider| / half length`, through 0 at 700, .30 at 850, .86 at 1250, 1 at 1420. Flight 190 to 520 ms before it. Start on the white line, 0.15 to 1.6 m further out; a curve that rises 7 to 55 cm above the goal.
- Upside down in the floor at a fifth. Bloom takes them, the lens does not move.
- Pressing the switch again at any time: finished picture at once. Back, 1200 ms: the lines run in again and let go of a little dust. Another colour: 300 sparks run along the lines, 240 ms.
- Reduced effects: no particles, one change of picture.

**The same dust elsewhere, small:** a hard hit (you break and come together again), the hook in the wall, the last 0.4 s of the white, where it turns into the rain of Tokyo.

**Right when:** covered with a hand, the switch still works without the particles; with them, somebody says "again".
