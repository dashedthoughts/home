# MACHI, art notes (newest on top)

READY 97e7694 step 8: the corner store has a painted front, shelves, cold drinks, a till and magazines; the light on the ramen counter is a paper lamp; people sit, doze and hold the strap in the train (`machi-frame-5.webp`)

READY a71c975 step 7: the objects at 0ff6c07 are in: signs, lamps, train by day and night, gate, stone lanterns, the new trees with their close round; the corner store's green and purple sign is old acrylic now

READY a71c975 step 6: night rain on Low is within about 6% of the old game

READY a71c975 step 5: Balanced at 1.14 times the old cost in the street, 1.16 from above, 1.29 in night rain; every screen without a strong card begins on Low and steps up by itself (`machi-frame-4.webp` is new)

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

Software renderer, old game and new in turn on a quiet machine. Milliseconds are the mean without the quickest and the two slowest, one number a run. They compare the builds; no phone and no real card has been tried.

| | Old ms | New ms | Thousand triangles, old and new |
|---|---|---|---|
| Low, 390x844, in the street | 73, 70 | 72, 69 | 57, 99 to 115 |
| Low, from above | 107, 99 | 94, 93 | 108, 127 |
| Low, night rain | 74, 72 | 78, 77 | 57, 100 to 117 |
| Balanced, 1440x900, in the street | 192, 194 | 220, 220 | 138, 217 to 234 |
| Balanced, from above | 259, 263 | 306, 300 | 329, 232 to 390 |
| Balanced, night rain | 198, 192 | 252, 253 | 138, 213 to 220 without the mirror's turn |

What made Balanced lighter:

- The shafts of sun were 12 looks for every point; now they are painted once at an eighth of the size. This was the largest single cost.
- The mirror in water and wet streets is painted every second picture, at a third of the size, without lines and shadows of people. A jump of the view paints it at once.
- The line round a person no longer works out light it does not use. The sky is painted once on a sheet. Blocks take the short way through the paint, as on Low.
- 0.72 million points at most in place of 0.85. On a window of a million points or more the picture is about 8% less sharp each way.

How the quality is chosen on auto:

- Touch screens stay on Low. A strong card starts on Balanced with extra points, as before. Any other screen begins on Low. After four seconds in a row under 17.6 ms the shaders of Balanced are read in the background and the game changes over, once. If that is too slow it goes back to Low and stays there.

## The objects from the places worker (merged from 0ff6c07)

- Green leaves with a trunk are a drawn tree. Green leaves without one (ivy, hedges, planters) keep their sprays: as clumps they hung as black lumps over the opening view. The rule is in `treeHidden` and one `continue` in `analyse()` of `render/crown.js`. Please keep both.
- Trees are drawn anew when the quality changes.

## The corner store, step 8

- `render/store.js`: one painted sheet of 1024 by 1024, one mesh of about 30 triangles, one draw. It stands just in front of the blocks. A piece whose blocks are changed is not drawn. The front goes dark while the shop sleeps.
- Against step 7 on Balanced, three runs each in turn: street 231 and 225 ms, from above 311 and 308, night rain 259 and 262. With the store filling the picture it adds about 15 ms to 218.
- A light panel that stands alone on dark wood is drawn as a paper lamp, also when a player puts it there.

## Known and open

- Night rain on Balanced is still about 1.3 times the old cost.
- Next: portraits that blink and talk, the cat's walk seen close.

READY, the people close up (25 December): grown faces have larger eyes with a drawn upper lid, a light at the foot of the iris, a small nose, a two tone mouth and a finer chin; men have swept hair in place of spikes; the light on the hair is one clean cut band; the towel sits over the hair; a lifted arm no longer stands the shoulder up. The children (Yui, Haru, the small passer-by) are left exactly as they were: the wish for good looks is for the grown-ups only.

READY, second pass on the grown-ups: eyes with a colour of their own and depth, a second fine light in the hair, a little longer in proportion, trim on collars and hems, bows for Aoi and Emi, a tie pin for the man in the suit, and jacket hems that no longer look torn. The children again as they were.

READY, the portraits drawn again by hand (25 December): `render/people.js` holds the eight grown-ups, each with their own skull, angle, light and mood, on the pen in `render/pen.js`. Eyes near half the skull, necks from behind the jaw, shoulders 1.7 to 1.9 heads for women and 2.1 to 2.4 for men, less for the old. Yui and Haru keep their old portraits on purpose.
