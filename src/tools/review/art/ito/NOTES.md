READY 8129abe eighth and last step: speed, the scarf's gaps, letting go

READY d440f54 seventh step: opening time

READY 52e8aa2 sixth step: storm, late hours and trees (storm-trees.webp)

READY c08638f fifth step: movement (movement.webp: a swing, a wall run, a landing, 12 pictures a second)

READY 94656be fourth step: the courier's face and hair, the title camera closer (head-1to1.webp: 1280x720 left, 390x844 right)

READY 99c3a3a third step, use this one: same pictures, lighter frames (holds the first and second step too)

READY a4c8306 second step: cats, carp and drone redrawn, billboards quieter (on top of the first step)

READY 50b2583 the whole game in the new look: title, all eight deliveries, free roam, the ending, the morning at the stall, phone upright and on its side

# ITO: notes from the art worker (newest on top)

## Ninth step, 25 December: the people

`people.webp`: the courier and everybody met on the way, close and full length.

- The heads were built again: four of them (the courier, young, grown, old) with brow, sockets, nose, cheekbone, jaw and a small round chin, ears flat to the head. Eight heads of hair, each its own cut, made of locks. See `bake/README.md`.
- The face is painted: long eyes under a heavy lid, the lid's shadow on the white, a coloured iris, two lights, calm brows. 1024 for the courier on larger screens, 512 on phones and for everybody else.
- Light on a face leaves one edge. Against the light, the low sun takes the side that is turned to it.
- Three groups, please keep them apart. The kid is a child: exactly as first drawn. Nothing says how old the student and the keeper are: a better drawn head, no colour on the lips, the same build, stance and clothes (so they keep their pale scarves). The courier is a grown-up by design; so are the others.
- The grown-ups have their own necks: a crossed collar, a stand-up collar, a shawl, a roll-neck, a white collar and tie. Hana and the gardener are old, with lines and white hair put up.
- Proportions: `proportions.webp` shows everybody in play with their numbers; `node measure.cjs` measures them again from the skinned points. Unit: the head, chin to the top of the skull, without hair. Grown-ups 7.5 to 7.6 heads tall; men's shoulders 2.1, the old women's 1.74; eyes half way up; the wrist of a hanging arm at the hip. Men (the courier, guard, writer, driver) have a corner to the jaw, a stronger brow and a wider neck. The story never says whether the courier is a man or a woman.
- The student and the keeper are 7.9 heads tall and the kid 6.3, as they always were: their bodies were left alone on purpose.
- Somebody who lands right on top of the person waiting now takes a step back before handing over.
- Opening: the title needs only the courier. Everybody else (`render/folk.js`) is asked for once the title is drawn; an end screen waits for it, 12 s at most. Zipped scripts before the title 451 KB (522 before the people step), the people 185 KB after it.
- The title: standing at ease, one hand on the sling, the other in the pocket, looking out over the city.
- Results: the picture turns back before a tree, and on wide screens the courier stands to the right of the card.
- Low at 390x844: 1.19 times the old game, as before the new heads (software drawing). Not run on a real phone or on Windows.

## Eighth step, 25 December: speed

Software drawing, same number of points, middle of 48 frames in deliveries 1, 2 and 5. "Before" is the build of the fifth step.

| | old game | before | now |
|---|---|---|---|
| Low, 390x844 | 116 ms | 252 ms (2.2) | 138 ms (1.19) |
| Low, 844x390 | 126 ms | 265 ms (2.1) | 136 ms (1.08) |
| Medium, 960x540, slower card | 145 ms | 383 ms (2.65) | 231 ms (1.60) |
| Title ready, three runs | 1.9 to 2.25 s | 3.0 to 3.5 s, measured earlier | 2.0 to 2.2 s |

- Low: its own simple wall shader (no rooms, at most three texture reads), no mirror in the street but a painted sheen, half the far towers, small wall detail only near by, no last smoothing.
- Medium has the simple walls too unless the card is on the list in `big.js`. High always has the rooms. High, and Medium on a listed card, were not timed.
- All: the city's depth is laid down first, so a hidden wall is never painted. The street shader looks at the nearest street only.
- The shadow picture was already drawn once per hour of light, not every frame, so it stays as it is.
- Stepping down by itself (Auto): frames over 21 ms on average (18 on a quick card) for 0.6 s make the drawing smaller, four fifths each way, again every 0.6 s down to 0.55. Still slow: no mirror and no smoothing. Under 17.4 ms for 6 s it climbs back; that wait doubles whenever it proves too soon. Seen here at about 7 frames a second: first step after 1.6 s, smallest size after 3.0 s.
- Windows: no loops and no array looked up by a computed number in the wall shader. Not run on Windows.
- The scarf has a least width toward the eye and keeps its red when thin. Letting go has two more drawings before the turn. In the first picture of `movement.webp` the scarf is too wide: that is the test bench, not the game.
- Where the time went on Low at 390x844, by draw, before this step: walls 139 ms, picture pass with the line 70, street 37, last smoothing 26, courier 17, mirror 11, sky with clouds 9 (each draw timed alone, so the sum is more than a frame).
- Medium chosen on a phone while playing: 125 ms against 113 (1.11), because the simple parts chosen at load stay until the page is loaded again. After a reload it is the real Medium: not timed at phone size, 1.60 at 960x540.
- Lightning seen in play from the street, delivery 8: the sky opens at the end of the street and the ring stays readable.
- Open: no real phone and no Windows machine tried. Shadow edges on long walls still show steps.

## Seventh step, 25 December: opening time

- The shaders were not the wait. A card is slow the first time it paints each kind of surface, and the first picture had all of them. Now it has the sky, the city, the street and the courier. The other kinds follow one a picture, and the clouds drift in last.
- Title ready, three runs, software drawing: 2.2 to 2.4 seconds, against 1.7 to 2.1 in the old version. Before this step it was 3.0 to 3.5.
- Starting a delivery at once brings everything on together: checked, nothing stays hidden.
- Open: a frame in play still costs about twice the old one with software drawing. Not measured on a real phone or on Windows. Shadow edges on long walls still show steps.

## Sixth step, 25 December: storm, late hours, trees

- Lightning: the sky opens behind the towers and they stand dark in front of it. One swell every ten seconds or so, fading over about two seconds, never a flicker. With reduced motion there is no flash, only a faint steady glow.
- The horizon is lighter in the storm and late at night. After dark, one building in five has three storeys lit all the way round.
- Trees are flat pads on branches with sky between, no longer round balls. Street lamps light them from below.
- One frame costs the same as before this step (phone size, software drawing: 358 to 428 ms against 363 to 419).
- Not seen: the flash from inside a street during play. It was looked at from above the roofs.

## Fifth step, 25 December: movement

- The swing follows the angle on the thread, not the speed, so it no longer freezes on the way down and at the top. Six keys: catch, fall, hips through, squeeze, kick out, hang.
- The wall run takes longer, slower strides. Before, the steps came faster than the joints could follow and the legs only shuffled.
- The scarf answers later and slides down the side away from the thread. Of nine stills in the first delivery, two still have it over the back.
- The landing was already right and is unchanged.

## Fourth step, 25 December: the face

- Head resculpted in `bake/courier.mjs`: the jaw narrows to a chin, the neck is slimmer, five pointed locks in front, a few strands in the wind, the head a twentieth smaller.
- The face is drawn twice: once for close up, once for across a roof with fewer and heavier strokes. The size on screen picks between them.
- Light from the west lies on one cheek and on the edge of the hair. The jaw throws a shadow on the neck.
- The title camera stands nearer: at 1280x720 the head was about 45 points wide.
- Everyone else wears the same head, so they changed too. Looked at: the guard, and the regulars at the stall from behind. The rest not close to.

## Third step, 25 December: speed

All measured on a machine without a graphics card, so only the old against the new means anything.
- A frame in play cost about 3 times the old one, on low quality too. Now about 2.1 to 2.7 times (phone size: 320 to 390 ms against 150 to 170).
- Opening: about 2.4 to 2.8 seconds against 1.5 to 1.6. It was 3.1 to 3.7 against 1.7 to 2.1.
- So both are still heavier than the old game, and the rule "no worse than today" is not met on this machine. The game lowers its own resolution when frames run late. Please try one real phone and one Windows machine before calling it done.
- Shaders the title does not need are made while it stands. If someone starts at once they are asked for together, which may cost one short hitch.

## Second step, 25 December

The cats sit like cats, in one line from ear to tail. The carp is a streamer of painted cotton with a hoop for a mouth, scales in rows and a cut tail. The drone is a dark machine with guarded blades that turn. Billboards are quieter. Seen close to in deliveries 4, 5 and 7; those three were not flown to the end by eye, only by the tests.

## First READY step, 25 December

Done since the style frames:
1. The people who wait for you, Hana and her regulars: each on the courier's own sculpted body with their own age, face, clothes and way of standing. They wave, hold the parcel, sit on their stools, stoop.
2. Knots are bows tied in thick cord, rings are a thin line. Sparks are small paper flakes. Sound words are small and one colour.
3. Train with lit cars and people in them, rails, masts and wires, footbridge, shrine with paper doors and lanterns, the stall with a cloth curtain, the airship.
4. Shut windows differ: blinds at their own height, some glass black, some with a lamp far in. Walls in the sun go pale, not white.
5. Panels and buttons are dark glass with thin lines. The lesson card stands lower, though on a wide screen it still crosses the courier's shoes at the bottom of a swing.

Checked: all four tests; pictures of the title, the first two deliveries, the last train, the ending, the morning, 390x844 and 844x390. Reduced motion on low quality ran one delivery without a fault.

Not good enough yet, please read before publishing:
- Opening is slower. On this machine, which has no graphics card and draws in software, it took about 3.1 to 3.7 seconds against 1.7 to 2.1 before. About 0.3 of that is real work before the shaders are handed over; the rest is shaders and first frames, which a real graphics card should do faster, but that is not measured.
- Speed on a real phone and on Windows is not measured. Worth one look on each.
- Triangles: 170 to 250 thousand in the deliveries looked at. The ending, with everyone on the roof, showed about 500 thousand before the train was made lighter; not counted again since.

Next: trees, the shadow on long walls that still shows steps, the late and storm hours, a closer look at movement.

## Style frames, 24 December

`frame-1.webp` the courier on the roof you start from (the title). `frame-2.webp` the first delivery, three and a half seconds in. Both are the game itself, on the middle quality, untouched.

1. One idea of light: the sun is almost gone in the west. It burns the edge of the sky and the tops of the towers; the streets are already in blue shade and light themselves from below.
2. Red belongs to the thread and the scarf. Walls, cars, trees and cloth are held back so nothing else claims it.
3. The courier is a new figure: grown, lean, with a real jacket, hands and shoes, sculpted by our own tool (`bake/`), posed and timed like key drawings, one light and one shade tone with a hard edge.
4. Walls are bays and floors with sills, blinds, vents and stains; behind the glass there is a room with depth. Shops at the foot, stairs and pipes in the alleys, units, ledges, poles and wires.
5. The street is wet: it mirrors what stands on it. Signs light the wall behind them. Cars and walkers are shaped, and are only drawn in full when near.
6. Gone: dots and hatching over everything, colour printed out of register, boiling outlines. The line is thin and in the colour of what it goes round.
7. The first delivery now flies at dusk, toward the light; "Do not drop it" takes the night it had. Nothing else in play, story or saves has changed.
8. Cost, first delivery: 110 to 210 thousand triangles against 260 before, about 60 draw calls against 42. Reflections run at a third of the size. Real phone speed is not measured here: there is no graphics card on this machine.
9. Download: one more file inside the game, `render/courier.json`, 395 KB before compression. Everything else is painted when the game opens. No picture was generated or fetched.
10. Next: the knots and rings, the people who wait for you, the train, the parks, the other hours, then the panels over the picture.
