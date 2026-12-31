# The hit

Pictures `hit2/`: offline, real glass. Untested in the game; costs are limits.

**Front.** `D` = metres until it arrives, rest pose, ragged ±4 cm (three sines). Machine: distance to the contact minus `6.3*t`. Rider: distance to the chest minus `3*(t-.27)`.

## Skin, D > 0
- Rows follow the form (angle round wheel or spine), each shifted by its hash, bent by a slow sine.
- Cells 90 mm (rider 55), 45 at D < .34 ± .17, 22 at .13 ± .08.
- Seams: half width `.6 + 1.4*exp(-D/.16) + 2.2*exp(-D/.05)` mm; light `9*exp(-D/.10) + 1.5*exp(-D/.32)` times `.05+1.35*h*h` per cell; none beyond .62 m. Rider: .17 m, a quarter of the light.
- Tiles lean to .20; `discard` behind the front.

## Pieces: one instanced draw
Box and slab in one geometry; a flag folds one away. 8.5 to 27 mm, 2 % up to 43, corners uneven.

Points sampled once from the surface, to 45 mm deep: place, normal, `D0`, seed, `line`. Per frame only `t` changes.

    age = (front-D0)/6.3;  hold = .040+.035*h*h;  a = max(0., age-hold)

- **Held** (crystal, 25 to 45 cm): stays in its row, opens up to 2 cm.
- **Free:** 2 to 13 m/s along the road, up .35 ± .75, sideways ± .4, then away from the wall. Nine in ten shrink away.
- **Floor:** landing time with `sqrt(max(0.,...))`, one bounce (.32 up, .62 along), slide at 4.2 m/s², lie flat.
- **Blur:** rear corners trail by `velocity/280`.
- **Rings** break into thin lit arcs, .5 rad.

## Glass, faked
- Flat normal from `dFdx/dFdy`. Lookups in a small room picture, reflected and refracted, mixed by `.04+.96*k*k*k*k*k`, `k=clamp(1.-dot(n,v),0.,1.)`. Five narrow white boxes in it make the glitter.
- **Hot facets:** one at 1, one at .34, others under .13, times `.62*exp(-d/.30)+1.5*exp(-d/.07)` (d: metres behind the front) times random .3 to 3. One in five stays black. Vary it **across** the facet: flat looks like paper.
- Deep blue, his colour, white above 2. Dark after .4 s; every tenth stays lit.
- Opaque, unsorted, no outlines.

## Times
- **0:** one white frame at the contact; ring in the floor seams (12.5 cm grid), 16 m/s, head 20.
- **0 to .45 s** machine, **.27 to .7** rider.
- **.8 to 1.8, back:** flat front, nose to tail. Pieces gather, stand packed for 50 cm; skin shuts behind one white line, 7 mm.

## Limits
| | PC | LOW | phone |
|---|---|---|---|
| pieces | 6,000 | 2,500 | 900 |
| triangles | 72,000 | 30,000 | 10,800 |
| ms | 1.2 | .8 | 1.0 |
| lookups | 2 | 1 | 1 |

The pictures use up to 36,000. For 6,000: held pieces 1.6 times larger, crystal texture on back faces. Mirrored pieces: PC only.

**Reduced motion:** no flash or stream; seams, crystal, dark in .5 s; whole at 1.8.

**Always:** no loop with `break`, no `pow` of a possibly negative number, hashes `highp`.
