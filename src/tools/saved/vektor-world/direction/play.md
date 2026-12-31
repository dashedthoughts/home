# Play: what the hands and the head do

Design only. Paths under `src/game/`. **Computed** = run today on the real road of `track/field.js` with the race's pull, air and grip, ridden at 92 %: 85.6 s without a snap, 80.6 with four single snaps, **77.8 with the chain**. Nobody has ridden it. All other new values are first guesses.

## 1. The one loop

**Light fills you. Burn it to reach the next light.**

SEE a light, TOUCH it (tank up, tone climbs), BURN it (Shift): that brings you to the next rider, whose wall is light again. For the next five seconds I always want the next light or the rider in front. One tank, already there (`fill`, sim.js:705): full = 3 s of burn.

- **Seven things fill the tank:** a wall you follow, the high bank, the bright half, the block's edge, the ring, the threads, a close pass. Never more than one of them in a place, besides wall and pass.
- **Two brave moments push at once** (18 m/s² for 0.4 s): snap and leap. Nothing else.
- **One rule for the ear:** filling climbs a scale, burning falls an octave. **One for the eye:** white means "here", and whatever asks for a deed **stands up**. Nothing is painted on the floor: at 60 m a square of 16 m is 3 pixels high.

**Out:** plates, traces of the first lap, a second block, slow time, wheelie, chain points, tank from leaning (sim.js:911: it fills in every bend and drowns the rest).

## 2. Hands

| | Keys | Pad | Phone |
|---|---|---|---|
| lean | arrows, A D | stick | tilt or stick |
| gas, brake | up, down | RT, LT | gas by itself, Brake |
| **SNAP** | Space | X or B | Drift button, renamed Snap |
| **BURN** | Shift | A or RB | Nitro button, renamed Burn |

All exist (Shell.jsx:56, 194-206; engine.js:368). Hide Wheelie and Slow.

**On touch the machine brakes for the slab by itself**, so that it stands white in time: r5, o1, and o2 or o3 if the chain is broken. The thumb rests on Snap. Never two jobs for one thumb within 1.5 s.

**Riding itself.** Thought: "how late can I throw it in?" Lean is there in 0.17 s and bends take no speed, so a bend is one brake point and one early gas. Right: the lens swings in one arc, your wall draws a clean curve. Late: the rail takes 4 to 6 %, a dull tone. Away from a slab, Space swings the bike broadside: a toy.

## 3. The mechanics

**Following a wall.** The slipstream that exists (sim.js:806, :976), made visible. Walls stay for looks: they never touch, stop or turn anybody; crossing one gives ripple and tone, no more.
- Thought: "his light, half a second ahead, get in." Hands: hold within 1.7 m of his line, 5 to 90 m behind (today 44): 0.85 s at 380 km/h.
- Gain: today's lower drag; tank .12 a second near him, .06 at 90 m.
- Works: the wall's low band flows toward your wheel, tone climbs. Lost: tone stops.
- Wall within 3 m of the lens fades to a fifth, or you follow blind.
- Learned: you start sixth, behind five walls. Lap two: RED and AMBER change sides on the straights; stay in, or get out and burn.

**Close pass.** Thought: "shave him." Within 0.95 m, 4 m/s faster (today 12, which equal bikes hardly reach). Tank .16, a breath of air. Being passed so closely pays .08: the means to answer. In the way: `o.passed` is never cleared, so each rival pays once a race (sim.js:809); clear it at 15 m distance.

**Axis, s 0 to 540: burn.** The word **BURN** and its key at s 120, first race only. While you burn, a light runs along both rails with you. No burn, no light.

**Spire, high bank, s 752 to 1423.** Thought: "high and full, or low and short?"
- Hands: ease the lean and stay high, 3 to 6 m outside the middle, over 7.5 s. Tank .055 a second, about .4. No push on the way out.
- Works: the outer rail, .62 high, brightens beside you, one tone step a second. Low: shorter, no light.
- Tune until high is 0.2 s ahead at s 2200, not more. Lap two: RED goes low under you.

**Bridge, leap, gap s 1960 to 2060.** Thought: "burn now?"
- It happens by itself: a drawn arc, 0.97 s in the air, no steering. The word **LEAP**, no key, at s 1650, 3 s before the edge.
- Burning over the edge: push on landing and a wave of light that runs 120 m ahead. Not burning: same leap, small wave. If you did not burn on lap one, BURN stands there once more on lap two, at s 1860.
- Works: hum cuts, only wind; soft landing. Under 252 km/h the deck builds itself, 1 s lost.
- Lap two: from 0.10 to 0.70 s in the air the picture shows you from beside the hole.

**Fire wall, s 2701.** Braking for the red town begins at 2710, so a push here harms, and nobody can shift his arrival by half a second at 378 km/h. So: two halves, one open and bright, changing over every 2.0 s; the clock is set at your landing so that nothing changes in your last 1.2 s.
- Thought: "which half?" A curtain 28 m wide, 16 high; seen from 200 m, 1.9 s; decide within 1.0 s, shift 5 m.
- Works: tank .2, white rim, high tone from that side. Wrong: heat shimmer, low breath, no loss.
- Lap one right, the easy outside; lap two left: lift for 0.2 s.
- The harmless lesson for the block five seconds later.

**Red town, one sliding block, s 3000,** 116 m behind a turn, seen for 1.9 s.
- Thought: "white edge, go." The edge is a white stroke 12 m high. Window 1.0 s. Within 0.95 m of it: tank .16.
- The front slants 20 degrees into the gap: whoever sleeps slides along it and loses about 6 %. Never a fall.
- It glides for 1.0 s, low grinding tone, and stands 2.5 s before the leader arrives.
- Lap one: gap on the outside of the next turn, so it teaches the line. Lap two: inside.

**The snap, r5, o1, o2, o3.** The sign of this world.
- **The slab.** Outside each of these corners, dead ahead of you, stands an upright slab 6 m high and as wide as the road. Dark with a white outline while you are too fast; **full white when you may tap.** 32 pixels high at 150 m, 13 on a phone.
- Thought: "brake until it turns white, then tap." It turns white at 220 km/h.
- **The chain.** Hit o1 and o2 and o3 are white already, **at any speed**: 220, then 315, then up to 410 km/h (computed at 92 %; expect 360 when ridden), 2.5 and 2.1 s from corner to corner. Right angles at full speed. Miss one, and the next asks for 220 again. r5 stands alone and teaches it, 46 s in: RED does it in front of you, then the word **SNAP** and its key.
- **When.** A zone lies in the corner, unseen: the stretch in which a true corner fits between the barriers. Computed on the real road: 7.5 m long if you come down the middle, 14 m from the inside, 2.5 m from 4 m outside. A tap in the zone turns at once; a tap up to 0.30 s early turns at its front edge and counts in full. So the window is 0.37 s at 410 and 0.42 s at 220. Earlier than that, up to 0.6 s: it turns at the front edge, no push, and the chain holds.
- **Where it comes out.** e = your distance from the middle, outside counted plus. You leave at the same e if that fits, else as far out as fits: at o1 to o3, -2 m from e 0, -4 from +2, -7 from +4; at r5 1 m less. Beyond +4 (r5: +3) nothing fits, so the last 40 m lead you gently in to that. For it `rd` and `r5` must be as wide as the old plain: half width **11** (field.js:36, :37); today a true corner does not fit there from the middle of the road.
- Works: 90 degrees in 0.10 s, speed kept, push, one hard clean tone, a sharp corner in your wall, lens follows in 0.35 s.
- Not tapped, under 150: an ordinary bend. Over 150: the zone's end catches you: same turn, broadside, sparks, 110 km/h, chain broken. Never the barrier.
- RED snaps four of four; on EASY he breaks his chain at o2. AMBER three, the rest two.

**Black floor, wandering ring, s 4250.** Radius 7, a closed curtain of white light **1.2 m high**, made like the walls, swaying 8 m each way in 6 s, seen from 300 m. Thought: "his wall or the ring?" Tank .25, a round wave on the glass. The first through puts it out for 2 s. Missed: nothing. Lap two: RED and AMBER both want it.

**Hall, 24 threads, s 4700 to 5280,** one each 24 m. Hairlines of white light hang from the ribs, 40 m long, down to 0.6 m above the road, on one curve. Your wheel cuts them: the lowest 3 m fall as light.
- Thought: "do not lose the line." Lean gently, 4 m each way; touch width 3.2 m. Seen from far, because they stand as high as the hall.
- Tank .03 each, clean run .1 more. A miss is a silent beat. Everybody has his own, or the leader takes them all.
- Lap two: 6 m each way. It fills you for three snaps and the last straight.

**Last straight, s 5866 to 6603.** Nothing to collect. You leave the chain at up to 410 with a full tank and RED beside you: burn it.

## 4. The lap

T = tension. Seconds: a flying lap at 92 %, computed and rounded.

| s | sec | T | hands | I want |
|---|---|---|---|---|
| 0 to 540 | 0 to 5 | 6 | burn, wall to wall | the next rider |
| 540 to 752 | 5 to 8 | 5 | brake, right | the high line |
| 752 to 1423 | 8 to 16 | 4 | long left, climbing | full tank |
| 1555 to 1960 | 17 to 21 | 6 | straight, burn | the leap |
| 1960 to 2060 | 21 to 22 | 8 | nothing | land |
| 2060 to 2500 | 22 to 26 | 3 | rest, AMBER comes by | her wall |
| 2500 to 2701 | 26 to 28 | 6 | pick a half | bright |
| 2710 to 2884 | 28 to 31 | 5 | brake, left | the way out |
| 2884 to 3054 | 31 to 34 | 7 | block, brake | the gap |
| 3054 to 3279 | 34 to 38 | 7 | right, left; RED dives | the inside |
| 3279 to 3552 | 38 to 43 | 5 | straight, brake, left | his wall |
| 3552 to 3710 | 43 to 46 | 9 | brake, **snap** | the corner |
| 3710 to 3994 | 46 to 50 | 3 | open out | see all six |
| 3994 to 4583 | 50 to 58 | 6 | long sways | wall or ring |
| 4673 to 5290 | 59 to 65 | 4 | soft curve | the threads |
| 5290 to 5866 | 65 to 72 | 8, 9, 10 | brake, **snap, snap, snap** | the chain |
| 5866 to 6603 | 72 to 78 | 8 | burn | the line |

Never two things at once; the longest wait for something new is 4.5 s, on the bridge. On the last lap the final 10 s are T 10.

## 5. Easy to get round, hard to finish early

- **Phone beginner.** Gas and steering help are on by touch (Shell.jsx:514, 518). New, in this race: steering help also brakes when `B.V > cruise() * 1.15` (as sim.js:897 does for ZEN) and for the slab. Without tap or burn he gets round in about 99 s, among EASY rivals of his level. Bright half and threads are 0.5 m wider on touch.
- **Expert.** About 74 s a lap (computed). Test 7 should allow 150 to 205 s for the race.
- Windows are the same on all levels; only rivals change.

## 6. The duel, and the full picture

Two rivals, not five: **RED** (`kurogane`) goes inside, **AMBER** (`mira`) lives in your wall. If you wear one of them, ICE takes that part. But the other three must be **there**: the six walls on the black floor are the picture of the race.

- Pace (`extra` of the new manners, in place of the old value, racers.js:26, :78): RED +.004, AMBER 0, ROSE **-.010**, GREEN **-.015**, BLUE **-.020**.
- **On lap one all six cross s 3830 within 1.2 s.** On the floor each rides his own slow wave, up to 9 m aside, so that the walls cross in front of you. Ten races by script must show it.
- After the floor of lap one the three may fall back; on lap two they ride 1 to 2 s behind you.

**Rubber band** (exists, racers.js:77-81; distances grow by half here):
- within 45 m nobody is helped;
- further ahead of you he loses up to 6.5 %, further behind he gains up to 1.3 % on EASY, 3.5 % on NORMAL, 5 % on HARD, full at about 300 m;
- RED and AMBER never burn while more than 60 m ahead;
- off for the last 500 m: that stretch is honest.

**Attacks:** one at a time, 9 s apart, none in the 3 s before your block or slab. RED low under the bank (s 1250) and inside r3 (s 3180); AMBER on the bridge (s 2100) and the axis (s 6450); both for the ring. Whoever you pass answers once, 6 to 10 s later.

**You see it 0.6 s before:** his rings and wall flash white twice, 0.12 s each; his hum rises on his side. From behind, his light falls past you on the black road, 25 m ahead, in his colour (`pools`, render/world.js:367). No arrow, no text.

**Mistakes you can use:** a missed snap costs him a second. RED misses only under pressure.

## 7. Tokyo, one lap

Loop, duel, burn and close pass carry it. One thing to do: 24 upright strokes of light on the bay, s 7860 to 8620, 33 m apart, 1.2 m high, 2 m long, on one soft curve, tank .03 each. Kerb lines run with your burn. No slabs, leaps or blocks.

## 8. What he tells a friend

"You brake till the slab goes white, tap, and the bike just turns, ninety degrees, and your light has a corner in it. Get the first one and you do the next two flat out. And if you win, you ride out into the real Tokyo."

## 9. Building

New: a list of light points (threads, strokes, ring), of halves (fire, block), of corners (r5, o1, o2, o3): in the map's data, read by `sim.js` and the picture. The chain is one number on the rider, `B.chain` 0 to 3. Order: wall and tank, snap and chain, halves, leap, threads, bank, ring; short of time, the last two wait.

**Right when:** a newcomer snaps on purpose by lap two; the chain at 220, 315 and 410 km/h never touches a barrier, from e = -8, -4, 0, +4 at o1 to o3 and -8, -4, 0, +3 at r5; no tap at all still finishes; ten NORMAL races at 92 % end within 3 s; at every second of a film one can say what the rider wants.
