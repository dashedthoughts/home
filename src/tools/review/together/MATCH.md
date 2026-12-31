# Matching a car to photographs, to the centimetre

The rule for every new car from now on (30 Dec 2026, second version). The first `sturm` had every published measurement right and still did not look like the car, because it was only ever laid over an outline. An outline says nothing about a crest, a valley or a hollow. So a form is judged from the photographer's own place, and every part is measured before it is built.

**Pass mark:** 95 % of the points in the table within 10 mm of the real car, place and size, none over 20. Curves between the points (outline, feature lines, highlights) within 10 mm. Where the photographs cannot say it that exactly, the table says so. No invented certainty: a point whose own uncertainty is over 10 mm is neither passed nor failed, it is marked open, and more or better pictures are looked for.
**Order:** form first, detail second. No detail on a wrong form.

# Part one: the form

## 1. Pictures, 15 to 25 and more
Side, front, rear, three quarter front and rear, from above, and close-ups of every part in part two. Public pages that open normally; a page that refuses is left alone. For looking only: never in the repo, nor any names.
Best are long lenses, plain ground, straight wheels, one and the same car all round (sale catalogues are good). Note the body version of each (roof on or off, wing up or down, extra aero parts) and never mix versions in one point.

## 2. Say in words what makes the car itself
Eight to ten sentences before any number: what is higher than what, what is hollow, what is black, what is painted, where it is widest. This is the order of work. The first three decide whether anybody recognises it.

## 3. The anchors: what is known for certain
Length, width without mirrors, height, wheelbase, both tracks, tyre and rim sizes; if published also overhangs, ground clearance, width with mirrors. Two sources each. On cars with European plates the plate, 520 x 110 mm, is a scale of its own. Tyre radius under load is a few millimetres less than the sum on paper.

## 4. All cameras together
One solution over all pictures and all points at once (bundle adjustment), not one picture after the other.
- **Points, 30 to 50:** wheel centres, rims, lamp corners, places where two gaps cross, ends of vents and blades, mirror tips, corners of the glass, corners of the mouth, wing ends, plate corners. Sharp, on the body, the same thing from every side. The edge of a round form (outline against the sky) is NOT a point: it wanders with the camera.
- **Mirrored:** left and right are one point with x turned round. This doubles the views and holds the middle line.
- **Unknown:** seven numbers for each camera (place, direction, roll, focal length), one for lens distortion where the picture is wide, three for each point. Known: the anchors, held fast.
- **Read** on enlarged crops with a grid, never off the whole picture. Write down for every reading how sure it is (1, 2 or 4 pixels); that is its weight.
- Robust least squares, first the wheels alone from several starting places, then everything. Then look at the worst readings: a point far off was read wrongly or is another point. Read it again; do not drop it only because it disturbs.
- **Every point needs three pictures.** Its uncertainty comes out of the solution (covariance), and is checked by leaving one picture out: if the point moves more than its uncertainty says, the uncertainty is too small.
- Good when the rest is under 0.15 % of the picture's width.

## 5. The curves between the points
With solved cameras: trace the line in two or more pictures, and find the space curve that fits them all. For a crest or an outline against the ground, where the camera sees only the edge of a round form, compare outline with outline instead: render ours from that camera and measure the distance along the edge.

## 6. Build the skin from its lines
- A line of the cage for every line of the car: crest, inner foot of the crest, valley, middle; belt, hollow, sill. Close together gives an edge, far apart gives softness.
- Few stations, only where the form changes. More points mean dents.
- Openings are sawn in afterwards, along measured lines. What is black on the real car is black here, never paint.

## 7. Measure ours against it
Render from exactly the solved camera at the picture's size: beside it, over it at half strength, and our lines drawn on the photograph. Pixels times distance through focal length gives millimetres.
The table, kept beside the car's pictures: `point | measured x y z | ours x y z | difference | uncertainty | passed, failed or open`. The worst line is the next job.

## 8. The surface alone
Grey clay under a soft light, then zebra (bands by the direction of the reflection). Bands run through without kinks or eyes, and swing where the photograph's highlights swing. A dent that shows only in the zebra shows in the game at night. Judge colour in the paint of the photographs.

## 9. Depth
The owner: "depth perception on the body of the vehicles". Nothing that is hollow on the real car is drawn on: no black stripe for a vent, no dark patch for an opening.
- Every opening has walls, a floor, a rounded lip where the paint turns in, and goes in as far as one could see from any camera of the game (0.15 to 0.4 m).
- Every step between two skins (door and wing, sill, lamp and body, deck and wing) is a step in the form, measured like any other point: how far out, how far in.
- Gaps are grooves of true width with a small rounded edge that catches a line of light, not lines of colour.
- Glass lies in front of what is behind it: lamp units, cabin, engine, each at its measured depth.
- Hollows darken inside (baked shade in the corners, soft shadow under edges), so that they read at night too.
- **Test:** three quarter view moved by 10 degrees: inside the openings things must shift against the edge. A flat black area fails.

## 10. How exact is exact
- Published sizes: to the millimetre. Points from photographs: about 5 to 10 mm, that is what photographs can give; nobody claims more.
- **Inside the model: a tenth of a millimetre.** Parts that meet do meet: no slits, no steps, no two skins in the same place that flicker, left the exact mirror of right, equal spokes equal. A script checks open edges, doubled faces, mirror and flicker, and it must find nothing.

# Part two: the detail

One line per part: `part | close-up | measured (place, size, depth, count) | built | looked at beside the photograph`. A part without a photograph is not guessed; it says so. The parts:

| Group | What has to be right |
|---|---|
| Head lamps | housing outline, number, size and place of the light sources, daylight signature, how deep behind the glass |
| Tail lamps | outline, lit and unlit look, what is in them, third brake light |
| Intakes | each one: outline, depth, real mesh or blades, how many, which way |
| Gaps | bonnet, doors, tank flap, bumpers, deck: true course and width (mostly 3 to 5 mm) |
| Glass | screen edge and black border, seals, wipers, side glass, rear window |
| Mirrors | shell, stalk, glass, where it stands on the door |
| Handles and flaps | door handle, tank cap |
| Wheels | number and form of the spokes, depth of the dish, centre nut, discs, calipers in colour and place, tyre with a side wall of true height |
| Low down | sill, splitter, underbody edge, ground clearance |
| Wing | blade, stays, how it moves |
| Deck | engine cover, exhausts with an inner pipe |
| Rear low | diffuser and number of fins, fog and reversing light, reflectors, place of the number plate |
| Roof | panels, gaps, aerial |
| Materials | carbon, satin black, gloss black, rubber, bright metal: each different, none simply "black" |

**Pass mark:** close-ups from 1.5 m (head lamp, wheel, flank, deck, tail lamp, mirror) hold beside the photograph. No badge, no lettering.
**Triangles:** near form up to 75,000 without wheels if the detail needs it; the far forms as for the other cars.

# The honest judge
Somebody who has not worked on it and is not told what it should be gets the render alone: which car is this? Then photo and render at the same angle: the ten largest differences. Then the close-ups the same way. Work off the list, and ask a fresh one. Done when the car is named from the render alone and the list holds small things only.

# What cost time before
- Correct sizes with wrong surfaces look less like the car than the other way round.
- Pillars, roof frame and lips in body colour where the real ones are black change the proportions more than 50 mm do.
- Gaps between tyre and arch: people see 15 mm there at once.
