# Direction: VEKTOR's world

For the owner and for builders A, B and C. This page wins over all others. Detail: `script.md` story, `play.md` hands, `screens.md` screens, `sound.md` sound, `points.md` the switch, `../spec/` numbers. Paths from `src/game/`. Nobody has ridden any of this: every new value is a first guess.

## The owner, 31 December, 17:50

**"It should feel as though I'm living the movie. That's the end result needed."** This decides every doubt tonight. In practice:

1. **One take.** From the switch in the lobby to the ride through real Tokyo there is no menu, no loading picture, no cut to black, no page. What must load, loads while something happens. The only cuts are those of `script.md`.
2. **The world answers.** Tower, road, walls, light and sound react to what he does, within a tenth of a second.
3. **Nothing of a game in the picture** that he does not need in that second. Words appear once, then never again.
4. **Picture and sound breathe together:** dark before bright, silence before the hit, the bridge, the door.
5. **The test:** the whole ride is filmed from the player's lens, one picture each half second, with nothing explained. Somebody who built none of it marks every stretch: film, or game? Every "game" is mended before it goes live. A missing extra is better than a stretch that feels like a game.

## The idea

A switch in the lobby puts Tokyo out, one white line crosses the floor, and light draws the rider, then VEKTOR, then that world. Black glass, six riders, each drawing a wall of light behind him. On the horizon stands one tower, and it burns in the colour of whoever leads. Ride fast, snap through right angles, pass RED, and the tower turns yours. Win, its door opens, and you ride out through the light into the real Tokyo in the rain.

## The one loop

**Light fills you. Burn it to reach the next light.** Ride in another rider's light and your tank climbs. Hold Shift and you shoot forward to the next rider. Only two brave moments push at once: the snap and the leap.

## The arc of the race

Well ridden 78 to 81 s a lap, a newcomer about 99. Two laps, about three minutes. Foreign colour everywhere in the blue world: the leader's, RED at first.

| Place | You see | You do | You feel | Sound | Foreign colour |
|---|---|---|---|---|---|
| Start | RED builds alone, then the row, then you | wait | he is ahead | clicks, three lights | RED |
| Axis | black blocks, alike left and right; the tower dead centre | BURN | sucked in | hum rises | his tower |
| Spire | the road tips 17 degrees round the tower | stay high, fill | hanging on a wall | scale climbs | his seams |
| Bridge | two thin lines, a hole, one bolt | LEAP, burning | held breath | silence, landing | fire, far off |
| Fire wall | a curtain in two halves, one bright | take the bright half | dared | high tone on that side | orange |
| Red town | brushed steel, broken strokes, one sliding block | the gap; first SNAP | hunted | grinding | white strokes |
| Black floor | six walls crossing, doubled in the glass | wall or ring | free | tones left, right | all six |
| Hall | green ribs, 24 hanging threads | cut them | almost holy | glass ticks | white threads |
| Old plain | deep blue solids, white slabs | brake, **snap, snap, snap** | I am this machine | three rising tones | RED beside you |
| Last straight | lines sink, a white door over the crest | burn all of it | alone with him | hum, song | tower: his or yours |
| Out | white, then rain, umbrellas | ride on | I took it with me | rain | every colour |

**Lap two** is the same road, awake: a shaft of light from the tower, RED and AMBER beside you, bright half and gap on the other side.

**If you lose,** you see the winner ride in. The door halves rest for 0.8 s, you see wet Tokyo between them, and they shut 0.3 s before you stand. "0.41 s behind Red. Lost on the bridge." START AGAIN.

## Ten poster moments

All ten are pictures the player really sees. Riding lens: 1.35 m high.

1. **The lobby.** 2.0 s after the switch, from the side, he lies flat on the machine: `screens/3-change-strip.png`, last picture, chosen by the owner.
2. **RED is first.** Start. 45 cm, 3 m ahead of the row, looking back, fov 40.
3. **Two walls, one street.** Tokyo. Third view, 45 cm at your rear wheel, fov 62.
4. **His tower.** Axis. Riding lens. `screens/4-race.png`
5. **The leap.** Lap two, a cut of 0.6 s. Beside the hole, 2.5 m below the deck, fov 48.
6. **The bright half.** Fire wall. Riding lens.
7. **Six on the glass.** Black floor, lap one. Riding lens.
8. **The snap.** The lens swings round in 0.35 s, walls with true corners. `screens/6-phone-race.png` shows the moment before.
9. **The door.** 45 cm, 7 m behind, fov 40; rider black, 40 % white.
10. **Out.** Tokyo from the front, 45 cm, the white cut behind you. `screens/5-won.png`

## New in the riding

- **Grip and lean.** 42 m/s² sideways (street 16), lean there in 0.17 s, bends cost no speed: new `blade()` beside `bike()`, physics.js:174. The street VEKTOR stays exactly as it is.
- **The snap.** A white slab 6 m high stands outside the corner. Brake until it turns white (220 km/h), tap Space: 90 degrees in 0.10 s, speed kept.
- **The chain.** Hit the first and the next two are white at any speed: 220, 315, up to 410 km/h. Worth about 3 s a lap. On a phone the machine brakes for the slab by itself.
- **Following light.** The slipstream of sim.js:806, longer and visible. Walls never touch or stop anybody.
- **The leap.** By itself, 0.97 s in the air; burn over the edge for the push.
- **Barriers forgive.** 15 degrees costs under 4 %. A hard hit breaks you into points of light; you ride again after 1.8 s.

## Rules nobody may break

1. Dark first: at least 65 % of a picture nearly black, except door and rain. With every line switched off, all eight places and the tower must still read as dark masses against haze.
2. One foreign colour in a picture. RED and AMBER burn fully; GREEN, BLUE, ROSE at half, except on the black floor.
3. Few lines, white in the core. Wet glass doubles everything, on a phone too.
4. White means "here". What asks for a deed stands up. Nothing is painted on the road.
5. One thing to do in a place, never two at once, never a punishment.
6. The lens never shakes, bobs or overshoots, until the rain.
7. Never an empty white, never a frozen picture.
8. We never touch the song's volume, cover the player or touch adverts.
9. The normal game stays the same: recorded before the first edit, compared after every step.
10. Everything is our own: no emblem, name, character or copied shot. Stills are private study.
11. No file has two owners (`../spec/order.md`). The wall's shader, `render/fx.js`, is now B's.

## Today: building quietly from 15:00, all of it from 17:30

The owner: **"By evening, I want [this world] fully built out. That is the priority for the evening"** (11:21) and **"You can properly build post 5:30 pm in terms of resource allocation. Don't burn on high until then for sure"** (11:48). And at 14:45: "if you want to start building at low burn, you can start building at low burn from 3 pm". So: from 15:00 real building, but never more than one builder, one job after the other, until 17:30. From 17:30 three builders and one judge who builds nothing, on this alone. The judge checks each step while the builders do the next. Nobody goes on over a red check. Fast by working side by side, not by skipping looks. Effects: **`../fx/keep.md` first** ("It should basically feel like I am living the movie", the owner, 11:57), then `../fx/audit.md` for what replaces the rest, `EFFECTS.md` how (when done).

**15:58, the owner: "You can pump up the pace a bit now."** B begins now with switch and lobby (`wt/world-b`), C as soon as the riders' files are there. A is already past snap and chain.

| Time | A: rules, engine | B: picture, pages | C: riders, then places | Check; owner |
|---|---|---|---|---|
| 15:00, one builder, low burn | recording first; read `wt/v-map` and `wt/v-ride`; `blade()`, `light.js`; six riders, guards, lens; hooks for B and C; **then straight on: snap and chain, lamps out and kerb lines, so that a dark ride through Tokyo exists**; field joined, hidden, bare | rests | rests (his picture is drawn beside it) | tests 0 to 5; normal picture identical. By 17:20 a written job for each builder, hooks in place, so that nobody reads for half an hour at 17:30 |
| 17:30 | what is left of snap and chain, leap, halves, block, bank | lamps out, kerb lines; the wall | helmet and suit after `RIDERS.md`, bound to the bones | **17:45: first dark ride through Tokyo** |
| 18:30 | the change: rows of light, entrance, hit; ten first sounds | switch, letters, column, songs; the light that draws, plates that close | six patterns; eight dark masses, one file per place (`render/field/<place>.js`) | laptop: frame rates. iPhone memory with both maps. **20:00: the switch and the race in Tokyo, live as soon as right** |
| 19:30 | finish, white, Tokyo warmed; rivals' pace | glass road, rails, sky; door, cut | axis, spire | chain at 410 never hits a barrier; all six at s 3830 within 1.2 s |
| **20:45** | **two laps from the switch to Tokyo, all of it, plain where not yet dressed** | | | **the owner gets it to ride, on a hidden address** |
| 21:00 | losing end, quick restart; handwriting; what the owner says | red town, slabs, bridge, fire wall | black floor, hall, old plain | each place goes in when the judge says so; door at 95, 110, 120 m/s; film for strobing |
| 22:15 | ten races, tuning | rain, corrections | phone, LOW, reduced effects | **22:30: every place dressed** |
| 22:45 | all tests | no network | six pictures beside six stills | **live when it is right, about midnight** |

**The owner, 11:52: "I would ideally want everything rideable to be a little faster and earlier. But quality and polish first."** So rideable comes early and plain, polish goes on until it is right, and no hour makes anything go live.

**The riders are settled (the owner, 15:47: "Riders look right").** The figure of `../riders/new/rider-for-you.jpg`, rules in `../riders/STUDY.md`, files for the game in `../riders/new/GAME.md`. The armour of `RIDERS.md` is out; from that page only joints, fit to the machine and triangle limits still hold. Whoever builds keeps: slim body, one unbroken drawing of light from collar to boot, V on the back.

**Variants (the owner, 15:49: "Add a few variants with the suit and helmet").** The player chooses in the lobby, one row under the colours: SUIT: FULL, BLADE, LINE, SHADOW · HELMET: DROP, VISOR, BLADE · rider: man or woman. Any with any colour, all open from the start; WHITE comes with the white machine. Kept in the settings, seen at once on the figure (light redraws in 300 ms), used in the race, entrance, win. Rivals wear their own (table in `../riders/new/GAME.md`); if you take RED's colour, RED takes yours. B builds the row, C the figure. Phone: three taps wide, no scrolling. If time runs short: the helmet choice waits, the suits do not (they are only lines).

**The white machine, tonight, a must (the owner, 14:50).** What it is: PLAN.md, "The white one". First in Tokyo and first in the field, any order, kept in `light.wins`, unlock it.

| When | Who | What |
|---|---|---|
| from 15:05, by 18:30 | laptop, new file `render/bikes/vektor-white.js` | VEKTOR's bones and joints unchanged, so that rider, riding and tests hold; own calmer covers, thinner rings, white satin, pure white light; near and far, VEKTOR's triangle limits |
| 18:30 | B, with the lobby | the covered shape far back on the glass, two short lines, one per race |
| 19:30 | A, with the finish | the two wins saved |
| 20:45 | C, with the six patterns | the white suit: same body, drawing dark on white; white wall |
| 21:30 | B | the moment: dark, six colours into one white line, the cover falls, light draws the machine, 10 s, can be skipped |
| 22:15 | judge | beside VEKTOR: at one glance another machine, older and finer; not VEKTOR painted white |

If the laptop has not answered by 18:30, C makes the machine and the old plain goes. The scene at the start goes before this does.

**The laptop has the white machine (standing at 15:48, `render/bikes/vektor-white.js`, one more round) and the tower with its gate (`render/field/tower.js`), from 16:00.** C only places the tower.

**Since 16:50 the laptop also has:** all eight places of the field (dressed 16:30; `render/field/{fire,red,hall,axis,old,floor,bridge,stuff}.js`), the white machine's seat, the hit (`gone.js`, after `fx/HIT.md`), the cloth (`cover.js`). **So C has only the riders:** suits, helmets, man and woman, the white suit, their play while riding. A joins places, tower, white machine. B: lobby, display, cards, dark Tokyo, `ends.js`, `switch.js`.

C owns `render/bikes/vektor.js`, `render/helmet.js` (VEKTOR's part), `render/saddle.js` only for his body, and the files of axis, spire, black floor, hall and old plain; the rest stays as in `../spec/order.md`.

**If time runs short, drop from the top:**

1. start scene, then the cut in the leap
2. wandering ring, then the high bank's tank
3. the pulse's tune
4. handwriting of BLUE, GREEN, ROSE
5. sheet lightning

**Never drop:** riding and lens; snap and chain; dark masses, wet glass, hot walls; the switch exactly as the owner chose it (`points.md`); the riders; the white door. The added light comes second: without it the switch already works. If by 22:45 not all eight places are dressed, the field stays hidden and the owner gets it by private link; Tokyo and the switch go out.

## Where we did not follow the critic

- **Tokyo's strokes of light** go to s 7860 to 8620. His stretch, 7000 to 7800, is the tight spiral.
- **Chain times** recalculated on the real road: 2.5 and 2.1 s between corners. Red town's last corner must be widened to half width 11, or the snap does not fit.
- **Posters.** He wanted one cut added. We changed all ten to lenses the player has.
- **The losing end** hangs on the moment you stand still, not on a clock, or it breaks at other speeds.
- **The switch** stays orange, as in the picture the owner chose. No tower in the lobby.

## For the owner

- Tokyo is one lap, about 2:20. Two would be 4:45.
- `screens/` holds drawings, not the game. The race pictures come from a quick 3D sketch.
- Nobody has heard the sounds yet. They need your ear at 20:00.
