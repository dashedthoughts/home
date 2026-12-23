# Every planned change in full, with the reviewer's verdict (made 23 Dec; the order is in PLAN.md)
Where a verdict says CHANGE, the reviewer's version wins over the planner's.


## P1-load

### P1-load-1 · REDLINE menu (#/play) · both · effort M · CHANGE
- problem: The menu waits for the computer to build whole road maps before it can draw. The phone shows an empty black screen for about 3 seconds although the menu's code arrived long before.
- evidence: Live phone trace (tl-play.txt): the menu's file is there at about 0.8 s, then one 2,066 ms block while it is evaluated and another of 814 ms, and the menu shows at 4.15 s. Pictures: shots/play-strip.jpg. Laptop: 379 ms plus 243 ms. Cause: src/game/track/circuit.js:50 runs useMap(DEFAULT_MAP) as soon as the file is read, which builds all of Tokyo. The four small map drawings, placeOn (game/map.js:91) and goals.js:7-9 then call getMap for the other three maps.
- change: At build time, write one small file with what the menu needs for each map: the drawings from art(), a place every 20 m for placeOn, the ids and road names goals.js asks for, and the list of roads. art, placeOn, roads and goals read that file. Remove the useMap call at circuit.js:50; the engine already calls useMap(cfg.map) itself before it builds (engine.js:44 and 89). Check the few places in Shell.jsx that read main and DISTRICTS: they are only used once a drive is on. The working prototype is in P1-load/v1 (bake.mjs and the patched map.js, goals.js and circuit.js).
- files: /home/user/home/src/build.mjs, src/game/map.js, src/game/goals.js, src/game/track/circuit.js, new src/game/track/baked.json
- gain: Measured with the prototype, tap on home to menu: phone 2,987 and 2,800 ms down to 826 and 830 ms; laptop 849 and 978 ms down to 450 and 379 ms. Costs 42 KB compressed as written. Rounding the numbers and drawing the paths more coarsely should bring it under 30 KB (guess).
- proof: Run P1-load/hopl.cjs for phone and laptop before and after. Add a test that fails if the baked file differs from what the track code gives today. All existing tests pass. Drive once on each of the four maps, both ways round, from the menu and through a tunnel.
- risk: The baked file goes stale if somebody edits a track and does not rebuild, hence the test. The Tokyo build does not vanish: it moves to just after the menu appears (545 ms on this machine), see P1-load-3.
- **reviewer:** The gain is real: tap to menu, two runs each, phone 1,830 and 2,547 ms down to 815 and 830; laptop 889 and 735 down to 234 and 278. The prototype cannot ship as it is. (1) Importing baked.json breaks the node tests (ERR_IMPORT_ATTRIBUTE_MISSING in roam and routes). (2) Without the useMap line, 13 of the 23 police checks fail until the test calls useMap itself. (3) placeOn from a 20 m grid fails roam.test.mjs, which wants a point back within 14 m. (4) If the saved choice is a short race (I tried ginza-drop), the phone menu still took 2,069 ms against 2,447, because the menu calls planOf, which builds all of Tokyo.
- **do this instead / also:** Bake to a plain .js module. Store points every 20 m but blend between them in placeOn. Also bake routeArt for every race and, as a second step, the three sheet() layouts for the big map, or Races and Map will freeze the same way when first opened. Add useMap(DEFAULT_MAP) to the police test. Proof: hopl.cjs plus the same run with a remembered race (REV/hopr.cjs), and every test green.

### P1-load-2 · Home, first screen · both · effort S · KEEP
- problem: The first picture of the car is meant to be fetched first, but the browser is told so too late and fetches it last.
- evidence: template.html: pre() puts the link into the page and only afterwards is fetchPriority set to high. The live waterfall shows tall-street.webp asked for at Low priority, starting at 0.31 s and ending at 1.15 s, after all the scripts (ph-a.txt; the same on the laptop in lp-a.txt).
- change: Set fetchPriority on the link before it is added to the page. For example, give pre() a third argument and set it right after createElement.
- files: /home/user/home/src/template.html
- gain: Measured on the live files with only the page's html changed, middle of 5 runs. Phone: main picture 820 down to 480 ms. Laptop: 584 down to 560 ms (within the noise), and the picture itself arrives 72 ms sooner.
- proof: node P1-load/ab.cjs phone 5 (A is today, B is the change). In the waterfall the picture must say High.
- risk: Almost none. The scripts end about 20 ms later. Safari may ignore the hint on older iPhones, and then nothing changes.
- **reviewer:** Read in template.html: the link is appended inside pre(), and fetchPriority is only set afterwards. Re-measured on the live files: main picture 820 down to 640 ms, middle of 5 runs. That is less than the claimed 480, and the runs spread from 428 to 972. One line, no risk found.
- **do this instead / also:** Ship it in the same edit of template.html as the phone round's viewport-fit change. Claim about 0.2 to 0.3 s, not 0.34.

### P1-load-3 · REDLINE behind the menu, and Night Shift (#/chill) · both · effort M · CHANGE
- problem: Building Tokyo's road data is one long block. In Night Shift it freezes the page about 3 seconds after opening, just when somebody starts typing or taps. After P1-load-1 the same block lands just after REDLINE's menu appears.
- evidence: Night Shift, phone: one 1,432 ms block at 2.89 s while the engine file is evaluated. In the REDLINE prototype on the laptop: one 545 ms block after the menu. Timed three times in node, building Tokyo took 230 to 320 ms, and 129 to 221 ms of that was scene() in track/tokyo.js, which searches for parking spaces around every road. Its answer is always the same: 166 KB of plain text, 13 KB compressed for the whole scene.
- change: Work out the parking bays and lamps (SCENE.lot) at build time and import them with the engine. Then hand the rest of buildMap over in slices of about 8 ms, the way the city itself is already laid, before openRedline goes on.
- files: src/game/track/tokyo.js (scene, near line 265), src/game/track/build.js, src/game/track/circuit.js, src/game/engine.js:44, build.mjs
- gain: The bays alone take away roughly 60 percent of the Tokyo build. With slicing, no block over about 50 ms on a laptop or 200 ms on the slowed phone (guess until built).
- proof: P1-load/tl.cjs on #/chill and #/play for phone and laptop: no block over 200 ms in the first 6 seconds on the phone. The baked bays must equal the computed ones in a test.
- risk: The order of building matters because the track variables are live. Slicing needs care, and the baked bays alone are the safe first step. Coordinate with whoever plans REDLINE's running speed.
- **reviewer:** The parking bays always come out the same, so baking them is sound. Slicing buildMap is the risky half: useMap, getMap and within() are used everywhere as calls that finish at once, and the track names are live. After P1-load-1 the freeze lands behind a menu that already works. I did not re-time the share of scene() myself.
- **do this instead / also:** Bake only the bays and lamps, with a test that compares them with the computed ones. Do not slice buildMap in this round. If a freeze over 200 ms is left on the slowed phone, look for the next constant to bake.

### P1-load-4 · REDLINE menu and signs · both · effort M · KEEP
- problem: The 214 KB Japanese font is fetched at top priority as soon as the menu shows, for a dozen or so characters (the four map names). Once the menu comes earlier, that font will compete with the engine for the line.
- evidence: ph-b.txt: noto-jp-redline at 5.21 to 5.80 s, VeryHigh, asked for by the menu. The file holds 754 characters in every weight from 500 to 900. The page's own Japanese file is 6 KB. Cutting the big one to a single weight gives 121 KB (700) or 117 KB (900).
- change: Put the characters used in REDLINE's menu into the small page file, and give the big file a family name of its own, used only by the drawn signs. The engine asks for it at low priority before the signs are painted. Then try one weight (900) for the signs and keep it only if nobody can see the difference side by side.
- files: tools/type.mjs, tools/jp-chars.mjs, src/styles/type/redline.css, the canvas font names in src/game/render (city.js:100, links.js:30, tokyo/kit/*, pass/signs.js, suzuka/signs.js)
- gain: 214 KB less in the way of the engine: about 0.45 s on a 4 Mbit line. With one weight, about 97 KB saved for good.
- proof: In the waterfall the menu fetches only the small Japanese file, and the big one is marked Low. Photograph the same ten signs before and after at full size.
- risk: Signs are painted again when the font lands late (city.js:100). A missed font name in one drawing would show plain letters, so search every canvas font string.
- **reviewer:** Sensible and correctly placed behind the priority 1 items. The big font only gets in the way once the menu comes early. I did not re-measure it.
- **do this instead / also:** Split it: the separate family name and low priority first. The single weight only after the owner has seen the signs side by side.

### P1-load-5 · ITO and Night Shift · both · effort S · KEEP
- problem: Files are discovered one after another: the game's page, then its engine, and only then three.js.
- evidence: ph-c.txt, ITO on the phone: engine 0.83 to 1.37 s, three.js only from 1.41 to 1.87 s. lp-a.txt, Night Shift on the laptop: engine 0.99 to 1.34 s, then three.js 1.37 to 1.54 s. In build.mjs the list for ito names only games/ito/index.jsx, and GameCanvas.jsx:52 imports the engine without announce().
- change: Add games/ito/engine.js to ITO's list in build.mjs. Add an engine list (game/engine.js with all it needs) and call announce for it just before GameCanvas imports the engine. When a cabinet is touched, announce the same list.
- files: build.mjs (the ahead table), src/lib/chunks.js (export announce), src/components/GameCanvas.jsx:52, src/components/Cabinets.jsx, src/App.jsx warm()
- gain: Measured for ITO on live files, three runs: three.js complete at 1,248 to 1,284 ms instead of 1,561 to 1,766 ms, about 0.3 to 0.5 s sooner. Night Shift about 0.2 s on the laptop, more on the phone (guess).
- proof: node P1-load/ab2.cjs, and the waterfall: engine and three.js must start within 20 ms of each other.
- risk: None seen. A page that opens the engine only later must not announce it early, so Night Shift must keep its polite wait.
- **reviewer:** Reproduced three times on live files: ITO's three.js complete at 1,240 to 1,298 ms against 1,475 to 1,593, so about 0.18 to 0.31 s sooner. build.mjs does leave ITO's engine out of its list.
- **do this instead / also:** Claim 0.2 to 0.3 s. ITO's title is still held up mainly by building the city (P1-load-8 and P3-games-11).

### P1-load-6 · Home film · phone · effort M · CHANGE
- problem: The film takes most of a phone's line right after opening, and Safari gives no hint about line speed or data saving. If iPhone Low Power Mode refuses video, there is nothing lighter to show.
- evidence: Phone at 4 Mbit: film from 1.70 to 5.95 s, 1,995 KB. At 1.6 Mbit it ran for 11.7 s. Scrolling to the case files meanwhile, covers came 6 to 32 percent later at 4 Mbit and 16 to 36 percent later at 1.6 Mbit (slow.cjs). The film itself is healthy: it begins playing before it has all arrived, needs only 1.07 Mbit, and did not stall in the tests that watched for it.
- change: Keep the present phone film and keep it on by default. Start it only when the page has loaded and the first picture is drawn. Guess the line from how long the 51 KB React file took: under about 1.5 Mbit, or when video is refused, show a short moving picture instead. Make that an animated AVIF (5 s, 12 pictures a second, 560x400), with the still behind it for iPhones older than iOS 16. Do not add an H.265 version.
- files: src/components/Drive.jsx, tools/film-drive.sh, media/drive (two new small files)
- gain: A moving car for 156 KB in my test cut, against 596 KB for the same thing as animated WebP and 1,995 KB for the film. On slow lines the rest of the page comes 16 to 36 percent sooner.
- proof: slow.cjs at 200000 and 500000 bytes a second. Block video in the test browser and check that the car still moves. Picture comparison: shots/avif-vs-film.png (film left, small one right).
- risk: 12 pictures a second is visibly less smooth, so it is only for refused video and slow lines. My test cut does not loop cleanly yet: cut it with the same cross fade as the film. This adds to the Low Power note in PHONE.md and settles the format.
- **reviewer:** Two things are mixed. A moving picture when video is refused is already in PHONE.md. Guessing the line from one file's time goes wrong when that file comes from the cache. An animated AVIF on an iPhone in Low Power Mode is a guess.
- **do this instead / also:** Priority 2. Hand the AVIF size figures to the phone round and drop the line speed guess. Start the film after the page has loaded and the first picture is drawn. On the owner's phone, test two fallbacks with Low Power Mode on: the AVIF, and the same short H.264 clip in an img tag (Safari can play mp4 there; whether it does in Low Power Mode is a guess).

### P1-load-7 · Every page: what a failed or old page shows · both · effort S · CHANGE
- problem: If the page's first script is missing, the visitor gets the top bar and an empty page with no way out. Every release deletes all earlier files while browsers may keep the old page for 10 minutes.
- evidence: Live headers: max-age=600 on the page. build.mjs deletes assets/ before each build. There were 209 commits in the last 30 hours. With app-*.js answered by 404, #/p/ferrari stayed empty and did not reload (shots/brokenpferrari.png). The existing rescue, refresh() in lib/chunks.js, lives inside the script that is missing.
- change: Put an onerror on the entry script in template.html that reloads once, with a flag in sessionStorage so it cannot go round, and otherwise shows one line with a Try again link. Let the build keep the files of the previous release and delete only older ones.
- files: template.html, build.mjs (the rmSync of OUT)
- gain: No empty page around a release. Not a speed gain, but it is the worst loading failure I could produce.
- proof: node P1-load/brk.cjs: one reload, then the message. After two test builds, the first build's app file must still be there, and after three it must be gone.
- risk: About 1.2 MB more in the repository per kept release. The reload must be limited to one.
- **reviewer:** The empty page is a real hole: refresh() lives inside the script that would be missing. But keeping only one earlier release is not enough here. With many releases an hour and a 10 minute cache, several releases can pass while an old page is still in use.
- **do this instead / also:** Keep every file that a release of the last hour used, by date and not by count. Keep the single reload with its flag and the plain Try again line. Do it in the same edit of build.mjs and template.html as items 2 and 5.

### P1-load-8 · ITO title · both · effort M · CHANGE
- problem: ITO shows only its loading words until the whole city is built, so it is the slowest game to answer a tap.
- evidence: Arcade to title: 3,877 ms on the phone and 1,813 ms on the laptop, against 1.6 to 1.8 s and 0.4 to 0.6 s for KAZE and MACHI (hop.cjs). games/ito/index.jsx:59-61 waits for the engine to be ready before setScreen('title'). The trace shows a 1,125 ms block of setting up, then a first picture of 1,590 ms (that second part is drawn by the processor here and will be much shorter on a real graphics chip).
- change: Show the title, the story line and the menu at once over a still of the game. Build the city behind it and fade it in when ready. If somebody presses Play early, show the loading words on that button only. Cut the setting up into slices as REDLINE does.
- files: src/games/ito/index.jsx, src/games/ito/engine.js, src/styles/games/ito.css
- gain: Title about 0.8 to 1.2 s after the tap on the phone and about 0.4 s on the laptop (guess, from the time its page code is there).
- proof: hop.cjs, the line from #/arcade to #/arcade/ito, on phone and laptop. Then press Play within half a second of arriving: it must wait and then start.
- risk: The menu's buttons read the engine, so each must cope with it not being there yet. Saved progress is applied when the engine opens.
- **reviewer:** The aim is right, but it is the same work in the same files as P3-games-11. Two people would collide in games/ito/engine.js. The gain is a guess.
- **do this instead / also:** Make one ITO job of both: title over a still first, then the build in steps, then the size read. Play waits on its own button.

### P1-load-9 · Home, case file cards and photos · both · effort S · CHANGE
- problem: Three upright deck covers are sent far larger than they are shown.
- evidence: P1-load/sizes.cjs: zepto-teardown 143 KB, nothing-frame 145 KB and zerodha-teardown 157 KB, all 800 wide, are drawn 227 pixels wide on the high density laptop and 348 on the 393 phone. All pictures on home together: 1,667 KB on the laptop and 559 KB on the phone.
- change: Make a 480 wide copy of each card cover in tools/webp.py and offer both sizes with srcset and sizes in CaseCard.jsx. Keep 800 for covers that fill the card.
- files: tools/webp.py, src/components/CaseCard.jsx:24-37
- gain: Those three go from 445 KB to 184 KB (58, 61 and 65 KB, measured). Wide covers drop too: MakeMyTrip 51 to 21 KB, Netflix 37 to 14 KB.
- proof: sizes.cjs before and after: no cover more than about 1.6 times as wide as it is drawn. Compare photographs at 393 and at the full laptop size.
- risk: Cards zoom a little under the mouse. 480 still covers that at these sizes.
- **reviewer:** The gain is for the laptop only. On the owner's iPhone the card is 348 points wide at 3 dots a point, about 1,044 dots, so today's 800 wide picture is already below full sharpness. An honest srcset will still pick 800 there, and forcing 480 would make covers soft.
- **do this instead / also:** Offer 480 and 800 with a true sizes value. Expect about 260 KB less on the laptop for the three tall covers and no change on the iPhone. For the phone, crop the tall covers to the part the card shows (guess, not tried).

### P1-load-10 · Every page: things fetched from other people's servers · both · effort M · KEEP
- problem: Pages wait on or call outside addresses they do not need yet.
- evidence: The Unilever mark in the home hero is fetched on every route, because the still hero is in the page even on a game or case file: 12 KB from cdn.simpleicons.org at Medium priority in the first 0.2 s on several phone routes. The Reelationships case file opens its live app at once: 306 KB from lovable.app starting at 0.50 s, including a call to its trackevents address. Home asks api.github.com for the photo list on arrival, although the list is already in the build. Chhat fetches its code font from Google (32 KB).
- change: Leave the src of the Unilever mark out of the still hero so only the home page asks for it. Show a still of the prototype with a button Open the live prototype, and load it on a press. Ask GitHub for new photos only when the photo strip comes near. Cut JetBrains Mono into media/type like the other fonts (it is openly licensed).
- files: src/components/Hero.jsx:58, src/static.jsx, src/pages/Project.jsx:177-184, src/components/PhotoStrip.jsx, src/pages/Chhat.jsx:151, tools/type.mjs
- gain: One connection and 12 KB less on every deep link, 306 KB less on Reelationships, and no visitor tracking by lovable.app before they choose it. In the A/B test, having the mark at hand moved the phone's main picture from 480 to 440 ms, which is within the noise.
- proof: trace.cjs on #/play, #/p/reelationships and #/chhat: no outside address before a press, apart from the name's font.
- risk: The owner may prefer the prototype running by itself, so ask. The name's font (NEMESYS) has to stay on its own server because its licence is not open.
- **reviewer:** A tidy and private change with little speed in it. Starting the prototype on a press changes how that page feels, so the owner decides.
- **do this instead / also:** Do the Unilever mark, the GitHub list and the font now. Ask about the prototype.

### P1-load-11 · Home and arcade hall: the next likely screen · both · effort S · KEEP
- problem: After a page settles, the site fetches the case file and arcade code ahead, but nothing for REDLINE, which has the brightest links on the page. A phone has no pointer hovering first, so everything starts at the tap.
- evidence: main.jsx, last line: warm('/p/') and warm('/arcade') 3.5 s after load, about 7 KB in all. With P1-load-1 in place the phone still needs 0.83 s from tap to menu. The menu's own files are 77 KB (menu 35, tracks 28, rules 14).
- change: After P1-load-1, also fetch REDLINE's menu, tracks and rules when home or the arcade hall is idle and the film has arrived. Fetch only: do not run them. Never fetch the 487 KB engine or three.js on a guess: that stays with the finger or the pointer, as now. Skip it on a line judged slow (P1-load-6).
- files: src/main.jsx, src/App.jsx warm(), src/lib/chunks.js
- gain: About 0.2 to 0.3 s less from tap to menu on the phone (guess). Costs 77 KB for those who never play.
- proof: hopl.cjs for the phone with a 6.5 s wait on home: aim under 600 ms.
- risk: Must come after P1-load-1. Before it, running the menu's file would freeze the home page for up to 2 seconds on a phone.
- **reviewer:** Right to put last. It only helps after P1-load-1, because running the menu file today freezes the page. The gain is a guess.
- **do this instead / also:** Fetch only, and let P1-load-12 measure whether it helps before keeping it.

### P1-load-12 · Whole site: a budget that is checked · both · effort S · CHANGE
- problem: Loading has no agreed limits, so it can slip back with any release. The site changes many times a day.
- evidence: The brief itself carried an old belief that three.js is the 487 KB file. The stored laptop baseline (perf-after.txt) still shows home fetching the engine, which it no longer does.
- change: Add one script to tools/review that opens every route as phone and laptop against a local copy and fails when a screen goes over its line. Take the lines from the summary: main picture time, kilobytes before the first press, longest block, and no outside addresses. Print the build's file sizes by what is in them, so the engine and three.js are named. Write down what was measured and rejected (trimming three.js, a service worker, H.265, splitting off Suzuka) so nobody spends a day on it again.
- files: new /home/user/home/src/tools/review/load-budget.cjs (from P1-load/trace.cjs, tl.cjs, hop.cjs, an.mjs and srv.mjs), package.json
- gain: Keeps the gains. No speed by itself.
- proof: It passes after items 1, 2 and 5. Undo item 2 on purpose and it must fail.
- risk: Times wobble on a busy machine: use the middle of three runs, and be strict on kilobytes and priorities, loose on milliseconds.
- **reviewer:** Needed, and too late in the list. Several headline numbers in these plans did not repeat on a quiet machine, so without a fixed script nobody can prove a gain.
- **do this instead / also:** Do it first. Middle of five runs in changing order. Strict on kilobytes, priorities, counts and longest block, loose on milliseconds. Include a run with a remembered race and one arrival straight at each game.


## P2-redline

### P2-redline-1 · Redline menu, opening Tokyo · both · effort L · CHANGE
- problem: Nothing of the menu's picture shows until all of Tokyo is laid. Most of that work is streets the menu does not show, except a few far towers.
- evidence: Page processor time to the first picture, unslowed, development build (menu.cjs): phone layout 9.3 s with the streets, 4.2 s without; laptop 11.1 s and 5.6 s. The phone profile (open-ph1.json) puts 5.6 s in buildStreets (render/tokyo/streets.js), 1.4 s in buildMarks and 1.1 s in buildTrack. Slowed 4x on the live build: 'redline laid' at 48.9 s, 'open' at 53.3 s, on a busy machine. The baseline watched only 12 s of this. Pictures with and without streets: rv/plan/P2-redline/menu-sheet.jpg. Only a few far towers differ.
- change: Open in two parts. Part 1 lays the road, the landmarks (Daikoku, bridge, Tower, wheel) and the player's car, then opens the menu. Part 2 lays the streets in slices of about 6 ms behind the running menu, and pauses while somebody touches the screen. In render/tokyo/index.js the build already yields between marks and streets. createPlace needs a 'good enough to show' mark that openRedline waits for, and the tiles of S, F and G laid so far must be turned into meshes at that point. Fade the far towers in. Drive waits for part 2 with the existing 'want' path and a progress line. Do the same split for the other maps if it costs nothing.
- files: game/engine.js (openRedline), game/render/place.js (build, some), game/render/tokyo/index.js, game/Shell.jsx (Drive waiting)
- gain: First picture in about half the processor time: 9.3 to 4.2 s on the phone layout, 11.1 to 5.6 s on the laptop layout. On a phone slowed 4x, roughly 53 s down to about 25 s (estimate).
- proof: menu.cjs and opent.cjs before and after: time of the 'redline open' mark and processor time. Pressing Drive at once must still start, with nothing missing. Compare Shibuya pictures.
- risk: Some city code expects everything to be finished (signs list, air.bake, city.done). Pressing Drive very early still waits about as long as today.
- **reviewer:** 'Nothing of the picture shows' is not right. Shell.jsx:390 already shows media/redline/tokyo.webp, a photograph of this same yard with the car, until the engine is ready. So this buys a live picture sooner, not a first picture. On a quiet machine at full speed I got the first live picture at 11.1 s (phone layout) and 12.1 s (laptop), with the city laid at 8.2 and 9.2 s. The rest includes a wait for the card, capped at 2.5 s, that hits its cap here because the processor draws. 'About 25 s' was measured on a busy machine slowed 4 times and says little about the owner's kit. Drive would wait just as long. It is the largest and riskiest item, and it touches the same files as items 2 and 3.
- **do this instead / also:** Priority 2, after items 2, 3 and P1-load-3. First cut the total: profile buildStreets, buildMarks and buildTrack by function and fix the few hot loops, which helps Drive as well. Then split only if the owner's own laptop and phone still take more than about 3 s. Note that on the laptop the missing towers are a visible block of skyline on the left, so they must fade in.

### P2-redline-2 · Redline menu, opening · both · effort M · CHANGE
- problem: The longest single freeze after loading is one block that builds the player's car, three rivals, six kinds of traffic, the police view and the cabin in one go, although the menu shows one car.
- evidence: Profile, phone layout, unslowed: one 1503 ms task at 11.1 s. createWorld takes 1000 ms of it, buildCar 749 ms and buildTraffic 224 ms (lt.cjs on open-ph1.json). On the live build slowed 4x the same moment is a 1912 ms task. Source: render/world.js lines 88 to 104, all inside createWorld.
- change: Build only the player's car before the first picture. Turn rivals, traffic, police and cabin into steps: one car per slice, and each car split at the surf and mirror stages, because one car can take over 100 ms slowed 4x. Run them from the 'extras' list that engine.stock() already works through. stocking(true) must finish them before Drive starts. Also build the other cars' shapes while idle, so that picking one is instant.
- files: game/render/world.js, game/render/vehicles.js (createVehicle, once), game/render/marques.js, game/engine.js (stock)
- gain: The 1.0 to 1.5 s block should fall to one car, about 0.1 to 0.2 s (estimate). Picking a car slowed 4x now blocks 69 to 225 ms and would become a colour change.
- proof: opent.cjs: no task over 100 ms unslowed after the page's own start. act.cjs on the phone slowed 4x: no block over 60 ms when pressing a car.
- risk: A race started within a second must not find a rival missing. Keep the wait in stocking().
- **reviewer:** The block is there, but the 1.5 s came from a profiled development build. In the production build on a quiet machine the same block took 375 ms on the phone layout and 344 ms on the laptop layout. It happens while the still is up and the menu already works. It is still the longest script block after loading.
- **do this instead / also:** Keep the plan and restate the gain: from about 350 ms to about 100 ms here. Do it together with or after the coming car redesign, which rewrites the same vehicles.js. Proof: no race can start with a rival missing.

### P2-redline-3 · Redline, all of it, worst in Tokyo · both · effort S · CHANGE
- problem: The page keeps a second copy of every shape after the graphics card has it, and keeps every canvas the signs were drawn on. On an iPhone this can get the tab closed.
- evidence: Phone layout with everything handed over (full.cjs): script heap 391 MB, 13 canvases 171 MB, drawings 239 MB, screen buffers 62 MB, shapes on the card 217 MB, about 1080 MB in all. The heap snapshot shows 314 MB of it is plain array data. Foxfire holds 21 MB of heap and Suzuka 77 MB. Tried: letting go of the arrays of the place's still geometry after upload took the heap from 391 to 179 MB, with the compared test picture identical to the last pixel (try-1.diff).
- change: At the end of build() in place.js, give every still attribute and index an onUpload that drops its array. Skip instanced and dynamic ones, and compute the bounding sphere first. After upload() shrink the canvas to 1x1 for drawings that never change again; leave the moving screens and the cockpit alone. Later step: store normals as signed bytes and colours as half floats, which should bring the 217 MB on the card to about half (guess).
- files: game/render/place.js (build, upload)
- gain: 212 MB less, measured. About 150 MB more from the canvases (sum of their sizes, not tried).
- proof: full.cjs before and after, and identical pictures at Shibuya, bridge and Tower. Then change map twice and drive through a tunnel to another map: no error and no empty shapes.
- risk: Anything that reads a place's shapes after upload would fail, for example shapes the next map borrows from the shared kit. Test every map change. After a graphics reset the engine rebuilds from scratch, so that is safe.
- **reviewer:** The change as tried crashes. I ran it through the maps: Tokyo, Suzuka, back to Tokyo stops with 'Cannot read properties of null (reading byteLength)'. The unpatched build does the same trip fine. Cause: parked.js:176 keeps car models for the next build and shares their arrays, and people.js:21 has a similar store. With the arrays dropped, a rebuilt Tokyo has nothing to send to the card. The memory itself is real: in Tokyo I measured 62 MB plus 317 MB of arrays. In Suzuka that falls to 23 plus 55, so it is not a leak.
- **do this instead / also:** Drop arrays only for the merged tiles in P.statics and the road, never for anything that came from a kept model. Set bounding spheres first. Leave the canvas shrinking to a second step, because several sheets are also kept between maps. Proof: REV/maps.cjs through Suzuka, Tokyo, Pass, Tokyo without an error and with equal pictures, plus the tunnel drive. Measure memory with the browser's Runtime.getHeapUsage: performance.memory only gives rounded, stale values (it said 391 MB on all three maps).

### P2-redline-4 · Redline, Tokyo · phone · effort M · CHANGE
- problem: The phone gets nearly the same sign sheets as the laptop, for a picture 654 pixels wide.
- evidence: Phone drawings on the card: 4096x2048 (43 MB), 2048x3456 (36), 2048x2400 (25), three of 2048x2048 (64), ground mask 2640x2040 (20.5), 2048x1280 (13). 239 to 242 MB in all. Suzuka uses 79 to 87 MB, Foxfire 12 to 23 MB. Tried halving every sheet over 1.5 million points: 237 to 86 MB. Same view side by side, full then half, at the crossing and Akihabara: rv/plan/P2-redline/half.jpg. I can see no difference at that size.
- change: Draw the sheets at half size on phones from the start: pass a scale to the makers in city.js (atlasSteps), tokyo/signs.js, tokyo/eastart.js, kit/signs.js, kit/frontsheet.js, kit/clutter-art.js and kit/gantry.js. This saves drawing time too. Keep the ground mask full size if the shoreline shows steps, and give it one channel instead of four.
- files: game/render/city.js, game/render/track3d.js (groundMask), game/render/tokyo/signs.js, tokyo/eastart.js, tokyo/kit/{signs,frontsheet,clutter-art,gantry}.js
- gain: About 150 MB less on the card, about 125 MB less canvas, less to upload when opening.
- proof: scene.cjs for the memory. pic.cjs pairs at Shibuya and Akihabara, plus the photo stop close to a sign, which is the hardest case.
- risk: Small letters may be soft in the photo mode close to a wall. Look at that before deciding; three quarters size is the fallback.
- **reviewer:** The side by side does look the same, but it was taken at 654 by 1,099 points. A quick iPhone climbs to about 1.15 million points, about 1.26 times sharper each way, and only two views were compared.
- **do this instead / also:** Do it after item 3, and halve only the sheets over 2,048 wide first. Compare at the top size, upright and on its side, plus the photo stop close to a wall. Use three quarters where letters go soft.

### P2-redline-5 · Redline, menu and driving · both · effort S · KEEP
- problem: Two full-size multisampled pictures are kept where one is needed. The last pass tells three.js to swap buffers after it has drawn to the screen, so the scene is drawn into a different one every other frame.
- evidence: Render buffers (scene.cjs): laptop AUTO as a strong card 343.9 MB, with every full-size buffer there twice (99.2 + 49.6 + 12.4 MB each, plus a 24.8 MB picture). Phone 38.9 MB. ShaderPass has needsSwap = true (render/post.js, 'const fin'). Tried fin.needsSwap = false: phone 38.9 to 19.6 MB, picture identical to the last pixel.
- change: Add 'fin.needsSwap = false' after making the last pass. The cockpit pass still swaps by itself; the second buffer then exists only for those who sit in the car.
- files: game/render/post.js
- gain: 186 MB of graphics memory on the laptop (from the sizes above), about 25 MB on the phone. Changing sharpness also makes one new buffer instead of two.
- proof: scene.cjs rbMB before and after, pictures from outside and from the cockpit, npm tests including white.test.mjs.
- risk: Very low. Check the cockpit view and the rear mirrors, which use the swap.
- **reviewer:** Checked in post.js and cockpit.js: the last pass is a ShaderPass, which swaps, and nothing in the game reads the spare buffer. The sizes add up to 186 MB on the laptop layout and about 19 MB on the phone here (38.9 down to 19.6). The cockpit pass still swaps once a frame, so that view keeps both.
- **do this instead / also:** Say 19 MB for the phone at this size, about 25 only at the sharpest step. Ship it first of the Redline items, with cockpit and mirror photographs.

### P2-redline-6 · Redline, menu and driving on the iPhone · phone · effort S · KEEP
- problem: Safari is not expected to lend the graphics clock, so the sharpness is guessed from the gaps between frames. In Low Power Mode the phone shows 30 a second whatever is drawn. The game takes that for a slow card and blurs itself for half a second, again every 30 s. A warm phone hunts up and down for minutes.
- evidence: govern.js run as it is with a made-up iPhone (gov.mjs, 3 minutes). Low Power Mode: 12 changes, 0.72 to 0.35 to 0.72 million points every 30 s. Warm: 23 changes, for example 1.15 to 0.54. Hot: 20 changes. A quick phone needs 7.6 s to reach its 1.15 million points, so the menu starts soft. With the fix below: 2, 10 and 12 changes, and no drop below the level that held before. All existing cases in test/govern.test.mjs still pass (govern-try.diff).
- change: Three things in govern.js, all without a clock only. If getting smaller did not help and the gap is 30 to 36 ms, take it as the screen's own pace and leave the picture alone until gaps drop under 28 ms. After a step up that was too much, go back to the size that held, not to a guess from a doubled gap. Remember the size that held (localStorage, per phone and quality) and start there next time. Add Low Power Mode, warm and hot phones to the test.
- files: game/govern.js, game/engine.js (limits, first), test/govern.test.mjs
- gain: No more blur flashes, about half the changes on a warm phone, and the sharp picture at once from the second visit on.
- proof: gov.mjs and govern.test.mjs. On the owner's iPhone: play one minute with Low Power Mode on and watch for the picture going soft.
- risk: A phone that is truly stuck at 30 because of its card would stay at the size it had. It has been tried smaller once by then, so little is lost.
- **reviewer:** Confirmed by running today's govern.js: at a steady 30 a second it changes size every 30 s for ever, down to half the width and back. With the tried change: 2 changes instead of 8, the warm phone settles, and the existing test passes. A card that truly needs 30 ms keeps its size, which today it reaches anyway.
- **do this instead / also:** Add a way to tell the governor that a slower rate is on purpose. In my run a menu held at 30 (item 12) still made it blur, 6 changes with the fix and 8 without. Remember the good size per phone and per way of holding it.

### P2-redline-7 · Redline driving on a fast laptop screen, and the Graphics choice · desktop · effort M · UNPROVEN
- problem: The game allows the card 13 ms per picture whatever the screen. On 120, 165 or 240 Hz that lets frames alternate between two lengths, which feels rougher than a steady lower rate. Also, HIGH is less sharp than AUTO on a strong card.
- evidence: Simulated card whose cost swings 25 percent between places (src/hz.mjs), one minute. At 240 Hz today: 4709 frames of 8.3 ms mixed with 1661 of 12.5 ms, 548 uneven steps a minute. With the budget taken from the screen (120 a second, 6.5 ms): 0 uneven steps, but 2.24 instead of 3.25 million points if the card really costs that much. Measured sizes in a 1707x1067 window at 1.5: AUTO as RTX 4070 is 2280x1425, HIGH is 1959x1224, the full screen is 2560x1600 (config.js QUALITY.high 2.4 million points with no climbing, against 1.25 x 2.6 for AUTO).
- change: Measure the screen's rate from the shortest steady gaps. Aim for the highest even share of it that is 120 or less (240 to 120, 165 to 82, 144 to 72, 120 to 120) and draw only on those refreshes. Budget is about 78 percent of that time. Never go below one point per page pixel just to be faster than 60; take the next lower even rate instead. Let HIGH start at 4.1 million points on a strong card, with the same governor under it.
- files: game/engine.js (frame, limits, first), game/govern.js, game/config.js (QUALITY.high), test/govern.test.mjs
- gain: Even frames on fast screens, less fan noise at 240 Hz, and HIGH that is truly the sharpest.
- proof: hz.mjs shows 0 uneven steps. On the laptop use speed.html and a gap histogram in game.stats(), on both graphics chips.
- risk: The real cost on the RTX 4070 is unknown here, so the numbers for that card are assumptions until speed.html is run on it. The game steps at 120 a second and blends, so the driving feel does not change.
- **reviewer:** The uneven steps come from an invented card cost. The change would take the picture from 3.25 to 2.24 million points at 240 Hz if that cost were true, and the owner asked to keep the look. An existing test also demands full sharpness at 240 Hz.
- **do this instead / also:** First ask the owner to open speed.html once on each chip and send the numbers. The one part to do now: let HIGH start no lower than AUTO on a strong card, still under the governor.

### P2-redline-8 · Redline on Intel graphics · desktop · effort M · CHANGE
- problem: The governor can only shrink the picture. The shapes cost the same at every size, so a small chip loses sharpness for work that sharpness does not touch, and then falls straight to LOW.
- evidence: Laptop at Shibuya: 342 draws and 1944k triangles, of which the wet-road mirror is 113 draws and 822k. Tower 201 draws and 1375k, bridge 202 and 756k, Daikoku 230 and 1549k. LOW roughly halves this by dropping the mirror: Tower 119 and 696k. In the mirror, parked cars alone are 127k triangles against 6k in the real view (tris-lap.txt). My reading is that the mirror's cut near plane no longer throws out what stands behind the lens (inference). With an assumed 2 ms plus 9 ms per million points, Intel ends at 1.01 million points on a 4.1 million point screen.
- change: First, hide what lies wholly behind the mirrored lens before drawing the mirror, and use the far version of parked cars there. Second, give the governor rungs before LOW: mirror picture every second frame, then mirror reach 420 to 220 m, then mirror off. Choose a rung when shrinking the picture brings less than half the expected saving. Third, when the card is named Intel, show one plain line in Graphics: 'This browser runs on the small graphics chip. In Windows, Settings, Display, Graphics, set this browser to High performance.'
- files: game/render/world.js (renderMirror, cull), game/render/tokyo/blocks.js (sort), game/render/tokyo/kit/parked.js, game/govern.js, game/engine.js, game/Shell.jsx
- gain: Up to about 120k triangles off the mirror at once with no visible change, and a sharper picture on Intel for the same time (how much is a guess).
- proof: tris.cjs: parked cars in the mirror near the count in the main view. Pictures of the wet road identical. speed.html on the Intel chip before and after.
- risk: A mirror drawn every second frame can shimmer at speed. Look at it on the laptop before keeping that rung.
- **reviewer:** The count is right: 127k triangles of parked cars in the mirror against 6k in the view. The gain on Intel is a guess, and a mirror drawn every second frame will shimmer on wet asphalt at speed, which is the look of the game.
- **do this instead / also:** Do the first part: decide what the mirror draws with the mirrored camera's ordinary near plane, before it is bent to the road. Add the plain line about Windows graphics settings. Drop the every second frame step. A shorter mirror reach before LOW is worth trying on the laptop.

### P2-redline-9 · Redline, every full-size picture · both · effort S · UNPROVEN
- problem: The scene and the mirror are kept in 8 bytes a point with an alpha channel nobody reads. On chips that share memory with the processor, moving those bytes is often the limit.
- evidence: At AUTO on the laptop the 4x colour buffer is 99.2 MB. Tried R11F_G11F_B10F for scene and mirror (try-3.diff): colour buffer 30.9 to 15.4 MB at 1272x795. The pictures look the same at Shibuya, bridge and Tower: mean difference 0.7 to 1.2 of 255, and at the Tower 0.3 percent of points differ by more than 12, nearly all on the turning wheel. Side by side with the difference 8 times brighter: rv/plan/P2-redline/fmt.jpg.
- change: Set internalFormat R11F_G11F_B10F with RGBFormat on the scene, mirror and glow targets. At start draw into a 4x4 one and check the framebuffer; if the browser says no, keep the present format.
- files: game/render/post.js, game/render/world.js (sizeMirror), one small check in game/engine.js
- gain: Half the colour bytes per frame and half that memory. Expected 5 to 15 percent more room on Intel and on the phone (guess).
- proof: scene.cjs memory, pic.cjs pairs in clear, rain, dawn and tunnel. Look for bands in the dark sky at full brightness on the laptop.
- risk: Whether iPhone Safari can draw into this format is not known here, hence the check. Fine bands in the sky are possible, though the last pass adds a grain of noise against them.
- **reviewer:** The memory halves, that is arithmetic. The 5 to 15 percent is a guess and cannot be measured here. Iphone support is unknown, and fine bands in a dark sky are what this format is known for.
- **do this instead / also:** Build it behind an address switch, have the owner compare speed.html and the night sky on both machines, then decide.

### P2-redline-10 · Redline driving · both · effort M · CHANGE
- problem: The page's own work per frame is larger than it needs to be and leaves a lot of garbage. At 120 frames and more this shows up as small hitches.
- evidence: frame.cjs at Shibuya, drawing calls switched off, busy machine. Laptop 6.7 ms of script and 443 KB of garbage a frame; phone 7.5 ms and 273 KB; laptop cockpit in rain 9.2 ms and 508 KB. Biggest sources: sort in tokyo/blocks.js 99 KB, Math.hypot 60 KB, matrices of the whole scene walked again for every picture taken (0.8 ms). Tried matrices once a frame and plain square roots in three hot loops (try-5.diff): 5.9 ms and 282 KB. Pictures nearly the same: 55 to 1963 of 1 million points differ, not yet explained.
- change: Take try-5: scene.matrixWorldAutoUpdate off, one updateMatrixWorld at the end of world.finish, no Math.hypot in cull, the yard's sort and hung. Then keep still groups out of the matrix walk, let warm.look walk only what is new instead of the whole scene every frame, reuse the tick object instead of copying it, and send the dials at a fixed 20 to 30 a second instead of every third frame, which is 80 a second at 240 Hz.
- files: game/render/world.js, game/render/tokyo/blocks.js, game/render/tokyo/index.js, game/render/warm.js, game/engine.js (emitTick, frame)
- gain: Measured: 12 percent less script and 36 percent less garbage from the first step. The rest perhaps 1 ms more (guess).
- proof: frame.cjs before and after at Shibuya and in the cockpit in rain. Pictures equal, with the few differing points explained.
- risk: Something moved after the matrices are set would lag one frame. The differing points may be exactly that; find out before shipping.
- **reviewer:** Twelve percent less script is worth having, but up to 1,963 points of the picture differ and nobody knows why. Turning off the automatic matrices can leave things one frame behind, which shows as trembling in mirrors and cockpit.
- **do this instead / also:** Take the square roots and the garbage changes now, they carry no such risk. Hold the matrix part until the differing points are explained in the cockpit, in rain and on a turn.

### P2-redline-11 · Pressing Drive in the Redline menu · phone · effort M · KEEP
- problem: The moment you press Drive the music player loads its song, right as the first metres are driven, and the picture freezes.
- evidence: Phone slowed 4x: longest frame after Drive 584 to 600 ms, with blocks of 499 to 569 ms and 203 to 335 ms (act.cjs). In the profile the longest block is mostly YouTube's own code (loadNewVideoConfig, 246 ms) and the second is our page redrawing itself plus a frame. Unslowed the worst frame is 113 ms, and driving after that has no long task.
- change: Have the song cued (loaded, not playing) while the menu stands idle, so Drive only says play. If it is not ready within the press, begin with our own track and change over later. Mount the driving display hidden in the menu so that Drive does not build it. Hold the first picture of the drive until the switch is done, then fade in.
- files: game/songs.js, game/SongPanel.jsx, game/Shell.jsx (begin)
- gain: Longest freeze on Drive from about 600 to under 150 ms on a phone slowed 4x (estimate).
- proof: act.cjs on the phone slowed 4x: longest frame after Drive. The song still starts by itself on the owner's iPhone.
- risk: Browsers only allow sound after a press, so the play call must stay inside the press itself. Cueing early costs data for people who never drive.
- **reviewer:** The cause was read from a profile and the first metres are the worst moment for a freeze. I did not re-run it.
- **do this instead / also:** Cue the song only once the menu has been touched, so nobody who only looks pays for it. The play call stays inside the press. Prove on the owner's iPhone. It touches Shell.jsx, so after the phone round.

### P2-redline-12 · Redline menu left open · phone · effort S · CHANGE
- problem: The menu draws the full showroom 60 times a second for as long as it is open, even with nobody touching it. That is heat and battery spent before the first drive.
- evidence: engine.js: EVERY.watch is 1000/60 for anything nobody steers, with no idle state. One menu frame: phone 129 draws and 448k triangles, laptop 229 draws and 1070k with the mirror. The camera only drifts slowly (world.js showroom, 0.42 x sin(clock x 0.16)). Pause already stops drawing.
- change: On a phone draw the menu 30 times a second once nobody has touched it for 5 s, and go back to 60 on the first touch. After a minute without a touch, hold the picture still. On the laptop, 30 a second only after a minute. Add a 'Save battery' choice in Graphics on phones: 30 steady frames while driving, on by itself when item 6 finds the screen held at 30.
- files: game/engine.js (frame, EVERY), game/Shell.jsx (touch signal, Graphics choice)
- gain: Half the menu's graphics work after 5 s and none after a minute.
- proof: Count drawn frames over 90 s in the menu with no touch: about 60 a second, then 30, then 0. On the owner's phone: is it still cool after two minutes in the menu.
- risk: The drift may look a little less smooth at 30. If it does, slow the drift.
- **reviewer:** As written it would blur the picture: without the graphics clock the governor takes 30 a second for a slow card. In my simulation the menu fell to less than half its points within a second. stock() also works once per drawn frame, so a held picture would stop the rest of the city from arriving.
- **do this instead / also:** Only after item 6 has its 'slow on purpose' signal. Finish stocking first, then slow down. Hold the governor still meanwhile.


## P3-games

### P3-games-1 · KAZE (#/arcade/kaze), title and play · both · effort M · CHANGE
- problem: The game paints the ink for the next finishing stroke while you play. The painter is allowed 3 ms a frame but its single steps are far longer, so frames are dropped in the middle of a fight. The brush shapes for the first sword cut are also made at the moment of the cut.
- evidence: Laptop size, 14 s of the test player fighting, drawing calls left out: 33 frames over 25 ms and a worst of 141 ms with the ink work, against 3 and 47 ms with cine.idle switched off (abl.cjs, one run each). Phone size slowed 4 times: cine.idle took 2,914 of 5,221 ms of tick time in 8 s of play. The ink job alone at full speed: 38 to 46 steps, 527 to 566 ms in total at laptop size with 15 to 17 steps over 8 ms and a worst of 101 ms; 175 to 228 ms at phone size with a worst of 35 ms (inkbench.mjs). Callers: games/kaze/render.js:137, cine.js:29, kill.js:83 and 166. The first cut calls brushMask (brush.js:191, 1100x190) and gave frames of 183 and 188 ms on the slowed phone.
- change: Move inkJob and inkSheet (bristle.js) into a Web Worker that returns finished pixel buffers by transfer; the game only does one putImageData or drawImage when a sheet arrives. The game already lets a foe fall on the road when the ink is not ready, so a late sheet is safe. Boss finishes currently force the work (kill.js:84, cine.js duel work 400): start those when the duel is announced. Build the brush masks and paper noise tiles in the same worker on the title page. If workers are missing, fall back to today's path with yields after every few rows. Same seeds, so the same pictures.
- files: src/games/kaze/kill.js, bristle.js, brush.js, cine.js, render.js, one new worker file, and the build script for the worker entry
- gain: Measured ceiling at laptop size: late frames from 33 to about 3 in 14 s. On a phone, more than half of the script time in play leaves the main thread.
- proof: Rerun abl.cjs kaze: with the worker the figures should match the run with ink work off. Rerun prof.cjs with STUB=1 at phone size: no tick over 30 ms, first cut included. Compare one finishing picture per boss before and after, pixel for pixel, with the same seed.
- risk: The drawing helpers must not touch the page inside the worker. A copy of each sheet uses memory for a moment. A boss finish must never start without its sheet.
- **reviewer:** The cause is right, the size is overstated. In the same test at laptop size I got 5, 9 and 12 late frames with the ink on (worst 40 to 52 ms) and 2 and 3 with it off (worst 29 and 30), not 33 against 3 and 141 ms. Longest single ink step: 64 ms, not 101. It matters more on a slow phone.
- **do this instead / also:** Step one, small: break the long steps at every few rows, never start a step inside a fight unless the finish is near, and make the first cut's brush shapes on the title page. Measure five runs. Build the worker only if steps over 8 ms are left.

### P3-games-2 · KAZE, walking and running · both · effort M · KEEP
- problem: He glides at 60 positions a second but his running figure changes only about 8.7 times a second. Between drawings the planted foot is held still by leaning the whole figure over it, so the body tips and snaps back at each new drawing. This is the main reason the movement looks held up and not flowing.
- evidence: run.json: 8 drawings in 0.92 s, holds of 94 to 141 ms, stride 198. Walk, stalk and run with sword are at 8.4 to 8.7 a second, foe walk 7.6, foe charge 8.7. Foot planting is plant() in games/kaze/actors.js. Computed from stride and body height, not measured: about plus or minus 14 units of slide per drawing, or about 7 degrees of lean. Trial bake of run at 16 even drawings in my private copy: rv/plan/P3-games/run16.png. Faces, hat and scarf come out in the same hand; the baker already poses 24 steps and only paints the picked ones.
- change: Paint 16 drawings a cycle instead of 8 for the ronin's run, run with sword, walk and stalk, and for the foes' walk and charge. It is a change to the pick lists RUNHELD and WALKHELD (src/tools/kaze-anim/clips_k_ren.py:112 to 116, and gaits.stroll), then a new bake and merge. Keep the cycle length, the stride, the slashes, their holds, the faces and the wind exactly as they are: strong held poses in the blows are good style, held legs are not.
- files: src/tools/kaze-anim/clips_k_ren.py, gaits.py and the foe clip lists, the figure packs in the kaze media folder
- gain: About 17 drawings a second in every gait, and half the lean and half the snap. Cost measured for run: 52 to 102 KB in the large set and 21 to 42 KB in the small set. For all six gaits that is about 300 KB and 130 KB more (estimate).
- proof: Record drawing changes with motion.cjs and man.mjs: intervals near 57 ms, none over 75 ms at a steady 60. Film the same run before and after at full speed and let the owner choose. Check the feet do not slide on the ground.
- risk: Larger packs, so ship with P3-games-8. The rhythm of long and short holds goes away in the run; if the owner misses the snap, 12 drawings is the middle way. The dust and step sounds must stay on the foot contacts.
- **reviewer:** The trial sheet looks right: same face, hat, scarf and brush. The pick lists are where the plan says, but in more than one place.
- **do this instead / also:** Edit all the copies: gaits.py:52-53, clips_k_ren.py and clips_k_r_split.py:86. Bake the run only, put it in the game, and let the owner choose between 8, 12 and 16 before baking the other gaits. Compare step sounds and dust with the feet.

### P3-games-3 · KAZE, camera and blows that land · both · effort S · KEEP
- problem: Three jolts in the movement. The camera changes direction in a single frame when he turns round. When a blow stops time, both men jump back by part of a step. The short slow motion after a parry counts frames, so it lasts half as long on a 120 Hz screen.
- evidence: Recorded frame by frame at 1440x810 (m-run.json, m-fight.json). Turning at full run: camera speed goes from +254 to -424 units a second in one frame while he slides 16 px a frame across the page. At hits the blend falls from 0.99 to 0 and he steps back 6.5 px; foes step back 0.6 to 5.2 px. Causes: one plain ease of 3.2 a second towards a target that flips with his facing (games/kaze/render.js:82 to 101); this.acc = 0 during hitstop (index.jsx:85); slowF = 5 counted down per frame (index.jsx:84, 108, 109). Key to first cut drawing is 12 to 15 ms, so the input needs no work.
- change: Give the camera a speed of its own with a critically damped spring of about 0.36 s for x, the same method for y and zoom, and ease the look-ahead over about 0.25 s when he turns. During hitstop keep the blend where it was instead of setting it to 0. Turn slowF into seconds (0.083 s). Keep the strength of every hitstop and shake.
- files: src/games/kaze/render.js, src/games/kaze/index.jsx
- gain: In a small model (cam.mjs) the largest camera speed change in one frame falls from 670 to 138 units a second with the 0.36 s spring, before easing the look-ahead. The top slide only falls from 14.9 to 13.4 px a frame, so the gain is a soft start, not a slower camera. Step back at hits: none. Slow motion is equal on 60 and 120 Hz.
- proof: Rerun motion.cjs and man.mjs: no camera speed change over 200 units a second in one frame outside a cut, no backward step in the list of stops, and the slow motion lasts the same time with the page driven at 60 and 120.
- risk: A slower camera can show less road ahead in a dash; keep the view limits and check the dash and the arena edges. Snap the camera without the spring on a new chapter.
- **reviewer:** All three causes are in the code: acc set to 0 during a stop (index.jsx:85), slowF counted per frame, and a camera target that flips with p.face. A 120 Hz screen is really drawn at 120 here, so the slow motion does halve.
- **do this instead / also:** Use the spring for walking only. Keep today's easing in standoffs, duels and cut scenes, whose framing was tuned by eye. Setting acc to 0 in cut scenes and while waiting is meant: change only the hitstop line.

### P3-games-4 · KAZE, KUMITE and MACHI, sharpness during play · both · effort S · CHANGE
- problem: Each of these games lowers its own sharpness when frames are late and never raises it again. A few slow seconds at the start leave a soft picture for the whole session. In KAZE the paper texture goes too.
- evidence: KAZE: games/kaze/index.jsx:68 lowers dprCap by 0.5 after 3 s over 26 ms and nothing raises it. With no drawing cost at all, the ink jobs alone took the slowed phone canvas from 590x990 to 393x660, on a screen with 3 dots per point. KUMITE: games/kumite/engine.js:106 (fine) and :109 (lowFx = true) only go down; the canvas fell from 786x1320 to 503x845 in my run with drawing on. MACHI: _govern in games/machi/game.js:797 to 811 steps pixelScale and then quality down only. ITO already recovers, so the pattern exists on the site.
- change: One small shared governor based on Ito's. Judge by the median frame of the last 2 s, not a running mean, so single hitches do not count. Ignore the first 4 s, page changes and frames where a known job ran. Step down as today, step up again after 8 s of good frames, and stop trying a level that failed twice. Change size only at a quiet moment (chapter change, between rounds, camera at rest).
- files: new src/games/govern.js, src/games/kaze/index.jsx, src/games/kumite/engine.js, src/games/machi/game.js
- gain: The full picture comes back within about 10 s of a slow start. On the KAZE phone canvas that is about 2.2 times the pixels compared with where it gets stuck.
- proof: Force 5 s of slow frames in a test, then let it run free: the canvas must return to its first size within 15 s and must not go up and down more than twice in 2 minutes. Test each of the three games.
- risk: Swinging between two sizes would be worse than a steady soft picture, which is why a failed level is remembered. A size change reallocates the canvas, so never do it during a blow.
- **reviewer:** The three games do only go down. But ITO is the wrong model: it goes up again only under 14 ms a frame, and a 60 Hz screen never gives less than 16.7, so on the iPhone ITO never recovers either. And none of the four allows for Low Power Mode: 30 a second makes each of them drop its sharpness and stay there.
- **do this instead / also:** One shared governor for KAZE, KUMITE, MACHI and ITO, built from Redline's govern.js after P2-redline-6. Test cases: 60 Hz, 120 Hz, Low Power Mode at 30, and 5 slow seconds at the start. Count drawn pictures, since KUMITE skips some on purpose.

### P3-games-5 · Night Shift (#/chill) · both · effort M · KEEP
- problem: A quiet clock page loads the whole Redline game to draw the road behind it. On a slowed phone the page freezes for seconds and the car is still not there long after the clock.
- evidence: pages/Chill.jsx renders GameCanvas in attract mode with the real engine. It costs about 660 KB of script. Phone slowed 4 times: one block of 3,464 ms without drawing and 2,977 ms with it, inside opening long tasks of 5,196 and 4,340 ms. buildMap is 2,505 ms of it. In the next 8 s another 6,400 ms went to openRedline, with buildDaikoku at 3,533 ms, and the backdrop was still not live after about 18 s. The home page already replaced the same view with a film (components/Drive.jsx, media/drive, tall film 1.6 to 2.0 MB).
- change: On phones, show the home page film as the backdrop, with its still first and rain as a light layer on top. Start the engine only when somebody changes the scene, speed or car, and fade it in over the film when it is ready. On a laptop show the still or film at once and start the engine after the page is idle. Second step, shared with Redline: write the finished map (track samples, racing line, near table) into a file at build time so buildMap is a load and not a calculation.
- files: src/pages/Chill.jsx, src/components/GameCanvas.jsx, src/components/Drive.jsx (share the film part), later the Redline map builder
- gain: On a phone that leaves the controls alone: about 660 KB of script and the 3 to 3.5 s block are gone, and the film is often already in the cache from the home page. On a laptop the first picture is immediate.
- proof: perf.cjs on #/chill at phone size: no long task over 200 ms before a tap, no Redline script in the network list, the still visible with the first paint. Then tap a scene and check the engine takes over without a black frame.
- risk: The film shows one scene, so the saved scene, speed and car choices must either start the engine or have a matching film. The switch from film to engine will jump in place; a short fade hides it. Video must be muted and inline to run by itself on the iPhone, and Low Power Mode can still block it, so keep the still.
- **reviewer:** Chill.jsx does run the full engine, and only skips it for data savers. A looping film also spends far less battery than a live 3D scene on a page people leave open for an hour.
- **do this instead / also:** Phone only in this round. On the laptop keep the live drive and only add the still at once, since desktop is largely okay. If a saved scene has no film, show its still and wait for a tap. After the phone round, because it shares Drive.jsx.

### P3-games-6 · CHHAT (#/chhat), code panel · both · effort M · CHANGE
- problem: The scrolling code panel under the picture costs more than anything else on the page. Every step of it makes the browser measure and repaint a panel holding the whole scene, about 1,645 lines.
- evidence: Phone slowed 4 times, 6 s each: 4.8 pictures a second as it is, 12.3 with the panel hidden, 7.7 with strict containment on the panel body (abl.cjs chhat). The page holds about 58,000 nodes. follow() reads body.clientHeight (pages/Chhat.jsx:55) right after writing text and classes: 892 ms of forced layout in one 8 s stretch. The lines already have content-visibility: auto (styles/chhat.css:64), so that alone is not enough. Photograph: chhat-phone.png.
- change: Keep only the lines near the window in the page: about 40 rows that are reused, moved with transform. Hold the panel height from a ResizeObserver and never read it in the loop. Move the panel only when the running line changes, at most 15 times a second. Fill the panel after the first picture has been shown. When the panel is off screen, do not touch it at all. If a reader focuses the panel to scroll it, draw the full list then.
- files: src/pages/Chhat.jsx, src/styles/chhat.css
- gain: Up to about 2.5 times the pictures a second on the slowed phone (the measured ceiling with the panel gone), and the 140 ms of colouring the code moves out of the opening.
- proof: Rerun abl.cjs chhat: the normal page should come within 10 percent of the run with the panel hidden, with layout time under 100 ms in 6 s and under 5,000 nodes. Compare photographs of the panel at four months.
- risk: Searching the page for a word only finds rows that are present. The reel version (.chhat--reel) uses the same panel at a larger size and must be checked.
- **reviewer:** The claimed 4.8 to 12.3 pictures a second did not repeat. I got 7.3 and 6.7 as it is, and 8.7 and 13.2 with the panel hidden. So the gain is between 1.2 and 2 times, and the dot picture costs as much or more: up to 3.8 s of script in 6 s. A list of reused rows is a rebuild that also touches the recording layout.
- **do this instead / also:** Priority 2, after P3-games-7's tables. Small steps first: keep the panel height from the size watcher, move it only when the line changes, 15 times a second at most, and not at all off screen. Reuse rows only if that is not enough.

### P3-games-7 · CHHAT, the dot picture · both · effort M · CHANGE
- problem: The picture itself is worked out dot by dot in script at every frame, including the glow, which the browser can do far more cheaply. It also runs at full rate on a phone for a scene that moves slowly.
- evidence: Phone slowed 4 times, no drawing cost: draw() took 3,132 ms of 8 s. render(t) was 1,488 ms of that; knee(), which calls Math.exp about 120,000 times a frame, was about 400 ms (pieces/chhat/render.js:108 and 212). Then come two blurs and an upscale to 192x208 with a small function per colour. Even with the code panel hidden the page reached only 12.3 pictures a second. buildMask makes 9,984 drawImage calls (about 90 ms) and the first fit paints twice.
- change: Replace knee() and cellHash with lookup tables. Let the canvas do the glow: draw the 96x104 picture small, blur by scaling down and up with smoothing, and add it with lighter. Keep the sky, tree and buildings between frames and redraw them only when the light or month moves enough to change a dot. Run at 24 pictures a second on phones, stop when the picture is off screen, and draw the dot mask once from one repeated row. If that is still not enough, move render(t) to a worker, which is easy because it only makes numbers.
- files: src/pieces/chhat/render.js, src/pieces/chhat/scene.js, src/pages/Chhat.jsx
- gain: Guess: draw() falls by about half, and with P3-games-6 a slowed phone holds a steady 20 to 24 pictures a second against 4.8 today.
- proof: Time draw() with prof.cjs before and after. Compare stills at 12 months against today's picture; the largest difference in a dot should be small enough that nobody can see it (under about 6 of 255), glow edges checked by eye.
- risk: The glow is the look of this piece. The canvas blur is not exactly the same as the written one, so it needs a side by side at night and in the rain. Do the tables first, they change nothing visible.
- **reviewer:** In my runs this is the larger cost of the two on Chhat. The page already limits itself to 30 pictures a second and the slowed phone reached 7, so work per picture is what counts.
- **do this instead / also:** Priority 1 for Chhat. Tables for knee and the hash, the mask drawn once, nothing drawn off screen: none of these changes a visible dot. Keep the canvas blur as a separate later step the owner looks at.

### P3-games-8 · KAZE, first download · phone · effort M · CHANGE
- problem: An iPhone gets the large laptop drawings, and close-ups for later finishes are fetched while the title is still showing.
- evidence: Phone size 393x660 with 3 dots per point, 12 s on the title: 30 files and 6,831 KB, more than the 4.8 MB on a laptop. ren.d.bin is 3,040 KB, x_ren.d.bin 1,222 KB, bandit.d.bin 1,006 KB, three atlases 260 to 339 KB each. 113 MB of drawings were already decoded on the title. The small set is chosen when the device reports 4 GB of memory or less, which Safari never reports. ren.m.bin is 1,303 KB. Photograph: kaze-title-ph.png.
- change: Choose the set by the size the figure is really drawn at on the canvas, not by memory. Start every phone on the small set so Begin works sooner, and bring in the large set only if the figure is drawn bigger than the small one can fill. Fetch in this order: title and first road drawings, first foe, the rest of the ronin, then close-ups once the first fight starts. Fetch only the first chapter's atlas on the title. Hold the decoded drawings on a phone to about 100 MB.
- files: src/games/kaze cast and pack loader, src/games/kaze/cine.js (prepare), src/tools/kaze-anim/order.mjs
- gain: If the small set is good enough: about 1.7 MB less for the ronin alone, and close to 2.5 to 3 MB on the title in place of 6.8 MB (estimate from the file sizes).
- proof: Rerun abl.cjs net: under 3 MB on the title at phone size, and no figure file requested during the first sword cut. Photograph the ronin at full size on the phone canvas with both sets, side by side, faces included.
- risk: The faces are what the owner cares about, so if the small set looks softer in the upright view, keep the large one and use only the new order. A close-up asked for too early must fall back to the road fall, as it does today.
- **reviewer:** The order of fetching is a clean gain. Moving phones to the small drawings risks exactly the faces the owner cares about, and the code says on purpose that phones get the full ones.
- **do this instead / also:** Change the order and fetch only the first chapter's scenery, keep the large set. Try the small set only as a stand in until the large one is there, compared in photographs at 3 dots a point.

### P3-games-9 · MACHI (#/arcade/machi), opening · both · effort M · KEEP
- problem: Every new visit works out the same sleeping street from nothing, in one frozen block, and then turns it into shapes in pieces larger than their own time limit.
- evidence: Phone slowed 4 times without drawing cost: 2,755 ms of long tasks in the opening, the worst 1,230 ms. With drawing by the processor here it is 13,347 ms, so about 10 s of the baseline is this machine. Inside the Game constructor (1,026 ms): sleepingBlock 479 ms, setWorld 272 ms. processDirty is given 12 ms and takes 75 to 111 ms because one chunk is the smallest step. The first drawn frame is 670 ms. In play the script is fine: median 3.1 ms, no long tasks, 72 draw calls and 89,000 triangles a frame. Call sites: games/machi/game.js:74, core/sleep.js:38.
- change: Work out the sleeping street once at build time and ship it as a small packed file (blocks, light, patches), checked against sleepingBlock() in the tests that already exist. Build the chunk meshes in a worker, nearest first, and show the street as soon as the chunks in view are ready. Until the worker exists, let the mesher pause between layers inside a chunk. Compile the shaders in parallel before the first draw, using games/warm.js.
- files: src/games/machi/core/sleep.js, src/games/machi/game.js, src/games/machi/render/engine.js, src/games/machi/test.mjs, build script
- gain: About 0.5 s of the frozen block goes with the ready-made street, and most of the meshing leaves the main thread. Target: worst block from 1,230 ms to under 300 ms on the slowed phone (estimate).
- proof: prof.cjs with STUB=1 at phone size, before and after: long tasks under 1,000 ms and none over 300 ms. The test compares the shipped street with the calculated one, block for block and light for light.
- risk: The file must be rebuilt whenever the street code changes; make the build fail if they differ. Saved streets still take the slow path for lighting.
- **reviewer:** Half a second of the same sum on every visit is waste, and the test keeps the file honest. The block is 1.2 s only at a quarter of this machine's speed.
- **do this instead / also:** Ship the ready made street and the pause inside the mesher. Leave the mesh worker out until those two are measured.

### P3-games-10 · MACHI, picture during play · both · effort S · CHANGE
- problem: The game pays for smooth edges twice and draws the full set of passes even when nothing in the street has moved.
- evidence: games/machi/render/engine.js:41 asks the page canvas for antialiasing, and :13, :14 and :680 give the scene its own 4 times antialiased target. With the finishing pass on, only one flat rectangle reaches the page canvas, so its antialiasing does nothing but use memory and a resolve. Read from the code, a balanced frame is 11 to 12 passes: reflection, scene, bright, 4 down, 3 up, sometimes blur, final. _frame draws every time.
- change: Create the renderer without canvas antialiasing. The low quality has no finishing pass and would lose its smooth edges, so give low a single 4 times target copied to the page. Redraw the wet street reflection every second frame and at half size, and drop to 30 pictures a second when the camera, tools and weather have been still for 2 s, back to full at the first touch.
- files: src/games/machi/render/engine.js, src/games/machi/game.js
- gain: Certain: the canvas multisample buffer goes, about 4 colour and depth samples per canvas pixel, or roughly 15 MB at 0.5 million pixels (computed; a phone chip may keep part of it in tile memory). About half the drawing work while someone only looks. Heat and battery gain on a phone is a guess.
- proof: Compare edges in photographs at all three qualities. Count draw calls and passes per second with the stub counter while still and while moving. Final check on the owner's iPhone: 5 minutes, watch the heat and the sharpness.
- risk: The fall to 30 must not show in petals or rain; if it does, keep the full rate whenever they are on. A reflection at half rate can trail behind a fast camera.
- **reviewer:** Turning off the canvas smoothing is sound, provided LOW gets its own smoothed target. The drop to 30 while still will trip MACHI's own governor, which acts above 24 ms, and make it blur. A half rate reflection can trail.
- **do this instead / also:** Do the smoothing part only. Leave the 30 a second part until the shared governor knows a slow rate can be on purpose.

### P3-games-11 · ITO (#/arcade/ito), opening and play · both · effort M · KEEP
- problem: The whole city, the people and the thread rules are built in one block before anything can move. In play, the page is measured again at every frame.
- evidence: Phone slowed 4 times without drawing cost: 1,707 ms of long tasks in the opening, of which one block of 1,213 ms is createIto (createCityView 434, createCast 148, createSim 145, mkFolk 125). With drawing here it is 6,763 ms, so most of the baseline is this machine. In play, games/ito/engine.js:506 reads canvas.clientWidth and clientHeight every frame after the labels were written: 313 ms of forced layout in 8 s, and the labels and pin another 392 ms. 26 draw calls and about 163,000 triangles a frame.
- change: Show the still picture of the city first, then build in steps with a pause between city, people and rules, so taps and the back button work. Store the finished city shapes in a file at build time if the steps are still over 100 ms. Keep the size from the ResizeObserver and use that number in frame(). Move the pin by transform only and write a label only when its text changes.
- files: src/games/ito/engine.js, the city and cast builders in src/games/ito, the Ito page component
- gain: Worst block from 1,213 ms to about 430 ms with the split alone (the city part), lower if the city is stored. Forced layout in play from 313 ms to about 0 in 8 s.
- proof: prof.cjs ito at phone size with STUB=1: no block over 450 ms after the split, no layout time under frame() in the profile. Same first picture as today in photographs.
- risk: A start in steps must not let the player draw a thread before the rules exist; keep the start button waiting until they do.
- **reviewer:** One block for city, people and rules, and a size read every frame, are both cheap to cure.
- **do this instead / also:** Do it as one job with P1-load-8. In play, start with the size from the watcher: small and safe.

### P3-games-12 · KUMITE (#/arcade/kumite), fight and title · both · effort S · UNPROVEN
- problem: Both fighters are drawn again stroke by stroke at every frame, also while time is stopped after a hit and nothing can have changed. The score plates are written again each frame too.
- evidence: In play at phone size: about 384 fills, 207 strokes, 36 rectangles and 24 pictures a frame, on a 786x1320 canvas. The script is light (6.4 ms a frame on the slowed phone, no long tasks), so the cost is filling shapes: with drawing on here the same stretch had 7,579 ms of long tasks in 8 s, of which 3,085 ms was drawImage. Fighters are stamped at games/kumite/render.js:169; drawHud writes about 7 filled and 6 outlined texts a frame. That the pose stays the same during a freeze is my reading of the code; I did not count the frames.
- change: Give each fighter's stamp a short key made of pose, face, cloth, size and rim colour, and draw again only when the key changes; during hitstop, the long freeze of a special and the knock out, reuse the stamp. Keep names, plates and round marks as one stored picture and draw only the bars and the timer. Trim the stamp canvas to the figure so the final copy moves fewer pixels.
- files: src/games/kumite/render.js, the figure and stamp code in src/games/kumite, its HUD drawing
- gain: During freezes nearly all of the 384 fills and 207 strokes go, which is when effects are heaviest. In normal moves the gain is the score plates and smaller copies, perhaps 10 to 20 percent (guess).
- proof: Count fills and strokes per frame with the stub counter in motion, in hitstop and at the knock out. Log how often the key was unchanged over one match before building the rest: if it is under 5 percent of frames, do only the score plates and the trim.
- risk: If the cloth keeps moving in a freeze today, the key must include it or the scarf will stop. Check the blink and the flash on a hit.
- **reviewer:** The plan itself has not counted how often a fighter's drawing stays the same, and most of the measured cost is this machine painting without a graphics chip.
- **do this instead / also:** Count first, over one match. Below 5 percent do only the stored score plates.


## S1-pages

### S1-pages-1 · Case files (#/p/<slug>), full screen and the Full screen button · desktop · effort M · CHANGE
- problem: The work is the smallest thing on the page at full screen. The two columns stop at 1680 px, the text column is wider than its text needs, and the slide floats in a tall black box. The Full screen button does not fill the screen either.
- evidence: At 2560x1440 the Ferrari slide is 1069x601 px, 17% of the screen, with 440 px empty on each side (full_p-ferrari.jpg). In real full screen it is still 1600x900 of 2560x1440, 39% (x_fullscreen_deck.jpg; measured). Causes: styles/comic.css:95 max-width 1680px with columns .82fr / 1.6fr, and pages/Project.jsx img width min(100cqw, 100cqh * ratio, 1600px). The text itself is held at 46ch (453 px) inside a 561 px panel, whose lower half is empty dots.
- change: From 1900 px wide: .cf__grid max-width none, columns minmax(24rem, 30rem) minmax(0, 1fr), text up a step (S1-pages-2), page thumbnails 104 px instead of 64. Put the arrows in the free space beside the slide instead of on top of it. In full screen let the slide use the whole stage: replace the 1600px cap with 2560px when :fullscreen, and add a 2560 wide cut of each landscape page to srcset, rendered from the PDFs already in cases/. Correct SIZES from 62vw to about 70vw at 1900 px and up, and give full screen its own value of 100vw. Show the 2560 cut only when asked for, so nothing extra loads for anybody else. Take the scan lines (body::before, z-index 90) off the slide, prototype and video: they are drawn over the owner's work.
- files: /home/user/home/src/src/styles/comic.css (94 to 164), /home/user/home/src/src/pages/Project.jsx (SIZES, page(), DeckStage), /home/user/home/src/tools/webp.py, /home/user/home/src/src/styles/site.css (body::before)
- gain: Tried: the slide becomes 1600x900 beside the text, 39% of the screen instead of 17%, 2.2 times the area (try_full_-p-ferrari.jpg). Full screen would reach about 2400x1350, close to 90%. Cost: guess 200 to 250 KB per 2560 page, only on full screen.
- proof: shots.cjs full,laptop on all ten slugs: slide width at least 1550 at 2560x1440, and in full screen at least 2300. 1440x810 and 1536x730 pictures unchanged apart from the scan lines. In the network list the 2560 file appears only in full screen.
- risk: Text decks (Zepto, Zerodha, Nothing) become 1700 px wide and only 1200 px of them show at once: cap tall pages at about 1200 px and centre them. The PDFs may hold pictures at 1600 only, so check one page before cutting all.
- **reviewer:** Real: slide is 17% of a 2560 screen and the try looks right (S1-pages/try_full_-p-ferrari.jpg). But the rule starts at 1900 px, so the owner's laptop gets nothing. Their full screen is about 1536x960 (2560 px at 1.67). I photographed that: slide 921x518, 32% of the screen, beside a half empty text panel (R-screen/s_full.jpg). In the deck's own full screen on that laptop the 1600 px cap is not even reached; there the fault is a 1600 px file on 2560 real pixels.
- **do this instead / also:** Two steps. (a) min-width 1400 and min-height 860: text column clamp(22rem, 26vw, 26rem), stage takes the rest. By sum the slide goes from 921 to about 1030 px wide at 1536x960, and 1440x810 and 1536x730 do not move. (b) from 1900 px as planned. The 2560 cuts: only for the 79 landscape pages, fetched only in full screen, for the page shown and the next one. Today's 1600 px copies of them are 9.4 MB, so expect roughly 20 MB more in the repo (guess). Check one page before cutting all. Scan lines off the work: yes.

### S1-pages-2 · Home, #/system and all site pages at full screen · desktop · effort M · CHANGE
- problem: The page is a fixed column in the middle of a big screen and the type does not grow with it. Sections look like a laptop page pasted on a wall.
- evidence: At 2560 the section boxes are 1600 px wide (1520 of content), so 520 px, 20%, is empty on each side (full_home_01.jpg to 05). The nav is 13.6 px and 56 elements are 12 px, the same as on the laptop. The hero name is 870 px wide, 34% of the window, because --fs-hero stops at 7.5rem and .hero__panel at 760px (full_home_00.jpg). Causes: site.css:594 and 595 and the --container, --gutter and --fs-* tokens in tokens.css.
- change: One block for windows from 1900 px: (a) grow rem on site pages only, html:has(main.home, main.cf, main.system, main.project) { font-size: clamp(16px, .82vw, 22px) }, so games and Night Shift keep their sizes; (b) --container: min(2240px, 94vw), --gutter: clamp(40px, 3vw, 96px); (c) hero name min(6.6vw, 11rem), panel min(46vw, 64rem), sub line 1.2rem; (d) scale the px tags (--sp-7 to --sp-9, the ink underline of 420 px, the 340 px Reddit mark) with the same factor. Reading width stays 60 to 68ch.
- files: /home/user/home/src/src/styles/tokens.css, /home/user/home/src/src/styles/site.css (594, 595, .hero*, .stats), /home/user/home/src/src/styles/comic.css (.ink-rule)
- gain: Tried: content 2086 px wide instead of 1520, tiles 679 instead of 491, name 1220 instead of 870 px and still clear of the car (try_full_-.jpg, try_full_-work.jpg). Smallest text on the page about 15 px instead of 11. Nothing extra to download except the pictures in S1-pages-4.
- proof: shots.cjs full on #/, #/system and an unknown address, compared with try_full_*.jpg: side margins under 10%, no text under 14 px, sideways scroll 0. Pictures at 1440x810 and 1536x730 pixel for pixel the same.
- risk: rem changes reach every shared part: check the nav at 1900 to 2100 px (it must not wrap) and that a game opened from home goes back to 16 px. An ultrawide 3440x1440 needs the 2240 cap. The page gets about 8% taller (8514 to about 9170 px).
- **reviewer:** The try is good at 2560: name and tiles have the right weight and the name stays clear of the car. But it again misses the owner's own full screen: at 1536x960 the case files use 1120 of 1536 px (73%) and nothing changes below 1900.
- **do this instead / also:** Keep the block for 1900 px and up. Add the same tall-window step (min-width 1400, min-height 860): --container min(1360px, 90vw), type unchanged. Put the rem rule on one class set by each page or frame (is-site, is-gaming), not on :has() for one half and a class for the other, so S3-arcade-2 and this can never both apply.

### S1-pages-3 · Home, first screen, phone upright · phone · effort S · KEEP
- problem: The first screen does not fit. The buttons land under the dock, and on a small or Safari-shortened screen none of them is visible, so there is nothing to press.
- evidence: Measured: at 375x553 the button rows run from 525 to 701 px while the dock starts at 496, so all three buttons are hidden. At 393x660 PLAY REDLINE is at 574 to 622 with the dock at 603, so it is half covered. The hero is 742 and 822 px tall on 660 and 553 px screens (up_home_00.jpg).
- change: Hero height = 100svh minus the dock (57 px plus env(safe-area-inset-bottom)). Buttons in one row of three with short words on phones: PING ME, CASE FILES, REDLINE. Text 1rem / 1.5, film height clamp(150px, 27svh, 340px), the Hannibal quote hidden under 700 px of height and the greeting line hidden under 600. The spare height (about 120 px on 393x660) goes back to the film, so the car gets bigger. Leave a 44 px corner in the film for the pause button that PHONE.md asks for.
- files: /home/user/home/src/src/styles/site.css (879 to 930), /home/user/home/src/src/components/Hero.jsx (short labels)
- gain: Tried: the button row ends at 479 (393x660) and 410 (375x553), the hero ends exactly at the dock, all three buttons visible on both (m_y.jpg, y_home_393.jpg, y_home_375.jpg).
- proof: At 393x660, 375x553 and 430x780: every .hero .btn bottom is above the dock's top, and the hero's bottom equals the dock's top. The owner's iPhone with the Safari bar showing.
- risk: The hero is also rendered into index.html at build time (static.jsx): change the labels there too, by CSS or two spans, or React will redraw it. --words in Hero.jsx measures the film's height, so test after the change.
- **reviewer:** The buttons are under the dock on small screens and the try fixes both sizes (m_y.jpg). In the try the car is still a thin strip cut at the top with about 110 px of dead black under the buttons, so giving that height back to the film is part of the job, not an extra.
- **do this instead / also:** Film height = what is left after the words, not 27svh: measure the words once (--words exists) and give the film all the rest, at least 150 px. Done when the gap between buttons and dock is 12 to 20 px at 393x660, 375x553 and 430x780 and the whole car is visible. Build it together with the pause button and the running film from PHONE.md.

### S1-pages-4 · Home, Frames I shot and the Redline cabinet picture · both · effort M · CHANGE
- problem: The owner's landscape photographs are cut to an upright 4:5 window and enlarged past their real pixels. The row stops inside the section instead of running across the screen. The Redline picture, the biggest on the page, has the same two faults.
- evidence: All 7 photos are wider than tall; the 4:5 frame shows 60, 53, 45, 76 and 53% of the first five, and by the same sum 40 and 39% of the last two. The small copies are 800 px wide, so only 388 to 760 px high, shown at 340x425: real pixels per screen pixel 0.64 to 0.85 on the laptop at 1.67 density for three of the first four, 0.56 and 0.50 on an iPhone (measured in meas.cjs), about 0.37 for shot-06 by the same sum. The row fades out at x 480 and 2080 on a 2560 screen (full_home_04.jpg). Redline: the widest file is 960x540 for a frame of 750x619 at full screen and 550x528 at density 1.67, so 0.87 and 0.61 real pixels per screen pixel; Cabinets.jsx promises sizes 600px. Showing 68% and 59% of the picture cuts the city off.
- change: Photos: fixed height, natural width: height clamp(260px, 46vh, 560px), width auto from each photo's own shape, so nothing is cropped. Bake width and height into __PHOTOS__ at build time so the row does not jump. Cut 1600 px WebP copies and use srcset 800w and 1600w. Let the row run edge to edge with margin-inline calc(50% - 50vw), which needs #photos taken out of content-visibility (site.css:738 clips anything outside the section; the Reddit glow is cut by the same rule at x 2080). Phone: 72svh at most, one photo and a slice of the next. Redline: a 1600 px capture through tools/arcade-shots.cjs, a 1600w entry and truthful sizes; make the lead frame 16:10 so it keeps more of the picture.
- files: /home/user/home/src/src/components/PhotoStrip.jsx, /home/user/home/src/src/styles/site.css (.photo*, 738, 935 to 939), /home/user/home/src/tools/webp.py, /home/user/home/src/build.mjs (64, 65), /home/user/home/src/src/components/Cabinets.jsx, /home/user/home/src/src/styles/arcade.css (8 to 11)
- gain: Whole photographs, about twice as large on a full screen (try_full_-photos.jpg: 839x560 against 340x425), sharp at any density. Guess: 60 to 250 KB per large photo, loaded only near the section and only where the density needs it.
- proof: Run meas.cjs again: shown 100% for every photo, and at least 0.95 real pixels per screen pixel at 2560x1440 and at 1536x730 with density 1.67. On an iPhone at density 3 accept 0.8.
- risk: Fewer photos on screen at once, because they are wider. A freshly uploaded photo has no baked size: fall back to the size read on load. In the try the row still stopped at x 160 and 2400 until content-visibility is dealt with.
- **reviewer:** The crop is real and whole photos look far better (try_full_-photos.jpg). The phone line does not add up: a 3:2 photo at 72svh (475 px) is 712 px wide on a 393 px screen, so it cannot be shown whole. The original photos are 1600 px wide at most, so 'sharp at any density' is not possible either, but 442 px high at density 1.67 is fine.
- **do this instead / also:** Upright phone: width bound, 84vw wide, own shape (about 330x220), aligned to one middle line, tap for the big view. On its side: 74svh high, natural width. Desktop: as planned. Take only #photos and #memes out of content-visibility. Redline picture: 1600 px cut with honest sizes, yes; keep its frame shape at 1440x810 so the approved desktop picture stays.

### S1-pages-5 · Case files, phone upright · phone · effort M · CHANGE
- problem: Opening a case file on a phone shows only the summary. The deck, prototype or video starts below the fold, and nothing says it is there.
- evidence: Top of the work at 393x660: 650 (Ferrari), 705 (Reelationships), 748 (AI chatbot), 718 (Tathya), with the dock covering everything from 603. At 375x553 it is 650 to 829 (p2.cjs, m_caseup.jpg). A 46 px empty band sits above the panel for a second nav row that no longer exists on phones (comic.css:168).
- change: Order on phones: a short head (back link, file label, title, tagline), then the work, then the summary, built with and tags, then previous and next. Split the panel in Project.jsx into cf__head and cf__notes; the wide layout keeps both inside the same frame. Remove the 46 px band under 760 px. Give the tab row a fade at its right end (the same is-over trick as the nav), because the last tab is cut to PRODUCT BRIE (up_p-reelationships.jpg).
- files: /home/user/home/src/src/pages/Project.jsx (Project), /home/user/home/src/src/styles/comic.css (167 to 214)
- gain: Tried: the work starts at 266 px instead of 650 to 705, and the whole first slide with its page buttons is on the first screen (m_y.jpg, y_ferrari_393.jpg).
- proof: At 393x660 the top of .cf__stage is under 310 and the bottom of a landscape slide is above the dock, for all ten slugs. 1440x810 pictures unchanged.
- risk: The reading order changes for screen readers too, which is right here. Reelationships opens on the live prototype, a page of somebody else's that takes 72svh and catches the scrolling finger: on phones open its first deck, or show a still with a Start button.
- **reviewer:** Best phone item of the set; the try puts a whole slide on the first screen. It misses one trap: the tall documents (Zepto, Zerodha, Nothing) sit in a 75svh box that scrolls inside itself (comic.css, .is-tall). Moved to the top, that box lands under the thumb and swallows the page scroll.
- **do this instead / also:** Keep the new order. On touch screens the stage never scrolls inside: a tall page shows its top at full width, cut at about 60svh with a fade and 'Tap to read', and opens in the existing big view. Reelationships: a still with a Start button instead of the live page. Do both in the same change.

### S1-pages-6 · Top bar, home and case files, phone on its side · phone · effort M · CHANGE
- problem: Sideways the top bar takes two rows and a quarter of the height, and the dock is gone, so there is no thumb menu. A slide is taller than the space left, so it is never seen whole. Tiles sit two and one with a hole.
- evidence: At 852x340: nav 89 px of 340 (26%). The Ferrari slide is 782x440 in a 251 px gap (x_side_deck.jpg) and starts at y 711, two screens down. Home is 8049 px, almost 24 screens (m_side.jpg). Résumé is 9.9 px text.
- change: In @media (max-height: 500px) and (orientation: landscape): the bar in one 46 px row (logo, links, Résumé; mood stays in the footer, so show .terminal__mood here), no wrap. Case file: the work first and exactly as tall as the screen under the bar, slide fitted by height, thumbnails hidden, summary after it. Tiles and cabinets three in a row, section gaps 48 px. Bar and content keep clear of the notch with padding-inline max(var(--gutter), env(safe-area-inset-left/right)), after the viewport-fit change in PHONE.md. Do the same for #/system and the 404 page, where the buttons are cut off at the bottom (m_caseside.jpg).
- files: /home/user/home/src/src/styles/site.css (.nav at 860, 712, 949 on), /home/user/home/src/src/styles/comic.css (167 on)
- gain: Tried: bar 46 px, a whole slide of 376x211 on the first screen, home 15% shorter at 6841 px (m_tryside.jpg). Turning the slide to the big view (already good) then gives the full height.
- proof: shots.cjs side: nav height at most 48, slide bottom inside the window on all slugs with a landscape deck, no overlaps, no sideways scroll at 740x340, 852x340 and 852x393.
- risk: The row of links is tight at 667 px wide (iPhone SE): the existing fade at the end must still work. Night Shift and the arcade hall share this nav: photograph them too.
- **reviewer:** One bar of 46 px is right. The rest is timid or unfinished. (1) The slide is 376x211 with black on both sides, hardly larger than upright. I tried controls beside it instead of under it: 505x284, 1.8 times the area (R-screen/852x340_try_-p-ferrari.jpg). (2) In their own try the hero buttons run from 296 to 340 on a 340 px screen, touching the edge and under the home bar. (3) Phones under 760 px wide on their side get the upright dock on top of the sideways rules: at 667x331 the hero buttons (289 to 333) are fully behind the dock (274) (R-screen/667x331_try_-.jpg). Before viewport-fit=cover an iPhone 393 wide on its side is also under 760 px (about 734, by sum), so this is what the owner sees today.
- **do this instead / also:** Give the dock and the other phone rules one shared condition: max-width 760 AND portrait, in CSS and in PhotoStrip's HELD. Sideways means max-height 500 AND landscape, any width. Hero: padding-top 62 instead of 104, so the buttons end by about 298. Case file: title line hidden, slide full height, and count, previous, next, full screen and PDF in one column 104 px wide at the right, with the floating arrows removed (in my try they still landed on the count).

### S1-pages-7 · Case file photo and deck viewer, and the photo viewer · both · effort M · CHANGE
- problem: The photo viewer opens one photo and only closes: no next, no previous, no swipe, no visible way out. The arrows on slides lie over the text of the document pages.
- evidence: PhotoStrip.jsx dialog holds a single button (measured: 1), so the next photo means closing and finding it in the moving row (x_photo_full.jpg, x_up_photo.jpg). At 2560x1440 the photo opens at 1600x1067, its real size, 46% of the screen. On Zepto the next arrow covers the end of a line on both sizes (full_p-zepto-teardown.jpg, m_xup.jpg).
- change: Use the deck's existing big view for photos too (same bar: previous, 03 / 07, next, close; swipe; arrow keys; Escape). Preload the next photo only once the viewer is open. Allow up to 1.4 times enlargement on big screens so a landscape photo fills the height. Keep the owner's names or CAM 03 as the label. For tall documents move the arrows into the bar under the page on phones, and into the side margin on desktop.
- files: /home/user/home/src/src/components/PhotoStrip.jsx, /home/user/home/src/src/pages/Project.jsx (deckbig, deckstage__nav), /home/user/home/src/src/styles/comic.css (138 to 142, 217 to 231), /home/user/home/src/src/styles/site.css (940 to 945)
- gain: Seven photographs can be looked through with one thumb instead of seven open and close trips; no line of a document is hidden.
- proof: Browser script: open photo 1, press the right arrow 6 times, see 07 / 07, Escape puts the focus back on the photo it came from. shots.cjs up on #/p/zepto-teardown: no arrow inside the page rectangle.
- risk: The home chunk must not grow by pulling in Project.jsx: put the viewer in its own small file, fetched on the first tap.
- **reviewer:** Seven photos you can only open and close one by one is a real gap, and the arrow does cover text on Zepto (seen at 1536x960 and 852x340). Enlarging 1.4 times is not needed and softens photos that are 1600 px at most.
- **do this instead / also:** One Viewer component used by photos and decks: same bar, swipe, arrow keys, Escape, focus back. No enlargement past the real pixels on density 1 screens. Arrows never over a page: in the bar on touch, in the margin on desktop. Same change as the tall page fix in S1-pages-5, so one person does both.

### S1-pages-8 · Home, Memelore, Pieces and Let's chat, full screen and laptop · desktop · effort M · CHANGE
- problem: The lower half of the home page leans to the left. Large black areas sit beside the memes, the Chhat card and the contact box, and the last screen is the weakest although it asks for the one thing that matters, a message.
- evidence: At 2560x1440: memes end at x 1210 of 2080, two cards of 323 px (full_home_04.jpg). The Chhat card is 640 px in a 1520 px row (full_home_03.jpg). The contact box is 760 px with nothing beside it, and Design system wraps alone onto a second line (full_home_05.jpg). At 1536x730 the same shape (m_lap.jpg). The glow of the Reddit mark is cut off in a straight line at x 2080.
- change: Memes: two cards of up to 26rem on wide screens, aligned at their feet, buttons beside the intro instead of under the uneven cards. Chhat: a full-width banner, picture left at 16:9 and words right, like the single file under Journeys. Contact: two columns, box on the left at 1.3fr with the address at clamp(2rem, 3.4vw, 4rem), on the right the quote at 1.3rem and the build line at the foot; the links as one tidy grid of equal cells. Fix the glow by the same content-visibility exception as S1-pages-4.
- files: /home/user/home/src/src/styles/site.css (.meme-wall, 586 to 590, .terminal*, .footer*, 738), /home/user/home/src/src/styles/arcade.css (.pieces), /home/user/home/src/src/components/PieceCard.jsx
- gain: Memes tried at 520 px each fill 60% of the row instead of 45% (try_full_-memes.jpg). Contact becomes one composed screen; the contact grid was in my try-out styles but I did not photograph it.
- proof: shots.cjs full,laptop on '#/#memes', '#/#arcade' and '#/#contact': at most a quarter of any row empty, no lonely last link, glow not cut.
- risk: The python meme film is 720x566, so 520 px at density 1.67 is slightly soft; accept it or cap at 26rem as proposed. Do not add memes to fill the space: only the owner's own are allowed.
- **reviewer:** Half of it is taste. At 1536x960 the meme section is well balanced: two cards and the Reddit mark fill the row (R-screen/s_full.jpg). What is truly wrong everywhere is the straight cut in the Reddit glow and 'Design system' alone on a second line.
- **do this instead / also:** All sizes: fix the glow, put the five contact links on one line or an even grid. From 1900 px only: memes to 26rem and contact in two columns. Drop the Chhat banner and the moved meme buttons. Photograph the contact grid before keeping it.

### S1-pages-9 · Home and top bar, the laptop window (1536x730) · desktop · effort S · CHANGE
- problem: In a normal window the first work is one long scroll away and shows only as a strip. The boxed place in the top bar goes to the mood switch while Résumé and LinkedIn are the two greyest words.
- evidence: Home is 7152 px, 9.8 screens. Case Files starts at y 1103 and the first tiles show only their top 60 px on the second screen (m_lap.jpg, laptop_home_01.jpg). Content is 1120 of 1536 px wide. .nav__ext uses --ink-muted, .nav__mood has the only border (site.css, nav block; full_home_01.jpg).
- change: Swap the emphasis: RÉSUMÉ gets the cyan outline it already has on phones (.nav__cv), LinkedIn full ink colour, and the mood switch becomes plain magenta text. Use the accent on the word everywhere: it is RESUME on desktop, RÉSUMÉ on phones. For windows under 800 px tall: section top padding 64 instead of 96, stats 40 instead of 64, and container 1360 from 1400 px wide, so the first row of tiles shows its pictures and titles on the second screen.
- files: /home/user/home/src/src/components/Nav.jsx, /home/user/home/src/src/styles/site.css (.nav__ext, .nav__cv, .nav__mood, .section, .stats), /home/user/home/src/src/styles/tokens.css
- gain: The link a recruiter wants is the clearest one. By sum, about 90 px less before the first tiles and about 600 px, almost one screen, less scrolling overall (estimate, not tried).
- proof: Photograph 1536x730 and 1440x810 after one page down: the titles of files 01 to 03 are visible. Nav stays on one row down to 1121 px.
- risk: This is the one item that deliberately changes the desktop pictures the owner calls largely okay: show before and after and ask first.
- **reviewer:** Mostly churn on a layout the owner calls largely okay. The one solid point is that the résumé, the link a recruiter wants, is the greyest word in the bar while the mood switch has the only box.
- **do this instead / also:** Only the bar: RÉSUMÉ outlined with its accent on every size, mood switch as plain text. Show before and after. Drop the changed paddings and stats. The wider container comes from the tall-window step in S1-pages-2.

### S1-pages-10 · Unknown address and #/system · both · effort S · CHANGE
- problem: The 404 page is a small block in the top left corner of an empty screen. The system page starts with a big hole, and its nine principles leave one card alone in the last row.
- evidence: At 2560x1440 everything on the 404 page sits in the top 370 px of 1440 (full_nowhere.jpg, m_sys.jpg). On #/system the title starts 193 px below the bar at 2560, and at 852x340 only the title fits on the first screen (m_caseside.jpg). P09 is alone in a row of four (full_system.jpg). On a phone the text says to toggle MOOD in the nav, but the nav has no mood switch there (m_sysup.jpg).
- change: 404: centre it on the screen, title at clamp(3rem, 9vw, 10rem), and use the still of the night drive that home already has (media/drive/wide-street.webp, 63 KB; tall, 20 KB) dimmed behind it. Name the three nearest case files under the buttons. The real 404.html is a separate page that says Wrong exit: use the same line in both. System: top padding down to 48 px under the bar, principles in three columns so nine fill three rows, and put a mood switch on the page itself.
- files: /home/user/home/src/src/pages/Project.jsx (NotFound), /home/user/home/src/src/pages/System.jsx, /home/user/home/src/src/styles/site.css (.project--404, .system, .principles)
- gain: A lost visitor gets a finished page and a way on; the system page loses its hole and its orphan. One picture of 20 to 63 KB, usually already in the cache.
- proof: shots.cjs full,laptop,up,side on '#/nowhere' and '#/system': 404 content centred within 5%, buttons fully visible at 852x340, no single card in the last row.
- risk: Small. Keep the picture out of the first load of any other page.
- **reviewer:** The empty 404 page, the lonely ninth principle and the wrong words about MOOD on phones are real but small.
- **do this instead / also:** 404: centred, larger title, the same line on both 404 pages, no picture and no list of nearest files. System: three columns, 48 px top padding, and the text on phones says the mood switch is at the foot of the home page. An hour at most, last.

### S1-pages-11 · Case files, text panel, laptop and phone · both · effort S · CHANGE
- problem: The purple dots run behind the last lines of the summary, and on longer files the summary runs under the panel's edge with only a thin scroll bar to say so. At full screen the dot field has a hard straight edge on its left.
- evidence: 1536x730: on AI chatbot the summary is cut in mid sentence at the frame (m_caselap.jpg; shots.cjs reports it crossing PREV and NEXT). Dots behind text on Zepto, Nothing and Reelationships in the same picture, and behind 7 to 9 lines on phones (m_caseup.jpg). At 2560 the dots are sliced off at x 608 (full_p-ferrari.jpg). The frame, the letters and the ring keep 8 animations going for as long as the page is open: 51 style updates a second and 18 ms of script-thread time a second while nobody touches anything (idle.cjs).
- change: Dots only where there is room: hide them when the panel scrolls, on phones and under 800 px of height, else fade them to nothing on the left with a mask. When the text overflows, fade its foot and use tighter spacing first (tags beside the tagline, strip and label 20 px higher), which wins most of the 40 to 60 px missing. Let the ink frame and lettering move for three seconds after the page opens and when pointed at, then rest.
- files: /home/user/home/src/src/styles/comic.css (5, 31, 97 to 110), /home/user/home/src/src/pages/Project.jsx, /home/user/home/src/src/components/Comic.jsx (Halftone)
- gain: Readable last lines on every file; an idle case page that does no work (18 ms a second to about 0) and, as a guess, a little battery, because the wavy frame is a filter over up to 690,000 pixels redrawn six times a second.
- proof: For all ten slugs at 1536x730 panel scrollHeight equals clientHeight, or the fade is visible. idle.cjs: style updates under 5 a second after 4 seconds.
- risk: The boiling ink line is part of the look: keep it at arrival and on hover, and ask the owner if they miss it.
- **reviewer:** Text over dots and text cut without a sign are real. Stopping the boiling ink line after three seconds trades part of the look for 18 ms of script-side work a second, and the owner asked to keep the look.
- **do this instead / also:** Dots masked away wherever text reaches, a fade at the foot when the panel scrolls. Leave the ink line running on desktop; rest it on phones and whenever the panel is off screen. Ask before going further.


## S2-redline

### S2-redline-1 · Redline menu, phone upright and on its side · phone · effort M · KEEP
- problem: PHONE.md has the faults. This is the layout to build. The car needs a window of its own, and Drive must always be in view.
- evidence: Now, at 393x660: the panel is 588 of 660 px high, the music slit (153,68, 226x82) lies on the title and story, swatches are 19x36 px, and the car sits behind the car names (up_menu.jpg). At 852x340 Drive, More, Tune and Arcade run past the bottom (y 304 to 352 on a 340 px screen, side_menu.jpg). In the trial, at 393x660, 375x553 and 852x340: the panel is 367 px high, the swatches are round and everything fits. The only overlaps left are the header words (protoup.jpg, protoside.jpg).
- change: UPRIGHT 393x660 (T and B are the safe areas)
+-----------------------------+ T+6
| < Arcade    REDLINE     [n] | 44 px row, n = music button
|                             |
|     THE CAR, about 80%      | window: y 52 to 293
|     of the width            | (at 375x553: 52 to 186)
+-----------------------------+ solid sheet, about 367+B px
|[VANTA][YORU][VESPERA][TE..  | 44, one row, slides
| Bone  (o)(o)(o)(o)(o)(..    | 44, 36 px round, slides
|[Tokyo][Suzuka][Kite][Fox]   | 60, four across
|[Free drive|Race|Trial|Zen]  | 50
|[Start at Shibuya   Pick..]  | 44
|[    DRIVE    ][More][Tune]  | 52
+-----------------------------+ B+14
ON ITS SIDE 852x340 (L and R are 59 px beside the notch)
+--L-----------------+-------------------R-+
| < Arcade  REDLINE  |                 [n] | 44
| cars, slides       |    THE CAR          | 44
| paints, slides     |    x 440 to 793     | 44
| four places        |    y 50 to 260      | 44
| mode               |                     | 50
| start at           | [ DRIVE ][More][Tune]| 48
+--------------------+---------------------+ B 21
Left column 368 px wide.

The word is '< Arcade', not 'Back to arcade', which ran into the title in the trial. Drop the second Arcade button. Portfolio moves into More. The music button opens the full slit, with the YouTube link field, as a sheet. Scroll the chosen car and paint into view.

Camera, in compose(): upright y = 0.5 - ((52 + h - sheet) / 2) / h with zoom 1.3; on its side x 0.24, y 0.07, zoom 1.12. Measure the sheet's height instead of typing it.

The car stats go under More, or show for 2 s when you change car.
- files: src/src/game/Shell.jsx (compose, garage JSX), src/src/styles/play.css, src/src/game/SongPanel.jsx. Starting point: rv/plan/S2-redline/proto.diff
- gain: The car goes from half hidden to a clear window about 240 px high. Drive is always visible. Swatches go from 19x36 to 36x36 with a 44 px touch area.
- proof: Run red.cjs menu at up, se, side and sideL: no overlaps, nothing off screen except the sliding rows, and the car box inside its window. Laptop pictures unchanged.
- risk: Rows that slide hide some cars, so leave the last one half visible as a hint. The car turns in the showroom, so check that its widest angle stays in the window for all seven vehicles.
- **reviewer:** The strongest piece in the whole set. The pictures prove it at three sizes: clear car, round swatches, Drive always in view (protoup.jpg, protoside.jpg). Seen faults left: on its side 'Back to arcade' runs into REDLINE, and the 2 button song slit is still a floating box.
- **do this instead / also:** As written, with '< Arcade' and one round 44 px music button. Measure the sheet with a ResizeObserver and feed compose(), no typed 372. On its side put the car, paint and place rows to the edge fade so the half hidden item is clearly cut, as upright does. This top row is also the shared frame's top row (see missing).

### S2-redline-2 · Driving, phone upright · phone · effort M · CHANGE
- problem: The dial is drawn on the car and there is no room set aside for it. The car is small because the lens opens very wide on a tall screen.
- evidence: At 393x660 in Tokyo at 203 km/h, the dial takes y 371 to 446 and the car y 327 to 393. The car is 108 px wide, 27% of the screen, and the field of view reads 96 degrees (up_drive5.jpg). fovFor in world.js line 185 widens it by up to 1.75 times. Trial with 0.76 of that: field of view 81, car 144 px wide (37%), y 293 to 381, dial strip at 414 to 454, no overlaps (up_Xdrive5.jpg). On 375x553 the car still touched the strip.
- change: +-----------------------------+ T
| 2/4  Lap 1/2     [v][II] MAP| places left, view and pause 44 px,
|      0:04.5             96px| map 96x96, right 14
| files, car, bounty          |
+-----------------------------+ y 118
|        ONE MESSAGE          | 118 to 176 (see item 4)
+-----------------------------+
|          the road           |
|          [ CAR ]            | car about 37% wide,
|                             | wheels above h-260-B
+-----------------------------+ h-246
|[4] =======/=====      203   | strip: gear, a straight rev bar
+-----------------------------+ h-206   and speed, 40 px
| [Take a photo]     (Drift)  | thumbs: 206 px + B
|   (  thumb  )               |
|              (Brake)(Nitro) | 84 px round
+-----------------------------+ B+14

Upright chase and far views only: multiply the fovFor widening by 0.76. Bonnet and home drive keep today's lens.

Move the picture up with the view offset the home drive already uses: 0.05 at h 660, rising to 0.10 at h 553.

The strip can be CSS on the existing --rev value and needs no new per-frame work. In the driver's seat hide the strip only if the car's own dial is fully visible.

On screens under 385 px wide the buttons shrink to 76 px, so Brake clears the resting thumb mark.
- files: src/src/game/render/world.js (185, 229), src/src/styles/play.css, src/src/game/Dials.jsx
- gain: Car a third bigger, and nothing drawn on it.
- proof: red.cjs with drive, go and cam at up and se on all four maps: the car box never meets the strip, the message or the buttons, including at top speed with nitro. Then the owner's thumb test.
- risk: A narrower lens feels a little slower and shows less of a tight bend. If the owner misses that, 0.85 is the middle setting. Desktop and sideways are untouched, because the change applies only when the screen is taller than wide.
- **reviewer:** Right at 393x660. Not solved at 375x553: the trial strip lies straight across the back of the car and the 'Wheelspin' box overlaps the car health bar (S2-redline/se_Xgo5.jpg). At a start the lights card also covers the roof (protoup.jpg, fourth picture).
- **do this instead / also:** At 600 px of height and up: as drawn. Below that no full-width bar: gear and speed only, in the free left column above the resting thumb (left 14, bottom 206), rev shown as a thin line under the number, buttons 76 px, and the action button moves above it. The message place starts below the last line of the top left block, measured, not at a fixed 118. Lens: start at 0.85, let the owner compare it with 0.76 on the phone, since it changes the driving feel.

### S2-redline-3 · Driving, phone on its side · phone · effort M · KEEP
- problem: Every corner is measured from the bare screen edge, so the notch and home bar will cover things once the page fills the screen. In a chase the police figures and words run into the dial and the resting thumb mark.
- evidence: At 740x340 in a chase: the '55 m' to the police car is printed over the speed, the police radio card lies on the thumb mark, and the song strip lies on Brake (side_cops.jpg, cops.jpg). At 852x340 the map ends 14 px from the right edge and the thumb mark starts 42 px from the left. play.css and redline-police.css use no env() anywhere. Turning the phone mid-drive already works: the drive went on and the canvas shape matched the window (2.18 against 2.18).
- change: 852x340, L and R 59, bottom 21
+--L---------------------------------------R-+
| 4/4 Lap 1/2     [ONE MESSAGE]   [v][II]MAP | top 10, map 96
|     0:04.4      centre, y 10 to 66         |
| files, bounty                              |
|                 the road           (Drift) | 80 px
|  ( thumb )      [ CAR ]                    |
|            [4] arc 176        (Brake)(Nitro)| 80 px
+--------------------------------------------+ B 21
                 police mark, 8 px high, very edge

Put the edges in one place: --gl, --gr, --gt and --gb = max(14px, env(...)). Use them for every corner, for the touch zone and for the police CSS.

The dial stays beside the thumb mark, starting at L+196. The space under the car stays empty: no song strip.

The metres to the police sit on the red and blue mark and are limited to the middle third. Bounty goes under files. Radio lines go to the message place.

On a rotation, zero the axis and let go of all buttons.
- files: src/src/styles/play.css, src/src/styles/games/redline-police.css, src/src/game/PoliceHud.jsx, src/template.html (viewport-fit=cover)
- gain: Nothing under the notch or home bar, and the speed stays readable in a chase.
- proof: red.cjs with drive, cops and rot at side and sideL. Force the edges to 59 and 21 px with a test style and list anything outside them.
- risk: viewport-fit=cover affects every page of the site, so the other pages need their edges done in the same release.
- **reviewer:** Seen in cops.jpg: metres printed over the speed, radio card on the thumb, song strip on Brake. The layout fits 852x340.
- **do this instead / also:** Use the shared edge names --sl --sr --st --sb from the frame, not a second set --gl to --gb. It ships in the same release as viewport-fit=cover and S3-arcade-7. Keep the bend sign in the message place, so with a 300 px box centred at 426 nothing meets the map (starts at 697).

### S2-redline-4 · Messages while driving, all phone sizes · phone · effort M · KEEP
- problem: Several things speak at once: the bend sign, the lesson, the big words, the drift score, the police radio, the start lights and the song. Each has its own hand-placed position.
- evidence: Upright in a chase the police radio card lies straight across the speed and rev dial (up_Dcops.jpg). At a race start the lesson box (y 228 to 273) touches 'Wheelspin' below it (up_Pgo5.jpg). The start line 'Hold Nitro...' lies on the car upright and on its side (up_Pdrive1.5.jpg, side_Kdrive1.5.jpg). play.css and redline-police.css hold about a dozen top values that try to dodge each other.
- change: One place, one message, on touch screens:
- Upright: top T+118, centre, at most 58 px high and 86% wide, dark background.
- On its side: top 10, centre, at most 300 px wide.

One small function picks what to show, highest first:
1. Start lights
2. Wrong way, Boost to break out, way through a closed road
3. Brake or turn sign
4. Lesson
5. Result words (place, lap, drift won)
6. Police radio
7. Song name, 2 s when it changes

A lower one waits up to 2 s and is then dropped. The lesson waits as long as needed.

The drift score keeps a fixed line right under this place. The yellow action button (Take a photo) stays above the left thumb.

The song strip goes away while driving. Songs are changed in pause, and the first tap on the paused music button plays.
- files: src/src/game/Shell.jsx, src/src/game/PoliceHud.jsx, src/src/game/SongPanel.jsx, src/src/game/Radio.jsx, src/src/styles/play.css, src/src/styles/games/redline-police.css
- gain: Messages can no longer cover each other or the car, and the dodge rules can be deleted.
- proof: A script sends every message kind at once (chase, lesson, bend, drift, lap) at up, se and side. Exactly one box is visible and it never meets the car, map or dial.
- risk: The police jokes will be read less often on a phone. They are still spoken in the sound.
- **reviewer:** Three boxes at once on the car is what the owner complained about. One place with an order of importance is the right cure and lets a dozen dodge rules go.
- **do this instead / also:** Touch screens only; desktop stays. The start lights use the same place, never the middle of the screen. The queue is a small pure function with its own test (input: list of wishes, output: one). The drift score keeps its line under the box only when the box is empty or on one line, else it waits.

### S2-redline-5 · Tilt to steer: layout and choice · phone · effort M · CHANGE
- problem: PHONE.md has the maths and the permission rules. This is what the screen should look like with tilt on, since the whole left thumb is free.
- evidence: Touch in Shell.jsx keeps the left 46% of the screen for the thumb and puts Drift, Brake and Nitro under the right thumb alone. Nothing in the source reads the phone's movement.
- change: ON ITS SIDE, tilt
+--L---------------------------------------R-+
| place           [ONE MESSAGE]   [v][II]MAP |
|                                            |
|                 the road                   |
| (Drift)         [ CAR ]                    | 80 px
| (BRAKE) [4] arc 176                (NITRO) | 96 px
+--------- small lean mark, 120x4 px --------+
UPRIGHT, tilt
|[4] =======/=====      203   | same strip as item 2
| (Drift)                     |
| (BRAKE)             (NITRO) | 96 px, B+14
+-----------------------------+

Brake and Drift sit under the left thumb, Nitro under the right, so you can brake and boost without letting go of the phone. The lean mark shows how far the wheel is turned, with a notch for straight.

Where to choose:
- A 'Steering' row, 'Thumb' or 'Tilt', first in More and in pause.
- 'Set straight' in pause.
- Line on refusal: 'The phone did not allow tilt. Steering with your thumb.'
- First time only, upright: 'Better on its side', gone on tap or after 4 s.

Home-screen apps may ask for permission again on each start (guess), so ask from the Drive tap.

Keep the current reading in a plain variable that the axis reads once a frame. Do not redraw React on each reading.
- files: new src/src/game/tilt.js, src/src/game/Shell.jsx (Touch, options, pause), src/src/styles/play.css
- gain: Both hands get a job, and nothing covers the lower left of the road.
- proof: Made-up movement events at 0, 90 and 270 degrees, with permission given, refused and missing. Check the axis, the layout boxes and the fall back to Thumb. The owner's hands judge the feel.
- risk: The feel cannot be judged here. Keep Thumb as the default until the owner has tried it.
- **reviewer:** Thumb split and permission line are good. Three things a phone does in real life are missing. With tilt nobody touches the glass for long stretches, so the screen can dim or lock: the source has no wakeLock anywhere. iPhone Safari cannot lock the orientation, so a deep lean can flip the page in a bend. Nitro under one thumb and Brake plus Drift under the other is untried.
- **do this instead / also:** Ask for a screen wake lock while driving (all games on touch, ignore refusal). Full lock at 25 degrees, never ask for more than 30, well before a flip; if the page does flip in a drive, hold the wheel straight and let go of all buttons for 300 ms instead of steering the wrong way. Same words and same single hint as every other game. Thumb stays the default. Mark the feel as unproven until the owner has driven it.

### S2-redline-6 · Full screen: button, key, and the home screen on iPhone · both · effort M · CHANGE
- problem: There is no way to fill the screen from the game. The only full-screen code on the site is for the case-file decks.
- evidence: A search for requestFullscreen finds only pages/Project.jsx line 80. template.html has no manifest and no apple-touch-icon. I turned full screen on in mid-drive in the live build: it worked, the picture resized and the game did not pause (fs.cjs). F is already the 'say yes' key (KeyF: 'act'), so it cannot be used.
- change: BUTTON: a 44 px corner-arrows button at the top right of the menu and beside pause while driving. In pause, a row 'Full screen'. Show it only when document.fullscreenEnabled is true.

KEY: Alt+Enter, listed in the pause keys as 'Alt + Enter: Full screen'. Use the same key in every cabinet.

Target: document.documentElement with { navigationUI: 'hide' }, so it survives going from menu to drive.

ESC: call navigator.keyboard.lock(['Escape']) after entering, so in Chrome and Edge a short press pauses and a long press leaves. Elsewhere listen for fullscreenchange, and if the player leaves in mid-drive, pause.

IPHONE: check for the feature, not the model. Where it is missing, show one line in More: 'For a full screen: Share, then Add to Home Screen.' Hide it once opened that way (display-mode: standalone).

ADD: manifest.webmanifest with name, short_name, start_url './', display_override ['fullscreen','standalone'], display 'standalone', colours #0d0d0d, and PNG icons at 192, 512 and 512 maskable. Also an apple-touch-icon at 180 px and apple-mobile-web-app-status-bar-style black-translucent. No orientation in the manifest, because upright must work too. No service worker is needed for this.
- files: new src/src/lib/fullscreen.js, src/src/game/Shell.jsx, src/template.html, src/build.mjs (copy manifest and icons)
- gain: The whole screen on a laptop. On iPhone the browser bars go away, which matters most on its side (height gained: guess, roughly 50 px or more).
- proof: Extend fs.cjs: button and key enter, Esc pauses, leaving pauses, sizes change, and the button is absent when the feature is faked as missing. The owner adds it to the home screen once.
- risk: Saves in the home-screen copy may be kept apart from Safari's, so progress may start fresh there. Songs may need another tap.
- **reviewer:** Needed, but it disagrees with S3-arcade-1 on key, target and place. Alt+Enter also starts the drive today: Shell.jsx:321 treats any Enter in the menu as begin() without looking at Alt.
- **do this instead / also:** One module lib/fullscreen.js for all games. Target document.documentElement, so it survives a change of route. Key Alt+Enter, caught first (capture phase) by the frame so no game sees it. Button in the title row and in pause only, not beside pause while driving: that corner already holds view, pause and map. Esc lock and pause on leaving: as written. Home-screen mode: do the manifest and icons, but hold the 'Add to Home Screen' line until the owner has tried it once.

### S2-redline-7 · Size of dials, text and menus on a big or very wide screen · desktop · effort S · KEEP
- problem: The interface is a fixed pixel size, so it shrinks as the screen grows.
- evidence: At 2560x1440 the menu panel is 430 px, 17% of the width; the dial is 300 px, 12%, against 20% on a 1536 laptop; the district name is 16 px (full_menu.jpg, full_drive4.jpg). The races list is one row of cards 216 px high in an otherwise empty 1440 px screen (full_Fraces.jpg). At 3440x1440 the dial sits more than 1,000 px from the car and the menu shade covers half the picture (wide_Wmenu.jpg, wide_Wdrive4.jpg).
- change: One number, set in compose(): ui = clamp(1, min(w / 1536, h / 810), 1.8), written as --ui on .rl, with zoom: var(--ui) on these layers: garage, hud, radio, pause button, toast, count, how, more, pause, stop, world, end, photo footer. Not on touch screens.

I tried 1.6 at 2560x1440. Panel 688 px, dial 480 px, map 304 px, and the menu fits with room to spare (full_sheet.jpg, top row). Clicks on the big map picked the same places as before.

Races list: above 900 px of height use up to three columns, cards 300 px high with the drawing at 200 px.

Very wide (over 2:1): keep the driving layer in a centred box 1.9 times as wide as the height, so the dial and map come in from the edges. Set the menu shade to the panel's width plus 25% instead of 50% of the screen.
- files: src/src/game/Shell.jsx (compose), src/src/styles/play.css, src/src/styles/games/redline-police.css
- gain: The same share of the screen as on the laptop: speed and map readable at a glance on any screen. No change at all at 1536x730.
- proof: Pictures at 1536x730 identical. Then 1707x1067, 1920x1200, 2560x1440 and 3440x1440: dial 17 to 20% of a 16:9 width, nothing off screen, and the map tap test (zoomtap.cjs) passes.
- risk: zoom multiplies vw and vh sizes inside these layers, so check the 15vw map and 40vh limits. Look at it once in Firefox and Safari.
- **reviewer:** Clear at 2560 and 3440 (full_sheet.jpg): the dial is a stamp in the corner. The numbers match the arcade rule (1.67 against 1.66 at 2560x1440, 1.11 at 1707x1067) and 1536x960 stays at 1.
- **do this instead / also:** Put the formula in one shared place, cap 1.75 for both. Include the races sheet, whose cards float in an empty screen. For very wide screens keep only the centred driving box; skip special menu shading.

### S2-redline-8 · Sharpness on a big screen: the HIGH setting · desktop · effort S · CHANGE
- problem: Somebody with a strong card who picks HIGH gets a softer picture than AUTO gives, because HIGH is a fixed number of pixels.
- evidence: engine.js line 95: only AUTO may climb, by SHARP 2.6, from 1.25 million pixels to 3.25 million. HIGH is fixed at 2.4 million (config.js line 181). A 2560x1600 screen has 4.1 million points, so HIGH fills 59% of them and AUTO at most 79%. HIGH does have longer views and better mirrors.
- change: Let HIGH climb too. For quality 'high' on a card marked strong, set top to about 1.9, so up to 8.7 million pixels. pixelRatio() already stops at one pixel per screen point. Keep the governor's 13 ms card budget and let it come back down to 2.4 million, but never switch to LOW by itself.

Leave AUTO, BALANCED, LOW and all phones as they are.

Show the result in words under Graphics: 'Picture 2560 x 1600'.
- files: src/src/game/engine.js (95 to 99), src/src/game/config.js
- gain: On the owner's 4070 in HIGH, one pixel per point on a 2560x1600 screen: 1.7 times the pixels of today, if the card holds 13 ms (likely, but a guess).
- proof: test/govern.test.mjs with a made-up fast card: HIGH reaches native, and a slow one falls back to 2.4 million. On the owner's laptop read __redline.stats() for size and scale.
- risk: The browser may run on the Intel chip, where HIGH would stay near 2.4 million and that is right. More pixels mean more fan noise, so keep it off AUTO.
- **reviewer:** Verified in config.js and engine.js: AUTO may reach 3.25 million pixels while HIGH is fixed at 2.4, so HIGH can be softer than AUTO. That is a bug. The jump to 8.7 million is a guess about the card, and the owner wants razor fast.
- **do this instead / also:** First make HIGH never below what AUTO would reach on a strong card. Then let it climb to one pixel per point only while the card clock stays under 13 ms, and fall back by itself. Prove the second half on the owner's 4070 before it stays. The machine's own picture size in words: yes.

### S2-redline-9 · Map, races list, More and Tune over the menu · both · effort S · KEEP
- problem: The city goes on being drawn at full rate behind sheets that hide it completely.
- evidence: With the map open over the menu the page made 1,303 draw calls in 3 s, against 1,419 with the menu alone (fs.cjs). .rl-world is a solid colour over the whole screen. On an upright phone More and Tune also cover everything (393x660). Pausing in a drive already drops it to 0.
- change: In the garage, call engine.pause() once a sheet that covers the picture has finished opening, about 250 ms: always for map and races, and for More and Tune when they are as wide as the screen. Call resume() just before the sheet closes.

Keep the laying of a new map going while paused. That is the loop that starts when you pick another place, so hold back only draw(), not the building.

In More, a change to Sky or Underglow needs one fresh picture on closing.

Also cap the menu's turning car at 30 pictures a second on phones. It turns slowly, but compare the two side by side before keeping this.
- files: src/src/game/Shell.jsx (panel, more, bench effects), src/src/game/engine.js (frame)
- gain: No drawing at all while choosing a race, start place or setup: a cooler phone, and the lists have the processor to themselves.
- proof: fs.cjs count: 0 draw calls in 3 s with the map open. Then pick another map from the races list and check that it still loads and starts.
- risk: If building stops too, Drive would wait longer after changing map. That is the thing to test.
- **reviewer:** 1,303 draw calls in 3 s behind a solid sheet is pure waste, cheap to remove, and nobody can see the difference.
- **do this instead / also:** Hold back only draw(), as noted. Drop the 30 pictures a second cap on the turning car: that one can be seen.

### S2-redline-10 · The big map on an upright phone · phone · effort M · KEEP
- problem: All four places are squeezed into a thin column, so picking a start is guesswork.
- evidence: At 393 px wide the map box is 365x380 px but the roads take only about 82 px of its width, with 28 marks of 20 px piled on each other (up_map.jpg, zoomtap.cjs). The key takes another three lines.
- change: +-----------------------------+
| Map   0 of 48 roads     [x] |
|[Tokyo][Suzuka][Kite][Foxf.] | 44 px
|                             |
|     one place, filling      | about 365x400
|     the width               |
|                             |
| Shibuya, Tokyo      (key ?) |
|[Face the other way][Start]  | 52 px + B
+-----------------------------+

On phones change the drawing's viewBox to the chosen place, with 200 ms of movement between places. Reuse the box each map already has in map.js.

Marks become 30 px. A tap picks the nearest mark or road within 28 px. Two fingers zoom and drag. The key folds behind one button.

On its side the map stays whole as it is now (side_map.jpg looks right), with the key text raised from 12 to 13 px.

In a drive, open on the place where the car is.
- files: src/src/game/Roam.jsx (WorldMap), src/src/game/map.js, src/src/styles/play.css
- gain: Roads about three to four times larger, and a start place can be hit first time.
- proof: Script: for each place tap 10 known spots and read the name shown. All 10 must match at 393 and 375 px. Take pictures.
- risk: The long roads between places are no longer seen in one view upright. The tabs and a small arrow at the edge can say 'To Suzuka'.
- **reviewer:** up_map.jpg shows markers piled on each other and names on top of markers in a column about 100 px wide. It cannot be used by thumb.
- **do this instead / also:** Tabs, one place at a time, nearest mark within 28 px. Leave two finger zoom out of the first version: at three to four times the size it may not be needed. Reuse the four place tabs from the races sheet.

### S2-redline-11 · Paint row, pause, results, garage stop, driver's seat · both · effort S · CHANGE
- problem: Small faults that are left in the other sheets, some of them on the laptop too.
- evidence: - Swatches are ovals on the laptop as well: 24x36 px at 1536 and 2560, 19x32 at the garage stop on a phone (lap_sheet.jpg, side2.jpg).
- The results on their side cut the sentence about case files in half behind the buttons, and the section is 373 px high in 340 (side_Kend.jpg).
- In the driver's seat the song shows twice: on the car's own screen and on a card in front of it, which covers the pedals (laptop_Scam-cockpit.jpg).
- The photo stop says 'Scroll or pinch' on a phone.
- change: - .rl-paints button { flex: none; } everywhere. On the laptop two rows of six, with the name beside them, so nothing else moves.
- Results on its side: two columns in the panel, figures left and sector times right, with the case-file line hidden when nothing was found. Buttons stay in one row above the home bar.
- Pause on its side: keep it. Upright: move the buttons to the lower half so a thumb reaches them, and add Steering and Full screen rows.
- Garage stop: the same car and paint rows as item 1. Upright, the car window is y 0 to h-250.
- Driver's seat, desktop: hide the song card until the song changes, then show it for 3 s.
- Photo words on touch: 'Drag to look around. Pinch to move closer'.
- files: src/src/styles/play.css, src/src/game/Shell.jsx, src/src/game/Roam.jsx (149), src/src/game/Radio.jsx, src/src/game/SongPanel.jsx
- gain: No squashed circles anywhere, no half sentences, and a clear view from the seat.
- proof: In red.cjs measure width against height of every swatch (must be 1:1). Check finish and park at side and sideL for text behind the buttons.
- risk: The laptop menu is full at 730 px high: a second paint row needs about 30 px, which can come from the story line's gap.
- **reviewer:** The faults are real (side_Kend.jpg shows a sentence behind the buttons; ovals on the laptop in lap_sheet.jpg). But a second paint row on the laptop needs 30 px in a menu that is already full at 730 px, and it changes the picture that S2-redline-7 promises to keep.
- **do this instead / also:** Laptop: one row of 26 px circles, gap 5, flex none (12 circles take 367 of 430 px, the name keeps 60). Results sideways: hide the case-file line, buttons one row above the home bar; two columns are not needed. Pause upright, garage stop, seat view and touch words as written.

### S2-redline-12 · Photo stop: the saved picture · both · effort S · KEEP
- problem: The saved photo is exactly as sharp as the running game at that moment, which on a phone is poor.
- evidence: picture() in engine.js reads the live canvas. At the photo stop that canvas was 458x769 on the upright phone, because the governor had lowered it (up_Rphoto log). On a laptop it is at most 3.25 million pixels.
- change: In picture(): hold the governor, set the pixel ratio so the long side is about 2,400 px on a phone and 3,840 px on a strong card, limited by MAX_RENDERBUFFER_SIZE. Draw one picture, read it, then put the old size back.

Show 'Saving' first, so the short wait is explained.

On phones use navigator.share with the file when navigator.canShare allows it, so it can go straight to Photos. Otherwise download as now.

Hide the buttons and offer 'Upright' and 'Wide' shapes later, if wanted.
- files: src/src/game/engine.js (picture), src/src/game/Roam.jsx (Photo.save)
- gain: A photo worth sharing: from about 0.35 to about 3.4 million pixels on a phone, for one slower picture.
- proof: Save on up, side and laptop and read the file's size. Check that the canvas is back to its old size and the next pictures are normal.
- risk: A very large picture can run a phone short of memory. If the read comes back empty, save at the live size as today. Sharing must start from the tap, so the picture may need to be ready before the share button shows.
- **reviewer:** A photo saved at 458x769 is not worth sharing. Small, separate piece of work.
- **do this instead / also:** First version: phone long side 1,920, strong card 3,840, one retry at live size when the read is empty. Prepare the file before showing Share. Leave picture shapes out. After everything else.


## S3-arcade

### S3-arcade-1 · All games (KAZE, Kumite, MACHI, ITO, Redline), Night Shift, Chhat · both · effort L · CHANGE
- problem: There is no full-screen button in any game, and pause, sound and the way out are different everywhere. Kumite's pause is a 44x26 box at 55% opacity under the clock. KAZE's is a faint 'II'. MACHI has only a menu, with Exit as its last row, out of sight. The way out has five wordings: Leave, Exit, Exit to arcade, Exit to the arcade, Return to the city. There is no shared mute.
- evidence: requestFullscreen appears only in pages/Project.jsx:80. Pause buttons: styles/games/kumite.css:135, kaze.css:143, ito.css:99. MACHI's Exit is the last control in Menu(), games/machi/index.jsx; photo machi_side_3-menu.jpg. Each game keeps its own sound setting. fs.cjs run in Kumite: full screen works from a tap and the fight continues, but leaving full screen or losing the window does not pause (paused false both times).
- change: Turn GameHost into a shared game frame and let Redline (Play.jsx), Night Shift and Chhat use it too.
- One bar, top right, inside the safe areas: Pause, Sound, Full screen. 44 px targets, coloured by each game through CSS variables, faded while playing.
- Each game registers {pause, resume, isPaused, setMuted} with the frame and keeps its own pause menu look. Remove the four private pause buttons.
- The last row of every pause menu reads 'Back to the arcade'.
- One muted setting (nc2:sound) that games read at start and on change. Their own volume sliders stay.
- Full screen targets .gamehost, on the button or Shift+F (plain F is taken in KAZE, ITO and MACHI). Show it only when document.fullscreenEnabled.
- Where supported, call navigator.keyboard.lock(['Escape']) so Esc still pauses. On leaving full screen or losing the window, pause.
- iPhone Safari does not offer full screen for a page (from memory, not tested), so hide the button there. A later step could be a small web app manifest, so 'Add to Home Screen' opens without the browser bar.
- files: src/pages/GameHost.jsx, src/pages/Play.jsx, new src/components/GameFrame.jsx, src/styles/arcade.css, src/games/{kaze,kumite,ito,machi}/index.jsx, src/game/Shell.jsx, src/pages/Chill.jsx, src/pages/Chhat.jsx
- gain: One place to learn and one place to fix. Full screen everywhere on the laptop, and pause always at a thumb-size target.
- proof: Extend fs.cjs to every route: the button exists, full screen is entered, the window size grows, Esc pauses, leaving full screen pauses, mute carries from one game to the next. walk.cjs lists no pause target under 44 px.
- risk: ITO and MACHI walking use pointer lock, where Esc also frees the mouse: test both together. Shell.jsx is also being changed by the phone round, so agree the bar's place first.
- **reviewer:** One frame is right, one bar at the top right is not buildable. That corner is taken: in Kumite by the opponent's health bar right to the edge, in MACHI by clock, camera and menu, in Redline by the map (m_side1.jpg, m_side2.jpg, cops.jpg). Three buttons of 44 px do not fit there on a phone. Shift+F clashes: in Redline Shift is nitro and F is 'act', and both fire together (Shell.jsx:24).
- **do this instead / also:** While playing: only Pause, 44 px, drawn by the frame in a place each game names (Kumite under the clock, MACHI its menu button, Redline left of the map, the rest top right). On title and in pause: one shared row with the same three things in the same order: Sound, Full screen, Back to the arcade. Steps: (1) fullscreen module, Alt+Enter, safe edges, size rule, wake lock and Sound in GameHost; (2) each game hands over pause and mute; (3) Redline last, because Shell.jsx is busy. Night Shift and Chhat only get the full screen button.

### S3-arcade-2 · All arcade games on a big screen · desktop · effort M · KEEP
- problem: The picture grows with the screen but the menus, dials and hints do not. At 2560x1440 and 3440x1440 the menus are a small stamp in a corner and the in-game hints are hard to read from a sofa.
- evidence: At 2560x1440: Kumite menu text 17 px in 43 px buttons, move card 11.5 px; KAZE menu 17 px; ITO settings card 400 px wide; MACHI hotbar labels 11 px and buttons 36 px (w_*_full.txt, m_full1.jpg, m_full2.jpg, m_wide.jpg). Kumite's health bar is capped at 22 px and its meter at 240 px wide (games/kumite/hud.js drawHud). KAZE's canvas marks ignore screen height (games/kaze/render.js drawHUD, u = 1.05 * dpr).
- change: One size rule for games: html.is-gaming { font-size: clamp(16px, min(1.04vw, 1.95vh), 28px) }, applied by the shared frame. Kumite, KAZE and ITO text is already mostly in rem and follows at once.
- Convert panel widths and controls that are in px (ito-panel 400px, kz-panel 420px, nk-title 640px, switches 54x32) to rem.
- MACHI's sheet has no rem at all (about 600 px values): convert it.
- Feed the same factor to the canvas dials: replace the 22 and 240 caps in Kumite's hud.js and multiply u in KAZE.
- Keep 16 px as the floor, so phone and laptop do not move.
- On ultra-wide, limit how far Kumite's health bars spread to about the width of a 16:9 picture.
- files: src/styles/arcade.css, src/styles/games/{ito,kaze,kumite,machi}.css, src/games/kumite/hud.js, src/games/kaze/render.js
- gain: Text about 1.6 times larger at 2560x1440 (17 to 28 px in the trial). A 1536x730 laptop window stays at 16 px, and a 1707x1067 window grows to about 17.7 px.
- proof: Trial photographed by injecting the rule: m_scale.jpg, w_scale.txt. It works for text but shows what must be converted: Kumite's title loses its last letter and ITO's card stays 400 px wide. Done when walk.cjs full and wide list nothing cut and no text under 18 px, and the 1536x730 pictures are unchanged.
- risk: Pages that share rem values must not grow: the rule is tied to html.is-gaming, which GameHost removes on exit. Redline has its own sizes, so do it separately.
- **reviewer:** m_wide.jpg shows menus nobody can read from a chair. Same factor as Redline, so the games will feel like one family.
- **do this instead / also:** Convert the px widths in the same change as the rule, game by game: the trial cuts the E off KUMITE and leaves ITO's card small (m_scale.jpg). Never ship the rule alone. Kumite's health bars on very wide screens limited to a 16:9 width: yes. Canvas marks in KAZE too.

### S3-arcade-3 · MACHI and ITO, any change of size · both · effort S · KEEP
- problem: The whole picture goes black for a frame whenever the canvas changes size: when the phone is turned, when full screen is entered, and in MACHI also each time it lowers its own sharpness while you play. A window resize wipes both games the same way.
- evidence: seq_1536_5.jpg in m_seq.jpg shows MACHI black behind its title exactly as the canvas steps from 1196x568 to 1069x508. machi_laptop_1-build.jpg shows the same in play. Cause: games/machi/game.js _frame calls this.draw(dt) and then this._govern(dt), and _govern resizes, which wipes the canvas after it was drawn. The ResizeObservers at game.js:865 and games/ito/engine.js:89 also resize without drawing. black.cjs counted 6 wiped frames in MACHI and 5 in ITO over 5 window changes, and 0 in KAZE and Kumite.
- change: MACHI: call _govern before draw. In both games' ResizeObserver, only note the new size and apply it at the top of the next frame, just before drawing. When paused, draw once straight after. Redline already does the paused half (game/engine.js:107); give it the same rule.
- files: src/games/machi/game.js, src/games/ito/engine.js, src/game/engine.js
- gain: No black flash on turning the phone, entering full screen or when sharpness steps. Needed before the full-screen button ships.
- proof: node black.cjs machi 0 and node black.cjs ito 0 report 0 wiped frames after 5 size changes. Swapping the MACHI order alone (black.cjs machi 1) did not clear the window-change count (still 5), so both halves are needed.
- risk: Low. The old size is shown stretched for one frame instead of black.
- **reviewer:** Seen in m_seq.jpg, and the code confirms it: game.js:748 resizes after drawing. Small, safe, and full screen and turning would flash without it.
- **do this instead / also:** First job of all. One rule for every engine: note the size, apply at the top of the next frame, draw at once; when paused, draw once. Use black.cjs in the standing checks for all five games.

### S3-arcade-4 · Kumite title, pause and move list, phone on its side · phone · effort S · KEEP
- problem: On its side the title menu is taller than the screen: the Japanese mark is cut at the top and 'Exit to arcade' sits on the bottom edge. The pause title is cut too. Because the column is centred, the part above the top edge cannot be scrolled to.
- evidence: kumite_side_0-title.jpg and kumite_side_3-pause.jpg in m_side1.jpg (740x340). styles/games/kumite.css:24 and :97 use justify-content: center with overflow: auto. Move list tabs are 25 px high and the settings switches 32 px (w_res_side.txt, w_kumite_side.txt).
- change: In the existing landscape rule (max-height 520px):
- Title: two columns, logo and story line left, menu right.
- Pause: title above, buttons in two columns.
- Replace centred overflow with auto margins, so nothing is ever above the scroll.
- 44 px targets for tabs, level choice and switches on touch screens.
- files: src/styles/games/kumite.css (rules at lines 24, 97 and 178)
- gain: Every button in view at 740x340 with no scrolling.
- proof: Trial with injected CSS photographed in m_try.jpg: the title fits completely and all six pause buttons fit in one column. The two-column pause still has to be written on .nk-pause .nk-menu. Repeat at 852x340 and 667x320.
- risk: None on desktop: the rules apply only under 520 px of height.
- **reviewer:** Title mark and PAUSED are cut at the top and cannot be scrolled to (m_side1.jpg); the try fixes the title (m_try.jpg).
- **do this instead / also:** In the pause try the title still overlaps the health bars: hide the fight's own dials while paused on short screens. Two columns for the six buttons, 44 px high. With 'Versus 2P' gone on touch the title grid must still close evenly.

### S3-arcade-5 · Night Shift · phone · effort M · CHANGE
- problem: Upright, the drive bar is pinned over the page and hides the search box, and the row of tool icons sits on top of the quote. The waiting picture cuts the car in half at the right edge. On its side, Vibe leaves the bar across the middle of the picture, over the road and the foot of the Tower. Its controls are the smallest on the site.
- evidence: m_chup.jpg and m_chill.jpg. The overlap list shows 'Search Google x CAR' and 'x BIKE' (w_chill_up.txt). styles/site.css:838-857: .ch-bottom is fixed upright but position: relative on its side, so with the cards hidden it rises to the middle. site.css:533: the poster is a wide picture centred, 125 KB. Targets measured: the location button 17x12, Digital and Analog 19 px high, Car and Bike 22 px, text from 8.6 px.
- change: - Upright: fold the drive bar into one 48 px row (Car or Bike, scene, Vibe) that opens the sliders, and put the tool icons in the same row.
- Pad the page by the bar's real height plus the safe area.
- On its side: timer left, the rest right, and in Vibe pin the bar to the bottom and let it fade.
- Tall screens: use a tall waiting picture taken from the same scene, or shift the crop so the car is whole.
- 44 px targets and 12 px text as the floor.
- files: src/pages/Chill.jsx, src/styles/site.css (lines 533 and 836-861), one new tall picture in media/
- gain: Nothing covered, the car visible from the first second, and roughly 100 KB less to download on a phone if the picture matches the size of tall-street.webp (21 KB).
- proof: walk.cjs chill up and side: empty overlap list, no target under 44 px, and in Vibe the bar's bottom edge within 12 px of the screen's.
- risk: Check the live drive's framing on a tall screen too. Here the drive never came up on the phone sizes, so only the waiting picture was seen.
- **reviewer:** The mess is real and one of the worst phone screens (m_chup.jpg): the bar hides the search box and the icons lie on the quote. But the cure does not fit: Car, Bike, scene and Vibe plus four 44 px icons need well over 400 px on a 393 px screen.
- **do this instead / also:** Upright the cards are already in one column, so drop the four icons there. One 52 px row: Drive (opens a sheet with car or bike, scene, cruise, dim), Music, Vibe. Page foot = the row's real height plus the home bar. On its side as written. Use the tall film's still that exists (21 KB) before making a new picture.

### S3-arcade-6 · ITO and KAZE settings and controls, phone on its side · phone · effort S · KEEP
- problem: The panels open already scrolled down: the title and the first rows are out of sight, so the picture quality or difficulty choice looks as if it does not exist. KAZE's Controls page lists only keyboard keys on a phone, with touch explained in one line at the end.
- evidence: ito_side_4-settings.jpg starts at 'Look speed' and the Picture row is gone (m_side2.jpg). kaze2_side_2-settings.jpg loses Difficulty and kaze2_side_3-controls.jpg starts at 'Heavy cut' (m_kaze2.jpg). Cause: autoFocus sits on the last button (Done or Back), in games/ito/index.jsx Settings and games/kaze/index.jsx Settings and Controls, and the browser scrolls to it.
- change: Focus the panel itself (tabIndex -1) or the first control with preventScroll, and only when a keyboard or pad is in use. Keep the title and Done in place and scroll only the rows. On short screens set the rows in two columns. In KAZE, when the input is touch, show the touch controls (stick, Cut, Heavy, Parry, Dodge, Wind) instead of the key list and hide 'Reset keys'.
- files: src/games/ito/index.jsx, src/games/kaze/index.jsx, src/styles/games/ito.css, src/styles/games/kaze.css
- gain: Every setting is seen on opening, and the help matches what the player is holding.
- proof: walk.cjs ito side and kaze2 side: the first row's top is at or below 0 and scrollTop is 0 on opening. Also check at 667x320.
- risk: Keyboard and pad menus rely on the focused button: keep focus for those inputs.
- **reviewer:** m_side2.jpg shows ITO settings opening at 'Look speed'. The autoFocus on the last button is there in both games.
- **do this instead / also:** As written. Also the KAZE haiku and chapters panels, which use the same pattern. Test with a keyboard and with touch.

### S3-arcade-7 · ITO, MACHI and Kumite controls, notch and home bar · phone · effort M · KEEP
- problem: KAZE is the only game that keeps its controls clear of the notch and the home bar. Once viewport-fit=cover is added (already planned in PHONE.md), the ITO and MACHI sticks, buttons and top bars would slide under them on an iPhone held sideways.
- evidence: Uses of safe-area in the sheets: kaze.css 15, kumite.css 1, ito.css 0, machi.css 0, play.css 0. ITO's pause sits 14 px from the corner (ito.css:99) and MACHI's top bars hug both edges (m_side2.jpg).
- change: Ship viewport-fit=cover and this in the same release. The shared frame defines --sl, --sr, --st and --sb as max(12px, env(safe-area-inset-*)). Move the edge offsets in ito.css, machi.css and kumite.css to those variables. Pictures still go edge to edge. Give Kumite's canvas dials the same left and right padding.
- files: src/template.html, src/styles/arcade.css, src/styles/games/{ito,machi,kumite}.css, src/games/kumite/hud.js
- gain: Nothing to press under the notch or home bar, with a full-width picture instead of black sides.
- proof: The browser here has no notch: override the four variables with 47/47/0/21 px and check with walk.cjs side that no control lies in those bands. Final look on the owner's iPhone.
- risk: Adding viewport-fit=cover alone would make ITO and MACHI worse, so never ship it separately.
- **reviewer:** Correct and necessary: ITO, MACHI and Redline use no safe edges at all, so viewport-fit alone would make them worse.
- **do this instead / also:** Do not treat it as priority 2: it is part of the release that adds viewport-fit=cover, together with S2-redline-3 and S1-pages-6, or none of them ships. One set of names: --sl --sr --st --sb.

### S3-arcade-8 · Chhat · phone · effort S · KEEP
- problem: On its side the picture is small with a large empty area beside it, and the pause button and month slider are below the fold. The code panel can sit empty. 'arcade' at the top is a thin link, and the page fetches a font from Google that arrives late.
- evidence: side_chhat.jpg in m_side0.jpg: controls out of view at 852x340. At 740x340 the picture is 192 px wide (canvas 384 at 2x, w_chill_side.txt). chill_side_5-chhat-300.jpg shows the empty code panel. The back link is 12 px high and the play button 34 px. pages/Chhat.jsx loads JetBrains Mono from fonts.googleapis.com, and plan/ph2.txt shows 31 KB arriving at 2622 ms.
- change: For landscape under 500 px high: picture at full height on the left, status, play and months beside it, the code panel below the fold. The back link and play button get 44 px targets and the shared frame's full-screen button. Host the font with the site's other fonts, cut to the letters used.
- files: src/styles/chhat.css, src/pages/Chhat.jsx, media/type/, build.mjs if fonts are listed there
- gain: A picture 25% taller (208 to 260 px) with all controls in view, and no request to Google from this page.
- proof: Trial with injected CSS: m_try.jpg, right-hand picture, everything in 340 px of height. perf.cjs lists no fonts.gstatic.com file.
- risk: The 1080x1920 recording mode (?reel=1) shares this sheet: photograph it before and after.
- **reviewer:** Controls are below the fold on its side, and the try is clean (m_try.jpg). The font belongs on the site.
- **do this instead / also:** Guard ?reel=1 with its own class so the recording never picks up the phone rules. The empty code panel: check it is only the try's timing before spending time on it.

### S3-arcade-9 · KAZE, Kumite, MACHI: sharpness on big or slow screens · desktop · effort M · CHANGE
- problem: The pixel limit in KAZE and Kumite does nothing on a screen at 100% scaling, so an ultra-wide or a 4K monitor gets far more pixels than intended. KAZE cannot step down there at all. KAZE, Kumite and MACHI also only ever go down in sharpness, so one slow moment at the start leaves the picture softer for the whole session.
- evidence: Measured canvas in KAZE: 3440x1440 = 4.95 million pixels against its own limit of 2.75 million (w_wide.txt). Cause: Math.max(1, Math.sqrt(SHARP / area)) in games/kaze/index.jsx:138, and the same in games/kumite/index.jsx:292. KAZE's step-down needs dprCap > 1. No step back up exists in kaze tick, kumite/engine.js:106 or machi/game.js _govern. ITO does recover, and game/govern.js already learns both ways.
- change: Put one small module in games/ (sharpness: limit, step down, step back up after some calm seconds, ignore the first seconds and tab changes), built on the ideas in game/govern.js, and use it in all four. For the two drawn games set the limit at 3.7 million pixels, which is 2560x1440 exactly, instead of the floor of 1.
- files: new src/games/sharp.js, src/games/kaze/index.jsx, src/games/kumite/{index.jsx,engine.js}, src/games/machi/game.js, src/games/ito/engine.js
- gain: 25% fewer pixels at 3440x1440 and 55% fewer at 3840x2160 with 100% scaling. No change at 2560x1440 or on the owner's laptop screen. Pictures return to full sharpness after a slow start.
- proof: Log canvas sizes at 2560x1440, 3440x1440 and 3840x2160. Force slow frames for 5 s, then stop: sharpness must return. Compare a Kumite still at 4K before and after at real size.
- risk: Kumite has hard black outlines where softness shows first. If a difference is visible at 4K, keep full size there and lower the limit only when frames are slow. Do S3-arcade-3 first or each step will flash.
- **reviewer:** It says nothing changes on the owner's laptop. By its own formula that is wrong: at 1536x960 and density 1.67 the canvas is 2.75 million pixels now; a limit of 3.7 raises it to 3.7, a third more work, on the machine that may be running on the Intel chip. The savings are on screens nobody here has.
- **do this instead / also:** Keep 2.75 million where density is above 1, and cap only the floor: ratio = min(density, max(sqrt(2.75M / area), min(1, sqrt(3.7M / area)))). The useful half is climbing back after a slow start: do that in all four with the existing game/govern.js rather than a new module. Belongs to the performance plan.

### S3-arcade-10 · Arcade hall · both · effort M · CHANGE
- problem: On a phone the hall is an introduction first and games second: sideways, not one cabinet is on the first screen, and upright only the first picture. On a 2560 screen the cabinets keep a 1520 px column with wide empty sides.
- evidence: side_arcade.jpg (852x340): the title and text fill the whole screen and the page is 2122 px tall. up_arcade.jpg: the first cabinet starts a little past halfway down, page 2604 px tall. full_arcade.jpg in m_full2.jpg: the cabinets use about 60% of the width.
- change: - Phone: one short line under a smaller title. Put 'plays upright or on its side' on each cabinet in place of the long text.
- On its side: title and line in one row, cabinets in three columns starting on the first screen.
- Upright: Redline large, the other four in two columns.
- Above 1900 px: let the hall grow to about 1900 px and the text with it.
- Remember the last game played and mark it 'Carry on'.
- files: src/pages/Arcade.jsx, src/components/Cabinets.jsx, src/styles/arcade.css, src/games/registry.js
- gain: A game to press on the first screen in every shape, and a page roughly a third shorter on the phone (guess).
- proof: shots.cjs up,side,full '#/arcade': the first cabinet's title and PLAY are within the first screen at 393x660 and 740x340. The 1536x730 picture is unchanged.
- risk: Cabinets.jsx is likely shared with the home page: scope the new rules to .arcade.
- **reviewer:** True sideways: not one cabinet on the first screen (m_side0.jpg). Upright is acceptable. Remembering the last game is a new feature, not a repair.
- **do this instead / also:** Sideways: title and one short line in one row, cabinets three across on the first screen. Upright: shorter text, two columns for the four smaller cabinets. Full screen: takes the container from S1-pages-2, nothing of its own. Drop 'Carry on'.

### S3-arcade-11 · KAZE and Kumite, phone upright · phone · effort S · CHANGE
- problem: Both play upright, but each says otherwise in its own way. Kumite's 'Rotate your phone for a better view' lands on top of the move list and is a 29 px target. KAZE prints 'Best played in landscape' under its menu. On a phone, Kumite's menu also offers 'Versus 2P', which the hall describes as two players on one keyboard.
- evidence: res_up_0-ku-moves.jpg in m_res.jpg shows the note over the 'Pedal Sweep' row, and the overlap list names it (w_res_up.txt). games/kumite/index.jsx:635 shows it whenever the screen is 'title', even with the move list open. games/kaze/index.jsx Title has .kz-rotate. The registry's Kumite line reads '1P vs CPU, 2P on one keyboard'.
- change: One hint in the shared frame: 'Plays either way. More room on its side.' Show it once per game on the title only, never over a panel, close it on the first touch and remember it. Remove both private hints. On touch screens without a pad, hide 'Versus 2P' or label it 'needs a pad or keyboard'.
- files: src/components/GameFrame.jsx (from S3-arcade-1), src/games/kumite/index.jsx, src/games/kaze/index.jsx, src/games/registry.js (a flag for which way a game plays best)
- gain: One polite message, never over anything, and no menu choice that leads nowhere.
- proof: walk.cjs res up: no overlap with the move list. The hint is absent on the second visit.
- risk: Low.
- **reviewer:** Right idea, but Redline plans its own hint with other words ('Better on its side') and its own timer.
- **do this instead / also:** One hint from the frame for all games, Redline included: 'Plays either way. More room on its side.' Title only, once per phone and not once per game, gone on the first touch. Hide 'Versus 2P' on touch without a pad. Part of S3-arcade-1, not a separate job.


## speedCheck: order
STEP 0, before anything else: P1-load-12 (the checking script), and ask the owner for one speed.html run on each graphics chip and on the iPhone.

STEP 1, the phone round as queued. It owns template.html, components/Drive.jsx, game/Shell.jsx, styles/play.css and the shared page styles until it is merged. Put P1-load-2 (one line) and the reload part of P1-load-7 into its template.html edit, and the film start and fallback from P1-load-6 into its Drive.jsx edit. These can run beside it, because they touch none of those files:
  A. Build: P1-load-5 and the keeping of old files from P1-load-7 (build.mjs, lib/chunks.js, GameCanvas.jsx).
  B. Redline, small and safe: P2-redline-5 (render/post.js), then P2-redline-6 (govern.js, engine.js and its test).
  C. KAZE feel: P3-games-3 (kaze/render.js and index.jsx), then the small version of P3-games-1 (kill.js, bristle.js, brush.js, cine.js, with one line in render.js, so the same person after 3), then the run only of P3-games-2 (the kaze-anim tools and figure files).
  D. Chhat: P3-games-7 tables first, then the small steps of P3-games-6.

STEP 2, the big loading gain:
  A. P1-load-1 with the four corrections, then the bays of P1-load-3 (track files, map.js, goals.js, build.mjs, so after 1A). One person.
  B. P2-redline-3 limited to the merged tiles (render/place.js), then P2-redline-4 (the sign sheets). One person, beside A. Test A and B together with a trip through all maps.
  C. One shared governor, P3-games-4, for KAZE, KUMITE, MACHI and ITO. Needs 1B and must wait for 1C, since it edits kaze/index.jsx.
  D. The correct car in Redline's menu still, after the phone round has fixed the menu's framing.

STEP 3, one job each, side by side:
  A. ITO: P1-load-8 with P3-games-11, after 2C.
  B. MACHI: P3-games-9, then the smoothing part of P3-games-10, after 2C.
  C. Night Shift on the phone: P3-games-5, after the phone round.
  D. KAZE download order: P3-games-8, together with the other gaits of P3-games-2 once the owner has chosen the number of drawings.
  E. Pages: P1-load-9, P1-load-10, then P1-load-4 after 2B, because both touch the sign drawing code.

STEP 4, Redline, one person at a time, since all of it meets in engine.js and world.js: P2-redline-2 together with the car redesign, then the safe half of P2-redline-10, P2-redline-11, the mirror part of P2-redline-8, and P2-redline-12 last. Then measure opening again on the owner's machines and decide on P2-redline-1.

Only with the owner's numbers: P2-redline-7 and 9. Only after counting: P3-games-12. Last: P1-load-11.

After every step run all tests, the checking script, and desktop photographs at 1440 by 810 that must not have changed.

## speedCheck: missing
- The owner's own numbers. No plan has one figure from the RTX 4070, the Intel chip or the iPhone, yet eight items rest on guessed card costs. Ask for one speed.html run on each before P2-redline-7, 8 and 9, and add to it: time to the live menu, late frames in a minute, chosen size, and whether the browser lends the card's clock.
- Low Power Mode outside Redline. KAZE steps down above 26 ms, KUMITE above 26, MACHI above 24, ITO above 22. At 30 a second (33 ms) all four go soft and stay soft. Read in the code. This is likely what the owner sees on a phone with a low battery (guess).
- The still behind Redline's menu always shows the default car in white (media/redline/tokyo.webp, 1120 by 630). Somebody who saved another car or paint sees the wrong car for seconds, and an upright phone gets a crop of a wide picture. Make small stills per car and one upright set, about 30 to 60 KB each, only the needed one fetched. Cheaper and sooner felt than splitting the city build.
- Total work of laying Tokyo. All plans move the work or slice it, none makes it smaller. In the stored profile (open-ph1.json) copying drawings to the card costs 1.1 s, but that is mostly this machine. Real script costs worth a look: bake 0.50 s, sample 0.46 s, garbage 0.61 s, quad and vert about 1.0 s together. The note in P1 that buildWalls is most of it is wrong: it is 0.88 s of about 10.
- A speed check for tilt steering and landscape. Tilt sends about 60 messages a second: write them straight to input().axis, never into React state. Measure script time with tilt on, and check that turning the phone in a drive makes one resize, not a series, because each one makes new full size buffers.
- What React does while driving. The dials are told every third frame. Nobody counted how much of the 6 to 7 ms of script is the page redrawing itself. Count renders in one minute of driving after the phone round has changed the layout.
- Leaving and coming back. Nobody timed going from a game to home and in again, or ten changes of screen in a row. I checked only map changes in Redline: memory falls from about 379 to 78 MB when leaving Tokyo, so no leak there.
- Repeat runs. KAZE and Chhat claims came from one run each and did not repeat. Any gain under 30 percent needs five runs in changing order. Heap figures must come from the browser's debugging port, because performance.memory gives rounded, old values.
- The empty file /v1 at the root of this machine is still there (I looked). It is harmless and left for the owner or the coordinator to delete. /dev/null is a proper device again.

## screenCheck: order
STEP 0, one person, first, short (everything else depends on it)
- Write the contract from 'missing' (key, target, edge names, two phone conditions, size factor, message place, words).
- Black frame fix, S3-arcade-3 (machi/game.js, ito/engine.js, game/engine.js).
- tokens.css: edge names and phone conditions. lib/fullscreen.js. GameHost.jsx and arcade.css become the shared frame: edges, full screen, wake lock, loading picture. Do not switch the size rule on yet.
- Move Night Shift's rules out of site.css into their own styles/chill.css, with no visible change, so two people can work without touching the same file.
- Standing photograph test with all sizes, and the 'before' pictures.
- viewport-fit=cover stays on a branch until all of step 1 has its edges done.

STEP 1, the phone round, six lanes side by side, no shared files
A. Pages: site.css, tokens.css, Hero.jsx, Nav.jsx, Drive.jsx, PhotoStrip.jsx. Running car plus S1-pages-3 first, then the sideways half of S1-pages-6 (bar, hero, tiles), then the phone half of S1-pages-4.
B. Case files: comic.css, Project.jsx, the new Viewer, tools/webp.py. S1-pages-5 with the tall pages and S1-pages-7 as one change, then the case half of S1-pages-6. B hands Viewer to A for the photos.
C. Redline screens, ONE person, in this order: S2-redline-1, 4, 2, 3, then 5 (Shell.jsx, play.css, redline-police.css, PoliceHud.jsx, Radio.jsx, SongPanel.jsx, render/world.js). These share files and must not be split. tilt.js and the message picker are separate files with their own tests and can be written beside it.
D. ITO and MACHI: S3-arcade-6 and 7 for ITO, 7 for MACHI (their own folders and sheets).
E. KAZE and Kumite: S3-arcade-4, 6, 7, the 'Begin' fix, hiding Versus 2P. Do this before the KAZE movement work, which uses the same folder.
F. Night Shift, Chhat and the arcade hall: S3-arcade-5, 8, 10 (chill.css, Chill.jsx, chhat.css, Chhat.jsx, Arcade.jsx). Cabinets.jsx belongs to F; A sends its wish for the Redline picture there. arcade.css stays with the frame owner, so hall rules go in a block at its end.
Release together with viewport-fit=cover. Then ask the owner for one look on the iPhone: upright, on its side, tilt, lens 0.85 or 0.76.

STEP 2, full screen, side by side after step 1
A: S1-pages-2 with the tall-window step, then the desktop half of S1-pages-4, then S1-pages-8 trimmed.
B: S1-pages-1 (2560 px pages last), then S1-pages-11 trimmed.
C: S2-redline-7, 6, 11, in that order, in Shell.jsx and play.css.
Frame owner with D and E: S3-arcade-1 step 2 (pause, sound, one row of three, the hint from S3-arcade-11), and S3-arcade-2 game by game with its px widths converted.
Beside C, by somebody else: S2-redline-10 (Roam.jsx, map.js); its CSS goes in its own block at the end of play.css, merged by C.
Show the owner before and after at 1536x960 for the bar change in S1-pages-9.

STEP 3, small and separate
S2-redline-9, 8 and 12 (all in engine.js, so one person, and after the performance plan has finished with that file), S3-arcade-9 as corrected (performance lane), S1-pages-10, tablet pass, second mood, keyboard and less-motion pass.

If time is short, these seven change the most for the owner: running car with S1-pages-3, S2-redline-1, S2-redline-4 with 2 and 3, S1-pages-5, S3-arcade-3, S3-arcade-5, and the tall-window step in S1-pages-1 and 2.

## screenCheck: missing
- The owner's own full screen was never photographed. All three plans used 2560x1440 at density 1 and 1536x730. Their laptop in full screen is about 1536x960 at density 1.67, or 1707x1067 at 1.5 (from the 1.67 the plans use; ask once to be sure). There the case files use 1120 of 1536 px, the photos are still cropped, and the slide is 32% of the screen beside a half empty panel (rv/plan/R-screen/s_full.jpg). Every rule that starts at 1900 px does nothing for them. Add 1536x960 and 1707x1067 to the standing sizes and add the tall-window step (min-width 1400, min-height 860), which leaves 1440x810 and 1536x730 untouched.
- One written contract before anybody builds, because the plans disagree. Key: Alt+Enter (not Shift+F), caught before the games. Target: documentElement (not .gamehost). Edge names: --sl --sr --st --sb = max(14px, env()). While playing only Pause is on screen; Sound, Full screen and 'Back to the arcade' sit in one row on title and pause. One message place on touch: upright below the top block, sideways top centre. One hint about turning the phone, same words everywhere. One size factor, cap 1.75.
- Two conditions for phones, used everywhere: upright = max-width 760 and portrait; sideways = max-height 500 and landscape. Today a phone on its side that is narrower than 760 gets the dock and the sideways rules together, and the hero buttons end up behind the dock (R-screen/667x331_try_-.jpg). Test at 667x331, 740x340, 852x340 and 932x380. The 852 size only exists on the owner's iPhone after viewport-fit=cover.
- Phone behaviour that layout pictures do not show. No wakeLock anywhere in the source, so a tilt drive can dim or lock. The thumb zones start at the very left edge, where iPhone Safari listens for its own swipe back (guess, test on the phone): keep steering working from 24 px in and never let a swipe leave a race without the pause menu. Also long press menus and double tap zoom on the buttons, and coming back after a phone call: paused, sound back on the first tap.
- The wait before each game has no design. Play.jsx shows an empty page until the menu arrives, and GameHost shows only a name. On the slowed phone the first real picture came at 3.4 s for Redline and 4.2 s for ITO (ph1.txt, ph2.txt). Show the cabinet's own picture (already loaded in the hall, 15 to 35 KB) full screen with the title and a thin line at once, and fade into the live menu. Same frame for all five games. It feels faster than any saving in bytes.
- KAZE upright: 'Begin', the first thing to press, is written on the dark hull of the boat and can hardly be read (S3-arcade/m_up1.jpg, R-screen/kaze_begin.jpg). Move the menu 40 px down, or anchor it below the boat. Nobody listed it.
- Tablets and half windows are not covered by anyone: 820x1180, 1180x820 and a 1000 px wide window sit between the phone and desktop rules. One photograph pass each, fix only what is broken.
- Outrun mood, reduced motion and keyboard were not looked at in any plan. Every changed screen needs one picture in the second mood, one keyboard walk and one run with less motion before release.
- The home film is 1680x944, stretched over 2560 real pixels in the owner's full screen, so it is the softest thing on the biggest picture. A sharper film would weigh far more than today's 3 to 5 MB, so I would leave it. Say so to the owner instead of letting them find it.
- A standing test. Turn shots.cjs into one list of screens (all pages, and title, playing, paused and results for each game) by sizes 393x660, 375x553, 667x331, 740x340, 852x340, 1440x810, 1536x730, 1536x960 and 2560x1440. It should fail on: overlaps, anything under the dock or inside forced edges of 59 and 21 px, targets under 44 px on touch, text under 12 px, squashed pictures, sideways scrolling, and any difference at 1440x810 that is not on the agreed list.