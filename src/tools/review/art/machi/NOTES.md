# MACHI, art notes (newest on top)

READY 729473a step 3: Low is as quick as the old game in the street and from above, people spread out and walk in pairs, hands and trouser legs no longer come through the cloth (`machi-frame-3.webp` is new)

READY f35cd44 step 2: rain with the lamps mirrored in the street, snow, people who lean on walls and smoke, signs with a frame, wire bicycles (`machi-frame-4.webp`)

READY 1990334 step 1: drawn people, a real cat, painted portraits, and the street in evening light

## Style frames

`machi-frame-1.webp` one figure close (photo mode). `machi-frame-2.webp` the favour card in play. `machi-frame-3.webp` the street in the evening.

1. Idea: a back street from a grown-up animated film, at the hour when the sun comes straight down it and the lamps are just on.
2. People are drawn figures of seven to seven and a half heads, two cel tones and a third in the deep folds, a dark line of changing weight and a rim of sun. Each has a silhouette and a habit: hands on hips, reading, leaning, holding flowers.
3. Bodies, cloth and hair move on twos. The camera stays smooth.
4. The cat walks, sits and leaps with a cat's order of feet.
5. The talk box shows a painted portrait of the same person, drawn in code when it is first needed.
6. Blocks keep their grid, but the grid no longer shows: paint, wear on free edges only, rain marks, tiled roofs that slope, round lanterns, moving cloth, sprays of leaves.
7. The sun throws real shadows. Shade leans to violet, light to straw. Clouds are painted in three tones.
8. Nothing about the rules, favours, controls, story or saves has changed.
9. Cost: no pictures or sounds to download, no new package. The code grows by about 59 KB zipped before minifying.
10. Cost on the card: one more picture of the street from the sun, drawn only when the sun or the street has moved. Far figures use a lighter mesh and no line. Not timed on a real phone.

## Frame times, old and new

Software renderer. Milliseconds a frame, old game then new, two runs each, taken in turn. They compare the two builds; they do not say what a phone will do, and no phone has been tried.

| | Old | New |
|---|---|---|
| Low, phone size, in the street | 66, 71 | 67, 73 |
| Low, phone size, from above | 111, 109 | 114, 106 |
| Low, phone size, night rain | 70, 75 | 84, 84 |
| Balanced, 1000x600, in the street | 161, 166 | 311, 279 |
| Balanced, 1000x600, from above | 235, 206 | 356, 333 |
| Balanced, 1000x600, night rain | 179, 150 | 286, 254 |

- Touch screens start on Low. Other screens start on Balanced, and the game steps down to Low by itself when pictures come late.
- What Low does: noise from one small sheet, one look at the sun's shadow map, the sky at half size and only when the view turns or a quarter of a second has passed, light meshes for small figures and far bicycles, no worn edges past 38 blocks.
- Low also draws fewer points: 0.41 million at most, 0.5 before. Part of the gain comes from that.
- On every quality the nearest piece of street is now painted first, so hidden walls cost less.

## Known and open

- Night rain on Low is still about 15% slower than before.
- Balanced costs about 1.6 times the old one. It has not been made cheaper yet, only High and Balanced have the wet mirror, and it is already half size.
- The leaves' cubes still show under the sprays from close up.
- The train is still built of blocks.
- Next: portraits that blink and talk, the cat's walk seen close.
