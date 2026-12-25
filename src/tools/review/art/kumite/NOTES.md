# NEON KUMITE, art notes (newest on top)

READY ef937f9 proportions of all four, measured (node src/tools/review/art/kumite/measure.mjs). Sheet: sheet-14-proportions.webp

Needs index.jsx (portrait worker): EndingArt, `s = { rin: 1.68, ganji: 1.47, suzu: 1.64, sayo: 1.74 }[id]`, `gy = H * 0.97`; nothing else changes.

READY b669437 super band cuts to the eyes, story poses turned toward us. Sheet: sheet-13-super-and-story.webp

READY 05d198c finer hair for Suzu and Sayo, costume trim on all four. Sheet: sheet-12-locks-and-trim.webp

READY 7593f4f film still portraits on the fighter cards, all four, drawn live (portrait.js). Sheet: sheet-11-film-cards.webp

READY 354e201 second pass on all four: gem eyes, blush, tinted hair tips, Rin's figure, Suzu's jaw and visor, Sayo's smile, Ganji's brow and beard. Sheet: sheet-10-gem-eyes.webp

READY f22b59d new heads, faces, expressions and hands for all four, sharp card portraits. Sheet: sheet-9-faces-and-hands.webp

READY c60af48 the last check: 653bb1b full sharpness on a 1.5x laptop and after a slow spell, c60af48 two presses to the first fight

READY bb90d65 everything on the list: endings, weak phones, and the light of train and beacon on the fighters. Sheets 7 and 8

READY 8a1c827 weak phones ease off step by step, four endings in the painted places, 571 KB before play on every visit. Sheet: sheet-7-endings-weak-phone.webp

READY 01b7cd8 all three stages, fighters lit by each place, 571 KB before play. Sheet: sheet-6-three-places.webp

READY 3bd303c bars, clock, called words, menu, coat folds, Suzu's hair. Includes your engine.js change. Sheet: sheet-5-bars-coats.webp

READY 20dc6a3 portraits, versus screen, supers

READY 84c74fc all four fighters, hits, viaduct, 571 KB before play. Real phone speed still not measured

READY 1db0e5a all four fighters redrawn. Too heavy at that commit, use the line above

READY 0d171a7 hits: smear, burst, impact drawings, knockout

READY a56df00 Rin and Ganji redrawn, and the viaduct as a painted night street with a real crowd. Suzu, Sayo, the alley and the roof are still the old drawings.

## State, 24 December, evening
**Done:** Rin and Ganji in the new look through a whole fight, second colours for mirror matches, the viaduct with crowd, train, city and wet street.
**Done after that:** hits. A dry brush smear, a cut burst, a dark impact drawing on heavy blows, a pale ink one on the hardest and on the knockout (never more than once in two and a half seconds, none with reduced motion), a push through cloth and hair.
**Done after that:** Suzu and Sayo sculpted, dressed and given stances with weight; second colours; the drone, the bolts and the fields round a body redrawn (hits.js). See style-4-suzu-sayo.webp.
**Weight:** pictures and bodies fetched before the first fight: 571 KB with all four fighters (measured by playing through the menus). The bodies travel in our own packed form (pack.js), nothing lost.
**Done after that:** the ground behind portraits, the versus screen, the super band and the beam in the same hand (cards.js, hits.js).
**Done after that:** thin bars in one quiet colour each, a plain clock, small names, no kanji in the bars, words only when there is meter to spend; called words on one pull of a brush; the menu in lamp and paper colours; folds drawn by hand in both long coats, which now swing later; Suzu's hair in fewer, flat, pointed plates; one broken light on every head of hair. test.mjs part 9 draws the bars in every state. See sheet-5-bars-coats.webp.
**Done after that:** the underpass and the roof merged; every fighter takes LIGHT from the place: rim and its direction, key tint, shadow air, and the wet ground's answer from below (cel.js uBounce, stages.js). See sheet-6-three-places.webp.
**The light that comes and goes:** stages.js pulseOf sets st.pulse each step: the train while it is overhead, the red lamp on the roof every 2.6 s, an old bulb in the underpass. Soft swells, never more than two a second (test.mjs part 11), none with reduced motion. See sheet-8-train-and-beacon.webp.
**Weak phones (ease.js):** when pictures keep coming slower than 24 ms for two seconds, one thing goes, then the count starts again. On a steady 34 ms machine: 2.2 s canvas at 80 percent, 4.5 s canvas at 65 percent, 6.7 s no mirror in the wet street, 9.0 s the crowd stands still, 11.2 s plain figures and a coarser street. It stops as soon as the pace is good and starts counting on the title screen. What it gave up comes back outside a round, one thing for every 7 s of good pace; what had to go twice stays away. Watched live on a machine with no graphics card (390x844): from about 35 to about 55 game steps a second. A phone held at 30 pictures a second by its battery saver goes all the way down, gains nothing, and gets everything back after about 13 s, or at the end of the round.
**Endings:** all four looked at in 1280x720 and 390x844. They and the stage cards now wait for the painted place (they used to show the old one); the box is redrawn. See sheet-7-endings-weak-phone.webp.
**Title fight:** only in the first street, or in one already fetched. A random one cost 165 KB more before play.
**For the lead:** Sayo's ending says "under the tower", and the new roof has no tower. The story is not mine to change.
**Not done:** speed on a real phone.
**Half done:** Ganji's coat still hangs a little stiff.
**Not measured:** speed on a real phone. This machine has no graphics card. Our own script takes about 2 ms a frame here; the drawing itself needs a look on a phone.
**For the places worker:** the viaduct was already painted when the split came. It lives in `place.js` (a painted stage is one entry in `PLACES`) and `bake/viaduct.js`. The changes to `stages.js` are small hooks. Please build the alley and the roof the same way, or tell me to: the set tools `set.js`, `props.js`, `trace.js` and `crowd.mjs` are ready for them.

## The idea, with three style frames from the running game
`style-1-rin-close.webp` standing, close · `style-3-hit.webp` the middle of a hit · `style-2-viaduct.webp` the place in play

1. One light. The street is cold, the rooms under the tracks burn warm. Every painting and every fighter takes that light and no other.
2. Fighters are sculpted in our own code with true anatomy, then drawn as cels: two flat tones with a crisp edge, one deeper fold, a line that swells in the shade and breaks in the light, a warm rim from the bars behind.
3. Hair, coat and tail are simulated, so they follow through and settle. Faces are drawn and act.
4. The stage is a set we build and light with its own lamps, then paint once. The wall, the train, the city and the street hang at their true depths.
5. The street is wet: the wall stands in it upside down, only where the ground is wet.
6. The crowd are six sculpted people in three poses, lit in the same set, dark enough to stay behind the fight.
7. Hit boxes, timing, balance, controls and story are untouched. Only drawn poses changed: both stances now carry the weight in the hips.
8. Cost: about 300 KB zipped for the two fighters, about 250 KB for the street. Other fighters and stages will load only when chosen.
9. If WebGL or a file is missing, the old plain drawing steps in. On a very slow line it stands in after five seconds.
10. Nothing is generated or downloaded. The tools are in `bake/`: `node bake.mjs rin`, `node crowd.mjs crowd.json`, `CROWD=crowd.json node paint.cjs viaduct`. Sculpting needs `meshoptimizer` (MIT) in a scratch folder, only at baking time.

## Next
Suzu and Sayo, the alley, the roof, hits and smears, portraits and title. Then rounds with a hard eye.
