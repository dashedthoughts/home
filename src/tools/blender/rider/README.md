# The rider's body, made by scripts

One man in a race suit, built again from nothing in about ten seconds. Nothing is downloaded. The joints are those of `../../review/together/BLENDER.md`.

| File | What it does |
|---|---|
| `body.py` | him as a solid, muscle by muscle, in metres (numpy only). **Change his shape here** |
| `measure.py` | his girths, widths and volume beside what was aimed at: `python measure.py` (Blender's own Python has numpy) |
| `skin.py` | the skin of a solid, without a hole; run it alone and it tests itself |
| `build.py` | the mesh: skin, an even net of squares, each point set on the solid, left half = mirror of the right. Writes `rider-near.glb` and `rider.blend` |
| `helmet.mjs` | the game's helmet as numbers, only for pictures |
| `look.py` | pictures on the graphics card, `clay` or `leather`; `dry` draws nothing |

    bash go.sh <out> clay side,behind,front,back   (all of it in one)
    blender -b --factory-startup --python build.py -- <out>
    node helmet.mjs <out>/helmet.json
    blender -b <out>/rider.blend --python look.py -- <out> <out>/helmet.json clay side,behind,front,game
