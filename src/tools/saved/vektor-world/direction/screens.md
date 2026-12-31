# Screens and motion

Design only. Pictures in `screens/`, letters as data in `screens/letters.json`, paths from `src/`. Timing of the change: `spec/lobby-music.md` 3. Story: `script.md`. Hands: `play.md`. On screens, this file wins.

**One idea: every screen is made of the same line that the bikes leave behind.** Words, boxes, gauges, choices: one line of light, near white inside, colour outside, corners cut at 45 degrees.

## 1. Four laws

1. **Dark.** 65 to 90 % of a picture is below 40 of 255. Only one thing on a screen is brightest: START in the lobby, the rider in the race.
2. **One pale blue, one foreign colour.** All words, frames and gauges are pale blue or white, whatever you ride. Only the bike, its wall, its floor ring and its piece of the COLOUR line wear your colour.
3. **One foreign colour in the picture, and it means the way out.** In the lobby that is the switch, always orange `#ff8839` (the owner's chosen picture). No tower in the lobby. In the race it is the leader's colour: on his wall, on the tower, and as a pulse in the rail lines.
4. **Light may flare, position never.** Nothing bounces, shakes, slides past its place or scales.

## 2. Letters

**What ships:** `styles/type.css` has Rajdhani, Chakra Petch 400, 500, 700 (lines 13 to 17) and four more, all self hosted. The REDLINE name uses NEMESYS from another server (`styles/tokens.css:9`); it does not enter this world.

**Two voices, no new font file:**

- **The line letters, ours** (`7-letters.png`). For VEKTOR, START, START AGAIN, LOBBY, SNAP, LEAP, place, speed, time. Capitals only.
- **Chakra Petch 500** for every sentence and small label, 16 px at least; 700 for a chosen name.

**Rules of the line letters:**

- Grid 8 high. Letters 10 wide, M and W 12, figures 8, so numbers do not jump.
- Only 0, 45 and 90 degrees. Outer corners cut by 2.
- The inner bar of A, B, E, F starts 3 to the right of the stem.
- Space between letters 2.5, between words 5.5.
- Stroke = height / 10, at least 2 px. Colour outside, `#f2fbff` in the middle at 46 % of the stroke, glow round it.
- Each letter is a path, so it draws itself: `pathLength=1`, dash from 0 to 1.
- Smallest 14 px. An `aria-label` carries the word.

New file `game/letters.js`: the table and `line(text, height)` returning SVG.

## 3. Grid, weights, colours

- Edge = the existing `--g` (`styles/play.css:5`), 26 px on a laptop, 14 on a phone. Unit 8.
- One column at the left, 440 wide. VEKTOR (48 high) and START are as wide as the column.
- Three weights: **1 px** for what is not chosen (`#2f4a55`), **2 px** for what is chosen, **4 px and more** for light that measures something.
- Boxes: upper right and lower left corner cut, 12 px, on START 16.
- Text `#eaf6ff`, second text `#9dbccb`, ground `#04080b`, line `#8ff2ff`.
- Chosen always shows by more than colour: thicker, double or bold.

## 4. The normal lobby: the switch

`1-lobby-now.png`

- Place: the upper right **corner**, right of "Back to arcade" and "Portfolio" (`game/Shell.jsx:576`). Not left of them, as in `lobby-music.md`: in the corner it stays on the same pixel in both lobbies.
- Plate 220 x 52, ground `rgba(7,14,18,.9)`. Tube 64 x 24, cut corners, 2 px. Knob 24 x 12, solid light. The two links move 236 px left. Beside it VEKTOR in line letters, 14 high, and below in plain words "World off".
 - Off: pale blue, knob left. On: orange `#ff8839`, knob right, "World on".
- Every 8 s a glint runs round the tube in 500 ms. After the first use it stops for good.
- A real `button role="switch"`. Hover: light x 1.35, 125 ms. Focus: a second line 5 px outside.
- In the VEKTOR lobby the two links become `visibility: hidden`, not removed, so nothing moves.

## 5. The VEKTOR lobby

`2-lobby-vektor.png`, and with RED `2-lobby-vektor-red.png`

**Room.** Black glass, 4 m plates with seams at 10 %, a rim 44 m away with a lamp every 4 m (none behind the column), all of it again in the floor. Low cloud of blue green. An eight sided ring round the bike; one light walks it in 12 s. Bike 45 % of the picture wide, axis at 64 % of the width, so it never touches the column: `shift` in `game/render/world.js:648` already does this. The lens stands exactly at the side, as in the picture the owner chose.

**Column, top to bottom at 960 high:**

| y | what |
|---|---|
| 40 | VEKTOR, 48 high |
| 520 | Colour, at the right the name of the chosen one |
| 564 | one line, cut in six pieces, 67 wide, 8 apart |
| 620 | Place |
| 652 | two cards, 216 x 176 |
| 862 | START, 440 x 72 |

- **Colour.** Pieces are 4 px at 80 %. The chosen one is 12 px with a white core. Touch height 48. Arrow keys walk along it.
- **Place.** The lap itself is the picture. Chosen: 2 px frame, lit lap, bold name. The other: 1 px frame, dim lap `#5d7a87`. "Tokyo. One lap, 2:20." "Vektor Field. Two laps, 3:00."
- **START.** The only bright box. It has the focus on arrival. While the world loads, the frame is the bar: drawn as far as loading has come.
- **Behind the column** the picture is darkened by 74 %, fading out from x 400 to 700. No box.

**Song slit** (`game/SongPanel.jsx`, `styles/play.css:417`): lower right corner, right edge under the switch. No plate: 8 thin bars, title, artist, back, pause, next, see. No link field. YouTube's box stands above it, whole and untouched; it finds its place by itself (`lib/tubeplace.js`, list in `game/Tube.jsx:9`; add `.rl-line button`). Only our own head line over it turns from yellow (`styles/tube.css:4`) to `#0a1418` with white text, in this world only. Adverts are never covered, dimmed or skipped, not even during the change.

## 6. The change

**The owner chose this version (11:15), with particles only on top: `points.md`.** `3-change-strip.png` (0, 250, 600, 850, 1250, 2000 ms) shows the switch, the panel and the words at the right moments; the car, line and rider in it are the ones to build. `film/` draws every moment.

- The knob crosses in 120 ms and is orange `#ff8839` from the first frame. **The switch never goes dark and never moves.**
- The old panel leaves from the bottom up, one row with each row of the city, 125 ms apart, each in 90 ms, no sliding.
- At 500 ms one black picture with only the switch, then one line crosses the floor at the height where the wheels will stand.
- Words draw themselves at 60 % light: VEKTOR 1000, Colour 1125, Place 1250, START 1375. At 2000 all step to full in one frame.
- Any press after 200 ms gives the finished picture at once. Back: 1200 ms, words out first.

## 7. The race display

`4-race.png`, and `4-race-player.png` with YouTube's box out

Two figures, two lines, lower corners, one baseline, mirrored. The middle is road. The lens is the riding lens, 1.35 m high, horizon at 45 % from the bottom, so your bike stands between the two figures and never under them.

- **Left:** place, 64 high, "of 6", "Lap 1 of 2". Below, 320 wide, the lap as a line, cut into the eight places of the field; it fills as you ride. In Tokyo one uncut line.
- **Right:** speed, 64 high, "km/h". Below, 320 wide, the tank. It fills towards the middle and empties towards the edge.
- Figures white, lines pale blue, 4 px.
- **Changes:** speed at 10 per second. Place: the old figure goes in 90 ms, the new draws itself in 240. Tank filling: its tip is white. Tank full: one flare to 1.35, back in 180 ms.
- **Not there:** map, revs, gear, tyres, slow time, wheelie, chain, messages, faces of rivals. Hide by a root class `.rl--line` on what `game/Dials.jsx` and the overlays in `Shell.jsx:554` to `561` draw. Slow time must also be off in `game/sim.js:735`, or V still works unseen.
- **Start:** no numbers. The three lamps (`Shell.jsx:561`) become three pieces of one line, top centre, 320 wide. They fill 3, 2, 1. At go they join and run out to both edges in 240 ms.
- **One word:** BURN (s 120), LEAP (s 1650), SNAP (before r5). 40 high, centre, at 18 % of the height, with the key under it in Chakra Petch ("Shift", none, "Space"; on a phone "Hold Burn", none, "Tap Snap"). First time only, drawn in 125 ms, gone when done or after 2 s. Not hit at r5: SNAP stands once more at o1. If you did not burn on lap one, BURN once more at s 1860 on lap two.
- **YouTube's box** (200 x 200 and our 26 px head line) comes out only for an advert or when asked. In the race it stands upper left at x 16, y 16, clear of everything. For that the whole race display goes on its keep free list (`game/Tube.jsx:9`): add `.rl-line-hud`.
- **Pause:** picture stands at light .3, same column: PAUSED, KEEP RIDING, RESTART, LOBBY. Song slit in its corner.

## 8. The end

**First,** `5-won.png`. No card. Real Tokyo, rain. The first picture is from the front, the white cut behind you, umbrellas on both sides. **For 2.0 s nothing is written on it.** Then lower left "1ST" 64 high, the time 32 high, LOBBY 216 x 56 with a dark ground. At 8 s "1ST" and the time go; LOBBY and speed stay. (The drawing shows both at once: the lens of the first second and the words of the third.) If Tokyo is not ready after 8 s of white, the same words stand in the white, dark `#0a1418`, with START AGAIN.

**Not first,** `5-lost.png`. Bike across the axis, rider sitting up, door shut, one white hair where its halves met, the tower in the winner's colour.

- Place, 88 high, where VEKTOR stood in the lobby.
- The COLOUR line again, now **in the order you came in**: six pieces, 1 to 6, yours thick with "You".
- Two sentences, 20 px: "0.41 s behind Red". "Lost on the bridge".
- START AGAIN, where START stood, already in focus (double line). LOBBY below, 1 px.
- Order: place 0.3 s after you stand still, about 4500 ms after the line; six pieces 60 ms apart, sentences and buttons at 5000. Enter works from the line on.

The new card replaces `.rl-end` (`Shell.jsx:649`) in this world only. The order comes from `standings` (`game/sim.js:674`).

## 9. Phone

**Upright lobby,** `6-phone-lobby.png`, 390 x 844:

- Row 1, y 14, 44 high: song slit over the full width.
- Row 2, y 72: VEKTOR 24 high, the switch without its word at the right. In the normal lobby it sits on the same pixel, with the word.
- Bike in the middle, 330 wide, wheels at y 338.
- Colour y 494, cards y 586, START y 766, 64 high, over the full width.

**Sideways race,** `6-phone-race.png`, 844 x 390:

- The same pair moves to the **upper** corners, 216 wide, figures 40 high. Thumbs own the lower corners.
- Pause top centre, 44 x 44.
- Right thumb: Burn and Brake 88 x 88, Snap 88 x 72 above Burn (today's Nitro and Drift buttons, `Shell.jsx:199` and `:194`). Cut corners, 2 px grey line; pressed: pale blue, 3 px, 16 % fill. Snap lights together with the white slab. The machine brakes for the slab by itself, so the thumb can rest on Snap.
- The tank is the line at the top, not a ring on the button.
- Left thumb: a line 168 wide with a knob; with tilt it shows the tilt. Drawn **48 high, never more than 56**: then YouTube's box stands clear of it at x 8, y 80; at 88 it jumps into the road (tried with `lib/tubeplace.js`).
- No Wheelie, no Slow.
- Keep `env(safe-area-inset-*)` as `styles/games/redline-phone.css` does.

## 10. One motion language

Everything sits on 125, 250, 500 ms.

| | how | time | curve |
|---|---|---|---|
| **Appear** | line draws itself from the left; text fades in 125 ms behind it | 250, next row 125 later | `cubic-bezier(.16,.84,.3,1)` |
| **Choose** | old light out, new one runs in | 90, then 240 | linear, then as above |
| **Press** | fills in the same frame, light x 1.35 falls to 1, a line runs round the frame | 180 | linear |
| **Leave** | lines run back, last first | 125 | `cubic-bezier(.7,0,.84,0)` |
| **Trace** | a light rides the lap once when a place is chosen | 420 | linear |
| **Wait** | the line is as long as the work done | real | none |

**New colour:** bike lines out in 90 ms, the new light runs from rear wheel to front in 240, the floor ring follows.

**Never moves:** the switch, the column's edges, every baseline, the horizon, the lens axis. Text never slides, grows, blinks, scrambles or types itself.

**Only transform, opacity and dash** are animated; glow is a second path, never a changing filter.

**Reduced motion:** one change of picture, 0 ms.

**A cold load of this world:** black, and one line at the height of the horizon that grows with loading (`.rl-load`, `Shell.jsx:572`). Hide `.rl-still`, line 571.

## 11. Building order

**Builder A, screens:** `letters.js` with test (41 signs, all angles 0, 45, 90); switch; column; end card. **Builder B, race:** pair of figures; start line; words; phone buttons; room and ring.

If time runs short, drop in this order: glint, trace, flare of the tank, the walk round the ring.

**Right when:**

- laid on each other, the two lobbies show the switch on the same pixels;
- place and speed are read in a half second look;
- no text under 16 px, no button under 44, contrast at least 7 to 1;
- in grey one still sees what is chosen;
- a grab at rest has at least 65 % below 40 and at most 4 % above 200.

**Measured on the pictures** (percent below 40, middle value, percent above 200): Lobby 88, 16, 2.2. race 70, 18, 3.6. lost 87, 19, 1.7. won 22, 61, 6.9. phone lobby 83, 17, 3.9. phone race 64, 27, 6.0.

The pictures are drawings, not the game. The backgrounds of `4-race`, `5-won` and `6-phone-race` come from a quick 3D sketch (`screens/src/3d/race3d.py`): lens, dark masses, walls, tower, slab and rain are meant; shop signs and people in `5-won` are stand-ins, the game's own Tokyo and its umbrellas are better.
