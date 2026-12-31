# The new riders, as files for the game

Everything is in `riders/new/game/`. Read `scripts/gamelook.py` first: it loads only these finished files, bends them with the game's matrices and draws them on the machine. The game itself was not touched.

## Axes and pose
Metres. x his right, y up, -z ahead. All bodies and strips stand in the **rest pose of `afoot.js` (REST)** with its bone lengths (thigh .4402, shin .4207, upper arm .2888, forearm .2658). Matrices: `limbs()` of `saddle.js`, 25, order pelvis, waist, chest, neck, head, nine per side (L, then R), hand.L, hand.R. Hands are closed round a bar at the game's fist point, so they sit on the grips.

## Files
| File | What | Triangles |
|---|---|---|
| `body-{male,female}-near` | suit without helmet | 29,800 |
| `body-{male,female}-road` | the same | 10,600 |
| `light-{ICE,RED,AMBER,BLUE,GREEN,ROSE}-{male,female}-{near,road}` | the strokes as strips on that body | near 208 to 1,284, road 120 to 668 |
| `helmet-{DROP,VISOR,BLADE}-near` | helmet with its light | 7,668 / 8,302 / 7,680 |
| `helmet-{DROP,VISOR,BLADE}-road` | the same | 1,980 / 2,326 / 1,988 |
| `patterns-{male,female}.json` | strokes as polylines: `points` [x, y, z, full width], `normals`, `kinks` (index), `caps` (degrees) | |
| `suit-normal-{male,female}.png` | tangent normals of panels, seams, hexagons, 1024 x 2048 | |
| `suit-mask-{male,female}.png` | R: 255 cloth, dark = seam. G: roughness. B: height, 128 = 0, 1 step = .05 mm | |
| `suit-graphite-{male,female}.png` | WHITE only: white here = graphite cloth (soft zones, gloves, boots) | |
| `light-*-{male,female}.png` | distance to the stroke, 512 x 1024: value / 255 x 60 - 10 = mm | |

Largest sums: near 39,386 (limit 40,000), road 13,592 (limit 13,900).

`.glb`: four weights a point, inverse binds, UV on bodies. `.bin`: like `her-body.js` (uint16 points, uint16 triangles, int16 x 16000, int8 normals, then slot / bone a / bone b / share of b in 255, uint16 index), and after the index, on bodies only, uint16 UV: u / 32768, v / 65535. **u runs past 1: the texture must repeat in u.** v = 0 is the top row of the picture (`flipY = false`).

Helmets: `.npz` and `.json` hold P, N, T, `slot` (0 shell, 1 glass, 2 rim and inside, 3 light). The `.glb` has no slots. Origin is the middle of the helmet. Place it at **(0, 1.6377, -.060)** in the rest pose, bone 4 only, no turn. Woman: size .94.

ROSE is lopsided. Its strips are right as they are; its distance map comes as `light-ROSE-right-*` and `light-ROSE-left-*`. All other maps are mirrored.

## Who wears what
| Rider | Body | Drawing | Helmet | Colour |
|---|---|---|---|---|
| ICE | man | A, full | DROP | #8ff2ff, core 20 % white |
| RED | man | B, blade | BLADE | #ff1c22 |
| AMBER | woman | C, line | DROP | #ffae00 |
| BLUE | man | D, shadow | VISOR | #2250ff |
| GREEN | man | pairs | VISOR | #1aff1a |
| ROSE | woman | one side | BLADE | #ff3dc8 |
| WHITE | man | A, dark strips | DROP, white shell | see below |

## Materials (linear)
- Cloth .0060 .0105 .0175 (cold), its shine tinted .72 .90 1.0, roughness from the mask (.36 panel, .56 cloth, .68 hexagon), specular .4. Seams .0008 .0010 .0012.
- Glow on the cloth: colour x .05 x falloff, full at the stroke, gone at 27 mm (in `gamelook.py`, `dress`).
- **Strips: ice 4.6 with 20 % white. All others about 1.2 (RED, AMBER, ROSE 1.25, GREEN 1.2, BLUE 1.15) with 2 % white.** These are values before tone mapping. In picture 7 RED then reads (227, 50, 54) on the wide blade, BLUE (45, 77, 224), GREEN (40, 223, 41), AMBER (228, 163, 64), ROSE (227, 62, 179). At 3.4 red went salmon: the tone curve bleaches everything above 1.3. What counts in the game is the finished pixel, so tune until it matches these.
- Glass .001 .0012 .0015, roughness .05, coat 1. Shell the same colour, roughness .20 (DROP, BLADE), .40 (VISOR, no coat).
- WHITE: cloth .78 .80 .82, graphite parts .012 .014 .016, roughness x .72, seams .10 .11 .12, strips .004 .0045 .005 with coat, no light. Helmet shell .78 .80 .82, roughness .22, glass black.

## Lying
My pictures use the game's `tuck` matrices unchanged except the head: raised 18 mm, 20 mm further ahead, turned 9 degrees up round its joint (the game looks 8 degrees down, RIDERS.md asks for 3 up). Without that the chin sinks into the hood.

## Checked
- `check.mjs` accepts both road bodies: 25 bones in order, weights sum to 1.
- `.bin` files with two bones drawn lying and standing: man near and road, woman near, no tears seen. Two bones against four was not compared side by side.

## Still missing
- Pictures 0 to 4 are from the first round and show the old helmet, collar and lines. 5 to 9 are current; 5, 6 and 8 still have the warmer cloth, and 6 shows a small leaf-shaped crease at the hip that the maps no longer have.
- Never run inside the game: no frame time, no shader, no phone.
- Edges stretch up to 5 times (man) and 11 times (woman) in tuck, in the armpit. Only seen there from below.
- Other poses than tuck (falling, running, getting on) were not looked at. Hands stay fists when he walks.
- Road strips stand 3 mm proud. If they flicker or sink, use the distance map instead.
- Normal and mask map are the same size for near and road; halve them for the phone.
- WHITE has no light of its own; it needs far more fill light than the others or it turns grey. In picture 9 its lit side reads about 200 to 230 of 255.
- The woman's strips exist for all six drawings, but only AMBER and ROSE were looked at on her.

## Where it came from
Bodies start from the CC0 human base meshes of Blender's makers; suit, lines and helmets are our own scripts (`scripts/`). The finished files the game loads are in the game's own source. No picture of an uncovered body may be rendered or saved.
