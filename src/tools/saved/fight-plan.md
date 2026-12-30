# STREET FIGHT, the full mode: one plan for five builders

What the owner asked for (29 Dec): "Build on all [the] Mechanics to get the thing done": the whole set of mechanics of the motorbike brawling races of the nineties, for bikes only, in REDLINE.
Never write the name of any such game, a real bike maker, a film or a shop brand anywhere: code, comments, commits, screen. Mechanics are free to use; names, characters, lines, music and art are our own.

## The whole mode, as the player meets it
1. Seven bikes on an open road with oncoming traffic. Fight your way up the field. Finish in the first THREE to go on.
2. Hands and feet: punch, backhand (second quick hit the same way), kick (somebody a little further off, or double press) that shoves him sideways INTO traffic, a wall or a lamp post, where he goes down hard.
3. Weapons: BAT, CHAIN, BATON (WEAPONS in config.js). Some rivals carry one. Hit him in the moment he draws back (phase 'hold') with a weapon in his hand and it is YOURS (snatch). A weapon lasts `uses` blows; you lose it when you go down.
4. Everybody has strength (hp 0..1). At nothing he comes off. Tough ones have more (hpMax up to 1.6).
5. Rivals fight each other too, and remember: grudge -1..1 per rival. Beat him: he comes for you sooner and harder, and with a weapon later. Beat up somebody who is on his back: he nods and leaves you alone for a while. Short lines of text (original, dry, funny, no swearing, no slurs) before, during and after.
6. You come off: rider and bike part, both slide and tumble, then you RUN back to the bike (you steer and hurry him with the throttle), pick it up and ride on. Time is the price, not a restart. Traffic can bowl you over again (comic, no blood, no injury detail). Rivals who come off do the same.
7. The bike takes damage with every fall (S.hp). At nothing it is a wreck: race over, repair bill.
8. Police on motorbikes (not cars) join the field: they hit with a baton, can be knocked off, and if one is beside you while you stand, lie, or run, you are arrested: race over, a fine.
9. A season: five roads, three levels, each level longer or quicker, with more traffic and meaner riders. Prize money by place, fines, repairs. First three on every road of a level opens the next one. The bikes stay all free to choose (the owner wants every vehicle open): money buys a weapon to start with, armour (hpMax up a little), a tune-up inside the 20 percent rule.

## Shared state (the contract; keep the names exactly)
S.brawl  = existing fields + { hpMax, weapon: null|'bat'|'chain'|'baton', uses, kind: 'punch'|'backhand'|'kick'|weapon, snatches, cash }
R.brawl  = existing fields + { hpMax, weapon, uses, grudge: -1..1, mark: null|'YOU'|rival id (whom he is after), foot: null|FOOT }
S.foe    = null | { id, name, hp (0..1 share of hpMax), weapon, side: -1|1, near: metres, cop: bool } the one who matters now: beside you, or the nearest within 14 m
S.foot   = null | FOOT for the player. FOOT = { phase: 'fly'|'slide'|'up'|'run'|'mount', t: seconds in the phase, x, d, y (height), V, h (heading, 0 = down the road), side, bx, bd, bh (where the bike lies and how it is turned), left: metres to the bike }. S.down stays > 0 the whole time, S.x and S.d are the BIKE; the camera and the police look at the rider (S.foot.x/d).
S.patrol = [] police riders: same shape as a rival R (id 'unit-1'.., name 'UNIT 1'.., car 'bike', cop: true, brawl with weapon 'baton'), a list of its own, NOT in standings and not in S.rivals. Whatever loops over fighters uses ctx.fighters() = rivals and patrol.
End reasons: 'finish' | 'wreck' | 'busted' as today. S.brawl.cash = purse gathered on the road (a little for each knock down).
Events (emit): blow {by,on,id,side,kind,hard} (kind may be a weapon) · snatch {by,from,id,weapon} · broke {by,weapon} (used up) · floored {who,by,id,side,n, into: null|'traffic'|'wall'|'post'} · afoot {who} (starts to run) · mount {who} · taunt {id,name,line,mood:'threat'|'thanks'|'hurt'|'win'} · unit {id,name} (a police rider joins) · alongside (as today) · arrest {by}.
Season (src/game/season.js, pure, no DOM): createSeason(store) → { state, roads, road(i), start(i), settle(end) → {place, purse, fine, repair, bonus, total, passed, opened}, buy(item), kit() }. cfg.fight = { road: id, level: 0..2, kit: { weapon, armour: 0..2, tune: 0..2 } } goes into the sim; without it the mode works as a single race (level by difficulty).
Input: punchL, punchR as today (keyboard Q/E, pad shoulders, phone Hit buttons). On foot: steering and throttle only.

## Who owns what (edit only your own files; anything else as small a hook as can be, and say so in your report)
- rules   : src/game/brawl.js, src/game/lines.js (new: the lines), test/brawl.test.mjs. Hooks in sim.js only at `fight.` calls.
- foot    : src/game/foot.js (new), src/game/patrol.js (new), sim.js fall/fallen and the arrest, test/foot.test.mjs, test/patrol.test.mjs.
- figures : src/game/render/fight.js, src/game/render/afoot.js (new), vehicles.js, world.js; test/figures-fight.test.mjs. Weapons in the hand, backhand, weapon swings, the body in the air, sliding, getting up, running, lifting the bike and swinging a leg over; the police rider and his bike (our own livery and helmet, no real force's marks); sparks and tumble of the bike.
- screen  : Shell.jsx race HUD and Touch, engine.js events, audio.js, styles/play.css. The foe's name, strength bar, weapon; your strength, weapon and uses left; place; lines of text; "Run!"; sounds (fist, backhand, boot, bat, chain, baton, snatch, body on asphalt, running steps) made in code.
- season  : src/game/season.js (new), src/game/Season.jsx (new), styles/season.css (new), config.js additions, test/season.test.mjs; one mount in the garage part of Shell.jsx and one in the end screen.
Work with the contract alone: until the others are joined, test with made-up state of exactly this shape.

## House rules
- React 18, three.js, no new packages. Node tests like the ones in test/. Everything deterministic from the sim's own rnd, no Math.random in the rules.
- Phones: all of it works with thumbs at 390x844 and 844x390; nothing under 44 px; nothing covers the road ahead.
- No em or en dashes in anything the player reads. Plain, short, dry copy. No blood or gore.
- Windows Chrome refuses shaders with run-time `break` in loops that read textures: do not add any. Reuse the materials there are.
- Reduced effects (cfg.effects === 'reduced') must still work: no shake, no tumble camera.
- All riders within 20 percent of the best bike; no rival faster than he could be.
- The other modes must not change by a hair: every new thing is behind MODES.brawl.
