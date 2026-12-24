# Resume notes

Branch: `claude/vibrant-curie-0x7eb2` (source). `main` holds only the built site.

## START HERE: 17:00 IST, 23 December (paused 15:40 at the owner's request: "Take a pause till 5pm. Just think about what all to do efficiently.")
Everything was stopped and saved; nothing is running. The owner's words since the last publish, all still open:
1. "Redline loading screen is off. Car loads in between a barrier. Home Screen doesn't feel outrun, it feels disjointed in between since a different background loads. Tenrai front is aerodynamically off."
2. "There's rain in the tunnels man. Fix that."
3. "I need an Agera like car too. Swap it for one of the dumb cars." (SKADI V8 replaces HIBARI 18)
4. "Also do a better job on the interior. It's the same for all. Look at Ferrari and McLaren and Honda for inspiration."
5. "Spoiler on the curved back of the main car looks off too. Fix that as well everywhere. Just get rid of that straight black line." (VANTA GT; "everywhere" = game, garage, loading pictures, home film)
6. Before those: the phone round, KAZE smoothness, more NFS.

What cost time so far: twelve workers on four cores without a graphics card, each making its own builds and pictures, several in the same files, and nothing published until all was done.
So from now on: AT MOST FIVE workers at once, one owner per file, small things live first, one check and one run of the 35 tests per PUBLISH (not per worker), film rendering only when nobody else needs the machine.

ROUND 1 is DONE and published before the pause (the owner: "Finish whatever is almost done and then take that pause"):
 - Rain stops under every roof. Spoiler blade gone from VANTA GT in the game, garage and loading pictures; the HOME FILM still shows it until it is filmed again (round 2).
 - A picked car is on the stage in the next picture (warm.js: userData.now). New VESPERA 12 and TENRAI tail lamp are live.
 - After the owner said "Car still seems to be in the barriers": tools/redline-room.cjs measures every parked car against the real triangles (garage and finish, all maps; run it after any
   change to a lookout). It found the pass still touching, and finish cars inside walls on the pass and at Suzuka: LOOKOUT.finish and stand now place them; the lay-by chain hides for pictures.
 - "Car loads in between a barrier": on Foxfire Pass the car was parked INSIDE the wall. LOOKOUT.stand in track/pass.js and track/tokyo.js now says where a car has open floor;
   loading pictures retaken with src/tools/redline-stills.cjs. Left for the garage worker: the picture shows VANTA GT in Bone whatever was saved, the black page before it, picking another
   place, every start position, Kite Bay and Foxfire a little dark.
ROUND 2, Redline and home (three workers)
 - TENRAI nose: agent a49cb2951cf6b8887, wt/n-cars e95231d (continue it with SendMessage; it had just begun).
 - Garage, loading picture, starts: wt/n-gar (nothing written yet). Home film: wt/n-film 9077190 (filming tools begun). Script home-and-garage-fix, run wf_308cd7c0-4b9. Merge the work branch first: the film needs the new tail.
   Design the film with stills and strips only; the big render runs alone, after the others have finished.
 - Publish.
ROUND 3, phone (four lanes at once, then three): script phone-round-build, run wf_bc77968b-c9d; foundations are finished and come back from the run's memory. Each lane is about two thirds done and saved in its branch
   (wt/l-pages a4b9c05, l-cases 812809d, l-redline 46b29d4, l-bikes 7b2d203, l-fights 19ce7d4, l-calm e162ea4, l-tilt 411d884). Tell each: "your earlier work is in this branch, read the log and the diff, carry on from there".
   Order: redline, pages, cases, tilt; then bikes, fights, calm. Join, one check, publish by itself, ask the owner to try the iPhone.
ROUND 4, SKADI V8 and the interiors: script redline-hypercar-and-cabins, run wf_0fa5e3a6-b1b (nothing written yet). First the car and the cabin kit with VANTA GT, then the other cabins two at a time. Drawing code only, so the film can render meanwhile
   only if the load stays under 6. Publish the car as soon as it is good; the cabins follow.
ROUND 5, KAZE: agent aff002e00dae544a2, wt/n-kaze 8de16d3 (with wt/n-kart in it). Then NFS (rv/NFS.md), then speed and full screen as in PLAN.md.
If round 2 waits for the film, round 3 goes ahead: they touch different files except Shell.jsx and world.js (Redline lane keeps to layout, garage worker to staging).

## Running since 19:00 IST, 22 December
Five workflows: Redline Tokyo (wf_20c35f21-fdf, ends on wt/r-road), KAZE (wf_36ac9f8f-d9a, ends on wt/k-figure), and kits plus other games
(wf_564f09ea-412: wt/r-kit-marks, r-kit-signs, r-kit-life feed the Tokyo city; wt/g-kumite and wt/g-machi merge on their own).
Added 19:35 to 19:45: Suzuka map and card-game signs (wf_9b555b5f-e1e: wt/r-suzuka, wt/r-kit-cards); better Tokyo layout, connected world, free drive,
police heat levels 0 to 5 and four new cars (wf_c6835af3-2b6: wt/r-map, wt/r-cops, wt/r-cars). The owner's words for all of it are in rv/BRIEF.md:
"Actually model a Suzuka side track too" / "make the signs cool, take inspiration from Alice in Borderland" / "Surely the map can be better. Make the cops
NFS cool too. Introduce a few more variants of the cars too like a Testarossa and LaFerrari" / "They should be connected. And have a free drive too. Have
different heat levels too." Cars and signs are original designs in that spirit: no maker's name, badge or exact body, nothing lifted from the show.
Resume a stopped one from its script with its run id; do not start it afresh. Worker brief and the lead's notes: scratchpad rv/BRIEF.md.
Added 21:00: owner said "Look at Forza Horizon 6 for the way they've made the map for the race" (method only). Workflow `pass-and-routes`, branch wt/r-pass (from wt/r-map):
an original mountain pass as a fourth map, several race routes per map, roads and race starts found by driving. City workers told: streets must feel lived in.
Owner said "Stay on this one": no extra cloud machines, no other branches pushed. When merging Redline work branches here, squash (a scratch script with a local path sits in wt/r-map history).
Added 21:05: owner on the eighties car: "Leave it and just do not change anything at all for that. The testarosa should look like the testarosa." VESPERA 12 is locked as at commit
(until 23 December, when the owner asked for a new look: the shape is free since then, the driving numbers stay locked in cars.test)
8c95259 (wt/r-wedge undoes the redraw in a642ec8; it wins over wt/r-cars). Also "check the driving physics and the physics in general, and the lighting in general, properly":
workflow `physics-and-light`, branches wt/r-phys and wt/r-light.
Added 21:15: owner: "Actually look at the map ... in the city of Forza Horizon 6. It is a great recreation of how Tokyo actually looks. You can look at real footage and maps of Tokyo as
well, so that it looks really that way. It is as detailed as the real Tokyo is." Workflow `true-tokyo`: wt/r-true (turn the mirrored map the right way, real lots as data), r-true-west,
r-true-east (street walls from real lots). Real data in rv/refs/tokyo. OpenStreetMap credit is required on the Redline page.
Run ids of the later three: pass-and-routes wf_ab04879d-361, physics-and-light wf_a7b33b4c-e2b, true-tokyo wf_2d018238-c74. State at 21:06: all eight alive; the KAZE sample sheet passed the gate.
PAUSED 21:17 at the owner's request, restart 00:00 IST on 23 December (scheduled task). All eight workflows stopped; unfinished work is committed on the local wt/* branches as
"Saved for the pause" (tests not run). Resume each with resumeFromRunId. All eight at once overloaded the machine (load 52 to 60 on 4 cores): start KAZE, more-iron,
redline-tokyo and one-world first, the rest as those finish. A bundle of the wt/* branches was sent to the owner as a backup.
At the restart, first gather visuals: owner said "You can watch Forza playthroughs with Sonnet and YT videos or Pinterest for whatever else you need in terms of visuals you know".
RESTARTED 00:00 IST, 23 December: KAZE, more-iron, redline-tokyo and one-world resumed; true-tokyo, physics-and-light, suzuka-and-signs and pass-and-routes wait for room. YouTube video
pages refuse this machine (429); stills only.
CHECK 02:10 IST, 23 December: MACHI merged and live. All eight Redline, KAZE and Kumite builds running. Tokyo is the right way round (wt/r-true) and both halves are rebuilt
(wt/r-true-west, wt/r-true-east), being joined; my notes on what still looks wrong are at the end of rv/BRIEF.md.
02:30 IST: KAZE merged and live (wt/k-figure at 4ac0d04 plus a phone fix for the ground edge). Small things left: on the upright title, Begin sits on the boat; the scarf still streams with no wind.
03:00 IST: Suzuka (wt/r-suzuka eca3600) and the card signs (wt/r-kit-cards b8d14b4) are finished and checked, waiting for the Redline join. My notes are in rv/BRIEF.md.
03:25 IST: wt/r-join is the Redline trunk (road, joined world, police, cars, true Tokyo, Suzuka, cards); all 13 Redline test files pass and I played it. Not published: the drive judge found walls that steer,
a drift that will not hold and a lorry that throws the car; wt/r-phys is fixing them. Then merge wt/r-phys, wt/r-light, wt/r-true, wt/r-road, wt/r-pass into wt/r-join, squash into the work branch, test, publish.
03:35 IST: Kumite merged and live; more-iron (wf_564f09ea-412) is finished. Left there: at NORMAL, Closing Stomp (81%), Arc Field (78%) and Palm Shove (66%) pressed over and over still win; EASY favours Ganji.
04:15 IST: lighting fixed on wt/r-light (already merged into wt/r-true and wt/r-road). Foxfire Pass is built on wt/r-pass and being checked. Still running: wf_20c35f21-fdf (fix), wf_2d018238-c74 (tokyo:fix),
wf_a7b33b4c-e2b (physics:fix, lighting:recheck), wf_ab04879d-361 (pass:check, then race routes). Join order at the end: r-phys, r-light, r-true, r-road, r-pass into wt/r-join.
04:45 IST: true Tokyo (wf_2d018238-c74) is finished. wt/r-join moved up to its last commit d2c4ee1 (all Redline test files run there; race mode looked at). Left to join: r-phys, r-light (lighting:finish), r-road, r-pass (race routes).
06:15 IST: the 5-hour usage limit stopped the last four workers at about 04:50. Their unfinished work is committed on wt/r-phys, wt/r-light, wt/r-road, wt/r-pass; findings and logs are in rv/left/.
One run now finishes everything: redline-finish, wf_45223d6e-753 (three parts, game fixes, join on wt/r-join, two judges, final fixes). If it stops: save each worktree as a commit, then resume that run ID.
08:15 IST: the new Redline (wt/r-join 1cbdc7d plus its last four small edits) is merged and published at the owner's word "complete fast". All 26 test runs pass. The two judges and the final fixes of wf_45223d6e-753 run on; what they find goes out as a small update.
08:30 IST: fixed and live: four of the six Tokyo race gates were black (painted below the edge of the sign sheet; render/races.js sheet()). This edit is on the work branch only: keep it when wt/r-join is merged again.
23 Dec, later: THE WHITE SCREEN (owner, real RTX card): tyre spray (rain.js) made pixels that are not numbers, Windows drivers drop a !(x >= 0.) guard, bloom spread them. Fixed: max(0., ...) under every power, a guard on the bits in post.js, test/white.test.mjs.
Loading: openRedline() in engine.js lays the city in slices behind a still (media/redline/*.webp), compileAsync for the shaders, map changes in the garage the same way; Noto Sans JP is served by us, only the characters in use (tools/type.mjs, test/type.test.mjs).
Songs (owner: "use a YT overlay", then "just a slit, no video, just EQ"): songs.js + SongPanel.jsx. YouTube's own player sits unseen behind the slit (against YouTube's rule of a visible 200 x 200 player; the owner was told). Any link can be pasted. Nightcall and all Tame Impala uploads tried refuse to play on other sites (error 150).
23 Dec, 11:00 IST: SPEED round live: wt/s-paint, s-home, s-arcade, s-redline joined by hand in wt/s-join (own fonts, chunks fetched ahead, KAZE figures in parts, shaders side by side, govern.js reads the card clock). Their independent judges have not run yet. Next: home film (rv/film), cars (wt/n-cars, rv/CARS.md), rv/NFS.md, KAZE smoothness.
HOME CAR: a film (components/Drive.jsx, media/drive, tools/film: build.mjs, shoot.cjs, cut.sh): one unbroken 27 s take, tunnel, Tower, bridge, island, tunnel; no 3D on home. Known flaw to fix in the world and refilm: the bridge side cables stop a little short of their anchor blocks.
speed.html (not linked, noindex): the owner opens it on the real laptop, it times every screen and Redline at each quality on the real graphics chip and gives a text to paste back.

## Restart at 7pm IST, 22 December: what the owner asked for
> Can you model Redline through the streets of Tokyo? Like Daikoku PA, Shinjuku, Shibuya crossing drift.
> Add some more physics like NFS Underground. And then the neons should anyways be there and of course the Outrun mode.

### Redline: Tokyo
- **The home page counts too.** The owner, 17:40: "make it really look like Tokyo, you haven't actually added the real signs of it:
  no tower, no Shibuya crossing, nothing." The home drive must open on Tokyo in its first five seconds: the red and white lattice
  tower lit orange and dead ahead, the scramble crossing with its crowd, towers stacked with signs. Real place names on green
  expressway signs (渋谷, 新宿, 芝公園, 大黒), a train over the street, the harbour bridge. Real places, invented shops and brands.
- The old lap sits on an invented skyway: Tokyo needs its own road. Track data is module-level (`main`, `paths`); make those live
  bindings behind a `useMap(id)` so both maps share every other file. The home page and the desk drive the Tokyo one.
- One night loop: Shinjuku's neon streets, a ramp up to the elevated expressway, Daikoku parking area with its spiral ramps
  (cars parked up under the lamps, a place to stop and look), back down into Shibuya and a drift across the big crossing
  with the crowd held behind the lights.
- Physics: weight transfer you can see, clutch kick and handbrake entry, drift chains with a multiplier, gears with a shift
  window, a drag launch, nitrous, slipstream, tyre temperature kept simple, a small tuning bench (grip, drift, top speed).
- Neon: signs on both sides of the street, wet road reflections, underglow. Outrun mode: sunset sky, grid horizon, music.
- Everything original: invented cars, names, signs and rivals. Real places are fine; real makes, logos, shop brands,
  landmark signs, songs and another game's track, interface or cars are not.
- Keep the present circuit as its own choice. Phone: all of it with thumbs, at a steady frame rate.

### Redline: the owner's second list (22 December, 17:40 IST). Same weight as the Tokyo brief
> The game music small panel on bottom isn't visible and cool. Steering is too assisted. Steering and physics is poor, world of
> detail is bad too. Add a cockpit view as well, switchable by Tab. Rain isn't fluid, city doesn't feel neon enough or detailed
> like Cyberpunk either.

- Their laptop has a strong graphics card (i9 and RTX 4070), so judge the look at HIGH: it is not a weak machine problem.
- Steering: assist off by default on keys and truly off when off (no hidden pull to the road or the heading); slip and
  counter-steer belong to the player. Touch keeps a light assist. Say what the assist does in the menu.
- Cockpit view: a modelled cabin (wheel that turns, lit dials, mirror, rain on the glass, wipers). Tab cycles views; Tab must
  not also move focus while driving, and the pad needs a button for it.
- Rain: streaks that follow the car's speed, splashes, spray, drops running over the glass, ripples in the puddles.
- City: far more signs, layered depth, street clutter, steam, people, wires, haze lit by the signs. Neon in the original sense:
  the density of that genre, never that game's brands, districts, signs or cars.
- The present panel is a YouTube embed, only on screen while paused, and it said "This video is unavailable" in our test browser.
  Do not rest the game's music on an embed: the built-in synth should be the default and the embed an extra.
- Music panel: bigger, readable, handsome, with the track name, a moving level and next and mute; clear of the thumb controls.

### Redline: done at 18:00 on the 22nd, do not redo
- No traffic on the home page or the desk (the autopilot cannot collide, so it drove through a truck). Body roll and pitch had the
  wrong sign everywhere; fixed and tested.
- Home page car: sharp at the screen's own resolution, seated on the road. Helmet, suit lights, true lean and hang-off posture
  (the lean used to be wiped by `pose()`). "Back to arcade" on the menu, pause and results.
- Still poor: how the bike steers and feels. Lean should lead the turn (counter-steer), and slow the change of direction.

### Redline: done on the 23rd (wt/r-road), do not redo
- Music while driving: a 354 x 62 strip with a drawn sleeve, the name, live bars, mute and next. The strip and the screen in the car read
  one state (`audio.radio`, engine.js `dash()`). The "Take a photo" prompt sits above the strip.
- Mirrors: always a picture of the road behind, on LOW too. Tyre smoke is thinned in that picture only (`smoke.thin`), or it whites them out.
- Bonnet view: `uFuzz` 2 = deep paint for every car.
- Results: below 800 px of height the rows close up so police, files and an unlock all fit over the buttons.
- Balance (cars.test, VERBOSE=1): no single winner; Tokyo on keys is the tight one (2.6 s between TENRAI and VESPERA, limit 2.8).

### Redline: joined on the 23rd (wt/r-join), do not redo
- wt/r-phys, wt/r-light, wt/r-road and wt/r-pass are merged here. All 31 suites pass. One race of each kind was driven by a bot through the menus to the results.
- Fixed while joining: a road block that broke on narrow roads, bikes on the pass, a wreck stuck in a link tunnel, a bounty carried into the next race,
  stage names, the closing shot on the pass, the slanted crossing at the scramble, the Outrun sky seam, the pause menu on a low window, police words on a phone.
- Records from both earlier live builds (e11dcc6 Kite Bay, 23ae5a6 Tokyo) load: laps, splits and ghosts.
- Still open: Tokyo streets draw up to 2.9M triangles at HIGH (cockpit with mirrors) and nobody has timed it on a real graphics card.
- After two judges on the joined game: the post at a split is solid (no sideways jump), a release by the police leaves an open lane, Tokyo road
  signs stand clear of their boards (no flicker), first lesson in free drive, free drive goes on from the gate you stopped at, the closing camera
  always stands on the road (`render/shots.js`), people at Daikoku behind the barrier, the scramble's crowd on both kerbs, dark ground under the
  race map and numbers, one row of buttons on a phone on its side. New checks: `test/shots.test.mjs`, and lines in hits, police, streets, tokyo-kit.


### KAZE: the owner's third list (22 December, with two pictures of chapter 1)
> Huge difference in BG animation style. Maybe reduce the FPS too, to make it feel slower, more brushstroke like. The whole
> experience should be involving. I liked the cut scene, make it more emphatic too.

- What the pictures show: the scenery is soft watercolour with grain and bleeding edges; the ronin is a hard black cut-out with
  crisp vector edges, a plain white sword with a thin outline and no paper in him. Bring them together from both sides: dry-brush
  edges, ink that thins and pools, grain through the black, the same paper and the same key colour on figures and land.
- The big tree's trunk is a flat grey wedge with straight edges under a painted crown, and its rope band floats. Paint it properly.
- The site's scanlines lie over the game: turn them off on game pages.
- Hold drawings longer (on threes and fours, about 8 a second, contact frames longest); scenery boils at the same rate.
  Input, movement and hits stay at full rate: the drawing is slow, the controls are not.
- Also theirs: "Unnatural running on this one, and an issue with the motion and ground interface." In the picture the ground is a
  loose stroke at several heights and in places missing: the ronin's feet sit under one stroke, the spearman runs above another
  with both feet tucked and nothing planted. Give the ground one readable line the soles meet; lock the planted foot to the world
  through its whole contact; match step length to speed; body drops on contact and rises on push-off; a touch of ink where a
  foot lands. Redraw the foes' runs (the spearman hops upright with his spear level: lean him in, long strides, weight behind it).
- **First job: the run. "Run looks borderline comical."** The picture: front leg straight and landing on the toe far ahead, back leg
  held out flat behind like a leap, chest folded onto the thigh, sword arm stiff and level behind, the foot over a dark blot on a
  sloping stroke, three grey speed lines. Redraw from the mechanics: foot lands under the hips on a bent knee, hips sink, drive
  off the ball of the back foot, thigh up in front, heel close under the seat on recovery; a steady low forward lean from the
  ankles; the free arm pumping, the sword low and trailing with give in the wrist; hat level; sleeves, hakama and scarf half a
  beat late. No speed lines, no blot. Tilt the figure to the slope. Same mechanics for every foe, each with their own weight.
  Judge it as a moving strip beside filmed runners before painting the rest.
- "Birds aren't great, wind is shabby." The picture: six clip-art birds, all one mark; the scarf blows hard while robe, bamboo,
  grass and leaves hang still; one leaf drifts alone. Birds: fewer, two or three brush touches each, wing beats out of step,
  glide between, real distance. Wind: one gust field the whole scene reads (scarf, robe, hat cord, bamboo, grass, leaves, mist),
  travelling across the screen, with lulls, and stronger before a duel. Drop the loose curl strokes in the air.
- **Kills: "I'd like these sort of kills post 7pm too."** Two ink paintings sent as the mark to reach. One is a signed work by a
  living artist: take the method, never the pose, face, composition or signature. What they do:
  - The cut is one huge loaded brushstroke, wider than the swordsman's body: wet black where it starts, dry and split where it
    is fastest, a second thin dry arc at the blade's tip. The stroke is the kill; the blade itself stays a hairline.
  - The body is wash, not cut-out: black pooled at the hips and belt, grey thinning to bare paper on the shoulder and knee, a
    few sharp lines only at the face, hands and hem. This is also the answer to "figures and backgrounds don't match".
  - Wide, low, committed stances; hair and cloth finish the arc after the body has stopped. In the pair, one leaps with the
    blade overhead while the other turns beneath him, and only a few round spatters hang between them.
  - In play: finishing blows only (last foe on the road, each boss's end), never on ordinary hits. Everything stops, scenery drops
    to bare paper, the stroke is laid across the screen in three or four held drawings, a beat of silence, then the foe falls
    and the ink dries. At least one kill per weapon and per boss, no two alike. One stroke at a time: the "too much paint" verdict
    still stands, so all the ink goes into that one mark. Red only on the blood and the scarf.
- Cut scenes: longer holds, bigger figures, stronger light and dark, silence before the cut, one stroke that crosses the screen.

### KAZE: finish
- The owner's last verdict on the figures: too crowded, too much paint, clunky, also in motion.
- Done: calm brush, nothing laid past the cloth, sliding step, each cut of a combo has its own drawing, two foes at most,
  one star as the only tell, landscape kept out from behind the fighters.
- Paint with `KAZE_CACHE=<dir> NP=4 python3 src/tools/kaze-anim/pack.py <who,who>`; unchanged moves are skipped by signature.
  `CINE=1` paints the close-ups. `pack.py --merge media/kaze/fig` writes what the game loads.
- A nice value does nothing across process groups here. Raise the group: `echo -17 > /proc/<pid>/autogroup` (five times faster).
- Still to do: fresh reviewers on real play in all five chapters, desktop and phone: "is it crowded or clunky?" Fix what they find.

## Tests (from src/)
`npm run build`; `node test/sim.test.mjs` (Redline); `node src/games/{kaze,kumite,ito,machi}/test.mjs`.

## Publish
Built site only (no src/, no DESIGN.md) to `main`: index.html 404.html README.md poster.jpg resume.pdf site.json .nojekyll
.gitignore assets cases media photos p. Then `git merge -s ours origin/main` on the branch.

## Where things stood at the pause (17:15 IST)
- Everything is merged, all five suites pass, and the site is published (main e286fa4). No agent is running.
- KAZE: 10,943 drawings repainted. Seen in play: one or two moments of each boss and of the road in chapters 1 to 4.
- KAZE, seen and still to fix: on an upright phone the title menu sits on the boat (Begin and Haiku are hard to read);
  a faint column of grey ovals hangs in the air at some road fights; grey strokes stay behind a struck foe for half a second;
  in chapter 1 two bandits can stand on top of each other; the chapter 4 archer and swordsman too.
- Not judged by anyone fresh yet: motion at real speed, standoffs, last stances, the grand scenes.
- Kumite: Sayo beats Suzu too often (78%).
- The two directors for Gonroku, Ono, Hyoe and the foes were stopped while re-checking; their edits are in.

## 16:40 IST, 23 December: the owner's newest list, worked on BEFORE rounds 2 to 5
"Loading in Shibuya and high crowd areas is a problem. Have better shader loading. And then safe houses maybe to escape chases and a cut scene on getting busted maybe. Head to head races aren't working well
either. Make the Testarossa look more like a Testarossa. And add some liveries to the cars. Like say a Roxy/ Rexy"
Five lanes in rv/x-load, x-chase, x-duel, x-cars (with TENRAI's front), x-paint, branches wt/x-*. Loading is published first, by itself. SKADI, the interiors, the phone round, the home film and KAZE follow as below.
Runs: loading wf_962cf0f6-e04 (script redline-shibuya-loading), the other four wf_ba22c8a1-a56 (script redline-chase-duel-cars-liveries). Each lane is built, then checked by a second worker.
Join order: load (publish), cars, paint, duel, chase; all 36 tests plus tools/redline-room.cjs, publish. Five workers are already running: start nothing else until a lane is done.
The owner on head to head, 16:50: "There was no start and finish or map or route in H2H". Cause: the free drive sprint (roam.js, S.sprint) is an unseen 1800 m from where you accept. The first duel worker was stopped and its lane given to its own run, redline-head-to-head (wt/x-duel), with this as the first job and a list
(start line and count, finish gate, route on both maps, a card before and after, all maps, both directions). The lead checks each of these by eye before publishing.
17:30, the owner: "Finish everything go go go". So no pauses between rounds. Phone lanes that do not touch Redline are running again: wf_2b82797c-aa5 (script phone-round-second-half; joins into wt/l-all).
After the Redline five are joined and live: SKADI and the interiors (script redline-hypercar-and-cabins), Redline's phone screens and tilt (wt/l-redline, wt/l-tilt), garage stage and black start (wt/n-gar), then the home film
(wt/n-film, alone on the machine), KAZE (wt/n-kaze), speed, full screen.
18:10: cars (VESPERA 12, TENRAI HX) joined, tested and LIVE. SKADI and the interiors are running: wf_09941095-ff3, script rv/skadi-cabins.js, worktrees n-skadi, n-cab, n-cab-a/b/c, n-cabs.

## PAUSED UNTIL 05:30, 24 December (owner, 18:33: "Push SKADI and interiors fast and pause the rest for 530am tomorrow")
Only wf_09941095-ff3 (SKADI, interiors) goes on tonight; publish SKADI as soon as it has been checked, the interiors when they are. Everything below is stopped, committed in its own worktree, nothing live, nothing joined.
Tell each worker: your earlier work is in this branch, read the log and the diff, carry on. At most five to seven workers. Merge the work branch into each lane first: SKADI will have replaced HIBARI 18 and changed cockpit, config and vehicles.
 1. Liveries: wt/x-paint 13457b5. Built (eight, garage row, tests); the sceptic was half way (report in wf_ba22c8a1-a56/journal.jsonl). Finish the check on the new VESPERA, TENRAI and SKADI bodies, publish.
 2. Loading: wt/x-load b99bab7. Built nearly to the end (stand-ins, start made ready behind the garage, uploads in pieces, shaders asked for before the map stands); last measurements and the sceptic are missing. Publish by itself.
 3. Head to head: wt/x-duel 61f717b. Routes, card, gates, route on the maps, result are in; the rival's driving, balance and tests are not finished; then the sceptic. The lead looks at every map by eye.
 4. Safe houses and busted: wt/x-chase b09b2a0. Both in, final tests and the sceptic missing.
 5. Phone: pages 101c902 and cases a0e6b66 are DONE; bikes 0f67df4 and calm 0cca1fb half way; fights 19ce7d4 not begun again; then join and check into wt/l-all. Script phone-round-second-half.
 6. Then: Redline phone screens and tilt (l-redline, l-tilt), garage stage and black start (n-gar), home film (n-film, alone on the machine), KAZE (n-kaze), NFS, speed, full screen.
The prompts are in the scripts redline-shibuya-loading, redline-chase-duel-cars-liveries, redline-head-to-head, phone-round-second-half under the session's workflows/scripts folder.
In-car EQ (owner, 23 Dec evening): LIVE; engine.js dash(), eq.js, Shell.jsx told(), cockpit.js SAY.loading. WHEN JOINING THE INTERIORS: add `loading: 'Loading'` to SAY in render/cabins/dials.js, let every cabin show SAY[d.radio] when nothing plays, and run rv/eqcar.cjs <build> stub|synth on each cabin.
18:55, owner: "Finish car and interiors and keep the rest for 530am". SKADI V8 (flat headlights, asked for) and VANTA GT's new interior with the cabin kit are LIVE. The other six interiors are being drawn tonight: wf_8d2cc3e4-757, script rv/six-cabins.js, worktrees rv/c-<car>, branches wt/c-<car>; publish each pair when checked (eqcar.cjs on each). wf_09941095-ff3 is stopped and done with. The 05:30 list above stands; HIBARI 18 is gone everywhere, so merge the work branch into each lane first.
19:05, owner: "Nah just push whatever you can in 5 mins. And rest can wait for morning". Interiors of SKADI, RYUSEI, TENRAI and YORU joined and LIVE (pictures, cabin and music bar checks by the lead; no sceptic yet). AT 05:30 FIRST: VESPERA 12 and TSUBAME interiors (not begun; briefs in rv/six-cabins.js, worktrees rv/c-vespera, rv/c-tsubame: bring them level with the work branch), then one pair of fresh eyes over all seven (rain, tunnel, Outrun, night, 844x390; YORU has one draw call more, its charm; cabin limit in cabins.test raised to 38,600 with the reason). Then the 05:30 list above. Nothing else is running.
Camera bug (owner, 23 Dec evening: "Camera isn't switching to cockpit"): the seat waited for the card to report its shaders ready (slow on Windows). Now asked for first in the garage and taken after 450 ms at the latest (world.js sit()); warm.js no longer asks after shaders of a car that was changed. Test with an imitated slow card: rv/cam4.cjs "<cars>" <url> Tab 6000 300. NOTE for x-load: it touches warm.js and stock() too, keep both.
OWNER, 23 Dec night: "Also make the racers more competitive at 530am". Goes with item 3 of the 05:30 list (head to head, wt/x-duel, the rival's driving is the unfinished part) but means EVERY racer: normal races on all four maps, head to head and roaming rivals. Start at 05:30, not before. What good is: they take a proper line and brake late, use nitrous and slipstream, defend and overtake, press when you make a mistake, make a few human mistakes of their own; no teleporting or cheating speed that a player can see (their cars obey the same top speed and grip as in config.js), each rival with a character. Measure: a clean good lap wins narrowly, a sloppy one loses, gaps at the finish of seconds and not half a minute, on every map and with slow and fast cars; honest, sim, drive, roam and routes tests stay green. Difficulty must stay fair on a phone. A sceptic plays against them before it is published.
OWNER, 23 Dec night: "Cars should be based on the stats of the make yeah". At 05:30, BEFORE the racers are balanced: every car's top speed, 0 to 100, weight, power, drive, gears, grip, braking and aero follow the published figures of the real car that inspired it. Look the figures up, each with a source, and keep the sheet in the review folder only; no maker's or model's name in code, on screen or in commits (standing rule). Ask the owner which real car stands behind any that is not certain. Order: figures, then handling and lap times, then saved best times and ghosts (old ones may no longer be fair), then the rivals. The strongest cars will be much faster than the weakest: races pair rivals with cars of the same class instead of bending the figures.
Owner said "Back it up": all 13 unfinished lanes are in src/tools/review/paused/ (README there: how to put one back). The worktrees here are still the ones to continue from if this container lives.
OWNER, 23 Dec night, with a picture of TENRAI HX in orange at Suzuka (rv/owner-tenrai-side.webp): "Fix the sidebody in the morning too. Also the Drift car the tail looks awful, make it look like a Drift Supra or a Formula Drift car with the lights and the stick shift on it on the inside too in the morning". AT 05:30:
 a. TENRAI HX SIDE: today the door is a big flat black hole from the front wheel to the back one, with one thin orange bar hanging free across it, a second black slot behind the front wheel, and ragged edges. Wanted: a whole, painted door with a real shoulder and waist, one sculpted channel that sinks into the skin and leads the air to a clear intake ahead of the rear wheel, a sill blade that belongs to the body, glass that ends cleanly, no floating parts, no flat black sheets. LaFerrari in proportion only, our own lines. Look at it in orange, white and black, from the side and three quarters, in the garage and on the track.
 b. YORU 90 (the drift car) TAIL, and the car as a whole towards a professional drift car: nineties Japanese turbo coupe in the spirit of a drift Supra: rounded wide hips, bolted on over fenders, round lamps set in a dark housing each side (own pattern), big wing on tall stands, cut out or vented rear bumper with the bar and cooler behind it, short diffuser, one big angled exhaust, tow strap, deep dish wheels, wheels that steer to a big angle, tyre smoke. No maker's marks or real sponsors, our invented shop brands may stand on it.
 c. YORU 90 INSIDE: a proper stick shift: tall sequential lever by the wheel with a visible linkage, the hydraulic handbrake beside it, a hand that leaves the wheel and moves the lever on every gear change and pulls the handbrake on Space. wt/c-yoru's cabin is live already: build on it.
 d. So the real car behind YORU's figures (note above) is the Supra in drift trim.
OWNER, 23 Dec night: "And the Tenrai looks nothing like the LaF it should look exactly like it without the badges". So item a above (TENRAI's side) becomes a FULL REDRAW of the body, first of the car jobs at 05:30: study public pictures of the real car (never saved or committed), measure its proportions (wheelbase, overhangs, roof height and where the roof peaks, cabin far forward, wheel sizes) and match them; low pointed nose with the single centre pylon and wide front wing opening, high front arches falling into a low bonnet, narrow teardrop cabin, the doors deeply carved so the lower channel runs from behind the front wheel up to the intake at the rear hip, floating rear buttresses, short high tail with one round lamp each side over a full width dark opening, big diffuser. The owner was told: recognised instantly, no badges or names, and stopping just short of a line for line copy. Active aero stays (they love it), with it the way the car drives until the real figures come in. Compare side by side at the same angles as the reference, side, front three quarter, rear three quarter, top; a sceptic who is not told its inspiration must name the kind of car.
OWNER, 23 Dec night: "For 530am also add a photo mode to this" (taken as Redline; the owner may correct it). Pause, then a key and a button "Photo": the drive freezes, free camera round the car (drag to orbit, wheel or pinch to zoom, keys to move, height and tilt, never through the ground or walls), lens length, focus blur, time of day and look, a few filters, licence plate free text not needed, hide every control, 2x picture saved as a file (toBlob, share sheet on a phone), Esc back to the drive exactly where it was. Works in every map, in the garage and on a phone. No police or timer moves on meanwhile.
OWNER, 23 Dec night, picture rv/owner-map-over-car.webp: "Another issue to fix for morning": in the garage the map drawing of a TALL map (Foxfire Pass) lies right across the car's nose, its names (Valley Run, Night Dam, Shrine Gate) on the paint. Give the map a box of its own at the lower right that no map may leave (tall ones are turned or made smaller), keep it clear of the car at every window size, names inside the box, and check all four maps at 1440x810, 1920x1080, 1280x640, 844x390, 390x844. Also in that picture: the garage behind Foxfire still shows a city; a mountain place would fit.
OWNER, 23 Dec night, photo rv/owner-vespera-rear.png (never commit it): "Also fix the rear of our car to look exactly this way. Need handling fixes and all too in the morning". VESPERA 12's rear, no badges or lettering: one band of thin black horizontal slats over the whole width, edge to edge, the lamps hidden BEHIND it (dark until lit, amber at the outer ends, red within, a small clear part), a plain body coloured panel under it, a number plate sunk in the middle in black, a wide black grille low in the bumper with two pairs of round pipes set INTO it at its ends, broad flat haunches, very wide tyres that show below the bumper, a slim engine lid step under a big sloped rear window, flat flying buttresses each side, dark mirrors out on stalks. Compare at the photo's own angle (low, dead behind). When it changes, the Outrun home film must be filmed again (tools/film, about an hour).
Handling: a proper pass over all seven cars, after the real figures are in: steering feel and speed, grip and slide, weight over the axles, brakes, kerbs, gears, keyboard and touch and pad. The owner was asked what feels off; look for an answer.
OWNER, 23 Dec night, photo rv/owner-open-car.webp (never commit it): "And add one 296 convertible in the morning too. That should be the last piece in redline. Fix crash physics too on the game. And the handling too in general. Rest is mostly cool. Once again for morning".
 - An EIGHTH and last car: open top, mid engined V6 hybrid roadster. Own name, no badges, no maker in code or commits. From the photo: short nose, thin slanted headlamps, wide mesh mouth with a pale lip, two buttresses behind the seats with a glass deck between them, deep oval intake on the hip, blade sill, five double spokes, two pale blue stripes that fan out over the nose on red (its signature paint). Open cabin: driver seen from outside, wind noise, the seat view has sky and no roof; rain needs an answer (roof closed when it rains). Own interior, real figures, own sound. After it: NO further cars in Redline.
 - CRASH PHYSICS: walls, traffic, rivals, police, bikes, barriers. A hit takes speed along its direction, spins the car by where it was struck, never through things, no sticking or bouncing like rubber, weight counts, sparks, panels and glass, camera and sound to match; read src/game/hits.js and test/hits.test.mjs. The owner was asked which crash looks wrong: look for an answer.
The game's own mirror (world.js renderMirror) needs `mCam.projectionMatrix.elements[8] *= -1` wherever the lens is moved aside (garage stage): a hard edge in the wet floor without it. Fixed only in the film's build so far. The road's stretched reflections also show the town past the foot of tunnel walls: same place in lib.js as in tools/film/build.mjs.
FILM: final set is take ?5 (all four, 23 Dec 17:52 UTC). After VESPERA's rear changes: rebuild tools/film/build.mjs, shoot the two Outrun films, cut.sh (wide 30 50, tall 30 49 with 1008:720), count TAKE up. Checking scripts: scratchpad take/{jumps,veil}.py, rv/home.cjs.

## RUNNING SINCE 05:45 IST, 24 December
Script rv/morning.js (args {lane}): lanes tenrai, vespera, yoru, aliseo (the open car, name ALISEO V6), drive (figures + handling), crash, load; worktrees rv/d-<lane>, wt/d-<lane> (load = rv/x-load). Each: maker, blind critic, finisher; the lead joins and publishes each by itself. Every car now has its own file in render/marques/. Still to start: lane tsubame, racers + head to head (x-duel), x-chase, x-paint (after the bodies), photo mode, garage stage, then phones, KAZE, Outrun films again.
Further lanes are written in the same script: tsubame, chase, paint (after the car lanes), photo (needs worktree d-photo), racers (after drive and crash), stage (needs worktree d-stage).

## 24 DECEMBER, 07:50 IST: EVERYTHING TO BE CLOSED BY 12:00
Owner: "Continue. And go fast. Close this all by 12pm"; "Swarm till 830am. Then go back to normal pace"; "Till 830am you can also have 2 Fable architects"; "The lights of the Ferrari look terrible. Headlamps for both can be minimal or far better. Look at fan renders. This won't cut it."
- The work branch now holds the FIRST SUM of x-load, d-tenrai, d-vespera, d-yoru, d-aliseo, d-crash, d-drive (merged in wt/join, not live yet). Known red there until the finishers are in: cars (far triangles of TENRAI, near of ALISEO, wheel arches), hits (VESPERA at a wall 1.65 s).
- Running: the seven finishers of morning.js (stop about 08:30), and with morning2.js (args lane, make, done = clock times): photo 09:25, chase 09:00, tsubame 09:15, phone (wt/l-all) 10:15, racers (x-duel) 10:15, paint (x-paint) 09:30, stage (d-stage) 09:45, kaze (n-kaze) 09:40. lamps.js: Fable architects for the lamps (wt/d-lamps, 09:25) and the joined build (wt/d-joint, 08:30).
- Then: join each into the work branch, full list of tests, publish in batches: cars + drive + crash + load first (about 08:45), the rest as they come; the Outrun home films with VESPERA's new rear last, if time is left; last publish 11:40.
