Unfinished work, one patch each. Not live, not in the game's source yet. Apply with git apply --3way on the base named.

block base ca7fa04: street fight, nothing blocks you unfairly, barriers cost less. Build stage, no judge yet.
fall  base ca7fa04: street fight, falls and takedown scenes, slow last blow, picture of the fall. Build stage, no judge yet.
ito   base 8acecf2 head 04fe428: improved figures for ITO, waiting for the owner's word.

NOTES, Tuesday 29 Dec 2026, 19:20 IST

Live from this round: braking, hold R, performance patches, radio across artists, light and reflections, the wing of TENRAI. The wipers follow the same evening if their checks pass (see the last commits on main).

block: brawl.js (WALLED), foot.js, hits.js (a glancing touch rubs, no longer hits), races.js, vehicles.js (traffic: shader text changed, so the Windows check is needed), world.js queue(), sim.js (down time, throw). Tests that passed: foot hits damage bikes brakes brawl-hands physics names feel fleet links racers. Open: patrol test "who takes his time is, with the word first" found 1 arrest instead of the number asked for (foot.js gap was being tuned: [4.5, 0.15, 12] to [5, 0.22, 17]); brawl test ended with exit 1, reason not read yet; sim tokyo was cut off by the pause.
fall: engine.js, world.js camera, sim.js, fight-hud.js, Shell.jsx, audio.js, new test takedown. Was in the middle of the world and engine edits (camera part of the fall and the one after it), pictures scenes4 not made yet.
After both: a judge for each, corrections, merge into one, the pull between two bikes checked again, full tests, Windows check, release.

Not measured yet: the performance patches on a real graphics card.

ADDED, Wednesday 30 Dec 2026, evening, so that nothing lives on one machine only

wing-draft      base 4eae1ce: a side copy of TENRAI's wing. The wing itself is live; this differs by about twenty lines. Look at it when the wing is next in hand.
arcade-posters  base f0cba82: an arcade of posters, not wanted at the time (the owner chose the floor with all games at once).
shell-speed     base 9bc5a2e: page changes made quicker, half done. Its numbers were never taken.
kumite-poses    base 55d2d9f: poses for the fighters. That game rests.
fight-plan.md, brief.md, bikes-how.md: how the street fight, the workers and the bikes were planned.
ship/           the scripts that join, test and publish. They expect the cloud machine's folders: read them before use.
shots/          the scripts that take pictures of bikes, helmets, seats, menus and collect shaders.

RULE: whoever stops, saves here or on the work branch the same hour.
