# Four objects for MACHI (branch claude/art-places-3d-2, on top of claude/art-machi)

READY lines, newest on top.
READY 648f8ce train: a commuter car with a section, doors, lit glass with riders in silhouette, trucks, roof gear, a cab with lamps (train-1, train-2).
READY 9676ce7 lamps: a warm light block with air under it hangs as a shade on a cord; one standing on something is a paper lamp in a wooden frame (lamps-1).
READY 9676ce7 signs: worn enamel plates and dim lit boxes in quiet colours, one red tube sign a street, light on wall and paving (signs-1-dusk, signs-2-night, signs-3-day).
READY (crown near commit) crown near the eye: within about 12 m small sprays of blossom lie on the masses (more at the rim and on the up and out side), small holes go right through the crown, thin twigs cross the underside, and the underside takes a second lighter tone from the ground and the lamps below (crown-near-sheet: noon, dusk, night; level and from below). 9,424 extra triangles in the first street, none on Low, capped at 14,000. From 25 m nothing changes.
READY 814e9b0 gate and stone lanterns: the shrine gate as turned posts leaning in, black sleeves, a tie beam with wedges, a tablet, two top beams lifting at the ends under a weather cap, a straw rope with folded papers; each stone lantern as a stepped foot, a shaft with a knot, a table, a light in a six post box, a low wide roof and a bud (shrine-train-sheet).
READY 814e9b0 train by day: a second set of cars with dark glass; the lit set shows from dusk (shrine-train-sheet, bottom right).
READY f3d3e7d crown: one tree of three to five big masses with one light side and one shade side for the whole tree, one outline round the whole, a rim torn into tufts and gaps, a bent tapering trunk with limbs (crown-sheet: dusk, noon, night from near and far).

## What is where
- `render/objects.js` ties the objects to the renderer from outside: it wraps `setWorld`, `remesh`, `render`, `_buildEntities`, `_buildSigns`, `_drawSign`, `_signVis` and `dispose` on the prototype.
- Lines in shared files: `engine.js` two lines at the very end (import and `installObjects(Renderer)`); `core/mesher.js` two lines (`HOOK` and its use where a block is skipped). Nothing in shaders or people.
- `render/crown.js`. Leaf blocks stay in the world (rules, saves, picking); their cubes and sprays are no longer meshed. One mesh for all crowns. The sun sees a plain copy on layer 1 for the shadow.
- `render/signs.js`. Painted on canvas when the renderer draws its sign text; the renderer's own text planes are hidden. The plate blocks stay under a tin shell. Which sign is the bright one: the first written in capitals, else the first.
- `render/lamps.js`. Only the block `shoplight`. Ceiling panels of `konbini` stay as they are.
- `render/train.js`. Same three cars, same place and timing; `core/models.js` is no longer used by the renderer for the picture but is still built first (wasteful, harmless).

## Cost (software renderer, 1280x720, Balanced, opening view)
- Crowns: about 62k triangles, one draw call, plus one in the sun's depth picture. Rebuild 38 ms here, only when a leaf block changed.
- Lamps: 53 in the first street, 12k triangles, one draw call. Signs: one or two small draw calls each, two canvases each (at most 1024 on the long side).
- Train: three draw calls as before. No pictures or packages added; about 35 KB of source.
- Not timed on a phone or a real card. Shaders follow the guide's rules but have not run on Windows.

## Still weak
- Crowns can look like popcorn at noon from close by; the trunk under them is still a column of blocks.
- The tube sign reads as lit letters more than as bent glass. Signs high on the big buildings were only seen from far.
- Train windows are as bright by day as by night (the light block's paint has no clock).
- Hanging lamps were looked at only from the side.
- Seen at 1280x720 mostly; phone sizes only through one run at 390x844 without a picture.

Added after the first four objects
- `render/shrine.js`. The gate is found by the box the town generator records and the lanterns by their exact column of five blocks. While whole, their cubes are not meshed and the drawn thing stands there; take one block out and that thing is plain blocks again. 2,708 triangles for one gate and four lanterns, one draw, same paint as the blocks.
- Train: two sets of three cars in the group, only one visible at a time, so the count drawn does not change.
- Crowns are now about 35,000 triangles in the first street (were 62,000).
- Checked at 390 by 844: breaking a lantern and a gate beam gives the blocks back (4 lanterns to 3, gate to blocks).
- Weak: seen from right under a crown at dusk the underside is a flat dark shape. The papers on the rope do not sway. The lantern has no moss. Not checked on a real phone, a real graphics card or Windows.
- Crown near the eye, said plainly: better than the smooth balloon but still the weakest of the set. The sprays read a little like cut paper stars, the holes mostly show the dark line colour behind them and sky only when looking straight up, and the masses are still smooth between sprays.
