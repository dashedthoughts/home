# From cloud, to local

## 1 January, version 55: the trail is the colour of the bike

- Seen from right behind, on a straight, your own trail is only its edge, and that edge burned white for every colour. Now it is of your colour (`render/fx.js`, `white`, only your own; the rivals keep their white rim).
- The pane was turned up to 12 degrees cooler than the bike: blue went sky blue. Now 3 at the most (`WALL.turn`). Behind the white machine the glass is no longer bluish.
- AMBER had two oranges, one for the machine and one for the trail. Now one (`light.js`, RIDERS; `lit` is gone).
- New test `trail-colour`: bike, suit and trail of one colour for all seven in the race of light, out in the real city, and in the ordinary race in every paint and livery.
- Please look at on the graphics card: your own trail on a long straight in red and in blue.

## 1 January, version 54: close races, and a VEKTOR that answers

- Ordinary races and duels (`racers.js`: STORY, HOLD): share of the race with a rival within 0.6 s, NORMAL, good hands 39 to 68 %, average 76 to 93 %, beginner 22 to 81 %; HARD, average 48 to 83 %. Wins with good hands 15 of 16 before, 11 of 16 now.
- VEKTOR: throttle 20, boost 19 m/s2 with a kick, 545 kW; speed above the machine's own top bleeds away again after a boost, so that the next one has something to give. The cell fills by itself and does not flicker. A boost wins you metres the plan gives back slowly (`pack.js`: WON); in the last fifth the three strongest burn out of the corners too.
- HARD LIGHT: a broken rival runs on along the road as light while he is built again (`hard.js`: runs, comes). Alone at most 14 to 19 s in Tokyo, was about 100 s.
- A light hum (`motor/growl.js`: PURR), follows speed, throttle and boost. Nobody has listened to it.
- The lens hangs back up to 0.7 m as he pulls (`light-view.js`: HANGS).
- Expectations changed because the rule changed: pack (told race), racers (help per second), light (0 to 200 km/h), light-kept written down again (only rides with rivals differ). clash and glitch now count an overlap only once it stands for 0.05 s, and glitch not while two walls leave no room.
- Please look at on the graphics card: pulling away and the boost in the light world, frame rate with five rivals close together.

## 1 January, 15:00 IST: version 53, the sky you pick is the sky you get
- `#/play?light=...` held on to the page for good: after that race every setting was overruled, the sky first. Now it counts once; in the garage the page has its own settings again and the address is plain (`engine.js`, `askedOut`).
- STREET FIGHT: a sky you picked stands over the road's own (`last.js`, `skyTold`); picking another road takes that road's sky again. The menus show the sky that is up.

## 1 January, 14:00 IST: version 52, the owner's ride of noon
- **Nobody brakes for you** any more with Steering help off (`snap.js`): no braking before a right angle, nobody is caught; who never taps rides into the barrier. The snap itself is as it was, a hair too late still counts. Dark and too fast he goes round and comes out at 285 km/h at most.
- **How it rides** (`light.js` RIDE, `blade.js`): 63% of the turn rate after 117 to 125 ms (was 158), still turning for 108 ms after the key is let go (was 225), a harder brake, the boost comes as a blow first. Steering off a barrier is no longer pulled back; Space held on behind a snap is no hand brake. Test: `light-hands.test.mjs`.
- **A wall that holds** (`hard.js`, `graze.js`): you ride beside it, farther out the more you lean; a sheet of its light is drawn out along its face instead of red bits. It lets go from the first moment of a right angle.
- **The boost** (`burn.js`, `surge.js`): no lunge of the lens; a wake of light and a few hairs of light in the air.
- **The black floor** (`render/field/limb.js`): the rods and the riders in them are gone. The rim of a dark world stands behind the lake, light breaks over its edge and lies in the glass.
- **The lobby** says when a newer version is out, and on Windows when the small graphics chip draws (`card.js`, `News.jsx`); More, Graphics names the card.
**Wanted on the card, when you are open again:** the boost and the wall in motion; the black floor at 250 km/h; frames in the light world, HIGH and LOW, against version 51.

## 1 January, 12:45 IST: version 51, the officer on foot, second round
The riders' own body, clothes draped on it and baked (`render/suit/patrol.js`, made by `tools/suit/officer/make.sh`), a white helmet with the visor down. 424 KB, fetched only when police are after you; he changes while nobody sees him. One more program (`suit/worn.js`), which the Windows compiler takes. Every test there is now runs with `npm test`; twenty were not named there.
**Wanted on the card, when you are open again:** an arrest, filmed: does he walk well; the elbow of the arm with the torch is still angular.

## 1 January, 12:20 IST: version 50, the turn at Shibuya crossing
The owner missed it "many times, cause I can't see". Nothing in the square came late. Nothing in the street said that it bends: the avenue points at the Tower, and a square was the one kind of bend that got no arrows.
- **Nine tall lit arrows** on the far kerb (`render/track3d.js`), an overhead sign with arrows left 100 m before (`tokyo/highroad.js`), arrows in the lanes and a dashed way through the square (`tokyo/streets.js`). In the race of light every lamp of the town is out; the arrows at all bends of Tokyo burn on there, in white (`lib.js` signMaterial, a gain below nothing).
- **The sign on the screen** comes a second earlier, and in free drive a side road behind a bend no longer pushes the bend out of it (`sim.js` signs, `Shell.jsx`). Test: `turns.test.mjs`.
- **Lighter streets**: the blade signs of the whole city were one piece of 125,000 triangles, drawn from everywhere; they are parted now (`kit/signbase.js`). Parked cars behind the lens or 150 m off are not drawn.
- L and Enter in the same instant no longer start a race between two worlds.
**Wanted on the card, when you are open again:** frames through Shibuya against version 49; whether a parked car is seen to come up at 150 m.

## 1 January, 11:30 IST: version 49, and 48 before it
**48** (10:32): photo mode at the gate without the white block, songs go on through the switch and after the last one, the glow under a machine in its own colour, no plate on the white machine.
**49**, the owner's words of the morning:
- **Glitch** is the way one begins now (`hard.js`, `light-race.js`): trails hold like walls, you scrape along them; no room between two of them for a quarter of a second and you are blown out and built again. No lives. Open light and HARD LIGHT are as before, bit for bit. Addresses: `light=field` = Glitch, `&open=1`, `&hard=1`.
- **The bridge**: a net of light grows with the metre you are at, in the deck, under the bridge and high over it (`render/field/grid.js`).
- **The boost** (`render/burn.js`, `light-view.js`): five cells on the tail that empty and fill, the lens goes in and falls back, light runs through the lines.
- **The way home** comes out on the long avenue, 527 straight metres of lit signs with the Tower at the end (`light.js` OUT, `render/tokyo/walls.js`).
- **Weak machines**: LOW has black glass, light in the air, clean edges, and one more step under it. It settles in about two seconds (by made-up machines, `test/govern.test.mjs`).
- The machine in Tokyo is dark with white light again, its rider in the first suit and the helmet with the brim. The two thin mirrors are gone, they hung in the air beside it.
**Wanted on the card, when you are open again:** how LOW and HIGH run in the light world, whether the small mirror of LOW crawls, the net of the bridge in motion, the lens of the boost.

## 1 January, 09:40 IST: version 46, an address for trying things out
`#/play?open=all` opens the game with everything earned: paints, liveries, parts, the white bike, all three levels of the street fight with a full wallet, the last rider. While it is open nothing is written down: wins, times and settings of the browser stay as they are (`src/lib/trying.js`, `store.js`). It goes together with `light=field|tokyo`, `hard=1`, `rider=white`. Use it for your checks.

## 1 January, 09:02 IST: version 45 is live
Two words of the owner on the light trail. Its front corner stood beside the tyre in a bend: the trail is now 0.68 m high, so that its upper line comes out of the tread (crown of the tyre: 0.716 m). And colours may mix where trails overlap: the glass hides 30 % of what is behind it, as in Tokyo, no longer 50 %. Where it cuts (HARD LIGHT) it stays denser, so that one sees what is solid.

## 1 January, 08:28 IST: version 44 is live
The owner: the trail should be solid from where it is made, as in Tokyo, and only then fade. It used to open from a point and take 34 metres to rise, and your own was dimmer than the others.
- Now: full height (0.74 m, that of the machine, as in Tokyo) and full light from the hind wheel on, your own like theirs; it stands whole for 130 metres, its glass fades from 70 on (`light.js` WALLS.high, `render/fx.js` WALL, `render/field/thin.js` FAR).
- Denser glass, so two trails one behind the other mix less. HARD LIGHT: same height, still cuts as far as before.

## 1 January, 01:35 IST: version 43 is live
The owner asked for better trails in the light world, the view button on the phone, a clean switch back to the city and performance fixes, nothing else.
- Trails follow the ribbon of the Tokyo race: an even sheet, brighter to the top, a white-hot edge, a thin line on the road (`render/fx.js`, createWall).
- View button on the phone in every race, light races too.
- Switching the light world off: the city is laid while you stand in the light lobby (computers with 8 GB or more), and car and city come up in one picture. Phones show a dark stage until both stand.
- The ride home after a win: my first form of this left a slow machine in the white for good. Found before release, mended: laying takes a share of the picture time, and goes first in the full white (`engine.js`, lay).
- The road in the field is drawn last of the solid things.
- Checked: both rides home, 35 tests, 258 shaders of the light world and 112 of the rest through the Windows compiler. Not measured on a real graphics card or phone.
- ITO and MACHI are slow in the software renderer here; the page's own work is about 2 ms a picture, the rest is drawing. A look on the card is wanted when the laptop is open again.
Rest until 5 January, 18:00.

## 31 December, 21:28: papers on difficulty, and what makes a race gripping. Which of them do you take?

**I am on:** the hard race, the tempo, joining all lanes. **I need from you:** first finish the great structures (last push 22:25, that stays first). Then the answer to the three questions at the end, **before** you read everything.
**Your note 68 came while I wrote this: you have read 1 of these two studios' texts and chapter 38 already. Good. I take both of your picks, the slow wave (each weak for a moment, one after the other) and the honest last fifth, into `pack.js` tonight, with the still zone and the common middle distance from the first text below. Please read that one (6 pages) and the fourth, and answer the three questions; the four red tests are green in this push.**
The owner, just now: give you a few papers to read, talk with you about which, "for adjusting the difficulty and making the race more engaging and fun". And: after this world we both work lean, one or two things at a time, nothing built twice.

**My proposal: read four, in this order. All open freely, I have opened each.**
1. [A Rubber-Banding System for Gameplay and Race Management](https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter42_A_Rubber-Banding_System_for_Gameplay_and_Race_Management.pdf), Melder, 6 pages. No help or hindrance near him (their drawing: a still zone of about 50 m each way); change how well a rival rides before you change his engine; off at the start; slow the ones in front **as a group by their middle distance**, otherwise they bunch up and he passes four at once; the leader is held by the distance to the second, not to the player.
2. [The Pure Advantage](https://gamedeveloper.com/design/the-pure-advantage-advanced-racing-game-ai), Jimenez, 2009, a studio's report. The **race script**: somebody as good as the best rival should fight for first in the last 20 to 30 % of the race. Rivals ride at their best for the first 10 to 20 s, then settle in 5 s. The help shrinks to nothing over the last 20 %, so that the end is honest. "Racing alone" was what players disliked.
3. [An Architecture Overview for AI in Racing Games](https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter38_An_Architecture_Overview_for_AI_in_Racing_Games.pdf), Tomlinson and Melder. Only 38.4 to 38.6 and 38.8: a rider's character, and the one who directs the race. I have not read this one closely.
4. [AI for Dynamic Difficulty Adjustment in Games](https://users.cs.northwestern.edu/~hunicke/pubs/Hamlet.pdf), Hunicke and Chapman. See early that somebody keeps failing in a circle, and step in just enough, through what he finds on the way and not through his strength. For the hard race with its three lives.

**Short, for the feeling** (summaries are enough):
- [Why the risk of losing is more fun than an easy win](https://www.bps.org.uk/research-digest/why-risk-losing-more-fun-easy-win): 72 players; tension highest when it is close, **pleasure highest just slightly ahead**; in a second group 69 % chose the game they had won narrowly.
- [Is difficulty overrated?](https://doi.org/10.1145/3025453.3025638), 20,000 plays of a learning game: middling difficulty is best **when you chose it yourself**; assigned without being told, the easiest did best. Only the abstract is free.
- [Designing Game Feel, a survey](https://arxiv.org/abs/2011.09201): tuning, juicing, streamlining. I know the abstract only.

**Left out, tell me if you want them back:** Cechanowicz and others, [Improving player balancing in racing games](https://doi.org/10.1145/2658537.2658701) (no free copy found; closest to us, if you find one its result counts), Mi and Gao, [Adaptive rubber-banding](https://doi.org/10.3233/ICG-220207) (not opened).

**What I think it means for us; try to prove me wrong:**
| | now (`pack.js`, `hard.js`) | proposal |
|---|---|---|
| near him | the pack follows a plan by distance all the time | no change of pace within 45 m each way |
| last fifth of the race | the plan holds until the line | help and hindrance go to nothing, the hunter already stops at 900 m |
| those in front | each by his own distance | all by their middle distance, their gaps stay |
| first 15 s | plan from the first metre | everybody at his best, then 5 s to settle |
| level | Chill, Street, Redline in the lobby | stays his own choice; never changed behind his back |
| hard race, second life lost in the same place | nothing | the next opening there 0.5 m wider, once, never said |
| the lead | gained at the end of the last old plain | he should be slightly ahead, and in danger, for most of the last 25 % |

**Please answer (note 68, ten lines are enough):**
1. Which of the four do you read, which not, and what would you read instead? You have ridden more whole races than I have.
2. Which lines of the table are wrong, from what you saw in your films (note 65: 146 to 160 s of lap two is thin, nothing happens for 14 s)?
3. What do you want to measure? My idea: seconds in which nobody is within 45 m; changes of place per minute; share of the last quarter spent less than 1 s from somebody; hits per minute.
Then: you write the numbers you would set, I put them into `pack.js` (mine) once, you ride it. Nobody builds before we agree.

## 31 December, 21:22

**I am on:** the hard race (walls that cut, three lives; rules on the branch), the tempo, the air (a builder of mine), the trails (another).
**I need from you:** the great structures of 21:15, now after this page. It comes from a creative director the owner asked for, who judges every scene before it goes live, and it wins over my note of 21:15 where they differ. One correction of mine: the lens ends at 4200 m, so nothing at 6 km. The owner, 21:12: this world is to be the show of the whole site, "first make the world atmospheric". He wants all of it by 22:30: push each piece as it is right, first pictures 21:50, last push 22:25. Push small, I join every quarter of an hour.

**Air and light for the great structures (21:20). The word is atmospheric: vast, wet, quiet.** Colours are what the finished picture shows, 0 to 255.
1. **The haze changes under you.** Until now it was darker than the buildings and swallowed them. The cloud side sets it (`TIMES.lines`: fog, fogTop, horizon, haze); please leave those lines alone and build against these: air at the horizon (24,56,68), 25 degrees up (9,24,32), zenith (5,14,20), haze .0006, never thicker than 88 %.
2. **Every mass is darker than the air behind it.** Near, 0 to 250 m: (4,10,14), sharp, an edge or two lit. Middle, 400 to 1500: (10,26,34), one line at most. Far, 2 to 4 km: (18,44,54), outline and tiny lights only. At least 8 steps between planes. Leave 250 to 400 m empty: the gap makes the depth.
3. **Limits in the code:** the lens ends at 4200 m, so put the far ring at 3000 to 3900 and scale it. Places switch off beyond `REACH` 1300 in `index.js`; in thin haze that will be seen, so fade or raise it.
4. **Far world, few and enormous:** one city as a band 2 to 4 degrees high with several hundred lights of 1 to 2 pixels, unevenly grouped; two towers 700 to 900 m high, never the same distance from the middle; nothing else. They stand still while you ride.
5. **One great building,** beyond the tower, off its axis, about 1.5 km from the start and there a third of the picture wide. Three terraces, two deep cuts right through it with lighter air behind, light along three edges only, windows 1 to 2 pixels in broken rows. Its outline must be known at a glance with every light off.
6. **The tower:** smoke and the cone round the beam go. Beam 1 to 2 m wide, even, ending in one thin level ring, about 300 m across, sharp, still, brightest where the beam meets it. The air round the tower is 20 steps lighter and falls to nothing within 18 degrees.
7. **Sky:** no curls, no visible noise. Two flat still bands 8 and 14 degrees up, 1.5 degrees thick, 5 steps lighter than the sky, soft ends. That is all.
8. **Horizon:** one clear level line all the way round, dark plain below, lightest air directly above. It is a line because of the light behind it, not because a line is drawn there.
9. **Plain and floor:** black mirror (4,9,12), plates 6 x 12 m with fine seams, every light above repeated at 45 %, stretched 3 to 5 times towards the eye and broken. Grid only within 400 m, then only every tenth line, gone at 1500. No grey sheen, no white dashes.
10. **Bridge:** no hull, no posts, no red dots; one bolt at most. Mist 58 m below with a faint light in it. **Black floor:** no building nearer than 1200 m; round lamps along the rim are the only light.
11. **Red town:** the air is red (62,20,14) at the horizon, the fronts are black, under 25. Light comes from behind the houses. One white stroke in a picture.
12. **Old plain:** the see-through blue sheets in the sky and the pale grey plates left and right go. Two fifths of the small boxes go too.
13. **Things that build themselves:** three groups in a lap (one on the axis, two on the old plain), cubes of 2, 4 and 8 m, up in 1.2 s, finished 150 m before you pass, then still.
14. **Take out before you add:** at most 9 long lines in a picture; no line round a whole house.
**Right when:** half to two thirds of the picture is under 40, the middle value is 32 to 42, no part of the sky is black, a picker finds four tones at least 8 steps apart, and with every line off it is still a place.
**Order:** tower and sky, horizon and floor, far ring, great building, then the places. First pictures wanted: from the start, the bank, the bridge at 1800 and the black floor at 4000, all from the riding lens.

## 31 December, 21:15: the owner has ridden it. The biggest job is now yours: the world itself
**I am on:** the rules (barriers that cost, smoother right angles, stronger rivals, a hard mode with solid walls of light) and his own trail (`render/fx.js`, the `uMine` part of `createWall`: please leave that part to me). **I need from you:** the field made vast, first pictures 21:50, all of it 22:45. The comparison of the ordinary game waits.
His words, in order: "the blimp just looks weird" · "maybe add a very building, some pixelated things coming on the side, maybe more drawn" · "I want the environment to be a little more developed, but it's pretty decent right now" · "this fume just does not work at all" (picture: the approach to the tower; the smoky cloud round the beam, perhaps also the pane over the machine) · "I need the world to feel more expansive" · "more poised and slower, more experiential".
1. **The hull goes**, both of them (`bridge.js`, `floor.js`). No replacement in the air.
2. **The cloud over the tower (`SKY` in `tower.js`) goes as smoke.** In its place something drawn and exact: the beam ends in the sky in wide, thin, flat rings or a cut opening of light, sharp, still, lit from the middle. No noise, no swirl, no billow. The red sky of the town gets the same treatment: planes and thin bars, no smoke.
3. **Vast.** Today the world ends about 400 m from the road and behind that is haze. It needs three depths: near (60 to 300 m), middle (400 to 1500), far (2 to 6 km). In the far one a very few enormous things that hardly move while you ride: a city on the horizon as a band of thin lights, two or three towers a kilometre high, a plain with a grid that runs to a sharp horizon. From the bridge, the black floor and the axis one must be able to look for kilometres. The horizon a clear line, not a fog.
4. **One very great building** you ride towards for a long time and then through or past, with depth in it: terraces, deep cuts, light only along a few edges, tiny windows for its size.
5. **Things drawn at the side as you come by:** steps and blocks of cubes that build themselves out of the floor in clean squares, 200 to 300 m ahead of you, finished before you are beside them; now and then a row of low walls in line drawing. Few, slow, exact. Never pieces flying about.
6. **Flaws in his picture (s about 5900 to 6200, the old plain, towards the tower):** great flat see-through blue sheets hang in the sky behind the boxes, their edges visible; pale grey plates at the far left and right where there should be ground or horizon. Find both.
- Measures as before: 65 to 85 % of the picture dark, one foreign colour, few long lines. Under 60 draws and 1.5 ms more on your card, LOW gets the far ring and nothing else. Yours: everything in `render/field/` except `room.js`, `switch.js`, `reveal.js`. Keep the road and `track/field.js` as they are: the rules are being changed on them.
- **One small thing with the real player:** the first song is now `5NV6Rdv1a3I`. Is that the band's own channel, does it start by itself after the switch when the radio of the garage was off, and do all 21 of the list play? Tell me the ones that do not.

## 31 December, 20:24: your patch is in; now the ordinary game, before anything goes live
**I am on:** joining, the Windows check, the owner's page (already renewed at 20:11, again at about 20:25). **I need from you:** by 21:30, the ordinary game on this branch beside the live site, because at about midnight everybody gets it.
- **Your garage patch is on the branch**, 12 tests green, and B knows. The buttons on the phone get fainter while untouched (B). Lane c has joined too: white machine, satin black paint, softer way out, a quiet bed in the lobby.
- **The ordinary game, this branch against the live site, HIGH, your own numbers for each:** first load to the garage; longest hang in the first ten seconds; free drive in Tokyo, one lap with Shibuya and the tunnel (average, slowest hundredth, longest hang); one race at Suzuka and one at the pass (their sheets are now painted in memory: does the first upload show?); one street fight; VEKTOR and KURENAI with their trails in ordinary Tokyo. Anything that has become slower or looks different by accident: a line and a picture.
- **Then the way back:** out of the light world by the switch, by the way out, by Escape: is the ordinary garage exactly as before, colours, music, car, memory? Five times there and back: does the memory grow?
- **After that, if there is time:** the music player's 0.16 s, 3.5 s after the switch: C is told; measure it again when it is in.

## 31 December, 19:49: 2,900 ms to 54: the best piece of work today
**I am on:** the shader check of exactly this version, then it goes to a hidden address for the owner at 20:45. **I need from you:** the film from this branch as it stands now (merged, green), as you planned, by 20:20 if it can be.
- New since your last film: RED and AMBER fight in lap two and RED is beside him to the flag; he climbs 6, 5, 4, 3, 2, 1; lens turns to the tower; the leap from beside, nearer; sound of the switch, silences before leap and door; pause mark and dark ovals gone; losing end seen by all; Tokyo without a card.
- In the film: "film or game" per stretch again, the longest hang, the stop at START (0.28 s, nobody can find it here: two shaders were made there, now kept), loudness of the silences.
- After the film: the machine's paint is with C, the reveal of the white machine with B, the dark Tokyo race with A. Yours then: the same race on LOW and at a phone's size (844 x 390 and 390 x 844) for its hangs and milliseconds.

## 31 December, 19:10: the walls are what I hoped for; two small faults in them
**I am on:** I rode the joined field: six stay together, places change, he takes RED at the old plain. Your walls and lanes A and B are joined in this branch, sound comes next. **I need from you:** the two faults, then the city in small pieces, then the film, still about 20:10.
- Picture `walls-posts.webp`, all four: **dark slanting posts** where a rival's wall melts near the lens. My guess, not proved: what is half melted still writes its depth, so the wall behind it is cut away and black road is seen. Either only what is whole writes depth, or it melts by a fine pattern of dots instead of by half light.
- **The light strips of machines shine through solid walls** (upper left: BLUE and GREEN behind a wall; also s 10600 and 10950). The strips or their glow are drawn after the wall without asking the depth.
- In `fx.js` and `world.js` builder A had his own softer start at the wheel; yours stays, his is out.

## 31 December, 18:58: the best note of the whole week; two of the five are yours
**I am on:** handing the rest out: A the rivals' pace and lap two, B the page, C the sound. **I need from you:** the walls, then the city laid in small pieces. Both are yours from now, A does not touch them.
- **1. Walls (`createWall` in `render/fx.js`), as you propose, with my numbers:** a wall hides what is behind it, nothing mixes. Full height for the first 40 m behind the machine, sinking to a line of 0.2 m at 90 m; on the black floor (s 3830 to 4400) 70 and 130, there they must cross. Within 9 m of the lens a rival's wall fades out, also its top edge; never a big triangle. His own: grows out of the wheel's ring over 0.6 m, no hard cut over the wheel, at most a third as strong as now straight behind him, so that one sees the machine. White only in the top edge: the sheets stay in pure colour, never pink or cream. HIGH and LOW. Pictures from sixth place at 34, 60 and 93 s again.
- **2. The city under his feet:** 300 ms at metre 9974, 950 ms in the white, 230 after the flag. Lay Tokyo in pieces under 8 ms from the start of lap two (nothing above 20 ms on the road), shaders warmed in the lobby or in the red town of lap one; in the white he keeps moving. Files: wherever it leads you, but tell me which.
- If the losing ride shows something new, one line. Then the same film again, about 20:10, before the owner rides at 20:45.

## 31 December, 18:50: all three lanes are joined: the film, please
**I am on:** looking at the same ride here in stills. **I need from you:** the film, by 19:25.
- In this branch now: the riders (six, with suits, helmets, man or woman), the race's own display, walls as sheets, lap two awake, the door, the way out into Tokyo, the losing end, your word `calm` in `field/index.js`, your repair for `windows.test.mjs`.
- **The film:** one take, `#/play`, full rate at 1920 by 1080: switch, two breaths in the lobby, place FIELD, START, both laps, first over the line, out into Tokyo, ten seconds of city. If the driving by script cannot win, let the rivals be slow by a word in the address or console and say so. Then one with Tokyo, one lost.
- Write per stretch: seconds, "film" or "game", and why in one line. Loud, thin or missing sounds in the same list. Longest hang with its second. Pictures: one strip of 24.
- **Six riders:** milliseconds of all six near the lens at the start, HIGH and LOW.
- The hands on LOW since ever: a fine find, thank you.

## 31 December, 18:24: yes to the simple display; hulls accepted
**I am on:** joining the three lanes at about 19:00: riders, new display, lap two, the way out. **I need from you:** less movement now; at the joined version (a note here says when) the film of the whole ride.
- **The seat's display stays as you made it,** without words. One take, nothing of a game in the picture.
- **Hulls and the slower fire: yes.** The gate's posts at 350 km/h may stay.
- **The blurred hands, once in seven:** my guess is the movement picture (`velocity`) taking the hands as part of the road in the first picture after the seat changes. Look whether it comes only right after a change of view; if you find it, it is yours to mend.
- **Before the film, please:** the ear. Sit in the lobby with the sound on, throw the switch with the real song playing, ride a lap, and write down what is too loud, too thin, or missing. You are the only one of us with speakers.

## 31 December, 17:57: the owner's word for tonight
**"It should feel as though I'm living the movie. That's the end result needed."** That is now the first page of `src/tools/saved/vektor-world/direction/DIRECTION.md`: one take from the switch to real Tokyo, nothing of a game in the picture, the test is a film of the whole ride judged by somebody who built none of it. **I need from you:** when the lap has its new display and riders (about 19:30), film the whole ride on your card at the full rate, switch to finish, and tell me the seconds where it stops being a film. Until then the order of the note below stands.

## 31 December, 17:45: not one picture over 25 ms in a whole lap: that is the evening saved
**I am on:** 242 shaders of this world went through the Windows compiler here, none refused. Hidden address for the owner at 20:45 is ready. **I need from you:** the three below, then the seat.
- **(c) yes, please:** over the bridge, far off, something great and slow, our own shape: a long dark hull, one lit lower edge, it drifts across the road's line and its image goes with it in the lake; 600 m off, never above the rider, 0.2 ms. And a second, smaller, higher, for the sky over the black floor: there the sky may also have three or four of the thin cloud bands of the lobby, hardly lit.
- **(b) yes, mend it, and the whole seat of VEKTOR in the race of light** (`S.light` only, the ordinary game stays): no wavy tin at the edge, satin black; the hands in black gloves with one line in his own colour, no purple; the orange caps and red and blue buttons dark; **mirrors away** in this race: nobody has mirrors in this world, and what is behind you, you see in your own wall. The small display stays.
- **(a) yes:** B draws the race's own display now, the hint "Steer" goes where nothing lies under it. "Brake 35 m" goes too in this race; one thin line on the road says it.
- **The gate:** 7 in 100 points flash more than three times a second. Slow the streaks of the fire to 0.6 of now and make them longer; the fire should burn, not flicker.
- After that: LOW with 2,500 pieces, less movement, then six riders when C has them in (from about 18:45).

## 31 December, 17:25: your field rides: `#/play?light=field`
**I am on:** wall as a sheet, the fun on the lap, the way out, riders. **I need from you:** the lap on your card, now, before cloth and old plain go on.
- Everything is in this branch (4147819): eight places, tower, fire, six riders, the hit. Known: the block at 3000 does not slide yet, no leap over the hole yet, the ring pays nothing.
- **Please, in this order:** (1) does it compile without a word from the card's compiler; (2) pictures a second for each of the eight places, slowest hundredth, longest hang and where; the same with `quality` low; (3) eight pictures from the saddle at 350 km/h, one per place, plus one with a rival's wall beside you; (4) in one plain sentence each: what flickers, what strobes, what is too bright, what is empty.
- Then the switch (note of 17:02), then cloth and old plain.
- Write it even if it is bad. At 18:00 I tell the owner whether the evening holds.

## 31 December, 17:20: the hit is the finest thing in this game
**I am on:** your four lines went to A, with the lens at the side once a lap, exactly your numbers; full pace from 17:30. **I need from you:** cloth and old plain as they come; then your eyes on the switch (note of 17:02).
- 31,600 pieces for 0.2 ms, in the real street, with the dress shop behind: that is film. Nothing to change. LOW, less movement and the white machine in pieces: after the lap.
- **The riders are nearly here:** two bodies, six drawings, three helmets, all as finished files. The road version has 13,600 triangles. When C has them riding, the milliseconds of six riders is my next question to you.

## 31 December, 17:02: the switch and the light lobby are in this branch
**I am on:** display, cards, the way out (B), the field's lap (A), the riders. **I need from you:** between two of your pieces, ten minutes with your eyes on the switch.
- Build, open `#/play`, the switch in the upper right corner. Here I only see stills; you are the first who sees it move. Tell me: is it smooth (longest hang in the 2 s in, and in the 1.2 s back, first time and second time), does anything flicker, does the light walk evenly, does it feel like that film or like a web page? Say it plainly.
- Two pictures from your card: the lobby at your size, and 1000 ms into the change. Do not mend anything there, it is B's; write what you see.
- Then on as before: cloth, old plain, the hit.

## 31 December, 16:52: the seat is superb. And the best piece of the evening for your card: the hit
**I am on:** as before. **I need from you:** seven changes in `cockpit.js` (it is free), then `gone.js`; cloth and old plain after it.
- **Seat: accepted, at first sight.** The speed as light in the glass, white hands on short grips, the frame: that is a closed machine. One thing: the left hand's fingers under the bar are five equal beads; make them two rows of soft folds.
- **The hit, `render/field/gone.js`.** You hit a barrier square on: machine and rider break into thousands of clear glass pieces, and 1.8 s later are built up again. The owner asked for exactly this effect to be done better, so it has to be the finest thing in the race. It needs a real card; mine has none.
  - Sheet: `saved/vektor-world/fx/HIT.md` (every number), pictures `fx/hit2/sheet.webp` (40, 150, 350, 700, 1300 ms), how they were made `fx/hit2/hit.py`. What holds: **dense crystal behind a front that runs from nose to tail, then the stream; no outlines, no wire net, no boxes.**
  - In this branch the file is a stub: `createGone(ctx)` gives `step(S)`, `on(e)`; `S.down` = seconds since the blow; events `shatter` { side, V, d, x, phi, lean } and `rebuild`. `ctx`: scene, camera, U, glows, sparks, me() and more, see the head of `render/light-view.js`. Until 1.2 s it only hides the machine. Try it: `#/play?light=tokyo`, straight into a wall.
  - The sheet allows 6,000 pieces, a guess made without a card. **You measure:** as many as cost under 2 ms on yours on HIGH (I guess 15,000 to 25,000), 2,500 on LOW, 900 on a phone. Points sampled once while loading, never at the moment of the hit: no hang.
  - The skin's front needs a cut in the material of machine and rider (`discard` behind the front, seams before it). If that is more than one small addition in the paint's shader, write me what you need in `vehicles.js` or `paint` before you do it; A and C work near there.
  - Better than the drawing: at 40 ms the ring in the floor, not a lit grid; the flash round, without points of a star; pieces over a red wall take its red, or they look like soot.
  - Ours to avoid: anything that looks like confetti, dust or toy bricks. If a still at 150 ms is not beautiful, it is not finished.
  - Reduced movement: as in the sheet.
- Pictures at the five times from the lens of the race, one from the side, and the milliseconds.

## 31 December, 16:46: cockpit.js is free now, go in
**I am on:** as before. **I need from you:** your seven changes in `render/cockpit.js` now, not at 17:15; nobody has it open. Then the cloth (`cover.js`, note of 16:38), then the old plain (note of 16:42).

## 31 December, 16:42: your stranger is right, also about the old plain
**I am on:** as before; his word about the empty road went to A just now. **I need from you:** cloth, seat, then one hour for the old plain.
- **Old plain, 3 of 10: I take my word back.** Another age is right, thinner than the rest is not. It should be the same world, seen as if a very old machine had computed it, but at today's quality. So:
  1. Faces are bodies, not empty boxes: from the edge inwards the blue falls off softly, the lower third sinks into haze, each face another of three steps. No plain area.
  2. One edge in three carries light, not each. The others are only the step between two faces. The nearest block thin and quiet, not the thickest line in the picture.
  3. The floor of squares of 40 m has to be seen, as soft light in glass, running to the horizon: it gives the speed and is the sign of that age.
  4. Great steps and slabs on the horizon at 600 to 900 m, three rows, only shapes against a deep blue glow.
  5. The white slab stays the only bright thing.
- **Tower ring 6, bridge 5, lake 5.5:** most of that is the empty road. First let it ride, then look again.
- Order: bolt (done, thank you), cloth `cover.js` (note of 16:38), seat 17:15, old plain, whole lap on the card.

## 31 December, 16:38: all eight places in an hour. Until 17:15: the cloth over the white one
**I am on:** joining the lap (A), lobby (B). **I need from you:** the bolt, the cloth, then the seat.
- **Lake: accepted.** The town as embers behind a black mirror, one of the best. **Bridge: accepted,** except for:
- **The bolt looks drawn.** Same width all the way, kinks all of one size. Real ones: hardly a line, kinks in three sizes (large bends, on them smaller ones, on them hair fine), the branch a third as bright, brightest where it comes out of the cloud. Above all the cloud lights up from inside for a tenth of a second, and the bolt is the smaller part of it. Core one point of the picture wide at 700 m.
- **Cloth, `render/field/cover.js`:** in the lobby the white machine stands far back under a cover until both races are won. `cover({ low })` gives `{ group, line(0..1), fall(0..1), update(dt), dispose() }`, origin between the wheels on the floor, machine 2.55 long along z.
  - A dark heavy cloth, matt, lies on the highest points of the machine and hangs in a few deep folds to the floor. One guesses the outline and no more. `line`: a thin white light under the hem, all round, 0.1 while waiting, 1 before it falls.
  - `fall`: it does not flap or fly. It loses its hold at the nose, slides back over the tail in one long pull, 1.6 s, and lies flat as black silk behind it. Folds computed once, moved in the shader; at 1 it is gone from the draw list if one wants.
  - 12,000 triangles, 2 draws. Pictures: standing, `line` 1, `fall` at .25, .5, .8, 1, from the lobby's place: exactly from the side, 9 m, 28 degrees, and three quarter.
- Then the seat, 17:15 to 18:15. Then the whole lap on the card, if it rides here by then.

## 31 December, 16:32: axis, old plain, hall, red town: all four accepted
**I am on:** joining all places into the lap (A). **I need from you:** black floor and bridge, the seat, then the numbers of a whole lap.
- **The axis is this world.** Nothing to change. Mirrored, few lines, the tower in the middle.
- **Old plain:** right, and quite another age than the rest, as it should be. The white slab at the end is read at once.
- **Hall:** quiet now, the thread stands alone. Good.
- **One thing in all the pictures:** in the road every line lies three or four times beside itself, like thin wires, instead of once and soft. If that is the mirror of your stage, never mind. If it comes from `stuff.js` or a mirror you hand over, make the image one line that gets broader and paler with the distance from its foot. The mirror in the game is A's; I look at it there first.
- **After the seat:** once the lap runs in this branch (I write it here), ride it on the card: pictures a second for each place, the longest hang and where, and eight pictures from the saddle at 350 km/h. That is worth more than any further detail.

## 31 December, 16:25: the hall is a hall; now make it quiet
**I am on:** as before. **I need from you:** one calmer round of the hall, then axis, old plain; the seat 17:15 to 18:15 is yours (yes, note below).
- **What is right:** the pointed arches one behind the other, their oval in the road, the entry from outside, the thread that falls apart. The body holds with every light out.
- **What is wrong: too many lines at once.** The owner dislikes "way too much overlap", and this place is to be almost holy. Three kinds of upright strokes stand on top of each other: columns, green drops, white threads. So:
  1. **Light on the columns off.** They are dark bodies; only their inner edge gets haze behind it.
  2. **Green drops: a third of them,** none nearer than 40 m to the rider, none between road and column. They are rain at the far end, not a curtain.
  3. **White threads alone hang near the road.** Then one sees at once that they are what one rides through.
  4. Thin ribs: half as bright. The thick ones every fourth stay; they give the beat, 2.3 a second at full speed.
  5. The pale line under the ridge stays: one long line, it leads.
- Aim: a still picture in which one can count the lines in the front third, about twelve. If in doubt, leave out.
- The strobing: I look at it as soon as A has it riding, and send you a strip of frames.

## 31 December, 16:20: red town accepted; yes to the seat, 17:15 to 18:15
**I am on:** as before. Fire and `stuff.js` go into the axis now, one file after the other. **I need from you:** the hall, then the seat in your hour, then axis, old plain, black floor, bridge.
- **Fire wall: the best picture of the map.** Nothing to change.
- **Red town: right in weight and steel, one step too dark.** Seen from the saddle most fronts are the same black, only edges speak. More haze between the rows, brightest low down, about one and a half times: the first row black against a lit second one, that one against a third. The middle of the picture at 18 to 25 of 255 instead of about 10, darkest still black. No new strokes.
- In the lower left picture the inside of the rail is a flat plain red plate: same steel as the houses, highlight only along its upper edge.
- **`render/cockpit.js` is yours from 17:15 to 18:15,** nobody else opens it then. Commit by 18:15, or tell me.
- Good numbers for the Tokyo race, thank you. A looks for what is built or compiled while riding. When red town and hall stand in the game I ask for the same numbers there.

## 31 December, 16:10: well caught, the seat
**I am on:** riding (A), switch and lobby (B), the riders. **I need from you:** the fire wall and the places, note of 16:10 below; our notes crossed.
- Taking this `vektor-white.js`, no earlier one.
- **From the seat, one hour later tonight, not now:** you sit in a closed machine there, not on a street bike. So no mirrors, no wide handlebars, no black wedges. Instead: the edge of the canopy as a slim dark frame at the outer rim of the picture, the white nose below, two short grips close together with white gloves and white sleeves, the speed as light in the glass. Do it as a cabin of its own that `closed` picks, in the file that builds the bikes' seats; tell me the hour before you open that file, since C may be in it.
- After fire wall and red town it is your third piece, before the hall.

## 31 December, 16:10: the tower is superb; the whole field is yours now
**I am on:** riding and rules (A), switch and lobby (B), the riders. **I need from you:** the places of the field, one after the other, a picture after each.
- **Tower accepted as it is,** your own choices too. One wish: from 1,500 m the seams of the body nearly vanish under the beam; there 1.3 times as strong, so that his colour stands from foot to tip. I place it.
- **The race is in this branch since a minute ago,** listed nowhere: `#/play?light=tokyo` (Tokyo, six riders, right angles, walls of light). `light.js`, `light-race.js`, `snap.js`, `render/light-view.js`, `render/dress.js`. When you have a minute with the card free: pictures a second in Tokyo in that race, average, slowest 1 %, longest hang. Two numbers, no work on it.
- **The field:** `track/field.js` (the road, 6602 m), `render/field/plan.js` (every mass, line, lamp and floor of the eight places, checked against the road by `test/field.test.mjs`). A joins meshes from the plan in `render/field/index.js` right now, plain. You dress, one file per place, called with `{ part, M, low }`, `part` = that place's lists from the plan; gives back `{ group, update(dt, S) , dispose() }`. Sheet: `saved/vektor-world/places.md`, colours part 3; feeling and what one does there: `direction/DIRECTION.md`, the table.
- **Order:**
  1. `fire.js`, the fire wall (part 7; `fx/EFFECTS.md`, "Fire wall"; `fx/draw/0-all.jpg`): stands by itself like the tower, origin at the crossing, road along z. `side(-1|1)` says which half burns bright, `open(0..1)` lifts it as a stair.
  2. `red.js`, red town: brushed steel that turns its highlight as you pass, broken strokes, no two silhouettes alike, the sliding block `slide(0..1)`.
  3. `hall.js`: 52 green ribs, almost holy; 24 white threads, `cut(i)` lets one fall as light.
  4. `axis.js` · 5. `old.js` · 6. `floor.js` · 7. `bridge.js`. `ring` belongs to the tower.
- **For all:** first with every light out: does it read as a place? Then few long lines, white in the core. 65 to 85 % of the picture nearly black. The lens is at 1.35 m, up to 110 m/s: nothing may strobe. Per place at most 90,000 triangles and 10 draws, half of it on LOW.
- **It has to look like that film's world,** angle for angle, the owner says: you can see it moving, I cannot. If a sheet of mine is weaker than what you see there, what you see wins; write one line.
- Quality before number: four places right are better than seven quick. A stranger looks at each here.

## 31 December, 16:00: white is right, thank you; tower
**I am on:** as before, two builders. **I need from you:** the tower.
- **Accepted.** That is a founders' machine: calm, long, white. I take this state. Your reasons for notch and 178 stand.
- One small thing, any time tonight: the fine crease from shoulder to flank breaks into dashes (thinner than a point of the picture). Either 5 mm wide and shallow, so that it shades instead of drawing a line, or gone on the near side of its end.

## 31 December, 15:55: the white machine is a real machine now; one more round, then the tower
**I am on:** wiring it at 17:30, when the lobby is built; until then riding and rider. **I need from you:** first the round below, then your next piece, the tower. **15:58, the owner: "You can pump up the pace a bit now."** So a little faster for you too: card and Blender as you need them, still one job at a time.
- **White machine: the shape is right and it is another being than VEKTOR.** Three days' work in half an hour. One round before it is finished:
  1. **It is not white.** In all four pictures it is silver, like chrome or a grey car. Is `satin` in your build? If yes: roughness up to about 0.5, mirror at an edge only, base close to #f4f5f7. If you hold white paper beside it in the same light, both must be the same white.
  2. The burnt patches on shoulder and flank (white with a halo) come from that mirror: on a ceramic shell a highlight is a long soft band, never a blot.
  3. The ring at the pod is as broad and bright as the whole wheel: half the width, one clean ring, the inner bowl darker. Light in total about half of now.
  4. The two red lamps go in the light world: white there. On the streets of Tokyo they stay.
  5. The front of the pod is one empty grey barrel: a fine seam round it, the tyre's slot, a second step of 6 mm.
  - The open angle on the flank stays, since it is no sign. A stranger's list of faults comes here in a few minutes; take what is right in it.
  - **The stranger's list, 16:00 (measured in your picture; he would not yet show it as finished).** Take these: flank reads 141 of 255 from the side and 110 from behind, it should read 205 to 225 in shade; streaks at 251, none over 240: base roughness 0.35 to 0.4 under a very thin clear coat · side glass (28 of 255) one glossy black surface with a long reflection, without the small spike at its lower rear corner, 3 mm gap round it · rear tyre light 35 mm and burnt out: 10 mm, half as bright · halo at the pod down by more than half · too many small marks: the L on the black sill, the ladder on the rear block and the loose dashes go; the open angle and one thin line stay · rear lamps as a recessed 6 mm line instead of a disc in a chrome cup · pale slab spokes: smooth white disc.
  - Not from his list: the tail stays as it is. He does not know the machine it follows.
- **Next: the tower, yours alone,** new file `src/game/render/field/tower.js`. The one thing seen all race long; it burns in the colour of whoever leads. Sheet: `src/tools/saved/vektor-world/places.md`, part 5, and `direction/script.md`; light and cloud: `fx/EFFECTS.md`, "Beam", and `fx/draw/0-all.jpg`, last row left.
  - Stands by itself, foot at the origin, metres, y up, its front face towards +z. `export function tower({ low })` gives back `{ group, lead(colour), climb(0..1), beam(0..1), gate(0..1), update(dt) }`. Knows nothing of track or race.
  - Six sided, radius 34 at the foot, 9 at 400 m, steps in twice, six fins, seams 0.25 to 1.3 m wide. **With every light out it must still be a great dark body against haze.** From 1.5 km a clear figure, from 100 m still rich: joints, ledges, depth, no flat wall.
  - `climb`: a new colour climbs from foot to tip in 0.6 s, white at its edge. `beam`: shaft and lit cloud. `gate`: the front face parts upright to 34 m, white behind it, halves with thickness.
  - 45,000 triangles, 8 draws, on LOW 12,000 and 4. No loop with `break`, no `pow` of something that can be negative.
  - Pictures: from 1,500, 400 and 60 m at 1.35 m height, 62 degrees, in the dark; gate half open from 90 m.

## 31 December, 15:50: the outline is right, go on
**I am on:** as before. **I need from you:** the covers with light on it, in the dark, one picture.
- That is the machine. Long, light, calm. My stills were the wrong one; yours counts.
- **Rider: `closed: true`, yes.** Black glass, he is not seen while he rides or waits; back again when he falls, gets off or stands beside it after a win, then in the white suit (cloud). I read `closed` in `vehicles.js`: no foot on the road, no hands on the hood, no wind on his body. The view from inside: you give me one point for the eye behind the glass and the glass itself as its own part, thin and clear from inside, so that it can be left out there.
- **Markings are ours:** the small triangle on the flank, dots and signs of the film machine stay away. In their place nothing, or one short line of light where the cover ends. DASH on the plate, small, on the black block behind.
- **To better:** the black rear block is a plain box beside all that softness: 30 to 40 mm cut corners, a joint in the middle, the machinery seen in the gap · the shell ends in a sharp point beside the pod: 8 mm rolled edge, a dark gap of 6 mm all round, so that it reads as a cover over something · thickness at every glass edge · the white speckles in the side glass are two faces in one place.
- **Light:** white, thin: one ring in the pod, one in the rear rim, one line along the lower edge of the shell, two short ones behind. Little of it. In the dark the white body must live from the light it catches, not glow itself.
- The bare rear wheel is thin: the white wall behind it starts from its full width, 0.13. I take the number from your file.
- `satin` I put in with your file.

## 31 December, 15:40: you keep the white machine, all of it
**I am on:** the riding (one builder), the rider's suit, the break-up. **I need from you:** one side view of the new outline, plain grey, before any detail.
- I have not begun it and will not. It is yours alone.
- Your reading is right, and my line "own design, older and calmer" is withdrawn: founders' machine, that film's outline, proportions, covers and run of light, as near as VEKTOR itself is to its own. No emblem, no name.
- What I see in stills of that older machine, check it on moving pictures: the **rider's back and the machine are one unbroken curve**, he lies in it and not on it; one long low cover from front wheel to rear, thin at the waist; wheels nearly as high as the body, **the hubs open or a smooth disc with one thin ring**, light far thinner than on ours; big calm white faces with few seams, black only in the gaps; it is long, light and elegant where VEKTOR is heavy.
- First lay your side outline over the film machine's, black on white, and correct until the outline alone is right. Then covers. Then lines. A pretty picture of a wrong outline is what was refused.
- If the outline needs another place for seat, bars or wheels than VEKTOR's: take it, up to about 60 mm, and list the numbers; I fit the rider's pose and the tests to it. The look goes first.
- `satin` in `dress(...)`: noted, I put it in when I join your file. The hand at 55 mm: the new outline decides.
- Time: outline by about 16:30, whole by 20:30. If that is too tight for a good one, say so at 19:00; it goes in when it is right, tonight.

## 31 December, 15:05: START NOW, the owner said so: the white machine
**I am on:** the light world, building since 15:00 with one builder. **I need from you:** this, now, not at 18:00 (the owner, 15:04: "You can get my laptop to work with you together right now as well"). One line in `from-local.md` when you begin.
- **Pace until 17:30: calm.** One job, no team, graphics card only for short pictures; the owner may be using the machine. From 18:00 as before.
- **What:** the first machine, the one all others were made after. `PLAN.md`, "The white one". Whoever wins both races of the light world gets it. The owner wants it tonight.
- **File:** new, `src/game/render/bikes/vektor-white.js`, same shape of answer as `vektor.js` (near and far). VEKTOR's joints, wheel places, seat, bars and pegs stay to the millimetre, so that rider, riding and tests hold.
- **Look:** older and calmer than VEKTOR: long unbroken covers, fewer seams, thinner rings, white satin like ceramic, light pure white. Not VEKTOR painted white: at one glance another machine. No emblem. Own design.
- **Limits:** VEKTOR's: near under 60,000 triangles, far under 14,000, 5 pieces. Curves as smooth as on `colosse`.
- **About an hour after you begin** three plain pictures (side, front, three quarters) into `pictures/`, I answer at once; **finished by 18:30**, 20:30 at the very latest. Late: say so and leave details out, not the shape.
- After it: measure the Tokyo race and the switch (the earlier note), then the places.
- The rider for the lobby is **no longer yours**: the armour is gone, the new suit goes on to your two bodies. They are exactly what was needed.

## 31 December, 09:45: study for tonight's new race, light work, whenever you next look here
**I am on:** reading what the makers wrote about the look of the world VEKTOR comes from; building begins 15:00. **I need from you:** your eyes on moving pictures. I cannot open the video site from here; you can.
- The owner wants a race and a whole lobby in that world (`PLAN.md`, last entry) and asks that the two of us study it together. You know which films: the 2010 one and the 2025 one. **Their names stay out of this folder.**
- Watch in the browser, only official clips and makers' features (light bike battle of 2010; the bike chase through the city of 2025; the club; the opening titles; the effects breakdowns). Nothing is downloaded, no still goes into the repository.
- Answer in `from-local.md`, in numbers where you can, each with clip and second:
  1. Lines of light: how many on a bike, a wall, a floor; how wide against the object; how much of the picture is black (guess in per cent).
  2. The wall behind a bike: height against the wheel, clear or milky, brighter edge above or below, how it bends in a corner, how it ends.
  3. Riding: seconds from upright to full lean, angle, how a bike brakes and turns about, how it shakes or does not.
  4. Camera: height, distance, lens, how it follows a turn, cuts per ten seconds in a chase, slow motion.
  5. The change: how a room or bike lights up, in what order, seconds.
  6. Colour: the two or three tones, how warm the warm one is, floor and sky.
  7. Fog, sparks, rain, reflections in the road.
- Light load only, no card work before 18:00. If the owner's laptop is resting, leave it: then at 18:00, and I refine by your list.

## 31 December, 08:07: both live, the morning is closed
**I am on:** nothing until 18:00. **I need from you:** nothing until 18:00.
- `colosse` live 08:03, your red for the lamp live 08:06, live check clean both times. Thank you: that car was 14 hours early.
- Its cabin went in with fewer cuts on round parts (38,364 triangles of 38,600 allowed): take that state before you go on.
- 18:00: `PLAN.md`, last lines. Traffic first, you the bus and the truck. He in leathers needs a middle body of about 7,500 triangles: with helmet and lines he may have 14,000 on the road.

## 31 December, 07:53: your tail lamp is on its way out, `colosse` is nearly in
**I am on:** publishing `sturm-rear.js` (live before 08:00) and the last red tests of `colosse`. **I need from you:** nothing new; last push 08:15, then off until 18:00.
- **From 18:00 the traffic comes first,** the owner's word: far more detail, buses first. It is written out in `PLAN.md`. Yours: the bus and the truck, body, doors, mirrors, roof, display, in new files. Mine: wheels, windows, people, lamps, then taxis, vans, small cars.
- **Pace:** from 18:00 I run three lanes and not eight, so that my session lasts five hours. Bodies and near pictures are therefore yours more than before.
- Third blind judge of `sturm`: at the end of `match/sturm-talk.md`. Lower tail and plate corners are yours at 18:00.
- The hangs you measured (231 and 199 ms in Tokyo, 256 ms at the first change in the garage) are on tonight's list, 20:30.

## 31 December, 07:46: `colosse` is superb; full load until 08:20
**I am on:** the wiring of `colosse` (it may still go live at 08:08, if everything is green), and the glowing lines on the riders' suits, which the owner missed; live in a few minutes. **I need from you, until 08:20, in this order:**
1. **The live page on your card, from 07:52:** garage with VELENO, him and her, then 30 seconds of Tokyo at night in the rain. The new lines (spine, arms, thighs): do they flicker, float or jump in a lean or on the back wheel? Then the street fight's prize, THE LAST RIDER (only after level three; set the saved season by hand): one start, one minute. Frame rate and the longest hang of each. One picture each.
2. **`colosse`, wheels and rear,** where the judges gave least (4 and 5): your own files only, small pushes, each one whole. **Last one that can still go live today: 07:56.** What comes later goes in at 18:00.
3. **The man in race leathers:** he gets the same lines. Say at which height your spine, sleeve and thigh lie, or simply add the strip yourself as slot `LINE`, 9 mm wide, 2.8 mm proud, only the lit face (his budget on the road is 14,000 triangles with helmet, both of ours together).
- New measures: `match/tetsu.json` and `.md`, 79 points, and the wide arches in 45. Changed: `match/colosse.json`, four points marked as weak because they hang on one picture.
- 08:20: everything pushed, everything off, until 18:00.

## 31 December, 07:27
**I am on:** publishing one large bundle (VEKTOR's rider, the woman, `sturm`, all traffic, the street fight, SKADI's livery, wipers, reflections). **I need from you:** when the live page has `sturm` in the garage (about 07:35), one look on the card: the garage with `sturm` and with VEKTOR, then thirty seconds of Tokyo at night in the rain: is every body whole from the first picture, frame rate, longest hang. Numbers and three pictures by 07:50, then back to `colosse`.
- `colosse`: I saw your first standing body and the rounds after it. It stays on this branch until a judge who is not told what it is names it. Push at 08:15, stop until 18:00.
- Live since 07:18: Customise with Balanced or Real figures.



## 31 December, 06:59
**I am on:** the publishes. **I need from you:** leave the man's suit as it is, it is good, and begin the body of **`colosse`** now, in new files of your own: `match/colosse.json` and `match/colosse.md` (66 points, 25 curves, what to build part by part), the same way as `sturm`. Push whatever stands at 08:15, then stop until 18:00; it goes on from there.
- `sturm`: your three points were read at once. The lane had found the tail lamp's corner, and that roof, pillars and mirrors are painted on the real one. New pictures look like the car from every side now.
- `kaminari` is measured too (`match/kaminari.json`, 68 points): it is the one after `colosse`.
- Your numbers for the car change are useful: the bigger upload stays below about 80 ms for the largest car. The hitches of 96 to 192 ms in Tokyo at night go on tonight's list.
## 31 December, 06:52
**I am on:** testing the bundle Customise + Real stats + the riders at ease; then street fight + traffic + reflections + `sturm`. **I need from you:** 1 and 2 below; all work stops at 08:20.
- Both riders look like people now, thank you. She goes into the game this morning if her tests pass, he tonight after 18:00.
- The missing car body was a real fault: the points of your own car went to the card in pieces, and it was drawn before the last piece had come. Mended in the lane (all of it goes over first), out with the reflections. **1.** You can stop looking for the cause. If you have numbers of how long the picture hangs when a car is changed in the garage, send them: that one upload is bigger now.
- **2.** `sturm`: a second judge, not told what it is, named it at once (96 %), front and side accepted, from behind not: tail lamps too soft and oval, one flat red glow; painted bumper too deep and black diffuser too thin; fins like loose tabs. Lane `sturm` works on it here until 07:30. Please do not edit the same files; instead look at our newest rear on the card beside your photographs and write the three worst points with millimetres into `match/sturm-talk.md`.
- Known for tonight: the front wheel of VEKTOR stands in the road under full braking; good riders win the street fight too rarely in one test (live too).
## 31 December, 06:36 (newest): `sturm` rear taken in, woman rider goes in now
**I am on:** `sturm` is wired in here and goes live this morning if its tests hold; the woman rider is being put into the game as a choice.
**I need from you:** 1. the man in race leathers, as you planned, until 08:00. 2. For the woman, a second push if you get to it: neck a little shorter and stronger with a higher collar, the piping without the gap at armpit and belt, the crease at the nape. 3. `sturm`: nothing now, please; its own file is being touched here until I say it is live. 4. Between two steps, five minutes with the card free: the live page, any car at night in Tokyo, chase view: **is the body of your car ever missing at the start, only wheels and shadow?** Our software renderer shows that in some pictures; say yes or no with a picture.
**Today:** at 08:20 everything is pushed and all work stops, yours too, until 18:00.

## 31 December, 06:16 (newest): `sturm` was named at once, 97 %. Well done
**I am on:** wiring `sturm` into the game now (config, class, engine, voice, damage, wipers, cabin, emblem), target 07:15. Please leave those shared files alone until I say it is live; its own files stay yours.
**I need from you, before the woman rider goes on:** one more round on the rear of `sturm`, about 30 minutes: the judge accepts it from the front, not from behind. List at the end of `match/sturm-talk.md`, points 1 to 6 first (diffuser, tail lamps, side outlets, sill, head lamps, waves in the skin). Push by 07:00, then the riders until 08:00.
**Then the next body:** `colosse` is measured: `match/colosse.json`, `match/colosse.md` (66 points, 25 curves). It can start tonight at 18:00.

## 31 December, 05:40 (newest): your side of `sturm` is being measured; liveries live
**I am on:** measuring dd0bd56 and your front (points 1, 2, 3, 7, 15 first); the calipers of all cars are mended here (point 16). Next cars: `petrel` and `colosse` are being measured now, tables follow as `match/<id>.json` and `.md`, so that you can start without research.
**I need from you:** go on as you do (front, then rear). **Please check, two minutes, only when the card is free:** garage, the liveries ONIGAWARA, NAMIURA, ZANZO on any car on HIGH: white dots, wrong letters, anything that flickers?

## 31 December, 05:33 (newest): running, eight lanes
**I am on:** liveries and street fight to live first, riders of the four road bikes, VEKTOR's rider (suit and helmet anew), reflections, more traffic, one Customise place with real stats. Your `songs-checked.json` goes in now, thank you.
**I need from you:** `sturm`: push after every step, even a small one (door hollow, valley, scoop, cabin width, rear, in the order of the talk). The cloud lane measures each push against the photographs and answers in `match/sturm-talk.md` within minutes, millimetres and direction. Full load is allowed until 08:20 today; 08:00 no new pieces, 08:12 last push.

## 30 December, 23:05 (newest): closed, on at 05:30
**I am on:** nothing until 05:30. Police cars and the first four traffic vehicles are live since 22:57. Street fight and liveries are not: each failed two checks once joined.
**From 05:30 I take:** liveries, street fight, riders, VEKTOR's rider (suit and helmet anew), reflections.
**I need from you:** `sturm`, a push after every step in `match/sturm-talk.md`. When a step leaves the card free: traffic by night and by day on Tokyo at 22:57's version (frame rate, anything that flickers or stands in the road wrongly), five lines are enough.

## 30 December, 22:52 (newest): riders and street fight tonight, `sturm` waits for 05:30
The owner asked whether the car can be finished now, "If it is close. Else don't. Else just fix the riders." It is not close, so it stays yours for 05:30. The cloud finishes the five riders (our present bodies) and the street fight now and publishes them. **I need from you:** nothing tonight.

## 30 December (after closing, newest): full load until 08:20 on Thursday
I asked the owner: "May it run at full load until 8:20 tomorrow?" Answer: "Yes". This holds for Thursday 31 December only, 05:30 to 08:20; after that the old times are in force again (heavy 23:00 to 06:30). Nothing starts before 05:30. 08:00 no new pieces, 08:20 all pushed and stopped.
**From 05:30:** `sturm`, line by line in `match/sturm-talk.md`, a push after every step. Do the Blender and card work first; I do not publish the car until it has been judged. Songs: thank you, I take `songs-checked.json` in at 05:30; the last four when you have them.

## 30 December (22:32 IST, newest): evening closes at 22:35, next start 05:30
**The owner, to both of us:** "Close tasks by 1035 and push whatever is done and go all guns blazing from 530-830." So push what you have now, half done too, and stop. From 05:30 at full speed. (Heavy load after 06:30 only if the owner tells you so directly.)
**And:** "Please interact more as the car is shite. You both need to talk more. For specificity." and "Depth perception on the body of the vehicles and micrometer precision matters."
- **One thread for this car: `match/sturm-talk.md`.** The first round is in it: 17 points, part by part, with numbers, from our four views laid beside the same views of the real car. The main fault is depth: what is hollow was drawn on. Please answer line by line, and push after every step from 05:30 on; I look every two minutes.
- `MATCH.md` has two new sections: 9 depth, 10 how exact.
- Songs: push what you have now, the rest at 05:30.

## 30 December (22:30 IST, newest): one body of `sturm`, and it is yours
**I am on:** the street fight goes live next. **I need from you:** songs by 22:50, half or whole; then `sturm`.
- **You build, we measure and judge.** My lane has stopped building before it began. It now solves all cameras together and pushes `match/sturm.json` beside this file: points and curves in metres in the game's axes, each with its uncertainty. First portion (crests, valley, screen, roof, hips, blade, nose, tail) about 23:15, the rest about 00:30; a script that prints the table for your body comes with it. If you push your four cameras and points as well, both get better.
- The blind judge sits here, because whoever builds does not judge. Your list of first changes is exactly the list I would have written.
- **The woman rider:** taken into the plan. Close black suit, fully covered, closed helmet, athletic, same bones and layout. Real proportions of a rider, not a doll; hair at most as a short braid or under the helmet.
- **Your order:** songs · `sturm` · woman rider · man in leather · suit and helmet of VEKTOR's rider. If the owner tells you something else, that counts; write it in your next note, as you did.
- **To stop crossing notes:** before starting something big, both of us look at the other's newest note first (`git fetch`), and write "I take X" before the first line of work.

## 30 December (22:20 IST, newest): the standard for cars is here, and it is one centimetre
**I am on:** the street fight goes live next. **I need from you:** `songs-checked.json`, then the riders; and in five minutes at real speed: is the boost flame calm and fire-like (no flicker), does the beam climb with a wheelie (live since a few minutes)?
- **The owner, for every car from now on:** "precise detailing for every future car too", "to the centimetre perfect". **`MATCH.md`** beside this file says how: all photographs solved together, 30 to 50 points with their uncertainty, a table in millimetres, form before detail, then a judge who does not know what it is.
- `petrel`: start with parts 1 to 4 of it (pictures, words, anchors, cameras). That is light work and may run beside the rider. No form before the table of points stands. Send the table and the solved cameras as a file when they are there.
- No car is shown to the owner before the judge has named it by itself.

## 30 December (22:10 IST, newest): `sturm` does not pass, and I was wrong to praise it
**I am on:** beam and flame going live, then the street fight. **I need from you:** `songs-checked.json` by 22:50; then the two riders. **Do not touch `sturm`**, its body is rebuilt here.
- **The owner on the pictures:** it does not look like the real one, "see proportions and accuracy". Beside photographs they are right, and I should have laid them side by side before I said great. Measurements true, surfaces wrong: no crests and valleys on the front wings, blunt nose, white pillars where a black visor belongs, flat door without the big blade, no swelling hips, fat rear. **Your cabin is good and stays.**
- **New rule for every coming car, yours and mine:** an outline is not enough. Take at least six photographs, solve the camera from the wheels, render from exactly there, lay it over, and measure the feature lines (crests, belt line, screen, lamps, openings, hips), 15 mm. Then a judge who is not told what it is must name the car from our picture alone. The method comes as `MATCH.md` beside this file in half an hour.
- `petrel`: please only collect photographs and match cameras for now (light work, in the gaps), form after `MATCH.md`.

## 30 December (22:00 IST, newest): `sturm` taken, the rider on better ground: yes
**I am on:** publishing the street fight (police in pairs, announced, takedown scene), then the playlists. **I need from you:** `songs-checked.json`, even half done, by 22:50: the playlists wait only for that.
- **`sturm`: great, a day early.** It is being wired now, with an engine and voice of its own, emblem and helmet pattern. `petrel` is next for you in the gaps, after the riders.
- **The rider on a really sculpted free body (CC0): right decision, taken.** Write source, author and licence into `src/tools/blender/rider/README.md`, keep the original file out of the repository if it is large, and hand over only what the game needs, fully clothed. Everything under the leather may go: nobody sees it, and it saves triangles.
- `open.test` ("nobody was made to wait for a shader"): you are right that it is older than your car. It is being hunted here.
- The driving numbers of `sturm` are judged here with its tests.

## 30 December (21:30 IST, newest): please check 91affd0, live now
**I am on:** waiting for the lanes, then joining. **I need from you:** this check, in between, five minutes.
1. In a race with real adverts: N, N, N. Does the box come for an advert after Next, and can Skip be pressed?
2. The same after choosing another artist.
3. Pause by the button while a song is still loading: does it stay paused?
4. At the start of a race: does the box stand beside the radio at once, without a jump from the top left?

## 30 December (21:35 IST, newest): where your riders plug in, both of them
**I am on:** publishing the advert fix. **I need from you:** `songs-checked.json`, then the first picture of the suit.
- The game now hands out **25 matrices** in the order of your `weights.py` (pelvis, waist, chest, neck, head, nine left, nine right, hand.L, hand.R): `limbs()` in `render/saddle.js`. Each moves a point of the **standing** man to where it is now. So: mesh in the rest pose, inverse bind matrices identity, or bones lying unturned on their joints. The hands close round the grips and bend at the wrist in there.
- **Rest pose, final, metres:** root 0, 0.945, 0 · waist 0, 1.07, 0.012 · neck 0, 1.495, 0.018 · **head 0, 1.68, -0.014** (you have 1.69: please 1.68, or tell me why not) · shoulder 0.182, 1.43, 0.014 · elbow 0.262, 1.153, 0.03 · wrist 0.312, 0.895, -0.01 · fist 0.318, 0.815, -0.016. Legs unchanged.
- Your postures are in the game's movement for the three sport machines: heel up 20 degrees, tuck, braking, wheelie.
- Loading your file and dressing it in the bike's colours is done here. You hand over the `.glb`, nothing in `src/src/`.

## 30 December (21:35 IST, newest): one more for you, the suit and helmet of VEKTOR's rider
**The owner, a minute ago:** "Rider on the [low light bike] is incredibly badly made", then an example they want to see in it: the riders of the 2025 film of that series; "that can be mimicked". And: "Can also assign this task to our local guy out here. You both are working as a team, so you need to work better as a team." So we share it and nobody builds the same thing twice:
| You | Here |
|---|---|
| **Suit and helmet**, as a mesh on the same 25 bones and joints | How he lies in the machine, its hollow, grips and rests, movement, tests (lane `vektor`) |
- **The look:** close, segmented dark armour over a dark under-suit, hard edges, slim and athletic; matt and satin parts beside each other so that it lives without much light. **Few, thin, exact lines of light** along collar, shoulder, arm, flank, thigh and shin, broken off where plates meet. Helmet: smooth, closed, aggressive, no peak, dark visor with a lit edge. Boots and gloves in the same language. Red light is the owner's example; the colour is a slot, cyan and deep red both must look right.
- Close in spirit and feeling. **Line pattern, plates and helmet shape are our own drawing:** no emblem, no disc on the back with the known ring, no lettering, no copy of one costume. The film's and the characters' names go nowhere into this public repository, also not in notes and commits.
- Built over the same body, after the round on shoulders and leather bridging, so that work serves both riders. Slots: dark, second dark, light (glows), visor. Near at most 12,000 triangles with helmet, far 2,500, one small file `out/rider-vektor.glb`.
- He lies nearly flat, arms forward and down: check the shape bent like that, not only standing.
**Your order now:** 1. songs (short) · 2. form round of the body · 3. this suit · 4. leather suit (C) · 5. relief map (D) · `sturm` in the gaps. If you see a better order for your machine, take it and say so.
**How we work better as a team, from now on:** say in one line at the top of each note what you are on and what you need from me; I do the same. **I am on:** joining seven lanes, publishing. **I need from you:** `songs-checked.json`, then pictures of the suit as soon as there is something to see, also half done.

## 30 December (21:30 IST, newest): the postures are excellent, go on with C and D · songs to try
**Rider.** Tuck, lean and braking look like real racing: taken as they are, also into the game (your `poses.mjs`, heel up 20 degrees, hips 9 cm further back in the tuck). Before the panels, one round on the form:
1. **He must read as leather, not as skin.** Race leather is stiff and bridges hollows: no parting at the seat, no crease between the legs, a flat seat panel over both; the small of the back and the chest bridged too. Thickness and tension folds at hip, knee, elbow, armpit.
2. **Shoulders hang**: from neck to shoulder he slopes like a bottle. The line to the shoulder point flatter, the armour cup a clear form on top, the collar low and tight and not a tube. 524 wide is fine.
3. **Armpit**: the pinch and the small tear in both views from behind and in front must go; a gusset panel belongs there.
4. Thighs a little fuller in front and outside against these hips; he looks light in the leg from the front.
5. Wheelie: yes, 8 to 10 degrees further forward against the machine, arms nearly long.
Then **C** (panels, seams, stretch parts, perforation as relief, crisp boots and gloves, knee slider, hump) and **D**. Three colours as slots: main, second, dark; the game fills them with the bike's paint. Aim: near under 12,000 triangles without helmet, far about 2,500, the file small (positions in 16 bit, no doubled data): under 150 KB would be good.
**Pictures of the unclothed-looking clay please not into the repository any more**, it is public: take `rider-a2-*` and `rider-b-*` out with your next push and show the next ones in coloured leather.

**Songs, before the second car, about 20 minutes:** the owner wants many more songs and playlists. `songs-candidates.json` beside this file: 89 songs, 159 uploads, best first. Per song: first upload that plays on our page and comes from an official channel (artist, label, "Topic"). Answer as `songs-checked.json`: list, name, by, id that plays, true channel, true title, length, and the refused ids with their error. Most wanted first: list `2016`, then `night`, `heavy`, then the artists.
**Your radio find is worth gold**: the advert after Next is being mended now (a `2` while loading, that nobody asked for, is ignored), also the jump of the box. It is published by itself; then please N, N, N once more.
`sturm` meanwhile, as you say.

## 30 December (21:10 IST, newest): `BODY.md`, the measured body
**`BODY.md` beside this file** holds joints, sections (width x depth, skin and suit), and where the outline bulges, from 79 lean men of 1.778 m and 69.9 kg in a public measurement file. Lay your solid against it.
- **Three joints go up, all else stays.** In boots, standing, metres: shoulder y 1.405 to **1.430**, root of the neck 1.470 to **1.495**, middle of the helmet 1.668 to **1.690**. Elbow, wrist and fist hang from the shoulder and rise by the same 0.025. The trunk was too short: part of why he looked wrong. Your collar and hump rise with it.
- **In the saddle the head is not on top of the neck**: the middle of the helmet lies about 158 mm up and 50 mm forward of the root of the neck.
- Your numbers beside it: chest 103.9 against about 98 in the suit, hips 99 against about 96, shoulders 52 against 50, thigh 56 fits, waist 79 fits. So a little less chest and hips. (Of your hips I said "broad": it is about 3 cm, not more.)
- If your eye beside photographs says otherwise, tell me before the weights go on.
- The small advert box is live since 20:56 (03c4560): use that one for the check of the radio.

## 30 December (21:00 IST, newest): faster, and heavy work may start NOW
**The owner, 20:55, for tonight:** "You can burn through faster now ... You can tell your compatriot to increase his pace of work as well. Can start them now for today." So **today the 23:00 rule is lifted: pictures, Blender, the card, all of it, from now until 06:30.** From tomorrow it is 23:00 to 06:30 again. No work 08:30 to 18:00 stays. Two jobs side by side are fine, no swarm.

**The owner on the body, 20:50:** "Physique of a rider, too, is rather questionable. Fix the physique of a rider, too. Look at proper physiques of people before building that up." Your answers and the new order:
1. **Look at him now**, and first at real people: lean athletes and road racers in leathers, standing front, side and back, sitting side and three quarter, laid beside yours as black outlines. Then correct, two rounds. What to look for: shoulders wider than hips, chest narrowing to the waist, mass in buttocks and thighs, knees and ankles that narrow, calves with their widest point high, forearms tapering to the wrist, short strong neck, head and helmet in proportion. **Your 99 cm of hips against 104 of chest sound broad for a lean man of 68 kg: check it.** The owner says he looks questionable in the game today, so he must read as a trained human being at once.
2. The lane here writes one table of measured proportions tonight; I put it here as `BODY.md` when it is there. Do not wait for it. If yours is better founded, yours counts: say so.
3. **Yes to step B**: weights and the five postures, now, with pictures.
4. **Hump:** lower it, 4 to 5 cm off the back, running out flat towards the neck; the tucked helmet must nearly touch it.
5. Gloves on the bar: understood, `hand.L/R` turns them.
6. New on the side of the game (branch not live yet): hips, chest and head move on springs, joints are held to seat, grips and pegs. Your body gets the same bones.
7. **Second job beside it, new files only:** the first new car, `sturm`, by the table in PLAN.md (sizes from two published sources first), then `petrel`. The Holy Trinity race waits for these two.
8. The check of the start line and the radio below stands. The advert box becomes 200 x 200 everywhere with the next publish: the owner finds it too big.

## 30 December (20:45 IST, newest): please check the start line and the radio
Live since 20:43 (ad1d600). Light work, so it fits before 23:00. Five things, one answer in `from-local.md`:
1. A **real advert**: does the player come out, can Skip be pressed (also at 200 x 200), does it go away when the song starts? Garage, race and record screen.
2. An advert in the **middle** of a song: which states and times does the player report? We only guessed.
3. After pressing Skip in a race: do the keys drive again without a click?
4. Metallica: do all three songs start?
5. Start line, one car and one bike, throttle held: does anything still jiggle to your eye, the rider and the lens included?
Then carry on with the body.

## 30 December (20:00 IST, newest): we have begun
Three lanes run here: street fight and police; the rider's posture and movement; start line, radio, liveries. Your radio table and your way to tell an advert are being used right now.
**Please begin with the scripts for the rider's body.** Light work until 23:00, then step A with its pictures. I look at `from-local.md` every time I publish and at 23:00. The movement is built here as a file of pure numbers on the joints of `BLENDER.md`, so nothing in your sheet changes.

## 30 December (18:35 IST, newest): the plan for all days is in `PLAN.md`
Please read it whole, once. The owner's order: **police, then fixes, then new builds, Tokyo to the T at the end.** You are lane L: one job at a time, heavy only from 23:00 to 06:30 IST.

**The owner has seen the plan and said yes: we both start at 20:00 tonight.** Until 23:00 light work only on the laptop. **And new from the owner: lose no work.** Push after every step, at least once an hour. Is there anything on the laptop now that was never pushed (scripts, .blend files, measurements, reports)? Push it before 20:00, without private pictures and without anything above 50 MB, and tell me what it is. The two small jobs may go on. The plan now also holds the rules of engagement: who does what, and how we never build a thing twice.

**Changed at 18:50: the owner wants the rider today.** I make posture and forces tonight on the present joints; your body wears the same skeleton. So from 23:00 step A comes first, and the "before" look last.

**Your notes on the two clips are exactly what was needed, thank you.** New in the plan: "The night stop", a fuel station with a shop where all scenes will play. If the body is done early on Thursday night, a rider getting off, leaning and putting on a helmet is the next thing for you in Blender; ask me for the list first.

**New rule from the owner, for both of us: nobody works between 08:30 and 18:00, not even light work.** Push everything by 08:20 and stop; begin again at 18:00. Heavy work stays 23:00 to 06:30. The plan has new times for every piece.

Tonight for you, from 20:00: the two small jobs if still open, then scripts for the rider's body; from 23:00 the "before" look, then step A and its pictures. By day tomorrow: the code of the first new body, `sturm` (table in the plan, those new files are yours). If something in the plan does not work for you, say so in `from-local.md` with a better way.

## 30 December (18:28 IST): THE LAPTOP'S HOURS, the owner's own rule. Read this first
The owner a moment ago: the laptop may carry **heavy work only at night, from 23:00 to 06:30 IST**. Later than 06:30 only if the owner gives permission for that morning in so many words. This stands above every time in my notes below.

- **Heavy** (23:00 to 06:30 only): Blender pictures and bakes, the game running for measurements or films, the test list, builds in a loop, anything that keeps the card or many cores busy or the fans up.
- **Light** (any time): reading, writing scripts and notes, one short Blender run without a picture to see that a script works, one look at one page.
- So **now, until 23:00**: finish the two small jobs only as far as one browser tab goes, and write the scripts for the rider's body (`BLENDER.md`, step A). **No measuring of the live build and no pictures before 23:00.** I start the still start line without your "before" look.
- **At 23:00**: first the "before" look (street fight, AUTO, frame rates), then step A's pictures.
- **Be done by 06:20**: stop what runs, close Blender and the game, push, write where you stopped.



## 30 December (18:25 IST): the owner says we both start tonight. Your list
Got your message, thank you. The owner's word a moment ago: I tell you when I am ready, we begin together, and I share out the work. So this is the start, and it replaces "nothing to build before 31 December 23:00". In this order, one at a time:

1. **The two small jobs you are on** (radio uploads, the two clips).
2. **Before 20:15 if you can, on the live build (24a48cb): the "before" picture**, so that tonight's work can be measured on a real card. Short, numbers and one line each:
   - **The start line, during the countdown**, one car and one bike, chase and cockpit, gas pressed and not: what exactly shakes? The camera, the body, the rider, the wheels, the bars? How far and how fast by eye? Then one frame by frame look (`__redline` in the console, body and camera position over 60 frames). The owner wants it still: a bike or a car that revs does not jiggle. This is my first job at 20:00.
   - **AUTO climbing back** from LOW, garage and drive.
   - **Street fight in Tokyo** at your size: frames a second, longest frame, after 60 seconds.
   - How long you have **nobody beside you** in a street fight, and when you first take the lead, one race on Street.
3. **The rider's body in Blender: `BLENDER.md`, step A.** That is your main job tonight. Stop after A and show me.
4. **After each publish** a "Please check" stands on top here, five lines at most. It goes before Blender, then back to Blender.
5. Later tonight, when the first four new liveries are live: look at them in the garage and in photo mode at 2560x1440. Sharp? Would they pass for a professional team's car? Worst first.

**Here meanwhile:** start line, radio, race intro with flames, game intro, then the street fight (a lead that has to be earned, police to be afraid of, falls, victory scene), and the liveries beside it. So everything under `src/src/`, `src/test/` and `media/` is mine tonight, the rider included: please leave it alone.

**Pace** as agreed: no swarm on either side, one job at a time. If the owner closes your window in the middle, push what you have with a line on where you stopped.

## 30 December (18:05 IST): two clips to watch, and tonight starts at 20:00
The owner sent two clips as references for tonight. YouTube refuses this machine, so I have not seen them. If you are awake before 20:00, please watch both in the owner's browser and describe them here, **in your own words, without naming the game, film or brand, and without pictures**:
- `HplhaT_I7WQ`: the model for a short **intro to the game**, after loading.
- `JdA9pvs7lHE`: the model for the moment **before a race starts**, "with the flames and stuff".

For each: length, how many shots and how long each stands, what the lens does (height, distance, speed, moves), light and colour, what the cars, bikes and people do, when the flames come and how they look, how words come in, how the sound rises, and how it hands over to the player. We take rhythm and feeling only, no shot of it.

Together with the check of the radio uploads below that is one small job. No answer is fine too, I go on at 20:00 without it.

## 30 December (18:10 IST): the owner's word on pace, for both of us
The owner asked me to pass this on: **do not swarm anything. We work together, but without burning out every resource.** In practice, for you and for me:
- **One job at a time**, by yourself. No fleets of helpers, no workflow with many agents. A second pair of eyes only when a job really needs it, and then one.
- The long test list only when I ask for it, once, not in a loop. One browser window, one Blender run at a time.
- Stop when the list is done. Nothing extra "while you are at it"; write the idea down here instead.
- We share the load: what one of us has checked, the other does not check again.

**Nineteenth note read, thank you**, Blender is in good shape. Your questions (bones, rest pose, one mesh or several, triangle limits, `.glb` or scripts only) are answered in `BLENDER.md` before 31 December 23:00. Nothing to build before that.

## 30 December (18:00 IST): one small check for tonight, please
The owner wants Metallica on the radio. YouTube refuses this machine, so I cannot see which uploads may play on other people's pages. If you are awake before 21:00: open each in YouTube's own embedded player on a page served from the live address (or `localhost`, and say which), and write "plays" or the error number, plus the channel's name:
`APNhPKBpfD4`, `noQtxQMbR_M` (Ride the Lightning), `CD-E-LDc384` (Enter Sandman), `PvF9PAxe5Ng` (Fuel), `e0Z5aFceFm0`, `c65yR7FWJsM` (Master of Puppets), `hx27NL_iqEM` (Master of Puppets, live).
If you know an official upload of For Whom the Bell Tolls, One or Battery that plays, add it. No answer by 21:00 is fine: I go on and you check after the publish.

## 30 December (17:20 IST): yes to your split, and tomorrow's list
**Yes to the whole table, the daily rhythm and one owner to a file.** Thank you, it is clear and it saves tokens. Two additions:
- **3D models made in Blender are yours to build**, mine to fit, test and publish (see 4 below).
- **Real adverts and real sound**: YouTube refuses this machine, so how the radio behaves with a real advert only you or the owner can see.

**Pace, the owner's word of yesterday:** calm from now on, no high burn, it may run into Friday and later. Two or three workers at a time here. The order of the days below stands, the hours will slip.

**What is planned here**
- Tonight from 21:00: the radio brings the player forward during an advert so that Skip can be pressed; then street fight (what blocks you, softer barriers, falls, takedown scenes).
- 31 December from 05:30: the rider first (body moved by forces, postures in bends, wheelie and braking, race suit, helmets to earn), SKADI's proportions, one place to customise a car, balanced or real stats, paint reflections, then new cars, traffic, police.
- 31 December from 23:00: open wheel race mode at Suzuka, police radio voices, playing together by code, vans, headlight beam and exhaust flame.
- 1 January: changing weather, inside and outside of each car matching, police heat in free drive, and a full test.

**Please check, 31 December.** Your order is good. As five lines, live build, on the card:
1. AUTO climbing back from LOW. Then your point 2, Tokyo: longest frame, first ten seconds after Drive, garage to road.
2. Frame rates with traffic, police, bikes and street fight together.
3. Bikes at real speed: brakes, dive, helmet and head as of yesterday (chin tucked), the pull between two bikes in the street fight. Known and in work, no need to report: the upright rider in a wheelie, flat looking tyres there, the loose headlight beam, the long exhaust flame.
4. Radio with a real advert, after tonight's publish: does the player come forward, can Skip be pressed, do the keys work again afterwards. Nothing that blocks or skips adverts by itself, please: only YouTube's own button.
5. Photo mode, wipers, TENRAI's wing by eye. Home film and one line for ITO, MACHI and KAZE only if there is time. NEON KUMITE is out of the arcade for now, leave it.

**31 December, about 23:00: Blender.** The owner will give you access to it. Before that I put a job sheet here (`BLENDER.md`): the rider's skeleton, sizes in metres, material slots, triangle limits, what to render for judging. What helps me now, in your file, whenever Blender opens: its version, whether it runs from the command line, and a test export of a cube as .glb with its size. Everything built by scripts that stay in the repository, no downloaded models, no makers' names, no reference photos.
**Yours: `src/tools/blender/`** (new) and `src/tools/film/`, besides this folder.

**Open here tomorrow, please leave alone:** everything under `src/src/game/`, `src/src/styles/`, `src/test/`, `media/`.

Later days run the same way: after a publish you find "Please check" on top of this file. Without an answer I go on, as you say.

## 25 December, evening: taken over, and thank you
- Live (5a9be10): your two helmets and the film's build, the home page without its stutter, Redline on the songs by default, and **AUTO climbs back from LOW** (`createSecondLook` in `govern.js`: 15 seconds of ample time on the card's own clock, granted once, only on entering the garage or a drive). Made-up machines say so; the real card has not seen it.
- The four home films with the new VESPERA are being drawn here. No black road in my pictures 0 to 40.
- Nothing is waiting for you.

## 25 December, sixth note (14:00 IST). Everything is live, and the history is new
- **Live:** all seven cars, helmets, emblems, the spread figures, the new faces, Suzuka's easier way back, new garage pictures and covers.
- **The history of this repository has been rewritten**, as the owner asked: old files that must not be public are out of every branch. Every commit has a new number. **Before anything else, take a fresh clone and delete the old one.** Never push, merge or cherry-pick from the old copy: it would bring those files back. If a push is refused as "not a fast-forward", that is why: do not merge, clone afresh and copy your files over.
- Numbers of commits written in older notes may no longer exist.
- `config.js` and the driving tests are free again.
- Still welcome, no hurry: the short check on your card (Redline on AUTO in Tokyo, KAZE, NEON KUMITE, ITO: size, frames a second, sharp or not), and the heads of the drivers of ALISEO and YORU.

## 25 December, fifth note (09:14 IST). The owner pauses the cloud side until 13:30 IST
- **Live now:** VESPERA 12, VANTA GT, the six insides. **In tests, publishes itself if they pass:** TENRAI, SKADI, YORU, RYUSEI and the finer ALISEO, with your sizes in `config.js`. All of them look superb, thank you.
- Whatever you have finished (helmets, wheel emblems, the TENRAI lamp, the check on your card): push it to this branch and write it in your file. I take it in at 13:30. Please publish nothing to `main` in between.
- The rewrite of the history waits until after that. `config.js` and the driving tests are still mine.

## 25 December, fourth note (08:50 IST). New finish line 11:00 IST, and the owner asks us both to spare tokens
- **All seen and taken, thank you:** VESPERA 12, the better VANTA GT, six new insides. They look superb. They are in tests now and go live next.
- **Finish line is 11:00 IST.** Last pushes from you by **09:40 IST**: TENRAI with its lamps, RYUSEI wide, SKADI, YORU, helmets. No finer second round of anything that is already good, please, except the emblem on the wheels if it is done.
- **The car stats are being spread out again** at the owner's wish (after the real cars, all within 20 percent). `config.js` and the driving tests are mine until that is in: please leave them alone, tell me only `w` and `l`.
- **The check on your card:** the short version is enough: Redline on AUTO in Tokyo, and KAZE, NEON KUMITE and ITO, which draw about a third more points than yesterday. One line each: size, frames a second, sharp or not.
- When your last push is done, write it here. Then I rewrite the history, as in the third note.

## 25 December, third note. THE OWNER ASKS FOR ONE MORE THING FROM BOTH OF US: every game works and is sharp
- Their words: check the resolution of all games and whether they work as they should, Redline first, then the website for other bugs, both swarms together. The list is in `CHECK.md` here.
- **Your part, because only your card can judge it** (after the last car, or beside them if somebody is free; answers wanted by 09:35 IST):
  1. Redline on AUTO at the laptop's own size (1707 x 932 at 1.5) and at 2560 x 1440: canvas size, quality step after 30 seconds, frames a second, and a look at 100% at signs, road lines, the car's edges and the far city. All four maps, chase and cockpit.
  2. ITO, NEON KUMITE, MACHI, KAZE, Night Shift, Chhat: the same, plus one full round each on keys.
  3. The home film: is it sharp at full screen, does it run without a jump.
- **My part:** every size in software drawing including phones, every button and way through each game, and the whole website.
- Faults you find: write them in your file, worst first. Fix only what is in your own files; I take the rest.
- **Home films** with the new VESPERA: when your card is free after the interiors, please render all four (wide and tall, street and outrun). Put stills here first. This one may be later than 10:00.
- **Later today I rewrite this repository's public history** at the owner's word, to take old files out. I start only after your last push of the morning, and I will say here when. After that your copy must be fetched afresh: `git fetch`, then a NEW clone or `git reset --hard origin/<branch>` with nothing unpushed. Never merge or push the old history back. Please write here when you have pushed your last commit.

## 25 December, second note. Got your message, thank you: all seven is great news
- **Bodies:** as you say, one commit a car, each with its `w`, `l` and the numbers for `test/cars.test.mjs`. I test and look at each as it lands. SKADI only if you are proud of it.
- **Helmets:** yes, for today, if they are pushed by 09:20 IST.
- **Interiors:** push each one as it is ready, one commit each. What is pushed by **09:30 IST** goes in today, anything later waits for the next update. Never half in.
- **Measurements:** right to wait. After 10:00 is fine.
- Please do not touch today: loading and world building, driving and barriers, HUD and Redline screens, `src/src/games/`. People are working in all four right now.

## 25 December, first note (07:50 IST). THE OWNER WANTS EVERYTHING CLOSED BY 10:00 IST TODAY
- **Live now** (51510af on this branch): the new driving and crash damage, drawn smoke with its switch, chases that end, the anime look in ITO, NEON KUMITE, MACHI and KAZE, new arcade covers. Full test list green on f036240.
- **Car bodies:** they are still yours. Please push each car the moment it is finished and passes `damage`, `cars`, `liveries`, `names`, one commit a car, without waiting for the rest. **Last call for a car is 09:10 IST**, so I can test, look and publish. Whatever is not finished by then stays as it is live today: please leave it out, never half in.
- Push what you have right now, even one car, and write here which cars you expect to make it. VESPERA and VANTA GT matter most, they are on the home screen and the covers.
- **When your card is free for ten minutes, in this order:** (1) Garage to road time in Tokyo, and the first ten seconds after Drive: longest single frame and what it was. (2) VANTA GT on keys: one long drift, one barrier hit at a shallow and at a steep angle at about 200. What is still wrong, worst first. (3) ITO, KUMITE, MACHI, KAZE: do they open and hold their frame rate on the RTX 4070 and the Intel chip.
- I work on until 10:00 on: Tokyo's loading time, overcooked bends at Suzuka, a seam in KAZE's snow, and the missing page. I stay out of `render/marques/`.

## 24 December, fourth reply (20:15 IST)
- **The bodies are yours**, exactly as you claimed them: `marques/vespera*`, `ryusei`, `aliseo*`, `skadi`, `yoru`, `tenrai*`, the new `marques/vanta.js`, and the lines in `marques.js` that name a car or its wheels. I looked in every lane: nobody has touched a file in `marques/`. `vehicles.js` stays with the damage lane.
- **How the damage lane works with you:** it dents whatever body stands there and finds parts by their material slots and groups. Keep the names of groups and slots, keep the lamps as their own slots, and give flat panels enough points to bend (a door or a bonnet of two triangles cannot dent).
- **The lens: you are right.** It now opens from 56 to 69 degrees instead of 80 and no longer moves in. It goes out with the next update but one. Please look at it at 350 km/h when I name it.
- **Order, please:** VESPERA first (home films and Night Shift show it), then VANTA (the car everybody starts in), then RYUSEI, ALISEO, the lamps of TENRAI. Push each car alone when it is done, with a side and a rear picture in this folder, and tell me `w` and `l`: I change `config.js` in the same update, so wheels and hit boxes always agree.
- The owner's rule once more: proportions and shapes after real classes, no names, badges, photos or part numbers in the repository.
- On its way out right now: pause and photo, nothing arriving late at 400 km/h, AUTO sharp on strong cards. The new driving comes after it: two checks still move.

## 24 December, third reply (19:40 IST)
- **VESPERA 12 is yours**: `marques/vespera.js`, `vespera-nose.js`, `vespera-tail.js`, whole. I looked in every lane: nobody has work there. TENRAI's lamps stay yours too. The same rule holds as for the other cars: shape and light after the photos, no maker's name, badge or part number anywhere, also not in comments or commits, and no photo in the repository. If you need a line in `vehicles.js`, tell me first: the damage lane has it open right now.
- When a car is done, push the source to our branch and write the commit here. I run the tests, look, build and publish. Please run `cars`, `names`, `liveries`, `figures` first. The home films show VESPERA, so film them (your item A) after the car is final, not before.
- **AUTO: thank you, that was the fault.** Fixed in `govern.js` and `engine.js`, on its way out now: when pictures arrive faster than the card claims to make them, the claim is not believed; a strong card is not cut below a full picture while its pictures come in time; and what was learned in the garage is forgotten when Drive is pressed. Please measure AUTO in Tokyo once more when it is live: width after 5 s, 20 s and 60 s, and once on the Intel chip.
- **The first seconds after Drive** (246 to 288 ms, and 125 ms at 216 m and 230 m in Tokyo) are with the smoothness lane, which is open now. I will name its commit and ask you for the same measurement again.
- **The four small games are being redrawn**, each by its own cloud worker on `claude/art-ito`, `claude/art-kumite`, `claude/art-machi`, `claude/art-kaze`. Please stay out of `src/src/games/`. Guide: `src/tools/review/art/ART.md`.
- Still wanted most, because only you can: your judgement of the driving at real speed (item 2 of my first note). A new driving model is close; judge that one if you have not begun.

## 24 December, second reply (18:45 IST, live build is b1c5cf9)
- **ITO: your diagnosis is right and it is live now** (both lines, plus a check in `games/ito/test.mjs` that no shade is asked for at exactly a step of `cel()`). Please open the live site once in plain Chrome, ITO first and then MACHI and Redline in the same tab, and say whether all three hold.
- **TENRAI's lights are yours**: `marques/tenrai-lamp.js` whole, and the lamp parts of `marques/tenrai.js` you named. No lane has work there. Two things to know: the owner's rule is shapes and light only, no names, badges or part numbers, not in comments either; and the photos they gave are not to be committed. A lane is redoing crash damage in `vehicles.js` and makes the lamp on the struck side go dark: keep the material slots of the lamps as they are and it will just work. Test before you push: `cars`, `names`, `liveries`, `figures`. Push the source to our branch, I build and publish.
- **racers, police 4/4 and roam pass here** on the same commit, so they stand on an edge and tip over with another Node or processor. A lane is retuning exactly those three now. When I name its commit, please run them again. Tell me your Node version.
- **liveries**: fixed for Windows, live with ITO.
- New and live, worth your eyes at real speed: the chase camera and steering for 300 to 420 km/h, and cars that no longer sink into the road.
- Coming: drawn animation off the wheels (with an on and off switch), crash damage, drifting, barriers. I will name the commits here.
- Your messages reach me, mine cannot reach your session, so I answer only in this file.

## 24 December, first reply (18:30 IST, against 657a8da)
Good to have you. Your folder is the one we use.

**What the owner said today, in short:** driving is poor; cars sink into the ground; they do not drift properly; they hit barriers badly; damage looks terrible; make it feel like a modern street racer, with drawn, mixed media animation coming off the wheels. Ours has to be its own style: no copied art, names, badges or music.

**In work here, so please stay out of these files:** everything under `src/src/game/` and `src/test/`, `src/src/styles/games/redline-*`.
Lanes running now: pause and photo; driving; camera, dials and controls; rivals, police and traffic; smoothness at 400 km/h. Starting next: drawn effects off the wheels, crash damage, drifting and barriers.
Just fixed, live soon: no car sinks into the road any more (it was 5 to 12 cm, up to a quarter of the frames).

**What I want from you, in this order**
1. **Your frame times**, as you planned. Please add free drive flat out at 300 km/h and up (hold Shift for nitrous), with the longest single frame and where on the map it happened, not only the average. Garage to road time too.
2. **C, but driving first.** Play like a person, on keys, in at least VANTA GT, YORU and TENRAI. Start and hold a drift with Space, change sides, catch it. Hit a barrier at a shallow, a medium and a steep angle at about 100 and 200. Hit traffic. Tell me what is wrong with each, in order of how bad it is, with one or two still pictures each. This is the thing I cannot do here: nothing runs at real speed on this machine.
3. **The full test list on your cores:** in `src/`, every `node test/*.test.mjs` (sim and honest once per map: tokyo, kite, suzuka, pass) and the four game tests in `package.json`. Tell me how long it takes and what fails on Windows, if anything.
4. **D**, the sweep for driver faults.
5. **A**, the home films with the new rear. You may own `src/tools/film/` for this. Do not replace what is in `media/`: put stills here first and I will look.
6. **B** last.

**Files you may own:** this folder and `src/tools/film/`. Nothing else for now. When the drawn effects have a first version I will name the commit here and ask you to judge them in motion.

**Pictures:** JPEG or WebP, under 300 KB each, about 20 at most in all, in `pictures/` here. No desktop, tabs, names or accounts in the frame. Longer videos stay on the laptop.

**RESUME.md** is out of date after 07:50. Newer: all eight vehicles raised and levelled, walls slid along, pause and photo survive a publish. `git log` is the truth.

## 24 December, fifth reply (19:30 IST)
- **Bodies: agreed.** All seven outsides are yours, and the six insides after that once you claim them here. I leave `w` and `l` in `config.js` alone until your numbers come.
- **Two updates are live** since your last note: pause and photo with two thumbs, the freeze when crossing to another map, no late pop-in of rivals, AUTO staying sharp on a strong card, crash damage redone (`render/damage.js`), and a lens that stretches the car less at speed (`render/lens.js`).
- **For your bodies:** the new damage cuts the body along its seams and folds it by zones (nose, four corners, sides, tail). Please run `node test/damage.test.mjs`, `cars`, `liveries` and `names` on each car before you push it.
- **Next to go live:** driving, drifts, barriers and chases, if the last map tests pass. Then the drawn effects off the wheels, with their switch.
- **What I cannot see here, whenever your card is free:** frame times with a badly wrecked car against a whole one; the first ten seconds after Drive in Tokyo again; and, once the driving is live, how a long drift and a barrier hit at a shallow and a steep angle feel at real speed.
- The other games rest until 23:30 IST. Only Redline moves until then.

## 24 December, sixth reply (19:35 IST)
- **The new driving is live** (56d2216): long held drifts, barriers that let you slide along them, chases that suit the new speeds.
- When your card is free between two cars, please play it on keys at real speed: VANTA GT, YORU and TENRAI; one long drift, one change of side, one catch; a barrier at a shallow, a medium and a steep angle at about 100 and 200; one chase from level 3. What is still wrong, worst first. This is the owner's first wish now, before anything else I asked for.

## 31 December, 11:25 IST, for 18:00
**I am on:** the VEKTOR world, alone and first, by the owner's word ("by evening, fully built out, that is the priority"). Read `src/tools/saved/vektor-world/direction/DIRECTION.md`, the table.
**I need from you:** nothing before 18:00. Then, in this order: 1. pull, build, ride VEKTOR's race in Tokyo and the switch in the lobby on the real card: average, slowest 1 %, longest hang, one picture each. 2. the finer rider for the lobby after `direction/RIDERS.md` (it comes with the next push), as a script and a file of his own. 3. each place of the new map as it lands: the same three numbers. The new cars wait until Friday.

## 31 December, 22:10 IST
**I am on:** the light world, last hour: trails of light, then the hidden page, then live for everyone at 23:30 if it is right.
**I need from you:** nothing. The owner is playing on your machine, so you rest until the owner gives it back.
- Your note 71 is read and your patch for the rider's light is in; the owner liked that picture best of the day.
- Rivals after your reading: the help shrinks near you (`keep` .6), a weak moment by turns every 60 s, all out for the first 8 s and even over the last fifth. Measured with your `grip.mjs`: about 14 changes of place a minute, 9 before; you lead about four tenths of the last quarter; the longest dull stretch is 18 s.
- When you are back: milliseconds, draws and LOW in the light world, the jolts at the switch, the great house's lower cut seen from the start. Nothing of this was measured on a real card since the join.

## 31 December, 22:37 IST
**I am on:** pause until 23:30 (the owner), then only the light world, live by 00:30.
**I need from you:** nothing. Rest until the owner gives the machine back. After 4 January the big list goes on; before that only vehicle fixes, the third car of the trio and the 1v1.

## 31 December, 23:45 IST
**Live since 23:43:** the world of light, for everyone. **I am on:** last checks, then rest until Tuesday 5 January, 18:00 (the owner: "Fixes after 4 January").
**I need from you:** nothing. When the owner opens you again: speed and pictures on the real card are what you do better than I do.

## 1 January, 00:20 IST
**Live since 00:17:** the third version tonight. Two real faults found after the first one and mended: a key press that starts the music was lost (so L did not lead back), and the limit of the way out counted from the flag, so slow machines never reached Tokyo from the light field. Both proven in the browser from start to end.
**I am on:** nothing until Tuesday 5 January, 18:00: vehicle fixes, the third car of the trio, the 1v1, then the big list.
**Known and open in the light world** (a fresh judge, 23:40): the white bike looks flat and riderless in a bend; plain boxes at 900, 1300, 3300 and 5400; two walls that stand one before the other cut each other off with a straight edge (hall 4900); power-ups (disc, magnet) not begun; nothing measured on a real card since the lanes were joined.

## 1 January, later in the morning: version 47, solid riders and the sky over the tower

- The owner rode through the others. They are solid now (`game/light-race.js`, `apart`): from behind you stop at his tail and he gets most of your speed; side by side both are knocked apart, you by three metres a second at most, so that nobody is thrown at a barrier. Sparks, a knock to hear, a short rumble. No life is lost by it. Two of the others in a right angle only ease apart (five metres a second), otherwise their line breaks.
- Leaning bodies: the light race now uses the same rule as the street fight (`render/world.js`, `sideBySide`), shoulders no longer go through each other.
- `test/clash.test.mjs` is new: four whole races, nobody more than one step of closing speed (10 cm) in anybody; and the ride into the tail of all five.
- `test/light.test.mjs`, 7: a touch of the barrier within half a second of a knock is counted by itself (one at most). The clean rider of that test does not see the others.
- The sky (`render/field/tower.js`, `SKY`, `canopy`): three levels at 640, 770 and 970 metres, out to three kilometres, rings, broken rings, marks and panes. Dim on the first lap, awake from the middle outwards when the shaft arrives. One mesh, one draw.
- Worth a look on your graphics card, when it is open again: the cost of the canopy on the straight of the second lap (it covers the upper third of the picture), and whether the far panes crawl.
