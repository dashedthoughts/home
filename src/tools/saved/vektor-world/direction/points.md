# The switch

**Decided by the owner, Thursday 11:15.** Two versions were shown. The one where the car breaks into points is **out**. "I like the older one far better", with the six pictures of it: "was way better", and "particle effects is something that you can just put in there". So: **the older version, picture for picture, and particles only on top.** This page wins over `script.md` 1, `screens.md` 6 and `spec/lobby-music.md` 3 where they differ.

## The pictures that count
`screens/film/` draws every moment (`film(T)`); the film made from it is the thing to hold the game against. Seen from the side, he lies flat on the machine, black helmet, thin lines. The switch is **orange** `#ff8839` as in the owner's picture, always, and stays lit through everything. **No tower in the lobby**, as in his picture; the tower with the leader's colour stays in the race.

| T, ms | Picture (unchanged) | What the light does (settled 14:10 from `../fx/keep.md` and `../fx/audit.md`) |
|---|---|---|
| 0 | knob over in 120; city and panel go dark in four steps of 125 | none |
| 500 to 700 | black; one white line crosses the floor from left to right | its tip is white-hot where it touches the glass, a handful of short falling sparks; the glass on both sides is lit by it |
| 640 to 1010 | the net, a little haze | the haze is lit from below by the line, nowhere else |
| 700 to 1420 | the lines run out from the rider to both wheels | **light rises out of the white line as two thin upright sheets at the rider and parts towards the wheels.** Where a sheet cuts the machine the contact is white-hot; ahead of it a dark thin framework, behind it the finished line |
| 1000 to 1625 | VEKTOR, Colour, Place, START draw themselves | a bright drawing point, no sparks |
| 1340 to 1880 | body and skin close, black | even plates close from the rider outwards; quiet |
| 2000 | everything full, music | light runs out along the seams of the slab, to 12 m in 300 ms, and cools |
| after | rest | very few, very fine motes, seen only where light crosses the haze; never in front of the rider or a word |

The two sheets are new against the owner's picture: **show them first**, as stills, before they are built. If they are not liked, the lines simply run out as in the picture.

## Rules
- The line is the star. At no moment may anything hide a line, the rider or a word. If in doubt, less.
- Colours: the player's light, white only at contacts. Never the colour of the car.

## How it is made
- `field/points.js` (B) shrinks to the handful of sparks and the motes: one draw, motion in the vertex shader, at most 200 and 60, LOW half.
- The sheets, contact line and framework are one clock in the machine's own line and body materials: `|along the machine from the rider| / half length`, through 0 at 700, .30 at 850, .86 at 1250, 1 at 1420. Light on glass: line to point, in the glass shader.
- Pressing the switch again at any time: finished picture at once. Back, 1200 ms: the lines run in again. Another colour: one white-hot front from rear wheel to front, 240 ms, the new colour behind it.
- Reduced effects: no sheets, sparks or motes, one change of picture.

**Elsewhere:** a hard hit (even plates with lit seams, then cubes of black glass; one in ten hangs) and the wall's birth follow `keep.md` and `audit.md`. The white at the end turns into real rain.

**Right when:** it still works without any of the added light; with it, somebody says "again".
