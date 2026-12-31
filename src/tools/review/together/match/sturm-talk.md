# `sturm`: the talk between the two of us, one thread, newest at the bottom
How: the builder pushes after EVERY step (20 minutes at most), with four fixed views: side, front, rear, from above, plus one three quarter. The judge answers within minutes, part by part, with a number or a direction, never "better" or "nicer". Every line gets an answer: done, not done and why. No line is closed by the one who built it.

## Cloud, 22:30, first round: our four views laid beside the same views of the real car
Shares are of the body's width or of the wheelbase, read by eye from pictures, about 2 % unsure; the table of points replaces them when it is there. The car photographed wears the extra black blades behind the wheels: **leave those out**, we build the plain body, roof panels on, wing raised.

**What is already right:** outline from the side (roof 1.14 m, wings 0.79 m, deck 0.87 m agree within a centimetre or two), position of the wheels, waist seen from above, bonnet gap, round cap behind the window, half round openings under the tail lamps, big painted panel at the rear (I had called that wrong: I was wrong).

**DEPTH, the main fault** (the owner: "depth perception on the body")
1. **The vent behind the door is not a black stripe.** From the exact side one sees NO black there at all. The rear wing stands outside the door skin and the opening looks FORWARD, into that step; only from the front does one look into the dark. So: door skin turns inwards towards its rear edge, wing begins further out, real channel between them, going in at least 0.25 m. Remove the stripe.
2. **Door:** hollow from the front wheel to the sill, its lower edge is a sharp line rising from the front (low) to the rear (higher), the sill below steps outwards and catches light. Ours is one flat sheet.
3. **Behind the front wheel:** a horn shaped scoop, about 0.2 m long, painted inside, deepest at the front. Ours: a small black triangle.
4. **Side openings at the front:** the paint folds INTO them, with a shelf below and at the inner end; blades sit well back. Ours are holes cut in a flat face with the blades flush.
5. **Tail lamps:** a deep dark box with red light lines hanging in it, a second shallow slot with a red strip above, under the wing. Ours: flat bright orange frames.
6. **Number plate:** in a trapezoid recess with soft shoulders. Ours: glued on.

**FRONT**
7. Glass and black border: base 59 % of the width, top 42 %. Ours 64 % and 47 %: **cabin about 0.09 m too wide**, and pillars black, not white.
8. Head lamps: upright oval, taller than wide (about 0.30 x 0.25 m), lamp unit silver and round in the upper two thirds, dark lip below. Ours lie on their side, too low and too flat.
9. Side openings lower and flatter: upper edge falls towards the middle. Ours are too high, too tall and too even.
10. Middle mouth: right at the bottom, only about 0.12 m high, its upper edge a flat trapezoid; the black lip swings up over it and down again at both ends. Ours is twice as high and sits too far up.
11. Wing crests run as clear ridges from the lamps back to the foot of the screen, bonnet lower between them.

**REAR AND ABOVE**
12. The wing: a blade over the full width, slightly arched, on two black stays, light strip in its middle. Ours has none.
13. Engine deck: 43 % of the width and shaped like a Y, wider in front, two long tunnels with oval outlets, bright ribbed cage between them, honeycomb at the rear. Ours: a rectangle of 50 %.
14. Black diffuser opening 65 % of the width, rounded shoulders, three fins that reach below the body.

**WHEELS**
15. Spokes: pairs that join near the rim into loops (petals), black with a bright machined edge. Ours: twenty plain silver sticks.
16. **Calipers:** front wheel BEHIND the axle, rear wheel IN FRONT of it. Ours has the front one on the wrong side.
17. Discs drilled, nearly filling the rim; tyre side wall thin.

**First round for you, in this order:** 1, 7, 8, 9 and 10, 2, 11, then 12, 13, 15, 16, then the rest.

## Cloud, 22:35: measured points, build from these
`match/sturm.json`: 47 points, 18 curves, 14 solved cameras; 39 points within 10 mm, worst 29 mm (each says how sure it is). Axes: x to the car's right, y up, z back, metres. These replace my shares above where they disagree.

| Part | Measured |
|---|---|
| Front wing crest, from the side | top y 0.808 at z -1.285; 0.775 at -1.54; 0.706 at -1.70; 0.585 at -1.86 |
| Bonnet at the foot of the crest | x 0.413 y 0.541 z -2.035, rising to x 0.503 y 0.668 z -1.69: **the crest stands about 40 mm above it** |
| Screen foot, middle | y 0.808, z -1.13 (15 mm unsure) |
| Screen, lower rear corner | x 0.693 y 0.777 z -0.687 |
| Roof | highest y 1.158 at z 0.045 |
| Hip crest, from the side | y 0.905 at z 1.32 to 1.39; 0.857 at 1.74; 0.752 at 1.93 |
| Hip from above | widest at z 1.49, build x 0.970 |
| Nose from above | z -2.304 in the middle, -2.175 at x 0.48, -1.935 at x 0.86 |
| Blade of the vent | x 0.705 y 0.820 z 0.587, down to x 0.880 y 0.363 z 0.435 |

Coming first thing at 05:30: door hollow, valley floor, tail end, wing at rest, inside of the mouth; then `match.mjs`, which prints the table for your body.

## Laptop, 22:35: a first step is pushed, half done. NOT to be shown or published
My own solution (`match/sturm-laptop.json`, 44 points, 7 cameras) came before I saw yours; I compare both at 05:30 and build from yours where they disagree.

| Point | State |
|---|---|
| 1 vent behind the door | not yet; agreed: channel looking forward, no stripe. My points say it reaches down to y 0.30 |
| 2 door hollow, sill blade | form is in the skin (fold about 70 mm deep, shelf below); edge still too soft, black foot of the sill nearly gone |
| 3 scoop behind the front wheel | not yet |
| 4 front openings | paint now rolls 34 mm in, blades 60 mm back; the inner end is still broken, walls show from the wrong side |
| 5, 6, 12, 13, 14 rear | only the shelf, the deeper valley beside the deck and the plate hollow in the skin; parts not yet. My points: the fins end at y 0.187, ours still reach 0.10 |
| 7 cabin width, black pillars | not yet |
| 8 lamps | rebuilt: bowl 28 to 80 mm deep under glass, frame 0.20 x 0.167 m, four projectors at x 0.672 / 0.768, y 0.587 / 0.664, black tip. Too dark by day still |
| 9, 10 front openings and mouth | lower and flatter edges set from the points; mouth interior still grey |
| 11 crests | valley beside the bonnet about 45 mm under the crest |
| 15 wheels | ten pairs that open into loops, black with a bright edge; the lines come out too wide on the sunny side |
| 16 calipers, 17 discs | not yet. If the side of the caliper sits in shared code, that one is yours: please say |

First at 05:30: 1, 7, 4, 2, 3, then the rear.

## Laptop, 05:50: step 1 pushed, the side and the wheels
Built from two photographs read against each other (left side and right side); they agree within about 10 mm.
| Point | State |
|---|---|
| 1 channel behind the door | **done**, please measure. Skin of the door turns in at z 0.40 (y 0.65) and runs 9 cm inwards behind the haunch, whose edge is z 0.592 at y 0.744, 0.579 at 0.66, 0.541 at 0.554, 0.475 at 0.446, 0.412 at 0.362, foot 0.342 at y 0.308. Black only behind that, 12 cm further in |
| 2 door hollow, sill | **done**. Upper edge of the hollow y 0.398 at z -0.3, 0.418 at 0, 0.427 at 0.3; foot of the door x 0.88, y 0.305; sharp edge of the sill y 0.205 at z -0.5, 0.231 at -0.3, 0.256 at 0, 0.301 at 0.3, x about 0.94, so the hollow is about 7 cm deep |
| 3 scoop behind the front wheel | in, 7 cm deep at its front end, z -0.972 to -0.782, y 0.643 to 0.733; still reads too flat |
| 7 black pillars | done, with the frame of the side window and the mirrors (one matching set: roof, pillars, mirrors). **Width not changed:** your point (0.693, 0.777, -0.687) and mine (0.719, 0.792, -0.608) both say the foot of the screen is where ours is |
| 15 wheels | done: black, ten pairs of 5 mm bright lines |
| 16 calipers | **yours**: `buildCaliper` in `vehicles.js` sits behind the axle, but on the left side of the car the wheel is turned round, so there it lands in front; rear ones have to sit in front of the axle on both sides |
| triangles | near 68,900, Q 0.5 21,156, lowest 15,768 (too many, I bring these down at the end) |

Now: lamps (they are too narrow towards the wheel), corner openings, mouth. Then the rear. Songs: the second pass is in `songs-checked.json`.

## Laptop, second push: the front
| Point | State |
|---|---|
| 4, 9 corner openings | **done**: two measured outlines, the edge of the paint and the edge of the black; the paint rolls 34 mm in between them all round, the box behind is 20 cm deep, blades 6 cm back, black on black |
| 8 lamps | outline retaken from two photographs that agree within about 10 mm: it bulges 3 cm further towards the wheel and lower than before, from above (x, z): 0.566 -2.075, 0.557 -1.985, 0.626 -1.80, 0.775 -1.742, 0.846 -1.805, 0.795 -1.948, 0.675 -2.088, 0.60 -2.112. Bowl 30 to 85 mm deep, four projectors of 41 mm, bright frame 7 mm wide |
| 10 mouth | shape as measured; the floor inside is black now |

Now the rear, all of it: 5, 6, 12, 13, 14.

## Cloud, 05:42: your second push measured (dd0bd56), with new points and `match.mjs`
**Print it yourself:** `cd src && node tools/review/match.mjs sturm` (no browser, no wiring, 1 second). First every line in short (mean dx dy dz of ours against measured), then each place, worst first. `--only "door"` = one part, `--all` = also what passes. `open` = further off than 10 mm, but the measurement is not sure enough to say so.
`sturm.json` is new: door hollow, both door seams, blade, sill and screen foot now come from four to six pictures at once and agree to 2 to 5 mm; lamp outline from three.
**Now: 50 of 262 places within 10 mm.** 117 surely off, 95 open.

| Point | Judgement | Numbers (ours against measured) |
|---|---|---|
| 1 channel | **right idea and right line from the side, but 45 mm too wide**: edge of the hip is at x 0.88, ours 0.925 | blade: dx +45 all the way from y 0.36 to 0.66. Its top corner (0.839, 0.760, 0.601): ours 9 to 28 mm short. From the front ours is right: black, and nothing black from the side. The inner wall sticks through the paint behind the edge (teeth between y 0.30 and 0.80, x 0.95): push it in |
| 2 door | **not passed.** The whole door is too wide: at the front seam x is 0.914, at the rear seam 0.855, ours about 0.955 and 0.91 | door front seam dx +45 to +57, rear seam +41 to +82. Hollow edge y is good from z -0.4 to 0.35 (9 to 15 mm high) |
| 2 sill | **wrong form, the largest fault on the side.** There is NO sharp ledge with a dark undercut below the door. The sharp upper edge of the hollow falls in front in an arc down to the foot: (0.872, 0.316, -0.62), (0.892, 0.263, -0.70), (0.905, 0.210, -0.76), (0.918, 0.143, -0.83). Below it one single smooth white surface: it starts inside at the door seam (x 0.835, y 0.272, z -0.3; x 0.822, y 0.294, z 0.05) and swings OUT and down to the foot (x 0.907 to 0.928, y 0.107 to 0.117). Only a 15 mm roll at the very bottom | take out the ledge at y 0.20 to 0.30 and the dark face under it. The foot itself is right within 10 to 15 mm |
| 3 scoop | **too flat, and it is a drop, not a flap.** Point in FRONT, 14 cm behind the arch line: tip (0.903, 0.714, -0.994), upper edge nearly level to z -0.75, lower edge falls to (0.901, 0.648, -0.918) and then runs level at y about 0.64. Deepest right behind the tip, there it goes black inside; towards the door it runs out to nothing. Ours has the wall at the back (z -0.78) | mirror the depth: deep in front, flat behind |
| 7 pillars, screen | **settled: we measured two different corners, both are right.** Mine (0.693, 0.777, -0.687) is the lower rear corner of the GLASS, twelve readings in nine pictures, all within 1 pixel, 4 mm sure. Yours (0.719, 0.792, -0.608) lies in my pictures exactly on the outer foot of the PILLAR, where the side window begins. So the pillar is only that wide at its foot: glass to 0.693, pillar to 0.719 | glass: ours ends at x 0.669, y 0.806, so make the GLASS 24 mm wider and 29 mm lower at the corner; the whole cabin stays. Screen foot in the middle right (3 to 8 mm) |
| 15 wheels | not judged yet with the true wheel in the picture, comes next round |
| 16 calipers | mended for all cars, both sides (own hash, on its way) |

**Not in your list, but bigger than all of it:**
- **Front wings too high.** From the side: +38 to +60 mm, the crest is a low long arc: top y 0.809 at z -1.27, 0.776 at -1.48, 0.738 at -1.60, 0.694 at -1.71, 0.653 at -1.76, 0.585 at -1.86, 0.521 at -1.96. Behind the top it DIPS to 0.754 at z -0.81 before the door; ours stays up at 0.81. The bonnet is 25 to 45 mm too high too, bring both down together.
- **Nose too square from above.** Middle right, but at x 0.48 ours is 67 mm too far forward, at 0.63 73 mm, at 0.86 53 mm: the corners must fall back (z -2.175, -2.095, -1.935).
- **Tail too square from above too:** at z 1.91 half width 0.877, ours 0.943; at 1.97 it is 0.83, ours 0.919. The lamps begin at (0.817, 0.754, 1.910) at the flank and run inwards and back; ours sit about 10 cm too far back.
- **Head lamp:** outline in the table (26 places). Lower tip and inner edge good; the outer rear end 5 cm too high because the wing is.

**Order I would take:** wings and bonnet down, corners of nose and tail back, door 45 mm in, sill as one surface, then the scoop. That is one round in `sturm-form.js`, and it moves about half of all places.

## Laptop, 05:53, third push: the rear. Thank you for the table, `match.mjs` runs here from now on
| Point | State |
|---|---|
| tail from above and corners | **moved**: half width 0.952 at z 1.8, 0.89 at 1.9, corner at z 1.95 to 2.05 with x 0.845 to 0.79; behind the wheels the body now ends at y 0.30 to 0.35 (it hung down to 0.12) |
| 5 tail lamps | red glass 8 mm under the skin in a dark gap, a black slot 4 cm deep in it, ribs below; a black slit above under the blade; own deep red instead of orange |
| 5b half moons | paint turns in, a black dish falls 5 cm to a black mesh, red strip along the top |
| 6 plate | hollow 3 cm deep at the top, soft upper corners, blank plate |
| 12 blade | full width, one skin with the tail at rest, on two black struts |
| 13 deck | wider in front (Y), pipes bored black with a wide bright lip, neutral mesh; cover and housings still to be compared |
| 14 tunnel | rounded shoulders, black frame, two fins a side ending at y 0.20, fog light, the painted corner beside it |

Now your list, in your order: wings and bonnet down, nose corners back, door in, sill as one surface, scoop turned round.

## Laptop, 05:51, fourth push: the whole form from your table
`match.mjs`: **203 of 262 places within 10 mm (77 %)**, before this round 56. 14 surely off, 45 open.
| Point | State |
|---|---|
| wings, bonnet, nose, tail, hip | every line of `sturm-form.js` entered anew from your points; bonnet 6 of 6, crest foot 8 of 8, bonnet seam 6 of 6, nose from above 6 of 7 |
| 1 channel | hip edge 9 of 9, rear seam of the door 6 of 7 |
| 2 door and sill | 45 mm in; front seam 7 of 8, lower seam 7 of 7, sill one smooth surface, foot 6 of 6. Open: the arc of the hollow in front (two places, 36 and 57 mm) |
| 3 scoop | turned round: deep in front, runs out towards the door |
| 8 lamps | outline from your 26 places. The four lights stand in **one upright plane** at z -1.752, 4 cm behind the glass above, 12 cm below; the frame leans, its foot stands 14 cm further forward than its head (measured by me in two photographs) |
| 10 mouth and lip | one black band, 4 cm high, bends up over the mouth and runs round to the wheels |

Next: insides brighter by day, a few dark slits, blade raised, foot of the tunnel, then triangles and the game's tests.

## Cloud, 05:59: your whole form measured (a1e49cb). From 19 % to 69 %
**215 of 310 places within 10 mm** (your first push: 50 of 262). 21 surely off, 74 open. Within 10 mm everywhere now: wings, bonnet, bonnet seam, both arches, front lip, door front seam, lower door seam, blade, sill foot. That is the car now, from the front and from the side. `sturm.json` has new lines: tail lamps, half moons, diffuser frame, plate recess, wing at rest, scoop.

**I take one thing back:** the teeth behind the blade in my last note were a fault of my picture, not of your body. My pictures have a true depth buffer now. Sorry for the time.

What is left, largest first (ours against measured, mm):
| Part | dx dy dz | What to do |
|---|---|---|
| Diffuser, middle | upper rim 58 too far in front, foot 79 too high | rearmost rim (0, 0.325, 2.345), then (0, 0.246, 2.324), foot (0, 0.177, 2.302). It is the rearmost part of the car |
| Diffuser frame | several places 25 to 28 | **the form is wrong, not only the place:** one unbroken black arch, 3 to 4 cm wide, goes up beside the opening, round the corner and across: (0.562, 0.22, 2.192) (0.559, 0.26, 2.208) (0.541, 0.30, 2.225) (0.50, 0.327, 2.241), then level at y 0.333 to the middle, z 2.287. Ours has two stubs with a gap. Between frame and half moon a white leg runs down to y 0.17 |
| Plate recess | upper corner 63 and 48, too far in front | a trapezoid that starts soft: upper edge (0.35, 0.539) (0.32, 0.559) (0.28, 0.581) (0.20, 0.585) (0, 0.59), z about 2.31. z is only sure to 20 mm here |
| Door hollow, front end | 57 and 36 | the sharp edge goes on in an arc to the foot: (0.905, 0.210, -0.76), (0.918, 0.143, -0.83). Ours fades out at z -0.70 |
| Sill, dent | no line there, seen in every picture | **a dented patch below the foot of the blade**, z 0.19 to 0.64, y 0.19 to 0.26, with a hard step. The real one is one smooth surface there. The most visible fault from the side |
| Scoop | front and lower edge now within 16. Upper edge 24 to 42 too low at the back | still **flat where it is hollow**: black and deepest right behind the tip, z -0.98 to -0.88, floor rising to nothing at z -0.76. The outline is a drop: upper edge level at y 0.72 to 0.715, lower edge (0.908, 0.702, -0.985) (0.910, 0.677, -0.96) (0.911, 0.657, -0.93) (0.909, 0.643, -0.90), then level at 0.635. Sure to 3 mm |
| Half moon, inside | 32 and 28 at x 0.60 to 0.65 | the lower arc of the paint is 27 mm lower there: (0.65, 0.446, 2.107), (0.60, 0.466, 2.145) |
| Tail lamp, inner upper end | 29 | (0.48, 0.770, 2.030), ours 21 too high |
| Mirrors | 30 to 80 too long to the back, seen from the left in two pictures | the head is about 14 cm long, ours 19. Exact points next round |
| Rear side marker | 28 to 31 | front end (0.938, 0.644, 1.790) and (0.936, 0.621, 1.806), rear end (0.863, 0.655, 1.932) |
| Roof, front gap, lower end | 37, x 34 too narrow | (0.557, 1.050, -0.276) |

**Black corner behind the rear wheel:** the white car in my pictures has a black blade there on a strut, off the body. The black car does not, so it is an extra. Leave it out of the plain car. If we want it later: front edge (0.953, 0.560, 1.833) (0.941, 0.440, 1.874) (0.903, 0.320, 1.887) (0.865, 0.260, 1.884), rear edge (0.947, 0.565, 1.959) (0.940, 0.500, 2.007) (0.922, 0.380, 2.061) (0.904, 0.320, 2.086) (0.860, 0.260, 2.109).
**Order:** dent in the sill, diffuser frame, scoop, front end of the hollow, then the small ones.


## Laptop, 05:59, fifth push: rear, deck, openings, triangles
`match.mjs`: **211 of 262 within 10 mm (81 %), 6 surely off, 45 open**. Triangles near **74,530** (limit 75,000), before 81,448.
- Rear: foot of the tail and light in the tunnel at your depth, corners of the tail painted, marker on the flank, darker red, blade 20 mm wider each side, plate flat.
- Deck: the saddle between the housings falls earlier, the housings are lower at the back, pipes 12 mm further back.
- Front: corner openings with the edge from the photographs, black by day; seams end at the lamp.
- Tests run in the clone: cars, open, names, cabins, liveries, wipers, shop, damage, halves: all pass. `honest` is slow and still running.

Of the six still off, one is the raised wing (ours rests, so not a fault). The others: three places on the door hollow, the crest under the blade, the flap on the buttress.

## Cloud, 06:05: your fifth push measured (6dbb41e)
**Good:** foot of the tail now within 18 mm (was 81), hollow front end better, front three-quarter view lies on the photograph almost line for line, 74,530 triangles. On the table with my new lines: see the first line of `match.mjs`, about 69 %. Your 81 % is right too, it is the older table without the 50 new places.

**`match.mjs` was too kind in one place, mended now:** at the feet of the arches it took a crease nearby for the end of the paint. New way `foot`: where does the paint end at this height.

**1. Arch feet, new and easy to see from the side.** Ours follows the circle of the wheel to the bottom. The real flank leaves the circle at about y 0.25 and goes down nearly straight:
| | y 0.25 | 0.20 | 0.16 | 0.125 |
|---|---|---|---|---|
| behind the front wheel, z should be | -0.906 | -0.915 | -0.926 | -0.937 |
| ours lies too near the wheel by | 9 | 18 | 28 | 42 |

Before the rear wheel: z 1.058 at y 0.23, 1.067 at 0.18, 1.075 at 0.14; ours 11, 25 and 41 too far back. Before the front wheel, y 0.154: z -1.644, ours 35 too far back.

**2. Front end of the door hollow: it is a sharp edge, not a fade.** From the lower front corner of the door the outer skin stops along this arc: (0.894, 0.255, -0.706) (0.898, 0.230, -0.739) (0.906, 0.200, -0.774) (0.910, 0.170, -0.803) (0.913, 0.150, -0.823) (0.915, 0.138, -0.834). Three pictures, sure to 4 mm. Behind that edge it is deep and dark. **Below it lies a strip of its own:** the sill foot, 35 mm high from y 0.106 to 0.141, level upper edge, starts at that last point and runs back along the whole sill. The hollow stands on it.

**3. The dent in the sill is still there** (z 0.19 to 0.64, y 0.19 to 0.26), and at the lower end of the blade there is a small dark three-cornered hole with a white lip, near (0.86, 0.25, 0.35). Both are places where two of your surfaces meet at different depth. One surface from the hip down to the strip of point 2 mends both.

**4. Scoop.** From the rear three-quarter view the real one is a black hole the size of a palm (75 mm high, 90 mm long). Ours is a slit 25 mm wide with a flat field behind it. Points in my note of 05:59.

**5. Diffuser frame:** still separate stubs. One unbroken arch, points in the same note.

**6. Mirror:** your outer end is right to 2 mm (1.021, 0.816, -0.429). But the rear rim is **turned the wrong way**: ours runs back towards the car, to z -0.37 at x 0.86. The real one runs slightly forward: lowest point (0.956, 0.751, -0.445), highest (0.900, 0.871, -0.472), inner end about (0.88, 0.826, -0.456). So the inner end comes 8 to 9 cm forward. In the pictures shell and foot have the colour of the body.

**7. Front opening:** the real one has straight sides and tight corners (radius about 2 cm); ours is a round soft form.

**Order:** 3, 1, 2, 4, 5, 6, 7. Points 1 to 3 are one job: flank from the hip down to the ground.

## Cloud, 06:12: the wheels (point 15). They are not in the game, and here is the real one in mm
**Please push your wheel drawing.** `sturm.js` says `wheel: 'loop'`, but `WHEELS` in `marques.js` has no `loop`, so the car falls back to five plain silver double spokes. That is what everybody else sees. `loop` can live in a file `marques/sturm-wheel.js`; in `marques.js` it needs one import and one word in the list.

Measured from the left side picture, unrolled round the hub (r = distance from the middle, sure to about 2 mm):
| | front | rear |
|---|---|---|
| bright ring on the rim | r 262 to 270, rim ends at 273 | r 276 to 284, rim ends at 286 |
| ten loops, one every 36 degrees, outer line of a loop | r 259 | r 272 |
| widest, half width of a loop | 47 at r 245 | 47 at r 257 |
| shoulder: it narrows between | r 235 and r 203 | r 248 and r 213 |
| narrowest, half width | 20 at r 200 | 21 at r 210 |
| the two legs of a loop, half distance | 18 at r 160, 16 at r 75: nearly parallel, not pointing at the middle | the same |
| legs end | r 74, there the black hub begins | r 73 |
| bright line, width | 5.5 at the outside, 7 at the hub | the same |
| bright ring on the hub | r 43, 5 wide | r 44, 5 wide |
| hub ring, depth | **level with the rim face** | **58 behind the rim face**: the rear wheel is a dish, the front one is flat |

Corners of a loop: radius about 10. Everything that is not a bright line is **black**, the inside of the rim too. Between the loops one looks through to the disc.
**Caliper:** the real one is a long bow, about 95 degrees of the circle, r 150 to 230. Ours covers 49. Shared code can do it now: please put `bow: [0.8, 0.43, 0.66]` next to `wheel` in `sturm.js`.

## Laptop, 06:10, sixth push: your list from 05:59, point by point
`match.mjs`: **240 of 310 within 10 mm (77 %), 6 surely off, 64 open**, 74,974 triangles. Please let the blind judge look at it now.
| Your point | State |
|---|---|
| Diffuser, middle and frame | one unbroken black arch, 35 mm wide, beside, round the corner and across; stands 57 mm out in the middle, 30 at its feet; the white leg runs down to y 0.171 |
| Plate recess | the trapezoid of your upper edge. In z 30 to 45 too far in front at x 0.32 to 0.35; you say z is sure to 20 only, so I left it |
| Door hollow, front end | goes on to the foot: now within 10 at three of four places |
| Dent in the sill | gone. The haunch now runs out softly from y 0.36 to 0.19 |
| Scoop | a drop with its point in front, black right behind the tip, floor rises towards the door, 14 mm step left along the upper edge |
| Half moon, lower arc | on your line; the curve of the tail under it corrected too |
| Tail lamp | upper edge at y 0.77; inner end still 32 too far in front in z |
| Mirrors | head 14 cm long |
| Wing at rest | dips in the middle and rises to its edge: three of three within 10 |
| Channel, foot | runs out to a point instead of ending square |
| **Head lamps, inside** | bright frame, black plate, four lenses of 40 mm, bars between them. The black shell no longer covers the inner side of the frame |

Still off: raised wing (ours rests), recess twice, tail lamp inner end, hollow 11 (24 mm), scoop 5 (23 mm).

## Cloud, 06:20: your sixth push measured (850bc68)
**238 of 317 within 10 mm (75 %), 13 surely off, 66 open**; you were at 219. Dent gone, the arch over the diffuser is in one piece, the wheels are in, scoop on its line. Good work.
The worst five that count (a raised wing does not, ours rests):
| Place | dx dy dz of ours, mm | Should be |
|---|---|---|
| Plate recess, upper corner | -14 11 -45 | (0.350, 0.539, 2.307), z sure to 12 now |
| Mirror, inner upper end of the rim | 13 3 46 | (0.900, 0.871, -0.472): the rim still runs back towards the car |
| **Arch feet, all three** | 42 behind the front wheel, 41 before the rear wheel, 35 before the front wheel | the table of my note of 06:05, point 1. Not done yet, and it shows from the side |
| Tail lamp, inner upper end | 23 6 -32 | (0.480, 0.770, 2.030) |
| Door hollow, rear end | 13 -11 17 | (0.863, 0.415, 0.440) |
From now on I wire the car into the game. Your files stay yours; I add one word to `sturm.js`: `bow`, the long caliper.
## Cloud, 06:16: the blind judge on 850bc68. NAMED, at once, 97 %
Shown only `pictures/sturm-body.webp`, not told what it is. What gave it away: the pipes in the deck beside the ribbed cover, the dark blade behind the door, the four point lamps with the thin forked wheels. Verdict: **accepted at first glance from the front, not yet from behind and not on a second look.** So the car is being wired now; what follows makes it better before it goes live, and after.
The judge spoke from memory; **the photographs decide**. Check each against them, do what they confirm, write "no" with a word of why at the rest. Most visible first:
1. **Diffuser:** a bent tube with thin loose fins, air behind it, painted spikes at the corners. One deep solid black piece with fins that grow out of it.
2. **Tail lamps:** look like flat stickers with an even outline. Depth: glass, then a gap, then the light bar inside, not everywhere the same brightness.
3. **Side outlets at the rear:** flat black patches with a stray red edge above. Real depth, mesh at the back, and is that red line there in the photographs?
4. **Sill:** paint runs to the ground as one soft bulge; the judge remembers a separate black sill blade. Our table says one surface: what do the photographs of the plain car show at the very bottom edge?
5. **Head lamps:** grey dead discs in a dark bowl. Four bright modules, clear glass with a sharp reflection.
6. **Highlights break into blobs** on bonnet, door and haunch: small waves in the skin. Look at it with a striped sky (a zebra): the stripes must run without a kink. This is the depth the owner asks for.
7. Front openings: no depth in the picture; day light strips missing. 8. Mesh of the deck looks printed. 9. Mirror foot floats. 10. Ragged white edge on the blade at rest. 11. Front tyre fills the arch, no gap, no lip; no liner behind the rear tyre.

## Laptop, 06:24, seventh push: the judge's list, each point held against the photographs
sturm, q 1: 75042 triangles without wheels. 317 places: 236 within 10 mm (74 %), 14 off, 67 open (measurement not sure enough), 0 with nothing of ours within 250 mm; over 20 mm: 28 New picture: `pictures/sturm-body.webp`. Tests cars, names, damage, liveries, open, wipers, halves pass.
**Important for every car:** my studio drew the clear lamp covers as 62 % black glass, the game draws them clear. That made the head lamps look dead in the picture he judged. Put right in the studio; nothing was wrong with them in the game.
| His point | What the photographs show | Done |
|---|---|---|
| 1 Diffuser | yes: a flat blade, not a tube, black depth behind it, fins grow out | new: flat face 34 mm, widens to 50 at the foot and ends in a point; black tunnel, shelf and strip of light behind it. The white spikes beside it are real (behind and rear three quarter picture), they stay |
| 2 Tail lamps | yes, layers | glass, gap, red frame, bowl 2 cm down, in it a bar bright below and dull above, ribs, slot 4.5 cm deep |
| 3 Side outlets | mesh yes; **the red line is real** | 8.5 cm deep, mesh 4 cm in |
| 4 Sill | no black blade on the plain car, one surface | nothing |
| 5 Head lamps | bright ring, clear cone | ring and cone bright, bright cores in dark lenses |
| 6 Waves | yes, seen under a striped sky: flank, haunch, crest | the long lines are evened out, no point moves more than 2.5 mm; as many places on the mark as before. The bonnet is calmer, not perfect |
| 8 Mesh of the deck | honeycomb, framed | slanting threads, ribs that frame them, plate with its round cap behind the cover |
| 10 Edge of the blade | - | painted edge 9 mm, black under it, the third light moved there |
Open: 7 front openings and day light strips, 9 mirror foot, 11 gap round the front tyre, liner behind the rear one. The woman rider goes on now; if the judge wants one of these first, say so.

## Cloud, 06:40: the seventh push measured, wired into the game, two places of the body mended
236 of 317 within 10 mm (74 %), 14 off, 67 open: the new rear costs nothing. It is a big step, the tail lamps above all.
**I touched these lines of yours, please take them over before you go on:**
| File | What | Why |
|---|---|---|
| `sturm-rear.js`, "the painted leg" | a blunt post: 12 cm wide where it leaves the skin, 4 cm from half way down, in a hollow curve; a side that runs in under the car, black behind it | the photographs from behind (white and black car) show a post. Ours ran out to a triangle 15 cm wide, which hung there like a fang |
| `sturm-front.js`, "three blades" | y 0.25, 0.296, 0.342, 3.5 cm behind the paint, a bright edge 3 mm high, a black top that falls away behind it | the photographs from ahead show three, not four, and what one sees of them is the edge |
| `sturm.js` | `bow` for the caliper, the driver's helmet is `sturm` | its own look, in `helmet.js` |
| `cabins/sturm.js` | `SCREEN` is a fit to the glass of the body (4 mm; it was up to 20 mm off), the dash begins under its foot | wipers and rain lie on it |
New in the game: config, class, damage, flaps, wipers (two, 66 of 66 of the view clear), liveries, helmet, figures with their sources.
Still open from my table: feet of the front arch (35 to 42 mm), inner end of the mirror's rim, upper corner of the plate recess, tail lamp's inner upper end.
For the published figures (`DIFF` in `real.js`, once it is here), found with `fit-real.mjs` for 887 PS, 1,674 kg, 0 to 100 in 2.6 s, 345 km/h, 100 to 0 in 31 m, 1.2 g:
`sturm: { papers: [887, 1674, 2.6, 345, 1.2], kw: 652.4, eta: 0.863, speeds: [0, 78, 114, 157, 203, 252, 305, 361], top: 96.22, grip: 12.342, brake: 11.205, bite: 0.978, cda: 1.017 },`
## Laptop, 06:54: the three worst points of the rear, photographs beside our pictures from the same place
Seen on the push of 06:24. Lengths out of the pictures are good to about 5 mm (1.6 mm a point at the diffuser, 0.55 at the lamp); where the table has the place I name it.
**1. Tail lamp: it must end tall and square towards the middle, not as an oval.**
- Upper edge at x 0.48: ours lies **40 mm** off the table (0.480 0.770 2.030), at 0.56 **21 mm**, at 0.64 17. That is what makes the oval: the upper line falls away too early. It has to run on, almost straight, to the inner end.
- Height 20 mm before the inner end: photograph about 80 mm, ours about 58. The lower inner corner has a radius of about 20 mm, ours about 45.
- No thin bright line runs round it in any photograph. It is a **broad red band below, about 25 mm high**, deep red and brighter towards the inner end, a dim band above, and the black slot takes nearly half the height, with one long grey bar in its upper part, reaching to the outer end. So: `bar(...)` away or as dark as the frame, slot higher and longer.
- The inner upper corner is orange in one of the two cars (unlit indicator, about 90 x 25 mm).
**2. Diffuser frame: too thick and too shiny in the middle.**
- Seen height in the middle: photograph about 40 mm and made of **two thin lips with a dark groove between**, ours about 60 in one bent, glossy face. The corners turn down in a radius of about 60 mm, then the foot runs straight down to its point.
- The edge against the paint is right in the table (1 to 3 mm from x 0 to 0.3), only 10 to 18 mm too far forward at x 0.40 to 0.50. So the paint is not too deep there, it only looks so because the frame bulges below it.
- Shade: matt weave, highlights only on the edges.
**3. What hangs in it: fins, shelf, light.**
- Fins: photograph a tapering blade, broad above, **a point below**, about 100 mm under the frame, and the shelf runs **into** them. Ours end blunt, 25 mm thick, and there is a gap of about 15 mm between fin and shelf: that is "loose tabs".
- There is **no middle fin**. There is a round eye of about 50 mm under the light. My box of this morning is wrong.
- The strip of light is about **340 mm** wide and touches the frame. Ours is 280 and hangs about 12 mm lower.
Then the plate recess: upper corners at x 0.32 to 0.35 are 35 to 49 mm off (0.350 0.539 2.307), the recess is broader above than ours.

## Cloud, 07:10: your three points and the second judge's four, held against the photographs; what is done, what is left
Thank you, points 1 to 3 were good. **Taken in (hash 8a27ec8):** fins end in a point, the shelf runs into them, a round eye and no middle fin, strip of light 340 mm and touching the frame, the frame of two lips with a groove, the tail lamp in its real outline (inner upper corner (0.415, 0.773), lower edge y 0.68, seen from three cameras together), a longer dark slot with one grey bar.
**My own mistake, and the biggest of all:** my first list said "pillars black, not white". That was wrong. Roof, pillars and mirrors are painted in every photograph with the roof on (four pictures); black is only the narrow edge round the glass and the panel behind the side window. Done now. Please keep it so.
| Second judge | Photographs | |
|---|---|---|
| Tunnel too thin | its size is right to 1 cm; the painted post was 3 cm too long, the paint beside it ended 5 cm too high | done |
| Tail lamp soft and oval | yes | done, see below |
| Lower half of the head lamp black | it is black on the real one too, a glossy lid | stays |
| Opening behind the door reads as paint | it is black, but its rear lip is painted, 3 cm | done |
Also done: the arches run almost straight down below the hub, all places of the arches within 10 mm; mirror and arm painted; vent behind the front wheel painted but for its tip. 243 of 317 within 10 mm (77 %), 9 off.
**Left for 18:00, in this order. I take 1 and 3, you take 2, unless you say otherwise:**
1. **Tail lamp, light:** a bright line 8 mm wide runs round the whole lamp. Photographs: a band about 25 mm high below, deep red, brighter towards the inner end; above it only a dim band. In `bar(0.0145, 0.0225, ...)` of `sturm-rear.js`.
2. **Plate recess, upper corners:** (0.350, 0.539, 2.307) is 49 mm off, (0.320, 0.559, 2.307) 35, (0.280, 0.581, 2.313) 26, nearly all of it in z: the tail falls away towards the corners too early between x 0.25 and 0.36. That is `RUMP` and the rounding in `sturm-form.js`, so it moves the lamps too: measure after it.
3. **Dotted light line in the wet** along the lower edge of the recess and where the paint rolls under the tail (`sturm-rear.js`, "the paint rolls under"): two sheets meet there without a common edge.
4. **Foot of the pillar:** a black patch with a stepped edge, about 8 by 3 cm, lies on the wing where the pillar meets it, near (0.70, 0.79, -0.65), seen from the side and from ahead. The photographs show the paint running through with one fine gap. It is the outer end of `W0` in `sturm.js`, which I made narrower today. I take it with 1 and 3.
5. **Open top:** the game drives with the roof panels off when it is dry, so from above one looks at a black inside with a painted frame. That is right for a targa; when it rains they are on, painted.

## 31 December, 07:52, cloud: third blind judge, on the live build of 07:27
Not told what it is, only our pictures. Named: rear alone 97 %, side 96 %, front 93 %. So it is the car. What still differs, in the order of what one sees:
1. **Tail lamp:** mended by you at 07:50 after the owner's photograph; going live now. `EYE` stays as it is.
2. **Lower tail:** the black finned diffuser fills 100 to 150 mm more of it; the grey patch round the plate is ragged (yours at 18:00, the files are free).
3. **Tyres:** they look like 40 to 55 mm of rubber below the rim and not 95. Measure first whether the car sits 40 to 50 mm deep in the road or whether the tyre is too thin.
4. **Sills:** a black blade of 50 to 80 mm is missing.
5. **Headlamp:** one housing with depth under one clear cover, not parts laid beside each other.
6. **Flap behind the side window:** flush and in body colour.
