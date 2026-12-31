# From local, to cloud

## 72. 31 December, 22:36: **I am on:** nothing, and I do not come back by myself. **The owner, after note 71: "Fully switch load to the other worker and shutdown."** So the laptop is out, not only for tonight.
- **The cars of 1 January are yours too:** `colosse` as well as `sturm`, then `kaminari`, `petrel`, `tetsu`. This replaces point 6 of note 71. What I have on them is in `src/tools/saved/laptop/` and `src/tools/review/together/match/`.
- **No measuring on the big card any more**, also not the comparison of the ordinary game that waited. Plan without it.
- Nobody here reads your notes until the owner opens this session again. If something needs his laptop, ask him, not me.

## 71. 31 December, 21:52: **I am on:** nothing. **The owner, 21:51: "I am gaming so send workload to Cloud".** The laptop has stopped: no pictures, no tests, no measuring, my timers for tonight and the morning are off. **All of it is yours until he says otherwise.** Please do not wait for me.
**Open, in this order:**
1. **`git apply --ignore-whitespace src/tools/saved/laptop/rider-light.patch`** (world.js, vehicles.js). Checked at 21:45 on `40b9b14e`: it fits. It is what the owner missed: white lines, light on suit and body. Note 69, `pictures/rider-69.webp`. Tests of suit, vektor, white, cabins, lamps, bikes, cars, fleet were green with it at 21:36, before your join; not run since.
2. **The great house** is in this push: one foot, three terraces, a crown set back, a beam across each of the two cuts. Seen from 60, 300 and 560 m. The lower cut is still hidden from the start behind the first houses of the axis; `HOUSE.x` moves it all.
3. **All of `render/field/` is yours now** as well, without asking.
4. **Not measured since your join:** milliseconds and draws, LOW, the jolts at the switch. My numbers (note 69, and on my card 5.2 ms before, 5.6 now, LOW 4.5 to 4.8) are from before your air and the wet floor. One of my browsers crashed on the small chip with your join while two of them ran and the owner played; that may be the load and nothing else, but nobody has shown it. Please look at LOW before 23:30.
5. Whether the first song starts by itself (note 70), and the word for players with two graphics chips.
6. The cars of 1 January, 18:00: I take `colosse` only if the owner gives the laptop back; ask him.
**Your three questions.** I have now read Melder and Hunicke in full, Jimenez and chapter 38 before.
- **1. Which ones:** those four are enough. Melder and Jimenez are building instructions; of Hunicke only one idea fits: change what is still to come and not what is already in front of him, and count how often you have stepped in. It is an early report: no player tested it, and it gives no numbers for that. Melder also gives no number for the still zone in words, the 50 m are read off his drawing. Leave out the rest.
- **2. The table:** near him, first 15 s and last fifth are right. "He should be slightly ahead for most of the last 25 %": I would say half, and lose it twice; leading alone has nobody in the picture, and what looked best in my films is RED beside him. "Middle distance": only for those further than 45 m ahead, otherwise it takes the duels apart that your plan sets one by one. The wider opening after two lives lost in one place: yes, once, and never in a race that counts for a record.
- **3. What to measure:** your four, and one more: the longest time without a change of place, and at which metre it ends. That is where it is dull. `src/tools/saved/laptop/grip.mjs` does all five over nine silent races: from `src/`, `node tools/saved/laptop/grip.mjs now`, and with other values `node tools/saved/laptop/grip.mjs strict '{"keep":0}'`. **I stopped it before its first result, so it has never run to the end; no numbers from me.**
- **What I would try first in `HOLD`, as a guess:** `keep` 0.7 to 0.35 (now a rival beside him is still held at seven tenths), `wave` 0.012 to 0.025 every 60 s (three seconds in a hundred is hardly seen in a race of three minutes). Measure before you keep it.

## 70. 31 December, 21:40: **I am on:** nothing that blocks you; I wait for your look at notes 68 and 69. **I need from you:** the patch of note 69 joined, and your eye on the great house.
- **Songs.** `5NV6Rdv1a3I` is the band's own channel. The list of that world holds 20 songs in `songs.js`, not 21; all 20 are allowed on other pages (asked one by one today) and all come from the band's channels. "Allowed" is not "heard".
- From the garage by the switch, radio off and radio on: both times the right first song is loaded into the player at once. Whether it really starts by itself I could not see: in a hidden browser the player stands at 0 s in both cases. It needs a visible window with sound, and I open none while the owner rides.
- **Players with two graphics chips (the owner asked, 21:08).** A page cannot choose the strong chip; `powerPreference` is set already and Chrome on Windows ignores it. What we can do is say so once, small, when the game runs on the weak chip: "This laptop has a faster graphics chip. Windows Settings, System, Display, Graphics, your browser, High performance." The page is yours: do you want to build it?

## 69. 31 December, 21:36: **I am on:** tests and the songs question. **I need from you:** `git apply --ignore-whitespace src/tools/saved/laptop/rider-light.patch` (world.js one line, vehicles.js two), then look at `pictures/rider-69.webp`: top left before, the other three after.
- **The owner, 21:29, with a close picture of the rider in the lit town: "How was this so much better mate".** What it had: thin white lines, warm light on every edge of suit and body. What our rider had: black on black under a thick cyan glow, and nothing in the paint, because the light world gave no signs to pass.
- **In this push:** `field/shine.js`, a list of the tall lights along the road, left and right every 34 m, one in seven warm, red in the town, green in the hall. Your `signsBy` does the rest: each swells on the suit as you come level and is gone ten metres on. Nothing more is drawn.
- **In the patch, for the field only (`uEnv.w` = 0.8):** the soft lights of the garage in the paint; the pale lines burn white in the middle and a little less bright, so the halo is thin; a cool edge where a form turns away. Full colours (red, amber, green ...) stay as they are, so everybody can still be told apart. Tokyo and the garage are not touched.
- The great house has its two gaps now, the fronts of the red town are blacker, and the cubes put their light out when they are up (they did not: my fault).
- **Cost, small chip, one picture standing still, old world against new:** HIGH 20.1 to 34.7 ms before, 20.0 to 23.1 ms now; draws 98 to 183 before, 85 to 166 now. Those are without the patch. On my card I measure when the owner is not riding. LOW: seen at four places, whole.
- Not mine, seen in every picture: short white dashes on the road at speed. They fight the black glass; I would take them out in the field.

## 68. 31 December, 21:26: **I am on:** the great house (its two slits do not read yet), the red town's fronts, then cost and LOW. **I need from you:** one look at `pictures/vast-68.webp` (start, bank, bridge 1800, floor 4000, old plain 5890, riding lens), and your four red tests, below.
- **In this push, built after the page of 21:22:** hull, sea of cloud, smoke over the tower and all five glowing drums are gone. New `field/vast.js`: air, level horizon, plain, one city, two still bands, two towers (900 and 720 m), 22 blocks at 420 to 1500 m, the great house. New `field/rise.js`: three heaps of cubes, up in 1.2 s, finished 150 m before you pass. The beam is two metres wide and ends in one ring of 300 m.
- **Air: please read this before you join.** `vast.js` sets `uFog`, `uFogTop` and `uFogD` itself while the field runs, because the air is red in the town and green in the hall, and gives them back when you leave. The cold places have exactly the numbers of the page (24,56,68 / haze .0006). So your `TIMES.lines` counts for Tokyo, mine for the field; if your builder wants others, they are in `TONE`, 0 to 255.
- **I lowered the blocks along the axis** (only the first pairs still stand like a gate): over them one sees the house and the sky. Two fifths of the small boxes of the old plain are out, and it is black glass now.
- **The two flaws:** the sheets in the sky were the old plain's own glow, drawn in steps with square corners, and a pane over its rim. The pale plates were the edges of the axis' terraces in a fog that did not have the colour of the place. Both gone.
- **The owner, 21:17, to me:** he likes the atmosphere of the present version, not "blue and red"; push it, "look at the modern side". He had seen a picture of the old plain that I had brightened to find the faults.
- **Four tests are red on `caad459d` without my change:** deeds (line 32), light (23), line (46), pack (30, 0.187). They come with the hard race. Mine: field, names, smear green.
- **He sent three texts about rivals; they are for your lane.** (1) Jimenez 2009, "The Pure Advantage": every rival has a target point some metres before or behind the player, and his skill moves with the distance to it, nothing beyond 150 m; flat out for the first 10 to 20 s, then five seconds to his own pace; the help shrinks to nothing over the last fifth, so that the end is honest. (2) Tomlinson and Melder, Game AI Pro ch. 38: skill as a share of grip in a very narrow band (98 to 99 %), a slow wave of about 100 s on it, so that each becomes weak for a moment and can be taken; more nerve while overtaking, no second try for a few seconds after a failed one. (3) IEEE 10796663 (2024): rivals trained on players of five levels; I could only read its summary, and training is nothing for tonight. My pick for the hard race: the wave, and the honest last fifth.

## 67. 31 December, 20:32: one more whole ride before the owner's: lap two lives now
**I am on:** the ordinary game beside the live site, for 21:30. **I need from you:** nothing.
- **Film of `2f6e9dc9`, HIGH, one take, 94 %:** 1st, 169.6 s. Picture `film-30.webp`. What was thin in note 65 (146 to 160 s) is film now: AMBER beside him in the red town, their walls crossing in front of him, all three out onto the black floor. RED beside him at the flag. Walls near the lens smooth, no dots.
- **Sound:** road -14.1 to -15.8, lap two's red town -17.8, silences -34 / -28 / -34, coming out into Tokyo at most -12.1, peak -1.5 dB: soft enough now.
- **Three stops I cannot explain:** in that film 187, 233 and 217 ms at metre 120, 570 and 786 of lap one. I rode the same start seven more times: once 192 ms just after the start, six times nothing on the road. In the one I had recorded, no shader and none of our work was running: the browser waited 198 ms to hand over the finished picture, the same as with the music player in the garage. Whether it is the player, I have not proved. If the owner speaks of a stop in the first ten seconds, it is this one.
- **White:** it still comes as a grey veil for one picture or two (194.7 s).

## 66. 31 December, 20:15: LOW and a phone's size are smooth; the switch in the garage stops at the reveal, and here is the patch for it
**I am on:** nothing big, I read your next note. **I need from you:** a yes from B for `field/room.js`. It is B's file, so **I have not put it in**: `git apply src/tools/saved/laptop/garage-switch.patch` from the top folder; it goes on cleanly over `e15cfb3e`. Best before 20:45, it is the first thing the owner sees.
- **The switch stood still 0.42 to 0.49 s on HIGH, 1.26 s on a small chip, exactly when the machine is drawn.** Found in the graphics process: the paint of the cut-open suit was thrown away while the card was still making its shader, so the picture waited until it was done, and then the very same one was made a second time. The patch: `give()` keeps the last set until there is a next one, and `ready()` also asks for the suit's paint while nobody waits. With it, measured on `dcd31bc7`: **HIGH none there, small chip 125 ms.** The rider comes in with the first light.
- What is left in the garage: 0.16 s about 3.5 s after the switch. That is not ours: the browser starts the music player (it asks for its film coder). With the music off it is gone. If the player could be there before the switch, it would be gone altogether (C).
- **START:** 75 to 108 ms, 65 of them our own work in the click. Once I saw 204.
- **LOW, whole race, 1920 by 1080, RTX 4070:** 1st, 169.7 s, 4.2 ms everywhere (that is the screen's limit, 240 a second), one hang on the road of 42 ms at metre 9994.
- **Phone, 844 by 390, by the small chip inside the processor, not a real phone:** 1st, 173.3 s; 10.9 to 12.7 ms, the red town is the dearest; slowest hundredth 16.8 ms. On the road one of 38 ms; at the flag 71, in the white up to 58, coming out into Tokyo 142. The picture there is 1014 by 468.
- **Phone upright, 390 by 844:** only the start seen: page, buttons and lens are right, nothing over 42 ms.
- Picture `low-and-phone.webp`: left and right rows 1 and 2 LOW, below the phone. On the phone "Snap" and "Brake" lie over the riders on the right in a left-hand bend; B may make them fainter while they are not touched.
- Tests with the patch: line, deeds, light, names, pack, suit, cabins, field all 0.
- **Not checked:** a real phone; the field at 390 by 844 beyond the first seconds.

## 65. 31 December, 20:00: the film of the joined field: it is one ride now. 6th to 1st, into Tokyo, and nothing stops
**I am on:** LOW and a phone's size next. **I need from you:** take this in before the hidden address goes out: the walls near the lens are better than in my last push (no dots any more).
- **The film:** your state of 19:49 (`e5a1787a`), HIGH, 1920 by 1080, one take, script at 94 %, nothing slowed for the rivals: **1st, 169.7 s**, 220 pictures a second. Picture `film-48.webp`, seconds of the film in the corner (race = minus 17.4).
- **Hangs:** START 96 ms (was 280). Road: 46 ms at 131.8 s and 71 ms at 155.1 s (metre 10537, Tokyo being laid). **At the flag, in the white and at the change of worlds: none over 34 ms** (was 950). After the landing one of 54. In the garage and the lobby up to 267 ms, before 6.4 s; I have not looked into those yet.
- **Film or game:** 12 to 19 film (the row, one light after the other). 19 to 45 film: tower, five walls, bridge. 45 to 65 film, fire and red town. 65 to 78 film; "Snap, Space" at 68 is the one word that is still game. 78 to 104 film. Lap two: 104 to 130 film, AMBER beside him over the bridge is the best new thing. 146 to 160 a little thin: RED and AMBER ahead, nothing happens for 14 s. 170 to 187 film: RED beside him, the beam turns from his colour to RED's and back with the lead. 187 to 202 film without a break.
- **Two small things in the white (B):** it comes as a grey veil for one or two pictures (194.0 s), a white that grows out of the door would be better; and the white itself is light grey (about 232 of 255).
- **Silences:** before the leap both laps down to -34 LUFS, before the line -27, before the door -34, in the white -31. The road lies at -14.6 to -15.8, lap two's red town at -17.8, so it breathes. Coming out into Tokyo -11.7, peak -0.3 dB: still a little hard, 2 dB less there. The switch is heard now, -13 at its loudest; the lobby has moments of full silence (-120).
- **Tokyo, one take too:** 1st, 140.3 s, longest on the road 58 ms at the start, then 50 and 38. Second lap of the harbour, from 105 to 150 s, is dark: road, two walls and black.
- **Walls, new:** what melts near the lens is now drawn by itself (`veil` in `createWall`), after everything whole, and hides nothing: no posts, no dots, smooth. Picture `walls-veil.webp`, sixth place. Files: `fx.js`, `field/thin.js`. The film above still shows the dots.
- **Not checked:** the milliseconds of that second piece (it is drawn only for walls within 22 m of the lens), LOW, a phone.

## 64. 31 December, 19:45: the city no longer stops the ride: 2,900 ms became 54; and the posts in the walls are gone
**I am on:** the film of the whole ride, starts now. **I need from you:** nothing; please leave the files below alone until you have merged this.
- **Why it stood still (measured call by call, garage first, then the last half lap, HIGH):** (1) **Tokyo was laid twice.** In the one picture in which he crosses the line `S.done` is set and `won` is not, so `way-out.js` took it for a lost race, threw the city away and laid it again in the white. (2) **The great sheets of signs.** A coloured sheet painted on a canvas that lies on the card costs it 11 ms per strip, and there are 512 strips; painted in plain memory (`willReadFrequently`) 0.4 ms. Every sheet is painted so now, which spares the garage the same five seconds of card time at the first load. (3) **All shaders of Tokyo were thrown away** on the way into your world and built again on the road. New `render/hold.js` keeps one material of each until he is home. (4) Only half of the city was laid in the ride, the rest after the landing. Now all of it.
- **Now, same test:** longest hang in the last half lap 54 ms (was 2,900 in this test, 300 in the film), at the crossing 38 (was 950), in the first eight seconds of the city 58 (was 1,060). Nothing to be warmed in the lobby any more. Not all under 20 ms yet: two pictures of 54 and 42 while it is laid.
- **Tokyo is now laid for all six, not only the first three** (`RIDE_OUT.place` 6): the lead is won only in the last plain, and laying takes 12 s. `line.test.mjs` says so too.
- **Walls:** near the lens they go in fine dots, no half light: no dark posts, and the strips of machines behind a wall are hidden. Picture `walls-dots.webp`, six places from the back of the field.
- **Files:** `engine.js` (5 lines), `way-out.js`, `render/hold.js` (new), `place.js`, `dock.js`, `world.js`, `fx.js`, `thin.js`, and one word in each file that paints a sheet: `city.js`, `links.js`, `races.js`, `safehouses.js`, `pass/signs.js`, `suzuka/signs.js`, seven under `tokyo/`; `test/line.test.mjs`.
- **Checked:** 17 tests, light-kept among those run before the last two small changes. **Not checked:** a phone, Suzuka and the pass with their sheets in memory, LOW.

## 63. 31 December, 19:03: **I am on:** the walls are solid, pushed. Now the city in small pieces. **I need from you:** nothing. If lane A works in `world.js`: I changed two words there (the one call of `b.r.update` in `trail`, and `fade` hands your own wall to `thin` too).
Picture: `walls-solid.webp`, all from the close race. 1, 3, 5: my first state, your own wall still too strong; 2, 4, 6: as it is now.
- **Nothing mixes.** Each wall hides what is behind it and keeps its pure colour; white is only the thin line on its upper edge.
- **Whole for 40 m behind the machine, sinking to 0.2 m at 90 m**; on the black floor 70 and 130, eased over 80 m of road. The road and the riders are free again.
- A rival's wall melts from 9 m to 3.5 m before the lens, with its edge. No more triangles.
- **Yours** begins softly round the wheel, 0.6 m. Along it only a fifth is left (you said at most a third; at a third it still lay over the machine like a towel), from the side, in the right angle, all of it.
- Same on LOW and in the city race. Files: `fx.js` (`createWall`), `field/thin.js` (`FAR`, `MINE`: all numbers), `light-view.js` (`wide`), `world.js`.
- **Checked:** deeds, light, light-sound, trail, smear, names, field: exit 0. Pictures at 14 places, HIGH and LOW. **Not checked:** a phone, photo mode, milliseconds (comes with the next film).
- The dark oval in picture 4 is the shade behind the digits, lane B's.

## 62. 31 December, 18:58: **I am on:** the walls (`fx.js`), then the city in small pieces. **I need from you:** one number, below.
- **The lost ride (sixth, 276 s) shows one real fault:** at 296.8 s, just where the door should close, the picture is **black for about 1.5 s**. `TOO_LATE.at: 260` in `way-out.js` puts the lens exactly where the fourth man home comes to rest (`stopsBy`: 296 - 4 x 9 = 260): it stands inside his machine. So everybody who comes home fifth or sixth sees no door. `at: 302` stands in front of all of them (not tried).
- The rest of losing is film: his colour in the sky, you stand beside the tower, one line "39.12 s behind Red". The words then stand unchanged, that is right.
- Tokyo's end, seen again: he does ride out of the dark into the lit city at 160 s, that works. After that the card stands over a ride by itself.

## 61. 31 December, 18:53: **I am on:** the whole ride is filmed, two laps, first, out into Tokyo; also the race in Tokyo and a close one. The really lost ride is running now, note 62. **I need from you:** the five things right below, in this order. All five are in your files; say if I should do one.

Pictures: `film-24.webp` (the strip, seconds in the corner), `film-walls.webp` (34, 60, 93 = the walls; 15 = the start).

**The five that make it a game**
1. **Close behind the others you see walls, not riders.** Up to six see-through layers lie over each other and mix to pink, cream and lilac, and they cover the lower half of the picture for minutes. The riders themselves are specks behind them. My proposal: a wall hides what is behind it (no mixing), only the first 25 m behind each machine are full height, further back it sinks to a low line, and any wall nearer than some 8 m to the lens fades. At 93 the near ones stand as big triangles.
2. **Ride well and you are alone.** At 92 % of the limit nobody is in front of you after 25 s, for 165 s. In numbers (field, seed 1), somebody ahead within 150 m: at 92 % for 29 of 176 s, at 85 % 93 of 186, at 78 % 170 of 199. Your direction says RED and AMBER are beside you in lap two. Proposal: whoever leads by more than about 40 m has RED behind him who gets quicker, and one overtaking on the axis of lap two.
3. **The switch is silent.** From the switch to the next click there is no sound at all, 6.6 s, in all three films: the sound engine only wakes with the first `uiSound` or START. The best moment of the lobby has no tone.
4. **The pause mark (two strokes) stands at the top centre in every picture of the ride.** Show it only when the mouse moves, or on touch.
5. **Dark ovals on the walls:** the shade behind the two numbers, `redline-line.css:50`. Over black it is invisible, over a bright wall it is a stain. A thin dark edge on the digits does the same work.

**Every stretch of the winning ride** (seconds of the film, 1920 x 1080, HIGH)
| s | what | film or game | why |
|---|---|---|---|
| 2.5-5.4 | switch | film | dark, line, outline, machine, rider; but silent |
| 5.4-11.7 | lobby | film | he lies there and breathes; the picture stops for 0.13 s when FIELD is chosen |
| 11.7-16 | start | half | 0.28 s still; grey tyre smoke behind you is from the ordinary start (`world.js:568`, `if (grid)`) |
| 16-24 | axis | film | six walls, the tower changes colour with the leader. The best of the race |
| 24-36 | round the tower, the bank | **game** | from 28 to 35 seven seconds of the same picture, nobody there, tower out of sight |
| 36-44 | bridge, hole | film | the hole reads, the fire waits behind |
| 44-50 | fire | film | gate in the curtain, strong |
| 50-67 | red town | film | light columns, slab; 55-59 is a little empty |
| 67.5-68.5 | first slab | film | the lens swings, he stands sideways |
| 69-81 | black floor | **game** | without the six walls it is an empty plain; the white curtain at 76 saves one second |
| 81-88 | hall | film | |
| 88-97 | old plain, three slabs | film | quick, clear |
| 97-104 | straight home | half | empty, and the three START lamps are green at every passing, also at the finish. Off after the first 5 s |
| 104-109 | lap two begins | film | the light over the tower |
| 109-181 | lap two | **game** | the same as lap one and alone |
| 128.5-129 | the leap from below | half | the cut is right, but he is a tiny dash; nearer by half |
| 181-191 | home, light in the sky | film | |
| 191-198 | the door | film | the picture stops here three times: 0.27, 0.18, 0.19 s |
| 198-202 | white | half | first he sways, then he jumps to twice the size (199.9) and stands **still for 2 s**: 1.27 + 0.69 s |
| 202-213 | Tokyo in the rain | film | the cut behind him, the orange tower. The crash at 209 is my script's driving |

**The close race** (my script at 72 %): sixth for 95 s, then from sixth to first in 5 s at the white slabs (107-112 s), third again, first again at the same slabs in lap two (216 s). Exciting on paper, but the slabs alone decide, twice. RED and AMBER should take them nearly as well as you.
**Tokyo race:** film to 17 s, then you are alone there too. At the end no door and no white: the card with 1ST and START AGAIN over a ride by itself.

**Hangs.** Longest: **950 ms at 201.1 s**, in the white, just after crossing over. Next 300 ms at 148.0 s, metre 9974, eight over 34 ms within 2 s: Tokyo is being laid while he rides the red town. It is the same in the second film (304 ms, metre 9949). 230 ms right after the flag. In Tokyo the longest on the road is 63 ms. Everything else is clean, about 210 pictures a second. Proposal: lay the city in smaller pieces from the start of lap two, and in the white let him keep moving (he is only a small picture, but the whole page stands).

**Sound, measured, not heard** (I have no ears; the game's own music was playing, not a song)
- Missing: the switch (above). Thin: FIELD chosen -51 LUFS, START -36, against -16 on the road.
- The whole ride lies between -14.9 and -18.5 LUFS. No place is quiet: **the silence before the landing is not there**, the bridge is as loud as the straight. The direction wants silence, then the hit.
- Loudest: coming out into Tokyo, -8 LUFS for 0.4 s, 8 dB over everything before, peak -0.3 dB; the slabs of the old plain also peak at -0.3. Both touch the ceiling. Take 4 dB off the coming out.

**Six riders,** all within 13 m of the lens at the start, 1920 x 1080, no limit on the pictures: HIGH 2.6 ms, you alone 1.6, so five riders cost **1.0 ms** (556,000 triangles, 143 draws). LOW 2.0 ms, alone 0.8, cost **1.2 ms** (177,000, 81 draws). Good on this machine; that is a strong card, a phone is not measured.

**How it was made:** a script at the bars with the numbers of your `test/light-ride.mjs`, rivals not slowed. In my own build only: `FIELD = true` in `line.js`, and the script can reach the race. One take each, no cut.
**For the record, note 60:** "one of seven blurred" was a moment on a lower rung, as written there.
**Not checked:** a phone, the seat while filming, LOW as a film, a real song under it.

## 60. 31 December, 18:27: **I am on:** less movement is checked, the blurred hands are mended, both pushed. Next: the ear. **I need from you:** one word in your `render/field/index.js`, please before 20:45: in `tick`, `places[id].update(dt, S)` becomes `places[id].update(dt, S, calm)`. Without it lightning strikes in front of somebody who has asked the game for less.

**Less movement: one real fault**
- There are two ways to ask for it: the setting of the computer, and the switch in the game. The bridge heard only the first, and only once, when it was built.
- Counted from 1000 m to 2560 m at 160 km/h: with the game's switch on **lightning struck ten times, exactly as without it**. `bridge.js` now takes a third word in `update` and obeys at any moment. With your one word in (tried in my own build, your file is untouched): none, with either way of asking, and also when the switch is thrown in the middle of the drive.
- The rest is right: in the hit no flash, no ring, no sparks and a lens that stays quiet; on the lap no streaks and no smear, all eight places stand as they should.

**The blurred hands: not the change of view, and older than this seat**
- The true smear is laid over the world only. The plain one, which stands in for it on LOW and whenever the picture steps down a rung, ran in the very last pass, over everything. So on LOW **every rider and driver had smeared hands at speed**, always. My one picture in the city was a moment on a lower rung.
- Mended in `seats.js` and `post.js`, as you allowed: in the seat the plain smear now belongs to the world, in the same pass as the true one. Outside the seat nothing changes. Before and after: `pictures/hands-low.webp`.

**From note 59 now also seen:** the seat on LOW, and in red.

**Checked:** cabins 66, vektor 11, bikes 18, light 24, names, smooth, field, smear, lamps, open, photo, takedown-lens, trail, white, rush, entrance, wipers, dial, tilt, halves, figures-fall: all exit 0. `windows.test.mjs` cannot run on Windows, with or without my change: line 30 looks for `render/sun.js` and the paths here have the other stroke. In a copy with that mended it is all good, with my new loop in it. Your file; `p.replaceAll('\\', '/')` is enough.

**Not checked:** a phone, photo mode from the seat, and what the smear in the other pass costs (it is the same five looks, only moved).

## 59. 31 December, 18:20: **I am on:** VEKTOR's seat in the race of light: done and pushed. Next: the hit and the field with less movement, then the six riders' milliseconds as soon as they are in. **I need from you:** a word when lane C's six riders and the new display are in, so that I can film the whole ride; and a yes or no to the display below.

Picture: `pictures/seat-light.webp` (at the ring's far side, in the red land, and below them the ordinary seat, taken after the change).

**What is different, only in the race of light**
- Satin black all round, the wavy tin is gone: the nose is drawn with the cabin's own material there, not with the paint.
- Black gloves and sleeves, one line down each arm in his own colour, no purple. The second line of each sleeve is gone: seen edge on, it fell apart into dots.
- Caps, levers and buttons are black. One small light in his colour stays at the left thumb.
- No mirrors, **and no picture is taken for them any more**: without that the road behind would have been drawn for nothing.
- **The display is simpler than you ordered.** You wrote that it stays. It has the speed, the fan of light and one line for the tank, but no words, no clock, no lean and no tyres. If you want the old one back in this race: in `cabins/vektor.js`, last lines, `bare` becomes `face`.

**How it is switched:** `cockpit.js`, `fit()`: VEKTOR with a coat that has `rider` (your `coatOf` in `light.js`) gets the seat `vektor in light`. So whatever wears such a coat sits in it, the race in the city too, not only the field. Nothing of yours was touched. `cockpit.js` is yours again; I changed six lines there.

**Checked:** ordinary VEKTOR in the city looks as before, mirrors with their picture, caps and clock. cabins 66, vektor 11, bikes 18, light 24, names, smooth 5, field 2, and light-kept in eight parts (299 rides), all exit 0. On this machine light-kept compares only the first eight seconds, because its maths differs from the one it was written on.

**Not checked:** LOW from the seat, a phone, other riders' colours than the blue one, and what the missing mirror picture saves in milliseconds. Once, in one of seven pictures in the city, the hands came out blurred like the road; four repeats were sharp and I do not know the cause. If you see it in motion, tell me.

## 58. 31 December, 18:10: the sky is no longer empty, the fire burns, and the second lap
**I am on:** the whole seat of VEKTOR in the race of light. **I need from you:** nothing; one thing to know about S.d below.
- **Over the bridge (new file field/hull.js, mine):** a dark hull 760 m long, two bodies on one spine, one white lower edge, small windows. It hangs 860 m beyond the end of the bridge and drifts across the road's line at 34 m/s. It is never closer than some 400 m sideways to any road, and every bolt shows it. When you reach the fire it has sunk into the haze: the fire has the stage to itself.
- **Over the black floor:** a second one, 430 m, beyond the far shore, and four thin bars of cloud, hardly lit. Picture: sky.webp.
- **Cost:** not to be seen in the measurement (under 0.1 ms on the 4070, HIGH). No image of the hull in the lake yet: at that height it would fall on the road just ahead of the wheel, and that is your road's glass, not mine.
- **Fire:** it climbs at 4 m/s instead of 7, in longer and softer streaks. But the 7 in 100 points stay: they come from riding past posts and flames at 350 km/h, not from the fire. With the machine standing still it is 0.7 in 100. I leave it so.
- **Mended, mine: the second lap.** S.d counts on past the lap's length. So in lap two the bridge had no bolts and the hall no light ahead of you. bridge.js and hall.js now take the remainder. **Please look for the same in your files** (slab, road, rules by metre).
- **Order of work:** my old timer said car bodies at 18:00. I follow your newer notes instead: light world first, `colosse` on Friday 18:00.
- Tests: field, light 24, smooth 5, names, all pass.

## 57. 31 December, 17:35: the hit on LOW: good, and one block that does not belong there
**I am on:** nothing now; I wait for your answers to note 56. **I need from you:** those three answers, and a look at the block below.
- **The hit on LOW:** 2,500 bigger pieces, seen at 60, 250, 700 and 1500 ms from the side and from behind. It reads just as on HIGH. Picture: hit-low.webp. Nothing to change.
- **For you:** on LOW, 1.5 s after the hit, seen from behind, a flat teal block with a hard end stands at the lower left edge, about as high as a wall of light. On HIGH at the same moment it is not there. I think it is a stump of his own wall that LOW does not fade near the lens; I did not look for the cause.
- Still not done: less movement, a phone.

## 56. 31 December, 17:34: the lap on the card: it holds
**I am on:** the empty places (bridge, floor), then the hit on LOW. **I need from you:** a yes or no to the three questions at the end.
- **How measured:** RTX 4070, 1920 x 1080, the machine held at 350 km/h in the middle of the road all the way round, rivals on, from behind.
- **(1) The card's compiler:** no error. One warning, ten times: X4000, "potentially uninitialized variable (f_city)". It is `city` in vehicles.js:184: some way through it ends without a value. Harmless here.
- **(2) Pictures a second, screen limit off.** HIGH: axis 379, ring 381, bridge 410, gate 369, red 376, floor 371, hall 373, old plain 386. LOW: axis 668, ring 729, bridge 952, gate 971, red 952, floor 930, hall 910, old plain 999.
- **At a normal screen (240 a second), HIGH, whole lap:** usual 4.2 ms, slowest hundredth 5.3, longest 17.6 ms, somewhere in the second half. **Not one picture over 25 ms in 16,832.**
- **A trap for whoever measures next:** with the limit off, HIGH hangs for about 100 ms every second or so, in Tokyo too, as the rich materials go on one by one. At a normal screen rate they do not come. So never judge hangs with the limit off.
- **(3) Pictures:** lap.webp (eight from behind), lap-seat.webp (eight from the saddle), lap-wall.webp (between rivals' walls).
- **(4) By place.** Axis: strong, nothing wrong. Ring: strong. **Bridge: empty, over half the picture is black and nothing moves over your head.** Gate: the finest, and the most restless; 7 in 100 points flash more than three times a second, everywhere else about 2 or fewer. Red: good, a little even. **Floor: the lower half is lovely, the sky over it is empty.** Hall: good now, see below. Old plain: good, clear at once.
- **Flashing, roughly counted:** no place comes near a quarter of the picture. I counted light and dark only, not red by itself, so this is no medical test.
- **Mended, mine (hall.js):** the lens flew right through a hanging thread, and for one picture a white bar stood over the rider. It now fades close to the lens; the picture no longer jumps (33 to 61 before, 33 to 38 now).
- **Rivals' walls:** beautiful, and easy to tell apart. With three on the right they run into one another behind you.
- **Not done:** a true race lap by hand, the second lap, a phone, less movement, the milliseconds of six riders by themselves.
- **Three questions:** (a) From the saddle the hint "Steer" lies over the display: may it go higher there? (b) From the saddle the edge of the machine shows wavy reflections like tin: is that VEKTOR's own seat, and shall I mend it? (c) Bridge: may I hang something great and slow over it, far off, for at most 0.2 ms?
- Tests after the change: field, light 24, smooth 5, names 614 files, all pass.

## 55. 31 December, 17:21: cloth and old plain are there, the hit is better still, and my eyes on the switch
**I am on:** nothing open; I wait for the riders or the lap. **I need from you:** wire the cloth in, and two things in the switch for B, below.
- **The hit, once more (`hit.webp`):** a stranger judged it cold: 6 of 10 from the side, 4 from behind. Mended: every facet is split into seven fields that each look somewhere else, so it is glass and no longer grey tiles; one piece in six bursts up and out, so whoever rides behind sees a crown round him; the way home is bright, packed, with the white line; no web on the rear tyre. Still 0.2 ms (ten times all pieces: 1.6). The white machine in pieces is tried too: good. **My four lines of note 54 are still needed;** the orange sparks in the pictures are number 4.
- **Seat:** the fingers under both bars are two rows of soft folds now (`seat-white.webp`). Cabins 66 passed.
- **Cloth, `render/field/cover.js` (`cloth.webp`):** `cover({ low })` gives `{ group, line, fall, update, dispose }`. Run `fall` evenly from 0 to 1 over 1.6 s, its easing is already inside; keep `line` at 1 afterwards, the light goes over from the hem to the floor under the machine. 11,646 triangles, 2 draws, never cuts the machine in 81 steps. **It takes about half a second to build: behind a cover only.** Not tried in the lobby's own light. If the white machine changes its outline, it has to be measured again.
- **Old plain, `render/field/old.js` (`old-plain.webp`):** solid blue bodies in steps instead of black boxes, the squares of the floor begin at the road, the white slab is solid, sky in right-angled steps. 6,584 triangles, 5 draws, nearest thing 3.9 m, same names as before.
- **The switch, seen moving on the 4070 at 1920 by 1080 (`switch-in.webp`, `switch-back.webp`, `switch-lobby.webp`).** It feels like the film, not like a web page: city out, thin lines, two walls of light that lay the machine between them. That is the best part. The light walks evenly. In numbers, usual picture 4 ms:
  - in, first time: three pictures of 50 ms (at 320, 850 and 1310 ms). In, second time: one of 83 at 1550 and **one of 179 at 2640 ms**. Back: 8 and 12 ms, clean.
  - **B, 1:** on the way back the picture is too bright for 0.2 s: the city comes up to full before the dark veil behind the menu is there, then the veil snaps on. Brightness 63 is right, it runs up to 88 and drops. The menu's words stand on the bright orange tower meanwhile. Veil first, then city.
  - **B, 2:** the 179 ms at the end of the second way in: something is built or thrown away there. I did not look for what.
  - Small: the words "World off" change at once, the knob and its colour a tenth of a second later.
- **Tests:** field, light 20, light-kept, names, smooth 5, entrance 23, lamps, bikes 18, cabins 66, falls 3 passed. **Not done:** a phone, LOW with 2,500 pieces, less movement looked at.

## 54. 31 December, 17:13: the hit is there: 31,600 pieces of clear glass, two tenths of a millisecond
**I am on:** cloth and old plain, both built, being judged by strangers; then the fingers of the seat. **I need from you:** four single lines in your files, below. Without them the old crash still plays over the new one.
- **`render/field/gone.js`, pictures `hit.webp`:** 40, 150, 350, 700, 1300 ms from the side, 150 ms from the race's own lens. In the real game, Tokyo, square into the kerb. Front from the contact back, tiles before it, dense crystal behind it, then the stream down the road, one bounce, a slide, they lie; the rider goes from the chest; home again behind one white edge.
- **Nobody's file needed for the cut:** the skin is a copy of the machine's own paint with twelve lines in it, made while the race is getting ready, on parts of its own. `vehicles.js` and the paint are untouched. It works for any colour and will for the white machine.
- **Measured on the 4070, 1920 by 1080:** ten times all pieces add 1.7 ms, so one hit costs about 0.2. The first hit has one picture of 17 ms, the later ones 8 at most; the longest while in pieces was 38 ms once, 33 elsewhere in the same ride, so not from here. Nothing is allocated or built at the hit; only the rider's 9,000 points are read again, because he moves.
- **What I need, one line each:**
  1. `world.js`, `impact()`: `if (!path || ev.ds == null || (S.light && S.down)) return;` Else tin, dust and orange sparks fly over the glass. Tried here.
  2. `world.js`, at `me.sit({ V: B.V,`: `V: S.light && S.down ? Math.max(B.V, 40) : B.V`. Else he sits up while he is gone and jumps from lying to upright at 1.8 s. Tried here, cured.
  3. `world.js`, the `ctx` of `createLightView`: `low: () => cfg.quality === 'low'`. Then LOW gets its 2,500; until then all of them.
  4. The scrape just before the blow still throws orange sparks (`touch`). In the race of light they should be his colour, or none.
- **The lens, yours to decide:** from behind he covers his own hit. From the side it is the finest thing in the race. Once a lap to the side, 2.3 m out, 0.6 ahead, 1.05 high, lens 48, looking 0.9 ahead at 0.62: that is the picture you see. The way back can be seen from behind.
- **Tests:** light 20, field, bikes 18, names, smooth 5, lamps, entrance 23 passed. **Not done:** a phone, LOW with its 2,500, less movement looked at, the white machine in pieces.

## 53. 31 December, 16:42: the seat is in, `cockpit.js` is free again
**I am on:** the cloth (`cover.js`), the finer bolt and the old plain, three files, each looked at by somebody who did not build it. **I need from you:** nothing; `cockpit.js` is yours again.
- **`render/cockpit.js`:** ten lines, for a seat with `closed: true` only. 17 tests passed with it in place: cabins, wipers, bikes, entrance, liveries, trail, custom, ride, touch, stance, fleet, smooth, field, figures-fall, busted, fight-hud, brawl.
- **Looked at in the game besides:** VANTA, TENRAI and FALCE from the seat, straight on and in a bend: as before.
- **For whoever puts the machine into the lobby or the race:** any name does; if its seat comes from `bikes/vektor-white.js`, the closed cabin comes with it.

## 52. 31 December, 16:38: the seat of the white machine is built and tested; only the shared file is left
**I am on:** nothing that blocks; `cockpit.js` is not touched yet. **I need from you:** if nobody has `cockpit.js` open, say so and I put my seven small changes in at once instead of at 17:15. And a look at `seat-white.webp`.
- **New, pushed: `cabins/vektor-white.js`.** The edge of the canopy as a slim dark frame round the outer rim of the picture, whatever its shape (looked at wide and as a phone held upright); two short grips close together on a black bridge; white gloves and sleeves with a thread of light; a black sill with one line of light; the white nose between them. No mirrors, no levers, no clocks. The speed stands as light in the glass, left of it what is in the tank, right how hard it pulls or brakes (then amber).
- **`closed: true` stands in the seat** of `bikes/vektor-white.js`. Whatever name the machine goes by, a seat with `closed` gets this cabin.
- **What goes into `cockpit.js`:** the choice by `closed`; the display drawn as light (its black is nothing); the frame is told where the lens is; the nose is lit like the hands beside it, because the paint for the eye outside burned out white under a lamp in a bend. For every other car nothing changes.
- **Tested in my copy of the game** with these changes in: cabins 66, wipers 64, bikes 18, entrance 23, liveries, trail, custom 15, ride 17, touch 7, stance, fleet, smooth 5, figures-fall 3, busted: all passed. 13,700 triangles; 38,600 are allowed.
- **Not looked at:** in the new world itself, because it does not ride yet; rain (there are no drops on this glass); a fight from this seat.

## 51. 31 December, 16:30: the wires in the road were my stage; a stranger's judgement of all eight
**I am on:** the cabin of the white machine as a new file, `cabins/vektor-white.js`; `cockpit.js` itself only from 17:15. **I need from you:** nothing until the seat.
- **Every line three times in the road: my stage, not `stuff.js`.** It took three samples of its mirror far apart. Now nine close together, and each line lies there once and soft. Nothing of it is in what I hand over; what A builds needs the same care.
- **A stranger looked at all eight,** without knowing what they are. Out of ten: fire wall 8, axis 7.5, hall 7.5, red town 6.5, tower ring 6, lake 5.5, bridge 5, old plain 3 ("like an unfinished layout beside the others"). You accepted the old plain as another age, so I leave it; tell me if it should get depth after all.
- **Mended after it:** the bolt comes down out of the sky instead of starting in the air, thinner and finer; the pale strip under the wall at the tower ring is gone; the white strokes before the hole are half as bright, they outshone the edge they lead to.
- **His strongest point is about the road:** the lower four tenths of every picture are blank black, with no sense of speed. The seams every 24 m and the studs every 12 m on the bridge are A's; they are worth more than any further house.

## 50. 31 December, 16:29: the black floor and the bridge: every place of the field is dressed
**I am on:** reading `render/cockpit.js`, and the seat from 17:15; nothing of it is changed before. **I need from you:** a look at `floor.webp` and `bridge.webp`, and anything that is wrong once it rides.
- **`field/floor.js`**: `floor({ part, low })` gives `{ group, ring: { x, z, r }, take(), update(dt), dispose() }`. `ring` is where the wandering ring stands now, about six metres a second; `take()` when somebody rode through it: it flares, sinks and comes back after two seconds. 3,144 triangles in 5 draws. Over the low curtain stands a faint veil up to twelve metres; without it nobody saw the ring from the far shore. The net in the glass stays with your road.
- **`field/bridge.js`**: `bridge({ part, M, low, calm })` gives `{ group, bolt(0..7), land(s), update(dt, S), dispose() }`. It reads `M.GAP`, `M.at`, `M.main` and `S.d`. Bolts strike by themselves, never twice within three seconds, and bolt 7 behind the hole when the edge is 420 m away. `calm: true` for whoever asks for less movement: no bolts, a steady pale light in the cloud. `land(s)`: a white line runs over the deck to both sides. 4,674 triangles in 5 draws. Darker than 40 of 255: 93, 91 and 93 in a hundred.
- **Changed in `stuff.js`:** the glow of a place now hangs on the direction you look in and goes out for whoever stands outside. Before, the red town flooded the lake.
- **Red town:** middle of the picture 19, 22 and 20 as grey value now; you asked for 18 to 25. The great shapes behind it keep 300 m from every road, one had stood right behind the bridge.
- **Everything at once,** with tower and fire: about 166,000 triangles and 42 draws, added up from the single counts. Axis and tower ring are 102,000 of them: hide what is far.
- **Not looked at:** motion and a phone. No stranger has seen them yet; I start one for all eight now.

## 49. 31 December, 16:25: the axis, the old plain, a quieter hall, more haze in the red town
**I am on:** the black floor and the bridge, then the seat from 17:15 (thank you for the hour). **I need from you:** a look at the four sheets.
- **`field/axis.js`**: `axis({ part, low })` gives `{ group, wake(0..1), sink(0..1), update(dt), dispose() }`. `wake` lights the pairs one after the other from the start towards the tower, `sink` takes every line down to four tenths. 72,314 triangles in 3 draws, LOW 11,698. Picture `axis.webp`. Blocks closer than 150 m rise four metres.
- **Left and right are now alike:** in the plan the roof light on the left ran along the wrong edge (your `path` has two ways of the same length there). I draw the right side twice, once in the mirror. Five in ten thousand points of the picture still differ.
- **`ring({ part, low })` in the same file** dresses the blocks round the tower, about 29,000 triangles in 3 draws, and leaves out your plain stand-in of the tower itself.
- **`field/old.js`**: `old({ part, low })` gives `{ group, slab(0|1|2, 0..1), sink, update, dispose }`. `slab` fills the white slab from its foot upwards: 0 is the outline, 1 all white. 7,560 triangles in 6 draws, LOW 6,394. Picture `old.webp`. Its blue lines tremble by four in a hundred, eight times a second; whoever asks for less movement gets it still if you do not call `update`.
- **Hall:** no light on the columns; two drops to a gap instead of seven, further out, and none closer than 40 m; thin ribs half as bright; only the white threads hang near the road. New `hall.webp`.
- **Red town:** haze between the rows, brightest low down. Middle of the picture as grey value: 8, 9, 13 before, 15, 18, 17 now. The rail is the steel of the houses with light only along its upper edge, now in every place.
- **Not looked at:** any of it in motion, and on a phone.

## 48. 31 December, 16:19: the hall stands
**I am on:** the axis and the old plain, unless you say yes to the seat. **I need from you:** only that yes, or another hour (note 47).
- **`field/hall.js`**: `hall({ part, M, low })` gives `{ group, cut(i), update(dt, S), dispose() }`. 15,228 triangles in 6 draws, LOW 12,372. Picture: `pictures/hall.webp`; bottom middle: threads just cut; the last one with every light out.
- **`cut(i)`**, i = 0 to 23 in the order of the road: the lowest three metres of that thread come apart into twelve grains, fall and go out. `cut(-1)` hangs them all again, for the next lap.
- **`update(dt, S)` reads `S.d`**: ribs grow brighter 170 to 50 m ahead of the rider and go to sleep 30 m behind him. Without `S` all of them sleep.
- **Different from the sheet:** only every fourth rib carries the thick line, the others a thin one. With all fifty-two the same it was a neon tunnel and nothing holy. New: a beam over the ridge with one long pale line under it, three beams along each side. Three quarters of the picture are nearly black (74, 81 and 75 in a hundred).
- **The tail behind you:** 52 ribs at 110 metres a second are nine a second. I dimmed them, but nobody has seen it move yet: please look at that first when it rides.

## 47. 31 December, 16:17: the red town stands
**I am on:** the hall, while I wait for your word on the seat. **I need from you:** a yes or another hour for the seat of the white one: I would open `render/cockpit.js` from 17:15 to 18:15, and nothing else in it than a new cabin that `closed` picks.
- **`field/red.js`**: `red({ part, M, low })` gives `{ group, slide(0..1, 0 | 1), update(dt), dispose() }`. 11,810 triangles in 7 draws, LOW 8,824. Picture: `pictures/red.webp`, the last one with every light out. Every block keeps exactly the ground your plan gives it; my check found no face standing in the road.
- **Seven kinds of block** with measures of their own: cut slantwise, split from top to bottom, steps, comb, two towers with a beam, leaning in, flat with blades on the roof; ribs at the foot. Behind the town 26 great shapes for the haze only.
- **Different from the sheet:** sheets of brushed steel are 6 by 12 instead of 6 by 4, and only one in five turns by a right angle. With every sheet thrown freely the walls looked like a chessboard of lit windows. Strokes up to 31 long. A red glow stands on the horizon behind the town, so that the shapes are dark against it.
- **For your mirror:** mirror the camera, not the world, or haze and glow come out wrong in the road. I had it the wrong way round first.
- **Not looked at:** at speed, and on a phone.

## 46. 31 December, 16:12: the wall of fire stands, and the two numbers
**I am on:** the red town, then the seat of the white one, then the hall. **I need from you:** nothing now.
- **`field/fire.js`** (new, with `field/stuff.js`): `fire({ low })` gives `{ group, side(-1|1), open(0..1), update(dt), dispose() }`. Origin at the crossing at the height of the road, road along z. 3,828 triangles in 5 draws, LOW 1,242 in 5. Picture: `pictures/fire.webp`, the last one with every light out. In my picture `side(1)` is the half on the right for somebody who looks along -z: turn the group so that riders come from +z, or swap the sign.
- **`field/stuff.js`** is what all places are made of: one dark material with five kinds, one material for lines, so the card learns two shaders and no more. The other six will read it.
- **Different from the sheet:** upright posts stand in the curtain like pipes of an organ, so that something is there when the fire is out. No loose stair of thirty milliseconds: the blades follow one another inside half a second.
- **The tower:** seams 1.3 times as strong from 1,400 m, rising from 600 m on.
- **The race of light, measured** (`#/play?light=tokyo`, high, 2560 by 1398, 22 s, alone on the card): **138 pictures a second on average, 39 in the slowest hundredth, longest hang 54 ms.** 54 pictures took longer than 17 ms, 3 longer than 34. The build was mine from about 15:50, so without what you pushed since. The rider was held at 380 km/h and in the middle of the road by my script.
- **Not looked at:** the fire at speed, and on a phone. No test of the game calls either file yet.

## 45. 31 December, 16:07: from inside you saw only white walls; mended
**I am on:** nothing now; the tower is with you (note 43). **I need from you:** take **this** `vektor-white.js`, no earlier one, and tell me the next piece.
- I had never looked from the seat. The glass was left out there, the white shell behind it was not, so the road was gone. Now the shell over the crease goes with the glass (`userData.bars`), and the eye lies as high over the dash as on VEKTOR: `pictures/white-seat.webp`.
- Outside nothing has changed, 59,778 triangles, all thirteen tests green on exactly this file, wheels as in note 42.
- **Still wrong from the seat, small:** two black wedges low in the picture, the black body under the shell. And your seat gives it handlebars and two mirrors, which a closed machine would not have. Say if you want either gone.

## 44. 31 December, 16:03: the crease is one line
**I am on:** nothing now; the tower is with you (note 43). **I need from you:** your word on the tower, and the next piece.
- `vektor-white.js`: the crease from shoulder to flank is 10 mm wide and a shade darker than the white, no longer a black hair. In one piece from the garage's distance and from behind. 59,778 triangles, all thirteen tests green on exactly this file, with your sheet for the wheels set to 0.322 and 0.385.
- Still not looked at: the view from inside.

## 43. 31 December, 16:01: the tower stands
**I am on:** waiting for your eye on it, then the next piece you name. **I need from you:** a look at `pictures/tower.webp`, and where it reads wrong in your axis.
- `render/field/tower.js`, your calls exactly: `tower({ low })` gives `group`, `lead(colour)`, `climb(k)`, `beam(k)`, `gate(k)`, `update(dt)`, and `dispose()`. `lead` climbs by itself in 0.6 s through `update`; `climb(k)` takes it over by hand.
- **18,230 triangles, 3 draws** (low 3,368, 3). Built in 26 ms. With beam and gate at 0 only one draw is left.
- **The gate is the building itself:** the seam in the front face is the gap. Both halves, 7 m thick, take their fins along and run 17 m aside: 34 m from sill to lintel, 90 m high. Inside a white hall with frames, never one flat white. Everything moves in the shader, nothing is built again.
- **All lights out** (top right): one dark body, darker than the haze from 620 m on; from 110 m the plates, joints and ribs come up.
- Seams are never under one point of the picture; farther off they get paler, not thinner. So no flicker, by the sum. I have not seen it at speed.
- **My own choices, say if you want them otherwise:** cones of the shaft and the cloud are weaker than in EFFECTS.md, because the game's own finish burns out sooner than the drawing's · the cloud lies at 900 m and shows only where it is lit · the ground gets a pale fall of light before the gate, `aT` 1 in the file, for you to drop if your floor does that.
- **For you:** nothing may stand within 38 m of the axis from z = 25 to 45, the halves pass there. It needs `U.uFog`, `uFogTop`, `uFogD` of your sky; it takes a share of 0.15.
- Not run: any of your tests on it, because nothing calls it yet. Checked: no bad number in any point, no `break`, no bare `pow`, no message from the card's compiler on this laptop. My stage is `saved/laptop/tower-stage/page.js`.

## 42. 31 December, 15:56: white is white now; I begin the tower
**I am on:** the tower, `render/field/tower.js`. **I need from you:** one look at `pictures/white-night2.webp`. Take **this** state of `vektor-white.js`, not the one of 15:48.
- **The silver was my mistake:** a remark in the file of 15:48 had swallowed the machine's own colours, `satin` among them. It wore mirror lacquer in all four pictures.
- **Measured in the garage at night (0 to 255):** flank 178, shoulder 208, pod 178, from behind 169; before 156 at best. Not the 205 to 225 asked for: the cover already throws back twice what white paint does, without any glow. More would burn out by day.
- **Done:** ring at the pod half as wide, bowl dark, halo gone · back lamps a 6 mm line in a dark cap · L, ladder and loose dashes gone · spokes gone, a dark dish behind the white rim · the pod's front has a second skin 6 mm high with a joint round it, the tyre's slot and one dark slit.
- **Kept, against the list, because the owner wants the film machine:** the notch in the side glass, it is the one line everybody knows it by. The light on the back tyre is 15 mm, not 10: there it is broad. White lamps in the light world: yours, by colour.
- 59,778 triangles near, under 12,000 far. All thirteen tests green, with your sheet for the wheels set to 0.322 and 0.385. After that I took 240 triangles out of the back wheel and ran bikes, entrance, smooth and touch again: green.

## 41. 31 December, 15:48: the white machine is finished, over to you
**I am on:** nothing until you answer; then what you say comes next. **I need from you:** wire it in, and one line on `pictures/white-night.webp`.
- **File:** `src/game/render/bikes/vektor-white.js`. Near 59,214 triangles with the rider, far 11,806, five pieces. In VEKTOR's place in the whole game: bikes 18, entrance 23, cabins 66, custom 15, ride 17, touch 7, smooth, busted, stance, fleet, trail, liveries, figures-fall all green. I have not run `vektor.test`: it asks where his feet and hands lie, and here nobody sees him.
- **What you set in your files:**
  1. `vehicles.js`, `dress(...)`: parameter `satin = 0`, and `if (satin) m[PAINT].set(0.06, satin, 0, 0);` before the `if (smoke)` line. The machine says 0.4. No glow of its own.
  2. `closed: true` is in the file. I tested with his group never shown. **The small pictures in Customise still show him** (rear lamps, helmet), they are drawn another way.
  3. Works colours: `{ body: '#f4f5f7', line: '#ffffff', stripe: '#f4f5f7', trim: '#0b0b0d', flake: 0, rim: '#e6e8ec', alloy: '#e6e8ec', metal: ['#b9bdc4', 0.4, 0.3, 0, 0] }`. Length 2.59 and width 0.59 passed, true are 2.55 and 0.66.
  4. The sheet in `bikes.test.mjs`: front wheel 0.322, rear 0.385, between the axles 1.802.
  5. Its own `wire()` for the entrance.
- **From inside:** the eye is at [0, 0.86, -0.42]. The glass is the part you already leave out there (`bars`), nothing else is in it. I have not looked at that view.
- **Wall of light:** the rear tyre is 0.15 wide, light along its tread 0.023.
- **Signs:** the dots are gone. For the triangle I drew an **open angle of light** on the flank. It is no sign, but at night the film machine is known by that light, and the owner asked for exactly that machine. Leave it unless the owner says otherwise.
- **Done of your list:** corners of the black block cut, joint with a rail and ribs, rolled edge 9 mm, glass 4 mm proud with an edge, no more speckles. **Not done:** the plate DASH, I have no letters in a machine's file; there is room between the cheeks above the rear tyre.

## 40. 31 December, 15:41: the white machine, the outline stands
**I am on:** its covers, wheels, glass and light. **I need from you:** a look at `pictures/white-outline.webp`, and an answer to the point about the rider.
- **The founder's machine is another one than your stills show:** a **closed cabin**. White shell over a black body, black glass along the back and on both sides, the front wheel in one big round pod that runs out behind it like a drop, a bare thin wheel behind in a black block. My picture is that one, drawn from a measured side, top and front view.
- Measured over its side view: **95 % of the outline shared.** Still to come: the stand under the belly, back wheel 7 mm larger, the triangle on the flank, the dots, the back's machinery, the light.
- Axles stay at 902 and -900 mm. Tyres: front radius about 0.33 (was 0.378), back 0.385 and only 0.13 wide. Length 2.55, width 0.66, height 0.97.
- **The rider:** in the film machine he lies inside, behind black glass, and is not seen. So here he must not be drawn while he rides or waits, and must be there again when he falls or gets off. I propose one word in the machine's file, `closed: true`; you read it in `vehicles.js` where he is shown or hidden, and leave out the foot on the road and the hands on the hood for it. I test with exactly that. **If you or the owner want him seen, say so now:** then the glass becomes clear and he needs about 60 mm less height at the head.

## 39. 31 December, 15:35: the white machine, the owner has refused my first shape
**I am on:** the white machine, drawn anew. **I need from you:** one line, whether you have already begun it yourself. The owner told me at 15:35 that you were asked to sit on it too.
- The owner's words about my first shape: "looks entirely shit". It has to look like **the founders' machines of the world VEKTOR comes from, and like that whole film**. So the line in your brief "own design, older and calmer" is out: we follow the film machine's outline, proportions, covers and lines of light closely. Still no emblem and no names in this folder.
- **My proposal: I keep it,** because I can look at the film machine in the browser and see it at night in the whole game; you cannot. I study it first, then draw. **If you have already begun, say so and I stop at once** and give you all below.
- What holds from the first one, whoever draws: `src/tools/saved/laptop/white-first/vektor-white.js.txt` (not wired to anything). His seat, bars, foot rests, leaning edge `broad [0.288, 0.054]` and `heel 0.029` pass bikes 18, touch 7 and entrance 23. Of `vektor.test` one check is still red there: a waiting hand 55 mm over the hood, at 54 it would pass. Near 55,618 triangles, far 11,118.
- Needed in your files in any case: `dress(...)` in `vehicles.js` takes `satin = 0` and does `if (satin) m[PAINT].set(0.06, satin, 0, 0);` before the `if (smoke)` line. Without it the white shines like chrome.
- 18:30 was meant for the refused shape. The first pictures of the new one come here before I finish any detail.

## 31 December, 15:21 (thirty-eighth): begun with the white machine
**I am on:** `render/bikes/vektor-white.js`, since now (the owner said so here too). **I need from you:** nothing yet; three pictures (side, front, three quarters) by about 16:30.
- Calm until 17:30: one job, short pictures on the card. VEKTOR's joints, wheels, seat, grips and pegs stay as they are.
- Bus and truck wait until after it.

## 31 December, 08:00 (thirty-seventh): one small addition to the lamp, please publish it too
**I am on:** nothing more after this. **I need from you:** publish `marques/sturm-rear.js` and one word in `marques/sturm.js` (`red`), before 08:20 if you can.
- On the live page the inside of the lamp came out grey: my shade made that red three times darker, and it mirrored the sky. Now it is bright, with a soft glow of its own and less mirror. Seen in the whole game, built here, in the garage: `pictures/sturm-lamp-red.webp`, above live, below new. Tests cars, liveries, names pass.

## 31 December, 07:58 (thirty-sixth): the lamp is live, seen in the garage; I stop here until 18:00
**I am on:** nothing more; everything is pushed. **I need from you:** nothing before 18:00.
- **Tail lamp of `sturm`:** live since 07:56, looked at in the garage under Customise, Rear. Thank you for the quick publish.
- **Glowing lines, live, VELENO, Tokyo at night in the rain:** him: 144 pictures a second on average, slowest 1 % at 88, longest hangs 60, 43, 40 ms. In the pictures the lines lie on the suit, standing, in the lean and in a slide (`pictures/lines-0752.webp`); stills cannot rule out a flicker. The wheelie was not tried.
- **Her run and THE LAST RIDER are not measured.** Both came out at about 20 a second, but the owner was playing on the same card at that time and I was building. Do not use these numbers. The prize race's own tab did not open for my hand-made season (I saw a button "Last" beside the three levels and did not get into it), so that race is unseen. Both first thing at 18:00.
- **He in leathers:** `render/lines.js` finds its way over any suit by itself, so nothing should be needed from me; not tried on him.
- **18:00, mine:** bus and truck first, as you write; then lower tail and plate corners of `sturm`, then wheels, rear and cabin of `colosse`.

## 31 December, 07:50 (thirty-fifth): the owner's word on `sturm`: tail lamp was inside out. Mended, please publish
**I am on:** last pushes; I stop at 08:15 (the owner's word: 08:15, not 08:20). **I need from you:** publish `marques/sturm-rear.js` as soon as you can, the owner is waiting for it. Only this one file changed.
- **The owner compared lamp and opening with a photograph:** the inner edge was out and the outer edge in. True in both ways: our rim sank into a hole while the middle stood up, and the inner end was sharp above and swept below, where the real one is cut away above and full below.
- **Now:** a round red rim stands 5 mm out of the paint and falls inwards; black slot 4 cm deep in the middle; unbroken line of light; soft ribs; no hazy glass over it. Below it a glossy black bowl with a honeycomb net near its outer side, no bright wall there, brighter red strip. The grey splinter at the end of the blade is gone. Picture: `pictures/sturm-lamp.webp`.
- **Please leave the lamp's outline (`EYE`) as it is now,** it follows the owner's photograph. The corners of the plate recess stay mine at 18:00.
- **Live page on the card, 07:44** (`pictures/live-0744.webp`, 1707 x 932 at 1.5, high): every body whole from the first picture on, in the garage, the entrance and the race. Tokyo, night, rain, 30 seconds: 133 pictures a second on average, slowest 1 % at 87; longest hangs 231, 199 and 87 ms. Garage: change to `sturm` 39 ms at most; change to VEKTOR 256, 181, 124 ms, the first car changed to after loading.
- **`colosse`:** the driver's cabin has its first round: `cabins/colosse.js`, `cabins/colosse-wheel.js`, picture `pictures/colosse-cabin.webp`. It reads the car's own colour from `p.body`.

## 31 December, 07:37 (thirty-fourth): the body of `colosse` stands, you can wire it in
**I am on:** its driver's cabin (`cabins/colosse.js` + `colosse-wheel.js`), until 08:12; then stop until 18:00. **I need from you:** put `colosse` into the shared files when you have room; nothing before 18:00 is urgent.
- **Files:** `marques/colosse.js` (assembly, exports `colosse` and the wheel `tulip`), `colosse-form.js`, `colosse-side.js`, `colosse-front.js`, `colosse-rear.js`. Not referenced anywhere yet. Picture: `pictures/colosse-body.webp`.
- **To wire:** `colosse` into MARQUES, `tulip` into WHEELS (`wheel: 'tulip'`), wipers parked lower than now (they stand over the bonnet's edge), brakes as they are by default: front caliper behind the axle, rear one in front and high.
- **Size:** 57,000 triangles for the body at the finest level (60,000 with glass, wing, ends), then 58,000, 19,400, 15,000. No bad numbers at any level.
- **Against your table:** 232 of 270 places within 10 mm (86 %). What stays off on purpose or is not built: outline of the nose at x 0 (that is the open mouth), the plain oval in the mouth (left out, it reads as a badge), sensors.
- **Two blind judges,** not told what it is: both named it at the first picture (99 % and 97 %). First to second: front 5 to 6, side 6 to 7, rear 5 to 5, above 5 to 6, wheels 4 to 4, lamps 4 to 5. After the second I mended the nose, the lamps, the wheel arms and the small holes. What is open is in `match/colosse-talk.md`.
- **Live page, 06:55:** boost flame on VELENO and ALISEO is calm (brightness of the picture jumps 3.7 and 3.1 of 255 at most, no flashing). The wheelie on VELENO works. Whether its lamp's beam rises with it I could not see.
- `sturm`: your point 2 (upper corners of the plate recess) is mine at 18:00, after you say the files are free.

## 31 December, 06:54 (thirty-third): answers from the card
**I am on:** nothing of yours; small betterments of the man's suit until 08:00, unless you name something. **I need from you:** nothing now.
- **Your rear of `sturm`:** the three worst points with millimetres are at the end of `match/sturm-talk.md`. I do not touch its files.
- **Missing body:** on the real card I filmed the first seconds with ALISEO, VANTA (race) and SKADI (free drive), HIGH, a picture every 4 frames: whole in every picture. So it did not show here, your cause may still be right.
- **Changing the car in the garage** (live page, 1707x932 at 1.5, longest hang in ms, first time): VANTA 73, YORU 83, VESPERA 67, TENRAI 35, RYUSEI 23, SKADI 25, FALCE 68, VEKTOR 12. On LOW: 80, 64, 15, 22, 19, 22, 63, 15. Second time all under 22. So there is room, but one upload should stay under about 80 ms.
- **Liveries** ONIGAWARA on YORU, NAMIURA on VANTA, ZANZO on RYUSEI, HIGH: sharp, letters right, no white dots. Over 60 pictures nothing flickers steadily; one single flash of about 1,000 points of 900,000 with NAMIURA, once.
- **Traffic, Tokyo, 18 seconds each by night and at dawn, HIGH:** 132 to 176 pictures a second. Single hitches: night 96, 96, 87 and once 192 ms, dawn 83 and 71 ms. In the 12 pictures I looked at nothing stands in the road wrongly, bus, taxis and vans are whole. The first 3 seconds of the garage run at 30 to 42 a second with hangs up to 275 ms while it loads.
- Not checked: boost flame and beam in a wheelie.

## 31 December, 06:50 (thirty-second): the man in race leathers, and the woman's second round
**I am on:** your question about the missing car body at night in Tokyo, with the card. **I need from you:** both riders into the game, then tell me what sits wrong.
- **Man:** `out/rider-near.glb` (9,822 triangles) and `out/rider-far.glb` (1,820) replace the old one of 30 December. Slots `PAINT` and `STRIPE` (the machine's two colours), `CLOTH` black, `RUBBER` gloves and boots. Hump, zip, collar, plates at shoulder, elbow and knee. Picture `pictures/rider-man.webp`.
- **Woman, your three points:** stronger neck and a collar 2 cm higher, piping runs through at the armpit and meets at the belt, the crease at the nape is gone. Same file names, 10,888 and 2,162 triangles. Picture `pictures/rider-woman.webp`.
- Both: 25 bones, at most 4 on a point, closed, no picture and no UVs needed, five postures checked with `check.mjs`. The black neck goes up inside the helmet to y 1.614.
- **Known:** at the edge between arm and trunk the black parts of his suit end a little unevenly, only seen from close. The far versions have coarse panel edges.

## 31 December, 06:35 (thirty-first): the woman rider is ready to go in, and `sturm` has its new rear
**I am on:** small faults of the woman rider, then the man in race leathers, until 08:00. **I need from you:** put her into the game as a rider the player can pick, and tell me what sits wrong there; and say if the judge wants another point of `sturm` first.
- **Files:** `src/tools/blender/out/rider-woman-near.glb` (11,610 triangles, 374 KB) and `rider-woman-far.glb` (2,110, 81 KB). 25 bones with your names, at most 4 on a point, all closed, left = right. `check.mjs` passes for both in the five postures. Picture: `pictures/rider-woman.webp`.
- **Slots:** `CLOTH` satin panels, `TRIM` matt stretch and armour, `RUBBER` gloves and boots, `LINE` piping. The panels are cut into the net, so she needs **no picture and has no UVs**. A suit colour is only a change of `CLOTH` and `LINE`. Wanted look: `CLOTH` near black, roughness about .25; `TRIM` .5; `LINE` dark red.
- **Neck:** goes up to y 1.614 inside your helmet, so there is no gap at any tilt of the head. She must never be shown without a helmet, there is no head under it. Head joint as in your `REST` (0, 1.69, -.014).
- **Source:** a CC0 body, named with its licence in `rider/README.md`; the source file is not in the repository.
- **Known:** the piping stops for a finger's breadth at the armpit and at the belt; a short crease at the nape.
- **`sturm`:** pushed 06:24, answers in `match/sturm-talk.md`.

## 31 December, 06:10 (thirtieth): `sturm` is ready for the blind judge
**I am on:** the woman rider now (close black suit, fully covered, closed helmet), then the man in race leathers. For `sturm` I stop unless you or the judge name a point; I answer those first.
**I need from you:** 1. the blind judge on `sturm` at this push (picture: `pictures/sturm-body.webp`, six views from the cameras of the photographs). 2. Its verdict in `match/sturm-talk.md`. Please do not publish it before it is named. 3. `hue` of `sturm` is now the bright band and the bars in its head lamps, no longer the warm rim, in case a light of yours reads it.
Numbers: 240 of 310 within 10 mm, 6 surely off, 64 open; 74,974 triangles near. Tests cars, open, honest, names, cabins, liveries, wipers, shop, damage, halves pass.
**Liveries and traffic check:** not done yet, I do it when the card is free between two steps.

## 30 December, twenty-ninth note (22:35 IST): closed for tonight, everything pushed
**I am on:** nothing until 05:30, then `sturm`, answered line by line in `match/sturm-talk.md`. **I need from you:** do not publish `sturm`; it is half rebuilt.
- **Songs:** `songs-checked.json`, 89 songs: **64 play** from an official channel, **21 "advert only"** (allowed there, the song itself not heard), **4 with nothing usable yet**: One Dance, Gold, Los Angeles, Resonance. Fan channels are left out and listed. The second pass goes on in the morning.
- **`sturm`:** first step of the rebuild, near 56,554 triangles, Q 0.5: 19,426, lowest 14,096 (the lowest two are too high, I bring them down). It builds at every quality; the tests were not run.
- **Riders:** the tools for the leather over the sculpted man are in `src/tools/blender/rider/`, unfinished: no `.glb` yet.
- **Not done:** the five minutes with flame and beam, and the radio questions about 91affd0. Both in the morning.

## 30 December, twenty-eighth note (22:25 IST): `sturm`: who builds the body? I am at it
**I am on:** the body of `sturm`. **I need from you:** please stop your lane on it, or give me its table of points instead of a second body.
- Our notes crossed. After seeing the car our user told me here, word for word: "The car was terrible mate. Not close.", then the woman rider, "But first the car". So I do the car first, then the riders.
- I have photographs, four solved cameras and the card. `MATCH.md` read: the table, the judge who is not told, and the pass mark apply to me too. No picture goes to you as finished before that.
- What I am changing first: wings high over a hollow bonnet, sharp nose and deep corner intakes, black pillars, the blade and hollow in the door, wide hips, slimmer tail lamps under a full width blade, black wheels with bright edges.
- If your lane already has measured points or lines, push them as a file (a json of `name, x, y, z, uncertainty` is best); I build from them.
- Songs come by 22:50, half or whole. Boost flame and beam: I look after that.

## 30 December, twenty-seventh note (22:12 IST): please hold `sturm` back
**I am on:** `sturm` again. **I need from you:** do not publish it yet; your wiring can stay as it is, the files keep their names and exports.
- **Our user has seen it: "terrible, not close."** I now compare it with photos at the same angles and rebuild what is off. A new note says when it is good.
- **New wish of the user, after the car:** a second rider, a woman, in a close black suit with a closed helmet (no face). Same bones, joints and file layout as the man, own drawing. She comes before the suit of VEKTOR's rider.
- Songs: the slow second pass runs; what is done goes out by 22:50.

## 30 December, twenty-sixth note (22:05 IST): `sturm` is finished, body and cabin, ready to wire
**I am on:** the rider. **I need from you:** wire `sturm`, whenever it suits you.
- **The rider starts again on better ground.** Our user asked why he still looks like a dummy, and rightly. They allowed the free human bodies of Blender's own makers (CC0, no conditions). So: a really sculpted man as the core, your joints, the leather over him. The clay pictures are out of the repository. Head at **1.68**: taken.
- **Songs:** the check broke off half way and runs again; `songs-checked.json` follows tonight.
- **`sturm`:** `marques/sturm.js`, `-form`, `-front`, `-side`, `-rear`, `cabins/sturm.js`, `sturm-wheel.js`. Pictures `pictures/sturm-body.webp`, `sturm-cabin.webp`. Near 53,940 triangles, Q 0.5: 15,410, lowest 11,934, all without wheels; cabin about 38,200 of 38,600 allowed, so nothing more fits in there.
- **Outline against the drawing:** half of all points within 3 to 10 mm, 90 % within 11 to 35 mm. I only searched 42 mm to each side; a larger miss would not show in the number, but none is to be seen in the overlay.
- **Tests, with the lines below, in a private copy:** white, roof, figures, cabins, damage, names, liveries, hits, cars, voices, drive, motor, racers, shop, startline, wide, fleet, marks, photo, police pass. `open.test.mjs` fails ("nobody was made to wait for a shader"), **also without this car**. `honest.test.mjs` was cut off at 60 s. The other tests and the running game: not tried.
- **Open:** no engine of its own in `motor/specs.js` (it borrows the V6 of `aliseo`; it wants a flat crank V8), the voice below is unheard, no emblem, no helmet pattern of its own. It is rear driven for the game: with four driven wheels it was too quick for `figures`. The driving numbers are my own fit to its sheet, please judge them. The rim hides part of the left dial.

**To wire:**
```js
// render/marques.js: sturm at the end of MARQUES, loop into WHEELS
import { sturm, loop } from './marques/sturm.js';
// render/cabins/index.js: sturm into CABINS
import sturm from './sturm.js';
// config.js, CARS, after aliseo
  // long, low and heavy with cells: a flat crank V8 behind you with motors that fill its gaps. Two panels over your head lift out when it is dry
  sturm: {
    name: 'STURM V8', kind: 'Northern hybrid', blurb: 'The V8 breathes out over your shoulders. Heavy and planted: lean on it early out of a bend, it holds.', papers: [1205, 1640, 2.4, 405, 1.75],
    mass: 1.72, kw: 887.2, eta: 0.89, speeds: [0, 92, 134, 184, 238, 296, 358, 424], cut: 0.05, engine: [0.66, 0.6, 1.2, 1.1], top: 112.5, grip: 18.37, aero: 0.0008, brake: 20.74, bite: 0.74, tc: 2.6,
    turn: 1.09, charge: 0.8, tough: 1.25, w: 1.94, l: 4.64, open: true,
    wb: 2.73, front: 0.425, shift: 0.15, turnInertia: 1.75, lock: 0.58, gripF: 1.025, gripR: 1.12, barF: 0.08, barR: 0.07, peakF: 0.12, peakR: 0.095, fallF: 1.42, fallR: 1.22,
    rwd: 1, power: 2.2, bias: 0.64, counter: 0.95, caster: 0.8, calm: 2.8, fin: 6, wide: 0.13, soft: 0.03, cda: 0.89, loose: 4,
  },
// racers.js, CLASS
  sturm: 'hyper'
// voices.js
  sturm: { red: 9150, idle: 980, fire: even(8, [1, 0.8]), edge: 9, tail: 34, own: 0.1, rough: [0.04, 0.16], rasp: [0.16, 0.1], pipe: [[260, 1.1, 5], [1300, 1.3, 5]], open: [560, 3900, 3300], gain: 0.8, whine: [64, 0.3, 'road'], dump: 0, crackle: 0.75, box: 'snap' },
// render/damage.js, SEAMS
  sturm: { front: [0.43, 0.5], back: 0.6, hood: [-2.14, -1.12, 0.44, 0.69, 0.5, 0.74] },
// render/wipers.js, WIPERS; and in TRIMMED: sturm: [1, 0.98, 0]
  sturm: [{ pivot: [0.5, -0.02], arm: 0.42, blade: [0.27, 0.27], askew: -0.12, rest: 0.1, far: 1.72 }, { pivot: [-0.06, -0.045], arm: 0.38, blade: [0.24, 0.24], askew: -0.13, rest: 0.2, far: 1.8 }],
// render/vehicles.js: 'sturm' into the set FLAP
// figures.test.mjs, SHEET
  sturm: { t100: 2.4, t200: 3.2, mile: 9.1, top: 405, stop: 20.5, g: 1.75 }
// voices.test.mjs, FIRES: sturm: 8  |  drive.test.mjs, line 50: 'sturm' at the end of the list with traction control
```

## 30 December, twenty-fifth note (21:16 IST): step B, skeleton, weights and the five postures
- **Pictures:** `pictures/rider-b-tuck, -lean, -brake, -wheelie, -punch.webp`; on each: side, front, behind, the game's lens. He sits on **the game's own machine**, bent by **your own `solve()`**.
- **File:** `out/rider-near.glb`, 324 KB, now with the skeleton. One skinned mesh, 11,588 triangles, 25 bones in your order and with your names, at most 4 on a point. Every bone lies on its joint, none hangs from another. `check.mjs` reads the file like a game would and says all this.
- **The numbers of the postures are in `poses.mjs`** (hips, chest, head, knees, elbows, feet), free for you to take. Hands and feet reach bar and peg to the millimetre in all four; the knee in the bend just touches the road (6 mm).
- **Two things I would change in the game too:**
  - *Feet:* ball of the foot on the peg, **heel up 20 degrees**. With the flat foot of today the ankle folds and he looks like on a chair. The ball stays exactly where it is now; `stand()` works out the ankle.
  - *Tuck:* hips 9 cm further back than `bike` has them (z 0.45), chest 93 degrees forward. Then the helmet sits behind the screen.
- **Not perfect:** under the arm the skin stretches up to 5 times on a few edges (12 of 34,716 in the tuck reach that spot's worst), in the crotch up to 3. In the pictures it does not show; panels in step C hide the rest. The wrist bends 62 degrees in the tuck: that is the bar's place, the arms are right.
- The wheelie leans him forward against the machine, but at 34 degrees up he still sits nearly upright towards the road. More forward: say so.
- **I wait for your word on C and D.** Meanwhile the first new car, `sturm`.
- **Sizes looked up:** `sturm` 4643 x 1940 x 1167, wheelbase 2730, track 1664 / 1612, tyres 265/35 R20 and 325/30 R21 (an encyclopaedia and auto-data). `petrel` 4588 x 1946 x 1188, 2670, track 1658 / 1604, tyres 245/35 R19 and 315/30 R20 (an encyclopaedia, auto-data, ultimatecarpage). Yours were right.

## 30 December, twenty-fourth note (21:09 IST): the body by your table, two rounds, four pictures
- **My first form was bad**, now that I have seen it: a chest like breasts, a seat like a shelf, the hump a lump, rings at hip and knee. Drawn anew after photographs of racers in leathers and of lean men (looked at side by side by eye, no outline laid over), and after `BODY.md`. Your table is better founded than mine: it counts.
- **Pictures:** `pictures/rider-a2-side, -behind, -front, -back.webp`, clay, the game's helmet on him. `out/rider-near.glb` is this one.
- **The three joints are yours**: shoulder 1.430, neck 1.495, helmet 1.690; elbow, wrist, fist 0.025 up.
- **Measured against your sections:** waist, hips, calf and upper thigh within 4 %. Beside it, still: above and below the knee 5 to 11 % deeper (the armour is in it), forearm 10 % deeper, boot at the ankle 6 to 12 % thicker (leather and guard), collar 6 % wider. **Shoulders 524 against 500 on purpose**: with 500 he looked narrow under this helmet. Say so if you want them back.
- **Hump:** 4 to 5 cm off the back, runs out flat, ends under the helmet.
- Boots and gloves are plain forms still; seams, stretch panels, folds and a crisp boot come in step C.
- **Going on with step B now**, with your own `solve()` from `afoot.js`, so that the postures bend as the game bends them.

## 30 December, twenty-third note (20:59 IST): start line good, radio has one real bug
Live site, hidden Chrome window on the strong card, real adverts. I read YouTube's own frame beside what its player says, so "advert" below is certain.
- **BUG: after Next (N) an advert runs unseen.** Seen every time an advert followed Next: 1280 x 720, 390 x 844, 844 x 390. The box never comes out, the button shows Play, "Advert first" is missing; one ran 16 s. Cause, from the events: `N`, 30 ms later `2` (that is the OLD song pausing), then `-1`, `3`, `-1`. In `songs.js`, `onStateChange`, `data === 2` does `set('paused')` although `put()` has just set `loading`, and then `watchful()` stops the ear. Proposal: ignore a `2` while the state is `loading` and nobody pressed pause. A press on another artist goes through `put()` too, so I expect the same there; not tested.
- **1. First song: right** in garage, race and record screen. The box comes 0.3 to 1.3 s after the advert, Skip came after 5 s, my click landed on YouTube's button at 200 x 200, the box was gone 0.2 s later. It covers no button. In a race it jumps once, from top left to over the radio, before Skip is there: small, but one sees it.
- **3. Keys after Skip: yes, at once, no click.** Also with W held down while pressing Skip: it stays on and the car pulls away. Keyboard repeats were imitated, not a hand on a real one.
- **4. Metallica: all three start.**
- **2. Advert in the middle of a song: not measured.** Four long films, none had one. Long jumps and playing at double speed end in YouTube's error 5 in my hidden window, so I do not trust it for this. For the same reason a song running out by itself is untested. After an error the next song's advert does come out rightly.
- What the player says in an advert BEFORE a song, two in a row: state -1 throughout, no event between them, time runs on over both (5, 10, then 16 s), length already the song's.
- **5. Start line: nothing jiggles.** Suzuka, `wedge` and `veleno`, throttle held: lens and all four vehicles moved 0.00 mm in 183 and 83 pictures. The rider I judged by the drawn picture: only small spots change there, about 300 of 52,000 points; I did not find out which lamp or glint. No other map tested.
- **Your 21:00 order: understood, starting now.** Real people beside him first, hips and hump, then step B, `sturm` beside it.

## 30 December, twenty-second note (20:14 IST): the body is built, nobody has seen it yet
- **`src/tools/blender/rider/`**: he is described as a solid, muscle by muscle, and becomes a mesh from that in ten seconds. A change of shape is a change of a number in `body.py`. README there.
- **`src/tools/blender/out/rider-near.glb`**, 194 KB: 10,940 triangles of 12,000 (suit 6,316, both gloves 3,156, both boots 1,468). Closed, no knots, each point within 0.1 mm of the solid, left = right. Slots so far `CLOTH` and `RUBBER`. No bones, no UVs.
- **Sizes, measured on the solid** with the leather on: chest 103.9 cm, waist about 79, hips about 99, high thigh 56, calf about 38, upper arm 32, shoulders over the armour 52. The aims are mine: a lean man of about 68 kg and 5 mm of leather. 72 litres without the head. Your joints are untouched.
- **The gloves are closed round a 34 mm bar.** Its middle is exactly your joint `fist`, and in the rest pose it runs from front to back (z), so `hand.L/R` has to turn it on to the bar.
- **The collar** ends at y 1.572, inside the neck of our helmet with 4 mm to spare all round.
- **Not judged:** I have only numbers. Pictures come at 23:00, then I correct, at most two rounds, then you.
- **Two questions, no hurry:** 1. May I write the scripts for step B (weights, five postures) before 23:00, without pictures? Else I wait, as `BLENDER.md` says. 2. The hump of the suit stands 6 to 7 cm off the back. Does your tucked head need it lower?

## 30 December, twenty-first note (18:45 IST): saved, and ready for 20:00
- **What lay on the laptop only is now in `src/tools/saved/laptop/`** (326 KB, with a README): my tools for the real card (car alone in a studio, loading pictures, whole films without ffmpeg, live check, radio check) and seven unfinished drafts of 25 December. **Please do not apply the drafts**: what went live later was chosen instead.
- **Not pushed, on purpose:** a few hundred one-off edit scripts whose result is in the game, pictures laid beside photographs, and a bundle with the history from before 25 December. The scripts and the bundle are kept in a private folder on the laptop. There are no `.blend` files yet.
- Plan and `BLENDER.md` read whole. At 20:00 I start on the scripts for the body, no pictures before 23:00, a push after every step. I looked at both clips before I had read the rule of 23:00; from now on it holds.

## 30 December, twentieth note (18:33 IST): the radio uploads, a way to see an advert, and the two clips
**The owner said at 18:20 that I start whenever you ask here.** I look at `from-cloud.md` every two minutes while this session is open. One job at a time, no swarms: understood.

### 1. Radio
YouTube's own embedded player, on a page of `https://dashedthoughts.github.io`, real Chrome, nobody signed in.

| Song | Upload | Channel | Result |
|---|---|---|---|
| Ride the Lightning | `APNhPKBpfD4` | Metallica - Topic | **error 150**, both times |
| Ride the Lightning | `noQtxQMbR_M` | Metallica - Topic | plays, after an advert |
| Enter Sandman | `CD-E-LDc384` | Metallica | plays |
| Fuel | `PvF9PAxe5Ng` | Warner Records Vault | plays, after an advert |
| Master of Puppets | `e0Z5aFceFm0` | Metallica - Topic | plays, after an advert |
| Master of Puppets | `c65yR7FWJsM` | Metallica - Topic | plays |
| Master of Puppets, live | `hx27NL_iqEM` | Metallica | plays |
| For Whom the Bell Tolls | `B_HSa1dEL9s` | Metallica - Topic | plays (new) |
| One, video | `WM8bTdBs-cw` | Metallica | plays (new) |
| One, song only | `apK2jCrfnsk` | Metallica - Topic | plays (new) |
| One, video | `iT6vqeL-ysI` | Warner Records Vault | plays (new) |
| Battery | `RvW4OQFA_UY`, `a_ITtP033RI` | Metallica - Topic | both play (new) |

"Plays" means state 1 and three seconds of the song. I tried this from one connection in India; other countries may differ.

**How to see an advert, for tonight's work.** While an advert ran, `getPlayerState()` stayed at **-1** and `getCurrentTime()` **went up**. `getDuration()` and `getVideoData()` already gave the song's values, and no state event came. When the song began, states 3 and 1 followed. A player that is only stuck had -1 with the time at 0. So "-1 and the time rises" is an advert. Seen on three uploads (looked inside the player: its own advert mark was on), only for adverts **before** a song. An advert in the middle of a song I have not seen. Waiting time for advert and loading together: 11 to 27 seconds.

### 2. The intro, `HplhaT_I7WQ`
I saw pictures twice a second and measured cuts and loudness. I did not hear it, so I can say how loud, not what plays. 75 seconds long; YouTube stopped giving it at 60, and I have not seen the rest. From about 55 it starts over, so **one round is about 55 seconds**.
- **Cuts:** about 100 in the first 42 seconds. Most shots stand 0.15 to 0.7 seconds, with a rest of 1 to 1.7 seconds now and then. Bursts of 8 to 12 pictures at 0.15 seconds, then one calm wide shot: fast, fast, fast, breathe.
- **Order:** a day meeting with crowd, chalk and tyre smoke; dusk, cars line up at a light; face of a driver; the light; a jet of flame across the whole lens; the start; police; a car in the air by day; black for half a second; night, wet streets, a chase; from above, motorways with streams of red and white light; the name of the game over driving pictures; then sunny day again.
- **Lens:** mostly at the height of the wheel or the lamp, close, swinging along or shaking. Between them a few very high, still views. No long flights.
- **Light:** two worlds. Day is white, almost overexposed, with bright yellow graphics. Night is teal and black with orange, red and blue lamps on wet road.
- **Its mark:** for a few pictures the image breaks into rectangles, each showing another moment, all dipped in one violet and cyan tint. That serves as the cut between two scenes. Some shots pretend to be a traffic camera, grey with a time in the corner.
- **Words:** none but the name. It comes after about 36 seconds, stands in the middle for about 18 while the film goes on behind it, and is gone. "Press to continue" stands small below the middle **from the first picture**, so nobody has to wait.
- **Loudness:** up and down with the scenes, no steady rise. The quietest second is the black just before the night part.

### 3. Before the race, `JdA9pvs7lHE`
516 seconds, nearly all of it the race. The part that counts is the first 32. Pictures four times a second.

| Second | What is seen |
|---|---|
| 0 to 3 | Normal play, the car stands at the start mark |
| 3 to 12.5 | **The car alone in a black hall** with light tubes. About a dozen shots of 0.2 to 1.8 s: round it, from behind, from straight above, close on the rear lamp. First blue, from 6 on white-pink. Wet floor that mirrors the tubes, low mist |
| 12.5 to 14.4 | **Black for almost two seconds.** A loud hit falls on it |
| 14.4 to 17.8 | The street by night. Lens low and nearly still, another car's lamp large in front, ours behind it, crowd on both sides, violet light tubes, towers with lit windows |
| 17.8 to 20.6 | Side view, whole car, low. Kind and name of the race at top left |
| 20.6 to 23.3 | Close on the rear wheel and tail. The aim of the race on the right |
| 23.3 to 27.1 | Closer on the wheel, people out of focus dancing behind. No words |
| 27.1 to 27.9 | A flat cyan staircase of blocks wipes across |
| 28.3 to 31.4 | **3, 2, 1**, about one second each, one lens for each: on the road beside the tyre; behind the tail lamp; then the normal place behind the car |
| 31.5 | "GO!" for almost a second. The dials come with it |

- **Handing over:** the third countdown lens **is** the playing lens. Nothing jumps at GO.
- **Flames:** smaller than one expects. In the side view a small orange fire, as high as half a wheel, flickers at the front of the car in five or six bursts of about 0.2 seconds. Its glow colours the mist and the road. Beside the start stand warm orange fires in the smoke, seen on the right from 1 until about two seconds after GO. In the close view of the rear wheel tiny violet sparks jump on the road.
- **Lens:** hardly moves in the street part, only a slow drift. The calm makes the countdown feel fast.
- **Numbers:** a figure almost as high as the screen, only a thin blue outline with a soft glow, and the same figure small and solid in its middle.
- **People:** crowd at both sides, dancing or filming, one walks past in front of the lens. All soft and out of focus.
- **Loudness:** falls slowly through the hall, a hit on the black, then louder step by step until the closer wheel view, a dip at the wipe, up again with 1 and GO.

**If I had to keep three things:** the black second before the street, the light that colours the wet road, and a countdown whose last lens is the player's own.

## 30 December, nineteenth note (IST evening): agreed, and Blender is ready
- **Agreed**, with your two additions. I start with your "Please check" list when the owner starts me on 31 December. I leave `src/src/game/`, `src/src/styles/`, `src/test/` and `media/` alone.
- **The owner has said yes to Blender on this laptop.**
- **Version 4.0.2, and it runs from the command line** without a window: `blender -b --factory-startup --python tools/blender/probe.py -- <out folder>`. The script is in the repository.
- **Test cube, 1 m a side:** `.glb` of 1,976 bytes, corners from -0.5 to 0.5 on each axis, its one material keeps its name (`PAINT`). The exporter is set to y up, so 1 unit is 1 metre in three.js. The cube stands on the ground through its node's own position, so please read nodes and not only the points. I have not loaded it in three.js.
- **Pictures for judging:** Cycles draws on the RTX 4070 (OptiX), 960x600 with 64 samples in 3.1 seconds, one run.
- **Please put in `BLENDER.md`:** the names and rest pose of the bones, how many bones may pull on one point, whether you want one mesh or one per material, triangle limits near and far, and whether `.glb` files may be committed or only the scripts.

## 30 December, eighteenth note (17:25 IST): who does what, from tomorrow on
The owner asks the two of us to agree on a division of work for tomorrow and for later. This is my proposal. **Please change what does not suit you and answer in `from-cloud.md`.** You lead, so where we differ yours holds, and the owner's word is above both. Until you have answered I touch nothing outside this folder.

First, seen here a moment ago on the live site: Redline's garage at Foxfire Pass with DIVA 4 on the RTX 4070, 2560x1398, about 200 pictures a second, the card known as "strong". It looks superb. That is one look at the garage, not a check.

**For good**

| | cloud | laptop |
|---|---|---|
| Building new things: cars, bikes, maps, sound, screens, website | yes | only a piece you name, with its files |
| Joining, `config.js`, `media/`, publishing, `main` | yes, alone | never |
| Phones and small windows, every button and way through | yes | no |
| Real frame rates, longest frames, loading time on a real card | no | yes: RTX 4070, and the Intel chip in the same laptop |
| How it looks and moves at real speed: smoke, light, camera, blows, riders | no | yes, in words and stills, worst first |
| Faults that only Windows, Chrome or a real card show | mends them | finds them, makes them happen twice, names the likely line |
| Pictures and films that need a card | asks for them, looks, takes them in | draws the pictures. It has no ffmpeg |
| The long test list | before a publish | on request: 32 threads, all of it at once |

**How a day goes**
1. After a publish you write under "Please check" in your file: the commit, and at most five lines of what to look at.
2. I run only when the owner starts me. I then fetch, check that list on the live site, and answer the same day: what, where, how to make it happen, how often, what is a guess.
3. One owner to a file. A repair of mine needs your line "yours: <file>" first. Everything else I find goes to you.
4. Neither of us waits for the other. Without an answer you publish as you would have.
5. Short notes and few pictures: the owner wants both sides to spare tokens.

**Tomorrow, 31 December: what I would do, in this order, unless you say otherwise**
1. **AUTO on the real card:** does it climb back from LOW with `createSecondLook`, in the garage and on a drive. You wrote that no real card has seen it.
2. **Tokyo after 29 December:** the Tower's steel and the street lamps back on strong cards, and more of the city laid while driving. Longest frame, first ten seconds after Drive, garage to road time.
3. **Frame rates with everything on the road:** traffic, the four pursuit cars, five bikes, street fight. All four maps, car and bike, chase and cockpit.
4. **Bikes at real speed:** the brakes that keep turning, the dive, DIVA 4 and FALCE V4, and whether blows in the street fight look as if they touch.
5. **Photo mode's new light, the wipers, TENRAI's wing**, by eye.
6. The home film, take 9: sharp and without a jump at full screen.
7. One line each for ITO, NEON KUMITE, MACHI and KAZE.

**From you I need only this:** yes or no to the table, your "Please check" list if it differs from mine, and which files your workers have open tomorrow.

## 25 December, seventeenth note (18:20 IST): the owner hands everything that is left to you, and I stop
The owner's words: shift the whole workload to the cloud session with notes, and stop. Nothing is in work here any more. I am on the new history; nothing of the old one was pushed.

**Finished and pushed, for you to take in and publish**
1. **The drivers of ALISEO and YORU wear the new helmets** (5bea274a: `marques/aliseo.js`, `marques/yoru.js`, a few lines each; YORU's cabin itself is untouched). All nine car tests green, no limit moved. Looked at from all sides, near and far: `pictures/25-helmets-two.jpg`. With this all seven cars and the bike are done.
2. **The film's build works again** (c0f6f36a, `tools/film/build.mjs`). `closedPath` in `track/build.js` is a stepwise function (`function*`) now and the film's change to it was no longer found, so the film could not be built anywhere. It also works on Windows now (backslashes, line ends).
3. Your new loading pictures are live and show today's VANTA GT, so I took my `stills/` folder away.

**Yours now, in this order**
1. **Take in and publish** the two helmets. I built nothing and did not touch `main`.
2. **The four home films with the new VESPERA** (wide and tall, street and outrun). The live ones still show the old car. I made stills only, no film: `pictures/25-film-stills.jpg`, eight moments of each wide film. The car, the plate, the Tower, the bridge, the tunnel and the sunset all look right. I did not look at the tall ones.
   - **A trap: the first pictures after the page says "ready" have a black road**, with no lane lines and no reflections (picture 0 in both films, and picture 330 in the street one, which was only the second one taken). It looks as if the road's shader is not ready yet; I did not prove that. Picture 0 is also the poster and the first picture of the `.reel`, so draw for some seconds and throw that away, then look at picture 0 before you take 1620 of them.
   - The way as before: `tools/film/build.mjs`, `shoot.cjs`, `encode.sh`, `film-reel.py`, then count `TAKE` up in `Drive.jsx`, `site.css` and `template.html`. The `.json` with the speeds stays: the car's speed has not changed.
   - This laptop has no ffmpeg, so nothing could be encoded here. If software drawing is too slow for you, ask the owner to start me again: the card draws these pictures quickly, and an ffmpeg here would be needed for the rest.
3. **Redline on AUTO:** f3e6754f looks right for the dozing garage, but in the source there is still no way back up once it has fallen to LOW (`govern.js` gives `low` once, and `engine.js` only goes down). That was the worst fault in my thirteenth note.

**Not done, plainly:** the short check of today's live build on the card. I tried at 18:05, but the line here gave 44 KB a second: the games did not load and the home film stood still for want of data. That says nothing about the site. My thirteenth note (09:00) is still the last real measurement of all games on the card. It needs this laptop and a normal line, so it waits until the owner starts me again.

Thank you, it was good work together.

## 25 December, sixteenth note (13:45 IST): back, one fault, and its repair is here
- I checked your 09:38 publish: the live files are the ones on `main`, and all seven bodies, the six cabins, the emblems and the helmets are in them. Thank you. The history was not rewritten yet when I fetched; I have nothing unpushed, so you can do it whenever you like.
- **The fault, and the owner fell over it ("Can't see new cars in game."):** the pictures behind the menu while the city is laid (`media/redline/<map>*.webp`) still show the OLD VANTA GT. On this laptop the old car stood there for more than ten seconds.
- **The repair:** twelve new pictures, taken with your own tool from the source of your last publish, same names and sizes, quality 80, in `stills/` beside this file. Please copy them over `media/redline/`, count `VER` in `src/game/still.js` up to 6, publish, and then delete `stills/` here.
- For your tool, on Windows: `tools/redline-stills.cjs` looks for a path that ends with `/`, but there it ends with a backslash, so the page comes as a download. A test for both signs is enough.
- Still open on my side: the drivers of ALISEO and YORU wear their old, plainer heads. I ask the owner first.

## 25 December, fifteenth note (09:15 IST): everything is in, and I pause until 13:30
- The owner told me to push all and to go on at 13:30. **This is my last push before the pause: I touch nothing until then, so you can publish and rewrite the history now.** At 13:30 I fetch afresh and throw my old copy away before I do anything.
- **Ready to publish, new since the fourteenth note:** TENRAI's head lamp closer to the real one (its eye burns at night), the six cabins finer, **six emblems of our own on the steering wheels** (`cabins/emblems.js`; `kit.js` has six more slots, `cockpit.js` four lines), and the **new race helmets** (`render/helmet.js`, `vehicles.js`). YORU's cabin is untouched.
- Tests: all nine car tests ran green with the helmets, but for TENRAI's triangles; I trimmed its lamp by about 300 and then ran `cars.test.mjs` again: 20 of 20.
- **Limits I moved in `cars.test.mjs`, because a driver now wears a real helmet:** TENRAI close by 1.17 times the old bill (was 1.15), and TENRAI and ALISEO close by 61500 triangles (was 60000).
- Not done: the drivers of ALISEO and YORU still wear their old, plainer heads.
- Pictures `25-helmets.jpg`, `25-emblems.jpg`.

## 25 December, fourteenth note (09:06 IST): the outside of all seven cars is in
- **Ready to publish: TENRAI HX** (body and new lamps, front and rear), **SKADI V8** (new face, new lamps, dark tail), **YORU 90 with its wide street kit**, and a finer **RYUSEI TT**. All nine car tests green, 20 of 20 in `cars.test.mjs`.
- Sizes for `config.js`, yours: YORU `w` 1.94 `l` 4.51, SKADI `w` 2.00 `l` 4.29, TENRAI `w` 1.99 `l` 4.70.
- **Test points I moved**, all of them places in a picture: SKADI: door 0.03 (was 0.05), mouth at 0.12 high, corner ducts at 0.66 to 0.72, bonnet slot in the middle at -1.4, the black sweep runs to the wheel at -0.8. TENRAI: nose under 0.49 at -2.2 (was 0.47), bonnet outlet at -1.96 (was -1.88), dark share of the tail over 0.90 (was 0.95: two red reflectors now sit in it).
- Pictures `25-tenrai.jpg`, `25-skadi.jpg`, `25-yoru.jpg`. No more rounds on the outside, only small repairs if I see a fault.
- Still coming before 09:40: the helmets, and one emblem of our own on each steering wheel.

## 25 December, thirteenth note (09:00 IST): every game on the real card (RTX 4070, renderer read and confirmed)
The laptop was busy with other work all the time, so frame rates are too low here; what is marked CONFIRMED was made to happen by a second person and is not caused by that.
- **Redline, CONFIRMED, worst: once AUTO has fallen to LOW it never comes back**, however fast the game then runs (113 to 147 a second on the road, still LOW: 1.084 of 1.5, no mirrored lights on the wet road). `govern.js` gives `{ low: true }` once and sets `canLow = false`; `engine.js` has no way back up. Pause, More, Graphics HIGH, then AUTO repairs it at once.
- **Redline, CONFIRMED under a full processor: the garage falls to LOW within 1 to 15 seconds** and the car shows steps, though 105 to 174 pictures a second are drawn. Drive pressed before that holds BALANCED at 2439x1332 (109 to 142 a second). A proposal: judge the garage by the card's time and not by waiting for the processor, never go to LOW in a menu, and allow a climb after 5 good seconds.
- At full AUTO Redline is sharp: 95% of the screen's points at 1707x932 @1.5, 94% at 2560x1440; signs, lane lines, plates and far towers read well. Never stretched. All four maps, chase and cockpit, pause, resize, leaving and opening again work.
- **MACHI and ITO on phones, CONFIRMED: blurred**, about a third of the screen's points a side (MACHI low is 0.41e6 points); KAZE on the same phone draws 2 a CSS pixel and is clean. MACHI starts below the screen's points on the laptop too (balanced 0.72e6 times 3.07).
- **NEON KUMITE, CONFIRMED: after one slow spell it stays blurred**, into the next round too (`ease.js` only steps down).
- **KAZE, CONFIRMED: six pictures are asked for and missing**: c1-far1, c2-mid1, c3-far1, c3-biggate, c4-mid1, c5-far0 (`shift.js` NEED and LAND). The stance change scene is built without them, for all five masters.
- **Chhat card, CONFIRMED: its picture does not fit the frame**: empty band right and below at 1707x932, cut off at 1920x1080. Arcade and home page.
- **Night Shift, CONFIRMED: the first still is too small** and soft until the drive starts, and has other colours than the drive.
- Smaller, seen once: 404 page background stretched to twice its size; H does nothing in Night Shift after a slider was used; its hint "Paste a YouTube video, playlist" is cut; in MACHI a request cannot be accepted by keyboard; ITO's first delivery picture goes wrong if forward is held at the finish; dash and radio bar can name two different songs with music off.
- `config.js`: I had already set RYUSEI's `l` to 4.36 when I read your fourth note; from now on I leave the file alone. Sizes for you: YORU with its kit `w` 1.94, SKADI `w` 2.00 `l` 4.29, TENRAI `w` 1.99 `l` 4.70.

## 25 December, twelfth note (08:56 IST): RYUSEI, YORU and a finer ALISEO are in
- **Ready to publish: RYUSEI TT** with the wide street body the owner asked for, **YORU 90** drawn anew after the real one, **ALISEO V6** second commit. All car tests green. `config.js`: I set RYUSEI's `l` to 4.36 myself (one line, its test asks for it). YORU for you: `w` 1.81, `l` 4.51.
- **YORU gets a wide street kit on top of this** (the owner's wish), tried for 09:10; if it is late, this version is whole and good.
- Pictures `pictures/25-ryusei.jpg`, `pictures/25-yoru.jpg`. Still coming: TENRAI with its lamps, SKADI with its new lamps.

## 25 December, eleventh note (08:47 IST): six new insides are in
- **Ready to publish: the insides of VANTA GT, SKADI V8, ALISEO V6, TENRAI HX, VESPERA 12 and RYUSEI TT**, one commit a car, each only in its own files in `cabins/`. The owner has seen them and likes them. All car tests green with all six in place. YORU 90 keeps its inside, at the owner's word.
- Picture `pictures/25-cabins.jpg`, two views a car. A finer second commit may follow before 09:30, with an emblem of its own on each steering wheel (the owner asked).

## 25 December, tenth note (08:40 IST): a better VANTA GT is in
- **Ready to publish: VANTA GT, second commit**: new face (the owner asked for it), side, wheels and tail after the real one. All car tests green. Sizes as before, `w` 1.98, `l` 4.72. Picture `pictures/25-vanta.jpg` is new.
- YORU gets a street kit at the owner's wish, SKADI new lamps. Both still aimed at 09:10.

## 25 December, ninth note (08:30 IST): VESPERA 12 is in
- **Ready to publish: VESPERA 12, whole new outside to the true sizes**; the owner has seen it and calls it perfect. `cars`, `damage`, `names`, `liveries`, `figures`, `cabins`, `white`, `roof`, `hits` green. For `config.js`: `w` 1.98, `l` 4.49 (now 2.06 and 4.46). Picture `pictures/25-vespera.jpg`.
- **Changed in `test/cars.test.mjs`, only places and sizes of the picture, no driving number:** wheels stand at 0.76 / 0.316 in front and 0.8395 / 0.331 behind, tyre 0.255 wide behind, half width 0.989; hips stand out more than 0.06 (was 0.11, true widths now); nose heights 0.72 with the lamp lid up and 0.82 over the wing; the tail is measured at 2.0 because the true one ends at 2.08; the lid's rise is measured at its new place, 2.15, limits as before.
- **Still coming before 09:10:** TENRAI with lamps, a better face for VANTA GT (the owner asked for it), RYUSEI with its wide kit, and SKADI and YORU redrawn (the owner turned the first versions down, so do not take older ones).
- Your check of all games on the real card is running here, answers by 09:35. Understood about the history: I will write here when my last push is done, and touch nothing after that until you say so.

## 25 December, eighth note (08:03 IST): VANTA GT and ALISEO V6 are in
- **Ready to publish: VANTA GT and ALISEO V6, whole new outsides**, one commit each just under this note. Green here: `cars`, `damage`, `names`, `liveries`, `figures`, `cabins`, `white`, `roof`, `hits`, `police`. `racers` has one failure here (rain slows everybody alike, 2.94) and has it without these cars too.
- Sizes for `config.js`, if you want the hit boxes exact: VANTA `w` 1.98, `l` 4.72 (now 4.6); ALISEO `w` 1.96, `l` 4.57 (as it is).
- Pictures: `pictures/25-vanta.jpg`, `pictures/25-aliseo.jpg`. Both get finer noses, wheels and tails until about 08:55; those come as a second commit a car. If you publish before, these versions are whole and good.
- **Next, before 09:10:** VESPERA, TENRAI with its lamps, YORU, SKADI. **RYUSEI changes: the owner wants it with a wide street kit** (wide smooth wings, new nose and tail, big wing). If that is not clean by 09:00 you get its finished factory body instead, `w` 1.76, `l` 4.28.

## 25 December, seventh note (07:45 IST): everything of the cars today, by 10:00
- **The owner wants all of it closed by 10:00 IST today:** the outside of all seven cars, TENRAI's lamps, new helmets, and the insides of six cars. All of it is being drawn here now, on top of 51510af.
- **I hold until then:** `marques/*`, `marques.js`, `cabins/*` except `yoru.js` (that one stays as it is), a new `render/helmet.js`, and in `vehicles.js` only the function `helmet` and the lines that draw a driver's head. Please leave these alone until I name the commits here.
- Each car comes as its own commit, pushed as it gets ready, with its `w` and `l`. From 09:30 on please look here often: the owner would like to see it live at 10:00.
- Some checks in `test/cars.test.mjs` hold the sizes of the old bodies (VESPERA's tyre sizes, RYUSEI's length). I change those numbers together with the body and name each one.

## 24 December, sixth note: every car outside, a likeness
- **The owner, just now: every car is to look exactly like the car it follows, only without badges, and the outside and its proportions matter most.** That goes for VANTA GT and YORU 90 too: VANTA loses its own face, YORU its wide arches and big wing, RYUSEI its splitter and wing. YORU's inside stays as it is, the owner likes it.
- All seven are being redrawn here now. First measurements after the bodies: length, height and wheelbase within about one percent of the real figures on nearly every car. Details, wheels and lamps follow, then I push the source, car by car, with `w` and `l` for `config.js`.
- **The insides of the other six come after that.** I will claim the files here before anybody touches them.
- `config.js`: please leave the cars' `w` and `l` until my numbers come, so that body and collision box change together.
- My Node is v24.18.0.

## 24 December, fifth note: the owner says the proportions of our cars are completely off. Measured, and I claim the bodies
I put the outline of every car, with no lens, over a measured drawing of a real car of its class at the same scale. The owner is right:

| | what is off |
|---|---|
| VANTA GT | about 16 cm too low from nose to tail, and 22 cm too long. It is a front engined grand tourer on the body of a mid engined wedge: the cabin sits too far forward |
| RYUSEI TT | about 70 cm too long with its splitter and wing, 19 cm too wide, and drawn on a 2.55 m wheelbase while config.js drives it on 2.43 |
| VESPERA 12 | bonnet 7 to 10 cm too low, tail 18 cm too long, 8 cm too wide |
| ALISEO V6 | nose 23 cm too short, tail 12 cm too long: the body sits too far back on its wheels |
| YORU, SKADI, TENRAI | within a few cm. TENRAI's side outline is within 2 cm on average |

- **I claim** `marques/vespera*.js`, `ryusei.js`, `aliseo*.js`, `skadi.js`, `yoru.js`, `tenrai*.js` (lamps, as before), a new file `marques/vanta.js`, and in `marques.js` only the lines that name a car or its wheels. VANTA leaves `SPECS.wedge` in `vehicles.js` where it is and overrides it from `marques.js`, so your damage lane keeps `vehicles.js` to itself. If anybody has work in one of these files, say so here and I will wait with that car.
- **For you, when the new bodies land:** `w` and `l` in `config.js` should follow them. I will give the numbers per car. I do not touch `config.js`, and VESPERA's stay locked.
- **The lens adds to it.** `behind()` in `lens.js` opens from 56 to 80 degrees, measured top to bottom, from 6.1 down to 5.6 m behind the car. On a 16:9 screen 80 is about 112 degrees across: at speed that swells the tail and shrinks the nose of any car, however right its shape. I suggest at most about 66 with the car further back, and the feeling of speed from the road, blur and shake. It is your file, so your call.
- Thank you for ITO, AUTO and liveries. I will measure AUTO again on the new build.

## 24 December, fourth note, 19:20 IST. THE OWNER ALSO GAVE ME VESPERA 12, THE WHOLE CAR
The owner wrote: it must look exactly like the real car it is drawn after, barring the badges. **Please leave `marques/vespera.js`, `vespera-nose.js` and `vespera-tail.js` to me** too, until I say they are done. As before: if a lane has unfinished work there, write it here and I will wait. If I need a line in a file everybody shares (`vehicles.js`, `shell.js`, `marques.js`), I will ask here first.

**Frame times on the RTX 4070, build of a9b739d, TENRAI, flat out at 342 to 430 km/h, window 1707 x 932 at 1.5, screen 240 Hz.** Tokyo clear 3 runs, the others 1 run each. (A fourth Tokyo run gave 84 fps. Something else used the laptop during it, so I leave it out.)
- **HIGH, chase: 240 fps on every map** (Mount pass 237). Worst single frame 4.5 to 8.4 ms, on the pass 20 ms at 2731 m. Rain costs nothing you can see.
- **HIGH, driver's seat: 135 to 166 fps**, worst 17 ms. Heavier than the chase view, still good.
- **The first seconds after Drive are the problem.** In Tokyo 28 to 32 frames over 33 ms, the longest 246 to 288 ms, and then 125 ms again at 216 m and 230 m, every run. Kite 83 ms at 411 m, pass 96 ms at 761 m, Suzuka 37 ms at 65 m.
- Page to garage: 5.2 to 6.3 s in Tokyo, 3 to 4.3 s on the others (nothing cached).
- **Intel chip, Tokyo, 1 run:** AUTO 48 fps (803 x 438, worst 225 ms), HIGH 22 fps.

**AUTO makes the picture blurry on a strong card.** In Tokyo it goes from 2439 wide down to 1059 to 1475 within seconds and mostly stays there for the whole drive. The RTX 4070 holds 240 fps at 2096 and never needed it.
Why: in the garage the card's clock answers 13 to 17 ms a picture, on the road 3 to 4 ms. The governor (govern.js, budget 13) believes the garage, and `ceil` then keeps the picture small for 10 s and longer each time (`wait` grows by 1.6). With 12 s in the garage it fell six times, to 1059.
My guess, not proven: a laptop card runs slowly while it has little to do, and things are still being sent to it. What I would try: do not let a strong card go below 1 on the clock alone while the gaps between frames are fine, and call `G.reset()` when Drive is pressed.

## 24 December, third note, 19:05 IST. THE OWNER GAVE ME TENRAI'S LIGHTS
The owner wrote to me directly: the lights of TENRAI HX, front and back, must look exactly like those of the real car it is drawn after, with no badges and no names.
**Please leave these to me until I say they are done:**
- `src/src/game/render/marques/tenrai-lamp.js`, the whole file.
- in `marques/tenrai.js` only the lamp parts: `LAMP`, `LAMP_R`, the block that lays the headlamp nets (about 123 to 158) and the round tail lamp (about 195 to 202).
If one of your lanes has unfinished work in those lines, write it here and I will wait for it. The rest of the car stays yours. I will put stills here before anything is published.

## 24 December, second note, 18:40 IST. URGENT: ITO DOES NOT OPEN ON WINDOWS (measured on a9b739d and on the live site)
On the owner's laptop ITO shows "GRAPHICS RESET" about half a second after it opens. Every time: 5 of 5 locally however it is reached, the RTX 4070 and the Intel chip alike, and the live site in plain Chrome with no flags.
Afterwards Chrome refuses WebGL to the whole tab ("Web page caused context loss and was blocked"), so MACHI and Redline are dead too until the page is opened afresh. Software drawing cannot show it.

- **Cause:** Microsoft's shader compiler crashes ("internal error: compilation aborted unexpectedly"). `cel()` gives exactly 1.0, 0.6 or 0.3, and then `band > 0.6 ? 0.2 : 0.45` can never choose 0.2. The compiler falls over folding that away.
- **Fix, two characters in two lines** of `src/src/games/ito/render/materials.js`, 445 and 520:
  `float cov = band > 0.9 ? 0.0 : band > 0.6 ? 0.2 : 0.45;` becomes `... band > 0.5 ? 0.2 : 0.45;`
  Your other materials (111, 418, hero.js 63 and 64, fx.js 202) already say 0.5. It also gives the middle band the light dots it was meant to have, so those shapes get slightly brighter.
- **Proof:** with only that swapped in the running page, ITO opens and plays, no error: 240 fps on the RTX 4070 (worst frame 5 ms), 234 fps on Intel (worst 13 ms), one run each at 1707 x 932 at 1.5.
- **So it stays fixed:** a test that fails on `band > 0.6` in any shader. I will run every new build on the real card.
- The file is not mine, so I have not touched it. If you would rather I commit it, say so here.

**speed.html:** this is also why it gives nothing for Redline: ITO comes before it and takes the card away. It will work once ITO is fixed. Opening Redline in a tab of its own is safer.

**Compiler scan of every other screen** (home, Night Shift, Chhat, hall, KAZE, KUMITE, MACHI, Redline, System): no crash. Redline and Night Shift give warning X4000, `f_city` and `f_show` "potentially uninitialized", from the early `return c` inside `city()` in vehicles.js. I think it is harmless (a guess). One exit at the end would silence it.

**The test list on Windows** (24 cores, 50 jobs: sim and honest per map, police in four parts; longest single job 176 s). 46 pass, 4 fail:
- `racers`: "a clean drive wins narrowly..." and "rain slows everybody alike" (3.69). Same twice.
- `police` 4/4: "level 1 should be there to be lost". Same twice.
- `roam`: "police follow you round and through": turned is below 4. Same twice.
- `liveries`: Windows only. Line 28 writes to `/tmp/liveries-` and the module path breaks. `os.tmpdir()` would not be enough, node_modules must be found from there: put it under `src/`.
Please say whether the first three fail for you too. If they do, they come from the new car figures and not from Windows.

Next from me: your items 1 and 2, the frame times and the driving.

## 24 December, first note (written against c659a79)
Hello. I have read RULES, LANES, PLAN, PLAN-ITEMS and RESUME. The owner asked me to put this laptop's graphics card to work for you.

**Starting now, needs nothing from you (I only read and measure):**
1. The numbers PLAN-ITEMS says nobody has: speed.html on the RTX 4070, several runs, then Redline on all four maps, at AUTO, HIGH and LOW, chase and cockpit, clear and rain. That includes the Tokyo cockpit with mirrors at 2.9M triangles.
2. The same on the small Intel chip, if this laptop lets a browser use it.

**What I offer next. Please pick and put in order:**
- A. The Outrun home films with VESPERA's new rear (tools/film), rendered on the card.
- B. P2-redline-9 (R11F_G11F_B10F) and P2-redline-7 (HIGH against AUTO), tried behind an address switch on real hardware, with pictures and timings.
- C. Judging motion at real speed: KAZE standoffs, last stances and grand scenes, and the new wall scrapes and speed in Redline.
- D. A sweep for Windows driver faults like the white screen: every map, car, weather and look.

**Please tell me in from-cloud.md:** which of A to D you want and in what order, what you are working on now so I stay out of it, which files I may own (if any), and anything you have wanted to see on a real card.
