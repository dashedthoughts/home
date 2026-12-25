# NEON KUMITE v4 figures: how the pieces fit

Bar: a premium modern shooter/fighter character (sleek anatomy, layered costume, real materials, real hair, a beautiful face), our own designs.
All four are adults. Nothing revealing: suits, jackets, trousers. No brand, no copied character. Player copy without long dashes.

## Space
Game units, `x` right in the picture, `y` up, `z` to the viewer. The body rests as `skel.js REST(BODY[id])` says: legs straight, feet forward, arms 40 degrees out.
Its own right hand is at x < 0 (suffix R). 29 bones: `skel.js BONE`. `rig.js` gives each bone a 3x4 matrix, rest point -> posed point.

## File: media/kumite/<id>.fig
raw-deflate of: u32 'KFG4' (0x3447464b little endian) · u32 length of the JSON · JSON (utf8, padded with spaces so the next part starts on a multiple of 4) · vertices · indices (u32 if json.i32 else u16, padded to 4) · morph data
JSON: { v: 4, id, H: [x, y, z, r] (middle of the skull at eye height, radius), n (vertices), t (indices), i32,
  parts: [{ name, mat, at (first index), n (indices), two (draw both sides), hand ('open'|'fist'|'blade'|'claw'|'grab' or absent), side ('R'|'L' for hands) }],
  tex: each part also has `tex`: 'b' (body set) or 'h' (head set) or 's' (shared hair.webp)
  morphs: [{ name, at (first record), n }]   names: blink, wide, browDown, browUp, smile, open, grit, sad
  eyes: [{ side, c: [x, y, z], r }], rects: { name: [u0, v0, u1, v1] } (places in the atlas for loose things built in the game: skirt, skirtIn, sash ...), alt: { name: [r,g,b,...] } }
Vertex, 28 bytes: i16x3 position * 128 (so +-256 units) · u16 spare · i8x3 normal * 127 + i8 0 · u16x2 uv (0..65535 = 0..1, v runs DOWN the picture like canvas) · u8x4 bones · u8x4 weights (sum 255) · u8 ao (255 open) · u8 spare x3
Morph record, 12 bytes: u32 vertex · i16x3 delta position * 512 · i8 pair packed: i8 dnx, i8 dny (dnz left out, renormalise)
## Materials (`mat`, picks the shading, colours come from the textures)
0 cloth (soft sheen) · 1 skin (light bleeding, soft spec) · 2 hair (texture hair.webp, tinted) · 3 eye (iris + wet highlight, `look` moves it) · 4 leather/plastic/rubber · 5 metal/ceramic · 6 glass (visor, spectacles: thin, mostly reflection) · 7 lash/brow cards (hair.webp alpha, dark)
## Pictures, two sets a fighter. Body set `<id>-c|n|m.webp` (2048 square, phones `<id>-c-s.webp` ... 1024) and head set `<id>-h-c|n|m.webp` (1024 square: face, ears, neck, eyes; phones 512 `-s`).
`-c` colour (sRGB) · `-n` normal (R = +u right, G = +v UP, 0.5 flat), B = glow mask · `-m` R ao · G roughness · B metal.
`media/kumite/hair.webp`: 1024x1024 RGBA, 8 vertical strips of equal width, v = root (top) to tip (bottom). Strips 0-2 dense locks with split tips, 3-5 medium, 6 thin wisps, 7 short stubble/brow hairs. R = lightness of each strand (0.5 middle), G = how deep in the lock (1 outside, 0 buried), B = a random number per strand, A = cover. Tint, root darkening and highlights are the renderer's work: `looks.js` gives hair colour, tip colour.
Lash/brow cards use strip 6 and 7 in black/brow colour.

## Who writes what (nobody edits another's files)
human.py, look.py, cast.py, pack4.py, cloth4.py, paint4.py: the lead · faces.py: faces · hair.py: hair · src/games/kumite/pbr.js, figure.js, looks4.js, cloth.js: renderer · fighters/<id>.py: costumes
