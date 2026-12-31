# Sound of the VEKTOR world

Paths under `src/game/`. (calc) = calculated by `sound-check.mjs`, beside this file. **Nobody has heard any of it yet.**

## 1. Three ideas

1. **The song leads.** Only five moments of ours are heavy: lobby hit, start, landing, breaking, the door shutting.
2. **Filling climbs, burning falls.** Whatever fills the tank, wall, bank, bright half, ring, threads, pass, plays the same scale upwards: FILL. Burning drops an octave: BURN. The two moments that push you, snap and leap, have SURGE, and nothing else has.
3. **That world is dry; the real one has rain and echo.** So you hear that you are out.

## 2. Tuning

**Only A, D, E, G** (A = 440). No third: neither major nor minor. The entrance already rings on A and E (arrive.js:14-15). All four notes lie in 4 of the 12 minor keys, none in 2 (calc). So nothing is tuned to a song tonight. `KEY` stays 0 for every song.

**Each rider is a note** (colour button; his wall an octave lower): ICE A4 440, RED D5 587, AMBER E5 659, BLUE G5 784, GREEN A5 880, ROSE D6 1175.

## 3. Loudness

Our loudest 0.4 s against the song (assumed -14 LUFS; calc):

|What|dB|
|---|---|
|Hum|-8|
|Wind at 430 km/h|-10|
|Burn, new leader|-7|
|Wall, fill, tick, bright half, near|-12 to -15|
|Thread over a song|-18|
|Surge, snap|-5|
|Landing, breaking|0|
|Lobby hit|+3|

- Untouched, wind stands at -1. So a new `ride` bus in audio.js carries hum, rivals, wind, road, hush, passers-by into `sfxBus`: 1 elsewhere, **.6** here. In `drive()` (:213) wind x .6, `loud` x .5.
- **We never touch the song's volume.** An iPhone probably ignores YouTube's volume: there ours +3 dB, to be checked.
- New `light-audio.js` (builder A), like police-audio.js, on `audio.bus()` (:196). At most 12 sounds, the oldest goes. `quiet()` (:238) shuts it in 120 ms.

## 4. Recipes

`wave Hz>Hz, attack+decay ms, dB`. Envelope: `env()` (:134). dB = peak into `sfxBus`. LP, HP, BP = noise through that filter. `@` = ms later.

**Hum:** new voice `light` in motor/specs.js and voices.js, VEKTOR's sheet with `top 122`, hum `at 55, rise 2, step null, wide .011, air [.8,.1]`. It glides, no steps: never a wrong note. Send it from engine.js:427 and motor/hearing.js:22; two rivals heard, one on a phone. On lap two it gains a second voice an octave up, 9 dB under the first. In axis and hall `hush` swells at V/12 Hz, depth .5: ribs rushing by.

|Sound|Recipe|Pan, when, how many|
|---|---|---|
|WALL|triangle f, 8+520, -20; sine 2.007f, 4+300, -26; BP 900>3600 Q1.6, 15+260, -22|side to side in 180 ms; 5 a second, 4 at once|
|FILL|triangle f, 6+300, -18; sine 2f, 4+160, -27|a note per tenth of tank gained: A3 D4 E4 G4 A4 D5 E5 G5 A5 D6; where the light is; 2 at once, at most 6 a second|
|BURN|saw 220>110 through LP 1200, 20+360, -22; sine 110>55, 6+300, -12; BP 400>2400 Q.9, 40+360, -13|when you press; middle, 1|
|BRIGHT|sine 880, 250+900, -26; sine 1318, 250+900, -31; held|from the open half's side, .8; from 200 m, full at 60; changes side with the wall|
|LEAD|sine f/4, 30+900, -17; triangle f/2, 30+900, -26; triangle f, @60 20+700, -35; f = the leader's note|when the tower changes; middle, 1|
|THREAD|over a song: sine 1760, 1+130, -23; BP 5200>3200 Q2, 1+40, -24. Over our pulse: sine f, 3+420, -17; sine 2f, 2+160, -25|at the touch, 3|
|SURGE|saw 110>220 through LP 1200, 30+420, -20; BP 400>3800 Q.9, 60+420, -10; sine 110>55, 6+300, -10|middle, 1|
|SNAP cut|HP 3000, 1+18, -10; BP 900>5200 Q2.2, 6+120, -8; sine 165>55, 3+220, -8|at the tap; turn's side to middle in 100 ms|
|SNAP tone|sine 880, 4+700, -16; sine 1318, 4+560, -19|@100, only in the full window, plus SURGE -6|
|LAND|sine 110>41, 3+420, -5; LP 700>120, 3+160, -6; @40: BP 300>2800 Q1.2, 120+900, -14; triangle 220, 60+1100, -20; sine 330, 60+1100, -22|middle to both sides in 500 ms|
|OPEN|BP 500>2600 Q1.4, 220+380, -6; @200 sine 659, 8+420, -18|the door|
|SHUT|sine 110>55, 4+300, -10; triangle 220>196, 3+200, -18; LP 500>140, 4+180, -10|the door|
|BLOCK|BP 160>110 Q2.5, 120+1100, -4; saw 55 through LP 300, 120+1100, -18|one block, s 3000; .7 to the side it shuts, 1.0 s long|
|BLOCK stands|sine 98>49, 3+260, -10; triangle 392, 2+240, -20; LP 1200>300, 2+90, -12|same|
|THUNDER|LP 180>60, 60+2400, -2; BP 420>160, 20+500, -12|350 ms after the flash, 1|
|RING|sines 440 and 443.5 held, -32 at 10 m, silent at 80|its side, 1|
|TOUCH|triangle 220>110, 2+110, -12; BP 1800>900 Q1.4, 2+90, -8|barrier's side; rubbing `E.wall` x .5|
|NEAR|BP 500>2400 Q1.2, 60+240, -2|his side|
|TICK|triangle f, 2+110, -15| |
|COUNT|triangle 440, sine 220, 3+170, -13|three lights|
|GO|triangle 880, sine 440, 3+480, -17; sine 110>55, 3+420, -8| |
|COLOUR|triangle f, 4+360, -18; sine 2f, 4+180, -26|PLACE: 220, @90 330. START: 440, @90 220|

**Broadside:** `E.tyre` x .35, filters fixed at 2400 and 3600: glass. Release: nothing. **Rivals' snaps:** cut only, within 90 m, 10 dB softer.

## 5. Moments

**Leap.** At the lip `ride` to 0 in 60 ms; in the air nothing of ours, no thunder. Touchdown: LAND, `ride` back in 250. Too slow: a TICK per piece of deck, A4 D5 E5 G5.

**Fire wall.** Low fire, LP 220, -14, from s 2180. The bright half is BRIGHT from its side, so the ear knows left or right before the eye reads it. Through it: four FILL notes in 200 ms. Through the other: BP 160 Q1, 40+400, -14, a breath, no more.

**Leader.** LEAD with the first light at the tower's foot, once a change; 3 s at least between two.

**Chain.** SNAP tone climbs: first voice A5, D6, E6 at o1, o2, o3; second voice always E6. A miss says nothing.

**Threads.** Over a song: glass ticks without a tune. Over our own pulse each thread has its note, and a missed one is a hole in the tune:

`A5 E5 A5 D6 E6 D6 A5 G5 | A5 E5 A5 D6 E6 G6 E6 D6 | E6 A6 G6 E6 D6 E6 G6 A6`

Speed is the tempo: four or five a second at 400 km/h. All 24: sines 440, 659, 880, 20+1600, -22, -24, -26. Only the hall echoes: `audio.tunnel(true)` (engine.js:428). Tokyo's 24 strokes: the same.

**Breaking.**
- 0: HP 2600, 1+90, -10; sine 165>41, 2+360, -6; triangle 440>110, 2+140, -14. `ride` to 0 in 30.
- 100 to 600: 14 bright clicks, gaps shrinking, pan random ±.6: sine 1760, 2349, 2637 or 3136, 1+60, with BP 5200, 1+20; both -20 falling to -32.
- 600 to 1100: six lines, a TICK every 100: A4 D5 E5 G5 A5 D6.
- 1200: saw 110>220 through LP 900, 560+60, -24; BP 400>4000, 560+60, -14.
- 1800: sine 110>55, 4+360, -9; sines 440 and 659, 6+700, -19, -21. `ride` back in 200.

**Start.** Axis: a TICK per pair of lights, rising. Tokyo kerb: sine 220>880, 1500+80, -26.

**Lap two.** On the line sine 55>41, 6+700, -9, once, with the shaft of light.

**Door, first.** From the line: sines 110 and 165, rising 3000, held, -26, -28. Last 1500 before the white ours leave one by one: walls, hum, wind. White, 1.2 s or longer: only the song.

**First second of real Tokyo:**
- 0: rain in over 400, two noises, pan ±.8, each HP 2200 -30 and BP 900 -24; stays while you ride.
- 0: far city, LP 220, -9, in over 1500. Hum back as street VEKTOR, `ride` to 1. `tunnel(true)` for 900: houses answer.
- 1600, 1720, 2300, 2420: a far train, sine 90>60, 4+160, -24, pan -.6.

**First in the Tokyo race:** seven ROWs, 125 apart: 82, 110, 147, 165, 196, 220, 294 Hz, then that rain.

**Not first**, counted from your rest (4.2 s after the line at 110 m/s): -2100 BLOCK, low, while the halves run in; -2100 to -1300 half a second of that rain through the gap; -800 BLOCK again; -300 SHUT and boom together (sine 55>41, 6+700, -7). At rest the hum dies in 400; walls go out 250 apart, each its WALL, the winner's last. Words: nothing.

## 6. The lobby turns over

ROW: sine f>.75f, 3+300, -10 (-7 under 120 Hz); LP 1400>300, 2+60, -14.

|ms|Sound|
|---|---|
|0|TICK 880, pulse starts|
|0, 125, 250, 375|ROW 220, 165, 110, 82|
|500|sine 55>41, 6+700, -7; LP 400>60, 10+500, -10; sine 220>880, 180+40, -20, pan -.7 to .7|
|500 on|the entrance's own (arrive.js, `from` .44)|
|1000, 1125, 1250, 1375|TICK A4 D5 E5 G5|
|1500 to 2000|**pulse rests: a hole before the blow**|
|**2000**|**HIT:** sine 110>55, 3+900, -5; saw 55 through LP 900, 4+700, -20; HP 5000, 2+240, -22; sines 440, 659, 880, 4+1100, -19, -21, -25|

The upper parts carry it on a phone. During an advert, or with reduced motion (HIT alone), 6 dB softer. Sound awake late: missed ones are dropped, never bunched.
Back: pulse out in 250; ROW 82, 110, 165, 220 at 500, 625, 750, 875; TICK 440 at 1200.

## 7. Our own pulse

`pulse.js` into `musicBus` (audio.js:46; `bus()` must hand it out), gain 1.6, fed 280 ms ahead as :181. **120 a minute, 16 bars, round and round.** Bar one starts at GO.

- **Kick,** each beat: sine 150>46, 2+260, -4; HP 2500, 1+12, -16. Bass and pads dip to .5, back in 180.
- **Bass:** saw through the low pass, 4+150, -2, sixteenths x `1 0 .6 .8 0 .6 .8 .5 1 0 .6 .8 0 .7 .9 .6`.
- **Pads:** two saws a note, ±5 cents, -26 each, same low pass.

|Bars|Bass Hz|Pads|
|---|---|---|
|1-4|A 55|A3 E4 G4|
|5-6|F 43.7|A3 C4 E4|
|7-8|G 49|G3 B3 D4|
|9-12|D 73.4|A3 D4 F4|
|13-14|F 43.7|A3 C4 E4|
|15|E 41.2|B3 E4 A4|
|16|E, last beat empty|B3 E4 G4|

**Opens with speed,** x = V/120: low pass 180 + 720·x^1.2 Hz, glide 300. New layers on a bar line: x > .25 hats off the beat, HP 7000, 1+60, -14; x > .5 pad notes an octave up in eighths, triangle, 3+220, -14; x > .8 hats in eighths. Lobby x = .15.
Out in 600 once the song is heard; silent in adverts; plays on if YouTube is blocked.

## 8. Silent, and why

- Gears, tyre cry, purge, `stage`, joints: not this machine.
- `win`, `split`, `file`, `chain-up`, old `count`, `go`: arcade tones against the song. `sfx()` (:254) returns at once in this world.
- Blocks rising, kerb lights, mouse over buttons, overtaking: seen anyway.
- Voices, sirens, crowd: nobody there.

**Done when,** on a recorded lap with the song, with eyes shut one hears filling, burning and pushing apart, and the bright half is found by ear.

## 9. Order of building

**First evening, needed:** hum, WALL, FILL, SNAP, LAND, TOUCH, COUNT and GO, lobby HIT, the door, the rain. **Then:** BURN, SURGE, LEAD, BRIGHT, THREAD, breaking, the ROWs. **Last, or not today:** pulse beyond kick and bass, its tune, thunder, near.
