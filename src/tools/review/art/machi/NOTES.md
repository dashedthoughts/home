# MACHI, art notes (newest on top)

READY 9e71305 step 4: signs, lamps, train and cherry crowns are in, Low is level with the old game in dry weather, Balanced lighter in the street (`machi-frame-4.webp` is new)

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

Software renderer, old game and new in turn. Milliseconds are the middle of 21 pictures on Low and 9 on Balanced, one number a run. They compare the builds; no phone and no real card has been tried.

| | Old ms | New ms | Draws, old and new | Thousand triangles, old and new |
|---|---|---|---|---|
| Low, 390x844, in the street | 77, 77, 74, 73 | 91, 82, 74, 72 | 39, 48 | 58, 109 to 132 |
| Low, from above | 97, 116, 102, 112 | 115, 116, 106, 101 | 80, 89 | 109, 146 |
| Low, night rain | 77, 73, 76, 78 | 108, 87, 79, 81 | 40, 49 | 58, 110 to 135 |
| Balanced, 1000x600, in the street | 159, 163, 153 | 260, 239, 246 | 104, 103 | 141, 233 |
| Balanced, from above | 225, 219, 224 | 377, 317, 320 | 238, 266 | 329, 433 |
| Balanced, night rain | 157, 184, 161 | 333, 278, 372 | 106, 184 | 143, 466 |

Step 3, before the objects came in (one run): Low 71, 103, 78 ms with 102, 125, 93 thousand triangles; Balanced 296, 319, 289 ms with 403, 409, 452 thousand.

- Touch screens start on Low. Other screens start on Balanced, and the game steps down to Low by itself when pictures come late.
- Low: the sky at half size, one look at the shadow map, light meshes for small figures, no line on far people, three strangers at most in place of six, 500 streaks of rain in place of 700, 0.41 million points at most in place of 0.5.
- Balanced: the pond and canal mirror is painted only when some water can be seen; it used to be painted always. Noise comes from a sheet on every quality.

## The objects from the places worker (merged from fc30b20)

- Signs, lamps and train are in as they came.
- The new crown is used for cherry trees only. On ivy, hedges and planters it hung as black lumps over the opening view, so green leaves keep their sprays. Two lines do this: `KINDS` in `render/crown.js` and `HOOK.hide` in `render/objects.js`. Please keep both when the new crown replaces the file.

## Known and open

- Night rain on Low is a little slower than before, about 5 to 15%.
- Balanced costs about 1.5 times the old one in dry weather and close to twice in rain, where the street is painted a second time for the mirror.
- Cherry crowns look like separate balls from close by; the new crown is on its way.
- The riders in the train look like signpost figures from close by.
- Next: portraits that blink and talk, the cat's walk seen close.
