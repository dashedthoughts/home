# Four objects for MACHI (branch claude/art-places-3d-2, on top of claude/art-machi)

READY lines, newest on top.
READY 648f8ce train: a commuter car with a section, doors, lit glass with riders in silhouette, trucks, roof gear, a cab with lamps (train-1, train-2).
READY 9676ce7 lamps: a warm light block with air under it hangs as a shade on a cord; one standing on something is a paper lamp in a wooden frame (lamps-1).
READY 9676ce7 signs: worn enamel plates and dim lit boxes in quiet colours, one red tube sign a street, light on wall and paving (signs-1-dusk, signs-2-night, signs-3-day).
READY 6b06904 crown: cherry and green crowns as clusters with a light side, a shadow side, a torn drawn edge, sky between, limbs, own falling petals (crown-1, crown-2).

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
