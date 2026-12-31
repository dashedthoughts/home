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
