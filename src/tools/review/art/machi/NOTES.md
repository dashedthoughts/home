# MACHI, art notes (newest on top)

## Paused, 24 December. Where things stand

**For the lead and the architect: the street is already changed on this branch.** Steps 1 and 2 were finished before the message that split the work was read. They rewrite `core/mesher.js`, the block shader, the sky and the last pass in `render/shaders.js`, and add the sun's shadow map, the wet mirror, rain and snow to `render/engine.js`. New files for the street: `render/leaves.js`, `render/props.js`. Please start the street work from this branch, or expect conflicts in those files. From now on this worker keeps to people, cat, acting and portraits.

- Done: people, cat, portraits, leaning and smoking, evening light, materials, weather. The four test files pass.
- Half done: speed. Compared in a software renderer only, not on a phone.
- Next, people: the patch of shirt through a jacket, portraits that blink and talk, a closer look at the cat's walk.
- Next, street (architect): the train, the cubes under the leaves, a cheaper block shader on low.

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
10. Cost on the card: one more picture of the street from the sun, drawn only when the sun or the street has moved. Far figures use a lighter mesh and no line. Not yet timed on a real phone.

## Frame times, old and new

Software renderer, phone size, low quality, middle of nine or more frames. These compare old with new; they do not say what a phone will do.

- In the street: 87 ms before, 139 ms now.
- From above: 86 ms before, 112 ms now.

Please time it on a real phone before publishing. If it is too slow, first cut the number of passers by, then the sun's shadow map on low.

## Known and open

- The leaves' cubes still show under the sprays from close up.
- The train is still built of blocks.
- Now and then a small patch of shirt shows through a jacket at the hip.
- On low quality there is no mirror in the wet street, because low has no second picture.
