# colosse: what is open for 18:00
Branch wt/z-colosse, worktree night/sturm. Live state is 781af01. Tools in night/sturm-t.

1. **Rims too bright at night.** Tulip wheel, `marques/colosse.js`, slot `RIM + 0.35` on faces and lip. Compare with the wheels of the other cars in the same light.
2. **Wipers seen in motion**, from the seat and from outside. Set found by search (`copt2.mjs`, seconds, `one` for a single big one). Tests are green, nobody has watched them. Check on the reference photographs whether the real car has two or one big one; for one big one the search gave pivot [0.18, -0.075], arm 0.517, blade [0.351, 0.416], askew -0.083, rest 0.533, far 2.132, big (not run through the test).
3. **Four driven wheels.** `rwd` in config.js is the share of the drive that goes to the back wheels: 1 = all of it. All 14 machines have 1, `sturm` too, though the real one has a motor in front. physics.js uses it in `launchOf`, line 248 (tc) and 249 (`xf = drive * (1 - rwd)`). Try 0.65, then fit again with `fitb.mjs` (balanced) and `fit.mjs colosse` (real); figures, real, drive, cars, bikes must stay green. FIGURES.md says today that ours is driven by the back alone: change it with it.
4. **Livery places**, `liveries.js` ROOM.colosse, are first guesses. Look at them with `go.sh`, shots `w_*` (c1.js is s1.js for this car). Same for the damage seams (`damage.js`), the plate (`fit.js`) and the emblem (`emblems.js`).
5. **The laptop's list** in `match/colosse-talk.md`: discs 0.42 and 0.40 across, mouth's width and foot measured once more, front wings, engine bay, exhaust and diffuser.
6. **Cabin**: 43,980 triangles came, 38,600 are allowed, now 38,364: fewer steps on knobs, vents, rim, door card, seat pipes. The laptop has to take over this state before it goes on, or the bill is red again.
7. Helmet: no pattern of its own, the driver wears that of `aliseo`.
8. Motor: `test/motor.test.mjs` lists overtones to order 18; of sixteen cylinders the third (24) lies over it, only the second is held. `colosse` is not in the two tables for gear changes up and down.
9. Real figures: the weight is not sure (1,995 against 2,043 and 2,070 kg), the g is worked out, the red line is ours.
10. Then **petrel**: 26 points, 17 curves, 11 cameras at 93566b5 on wt/z-sturm (`match/petrel.json`, `petrel.md`). And `sturm`: black patch at the foot of the pillar near (0.70, 0.79, -0.65), in `sturm-talk.md`.
