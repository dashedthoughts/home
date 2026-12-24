# Four objects for MACHI (branch claude/art-places-3d-2, on top of claude/art-machi)

READY lines, newest on top.
READY (see log) crown: cherry and green crowns as clusters with a light side, a shadow side, a torn drawn edge, sky between, limbs, own falling petals (crown-1, crown-2).

## What is where
- `render/objects.js` ties the objects to the renderer from outside (it wraps `setWorld`, `remesh`, `render`, `dispose`).
- Lines in shared files: `engine.js` two lines at the very end (import and `installObjects(Renderer)`); `core/mesher.js` two lines (`HOOK` and its use where a block is skipped).
- `render/crown.js`: the crowns. The leaf blocks stay in the world (rules, saves, picking); their cubes and sprays are no longer meshed. One mesh for all crowns, rebuilt 160 ms after a block changes. The sun sees a plain copy for the shadow.
- Cost of the crowns: about 62k triangles in one draw call on Balanced (fewer on Low), against the cubes and sprays they replace. Not timed on a phone.
