# The rider's body, made by scripts

Two riders. The man in race leathers and the woman in a close black suit. Both start from a sculpted body (source below) that is measured, set on the game's joints and covered whole: suit, collar, neck, gloves, boots. No face, only ever a helmet. Without a suit named, `build.py` still makes the first man, built from nothing. The joints are those of `../../review/together/BLENDER.md`.

| File | What it does |
|---|---|
| `body.py` | him as a solid, muscle by muscle, in metres (numpy only). **Change his shape here** |
| `measure.py` | his girths, widths and volume beside what was aimed at: `python measure.py` (Blender's own Python has numpy) |
| `skin.py` | the skin of a solid, without a hole; run it alone and it tests itself |
| `build.py` | the mesh: skin, an even net of squares, each point set on the solid, left half = mirror of the right. Writes `rider-near.glb` and `rider.blend` |
| `weights.py` | which of the 25 bones moves which point |
| `rig.py` | puts the skeleton into the file: writes the finished `rider-near.glb` |
| `poses.mjs` | the five postures, bent by the game's own `solve()`, and the game's machine beneath him |
| `ride.py`, `sheet.py` | pictures of the postures, and several pictures on one sheet |
| `check.mjs` | reads the finished file as the game would: bones, weights, triangles, how far the skin stretches in each posture |
| `helmet.mjs` | the game's helmet as numbers, only for pictures |
| `look.py` | pictures on the graphics card, `clay` or `leather`; `dry` draws nothing |

    bash go.sh <out> clay side,behind,front,back   (all of it in one)
    node poses.mjs <out>/poses.json                                        (then the skeleton and the postures)
    blender -b <out>/rider.blend --python rig.py -- <out>/rider-near.glb
    node check.mjs <out>/rider-near.glb <out>/poses.json
    blender -b <out>/rider.blend --python ride.py -- <out> <out>/poses.json <out>/helmet.json tuck,lean,brake,wheelie,punch side,front,behind,game
    blender -b --factory-startup --python build.py -- <out>
    node helmet.mjs <out>/helmet.json
    blender -b <out>/rider.blend --python look.py -- <out> <out>/helmet.json clay side,behind,front,game

## The two suits

| File | What it does |
|---|---|
| `base.py` | reads the sculpted body out of the source file into `base.npz` |
| `man.py` | sets that body on the game's joints; `woman` takes hers. Hands off, wrists closed |
| `cover.py` | the cloth over it: hollows are bridged, nothing of the body below shows |
| `leather.py` | the pattern of his leathers: `PAINT` and `STRIPE` are the machine's colours, `CLOTH` is black |
| `close.py` | the pattern of her suit: satin panels, matt stretch, thin piping, light armour at shoulder, elbow, knee and back |
| `outfit.py`, `pattern.py` | cloth + pattern + hands, feet and neck as one solid; panels are cut out along their own edges, so no picture is needed |

    python cover.py <out> close                                              (after base.py and man.py, see their first lines)
    blender -b --factory-startup --python build.py -- <out> 8 close          (near; add far for the light one; leather instead of close for him)
    blender -b <out>/rider.blend --python rig.py -- ../out/rider-woman-near.glb
    blender -b <out>/rider-far.blend --python rig.py -- ../out/rider-woman-far.glb
    node check.mjs ../out/rider-woman-near.glb <out>/poses.json

**Source and licence:** the starting body is from "Human Base Meshes" v1.2.0 by Blender Studio, licence CC0 (free for every use, no credit asked; named here all the same). The source file itself is not in this repository.
