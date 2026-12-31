# The effects, drawn and measured

Pictures in `draw/`: offline renders; nothing has run in the game. Rider: a stand-in. Costs: limits. **Brightness** is linear, before tone mapping: 1 clear colour, 3 strong, above 5 white core with bloom.

## Four parts

**FRONT.** `D` = metres to the front along the machine, in the **rest pose** (before skinning), or tiles swim. Contact: `exp(-(D*D)/(w*w))*20`, w = 4 mm, white, never under 1.5 pixels.

**FRAME and PLATES.** A term in the machine's own materials, no new mesh.
- Square cells, 78 mm, rider 52, on the flat direction nearest the rest normal. Wheels: 26 spokes, hoops every 66 mm.
- Strut: within .055 of a cell edge. Else `discard`; double sided, `alphaToCoverage`.
- A plate grows from its cell's middle, start shifted 16 % by hash. Growing edge .45 in his colour, dark when shut.
- For the hit: 85 mm, every second row shifted by half. **Each tile's normal leans by a random .05 to .30.** That turns a grid into glass.

**CUBES.** One `InstancedMesh`, 1,400. Path in the vertex shader, no loop: fall, one bounce (34 % of the speed back, 72 % sideways), rest. `sqrt(max(0.,...))`.

**SPARKS.** One draw, at most 200. Strips .7 to 1.5 mm thick, 30 to 55 ms long on their own curve, tail a third as wide. Only from contacts.

All shaders: `a*a`, never `pow` of a difference; no loop with `break`; hashes in `highp`; `fwidth` on hard edges.

## 1. The switch
*Must feel: somebody draws him out of nothing, for me.*

| T | Picture | Numbers |
|---|---|---|
| 600 | `1-switch-600.png` | line 6 mm thick, 78 cm this side of the middle. Tip 24, falling to 4 over 55 cm. 17 sparks. |
| 950 | `1-switch-950.png` | sheets at ±60 cm |
| 1300 | `1-switch-1300.png` | sheets at ±117 cm at **half** strength, lines at .62, plates shut 45 cm round the rider |
| 2000 | `1-switch-2000.png` | lines full; a ring 25 cm wide runs through the seams at 40 m/s, 16 at its head, 3 behind, .4 after 600 ms |

- Two quads square to the machine, from the line to 80 cm behind the middle, 1.22 m high, additive, no depth write. Brightness `5*exp(-z/.035) + .8*exp(-z/.22) + (.15+.42*rays)*(1-z/h)*(1-z/h)`; side edges 2.5 mm at 3. `rays`: a noise strip along x.
- Floor light: line to point in the glass shader, 1/distance, out at 2 m.
- **Better than bare lines:** the light has a source; the sheets hide nothing.
- 3 draws, .4 ms. LOW, phone: no `rays`, 8 sparks. Reduced: finished picture at once.

## 2. The hit
*Must feel: heavy, precious; then: whole again.*

- **a, 0 to 40 ms,** `2-hit-a.png`: tiles, gaps .55 of normal at the back, 3 times at the wound. Seams `26*exp(-3.4*d) + 2.2*exp(-1.15*d)`, d in metres; white above 3, below in his colour. 26 warm sparks.
- **b, 40 to 600 ms,** `2-hit-b.png` (350 ms): tiles let go outwards at 6.3 m/s, ragged by ±25 cm. Cubes 2 to 6 cm, mostly small; black glass, roughness .12; edges 2.4 % of the side. Edge light 11 when fresh, .3 after 100 ms; after 200 dark, but two in five keep **one** face lit at 1 to 4: that glitter is the effect, outlines on all look cheap. Outwards at .3 to 3.5 m/s, spin 2 to 11 rad/s. One in ten hangs, edge 1.
- **c, .6 to 1.8 s,** `2-hit-c.png`: FRONT from front wheel to rear in 1.2 s, a faint sheet with it (body .07, foot 5). Cubes fly home 200 ms before it passes.
- Lens swings 2 m to the side at 1.35 m in .35 s, or the wound is hidden.
- 1 draw, 16,800 triangles, .8 ms. LOW 700, phone 350. Reduced: tiles, dark, whole machine at 1.8 s.

## 3. The wall
*Must feel: a blade of light.*

`3-wall-a.png`, `3-wall-b.png`. **One** strip, two triangles per piece, profile in the shader. `u` from the top, `G(c,w)=exp(-((u-c)/w)²)`:

    top  = 5*G(.055,.010) + 1.5*G(.07,.045)
    foot = 4.2*G(.845,.026) + 1.9*G(.86,.075) + 1.1*G(.86,.19)
    body = (.27 + 1.5*exp(-7*(u-.05)) + 1.1*low²) * (.45+.75*noise)   // low: 0 at .45, 1 at .85
    q = body + .55*top + .75*foot;   opacity = min(.96, .40+.30*q)

- Colour by q: deep, mid at 2, hot above 6, smooth. RED `#ce1c21`, `#ff592e`, `#ffecca`. ICE `#19657f`, `#76e7ff`, `#f6feff`. Others: deep 45 % of the colour, hot 85 % white.
- `noise`: fixed to the road, 4.5 m long.
- Road light: line to point from the foot, half the mirror image, out at 3 m.
- **Birth:** the front edge follows the tyre (radius 40 cm) from the road up. White seam 11 mm, 5 at the top, 55; behind it `exp(-d/.075)*3.4`. Height .80 to 1.15 m in .35 s (side lenses: within 2.6 m, as drawn). 12 sparks, low, backwards.
- End: the top sinks to the road in .5 s.
- One draw per rider, .3 ms near. LOW, phone: no noise beyond 40 m. Reduced: still.

## 4. Beam and fire
- **Beam,** `4-beam.png`. *The whole sky belongs to him.* Core radius 3.5 m at 26; three open cones round it, 9, 23 and 49 m at the foot, 14, 42 and 130 at the cloud, at 1.5, .75, .34, times facing³. Bands climb in it at 12 m/s, ±25 %. **The cloud it hits matters more than the beam:** `7*exp(-r/90) + 2.6*exp(-r/300) + .55*exp(-r/1100)` times cloud noise². 4 draws, .6 ms. LOW: one cone. Shoots up in 700 ms; reduced: is there.
- **Fire wall,** `4-fire.png`. *I ride under a rising blade.* 28 bands 1 m wide, staggered 45 cm in depth, fading out between 12 and 17 m, never a top edge; strength .8 to 1.7. Foot `7*exp(-z/.2) + 1.5*exp(-z/1.1)`, body `(.30+.62*rays)*(1-z/h)²`, `#cc3520` to `#ff7b30` to white. The open half lifts as a stair, 30 ms per band, to 5 m. 44 embers of 1 cm rise at .6 m/s, gone at 8 m. One instanced draw. Phone 12 embers. Reduced: no stair.

## 5. Everything else that comes back

Undrawn.

- **Start:** FRAME first (400 ms), FRONT nose to tail (500), plates behind it. Touchdown: 14 sparks, one ring in the seams. RED first, alone. Reduced: whole at once.
- **Six colours in a row:** see `../riders/final/4-grid.jpg`. RED 1, others .7.
- **Lightning:** cloud noise lit from one point inside, up 60 ms, down 400. Every fifth a real bolt far off: 3 branches, 20 for one frame, 4, then 1. Reduced: steady glow.
- **Motes:** 60, 1 to 3 mm; five near ones soft, 2 to 4 cm, at .04. Lit only where light passes. 3 cm/s. None within 60 cm of rider or words. Phone 20.
- **Landing, burn:** T 2000's light as a straight front through the deck seams, 120 m at 160 m/s, head 12, tail 40 m.
- **Light in the wall you follow:** its noise, stretched to 9 m, runs towards you at 8 m/s, 1.0 to 1.6 as the tank fills.
- **Streaks:** only door, beam foot, T 2000, one lamp. A third of the width, .06, fades outwards. Not on phone.
- **Ribs of the hall:** up to 1.6, cool in two beats, the next half a beat later. Reduced: steady 1.
- **Pulse in the rails:** head 2 m at 10, tail 60 m, once, 200 m/s. Lights 3 m around.
- **Rings:** up in 40 ms to 1.35, down to 1 in 180.

## If time runs short
Wall, leaning tiles, cubes, sheets, cloud over the beam. Tone mapping decides all; the pictures use, per pixel with L = strongest channel: colour/L, mixed to white by `.9*((L-1.3)/6)^.7` (clamped 0 to 1 first), times `1-exp(-1.15*L)`.

## The lead's corrections, 15:40, after looking
- **The net on switch and rebuild goes.** Square cells over machine and rider look like a wire basket: scratchy, crossing itself, an old computer drawing. In its place FEW long clean lines that follow the real form: rim of each tyre, three hoops across it, spine, belly, edge of the cover, outline of the rider's back, arm, leg (10 to 14 strokes on the whole machine, drawn from the seams that exist, 2 px, .25 in his colour), ahead of the sheet. Back sides hidden. Then plates shut behind the sheet, each a real cover of the machine, moving 3 cm into place; not square tiles.
- **Tiles only in the hit** (`2-hit-a`, `2-hit-b`): there they are right. On the tyre they look like bricks: shift the rows by a random part, vary the sizes, no regular course.
- The rider is a stand-in; the new one comes from `../riders/new/`.
- `4-beam`: the sky may be red only where the cloud is lit; the sides stay blue black.
- Lens to the side at a hit: yes, the street fight does the same, at most once a lap.
- **15:50, the owner: the light sheets are left to us ("Choose whatever you feel is best"): they stay.** "The breaking into the pixels currently does not look the best … Everything else looks fine." Section 2 is being drawn anew: `hit2/`, `HIT.md` wins over section 2 when it is there. All else in this sheet is settled.
