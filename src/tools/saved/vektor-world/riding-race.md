# VEKTOR race: riding and race

Paths under `src/game/`. Where this file and `../direction/` differ, `../direction/DIRECTION.md` wins. Figures come from my node scripts: the game's `speedProfile`, and a prototype of `blade()` on the real road. No picture, browser or test suite was run. The field must be joined first.

**Joining it (corrected: was missing).** `field` goes into `DEFS` (track/circuit.js:12) and into a new `HIDDEN` list, **not into `MAPS`**: `MAPS` fills the menus and the free drive sheet of the normal game (Customise.jsx:71, Races.jsx:61, Shell.jsx:543, Roam.jsx:88, map.js:69, goals.js:7). `sketch` (circuit.js:39) must walk `MAPS`, or every player pays for the field's roads. `GATES` (routes.js:104) needs an entry for it. `data` in track/field.js:60 returns nothing yet: LOOKOUT, GROUND, HOME, ATTRACT, SECTORS, SCENE and the empty lists. `standAt` (render/world.js:734) needs a lamp to fall back on. A trial of all this lies in `/tmp/claude-0/s/358011932596/scratchpad/night/mapjoin/` (`data.mjs`, `src/game`); read it, do not copy blindly.

## 1. Where the rules live

New file `light.js`, no three.js: `RIDE`, `LIGHT`, `RIDERS`, `LIGHTS`, `leanFor`. **No flag in cfg**: the race id carries everything.

```js
export const LIGHTS = [ // not in ROUTES: that would raise "Races found"
 { id:'light-tokyo', map:'tokyo', name:'LIGHT WALLS', kind:'circuit', light:true, from:0, laps:1, ways:[], traffic:0, police:false },
 { id:'light-field', map:'field', name:'LIGHT WALLS', kind:'circuit', light:true, from:0, laps:2, ways:[], traffic:0, police:false }];
export const LIGHT = tuned({ ...CARS.vektor, grip:42, aero:.0004, brake:38, electric:70, kw:429.3, cda:.35, top:120, speeds:[0,480], bite:1.2, pop:0, ride:RIDE });
```
Make it once, unfrozen (`getaway` writes on it, sim.js:274). `tuned()` sets `tank`; without it `fill()` gives NaN (:705).

- `track/routes.js:87` `raced`: in mode `race` look in `LIGHTS` first (id and map). `planOf` (:94): `len = L` for `r.light`. **Never `full:true`**: `S.route` would be null (sim.js:95) and laps, traffic and police ignored. Records get their own key (config.js:332).
- (corrected: were missing) `sim.js:102`: `shutBehind` 0 for `way.light`. Otherwise a barrier is drawn right across the road 81 m before the line (render/races.js:111) and every lap runs through it. No yellow case files: on a route they do not count (sim.js:997), but the picture draws them all the same (render/world.js:598). `inked` off. Each entry of `LIGHTS` names its own sky and weather (places.md); `dressed` (Races.jsx) only knows rain today.
- (corrected: was missing) The plan wants the race in the race menu beside "Three of a kind": one card of its own beside `ThreeCard` (Races.jsx), only for Tokyo, outside `ROUTES`.
- `sim.js:94`: car = `LIGHT` for such a race (resolve `way` first); set `S.light`. `:97` laps: `(way.loop || way.light) && ...`. `:1135`: do not replace `S.car` while `S.light`.
- All six share `LIGHT`: tune, Balanced/Real, rain change nothing.
- `physics.js:174`: `if (car.ride) blade(...); else if (car.bike) bike(...)`. `bike()` stays untouched. Guard the nitrous at :154 and :168 with `car.ride ?`.

## 2. Numbers

| | street VEKTOR | this race | reason |
|---|---|---|---|
| Sideways grip | 16.1 | **42 m/s²** + .0004 V² | sets the lap time |
| Radius at 150 / 250 km/h | 103 / 267 m | **41 / 110 m** | under half |
| 0-100 / 200 / 300 / 400 | 2.2 / 5.3 / 12.2 s / never | **1.8 / 3.7 / 6.0 / 11.6 s** | 16 m/s² to 252 km/h, then constant power |
| Top | 378 | **437 km/h** | air ends it; field reaches 426. Rivals stop at `top` 120 = 432 (corrected) |
| Stop from 150 / 250 / 400 | 250: 123 m | **23 / 61 / 141 m**, 1.1 / 1.8 / 2.6 s | half of street |
| Lean | 59 to 61° | **55°**, rear shell +3° | plan |
| Upright to 90% lean | 0.3 s | **0.17 s** keys, 0.10 stick; drawn 0.23 | 12 m at 250 |
| Side to side | 0.60 s drawn | **0.24 s**, drawn 0.32 | |
| Nitrous | 8 m/s², +12 m/s | **14 m/s², +14 m/s**, no purge | a surge, same burn |

(corrected) 55° is *less* than street VEKTOR on Balanced, and the plan says both "up to 55" and "deeper than the other bikes". Both cannot hold. Build 55 as one number, then look at it beside a street bike in the same bend; if it looks flatter, 62 with rear shell +2, provided tyre and rider stay clear. The lead decides on that picture. Lean cannot follow from physics (42 m/s² needs 77°): `leanFor(u) = .96·sin(π/2·u)`, `u = lat/grip`, for you and rivals.

```js
export const RIDE = { on:6, soft:.45, off:10, flip:14, stick:16, bite:18, share:.35, late:.12, sink:.06, back:30, swing:1.22,
  turn:4.2, least:.35, reach:50, kick:18, kickT:.4, surge:14, over:14, rub:{ ...RUB, cost:[.01,.10] }, build:1.8, out:14 };
```
`blade()` in this order (new state on B, only here: `h, sw, swT, kt`):
1. `h` follows `want`. Keys, per second: `on·(soft + .9·min(1, 2.5|h|))` going in, `off` back, `flip` across the middle; stick and tilt `stick`. A 0.1 s tap at 250: 1.6 m aside after 1 s.
2. `g = grip + aero·V²`: no tyre heat, `env.grip` or `load`. That is "glued".
3. `lat += (h·min(g, V²/6)·(1-|sin β|) - lat)·(1 - e^(-18dt))`.
4. `stop = stopAt·brake·max(share, √(1-u²))`; 12% comes late with `dive`. Braking takes nothing from `lat`; bends cost no speed.
5. **Hand brake** above 8 m/s: side = steer, else lean. β goes to 70° at up to 4.2 rad/s, no drive, brake at least 30 m/s². It lasts at least 0.35 s. Released: `V *= cos β`, then travel turns to the nose, `m = clamp(14β, ±50/V)·dt; phi += m; beta -= m`, and 18 m/s² extra for 0.4 s with gas on. Drive is times `1-|sin β|`.
6. `V`, `r` (with `env.cam`), `phi` as in `bike()`. `wheelie, up, spin, bog, wob = 0`. Fill `af, ar, loadX, loadY, long, bars, steer, delta` as `bike()` does.

From 200, held 0.4 s: 66° broadside, 62 km/h at release, straight 0.5 s later at 101, turned 71°. At best 0.15 to 0.5 s quicker than the clean line. Without the 0.35 s and 50/V limits a stab won 1.1 s **a turn**: keep them.

## 3. Lap times

Tightest line radius: field 29.6 m, Tokyo 26.5 m.

| | street, ideal | this spec, ideal | ridden: expert / 95% / keys 92% |
|---|---|---|---|
| Field 6603 m, no snap, no surge | 124.0 s | **85.0 s** | 2 laps **173 / 181 / 188 s**; second lap 84 / 88 / 92 |
| Field with the snap chain (computed) | | | one lap 74.5 (100 %) / **77.8 (92 %)** / 81.1 (85 %) s; four single snaps at 220: 80.6. A newcomer without snap or burn: about 99 s |
| Tokyo 9965 m | 198.3 s | **132.6 s** | 1 lap **135 / 141 / 147 s** |

**Tokyo cannot do 80 to 95 s** (380 to 450 km/h on average). So one lap, about 2:20; two would be 4:45. (corrected) The plan says two laps *and* about three minutes: that is impossible on this lap, and the only closed loop there, the Tower Ring, is 1.3 km. One lap is our choice; the owner must be told.

## 4. Sim guards, all `if (S.light)`

- Rain: `wetAt` (sim.js:249) false; after :887 `env.grip = env.brake = 1; env.wet = false` (kerb goes too; before `hands()` reads it); skip the daze at :898.
- :837 `inp.wheel = false`. :858 no spin, no bog; a perfect start keeps its kick.
- `hands()` (:793): lag 0.20 for 0.36, gain 4 for 2.8.
- `hurt` (:393) returns 0: no wreck.
- **Barrier:** give `glance` (hits.js:116) `RIDE.rub`: 3.6% of speed at 15°, 6.2% at 30° (today 7.1 and 12.8). `shaken` (hits.js:188) returns after `B.touch`: no wobble. `thrown()` (:427) stays: steep and over 17 m/s into it.
- **Riders:** the lean-past branches of `contact` (:487) and `between` (:518), no speed condition; if `|dx| < .5 m`, the one behind is held to the other's speed + 2 m/s. No `graze`, no `strike`.
- **Break and rebuild** (picture: points of light that fly on and stream back, `../direction/points.md`; the times stay): `fall()` emits `shatter`; own branch in `fallen()`: burst to 0.15 s, V = 0; cubes fall to 0.6; frame lines to 1.2; body to 1.8. At **1.8 s** `still(14)` along the road, 1.5 m off the barrier, `S.safe = 1.2`, no `S.again`. Rivals never meet a wall, so they do not break.
- `stepDriver` :314, :337: `RIDE.over`, `RIDE.surge` for `NITROUS.top`, `.shove`.
- After the flag (:873): throttle 0, brake 38 m/s² from s = 300 - V²/76, at rest at s 300, x +3 (in Tokyo as before, about 180 m). **Only if you did not win (corrected):** the winner keeps the throttle on both maps, for that is the way out (lobby-music.md, 8). Rivals: `cap = √(56·max(0, S.end + 260 + 9·place - d))`. Straight there: 630 m, Tokyo 378 m.

## 5. Six riders

Grid as in sim.js:121, `d = -12 - 5i`, `x = ±2.6`; you are sixth, at -37. Leave `RIVALS` and `GRID` alone. Foes = `RIDERS` minus your colour, `idx` = order, `manner`: new entries, RED after kurogane, AMBER after mira. Whoever wears RED or AMBER gives that part to ICE.

| (corrected) | hex | nearest place |
|---|---|---|
| ICE, chosen at first | `#8ff2ff` | axis 18 |
| RED | `#ff1c22` | red town, fire |
| AMBER | `#ffae00` | fire |
| BLUE | `#2250ff` | old plain |
| GREEN | `#1aff1a` | hall 60 |
| ROSE | `#ff3dc8` | red town |

(corrected) This is the one list for all three files; the lobby had six others, two of them only 28 apart. Distances by `apart()` (field.js:38); closest pair 67; the project's limit is 45 (`FAR`). Where a rider is close to a place, the wall's white core carries him. Bodies all `#0e0e11`.

`render/world.js`: `field()` :108 and `wears()` :109 return `RIDERS` with `line`; :145 must compare `line` too; `trail()` :366 takes each rider's `line`; `leanOf` :359 uses `leanFor`; `heavy` (ride.js:24) takes gain 22 and cap 8 here, 11 and 3.3 elsewhere.

Real sim, three rivals, scripted player: NORMAL at 92% pace the first rival is level, at 97% you win by 2 to 3 s; HARD 92% loses by 2.4 s. `racers.js` gets new manners for this race (play.md 6): `extra` RED +.004, AMBER 0, ROSE -.010, GREEN -.015, BLUE -.020.

## 6. Light walls (only in `render/`)

- **Height (corrected) 1.15 m**, one and a half wheels as measured in the plan (tyre 0.76, today 0.72): 0.95 at the bike, full after 0.35 s. The riding lens sits at 1.35 m (below), 20 cm above it, so you look over every wall; the clear middle does the rest. Within 3 m of the lens a wall fades to a fifth. Check it behind five walls.
- **Length 5.0 s**, about 390 m (free drive 3.2 s). `createRibbon(144)`: a row every 36 ms, as today. On LOW 96 rows and 3.2 s. Do not mix the two. Life stands in `trail()` **and** `fade()`.
- **Thickness 0.11 m**, as now. From 2 m/s; rivals' to 420 m (now 260, :575).
- **Brightness (corrected: it had a bright top only, the very fault the plan names).** Linear, times colour, `u` = 0 at the top, 1 at the road: upper line `1.2·exp(-((u-.06)/.02)²)`; clear middle .06 at u .35 to .45, rising to .3 at .65; **lower band, the brightest, `1.9·exp(-((u-.84)/.045)²)`** (bloom's cap, post.js:78); .35 below it. Line and band go three quarters to white in the core. Cover .10 (now .3), .04 in the middle. A wide soft glow on the road beside it: `pools`, as today (render/world.js:367). Design values: hold them against the plan's shares.
- **Ripple:** each picture test your step, and riders within 60 m, against the rows (not your own newest 1.5 s). One `vec4` per wall: point and time. In the fragment shader only: ring at 14 m/s, wavelength 0.9 m, +60% light, gone in 0.7 s. `onWall(idx, side, V)` once per crossing, for the tone.
- **On LOW (corrected: was missing)** there is no mirror (config.js:322), so everywhere the rail or kerb lines and the nearest wall are drawn a second time, upside down and at a third; on the black floor all six walls. At most 6 draws more.
- **Cost:** 6 draws, 5148 triangles, 69 KB uploaded a picture, more in mirrors. Fill **not measured**, budget 0.6 ms laptop. If over: fewer rows on HIGH too. Reduced effects: no ripple.

## 6a. The lens (corrected: was missing)

Only `if (S.light)`; `behind()` (render/lens.js:9) stays as it is for everybody else.
- **Chase:** 1.35 m high at every speed (today 2.1 falling to 1.5), 5 m behind, looking 3.4 degrees up, so that the horizon lies 45 % from the bottom; field of view 55 to 70 with speed. In the leap the lens rises half as much as the bike (4 m) and stands at 1.0 m over it. From the winner's line it sinks to 45 cm by s 500 and falls back to 7 m. Set at `hW`, render/world.js:461.
- **Even as a machine:** no `cam.bob` (:437), no `shiver` or `S.shake` (:463-465), no nod, joint or tremble (`shaken`, :484-487), no blow (`punched`, :483). Roll and turn stay, without overshoot.
- **Third view:** 45 cm off the road beside the rear wheel, in the place of `far` in this race (`CAMS`, engine.js:45), key C. It ships with the first race.

## 6b. Sound (corrected: was missing)

The machine's hum exists (motor/specs.js:133). In this race at .6 of its level, so the music leads. `onWall` = one soft tone, panned to its side, at most five a second.

## 6c. One thing to do in each place

A gain if it works, never a punishment; rivals obey the same clock. Details and windows: `../direction/play.md`. Tank = `fill()` (sim.js:705), `u` = 0 to 1, full = 3 s of burn. **Only snap and leap push** (`kt` of `blade()`, 18 m/s² for 0.4 s). **There is no leap in the game today:** `S.airT` (sim.js:722) only counts light springs over a crest.

| Place | s | Rule |
|---|---|---|
| Axis | 0-540 | burn; rail lines run ahead in step with speed; blocks rise 4 m as you come, both sides alike |
| Spire | 752-1423 | `bank: 10` on `ring`, `bank: 1` on `out` (track/field.js:22-23) gives .306 rad, computed, with track/build.js untouched. 3 to 6 m outside the middle fills .055 a second. No push at the end |
| Bridge | 1960-2060 | gap. Above 70 m/s a drawn arc, `lift = 16u(1-u)`, by the `lift` of `seat()` (render/world.js:188), for rivals too; no steering in it; soft landing. Burning over the edge = push and a wave of light. Slower: the deck builds itself, about 1 s lost |
| Fire wall | 2701 | two halves, one open and bright, changing over every 2.0 s, never in your last 1.2 s. Bright: tank .2. Other: heat only |
| Red town | 3000 | one block shuts one half of the road and stands still at least 2.5 s before anybody arrives; within .95 m of its white edge: tank .16. Its front slants 20 degrees. r5 (3647-3710): the first snap |
| Black floor | 3830-4583 | rivals leave the ideal line, each on a slow wave of his own up to 9 m aside, or six walls never cross. A ring, radius 7, a closed curtain of light 1.2 m high, wanders at s 4250: tank .25 |
| Hall | 4700-5280 | 24 threads of light hang from the ribs on one soft curve down to .6 m; your wheel cuts them: tank .03 each, clean run .1 |
| Old plain | o1, o2, o3 | the snap and its chain, section 10 |
| Tokyo | 7860-8620 | 24 upright strokes of light 1.2 m high on the bay, 33 m apart, tank .03 each; kerb lines run with your burn. (s 7000 to 7800 is the tight spiral: nothing there) |

Tank no longer fills by leaning in this race (sim.js:911). `o.passed` (sim.js:809) is cleared at 15 m distance, or each rival pays once only.

## 7. Tests, `test/light.test.mjs`

0. **Before any edit** record per tick `d, x, V, phi, lean`, rivals' `d, V`: 5 bikes, 3 cars, Balanced/Real, dry/rain, race/brawl/roam, 3 seeds, 60 s. Afterwards identical.
1. 90% lean ≤ 0.20 s on keys at 150, 250, 400; drawn ≤ 0.26; 55 ± 1°.
2. Radius 41 ± 2 m, 110 ± 5 m, under half of street.
3. 0-200 in 3.7 ± 0.2 s; 250 to rest 61 ± 4 m; top 430 to 445.
4. Rain and dry identical, rivals too; `B.wheelie` 0 with the key held.
5. Swing from 200, 0.4 s: β 60 to 70°, under 3° within 0.7 s, then 90 to 115 km/h; saves at most 0.6 s in r2, r5, o1.
6. Barrier at 200: 15° under 4%, 30° under 7%, no fall. 80° at 120: riding again at 1.8 ± 0.05 s, hp 1.
7. Field, 2 laps, 150 to 205 s; Tokyo 130 to 152 s; at most 6 wall touches on keys, stick 0.
8. Straight at 400: within ±1.5 m for 5 s on keys, stick, tilt.
9. (corrected) No barrier across the lap, no case file, normal menus list the same maps as before; bridge slow and fast, both halves of the fire wall, the block from every side: never stuck, never a fall.
9a. Six VEKTORs, six lines, distances ≥ 45; no cars, police or NaN; six seeds; rivals finish while you stand.
9b. Ten NORMAL races at 92 %: all six cross s 3830 within 1.2 s on lap one; end within 3 s.
9c. Lost at 95, 110, 120 m/s: at rest at s 300 ± 1 m, door shut 0.3 s before.
10. Sim identical with and without walls; 6 bands; ≤ 1.2 m (corrected); gone 5.1 s after a stop.

## 8. Readers corrected

- The spec needs no new name: grip, brake, top are in the key (sim.js:49).
- `stepBody`'s key wind-on does **not** shape a bike: `bike()` uses `want` (physics.js:360) and overwrites `B.steer` (:369).
- After your finish rivals get your frozen time (sim.js:365): read gaps from `standings()`.

## 9. Not checked

Tyres hovering 4 to 6 cm at 55° (reader's figure; needs a race-only `broad`), looks, frame time, HUD, walls in mirrors, five rivals at once, the crest at 2488 m (drops at 20 m/s² flat out).

## 10. Lead's decisions (10:25). These win over everything above

- **Tokyo: one lap.** Settled. The owner is told.
- **Lean:** build 55 as one number, make a second build with 62; the picture decides (lead).
- ICE is chosen first. RED and AMBER are in (section 11).
- **The snap: the right-angle turn, the sign of this world.** At r5 alone (it teaches) and at o1, o2, o3 (the chain), as a list of corners in the map's data: s, which way, zone, slab.
  - **Sign:** a slab 6 m high and as wide as the road stands outside the corner, dead ahead. Dark with a white outline while you are too fast, full white when you may tap. Nothing is painted on the floor.
  - **White at 220 km/h**, on both laps. After a hit at o1 the next slab is white at any speed (`B.chain`), after a miss it asks for 220 again. RED snaps four of four, on EASY he breaks his chain at o2; AMBER three; the rest two.
  - **Zone:** the stretch in which a true corner fits between the barriers, computed on the real road: 7.5 m from the middle, 14 m from 8 m inside, 2.5 m from 4 m outside. Tap in it = turn at once; up to 0.30 s before it = turn at its front edge, counts in full; up to 0.6 s = the same without push, chain holds.
  - **Turn:** within 0.10 s nose **and** travel take the heading of the straight behind the corner, speed kept, push, clean tone, a true corner in the wall, the lens follows in an arc of 0.35 s without a jerk. You leave as far from the middle as you came if that fits, else as far out as fits (play.md 3). Position runs on unbroken; `phi`/`beta` come from the world heading, never from a jump in s or x.
  - **Not tapped:** under 150 km/h an ordinary bend; over it the zone's end catches you: same turn, broadside, sparks, 110 km/h, chain broken. Never the barrier. On touch the machine brakes for the slab by itself.
  - **Road:** `rd` and `r5` get half width 11 (track/field.js:36-37). At 9 no true corner fits there from the middle.
  - **Tests:** x = -8, -4, 0, +4 (r5: +3) at 150, 220, 315, 350, 410 km/h: heading right to 1 degree within 0.12 s, never through a barrier, speed after >= speed before, never NaN, never stuck.
- **The start of the lap must be quick to understand:** nothing explains itself in long texts. One word, once: BURN at s 120, LEAP at s 1650 (no key), SNAP before r5, each with its key.

## 11. The six colours, final (the owner, 10:18: "Amber or red must be a color that would be there"). This wins over every other list
ICE `#8ff2ff` (chosen at first) · RED `#ff1c22` · AMBER `#ffae00` · BLUE `#2250ff` · GREEN `#1aff1a` · ROSE `#ff3dc8`. GOLD, ORANGE and VIOLET are out. Closest pair 67 (limit 45). RED and AMBER are the two strongest rivals: always the nearest to you, unless you wear one yourself. RED in the red town and AMBER at the fire wall: the nearly white core of line and wall carries them there (wall core at least three quarters to white), look at a picture. BLUE is dark to the eye: lines 1.3 times brighter, white core.
