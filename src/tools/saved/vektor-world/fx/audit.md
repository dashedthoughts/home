# Audit of every effect, worst first

Judged on the switch film, our drawings and concept pictures, plans and today's code. Nothing was ridden. Replacements are proposals, not tried. `recipes.mjs` holds only sounds.

**Five things to build well; everything else borrows from them:** **WALL** (solid sheet, hot foot), **FRONT** (white-hot contact line that builds or cuts), **CUBES** (instanced, with weight), **SPARKS** (at most 200, streaks, from a contact), **FLOOR LIGHT** (worked out in the glass shader from line to point, never a soft disc).

| Effect | Cheap? Why | Verdict |
|---|---|---|
| **1. Switch: dust gathers into the lines** | Yes. Thousands of equal strokes in two fountains; no source, no weight; hides the machine | **Replace.** Two upright hairline sheets of light rise from the floor line at the rider and part towards the wheels, 700 to 1420. Where one cuts the machine: FRONT. Dark thin framework ahead, finished line behind. Under 40 sparks |
| **2. Switch: ring of dust at 2000** | Yes. White grass round the wheels, on the best picture | **Cut.** Wheels go full; FLOOR LIGHT runs out along the plate seams to 12 m in 300 ms and stays |
| **3. Switch: 45 motes for ever** | Yes. Screensaver | **Cut.** Slow haze behind the rim lamps |
| **4. Start: RED runs, leaps, machine grows from a rod** (today's `entry.js`) | Not cheap, but too close to a known shot: breaks our rule 10 | **Replace.** RED already lies there as dark framework; FRONT passes nose to tail, 0.9 s |
| **5. Wall body** (`createRibbon`) | Yes. In our pictures two or three neon tubes with nothing between | **Replace.** One sheet: thin white upper line, see-through middle, broad hot foot; long uneven streaks fixed to the road; mirrored, lights the road |
| **6. Hit and rebuild: points stream back** | Yes. Dust again, running backwards | **Replace.** Even tiles with lit seams from the wound outwards, then CUBES (900; phone 350), 3 to 6 cm, black glass with lit faces: fall, bounce once, lie. Rebuilt by FRONT from the floor up, on plan times |
| **7. White turns into rain by points** | Yes. A dissolve | **Replace.** Real rain falls dark against the white for the last 0.4 s, then cut |
| **8. Fire wall: rising noise, 120 embers** | Yes. Red marble | **Replace.** 28 upright bands of light, 1 m wide, unequal heights, white-hot foot. They lift one by one, 30 ms apart, to open a half. A few drips fall from the edge. No embers |
| **9. Wall crossing: ripple** | Yes. Stock energy shield | **Replace.** The bike cuts it: 1.2 m gap, two white edges cooling to its colour in 0.5 s, 10 sparks along your way. Four cuts per wall in the shader; gap stays till the wall ends |
| **10. White cut in Tokyo** | Yes. Blank card as high as a house | **Replace.** Slit 3.4 m high, 1.8 wide: glass lips, thin white core, hot dripping edges, long light on wet road. Shuts from the top, 0.9 s |
| **11. Snap slab "full white"** | Yes. Looks like a missing texture | **Replace.** Black glass, 40 cm thick; fills with light from the foot in 120 ms, rim white, middle 70 %; lights road and haze before it |
| **12. Lightning on the bridge** | Yes. Zigzag of equal lines | **Replace.** No drawn bolt. Light inside the cloud below, 120 ms up, 400 down; both deck edges and the hole stand black against it |
| **13. Landing and burn waves; short rays round the bike** (`entrance.js`) | Yes. Shockwave ring | **Replace.** Deck seams light one after another ahead of you, 120 m, each cooling. 14 sparks at the wheels on landing |
| **14. Following a wall: slipstream rings, band flowing to your wheel** | Yes. Arrows on a conveyor | **Cut both.** The foot beside you gets whiter for 8 m, and its light on the road joins yours |
| **15. Boost: drawn streaks, blue rim, white flash** (`post.js`) | Yes. Lies on top of the picture | **Cut here.** Rear ring white, wall foot half as high again, lens opens, true smear |
| **16. Round glows, soft pools, flames, smoke, floating dust, drops on lens** (`fx.js`, `rush.js`, `post.js`) | Yes. The stock kit itself | **Cut all here.** Real lines through bloom, plus FLOOR LIGHT |
| **17. Lens streaks in our concept pictures** | Yes. Flare on six machines at once | **Cut.** Small tight bloom only |
| **18. Shaft of light, 500 m, lap two** | Yes. Beam into the sky, every game's marker | **Cut.** Tower seams burn twice as wide on lap two |
| **19. Wandering ring on the black floor** | Yes. Floating pick-up | **Cut.** Six crossing walls are the picture; following them fills the tank. Play plan needs a word |
| **20. Hall: running green drops beside the road** | Yes. Digital rain | **Cut.** Ribs, inner line, their image in the glass |
| **21. Hall threads: end falls as light** | Would be glitter | **Replace.** Cut end white-hot; the light drains up the thread to its rib in 250 ms; the thread stays, dark |
| **22. Rings flare in steps, 2.6, .55, 1.5, 1** (`entry.js`) | Yes. Elastic flicker | **Replace.** Up in 40 ms, one even cooling from 1.35 to 1 in 180 |
| **23. Words draw themselves, sparks on them** | Yes. Web page intro; sparks lie on START | **Keep the drawing, cut sparks and wide blur.** One pen speed, linear, white core, 2 px of colour. Full at 2000 in one frame |
| **24. Haze and net appear** | Net alone: old video cliché; haze fades in | **Replace.** Both always there, unlit. The floor line's light reaches them outwards; net is seams between plates |
| **25. Blocks rise 4 m as you come** | Yes. Stage set moving for no reason | **Cut.** Mass and haze do it |
| **26. Edge lines on blocks and tower** | Yes in our pictures: wire boxes, equal thickness | **Replace.** One edge per block, stops short; .3 wide near, thin far; flanks catch it |
| **27. Leader's pulse in both rails** | Yes. Running fairy lights | **Replace.** One hard change of colour passes once, rail holds it 0.8 s. The tower changes floor by floor, 0.6 s: keep |
| **28. BURN: light runs along both rails** | Yes. Same | **Cut.** Rails catch the light of your brighter wall |
| **29. Start: six riders in six full colours, floor rings ahead** | Yes. Funfair | **Replace.** RED full; the rest only front lamp and one wheel edge until the lights go out. Rings cut |
| **30. Colour change: 300 sparks along the lines** | Yes. Glitter | **Cut.** Old light out in 90 ms; FRONT, 4 cm, rear to front in 240 |
| **31. Barrier touch, missed snap: fan of orange sparks, glow, smoke** | Half. Sparks are good, too many | **Keep `createSparks` at a quarter:** white head, tail in rider's colour, one bounce. Glow and smoke cut |
| **32. Wall end: sheet fades** | Yes. Things do not fade | **Replace.** Upper edge sinks to the road in the last 0.5 s, thin line left, cooling |
| **33. Wall birth** | Today it simply begins | **Replace.** White-hot seam where the tyre leaves the road; top curves up to full height in 0.35 s |
| **34. The door** | Risk: flat white sheet | **Keep.** Halves 2 m thick, seen edge on; wedge of light on the floor, haze between blocks |
| **35. The white** | Risk: a fade | **Keep.** Black rider, his wall, his image under him; nothing else |
| **36. Losing end: photo of Tokyo in the gap** | Yes. A poster in a door | **Replace.** Two layers sliding against each other, real rain before them, wet light spilling out. Shuts with weight, no bounce |
| **37. Rain in Tokyo** | Yes in our drawing: grey rods | **Keep the game's rain,** lit from behind within 25 m; no drops on the lens, no added shake |
| **38. Snap corner in the wall** | No | **Keep.** Upright white seam in the corner, cooling. Lens swings, no overshoot |
| **39. Chain** | No, if quiet | **Keep.** Next slab is simply lit. No counter, no flash |
| **40. Sliding block** | No | **Keep.** Slow, stops dead; orange light under its foot, a few sparks from one trailing corner |
| **41. Missing deck builds itself** | Risk: flying pieces | **Replace.** Plates slide straight out of the deck edge, FRONT at each joint |
| **42. High bank rail** | No | **Keep.** Its light climbs your flank |
| **43. Rider's flash before an attack, twice** | Half. Blinker | **Replace.** Rear ring white once, 0.3 s, then he goes |
| **44. Tokyo strokes** | Risk: coins | **Keep as short WALL pieces.** Taken: sinks into the road |
| **45. City dark, city back, in rows** | No | **Keep.** Hard rows, no soft edge; lamps die through dull orange in 60 ms |
| **46. Body closes black, 1340 to 1880** | Risk: dissolve | **Keep time.** Even plates close from the rider outwards, seams lit, then dark |
| **47. Suit lines** (`lines.js`) | Half. Tape of one width | **Replace.** 4 to 14 mm, set in a groove, square ends |
| **48. Buttons: double neon frames, light running round** | Half. Shop template | **Replace.** Black plate; one lit edge; press fills in the same frame. Loading frame: keep |
| **49. Numbers draw themselves, tank flares** | Half. Fuss | **Cut.** Swap in one frame, no halo; tank full: its tip stays white |
| **50. BURN, LEAP, SNAP** | Half. Floating neon | **Keep, once.** Whole in one frame, no glow |
| **51. Glint on the switch, light walking the floor ring, light riding the lap** | Yes. Demo gimmicks | **Cut all three** |

**Conflicts with `points.md`:** rows 1, 2, 3, 23 and 30 take out its dust. Order, times, side view and orange switch stay. Row 1 adds two hairlines to the owner's picture: show him first.

**Test:** stop any frame. Can you say where the light comes from, what it touches, where it ends? If not, out.
