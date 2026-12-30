# The four bikes: how to work on one

**THE OWNER, 20:12 UTC: "Bikes design is also shite. I want it to be dimensionally exactly a replica of the real things. They don't even look close."** Every number in the blockouts is therefore worth nothing until checked against a measured reference. Millimetres, overlay, table of errors. Numbers in this file are a start, the published sheet wins.


Worktree `/tmp/claude-0/s/358011932596/scratchpad/perf/r5-bikes`, branch `wt/r5-bikes`. Game code: `src/src/game`. Each bike is two files of its own, and nobody else touches them:

| bike | shape | saddle | after |
|---|---|---|---|
| VELENO V4 | `render/bikes/veleno.js` | `render/cabins/veleno.js` | the real V4 superbike's proportions, no badge |
| KOLBEN 12 | `render/bikes/kolben.js` | `render/cabins/kolben.js` | the real 1200 boxer roadster's proportions, no badge |
| VEKTOR | `render/bikes/vektor.js` | `render/cabins/vektor.js` | see the correction below |
| KURENAI | `render/bikes/kurenai.js` | `render/cabins/kurenai.js` | see the correction below |

**CORRECTED BY THE LEAD, 20:10 UTC. VEKTOR and KURENAI as they stood were wrong.** The owner asked for "a light bike and a long red bike, like for like to the proportion". So: the same KIND of machine, the same stance, the same proportions and rider position, recognised at once; the panels, light lines, display and graphics are drawn by us and carry no film lettering, symbols or stickers, and nothing is traced.
- VEKTOR: wheelbase 2.0 m, both wheels 0.42 m radius and HUBLESS (you see the street through them), a glowing ring in each; a long low black glass body arching from wheel to wheel; the rider lies forward, back level with the top of the wheels, one line with the machine. No fork, no visible frame, no loop.
- KURENAI: wheelbase 2.2 m, about 2.95 m long, seat about 0.42 m, big covered disc wheels with thick tyres (radius about 0.36), one piece angular red cowl with a wide clear screen, broad low bars, bucket seat with a high back, feet forward, rider leaning slightly back, flat round tail with the lamps. No spoked wheels, no chopper fork, no round headlamp on a stalk.
Whoever models one of them changes its numbers in config.js, measure, seat, and in test/bikes.test.mjs (TRUE), FIGURES.md too.

Real names (makers, models, films, people) only in `src/tools/review/FIGURES.md`. No logos, sponsor stickers or film symbols. Reference photos of the two road bikes for proportion only, into `/tmp/claude-0/s/358011932596/scratchpad/bikes/ref`, never committed.

## Look at it
- `node /tmp/claude-0/s/358011932596/scratchpad/bikes/turn.cjs veleno` : 3 seconds, only the bike, in the game's material and garage light. Six views on one sheet, `out/turn-veleno.jpg`. More: `turn.cjs veleno side,three,top 3 0.8 --norider` = views, paint number, lean, without the rider. `Q=0.5` = the rougher form the rivals ride. `BRAKE=1` = brake light. `--src <game folder>` or `SRC=` for another worktree, `--out <folder>`.
- `look.cjs veleno <site>` : the built game, 20 to 40 seconds. Build first: in `src`, `OUT_DIR=<your folder> nice -n 5 npm run build` (7 MB; delete it when done). Views: `side,front,rear,three,race,lean,seat,seatlean,nitro,rival,page`. `WRAP=gulp`, `PAINT=3`, `PHONE=1`.
- One heavy process at a time, `nice -n 5`. The disk is nearly full.

## The shape: `build(q, K)`
Forward is -z, right is +x, metres, the road is y = 0. `q` 1 = yours, 0.5 = a rival's; `K.hi` is true for the fine one. Tools in `render/bikes/kit.js` (shared: add a tool if you need one, do not change what the others use):
- `body(m, [[x, y, z, halfWidth, halfHeight], ...], SLOT)` a rounded body along the bike. `tube(m, ...)` the same for legs and pipes, also upright ones; not straight out to the side (use `m.cyl(x, y, z, r1, r2, length, SLOT, 'x')` there).
- `sheet(m, rows, SLOT)` a cowl through rows of points, `plate` a flat cut shape, `guard` a mudguard, `m.box`, `m.ball`, `m.surf`, `m.geo`. `pair(m, () => ...)` draws it left and right.
- Wheels: `spoked({ R, w, n, fork, open, disc })` (`open: 1` = the bare hub is on the right), `covered({ R, w, dish }, mark)` with `arc` for lights on it.
- Slots: PAINT and STRIPE are the player's colours and carry the liveries, TRIM dark, RUBBER, METAL, HEAD and DRL (white light), TAIL (red, brighter with the brake), LINE (light in the colour of the livery), LENS (dark glass), CALIPER, RIM, CLOTH.
- `bars(b)`: what the hands hold, the mirrors and the dash. The view from the saddle leaves it out and draws its own.
- `rider(joints, hang)`: his joints and how far he hangs off, metres. Our own suit and helmet come with it. Keep upper arm about 0.30, forearm 0.28, thigh 0.44, shin 0.43. Hands at the ends of the bars, feet on the pegs: they stay there when he leans.
- `whole({...})`: lamps (glow of head and tail light), pipe (the nitrous flame), `view` (distance and height of the lens, `VIEW` in kit.js), `trail: 'sparks'` for VEKTOR.

Beside `build` the file exports `opts` (its own rim, caliper, lamp colours), `seat` (where the eye is; body nearer than `cut` is not drawn from the saddle), `measure` (what a livery needs to know: change it when the body changes).

**Keep these** (`test/bikes.test.mjs` holds them): between the axles 1.469 and 1.515 m, wheels 0.30 and 0.332, 0.30 and 0.315 m, length 2.11 and 2.17 m for the road bikes; VEKTOR and KURENAI as corrected above; near by under 60000 triangles, in the field under 14000.

## The saddle
`saddleOf(o, face)` in `cabins/saddle.js`: the parameters are explained at its top. `face(ui, d)` draws the display, 640 by 256 points. `d`: speed, unit, gear, rpm 0..1, nos 0..1, nosOn, tyre 0..1, throttle, brake, line. The electric pair has one gear: do not show it.

## What is a blockout and waits for you
All four: panel gaps, bolts, brake lines, cables, plates, chain, undersides. VELENO: the flank is one plain skin, nostrils and gills are shallow, the wings are plain blades; under a livery most of the flank goes dark. KOLBEN: the cylinder heads are boxes, the shaft arm and tank want their edges, the exhaust joins simply. VEKTOR: fork blades and motor are plain, the fins are thin. KURENAI: girder and cradle are bare tubes, the drums want cables and mounts. Saddles: grips, levers and mirrors are the plain first ones; KURENAI's round dial sits in a square pane.

## Before you commit
In `src`: `node test/bikes.test.mjs && node test/cabins.test.mjs && node test/liveries.test.mjs && node test/names.test.mjs`, and `turn.cjs bike`: TSUBAME must look as before. Commit, never push.
