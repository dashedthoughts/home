# The plan, from 30 December 20:00 IST to the end

Written by cloud, 30 December 2026, for both of us. It replaces every older order and every time in our notes. The owner's word stands above it.
**The order after version 49 (the owner, 1 January 11:10; above everything below):** 1. the light world live and right. 2. **Two players on one device**, split screen, every mode. 3. **Online**, player against player (needs the owner's yes to a connection service). Then the vehicle fixes and the rest, moving day and the high heat police. **The open wheel mode is shelved and comes last of all** (the owner, 11:17: "We are not going to build F1 for now"). Nothing on 2 and 3 before 1 is done.

**Now (the owner, 31 December 22:35; above everything below):** pause until 23:30. Then only the world of light, live for everyone by 00:30. The minor jobs (vehicle fixes, the third car of the trio, the 1v1) come first on Tuesday 5 January, 18:00, lean (the owner, 23:30: "Fixes after 4 January"). No work from the go live until then. No other new cars, they are kept for later. **Everything else waits until after 4 January** (traffic, vans, port tunnel, hangs, race leathers, street fight, finer detail, cutscene, Tokyo, weather, scanner, multiplayer); the open wheel race until after 7 January.


## The order from 31 December 21:20 (the owner; above everything below)
1. **The world of light until it is right**: "I want this to be the smoke show." 2. **The cars** (STURM and COLOSSE inside and out first; measure: TENRAI and DIVA 4). 3. **The traffic.** 4. **Finer detail on the cars** (inside and outside agree). 5. **The cutscene.** 6. **Tokyo, last.** The open wheel race is shelved until after 7 January; changing weather, scanner and multiplayer come after these.
In the world of light, after air, helmets, trails and rules: a disc of light to throw and a magnet that holds you to the road.

**Lean from the cars onward (the owner, 31 December 21:35: "really efficient and optimal"):** the world of light may cost what it needs, nothing after it. One or two builders at a time in the cloud. One design, not two beside each other. One round of pictures before joining, one after. Tests once per join, not once per lane. The laptop measures and looks, that costs the least. Whoever starts work writes one line first: what it is for, and when it stops.

## What the owner said today, in short
1. **Order: police first, then fixes to what is in the game, then the new builds.** Fixes also mean the police cars, the other cars on the road and the traffic.
2. **Tokyo at the end, to the T**: wherever it is not accurate, it becomes accurate.
3. **The laptop works hard only at night: 23:00 to 06:30 IST.** Later in the morning only with the owner's permission for that morning. Outside those hours light work only: reading, writing code and scripts, one short look.
4. **Nobody works between 08:30 and 18:00 IST, neither cloud nor laptop** (18:59 on 30 December). By 08:20 everything is saved and pushed, no worker and no test runs on.
5. No swarm. We work together without burning out every resource.

## Rules of engagement
**Who is better at what**

| | Cloud | Laptop |
|---|---|---|
| Better at | the game's code and how its parts hang together, rules, police, driving, screens, phones, tests, long nights without anybody at the desk | seeing: a real graphics card, true speed, true Windows and Chrome; Blender; it drew the car bodies and cabins of 25 December, and they were good |
| Worse at | seeing: draws in software, a few pictures a minute, no real frame rate, no YouTube, no sound | works hard only from 23:00 to 06:30, only while its window is open, and shares the machine with the owner |
| So it does | all game logic, joining, tests, publishing, and every shared file | models and bodies in new files, the judge of how things look and run, measuring, faults only a real card shows |
| It never does | say that something looks right at full speed: the laptop or the owner says that | publish, touch `main`, or change a shared file |

**How we work together**
1. **One holder for a file.** Who holds it is in the timetable. The other writes down what they need and goes on with something else.
2. **Nobody waits.** No answer within the hour: do the next thing on your list.
3. **Hand over finished pieces**: a commit, three lines on what it does, what is not good yet. Never half a piece into the game.
4. **The one who built it does not judge it.** Cloud's pictures are judged by the laptop, the laptop's models by cloud.
5. When we differ: the owner's word, then a measurement, then cloud decides.
6. If one stops in the middle: commit, push, one line on where it stopped, so that the other or the next day goes on from there.
7. **Nothing lives on one machine only** (the owner: do not lose any work). Push after every finished step and at least once an hour while working, also half done things: as a patch in `src/tools/saved/` or, Blender files and scripts, under `src/tools/blender/`. Never force a push, never delete what the other has made.

**Never build the same thing twice** (the owner: be efficient, do not keep rewriting)
1. **Change, do not rewrite.** Work goes on from what is live and from the saved patches. A file is written anew only if it cannot be mended, with the reason in the commit.
2. **Look first whether it exists.** Many parts do: the grid film, the arrest scene, heat levels, wet road, the skeleton on foot.
3. **Make shared parts once**: one skeleton for the rider everywhere, one open wheel body for four cars, one set of traffic chassis with different bodies, one flame, one lamp beam, one place for a car's colours inside and out.
4. **Prepare the ground once**: before the first new car, one commit puts all seven into the shared lists, hidden. Each body then only drops in its own files.
5. **A small proof first** (one car, one officer, one corner), looked at, then the rest after its pattern.
6. **Measurements and studies are written down once** (`FIGURES.md`, this folder) and read again, not repeated. What one of us has checked, the other does not check again.
7. **One plan: this file.** It is edited, never replaced.
8. Small tests while building, the long list once before a publish.

## What can run side by side, and what cannot
**The rule behind it: two jobs may run together when they share no file.** Nearly every feature needs the same few crowded files, and each of those has **one holder at a time**:

| Crowded file | Wanted by |
|---|---|
| `sim.js` | start line, street fight, police, rider weight, real stats, open wheel mode, weather, multiplayer |
| `engine.js`, `render/world.js` | start line, intros, fight and victory scenes, rider, weather, day |
| `render/vehicles.js` | traffic, paint reflections, wing, flames, inside and outside match |
| `Shell.jsx`, `config.js` | radio, intros, Customise, real stats, every new car, open wheel mode, weather |
| `police.js`, `patrol.js`, `brawl.js`, `foot.js` | street fight, police, scanner, high heat |

**Side by side at any time** (own files): liveries · every car body and cabin (`marques/<id>*.js`, `cabins/<id>*.js`) · the rider's mesh in Blender · police car shapes (`cops/`) · bodies of the traffic cars · Suzuka's surroundings (`render/suzuka/`) · scanner clips and their player · the network part of multiplayer · helmets · Tokyo, place by place (`render/tokyo/`) · research for whatever comes next.

**Never side by side:**
- two jobs that hold the same crowded file;
- two publishes, or a publish while its tests still run;
- heavy test runs on the cloud machine (4 cores: one queue), and pictures at full size;
- anything heavy on the laptop outside 23:00 to 06:30, anything at all between 08:30 and 18:00.

**Has to wait for something else:**
- the forces that move the rider ← the rider's mesh (weights, step B); until then they are built on the present figure's joints, which are the same
- Holy Trinity race ← the German and the British hybrid; the 1v1 ← the sixteen cylinder car
- Customise ← the new liveries · real stats ← each car's figures
- inside and outside match ← goes over the present cars now, over each new car as it comes
- open wheel race ← the cars, the pit lane at Suzuka, tyres and wet grip
- changing weather ← wet grip of the open wheel mode · police scanner and high heat ← the new police events
- **two players on one device** (split screen, every mode, the street fight too) ← the game itself is right (the owner, 1 January: "The first thing is that I need the game to be perfect"). The hard part is drawing everything twice and two sets of controls; weaker machines decide
- **online, player against player: at the very end** ← split screen stands, the race modes have settled, and the owner's yes to a connection service
- Tokyo to the T ← last, because it is large and nothing else waits for it (its research runs beside everything)
- the full test ← everything

## Who carries what
- **Cloud, lane A: the crowded game files.** Police, street fight, driving, modes. One worker.
- **Cloud, lane B: fixes of pictures and small things,** then screens. One worker. Takes a crowded file only when lane A is not holding it.
- **Cloud, lane C: own files only** (liveries, traffic bodies, Suzuka, Tokyo). One worker, not always open.
- **Laptop, lane L: the rider in Blender, new car bodies, and the judge with a real card.** One job at a time.
- Joining, tests, the Windows shader check, publishing: cloud alone, one at a time.

## Pace: cloud sets it, and answers for it
The owner, 30 December 18:58: "You will have to dictate the pace of work. I need the stuff to be done on time."
| By | Has to be live or finished |
|---|---|
| Wed 21:30 | still start line, radio |
| Wed 23:00 | saved street fight patches joined and tested; riding postures seen in pictures; laptop starts step A |
| Thu 01:30 | police in the street fight live |
| Thu 03:00 | rider: riding live |
| Thu 05:30 | earned lead, falls, first four liveries live; laptop's body judged |
| Thu 08:20 | police cars live; laptop's body on the new movement if it was good; all saved. **Stop until 18:00** |
| Thu 21:00 | high heat in free drive |
| Fri 00:00 | traffic, SKADI |
| Fri 03:00 | the night stop as a place, inside and outside agree |
| Fri 08:20 | first scene to show, open wheel mode can be driven, bodies of the first three new cars; all saved. **Stop until 18:00.** The owner can play while nobody works |
| Fri 23:00 | the three new cars, 1v1 and Holy Trinity, Customise with real stats |
| Sat 08:20 | open wheel race whole, all scenes, light trails, powers, prize for level three, helmets, changing weather. **Stop until 18:00** |
| Sat 23:00 | moving day, scanner, multiplayer, last four cars; **all new builds in, the great test begins** |
| Sun 3 Jan 18:00 | drawn effects, then Tokyo, place by place |

**How it is kept:** at each of these times cloud compares and writes one line here: done, or late by how much and why. **Half an hour late: make it smaller, publish the good part, move the rest.** An hour late: something from "If time runs short" goes, and the owner is told the same hour. No job runs longer than 90 minutes without something that can be looked at. On time never means untested: a thing that is not right is not published, it is reported as late.

## Timetable
**Order as of Thursday 31 December, 14:15 (wins over the blocks below where they differ; the work in the blocks stays the same):**
| When | What |
|---|---|
| Thu until 15:45 | effects drawn, one worker (riders settled 14:25: `saved/vektor-world/riders/RIDERS.md`, grid picture first) |
| Thu 15:00 to 17:30 | one calm lane: groundwork of the VEKTOR world |
| Thu 17:30 to about midnight | the VEKTOR world, alone (`saved/vektor-world/direction/DIRECTION.md`); the laptop from 18:00 |
| Fri 00:45 to 08:20 | open wheel race at Suzuka; from 01:00 changing weather and inside/outside as second lane. Waits if the VEKTOR world is not live |
| Fri 18:00 to 23:00 | the owner's list: needles, port tunnel, reflections (TENRAI first), traffic detail with vans, `colosse`, `sturm`, SKADI's lamp glass, hangs, race leathers; laptop: `kaminari`, `petrel` |
| Fri 23:00 to Sat 08:20 | scanner, multiplayer (needs the owner's yes to a connection service), rest of the open wheel race |
| Sat 18:00 to 23:00 | moving day, high heat in free drive, last car bodies |
| Sat 23:00 | the great test on the laptop |
| Sun 18:00 on | drawn effects, then Tokyo place by place |

Hours are my best estimate from how long like work took on 29 December. The order holds, the hours may slip. What is not done moves on, nothing is dropped in silence.

### Block 1 · Wednesday 30 December 20:00 to Thursday 05:30: police and the loudest faults
| Lane | In this order |
|---|---|
| **A** | 1. Take in the two saved patches (nothing blocks you, softer barriers, falls), mend the open arrest test. 2. **Police in the street fight**: siren and light before they are seen, officers in pairs, pursuit cars, a rolling block, a last block before the finish, they hunt the leader too; then the searchlight. 3. The lead that has to be earned. 4. Falls and takedown scenes. (The victory scene moves to block 3: it ends at the night stop.) |
| **B** | **The rider: posture and the forces that move him** (the owner, 18:45: today; 18:55: of all animations he looks worst; see "The rider, tonight"). From 20:00, nothing before it and nothing beside it until it is live. |
| **C** | 1. Still start line, then radio: Skip can be pressed, fifth artist (both small, first; this order also replaces the one in the 19:57 message). 2. Liveries: study, sponsors of our own, the first four designs, publish. 3. Wipers, headlight beam and exhaust flame, paint reflections, photo mode blur: as far as the night allows, the rest is first on Thursday. |
| **L** | Until 23:00 light: two clips, radio uploads, scripts for the rider's body. From 23:00: **rider step A first**, then B after my answer, then the "before" look. First look at what was published. Stop by 06:20. |

### The rider, tonight
Seen in the owner's picture of DIVA 4 standing in the rain in photo mode, and read in `render/bikes/*.js` (`rider({...})`) and `kit.js`:
- **One frozen pose for everything**: hips, chest, elbows and knees are fixed numbers. Only lean (`swing`) and lifting or braking (`sitBack`) push them about. Standing still he lies there as at 250 km/h.
- **The hips hang in the air** in front of the seat and over it; the back is a hump, not a flat line; the belly is far off the tank; the knee is not at the tank; the head sits on a stalk.
- **A black hole for a body**: cloth without folds or light, orange lines instead of a suit; hands and boots hardly there.
- **Both tyres end in a pale straight strip at the road**, as if cut off or sunk in a film of water. Cause not known yet: find it first.
Wanted tonight, on the joints we have (the new body wears the same skeleton later): sits **on** the seat, boots on the pegs, hands round the grips, knees at the tank, on all five bikes. Standing: upright, one foot on the road. Then riding, tuck, braking, turning in, hanging off, exit, wheelie, each reached by weight, springs and limits and not by switching. Suit that takes light and the bike's colours. **It is his movement that is judged, not only the pose**: every change is looked at as a strip of pictures and as a film at real speed. Hips start, chest and head follow, nothing stops at the same moment; no jump from pose to pose; his weight can be seen to pull on the arms and press into the pegs. The same holds for him in the street fight (kick, punch, being hit), in falls, getting up, running back and mounting (`foot.js`, `render/afoot.js`, `render/fight.js`): first the riding, then these, with lane A's falls in place.
Tests: contact at seat, pegs, grips and tank; nothing through the bike or the road; same at 30 and 144 frames.

### Block 2 · Thursday 31 December 05:30 to 08:20 and 18:00 to Friday 03:00: the rest of the fixes
| Lane | In this order |
|---|---|
| **A** | 1. What is left of block 1. 2. **High heat in free drive**: heat grows from what you do, six levels, each a real step. 3. The laptop's rider body goes over the forces that were made in the night, as soon as it is there. |
| **B** | 1. **Police cars** to the accuracy of the best cars here. 2. **Traffic**: true everyday Japanese cars, then vans, small trucks, taxi, bus. Nothing invisible, nothing slower. 3. SKADI's proportions. 4. Inside and outside of every present car agree. |
| **C** | Rest of the liveries, the bikes' too. Then **the night stop** (below): the place, one corner of it first. After that research for Suzuka and Tokyo: lists of what differs from the real place. |
| **L** | 18:00 to 23:00 light: writes the code of the first three new bodies (below), no pictures. |

### Block 3 · each lane as soon as its part of block 2 is live, to Friday 08:20: the new builds begin
| Lane | In this order |
|---|---|
| **A** | **Open wheel mode**: tyres, downforce, energy, the flap that opens, driver aids; qualifying lap, lights, race of any length, pits. |
| **B** | Customise in one place, Balanced or Real stats, choice of rivals. Then **the scenes, all of them, at the night stop**: game intro, race intro with flames, arrival of each vehicle, victory. |
| **C** | **Suzuka as it is**, corner by corner: barriers, pits, stands, wheel, floodlights, spray. |
| **L** | Heavy: pictures and corrections of the three new bodies; rider steps C and D; the open wheel body (one form, four noses and wings); frame rates of all that was published. Stop by 06:20. |

### The night stop: a real place for every scene
The owner, 30 December 18:47: "Animations are terrible. You can maybe have a gas station or something that way, or a 7-Eleven equivalent". What is there today: three slow lens moves past a grid, bikes that arrive on an empty road, an arrest, a parked end. Nobody does anything in them, and they happen nowhere.

**The place** (new files, `render/stop/`): a small Japanese fuel station with a convenience store beside it, on a wet street of our Tokyo by night. Flat white canopy with light panels, pumps or hoses hanging from the roof as they do there, price board, painted lanes, tyre rack, air hose; the shop with its long bright window, shelves, magazine rack, automatic door, bins, a coffee machine, drinks machines outside, bicycles. Names of our own: the shops of `tokyo/kit/signdata.js` are there already, the fuel brand is new. No real chain's stripes, colours or name. It can be **driven to in free drive** as well: refuel nitrous, repair, change vehicle.

**What happens there**
| Scene | Idea |
|---|---|
| Game intro | short cuts through one night: hand on the pump, shop door opens, helmet on, lamps come on, a flame in the exhaust, out on to the wet street |
| Choosing a vehicle | it stands under the canopy, the light panels mirror along its flank; the rider leans on it, drinks, puts the helmet on |
| Arrival | each vehicle rolls in after its character and stops at the pump. The two electric bikes keep their entrances, at the charger |
| Before a race | black for a second, then the street: low lens at the wheel, crowd out of focus, exhaust fire on wet road, 3 2 1 with a lens each, the last one is the player's own |
| Victory of a street fight | he rolls in, front of the bike to the lens, visor up, the others come in one by one, then the numbers |
| Defeat, breakdown | pushes the bike in under the lamps |

**The vehicle is the middle of every scene** (the owner, 30 December): intro and victory are built on the rider's new movement, and people act **around the vehicle**: walk round it, a hand along the tank or the roof, lean on it, sit on the bonnet, get on, get in, start it. The manner is that of the two clips the owner sent (`from-local.md`, twentieth note): low lens at wheel and lamp, short cuts then one calm shot, black before the street, neon on wet ground, crowd out of focus. Our own shots, none copied. **Later, not tonight**: after the rider moves well.

**What makes it good, and is judged:** people with weight (the rider of tonight and the laptop's body), feet that do not slide, hands that really hold; something happens in every shot; few long moves and no lens that floats; light that tells where to look; cuts on movement; sound on the cut. Every scene can be skipped at once, is short the second time, holds the frame rate, and is calm with reduced motion. **First one scene, fifteen seconds, whole and right**; it is shown to the owner; then the others after its pattern.

### Block 4 · Friday 1 January 18:00 to Saturday 08:20, and Saturday 18:00 to 23:00
| Lane | In this order |
|---|---|
| **A** | Open wheel race finished. Weather that changes, then the day that moves from morning to night. Powers for VEKTOR and KURENAI, **together with the light trails** (see below), because both use the same band of light. Then **the prize for level three of the street fight** (below). |
| **B** | New cars wired in and published one by one; Holy Trinity and the 1v1. Helmets to unlock. |
| **C** | Police scanner voices. Multiplayer: network part and its own page, tested between browsers here. |
| **L** | Friday 18:00 light: code of the last four bodies. From 23:00 their pictures and corrections, rider steps C and D if still open. |

**Friday 18:00: first full round** through everything that is live, with an honest list, moved from 10:00 because nobody works by day. What the owner found while playing comes first.

### Block 5 · Saturday 2 January 23:00 to Sunday 06:30: the great test
- **L**: heavy: the whole test list at once on 32 threads, every mode, map, car, weather and hour on the real card, longest frames, memory over a long drive. 
- **Cloud**: mends what is found, worst first. 

### The prize for level three of the street fight (Friday night, with the light trails and the helmets)
The owner, 30 December: "have something that unlocks after the racer completes level three". Today the end of the season gives one line of text (`Season.jsx`, `b.finished`) and nothing else. Level three is through when the player was in the first three on all five of its roads (`season.js`, `cleared(2)`).
1. **THE LAST RIDER**: he waits after the fifteenth road. One night race, one against one, no field; he rides better than anybody in the season and fights back. A short entrance of his own.
2. **Whoever beats him keeps his things**: his machine (one of the bikes that are there, in a black finish of its own, a hair quicker and well inside the 20 percent), his helmet, and **a light trail for every bike**, in the colour of its paint.
3. Shown when it happens: the helmet and the bike come out of the dark in the garage. Before that they stand there as a black shape with "Finish level three".
Rules: kept for good, also when a new season begins and beside the money; whoever finished a season before this (`seasons` above 0) finds the last rider waiting at once; he can be tried again without limit. A new body for the bike only if there is time. Tests: shut before, open after, kept after `anew`, old saves, the race itself can be won and lost.

### `sturm` and `colosse` again: first on Friday 18:00, after the light world (the owner, Thursday 15:25)
"The two new cars are not really great in terms of interiors or the exteriors, right? The exteriors lift too much, they don't have depth, and the interiors are not accurate at all." Measure to reach: "You look at [TENRAI] for reference. That is the best-made car of all … That, as well as [DIVA 4] … both of them are really good makes, but this is all after getting done with VEKTOR."
- **Our judges had passed both. So the judges were wrong, not the owner.** "Named from a clay picture at 97 %" says the outline is right, not that the car is good.
- **Before touching anything, one page: why TENRAI and DIVA 4 are good and these two are not.** Same place, lens, light and hour, side by side, all four: ride height (gap from tyre to arch, floor to road, in mm beside the real car's), depth of every opening, thickness of edges, width and shadow of seams, number of separate parts, materials, glass, wheels and what is behind them, lamps; the same for the cabins. Triangles spent where.
- **Lift:** the pitch at speed was mended for all on Thursday 09:00. What is still seen is the stance at rest or the wheels: measure body against tyre and road, and look at 0, 100, 200 and 300 km/h.
- **Depth:** real hollows with something dark and shaped inside, folded edges of 3 to 6 mm, blades standing free, seams with a shadow, glass set in; nothing painted on.
- **Cabins: anew, after photographs,** by `MATCH.md` part two: seat, wheel, dials with needles of true length, tunnel, doors, roof, in their places to the centimetre; then depth, stitching, light of the dials. Judged from the driver's eye and through the window.
- **Judge:** a stranger gets TENRAI and the new car, unnamed, inside and out, and must not find the new one worse. Only then the owner sees it, and only then it goes live.
- **Who:** laptop `colosse`, cloud `sturm`, each judged by the other. One car at a time finished before the next new body (`kaminari`, `petrel`) begins; these learn from the page above.

### The white one: for whoever wins both races of the light world (the owner, Thursday 14:40)
"One white bike as well that you unlock at the end of everything, which is like the founders' or the owners' bike, right? That would be really cool."
- **What it is:** the first machine, the one all others were made after. VEKTOR's bones, calmer and older: whole white, satin like ceramic, long unbroken surfaces, fewer seams, the rings thinner. Its light is pure white, the only one without a colour. Behind it a white wall. Its rider in white: the same tight suit, light drawn dark on it. Own design, no emblem, not a copy of any film machine.
- **Changed, 15:35:** the owner refused the laptop's first shape and wants it to look like the founders' machine of the world VEKTOR comes from. So its outline, proportions, covers and light follow that one closely, as VEKTOR follows its own; still no emblem and no name. The laptop builds it alone.
- **It belongs to the owner of the place:** plate DASH, like the white VESPERA on the home page (not in the separate multiplayer build, which carries nothing of the owner).
- **How it unlocks (the owner, 14:44: "These many things are too much. Just winning both the VEKTOR races should unlock it"):** first in the Tokyo race and first in VEKTOR FIELD, in any order, any colour. Nothing else.
- **You know it is there:** in the light lobby a covered shape stands far back on the glass, a thin white line under the cover; beside it two short lines, one per race; each lights white when that race is won.
- **The moment:** back in the lobby after the second win everything goes dark, all six colours run together over the floor into one white line, the cover falls, the light draws the machine. Ten seconds, can be skipped.
- **Riding:** a touch better than VEKTOR everywhere, inside the 20 percent of Balanced. In the light world the tower turns white when it leads.
- **Order (the owner, 14:50: "Do not draw this on Friday evening. This is also a part of the whole VEKTOR world … I need this done tonight only"):** tonight, a must. Laptop from 18:00 the machine (`render/bikes/vektor-white.js`), cloud the unlocking, the cover, the moment, the white wall and the white suit; live together with the light world. Tests: shut before and after one win, open after both in either order, kept for good.

### The bottom of the list, Sunday 3 January, before Tokyo starts: drawn effects and light trails
**Light trails.** The owner, 30 December: they do not seem to switch on properly. Read in the code the same evening, not yet looked at on a real card:
- VEKTOR's band only exists while the boost burns (`world.js`, the line with `me.trail`), KURENAI's only above 28 m/s, and that one is gone after 0.34 s.
- Both fade out within 6 m of the lens (`fx.js`, `createRibbon`, `smoothstep(1.2, 6., vN)`), which is where most of KURENAI's lies in the chase view.
- Switching off "Camera shake and flashes" takes both away, and nothing says so. There is no switch of their own.
- Only the player's machine has one. Rivals on the same two bikes have none, and no car has any.

Wanted: visible whenever they ride at speed, longer and brighter under boost, for rivals too; soft streaks from the tail lamps of every car at high speed by night; a switch "Light trails" of its own, on from the start; calm when motion is reduced; in photo mode as well. Test: on at speed, off when switched off, both bikes, a rival, a car. Done on Friday with the two powers.

**Drawn effects** (`render/ink.js`, off from the start): first look at what they are on the real card, side by side with the plain ones, then mend: smoke, flames, blows and sparks as one hand would draw them, moving with the car, never a sheet over the picture, few shapes. They stay a choice, off from the start.

### Block 6 · from Sunday 3 January, 18:00: Tokyo, to the T
Place by place, each one: real map and photographs beside ours, list of differences, correction, a critic, publish. Order: Shibuya, Shinjuku, Ginza, the Tower and its park, Akihabara, Omotesando and Cat Street, the C1 ring, the river and the bridge, Daikoku, the Bayshore line.
- **Measured against the map** (OpenStreetMap, credit stays): road widths, lanes, crossings, corners, building outlines and heights, rails, trees, lamps, islands. Target: within a metre along the road at each place, heights within a storey where the real one is known.
- **Against photographs** (never committed): which building stands where, its front, screens, roof signs, colours at night, paving, road paint, road signs, railings, shelters.
- **Stays our own**: names and adverts of shops and firms are invented, whatever hangs there in truth.
- **Has to be said plainly**: the places are real, the way between them is folded so that one lap is ten kilometres. A place can be true to the metre; the distance from one to the next cannot, unless the owner wants a longer map.
- **L** at night: long flights through each place in pictures, frame rates before and after.

## The new car bodies (lane L)
New files only: `src/src/game/render/marques/<id>.js` with its parts `<id>-front.js`, `-side.js`, `-rear.js`, and `cabins/<id>.js` with `<id>-wheel.js`. **These new files are yours**, nothing else in `src/src/`. Same form as `tenrai.js` and `skadi.js`. I do all the wiring in the shared lists.

| Order | id | What it is after | Length x width x height, wheelbase (mm) |
|---|---|---|---|
| 1 | `sturm` | the German open hybrid V8 of 2013 | 4643 x 1940 x 1167, 2730 |
| 2 | `petrel` | the British hybrid twin turbo V8 of 2013 | 4588 x 1946 x 1188, 2670 |
| 3 | `colosse` | the French sixteen cylinder of 2016 | 4544 x 2038 x 1212, 2711 |
| 4 | `kaminari` | the Japanese straight six coupe of 1999 | 4600 x 1785 x 1360, 2665 |
| 5 | `tetsu` | the Japanese V6 coupe of 2007 on, widebody | 4710 x 1895 x 1370, 2780, plus arches |
| 6 | `furia` | the Italian twin turbo V8 of 1987, slammed widebody | 4430 x 1980 x 1130, 2450, plus arches |
| 7 | `hibana` | the small Japanese rotary coupe of the seventies, race trim | 4065 x 1595 x 1350, 2310, plus arches |

**The sizes are from memory: look each up in two published sources before drawing** and write the sources in your note. The names are working names; I check them before anything is shown.
- Limits: at most 70,000 triangles near, 18,000 far, without cabin. Present cars lie between 59,000 and 108,000 near.
- With each: `w`, `l`, wheelbase, wheel sizes, damage points, wiper pivots, seat and eye place, as the present files have them.
- Done means: outline over a photograph from side, front, rear and top within 2 percent, lamps and openings in their true form, no badge, no maker's name, no sponsor, also not in comments.
- One commit a car. A good one is worth more than two quick ones.

## Every piece, before it counts as done
Built, looked at by somebody who did not build it, corrected (two rounds, three at most), its tests, the Windows shader check if shader text changed, frame cost no worse, phone upright and sideways, published alone, then "Please check" for the laptop.

## If time runs short, this goes later first
Seventies coupe and the slammed Italian, searchlight, bus and rarer vans, helmets beyond the first three, liveries beyond the first six. **Never cut: police, street fight, start line, traffic you can see, frame rate.**

## What only the owner can give
- one street fight on the laptop: is the lead now earned, are the police frightening?
- a yes or no to one named connection service for multiplayer: I bring a concrete proposal on Thursday, nobody signs up to anything before
- a listen to engines, sirens and, later, the scanner; a look on the iPhone

## The sprint: Thursday 05:30 to 08:20
The owner, 30 Dec 21:30: "from 5:30 am to 8:30 am tomorrow, you need to go like an absolute speed run". For these three hours the limit of three workers is lifted: up to eight lanes, each with its own files; one queue for tests, pictures and shader checks; one publish at a time.
**Prepared in the night, so that nobody waits at 05:30:** each lane has its worktree, its job file and its reference numbers ready by 05:00.
| Lane | Files | First piece |
|---|---|---|
| heat | police.js, roam | high heat in free drive, six levels |
| road | render/road/ | the rest of the traffic, vans, small trucks, bus |
| skadi | marques/skadi*.js | proportions, then its livery |
| match | cabins/ | inside and outside of every present car agree |
| garage | Customise, stats | one place for every change, Balanced or Real |
| stop | render/stop/ | the night stop |
| suzuka | render/suzuka/ | barriers, pits, stands, floodlights as they are |
| new | marques/<new>, sound, stats | wire in each new body as the laptop hands it over |
08:00 no new pieces, 08:20 all saved and published.

## Pace, kept as we go
- 30 Dec 20:43 (due 21:30): still start line and radio live, 47 minutes early.
- 20:55: the owner asks for more pace, and lets the laptop do heavy work from now on, tonight only. Five lanes in the cloud: fight, rider, small (liveries), **road** (police cars and real traffic, brought forward from Thursday), **light** (beam, flame, reflections, wipers, out of the liveries lane). The rider's physique joins the rider lane and the laptop's body.
- 21:00: small advert box live (03c4560). 21:05: measured body table for the rider. 21:16: the laptop's rider has skeleton and five postures, hours ahead. 21:15: lane **radio** added (playlists, 2016).
- 21:35: the owner on VEKTOR's rider: badly made, wants him in the manner of the newest film of that series, and wants cloud and laptop to share it. Laptop: suit and helmet. Cloud, lane **vektor**: how he lies in the machine. Lane **rider** keeps the other four.
- 21:26: the advert box after Next is live (91affd0).
- 21:42: lane fight ready (told: 23:00), camera through a wall in the takedown scene sent back; Windows check of the changed text: 4 programs, none refused.
- 22:00: playlists ready (told: 23:00), wait for the ids tried on the laptop. Laptop: `sturm` body and cabin a day early; wired here from now on.
- 22:05: beam and flame ready (told 23:45), publishing. The owner on `sturm`: does not look like it. Rebuilt here against photographs (lane **sturm**, 03:00), wiring waits. New rule: camera matched photographs and a blind judge for every car. Takedown scene: at most once a race, by the owner's wish.
- 22:15: the owner: "precise detailing for every future car", "to the centimetre perfect". Every new body (the seven, the open wheel cars) passes `MATCH.md`: 95 % of the points within 10 mm. This takes longer for each car: `sturm` 05:00 instead of 03:00; the times of the others are set again when `sturm` shows how long one really takes.
- 22:09: beam and flame live.
- 22:30: `sturm`: laptop builds the body, cloud lane **sturm** measures (points in space from photographs) and judges; the same for all later cars. New from the owner through the laptop: a woman rider, close black suit, closed helmet, before VEKTOR's suit.
- 22:20: playlists done and tidy, wait for the song ids.
- 22:23: the owner: "Close tasks by 1035 and push whatever is done and go all guns blazing from 530-830." All lanes save and stop; pause until 05:30, then the sprint. The times of block 1 after 22:35 (01:30 to 05:30) move into the sprint: street fight step 2, riders, liveries, traffic, reflections, `sturm`.
- 22:30: the talk about `sturm` in one thread, `match/sturm-talk.md`, 17 points; depth added to `MATCH.md`.
- 22:26: playlists live (72 songs, a 2016 mix).
- 22:35: closed. Street fight NOT live: in the joined version the check "your line is held" in `takedown.test.mjs` fails (a scene carries you further off your line than it may); not a thing to push through at the last minute. Everything saved in `src/tools/saved/night30/`.
- **Order for 05:30, each goes live as soon as its own tests pass:**
  1. Street fight: why a scene moves you off your line (rule or too few scenes in the sample: prove it), barrier check in (it passes with the corrected setup), then live.
  2. Police cars and the first four traffic vehicles (`road`): join, repeat `sim:tokyo` and `wide`, look at daylight, live. Measuring to the centimetre goes on after that.
  3. Four liveries and the start line (`small`): Windows check of the new button shader, RYUSEI on HIGH, live.
  4. Riders of all five bikes (`vektor` contains `rider`): `brawl-hands`, Windows check, pictures in the real game, live.
  5. Reflections (`light`), then wipers.
  6. `sturm`: a push from the laptop after every step, an answer within minutes, in `match/sturm-talk.md`.
  7. In the lanes that get free: police in the street fight step 2 (pursuit car, lead that feels earned), next traffic, SKADI, Customise and stats, night stop.
- After closing: the owner says yes to the laptop at full load on Thursday 31 December from 05:30 to 08:20 (this morning only).
- 22:52: the owner reopens the evening for what is close: riders (all five) and the street fight now; `sturm` is not close and waits for 05:30.
- 22:57: police cars at true size and the first four traffic vehicles live. Next in line: street fight, liveries, riders.
- 23:05: closed for the night, nothing of ours runs. Nothing more went live after 22:57: the street fight and the liveries each failed two checks in the joined version, limits unchanged, causes written in `src/tools/saved/night30/README.md`.
  **Order for 05:30, corrected:** 1 liveries and start line (one line of shader, four signs in the font, Windows check) · 2 street fight (alone for 16.3 s in Tokyo now that the traffic is new; hips 0.222 m in one fall) · 3 riders of the four road bikes (three still to be seen in the game) · 4 VEKTOR's rider: suit and helmet drawn anew, black with few red lines, default colour red · 5 reflections, wipers · 6 `sturm` with the laptop · 7 the rest as above.
- 31 Dec 05:32: sprint, eight lanes: small (liveries), fight, rider, vektor, light, road, sturm (measures and judges), radio (songs, Customise, real stats). Targets: liveries 05:50, street fight 06:05, riders 06:15, traffic 06:30 and 07:15, reflections 06:40, Customise 07:15, VEKTOR's rider 07:45.
- 05:39 (due 05:50): four liveries and the steady start line live. A push of the laptop in the same second had stopped the upload at 05:37; the upload now takes such a push in and goes on.
- 05:40: two more lanes: **skadi** (proportions, livery) and **meas** (points of `colosse` and `kaminari` for the laptop). Lane small: races with rivals of your choice, one against one, the race of three.
- 05:48: radio live, 94 songs (24 new, checked one by one on YouTube by the laptop).
- 06:02: brake calipers of all cars where the real ones have them, live.
- 06:10 (due 06:15): riders of the four road bikes live; Windows check 119 programs, 0 refused. Known: `figures-fall` is red on the live version, before and after (two kicks miss by 3 to 7 cm), mended with the street fight. Garage pose still stiff, in work.
- 06:16: `sturm` named by the blind judge at once, 97 %; front accepted, rear not yet. Lane sturm wires it, the laptop does one round on the rear. `colosse` measured (06:01).
- 06:28 (due 06:50): races with chosen rivals, one against one, a race of three, live. 918 and P1 types join the race of three when they exist.
- 06:30: the font with the Japanese letters was missing on the live page for six minutes (an old file written through a shared link during a publish). Put back; the publish now refuses to go out when a file the page names is missing, and nobody writes into media past git.
- 06:42 (due before 07:00): SKADI's new body live. The night pictures without a car body were a real fault (its points went to the card in pieces); mended, goes out with the reflections after the Windows check.
- 07:18 (due 07:00): one Customise place in the garage, Balanced or Real figures, riders who wait at ease, live.
- 07:26: one large bundle instead of two, to save a round: VEKTOR's rider in armour, the woman rider, `sturm`, all eleven vehicles of the traffic, the street fight, SKADI's livery, wipers, reflections, the whole-car mend. Windows check 102 programs, 0 refused. What the tests found on the way and is mended: a rider who changed his mind at every step behind a wreck; a number plate that would have changed colour with the wheels; `sturm` too light on the real figures. Two street fight tests now ride more races, by the same limits.
- 07:27 (due 07:45): the large bundle live, live check clean. Third blind judge of `sturm`: named from behind at 97 %, side 96, front 93.
- 07:31: the owner asks whether the riders still have their glowing lines. Only VEKTOR's has: the new bodies of 06:10 had none. Going back on for the man and the woman, on all bikes. Rule from it: whoever replaces a body lists first what the old one had that the owner liked.
  **First at 18:00:** the man in race leathers (`rider-near.glb`) · `sturm`: black finned diffuser 100 to 150 mm taller, sills with a dark blade, more tyre below the rims (measure first: is it the view or the ride height), lamp under one clear cover, red band in the tail lamp · hangs in the first three seconds of the garage and single hitches of 87 to 192 ms in Tokyo · street fight step 2: earned lead, rolling block, pursuit car, and TETSU's kick · a light dot along the roof edge in finished photos, glass 6 to 9 % dearer than before · KAMAITACHI's number on the bonnet, and the livery on `vespera`, `tenrai`, `sturm` looked at close.
- 07:40: THE LAST RIDER live (the prize behind level three). 07:48: the glowing lines back on every rider, live.
- 07:48, the owner on the traffic: "the level of detail in traffic, I don't like it right now, but let it be for the moment. In your next run, I need you to significantly improve the level of detail."
  **So the traffic is block one at 18:00, before everything in the list above. Buses first.** Measured shape is not enough: what is missing is what one sees from two metres away.
  - Bus: round wheel arches and wheels (they are polygons now), steel wheels with hub and nuts, tyres with a shoulder; windows with rubber, frames, sliding upper halves and real people with heads and shoulders instead of wedges; folding doors with glass, step and handrail; route display front, side and rear that is lit and legible; mirrors on arms, wipers, indicators, side marker lamps, fuel flap, grilles, skirt panels with joints, roof units, a plate that is lit.
  - Taxis, vans, small cars, trucks: the same list, plus cut lamp housings with depth, door joints, handles, mirrors with glass, interior with seats and wheel, roof lamp, wheel covers per model, dirt and rain on the lower edge.
  - Three forms per vehicle: near (up to 25 m) with everything, middle, far; the budget is measured first in Shibuya (173 calls now, ceiling about 166 on average) and must hold on a phone.
  - Judged like our own cars: a judge who is not told what it is sees a picture from two metres beside it at night in the rain, next to a photograph. Below 7 of 10 it does not go live.
  - Split: laptop builds bus and truck bodies, cloud wheels, windows, people, lamps, then the vans, taxis and small cars. First one live by 20:30, all by 23:00.
- 07:50, the owner on the pace: in the evening about 25 % slower than this morning, so that one session lasts five hours and not three. The narrow place is the session's limit, not the week's.
  **What that means from 18:00 (cloud):**
  - 18:00 to 23:00 is one session: three lanes at once, never more (this morning there were eight). A lane gets one closed job, ends, and only then the next starts. No lane waits for another with its eyes open.
  - Checks in groups, not each by itself; pictures as one sheet; long waits in the background; one bundle live per hour, not one per piece.
  - The laptop carries more: its session is its own. Bodies, near pictures and frame rates there; cloud joins, tests, judges, publishes.
  - **Order, so that what slips is the last and not the first:** 18:00 to 20:30 traffic detail, buses first · 19:30 to 21:00 `colosse` finished or bettered · 20:30 to 22:00 hangs in the garage and in Tokyo, and the man in race leathers · 22:00 to 23:00 street fight step 2, `sturm`'s rest.
  - 21:00, look back: more than half of the session used means two lanes from there on and the street fight moves to Friday.
  - 23:00 is a new session: open wheel race first and alone with the scanner; multiplayer after 02:00. `kaminari` and `petrel` move from Thursday night to Friday 18:00.
- 07:55 the mended tail lamp of `sturm` live (three minutes after the push). 07:58 `colosse` into its publish: body and cabin by the laptop, wiring by cloud, 14 hours ahead of the plan (Thursday 23:00). Glowing lines on the real card: 144 pictures a second, slowest 1 % at 88, longest hang 60 ms.
- **`colosse`, rest for tonight:** rims far too bright at night · wipers and livery places not yet seen in a picture · drives all four wheels in truth · wheels and rear, where the judges gave least.
- **VEKTOR, rest:** no triangles left (59,982 of 60,000 near); a helmet picked in Customise does nothing on it, so either it works or the choice is not shown; rear wheel lifts 7 cm under full braking.
- **THE LAST RIDER, rest:** not yet played by a person; his entrance, helmet, light trail; the reveal in the garage.
- **Thursday 08:06, close of the morning.** Due 03:00, night stop: LATE, not begun, moves to Friday (the traffic goes before it). Due 08:20: first scene to show: late, with it; open wheel car drivable: comes 23:00; first three new bodies: two of three live (`sturm`, `colosse`), `petrel` has its first points only. Early: traffic shapes, SKADI, 1v1, race of three, Customise, Real, street fight harder, prize behind level three, woman rider.
- 08:03 `colosse` live, 08:06 the red of `sturm`'s tail lamp live. Seen in pictures since: wipers of `colosse` lie on the glass, its cabin stands. One thing noticed: a pale upright panel between its seats, seen through the windscreen.
- Nobody works until 18:00.
- **The owner, Thursday, after the morning's close, for the run of 18:00** (both new cars, `sturm` and `colosse`, right after the first traffic piece): "Arrow in the new cars is short, and they are only firing through one exhaust, so fix that up in the next iteration too."
  - Read as: the needle of the rev counter or speedometer in the cabin is too short. It must reach the marks of the scale as in the real dial; compare with a photograph, from the driver's seat, and look at every other car's needle at the same time. If the owner meant something else by "arrow", their word goes first.
  - Flame and smoke come out of one pipe only: every visible pipe must fire, at its real place and in its direction (`sturm` two on top behind the seats, `colosse` its centre outlet with all its openings). Check boost, overrun crackle, idle smoke, chase view, photo mode and rivals. A test that counts the outlets of every car against its drawn pipes.
- **08:29 live, at the owner's word after the close:** light trails above 140 km/h, whole from 180, on nitrous at any speed: a standing wall behind VEKTOR (3.2 s), two red bands behind KURENAI (1.5 s), rivals too (`fx.js` createRibbon, `config.js` TRAIL, `test/trail.test.mjs`). So "light trails" is done for these two. Not yet measured on the real card: laptop at 18:00.
- **The owner, Thursday 08:35, with a photo mode picture of `skadi` (red, rain, pale light, by the bridge after the port tunnel), for the run of 18:00.** Words: "It's getting too much lift, and the lights don't have the depth in them. The beam sits more inside and lower, I think ... and the vehicle generally is grounded. It shouldn't be feeling this high while accelerating at like 200 kmph, right? Also, there is one road in Tokyo where there is some sort of glitching. It's the tunnel. It's a long tunnel that leads to this very bridge in the photo."
  - **Too high at speed, all cars:** the nose must not rise with speed. Pulling away it may lift a little and settles; from about 150 km/h on the body sits level and a little lower (downforce), by 1 to 2 cm. Look at pitch, heave, rest height, gap between tyre and arch, against photographs of the car at speed. `skadi` first: its ride height as well, the splitter in the picture is far off the road. Test: height of nose and tail over the road at 0, 100, 200, 300 km/h, throttle open.
  - **Headlamps of `skadi`:** no depth. A real hollow lamp behind clear glass: dark floor, the round lens sitting low and towards the middle of the car, its own ring and wall, the light line along the upper edge a separate piece in front of it. The beam starts from that lens. Compare with photographs, MATCH.md, blind judge.
  - **Port tunnel** (`track/tokyo.js`: port, tunnel, rise, exit; the bridge over the avenue is the first thing overhead after it): something glitches. Drive its whole length in the chase view, cockpit and photo mode, clear and rain, picture by picture, and find it (flicker of wall or road, holes at the joints, light jumping, frame time). Laptop: on the real card, with frame times. Ask the owner what it looks like only if it is not found.
- **08:43 to 09:00, at the owner's word, done:** cars lie level and low at speed (`render/stance.js`: nose 7 cm up off the line, 1 cm lower than at rest from 200 km/h, half a centimetre over a crest; police too; `test/stance.test.mjs`); `skadi`'s lamps are hollow, 11 cm deep, the round lens low and well inside (`skadi-front.js` bowl, skin cut exactly along the frame, near model only), and the glow of every car stays on its lens; `sturm` fires out of both pipes, `colosse` out of four openings. So the points "too high", "headlamps of `skadi`" and "one exhaust" above are closed. Still open for 18:00: the needles, the port tunnel, clear glass over `skadi`'s lamps, a small shape of the far model's flat lamp.
- **The owner, Thursday, after the morning's close, with a picture of `tenrai` from the front (pink light, fast, blurred background), for the run of 18:00.** Words: "Reflections need a fix at the evening thing. The model is perfect though." So: **the body of `tenrai` is not touched, light and paint only.** Done right after the needles and the port tunnel, for every car, `tenrai` first (the owner named its reflections on Tuesday too).
  - What the picture shows: the flanks and the wheel arches turn milky, grey to white, so the paint's own colour is gone there and the car looks see-through against the background; the bonnet is evenly pink with no clear picture of street, sky or lamps in it; no bright line follows the shoulder.
  - Look first (not yet known): reflection too strong at a flat angle (Fresnel edge, clear coat), the sky or haze colour added on top of the paint, the fog or motion blur laid over the car, the pink light counted twice. Switch each off in turn, same lens, one picture each, before changing anything.
  - Right when: the paint keeps its colour up to the edge, the edge brightens only in a thin band, lamps and signs show as clear shapes that move along the body, the underside of the flank mirrors the dark road and not the sky. Same lens beside a photograph of a dark red car at dusk and at night in rain; pink, night, day, rain; all cars; no white flecks (`white`), no loss of frames.
- **The owner, Thursday 31 December, new: a race for VEKTOR only.** Words: a race with nothing but that machine, "add right now", "scenes would be in Tokyo only", it must feel purely like that world; "we'll have a full environment that we add next that looks exactly like" it, "but for the moment, just have one"; "**Building starts 3pm**". So the owner lets the cloud side work from **15:00** today, for this one thing (the laptop stays stopped until 18:00).
  - **Step 1, from 15:00, live when it is right.** One race in the race menu beside "Three of a kind", working title LIGHT WALLS, Tokyo at night:
    - Six VEKTORs, nobody else, no traffic, no police. Each rider a light colour of their own (bike lines, suit lines, helmet, wall); the player picks from the six.
    - **The light walls are only for looks (the owner, 09:20).** They stand behind every rider, longer than in free drive, and everybody rides through them unharmed: no knock out, no lives, rivals do not steer round them. Passing through one gives a short ripple of light and its tone, nothing else. They must never hide the road: thin and clear enough to see the next corner through.
    - **The lobby turns over as a whole (the owner, 09:35).** **The switch is in plain sight, not hidden** (the owner corrected this at 09:40: "The switch should be there somewhere. It's not hidden, okay?"): a real toggle of light with a clear label, on laptop and phone, seen at first glance, but apart from the race cards and buttons. Thrown, the whole lobby goes over in about two seconds: lights fall row by row, the floor becomes black glass with fine light lines, VEKTOR builds itself in the middle, letters, buttons and map turn to light lines in the rider's colour, the music comes in on that moment. In there is only what belongs to it: colour out of six, START, music, and the same switch to go back. It stays on after a race till it is thrown back; garage car, race choice and radio of the normal lobby are then exactly as they were. Every other mode, car and bike is out of sight in there. It has to give goose bumps: judged by a short film of the change, not by a still. **Everything that moves in there belongs to that world** ("it should be a very, very" such "world"): how menus come and go, the bike's turntable, colour change, START, loading screen, way back.
    - **Music in this mode: Daft Punk and nothing else** (the owner: "In that mode, we'll be playing Daft Punk", their film score first, then their other songs). By the video service's own player with official uploads, as the radio does now: nothing downloaded or hosted by us, adverts run as they come, skip works, the slit shows title and moving bars. Ids are checked one by one before they go in; track and artist names only, the album's name is left out of the repository. Starts with the hardest hitting one at the switch, plays on without a break into loading, start and race; blocked or silent = our own dark synth pulse takes over. Radio choice outside is kept.
    - A plain race: first over the line after two laps, about three minutes, close to the end.
    - **Its own way of riding (the owner: "It should have" that world's "physics too").** In this race only; VEKTOR stays as it is everywhere else, and all six are equal, so the rider decides:
      - Glued to the road: rain and wet take nothing away, no wheel lifts by itself, no slide you did not ask for.
      - Turns like a blade: it falls into a very deep lean at once and comes up at once, a tight line without losing speed, no drifting wide. Deeper than the other bikes, tyre and rider still clear of the road.
      - Pull without gears: one even, electric shove from standing to the top, a higher top speed than on the street, nitrous as a surge of light.
      - Stopping: hard and short; with the hand brake it swings broadside in a low slide, lines glowing, and shoots off again the way it points.
      - Weight you still feel: a short dip on landing and braking, a touch of the barrier costs little and throws nobody off; a head on hit breaks bike and rider into small cubes of light and they build up again on the spot within two seconds.
      - Rivals ride by the same rules. Tests: time from upright to full lean, turn radius at 150 and 250 km/h against the street version, same grip dry and wet, no wheelie, swing and shoot off, rider and bike clear of the road at full lean, lap by script, steady on keys, pad and phone tilt; the other bikes and VEKTOR elsewhere to the digit as before.
    - Tokyo in its dress: street lamps and shop lights go down, signs only in white, pale blue and one warm orange red, wet black road that mirrors the lines, a fine light line along kerbs and barriers, thin low mist. All by values that exist already (no new shader if it can be helped).
    - Start: the staff in the hand, the machine builds itself round the running rider (that entrance exists), six at once. End: the winner stops, stands up, the walls go out one after the other; never ends on the back of the bike.
    - Sound: the machine's own hum and the wall's tone as you pass one, made by us and low enough to leave the music in front.
    - If time runs short, in this order it goes live: physics, race, walls and dark Tokyo, the lobby switch with its music; the long end scene may follow in the evening.
  - **Rules from the study (what the makers said themselves; "ours" = our own conclusion):**
    - Black objects outlined in light, no ornament without a purpose. Four glow colours at most over the whole world; pale blue leads. The lines are bright in themselves, brightest in the core and falling off to the edge like a neon tube; they throw little light, except on the wet road and the riders. Ours: in a dark picture few lines count for more than many.
    - A dark, stormy world in which everything is glass. Glass floor with a fine surface, sharp mirror near by, softer and weaker with distance. Matte, rain washed concrete beside it, so that the glass stands out.
    - Street plan like a computer chip seen from above (step 2; in Tokyo only the kerb lines hint at it).
    - The wall: hot bright edges, clear centre that bends what is behind it a little, a hint of heat; not brittle window glass. Taller than the wheel, it rises behind it like a spray of water. A ripple runs from the point where something passes through. It shows in the road, on riders and on house fronts.
    - Bikes in a real street seemed to float. The cure: marks on the wheels whose turning fits the road exactly. Ours: also a contact shadow and the lines mirrored right under the tyre.
    - Riding: their built bike leant 40 degrees each way with the rear 10 further, front wheel steering along; sideways slide to stop. Ours is a game: up to 55 degrees, rear shell a little further than the front.
    - Camera very low, about 45 cm off the road, close to front or rear wheel; wet road in every picture. Ours: a third view of that kind for this race, chase view lower than usual.
    - Breaking up: small glassy cubes with a dull shell and a clear inside, falling with weight. Building: drawn up by light in a frame, line first, then the body.
    - Screens: near black, one pale blue, no decoration, understood at once, moved by the player's hand and not by a clock, soft focus for what lies behind; each movement has its sound; a very fine flicker in the light.
    - Not found in print: seconds and angles in motion, height of the wall, how a room lights up. That is the laptop's list in `from-cloud.md`.
  - **Two places (the owner, 09:38, this replaces "step 2 later").** "You'll have one default one wherein the city is laid out that way, and you'll have another full map for it" that looks like the two latest films. "**This should be target number one once you start working at close to 3 pm.** This would be some sort of a heavy task, but I don't want you to blaze through it at the pace that we are going through. I really need you to understand it properly and then build it out that way." Before 15:00: understanding, and a skeleton at most.
    - **Pace:** one place at a time, each looked at in the picture before the next begins; two builders at most and one who judges without having built. No fixed hour for "live": Tokyo in its dress first, when it is right; then the new map place by place. The evening list from 18:00 moves back behind it (needles, port tunnel, reflections, then traffic).
    - **In the lobby** two places to pick from: TOKYO (first, already chosen) and VEKTOR FIELD. Same race, same riding, same six riders.
    - **The owner approved the drawing of the map (Thursday, about 09:50): "Build this map".** The eight places, their order and their light stand as drawn.
    - **VEKTOR FIELD, the lap: `src/game/track/field.js`, 6.6 km, test `field`.** Not joined to the game yet. Eight places, one light each, so that a rider always knows where they are:
      1. **The axis** (pale blue white): the capital, mirrored to the metre on both sides, plain great solids with cut corners, light only along their edges and from below, no windows, no signs. The spire stands dead ahead the whole straight.
      2. **The spire:** once round the centre, climbing 20 m, blocks in rings.
      3. **The long bridge** (almost dark): 940 m over nothing, storm and lightning below and beside it, a line of light left and right and no more. The quiet before the red.
      4. **The fire wall:** a standing curtain of heat, ridden through downhill; behind it everything is red.
      5. **The red town:** the opposite of the axis: heavy, no two blocks alike, nothing mirrored, light in short broken strokes, single white marks in it. Walls of brushed steel under clear red paint; where the brush lines lie flat the highlights stand upright and the other way round, and that turns from sheet to sheet. Floor nearly wet. Square turns.
      6. **The black floor:** an open lake of glass with a fine net in it, 32 m of road: here the six walls cross and lie doubled in the glass. The picture of the whole race.
      7. **The hall** (pale green): ribs over the road like a cathedral, drops of light fall between them, soft and slow.
      8. **The old plain** (deep blue): squares, right angles, flat solids with thick lines, coarse grain and a slight flicker, colours faded: the world as it began. Then back to the axis.
    - **More fun, and a way out (the owner, Thursday, about 09:52).** Words: "Can it be a little more fun, though? That is all I want. The rest seems fine. The areas and all seem nice, okay. Once a user beats it, towards the finish line ... they can just go to the real world, right? That would be pretty cool." So the eight places stay; what happens in them gets livelier, and the winner rides out.
      - **Fun, one thing to do in each place, never more,** seen in good time, a gain if it works, never a punishment:
        1. Axis: the longest pull of the lap; the lines beside the road light up in step with your speed, and the blocks rise a little as you pass.
        2. Spire: a high bank, so that you hang on the wall; the higher the line the faster the way out.
        3. Long bridge: a piece is missing. A ramp, a leap of about a second over the storm, a soft landing with a wave of light through the deck; lightning shows the gap long before. Nobody falls down there: too slow means the bridge builds itself under you and costs a second.
        4. Fire wall: it opens like a shutter in a steady beat; well timed you go through the bright gap and come out with a surge, otherwise simply through the heat.
        5. Red town: great blocks slide across and leave a gap on the left or on the right; one square turn has a tight inner way for the hand brake swing.
        6. Black floor: no fixed way, 32 m wide, six walls crossing; a faint ring of light wanders over the glass, whoever rides through it gets a surge.
        7. Hall: the drops hang on a line; ride along it and they fill the nitrous, one tone each, so that a clean run plays a small melody.
        8. Old plain: right angles at full speed; a blade turn hit exactly gives a short push and a clean tone.
        And everywhere: a near miss of a rider or a block pays (that exists), rivals who are close and answer back, things that react to you. First check what the game already has (leaps, landing, bank, shutters, near miss), then build with that. Tokyo in its dress gets two of these: drops on a line and lights that answer.
      - **The way out, for whoever wins.** On the last straight of the last lap the spire opens and becomes a gate of white light, seen from the whole axis. First over the line rides into it: a moment of white and no sound, then the real Tokyo at night in the rain, all its colours, people, wet street, the bike bursting out with glowing edges and a last piece of its wall behind it. And then **it stays playable**: the player rides on through Tokyo on that bike, for as long as they like; a small button takes them back to the lobby. Not first: the gate closes just in front of you, dark, and START once more is one press away. That is the reason to win.
      - In Tokyo in its dress the same idea: the winner crosses the line and the real city comes back, lamps, signs and shops lighting up row by row away from the bike.
      - To solve: Tokyo has to be loaded and warm before the gate opens (in small steps from the last lap on, no hitch; if it is not ready the white lasts longer, never a frozen picture); phone memory with two maps; where in Tokyo one comes out (a wide street, room to ride on, no traffic in the first 150 m); the music plays through without a break.
    - **"Angle for angle", the picture itself (the owner, Thursday, about 09:50).** Words: "it should look angle for angle" like that world, "as though it's the movie out there. You're living the movie." And: until 15:00 riding, designs and new mechanics may be built already; surfaces from 15:00. Measured this morning on about 150 stills of the three periods (pictures stay private). These are the numbers a picture of ours is held against, with `tools/` figures and not by feeling:
      - **How dark.** Older digital world, outdoors: 65 to 85 % of the picture is nearly black (light below 40 of 255), the middle value sits at 15 to 35, and only 0.2 to 2.5 % is really bright. Close up on a rider up to 8 %. Our night in Tokyo is much brighter. So: dark first, few lines, each of them really white in its core.
      - **The dark is never black but coloured:** calm city #0a1418 (blue green), red place and street #171212 (warm), old plain #0b1030 (deep blue). Middle tones: #3d6570 · #6e1b12 · #2b3070. Bright: #cfe9ee, never pure blue · #fb8672 with a cream core · #a0b0ea.
      - **One foreign colour per picture, small:** in the blue world one orange thing (a machine, a tower, a rider), in the red one a single white mark. Both sides never equal.
      - **The floor doubles everything.** Black, wet, seams between large plates, the light line lies mirrored under its owner as sharp as it stands above him, puddles break it up. Horizon low or in the middle, haze above the ground, towers fade into it, a heavy cloud ceiling with light from the city below.
      - **Lines are few and long and turn at 45 or 90 degrees, with cut corners.** They follow an edge of the building, one per edge, and stop. No lattice of lines on every house: whole flanks stay dark. Wide bands (0.2 to 0.4 m) near by, thin ones only far away. Round lamps in a row along the edge of the arena, the same distance apart.
      - **Composition:** dead centre, mirrored left and right, the goal small and bright in the middle, dark great shapes as a frame at both sides. So: the road leads to a light, always.
      - **Lens for riding pictures:** three kinds only. (1) From the front, 40 to 60 cm off the ground, the front wheel large and cut off by the picture's edge, rider's helmet at the upper third, the others soft behind. (2) From the side and ahead at wheel height, long lens, the machine sharp and the road drawn out into stripes, the wall running out of the picture. (3) High above, steep, so that street and walls read as a drawing. Behind, for playing: lower than in the street (lens about 1.0 m high instead of the usual, looking slightly up), so that wall and towers stand against the sky.
      - **Movement of the lens:** even as a machine, no tremble, no bob, no joint knocks in this race; it swings in an arc and settles without overshoot. Speed comes from what rushes by, from stripes on the ground and from the lens opening, not from shaking.
      - **The wall, measured from the side** (share of its height, from the top): a glow outside for 6 %, hard dark orange rim, at 4 to 8 % a thin line nearly white (#ffe1b8), then quickly orange, darkest and most see-through at 35 to 45 % (deep red #a41e25), from 60 % brighter again, at 80 to 88 % a broad band, the brightest of all (#fffaee), below it orange down to the road and a wide glow on the road beside it. It leaves the rear wheel about one and a half wheels high at the rider's back and climbs a little behind him. Edge on it is a thread: white core, orange both sides, 1 : 3 : 1. What it cuts throws sparks from the cut. Ours today is flat with a bright upper edge only: **the strong lower band is what is missing.** In our six colours the same steps from deep to nearly white.
      - **The machine:** black, mirrored lines, whole wheel rings lit, one white upright lamp in front, rider lying almost flat with the helmet just above the front wheel.
      - **Breaking up:** the body turns first into a net of small plates with light in the seams, then they fall as cubes, from the wound outwards, and bounce on the glass.
      - **The gate at the end:** white light upright in the middle of the picture, everything around it goes pale blue, haze eats the towers, the rider is a black figure against it. The only bright picture of the whole race (40 % nearly white): that is why it works.
      - **Right when:** six of our pictures beside six stills, same size, no names on them; a judge who did not build says for darkness, colour, lines, floor, lens and layout which one is ours and why. Anything named goes on the list.
    - **Added to the rules by this morning's reading (makers in their own words):** light sits in the sets, nothing is lit from outside; everything is lit from below, there is no sun · broken, uneven lines belong to the hostile place, even ones to the calm place · a white mark in every place, so that the colour has something to stand against · the wall: like a half clear band, it must look hot, not like brittle glass; it gives by bending, mirroring and brightness · walls and lines vanish in bright surroundings, so the dark has to stay dark · camera inside this world without any human shake, perfectly even; outside it may shake · every part of the machine has a hinge or a purpose, no wheel that hovers in nothing · riders lie further forward than on any other bike; faces are met from 45 cm off the ground · the machine can go dark: all lines off (ours: before the start) · plain solids, much left out; critics found the older world cold and without a sense of really travelling: so ours changes its light every 20 seconds and has near things that rush by.
    - **The owner, Thursday 10:24: no building before 15:00.** Until then only design, planning and creative direction, "so that you hit straight to building then". Two builders had begun at 10:16 and were stopped at 10:26; what they had lies parked in local branches (wt/v-ride: other rides recorded, half of the riding rules; wt/v-map: the map joined, unlisted) and is looked through at 15:00 before it is used. Nothing of it went live.
    - **The owner, 11:21: "By evening, I want [it] fully built out. That is the priority for the evening."** Replaces every other order for today: three builders and a judge on this alone (table in DIRECTION.md). **The owner, 11:48: "You can properly build post 5:30 pm in terms of resource allocation. Don't burn on high until then for sure."** Until 17:30 one lane at most (design, then the groundwork from 15:00), full from 17:30: switch and Tokyo race about 20:00, whole to ride (plain where not yet dressed) 20:45, dressed 22:30, live when right, about midnight. The owner, 11:52: "everything rideable to be a little faster and earlier. But quality and polish first." **The list of 18:00 (needles, port tunnel, reflections, traffic detail, clear glass on `skadi`, `colosse`, hangs, leathers, street fight step 2, `sturm`'s rest) moves to Friday 18:00.** The open wheel race starts when this is live, not at 23:00. Laptop from 18:00: frame rates of this world, then the finer rider; no new cars tonight.
    - **The owner, 11:26: "Don't have any effect that looks cheap. It should look polished and futuristic. Should look just like the animations that are seen in the movie."** A must for every effect in this world. The law: an effect is a thing in the room. It has a source, a contact, weight and an end, it lights the floor, it is ordered. **11:57: "It should basically feel like I am living the movie … You don't need to cut everything. Keep whatever you feel keeps [it] alive":** beam of light, lightning, a little floating, cubes that hang, pulses in the rails stay and are made well; out is only what does not help (`fx/keep.md`). The loose sparks of the switch are out again; the order and framing of the switch stay as chosen. New sheet: `direction/EFFECTS.md`, on its way.
    - **The direction, one page: `src/tools/saved/vektor-world/direction/DIRECTION.md`** (wins over everything else; schedule 15:00 to 23:00 in it; `moments.jpg` = the pictures to hold the game against). **The switch, settled by the owner 11:15:** the version of `direction/switch.jpg` ("was way better"), with sparks only on top (`direction/points.md`, `direction/film/`); the car that breaks into points is out. **The owner, 11:04: "the riders should also look absolutely amazing":** new sheets for body, suit and helmet are being drawn (`direction/RIDERS.md` when done); this is on the list of things never dropped.
    - **The exact building instructions** (written Thursday morning from the game's own code, checked by a second reader): `src/tools/saved/vektor-world/` riding-race, places, lobby-music, order, angles. Decided from them: **Tokyo is one lap** (10 km, about 2:20; two would be 4:45), VEKTOR FIELD two laps, about three minutes · turn radius under half of the street version, 0 to 200 in 3.7 s, top 437 km/h, 55 degrees of lean reached in 0.17 s · six light colours: ice, **red, amber** (the owner, Thursday 10:18: "Amber or red must be a color that would be there"), blue, green, rose; red and amber are the two strongest rivals · **the snap, the instant right-angle turn, the sign of this world:** in the old plain a tap on the hand brake inside a white square turns bike and travel by 90 degrees at once, speed kept, a short push, and the wall gets a sharp corner; not used, the corner is a normal bend.
    - Order: (a) riding and the race in Tokyo, (b) walls and dress, (c) lobby with switch, places and music, (d) the new map as bare blocks, ridden and timed, (e) its places one after the other: axis and spire, black floor, red town, bridge and fire wall, hall, old plain, (f) start and end scene in both.
  - Frames: six standing walls must cost less than the traffic that is not there; phone checked. Tests: a wall touches nobody (speed and line the same with and without), six VEKTORs and six colours, no traffic, no police, rivals finish without the player, six seeds, the end of the race.
- **1 January, 12:42 to 13:10, the owner after riding (version 52):** the snap at the right angles is "really good, and it holds the speed too": it stays as it is. Out: whatever brakes on its own (with Steering help off), the lens lunge of the boost, the red bits at a wall, and the whole scene of the rods on the black floor ("It looked far better earlier. Make something more atmospheric there"). "In terms of other physics, I'm not happy right now": the rest of the riding is being measured and mended. Smoothness on weak and strong machines, every page. About 14:30 everything stops; a full pause follows.
- **Version 52 is live, 1 January, 13:54 IST.** Left for 5 January: the chhat page on a weak phone (about 20 pictures a second while it runs: its drawing into a worker); `render/field/thin.js:36-44` makes about 85 KB of rubbish a picture; the hall pillars cost 22% of the speed at a touch (perhaps too much); one 300 ms task while the road is built on a weak phone; nothing of 52 has been seen on a real graphics card or phone.
