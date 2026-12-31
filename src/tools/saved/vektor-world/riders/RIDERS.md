> **Thursday 15:47: replaced.** The owner chose the new figure, see `new/` and `STUDY.md`. Below only the joints, the fit to the machine, the binding and the triangle limits still hold; plates, shoulders and helmet do not.

# The riders, settled

Suit and helmet are one figure now, on the game's own joints. Pictures are in `riders/final/`, concept scripts in `final/w/`, typed numbers in `final/rider-numbers.json` (mm, x right, y up, z back). The game was not touched. Study pictures stay private.

## What to hold it against

| Picture in `final/` | Shows |
|---|---|
| 1-bust.png | bust, three quarter |
| 2-beside.png | standing beside VEKTOR |
| 3-tuck-rear.png | lying flat, from 1.35 m |
| 4-grid.png | six riders, lens 45 cm, four sitting up, two lying |
| 5-lobby-side.png | the side view the owner liked, with the new rider |
| 6-back.png | standing, from behind |
| 7-two-sizes.png | lobby and road triangle budgets, top and bottom |

## The lead's corrections, 14:25: they win

1. **The long line on his flank comes back.** In the picture the owner liked, one line runs from shoulder to hip **on the side of the trunk**, in clear steps, seen whole from the side; the new one lies on top of the back and is only a rim there. Bring it 60 to 80 mm down the flank, so that it reads from the side and from behind. The owner about these lines: "looked cool".
2. **Helmet a little lower and further forward** when lying, as far as the cowl allows: in the liked picture there is daylight between shoulder and helmet, in ours the neck is short.
3. **Chest plate flat.** Two flat planes per side and a middle seam, no soft swelling, no highlight arcs.
4. **From behind, standing:** legs a little fuller (thigh +15, calf +10), heels closer to the leg, seat shells without notches.
5. The grid picture (4) is the proof: hold the game against that one first.
6. Times: nothing of this is built by a second lane before 17:30. The table below starts at 17:30; what the calm lane has time for before, it may take.

## Body

- Joints, right side: hip (92, 700, 265), knee (190, 355, 10), ankle (205, 365, 430), shoulder (190, 811, -197), elbow (282, 601, -367). Thigh 440, shin 421, upper arm 289, forearm 266, sole to ankle 85. No bone changes.
- Helmet centre lying: (0, 895, -420), 3 degrees up. That is 18 higher and 20 further forward than today, only for this rider.
- Sitting up at the grid: hands stay on the grips, helmet at (0, 1112, -352), 5 degrees down.
- Top of the back, bare skin, at z -180, -60, 60, 160, 260, 340: 946, 919, 892, 854, 821, 798. The spine scales add about 16. It must always fall.
- Half width behind the shoulder: 176 at y 750, 195 at 700, 250 at 350.
- The chest is 245 deep and the belly is flat.

## Plates

24 outlines, mirrored to 48, plus shoulder cap, knee, elbow, toe and three spine scales. Each plate is typed as an outline and one to eight flat planes. A plane is one place on the body and a height; it takes the skin's own direction there.

- Plate edge 5 to 6 round, seams 6 wide, ribs 14 apart and 2 deep.
- Shoulder: a cap of flat planes, then a gap of 18 with a gloss strip, then the arm shell. The cap follows half of the arm's turn.
- Spine: three satin scales, half width 60, 82, 84, 64 from foot to head.
- Seat: two shells and a keel, one hem at 196 over the hip. The back lines stop at 206.

## Lines

Widths 9, 14, 14, 9 on chest and back, 7 on second lines, one line per limb. They sit 3 deep in a groove. Six patterns, one per colour:

- ICE `#8ff2ff`, RED `#ff1c22`, AMBER `#ffae00`, BLUE `#2250ff`, GREEN `#1aff1a`, ROSE `#ff3dc8`.
- Ice may go 12 to 22 percent towards white in its core. The other five get no white and about 0.65 of ice's strength, or red turns pink.

## Helmet

- Shell 286 wide at most, from +124 to about -119 round its centre. Nine sections and all plates are under `helmet` in the json.
- Glass, matt crown spine, satin ear plate leaning 8 to 3 with an 11 wide gloss slot, faceted chin.
- Lights: temple stroke 4.5, jaw stroke, nape bar, two crown strokes of 3. Two pale strips on the crown, 7 wide.
- 8,342 triangles for the lobby, 2,354 for the road. Both exist: `helmet.npz`, `helmet-road.npz`.

## Materials

| Part | Colour, linear | Roughness | Coat |
|---|---|---|---|
| Knit | .008 .009 .010 | .86 | 0 |
| Satin | .006 .007 .008 | .42 | 0 |
| Plate | .004 .005 .006 | .36 | 0 |
| Matt | .005 .005 .005 | .60 | 0 |
| Gloss inlay | .001 .001 .002 | .16 | 1 |
| Pale metal | .30 .32 .36 | .34 | 0 |
| Glass | #040506 | .05 | 1 |

Black shows only by its edges: a tall narrow light behind each shoulder, a flat one above, little from the front. In the liked picture back, thigh and helmet side have medians of 10, 19 and 12 of 255; mine are 21, 33 and 17. Do not go above mine.

## Triangles

| | Lobby | Road |
|---|---|---|
| Suit | 34,150 | 10,200 |
| Helmet | 8,342 | 2,354 |
| Light lines | 2,300 | 1,300 |
| Total | 44,792 | 13,854 |
| Limit | 45,000 | 14,000 |

What I tested: `lod.py` reduces the solid to both sizes in 28 s.

- **Lobby: it holds**, with small dents at the shoulder and forearm that the normal map has to carry. I did not bake that map.
- **Road: automatic reduction fails.** Close up, plates turn into shards and lines sink into the cloth (7-two-sizes.png, bottom). So the road model is not reduced. Its plates are laid straight from the typed outlines: a raised ring and a flat top per plate, about 1,000 triangles for all 48. The body under them is lofted from the typed slices. That leaves, by arithmetic, about 9,000 for body, hands, boots, cap, knee and spine. It is not drawn yet and is the main risk of the evening.
- The light lines are 7,300 triangles in the concept. Lay them again with one pair of triangles per typed bend and a cut every 25 mm.
- The nearest machine and rider at the grid fill about 40 percent of the picture's width. On the laptop he gets the lobby model.

## Binding to the 25 bones

Order as in `limbs()`: pelvis, waist, chest, neck, head; then left and right thigh, knee, shin, hock, foot, toes, upper, elbow, forearm; then the two hands.

1. Sculpt in the lying pose, because he lies nearly all the time.
2. Weights come from the distances to the body regions, which `ask()` in `solid.py` already gives.
3. A plate belongs to one bone only. Knit between plates shares two, blended over 60. The cap belongs half to the chest and half to the upper arm.
4. Move every vertex back by the inverse of its blended lying matrix into the rest pose. The game's skinning then returns the exact sculpted shape and needs no change.
5. Save as `her-body.js` does: 16 bit positions, 8 bit normals, a slot byte, two bones and a share.

The 1024 normal map is mirrored left to right. The light mask is not, because ROSE is lopsided.

## From 15:00, one builder

Scripts go in `src/tools/blender/vektor-rider/`, results in `src/src/game/render/bikes/`. At most 2 threads and one minute per run. Heavy pictures after 17:30.

| Time | Step | File |
|---|---|---|
| 15:00 | Copy `solid.py`, `suit.py`, `poses.py`, `shape.py`, `build.py`, the numbers; replace the fixed folder paths | tools folder |
| 15:15 | Weights and the way back to the rest pose; prove it with bare cloth: lying shape returns within 0.5 mm | `bind.py` |
| 15:50 | Road body: loft, plates from outlines, lines, road helmet | `road.py` |
| 16:50 | Look at 3-tuck-rear and 4-grid from the game cameras; correct | `look.py` |
| 17:10 | Pack; load only when VEKTOR is chosen | `pack.mjs`, `vektor-body.js` |
| 17:30 | Swap it into `vektor-suit.js`, helmet 18 up and 20 forward in the pose, six colours | `vektor-suit.js`, `vektor.js` |
| 18:10 | Lobby body from `lod.py`, bake the 1024 map | `lobby.py`, `vektor-lobby.js` |
| 19:00 | Materials and lamps in the lobby against 5-lobby-side | lobby code |
| 19:40 | Tests, phone, six at the grid | |

If the road body is not good at 17:10, keep today's body on the road, ship the new helmet and lines on it, and use the lobby body in the lobby.

## What the laptop can take from 18:00

- Bake the normal map from a 1.5 mm solid at 2048, then bring it down to 1024.
- Full size pictures of all six riders.
- Real frame times with six riders at the grid, on the strong card and on the iPhone.

## Checks

- `test/vektor.test.mjs`: soles on the rests, hands on the grips, belly on the spine, arms and legs at most 10 mm inside the machine, helmet clear of the cover. Not run on this rider yet.
- `test/her.test.mjs`: copy its form for the packed file: bones, shares, size.
- `python3 prof.py tuck` in `final/w`: outline and depth in the machine.
- By eye: 5-lobby-side beside `riders/0-owner-likes-this.png`.

## Still open

- My own measurement of the bare skin: thigh 10.7 mm and hand 10.3 mm inside the machine, just over the limit of 10. The trunk is 14.4 at the seat. Take 5 off the inner thigh and the seat, and open the hand by 1.
- From behind: two small notches in the seat shells, and the hip plate shines a little too softly lying down.
- The breast plate still looks slightly rounded.
