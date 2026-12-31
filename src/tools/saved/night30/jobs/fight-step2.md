# Street fight, step 2: three pieces for 18:00
From reading the code on 13b1d63. Nothing here has been built or measured. Numbers marked (guess) are first settings to tune. Each piece is its own commit.

## 1. A lead that feels earned (first, it is what the owner asked for)
**Why it is easy today** (brawl.js, `places()` and `most()`): the field hangs on YOU. Everybody holds a distance to you, not to the road. The front man may be 95 m ahead at most, and from 2200 m to 600 m before the end that shrinks to 38 m. Ride a little better than expected and all six come back to you at up to 1.5 m/s, the first man almost like the sixth (his own pace changes it by a few tenths).
**Change**
- The two in front get their own rule: 1.5 m/s becomes 0.5 for the second and 0.3 for the first (guess). The shrinking to 38 m starts later and stops at 55 m (guess).
- The leader answers when you are within 25 m: he covers the inside before a bend (`R.defend` exists), boosts out of it (`R.boost` exists), and leaves his quarrels alone. One answer every 6 s at most, so there is a gap to use.
- Never faster than his bike, and he never waits visibly: `most()` keeps its limits.
**Measure first, before any change:** 20 races, kite and tokyo, plain hands: share of the race at which you are 5th, 3rd, 1st, plus wins and mean place. Goal: 6th to 3rd in the first third to half, first place not before two thirds.
**Risk:** brawl-hands wants 3 wins of 12 with good hands and is close to that limit (2 of 12 on wt/pre-A). If it goes red, the settings change, not the test.

## 2. Rolling block in the last 700 m
- Two police cars side by side at about 60 % of your pace, visible 5 s ahead, sirens and a line on the scanner (data only). The gap goes to and fro: 3.2 m open, never under 1.8 m (guess; a bike is 0.8 m wide). One side is always open.
- New file `game/rolling.js`, a pure function of time for the gap, so a test can prove "always a way through" for every moment. They are cars in `S.cars` with their own driver, so the riders' way round (`stepDriver`, `gap()`) sees them already.
- The leader uses the same gap, a second before you.
- Street late and Redline only. None on Easy, at Suzuka, or with police off. The takedown scene is off in the last 700 m already.
**Risk:** on the two lanes of kite 3.2 m plus two cars is nearly the whole road. There it is one car and one gap.

## 3. Pursuit car behind the pair
- One `swift` car, 12 to 18 m behind you while the pair is at work, announced by the same siren. It pushes you towards the edge: it comes up on your road side to 2.2 m (guess) and stays there 3 s, then drops back. It never touches you. Off the bike it stops 8 m away and does not run you over.
- Never faster than `UNITS.swift` allows. It leaves when the pair is gone, or after 25 s.
- New file `game/chaser.js`, called from patrol.js.
**Open:** the body comes from render/police.js, which draws `S.cops`. In a street fight the normal police is switched off (`patrolled()` in sim.js). I have to check whether a single entry in `S.cops` is drawn without waking police.js. If not, lane road has to give me one call.

## Order and what I need
1, then 2, then 3. An officer arresting a rival comes after these. For piece 1 I need the processor for about 20 races before and 20 after.
**Known fault to trace first (short):** TETSU's kick, kite seed 5, 8.48 s, 0.93 m off in the picture.
