# The lobby that turns over, and its music

Paths from `/home/user/home/src/src/game/`; `Shell` = Shell.jsx, `world` = render/world.js, `engine` = engine.js. **New** = to be built. No browser was used.

## 1. Base

**New: a room of its own.** Lights fall in the old garage; in one black moment the picture cuts to a stand far from every map. Same look on every map; Tokyo is laid behind it unseen. In `showroom()` (world:736), mode on: stand `{x:6000,y:300,z:6000,h:0}`; hide `place.root` and sky, again after `move()` (world:820).
- `lineFloor`, 90 x 90 m, in the scene, not in a place, left out of the mirror. Copy the mirror reading with its `< 1e3` guard (render/lib.js:543-549).
- AUTO on a phone is LOW, which has no mirror (config.js:322, 327). In this room use size .35 there: only the bike is drawn.
- `standAt` reads lamps by district name (world:734): fixed `#bfe6ff` here.

**New: settings laid over, never written.** `line.js`: `DEFAULT_CONFIG.line = {on:false, colour:0, place:'tokyo', music:true}`, checked in `getRaceConfig` (../lib/store.js:54). `lined(kept)` gives a copy with VEKTOR, race, map and route of the place, works paint, no livery or tuning, no police, `radio:'songs'`, `artist:'line'`, `shuffle:false`, `music:line.music`. Off: the same object back.
- Shell:213 holds `kept`; `cfg = lined(kept)` serves everything else.
- `update` (Shell:244), mode on: drop every key `lined` sets; `music` goes to `line.music`. Direct writers `arrive` (313) and `keep` (395) change nothing.
- First throw: `line.music = kept.music`; music off stays off.

## 2. The switch

Last child of `.rl-top` (Shell:576), in the corner itself, so it stands on the same pixel in both lobbies; that header stays mounted in both lobbies, its links hidden inside.
- `role="switch"`, `aria-label="VEKTOR world"`. A light tube 64 x 24 px with knob, on a plate 220 x 52; beside it **VEKTOR** over **World off** / **World on**. Laptop tooltip: "One machine, its own world. L".
- Laptop, sideways phone: in that row, right of the links, 52 px high (44 on a phone).
- Upright phone: `.rl-top` spans the width, no pointer events except its children; switch `position:absolute; top:58px; right:0`, opposite the name, about 150 px wide.
- Off: line `#8ff2ff`, back `rgba(10,20,24,.88)`, a glint every 8 s. On: orange `#ff8839`, the room's one foreign colour, the way out.
- Turning on waits for `ready && !want && !laying` ("Loading"). It closes every open panel.

## 3. The change: T = 0 is the click

**The owner chose this table (Thursday 11:15). `../direction/points.md` adds particles on top of it and changes nothing in it.**

Our pulse: 120 a minute, a beat is 500 ms. Sounds are ours (audio.js:140).

| ms | Picture | Sound |
|---|---|---|
| 0 | Knob over in 120. Old panel out, bottom row first, 4 steps of 125 | click, pulse, `songs.play()` in this click |
| 0, 125, 250, 375 | All beyond 90, 60, 36, 18 m dark; exposure x 1, .8, .55, .3 | thuds 220, 165, 110, 82 Hz |
| 500 | One black frame, cut to the room | low boom |
| 500-700 | One line of light crosses the floor | rising tone |
| 700-1000 | Net spreads from it to 44 m, black glass shows | |
| 700-1420 | Bike lines run out from the staff round the rider | entrance's own |
| 1000-1500 | Name, COLOUR, PLACE, START drawn as lines, 125 apart, 60 % bright, usable at once | ticks, rising |
| 1340-1880 | Skin closes; rear ring at 1880 | hit |
| **2000** | **Front ring, all lines full, music slit in, 20 ms buzz** | **bass full** |
| 2660 | Bike at rest | |

- **Rows:** new uniform `uRows` (x, z, radius; default 1e9) in `fogged()` (render/lib.js:111), which most town materials call. Exposure catches glows and sky: multiply at engine:405, rewritten every frame. Not `uFade`: it ends in violet (render/post.js:60). (corrected) `uRows` and `uDark` (places.md, 2) both go into lib.js and are two things: `uRows` blackens everything in the garage, `uDark` puts out lamps and signs on the road. One builder adds both, `uRows` as a plain product, 1 at its default.
- **Machine:** the entrance exists, 2.6 s, rings at 1.82 and 1.94 (entry.js:4, 39, 41). Start it 440 ms in: new `from` where `waits()` sets `E.begun` (render/entrance.js:104); its sound takes one already (arrive.js:5). Force way `garage` (entry.js:129).
- **No hitch:** it waits up to 1.3 s for the near body (entrance.js:9). Build VEKTOR first in `world.spare` (world:818). If late: hold floor and pulse, start on the next beat; from 500 the letters follow the entrance's clock, not timers.
- **At 500 send only car and paint.** Mode, rivals, map after 2660: a new map cuts the entrance off (engine:593, world:820).
- Any press ends the entrance (engine:452): lines full at once, the press counts.

## 4. In the room, and nothing else

Column as before. No links, cars, Records, More, Photo, Customise, `Wait`.

- **VEKTOR**, outline letters.
- **COLOUR**, six of 44 px, cut corners, name of the chosen one. Bike lines out 90 ms, new colour on 240, no overshoot. Tones 1 to 6 of a scale. (corrected: one list for all, from riding-race.md 5; the old ICE and WHITE were 28 apart, the limit is 45, and GREEN was the hall's own colour) ICE `#8ff2ff` (chosen at first), RED `#ff1c22`, AMBER `#ffae00`, BLUE `#2250ff`, GREEN `#1aff1a`, ROSE `#ff3dc8`; rivals get the other five. `paintFor` (config.js:213) sets `line`, `stripe` and its key; `--signal` follows.
- **PLACE**, two cards, each lap drawn as a line: TOKYO (chosen), VEKTOR FIELD (hidden until it can be ridden). A light runs the lap once, 420 ms, low double tone.
- **START.** Line runs round 180 ms, press fills it; an octave down. Waiting: LOADING, the outline is the bar.
- **Music slit:** title, artist, play, next, bars.
- The bike stands; a light walks the floor ring in 12 s, the lens swings as today (world:739).

**Light** (`angles.md`): 65 to 85 % of the picture below 40 of 255, middle 15 to 35. Net .1, gone by 44 m; ring 1.35 (glow from 1.0, capped at 1.9, post.js:77-78).

**Contrast, computed** on `#0a1418` / with a white line behind the 88 % panel: text `#eaf6ff` 17.0 / 12.2; second line `#9dbccb` 9.3 / 6.7; outline `#7f98a5` 6.2 / 4.4; the switch's word is always `#eaf6ff`. On `#0a1418` only: ICE 14.5, RED 4.8, AMBER 10.0, BLUE 3.2, GREEN 13.6, ROSE 6.0: lines only, 2 px at least. Text never in the rider's colour, 16 px at least. START and its frame are pale blue whatever you ride; filled: `#0a1418` on it. Chosen = double line, not colour alone.

**Hands**
- Keys: L throws it (free in the game); arrows inside COLOUR and PLACE; Enter starts (Shell:479); N, M music; J off (477). Focus stays on the switch.
- Pad: Y throws it, both lobbies (`pad-cam` is idle there, Shell:347); up, down walk; LB, RB change; A presses; Start starts. New branch before Shell:318, 342-346.
- Touch: 44 px, 8 apart.
- **Reduced motion or effects:** one swap, one soft hit, music. Timers check both settings; CSS (../styles/play.css:514) stops only CSS.

## 5. The way back, 1200 ms

0-250 letters out, top first. 250-500 bike lines out, net shrinks. 500 black, former car in, no entrance. 500-875 rows light at 18, 36, 60, 90 m. 750-1200 old panel. Thuds reversed.
- Former map no longer laid: show its still (Shell:571) until it is.
- **After a race** `garage()` (Shell:422) returns here; all choices stay.
- **Reload:** stays on. No record: `wait: !line.on` (front.js:11); `if (c.line?.on) return;` after ../lib/deckstill.js:9. Black instead of the still (../pages/Play.jsx:17, Shell:571). Bike enters once, music on the first press.

## 6. Music

List `line`, in order, no shuffle, round and round.
- **Checked, plays:** **Derezzed**, Daft Punk, `m4cgLL8JaVI` (songs.js:104). Always first; alone it repeats.
- Starboy (songs.js:68) plays, but is The Weeknd's record: left out.
- **To check**, all Daft Punk, real browser, official channel. Score: The Game Has Changed, End of Line, Fall, Disc Wars, Outlands, Recognizer, Solar Sailer, Arena, Rectifier. Then: Robot Rock, Harder Better Faster Stronger, Technologic, Aerodynamic, One More Time, Around the World, Da Funk, Human After All, Giorgio by Moroder, Contact, Veridis Quo. Skip titles naming the film or its people (corrected: one stood in this list). songs-checked.json:1134 names the film: do not copy.

**songs.js:** `line` in `of` (125) from ordered ids, not in `ARTISTS` or `PLAYLISTS`; new songs `in:['line']` only; name in `nameOf` (130); `gone()` skips the jump to all songs (190).

**front.js, new `line(on)`.** On: remember song, second, `wanted()`; shuffle off; `use(lined, id)`; play. Off: pause if it was silent; shuffle back; `use(kept, id)`; seek once at the next `playing`. Pasted playlists restart. Shell:383 then finds the same key and rests (front.js:31).

**Slit:** `SongPanel` with `locked`: no link field, name no button; also in race and pause. Hide radio choices in More.

**Pulse, new `pulse.js`:** kick on the beat, 55 Hz saw in sixteenths, low pass 180 to 900 Hz, opening with speed. Not a fourth `TRACKS` entry.
- From the click until `playing`, then out in 600 ms. Silent during adverts, which are never muted (songs.js:3).
- **Blocked, refused, offline:** it plays on into the race. Slit: "Our own pulse. YouTube is not answering"; play asks again. `told()` (Shell:73) must not say `synth`, or our three tracks start. Change the message at Shell:380.
- YouTube decides when a song starts; the hit at 2000 is ours.

## 6a. In the race (corrected: was missing)

The race's own display belongs to the world too: `.rl--line` on the root; near black, one pale blue, `--signal` in the rider's colour, no yellow, no kanji, no decoration. Speed, place, lap, tank: nothing else. Menus and pause use the same class.

## 7. Start scene, 5.6 s

Replaces the grid sweep. Room lines out in 300 ms, cut.
- 0-0.9 s RED builds alone, filling the right half of the picture; 0.9-1.4 the other four light up along the row, 100 ms apart; 1.4-2.2 you build. Lens 45 cm up, ahead of the row, ending behind you. Two runs of `createEntrance`, one after the other, never six.
- 2.2-5.6 s: the usual lights (sim.js:99).
- TOKYO: kerb lines run 120 m ahead in 1.5 s. VEKTOR FIELD: the axis lights pair by pair to the spire, which lights with your front ring.
- Any press skips. Restart: lights only.

## 8. End scene

Replaces the cut to a lookout (engine:338, world:747). Result filed at the line.
- **First, VEKTOR FIELD:** the spire stands open, white. Ride the 620 m axis into it, 5.2 s at 118 m/s, 6.5 at 95. (corrected) The road bends away at s 620, 230 m before the spire: white begins at s 590, and he never sees the bend. The last 60 m at .42 speed. White in 150 ms, our sounds silent, song on, at least 1.2 s, never empty: the black rider and his last 12 m of wall ride on in it until Tokyo has drawn a picture unseen; at most 8 s, then the first card stands in the white. Then Tokyo, night, rain, no traffic for 150 m; ride as long as you like. For 2 s nothing is written; then small "1st", time, button LOBBY, 56 px.
  - (corrected: were open) **Where:** Tokyo s 30, the Shibuya avenue: straight to s 370, 9.6 m to each side, people and signs. **How:** behind the white, free drive (`roam`, `start.s`, sim.js:120) with street VEKTOR in his colour, rain, police off; `lined` lets this one mode through; the white cut behind him closes in .9 s, its edges glow 2 s, a last piece of wall. First 1.2 s from the front, lens 45 cm, 12 m closing to 7; rain within 25 m lit from behind; crowd parted, umbrellas 3 m to each side (script.md 6). **Warm:** `world.prepare('tokyo')` (render/world.js:824) in small steps from the second lap on, `.into()` in the white. Not on a phone whose memory is short: there the field goes first, and the white lasts longer. Measure it.
- **First, TOKYO:** at the line the city returns away from the bike, 18 to 900 m in seven rows, 125 ms apart (corrected: `uDark` with radius below 0, places.md 2). Ride on, same button. So the dark dress must hide people and signs, not leave them unbuilt.
- **Not first:** script.md 7. You rest at s 300, 4.2 s after the line; the winner is seen riding into the door, its halves rest 20 m apart with wet Tokyo between them, then shut 0.3 s before you stand. At 4.5 s place, the six in order, two sentences; START AGAIN (focused), LOBBY at 5.0. In Tokyo the city comes back only round the winner. No case files line (Shell:688).

## 9. Readers corrected

Under the links is not free on a laptop while loading (../styles/play.css:255). Tube.jsx:9 spares `.rl-top > *`; add `.rl-line button` and the whole race display, `.rl-line-hud`. Black glass in `stageMaterial` would differ by map.

## 10. Tests

Saved settings the same after on, colour, race, reload, off (but `line`). Refusal never plays others. Song and second return. L, Y, tap. Reduced motion. No frame over 50 ms from 500 to 2660. Judge a film.

## 11. Not checked

Switch widths, phone cost, six entrances, iPhone sound from this tap, materials without `fogged()`, route names (the race's).
