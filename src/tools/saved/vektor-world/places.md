# The look: Tokyo in dark dress, VEKTOR FIELD place by place

Paths: `src/game/render/` unless shown. Metres, y up; s along the lap, w = half road width. "/s" = marks passed per second at 300 km/h. Numbers without file:line: design.

## 1. Readers corrected
- **Dark Tokyo needs no second build with black lamps:** one live uniform does it (section 2).
- **Keep the black floor 16 wide.** The 14.5 rule sits in the road shader (lib.js:217); the field gets its own.
- **Camber** (buildMap run): floor ≤0.009 rad, spire 0.058, and only in the two bends beside it, .031 on the ring itself. (corrected) A high bank needs no change to ../track/build.js: the piece's `bank` multiplies *after* the limit (:112), so `bank: 10` on `ring` gives .306 rad (run). Set `bank: 1` on `out`, or it goes on.
- **The town below can be hidden by data:** red mask = no ground (lib.js:742), `sea` carries the mask's edge outwards (lib.js:741). `GROUND {y:-400, cut:-999, sea:true, box:[-9100,-9100,64,64]}`, `waterPoly` = the same square.
- **New TIMES/WEATHER entries would appear in menus** (../Customise.jsx:72-73, ../Photo.jsx:96, ../Shell.jsx:501). Add them with `Object.defineProperty(TIMES, id, {value})`: unlisted, still found by name.
- **addBatch solids vanish at `reach`** (place.js:38-39, world.js:182; LOW 520 m, ../config.js:322). Use `yield* B.steps(mat, add)`.

## 2. Tokyo in dark dress
`uDark: Vector4(x, z, radius, amount)`, default 0, in `U` (lib.js:13) and COMMON above airAt:
`float lampOn(vec3 p){ return 1. - uDark.w*(1. - smoothstep(uDark.z-30., uDark.z, length(p.xz-uDark.xy))); }`
Amount 0 returns exactly 1. (corrected) Begin with `if (uDark.w <= 0.) return 1.;`, so that the normal game on a phone pays next to nothing; the same for `uRows` (lobby-music.md, 3). Lights fall: centre bike, radius 0→900 in 2 s, then 1e5. (corrected) Reversed, that would bring the lamps back from far away *towards* the bike; the plan wants them *away from* it. So a second form: radius below 0 = lit inside |radius|, dark beyond: `float k = smoothstep(abs(uDark.z)-30., abs(uDark.z), len); if (uDark.z < 0.) k = 1.-k;`. At the winner's line -18→-900, then amount 0. Reduced effects: at once.

Multiply by lampOn:
- lib.js:88, :93 airAt, airOn results; :302 `lampW*e`; :314 `vT*spec`; :469 boards; :749 painted lamps
- lib.js:375 glow branch; matte branch × mix(.25,1.,lampOn)
- tokyo/kit/signbase.js:96, :103 and tokyo/blocks.js:121, :129 at uNeon
- tokyo/kit/screens.js:120: `c` × mix(.08,1.,lampOn)
- signbase.js:201, screens.js:126 (declare uDark): × (1.-uDark.w)
- signbase.js:182, all kinds but 0, 3, 7: `col = mix(dressed, col, lampOn(vWp))`. Dressed: windows and shops (2,5,8,9,10) col×.06; signs (1,4,6) one in five by hash of vK.y at brightest channel×.9, others ×.03, hue (1,.2,.07) if red >1.7× the others, else white or (.52,.79,1)
- track3d.js:217 lamp sprites: uGain .9→0; world.js:523 lampK colour × (1-.8·amount)

Values:
- `TIMES.lines`: zenith #020406, horizon #08141a, glow #0b1c26, fog #060c11, fogTop #0a151c, amb #14222a, cloud #0a1218, win [#0c1a22,#0a1218,#05080a,#0e2630], stars 0, body [-.5,.42,-.75,.028], bodyColor #000000, haze .0015, day 0, no light
- `WEATHER.slick`: grip 1, brake 1, rain 0, wet 1
- HOURS.lines (air.js:55): even .8, more 7, light #2c5a66, k .10
- GRADES.lines (grade.js:5): low [-.006,.002,.006], high [0,.004,.004], gain [1,1,1], sat 1, gam 1.03
- `setStreet({a:'#9fd8ff', b:'#9fd8ff', shop:'#20343e', gain:.25})`; back: #ff3d78, #38c8ff, #ffd3a0, 1
- uCity .35 (track3d.js:355), set by dress.js and put back by it (corrected: that line is for all of Tokyo). Tokyo Tower stays lit.

**Kerb line**, new `dress.js`, this race only: strip .10 high, #bfe6ff×1.5, halo ×.25 for .08 around. Out/height, before the profiles (track3d.js:80-87): street .40/.10, plaza .40/.05, lot .40/.42, rail .48/.80, tunnel .50/.95. Gaps as track3d.js:139, :153. 25k triangles, ≤10 draws.

**Accept** (Shibuya, Tower ring, tunnel): bend readable 150 m ahead by lines alone; no pink, green, violet; road mirrors the lines. Amount 0: picture unchanged.

## 3. VEKTOR FIELD: common parts
Folder `field/`, returns `{lights:[], yard:true, air, tick}`. Three shaders in all. Windows: no texture read in a loop with an exit; no sunSeen or relief call, so one compile each (rich.js:9).

1. **glass.js**, road and floors. Road: choose it at track3d.js:42 for `SCENE.field`; at :59 write place number 0-7 instead of G. Floors: same attributes, aW.z=0, aP=world x,z.
   - Base (.006,.009,.011). Edge line at |x|=w-.30, core half width .045, vT×1.6, gone by .30. No lanes, no grain.
   - Mirror: 6 fixed `textureLod` taps, guard as lib.js:326; blur .004 near, .05 at 70 m; strength (.06+.94·fresnel)×.9.
   - Only one mirror plane exists: fade it out where the floor lies .3 to 1.2 off road height. There, and on LOW: ray onto the rail plane adds its line, plus `airAt` 25 m along the ray.
2. **solid.js**, blocks, walls, rails. aC line colour, strength; aU u, v, face size; aK material, edges+seed, line half width, height above floor.
   - Lines drawn on the face from edge distance: core ×1.7, halo ×.22 over 5 widths, never under 1.05 px, faded by coverage. Bloom: 1.0-1.9 (post.js:77-78).
   - Light from below: line colour×.16×exp(-height/9).
   - 0 **black glass**: base above, fresnel sky, dim upright streaks. 1 **washed concrete**: (.045,.050,.052), water marks. 2 **brushed red**: (.16,.012,.008), sheets 6×4, hash turns the grain 0° or 90°, highlight `spow(1.-sq(dot(T,H)),60.)` lit from below, noise stretched 1:60 along T. 3 **half clear**: transparent, alpha .35. 4 **old plain**: section 11.
3. **veil.js**, additive vn() sheets: 0 shaft, 1 storm, 2 fire.

Hairlines: `Beams` (tokyo/kit/marks-lib.js:176). Solids keep 9 m from the road edge, except rushing marks. **Rail everywhere:** black glass, .45 out, .62 high, line on top.

**Rhythm:** bright marks never closer than 6 m (13.9/s): risk of strobing. (corrected) This race runs at 300 to 426 km/h, so every "/s" here is up to 1.4 times higher. Marks of 12 m and less stay below .35 bright or widen to 24 on the axis and in the hall; judge by film, not by a still.

**Colours**, each with white marks: pale blue #bfe6ff, orange red #ff6a1a→#ff2a1f, green #63ffb0, deep blue #3f7dff.

**Sky:** `TIMES.field` = `lines`, haze .0010; uCity 0. `tick` blends fog/fogTop/amb over 80 m. Do not pulse fog: jumps >.01 redraw all reflections (env.js:60-66); lightning gets its own uniform.
- axis #071218/#0d2029/#16272f; spire #0a1a21/#17343f/#1c3038
- bridge #03070b/#060e15/#0a141b; fire #1a0a04/#2a0f05/#241208
- red #140303/#220604/#200c0a; floor #04080b/#08121a/#0f191f
- hall #04110c/#08231a/#10271e; old #040720/#070c36/#0d1440

LIES.field {over:3, soft:5}.

**One foreign colour per picture (corrected: was missing):** blue places have the leader's colour, on his wall and on the tower, and from the bridge the fire wall as a stroke; red town its white strokes. RED and AMBER walls burn fully; GREEN, BLUE, ROSE keep the low band, sheet at half strength, paler beyond 60 m; on the black floor all six burn. **Race frames:** the start and finish arches (render/races.js:109-110) stand in the axis in road colours: here only two white lines and a bar.

**Budget without bikes:** main ≤90 draws, 450k triangles; mirror ≤45, 200k; LOW ≤60, 250k. Recorded Shibuya: 342, 1944k (tools/review/PLAN-ITEMS.md:221).

## 4. Axis (s 6403→620, y 30→40)
- **Ground:** plate y 39.5 north of z 0, ending 300 west of the spire. z 0-345: five terraces at road height, steps ≤4, lined.
- **Blocks:** columns i=1-8 at x=±(58+70(i-1)), rows every 74 from z 278 north. Footprint 58/44×58/36, corners cut 6/14/20, heights 34,52,46,70,60,88,76,104. Half carry a second tier. **One random draw for both signs of x.** Black glass, every third row concrete; edge lines .12.
- **Rush:** fins .5×2.4×1.1 at w+3.2 every 12 (6.9/s); pylons 3×3×26 at w+7 every 74 (1.1/s). **Far:** spire only.
- **Entry:** two lines meet at the spire's foot between equal walls.
- (corrected: fun) blocks within 150 m rise 4 m as you come, both sides alike, in solid.js's vertex step; the rail line runs ahead in step with your speed.
- 60k, 8 draws; new: glass, solid.
- **Accept:** mirrored picture differs only by bikes.

## 5. Spire (620→1555, y 40→62)
- **Centre (0,-883), one great body, dark against the haze, stepping in twice:** six-sided, radius 34 at y 39.5, 9 at y 400, six fins, seams .25 to 1.3 wide in the leader's colour (`uLead`). Shaft of light radius 3.5 to y 900. Haze share .15. Its top stands 22° up from the line.
- **Rings:** radius 60 (12 blocks, high 70), 108 (20, high 44), 24×30; outside 228/300/380/470 (25/33/42/52 blocks), 40×46, high 40/64/90/120. None west of x -300 beyond 228. (corrected) No block within 9 m of the road edge, and none with |x| < 30 between the axis and the spire: its foot must be seen from the start, and it is where the gate opens.
- **Ramp:** concrete skirts to the plate. **Rush:** fins every 12, both sides (6.9/s). **Far:** outer rings in haze.
- **Entry:** shaft fills the upper left, road climbs round it.
- 45k, 8 draws; new: veil.
- (corrected: was missing) **The gate:** the face towards the axis splits upright and opens to 34 wide, white, from the crest of the last straight on, whoever leads; it takes the winner in and shuts on everybody else (script.md 6, 7). It is the one bright picture of the race, about 40 % nearly white.
- **Accept:** spire on the axis; rings readable; ramp clear; the bank feels like hanging on a wall.

## 6. Long bridge (1555→2495, y 62)
- **Deck** 19 wide, 1.6 deep, black glass; no towers or piers. (corrected) **A piece is missing, s 1960-2060:** no deck, no rail, a ramp of 30 m rising 1.2 before it, bright cut edges, bolts beyond it so that it shows from 400 m; separate deck pieces that fly in for whoever is too slow. Rail lines #8fb4d0 at 1.2.
- **Rush:** floor seams every 24 (3.5/s) at .25; rail studs every 12 (6.9/s) at .35.
- **Storm:** sheet at y -60, 2400×1800; upright sheets 700 off, 400 high. Eight bolts of 30 `Beams`, .12 s, at most one in 3 s. Sheet lightning: only if time is left. Reduced effects: steady glow. **Far:** fire wall as an orange stroke.
- **Entry:** two lines into black, dim cloud 120 below.
- 12k, 8 draws; new: none.
- **Accept:** ≥85% darker than 40/255; no town lamps.

## 7. Fire wall (2495→2827; crossed at s 2701: x -1391, y 43.8, z -815)
- **Curtain** square to the road, 330 each side, y -60→150; sheets at -6, 0, +6, rising 9 m/s, core #ffd08a, body #ff6a1a, foot #ff2a1f. Opening 28×16 between black pillars with white inner edges. It has two halves, left and right of the road's middle: one open with a bright white rim, one a thin sheet you still see the road through; they change every 2.0 s, never in your last 1.2 s (play.md 3). Which half is bright must read from 200 m.
- **Rush:** rail studs every 12 (6.9/s), 120 embers. **Far:** red glow. Fog turns red s 2620-2760; air light radius 90 at the opening.
- **Entry:** wall across the view, small dark gate below.
- 8k, 7 draws, LOW one sheet; new: none.
- **Accept:** road beyond visible from 200 m; never whites out.

## 8. Red town (2827→3830, y 34→6)
- **Floor** y 3.9, glass at half strength. Road is a deck with red side walls.
- **Blocks:** seed 7, 560 tries in x -2020..-1170, z -820..90; 30/46/70/110×26/40/64/120, gaps ≥7, high 44/62/88/120/150; near the road ≥12 above it. Every fifth has a slab jutting 6, not over the road. One in six concrete. (corrected: was missing) One great block slides across the road at s 3000 and leaves one half free, a white edge 12 m high at the gap. At r5 (s 3680) the first white slab: 6 m high, as wide as the road, outside the corner, dead ahead.
- **Light:** no edge lines; 1-3 strokes per face, 4-18 long, .35 wide, one in ten #fff0e8.
- **Rush:** fins .8-3.5 high at w+2.5..6, gaps 6-19, mean 11 (7.6/s). Rail line 9 on, 4 off; unbroken outside bends.
- **Far:** taller silhouettes. **Entry:** canyon, a red face blocks the turn.
- 90k, 10 draws; new: none.
- **Accept:** highlight turns 90° between sheets, slides as you pass; no equal silhouettes.

## 9. Black floor (3830→4673, y 6→4)
- **Lake:** octagon, half axes 430×330 round (-1263,279), y 3.96, polygonOffset. Net 24 (3.5/s) at .35, finer 6 (13.9/s) at .10, gone by 60 m. Rim 1.2 high, white, (corrected) with round lamps in a row along it, all the same distance apart, as measured in the plan; without them the lake is an empty plate. A ring, radius 7, a closed curtain of white light 1.2 m high, wanders over it. Rail only .25 high. No solids.
- **Far:** red town behind, green ribs ahead, spire.
- **Entry:** red ends, white rim, then net, sky and six walls.
- 6k, 5 draws; new: none.
- **Accept:** walls joined to their images, on a phone too, where there is no mirror (riding-race.md, 6); soft beyond 70 m; no seam at the road.

## 10. Hall (4673→5302, y 5→20)
- **Ribs:** 52, every 12 from s 4680 (6.9/s). Half span 52+14sin(πt), height 46+10sin(πt), pointed, 1.4 thick, inner line #63ffb0 at 1.3. Columns 1.2×1.2×18 at w+4.5. Glass floor strips, 66 each side.
- **Drops:** 6 strings per gap, 40 high, none over the road below 6; soft `Beams`, top point first, pattern `glowC *= 1. - smoothstep(0.,.06,abs(fract(vT-uTime*.125+vK.x)-.5));` (5 m/s).
- (fun) 24 threads of white light hang from the ribs on one soft curve over the road, s 4700-5280, down to .6 above it; the lowest 3 m fall as light when a wheel cuts them. The green strings beside the road stay thinner and dimmer than these.
- **Far:** blue end. **Entry:** nested pointed ribs, drops between.
- 55k, 9 draws; new: none.
- **Accept:** ten ribs readable; no strobing in 3 s of film.

## 11. Old plain (5302→6403, y 20→30)
- **Floor** y 19.5, x ±420, z 345..900, squares of 40, lines .35. From s 5866 a solid causeway.
- **Solids:** 34 on the squares, 40×40, high 8/16/24/40, ≥30 from the road. (corrected) That leaves the place empty from the saddle: let ten of them come to 12 m from the edge, two on every straight, in turn left and right. #3f7dff×.10 in three steps by face, lines .8 at 1.2, 2 px grain ±12%, flicker 4%; both still with reduced effects.
- **Rush:** 2 m cubes at w+5 every 20 (4.2/s); at o1, o2, o3 a slab 6 m high and as wide as the road, outside the corner, outline when you are too fast, full white when ready. **Far:** terraces, spire.
- **Entry:** flat blue board, right angle.
- 15k, 6 draws; new: none.
- **Accept:** only right angles; thickest lines; faded blue.

## 12. Order and measure
Tokyo: kerb line, uDark, values. Field: glass road, rails, sky, ridden bare; then all eight as dark masses against haze (with every line switched off all eight places and the tower must still read), then dressed one by one in the order of DIRECTION.md.

(corrected) Plan order: *all* places as bare blocks, ridden and timed, before the first one is dressed. Pictures: entry at 1.35 m, the lens you play with, HIGH and phone LOW, plus one at 45 cm. Target from measured film stills (0-255): median 10-50, 55-85% darker than 40, .3-8% above 225; darks blue green (#0b1419).

## 13. Not checked
No picture, GPU, phone or frame time; nothing compiled. Whether eastart, signs, cards, clutter, train, trees need lampOn. Hall floor against lake rim (meet near s 4680).
