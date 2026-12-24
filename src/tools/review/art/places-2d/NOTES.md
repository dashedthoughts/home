# Places and staging, both 2D games (branch claude/art-places-2d)

(READY lines come here, newest on top.)

READY (this commit) KUMITE third stage, the HELIPAD ROOF, as the lead asked: one huge lit sign seen from behind. Three letters as tall as a house, black and the wrong way round, their cold light standing in the air; the warm glow of the city below; wind sock; two people. Picture: `kumite-roof-1.webp` (a fight in it). This replaces 7e5b08a (the round tank), which is withdrawn.

### What the roof step is (25 December)
- Merged `origin/claude/art-kumite` 280725e first; no clash.
- New files only: `tools/review/art/kumite/bake/roof.js`, four plates `media/kumite/roof-{far,wall,floor,crowd}.webp` (248 KB), one entry `roof` in `PLACES`. Name, id and fact of the stage are unchanged. The old drawn roof is the fallback.
- The sign says a plain word for a place to sleep, in three kana, mirrored. No name of anything.
- `stages.js` now differs from the fighters' branch in two lines only: the name line of the second stage, and one line that hangs the light table on the stages. The table itself moved to a new file, `src/games/kumite/light.js`. `st.pulse` is gone from `stages.js`; whoever paints the fighters can take the train from `st.train`.
- The three stages now: warm bars under the tracks (viaduct), a cold empty arch (underpass), an open sky with black letters in cold light (roof).
- The underpass and the roof together add 492 KB of pictures to KUMITE.
- Bake again: `CROWD=<dir>/crowd.json node paint.cjs roof`.
- Checked: kumite test, names, links, govern-games all pass. Looked at 1280x720 and 844x390.
- I stop here, as the lead said. KAZE: what is left is the last blows and the story pictures.

READY e6db7e7 KUMITE second stage, THE UNDERPASS (id `alley` kept): my great dark arch with the road through it, cold, one small lamp, three people from the fighters' crowd. The live viaduct is the fighters' worker's again, untouched. Picture: `kumite-underpass-1.webp` (a fight in it).

### What the underpass step is (25 December)
- Merged `origin/claude/art-kumite` 9f98daf. Its viaduct, `place.js`, tools and crowd are the ones in play. My own viaduct (afe05e6) is withdrawn as a viaduct; `stages/kit.js` and `stages/crowd.js` are gone.
- New: `tools/review/art/kumite/bake/alley.js` (the scene), four plates `media/kumite/alley-{far,wall,floor,crowd}.webp` (244 KB together), one entry `alley` in `PLACES`.
- `stages.js`: the stage is now named THE UNDERPASS, with a cold rim; the old lantern alley is only the fallback drawing. The `LIGHT` table and `st.pulse` are back (the merge had taken them out).
- Bake again: `node crowd.mjs <dir>/crowd.json` once (needs meshoptimizer, `MESHOPT=`), then `CROWD=<dir>/crowd.json node paint.cjs alley`.
- Checked: kumite test, names, links, govern-games all pass. Looked at 1280x720 and 844x390.
- The earlier line `READY afe05e6 KUMITE viaduct` below is superseded by this one.

READY 3f28b30 KAZE great shapes, built on claude/art-kaze b99f7d4 (merged): chapter two's hill is no longer stacked strips, chapter four's mountain and notch have no cut edges, in chapter three the gate has left the page before the mountain comes. Picture: `kaze-shapes-1.webp` (four frames from play).

### What the KAZE step is (25 December, 01:00 IST)
- Only `tools/kaze-paint/giants.py`, three pairs of pictures and their lines in `painted.json`. No game code changed.
- Chapter two, the stair of fields: one shoulder of a hill with eight fields of uneven depth that fan toward the far end, a soft shadow under each gold lip instead of a hard slab, two stooks for scale.
- Chapter four: the mountain is one cone, one plane of shadow from a single ridge, let run soft (`shade`), with three runs of snow left as bare paper. The notch's inner shadows are soft the same way.
- Chapter three: the gate is nearer than the mountain now (parallax 0.44 against 0.26), so its posts are gone by the middle of the chapter and the mountain of gates stands alone. Its picture is untouched.
- Chapter one, the green sun cut by a straight edge: I could not find it any more at 5300 and 5700 after merging b99f7d4. Not changed.
- `giants.py -o name ...` writes only the named shapes and their lines, and leaves every other file as it lies (`GQ`, `GA` set the WebP quality).
- media/kaze: 58015719 bytes, was 58025247 after the merge. Smaller.
- Still weak: the fields of chapter two are quiet but plain when the lens is deep inside the hill; last blows and story pictures were not touched by me.

READY afe05e6 KUMITE viaduct in play behind the real fighters: one burning bar on the left, one great dark arch with a road through it, a crowd of people in shadow, the last train's light on the street. Pictures: `kumite-viaduct-1.webp` (both fighters), `kumite-viaduct-2.webp` (camera pulled back, train passing).

### What the viaduct step is (25 December, 00:15 IST)
- Built on the fighters' worker's own path traced street (`art/kumite/bake/viaduct.js`), not a second one. I took that file over for the place: the even row of lit arches is gone. Now, left to right: a shut arch, ONE bar that burns (the only warm light), one great arch 800 wide with a road, ribs, a rail, bicycles and the far side of the tracks in cold haze, then shut arches and one vending machine as the single cold accent. The street lamps are dimmer so the bar is the light.
- Depth haze behind the wall plane is added in the bake (`air`). Plates are smaller than before: wall 74 KB (was 115), floor 133 KB (was 139). Nothing more to download.
- Crowd: `stages/crowd.js`. Eight people, 7.5 heads, painted once into four drawings each (wait, wait again, arm up, flinch), dark with the bar's light on their left edge. They no longer hop. Viaduct only so far.
- Train: `st.pulse` (0..1) is live for the viaduct, and cold bars of window light run along the street while it passes (off with low effects, still with reduced motion).
- Costs per frame added: 8 crowd sprites as before, and while the train passes one fill and one path of 15 quads. No filters.
- Still weak: the crowd is silhouettes without folds or faces; the street is rather uniform and wants warm pools from the bar reaching further; nothing moves in the air yet (smoke, moths); alley and roof are untouched. `stages/kit.js` from the evening is still unused.

## State at the pause, 24 December 19:20 IST (no READY step yet)

**Done and pushed**
- The light of each KUMITE stage as plain data (`LIGHT` in `stages.js`, form below). Nothing reads it yet.
- `claude/art-kaze` merged into this branch (its ten great shapes in `tools/kaze-paint/giants.py` and its long lens for standoffs). KAZE work here builds on that, there is no second set. All kaze and kumite tests pass at the head.

**Half done**
- KUMITE viaduct: NOT in the game yet, the stage looks as before. `stages/kit.js` (shared painter's kit: grain, blur and halo without `ctx.filter`, planes, haze, a floor in two blits, a smeared mirror for wet ground) is committed but imported by nothing and never run in a browser. The crowd and the viaduct itself are planned in `kumite.md`, not written.
- KAZE cut edges: chapter 1 walked after the merge. The green sun ends in a straight vertical line on its left around x 5300 to 5700 (crooked pine to last shrine). Likely cause, not proven: the sun is painted across the `mid2`/`mid3` seam and `giants.py` drops `mid2`. Chapters 2 to 5 not walked yet. No fix made. Details in `kaze.md`.

**Next, in this order**
1. KUMITE viaduct in play (planes, wet floor, crowd, train light, `st.pulse`), pushed as soon as it plays, then rounds of looking. Then alley and roof on the same kit.
2. KAZE: fix the cut sun and check every chapter for the same cut; then the last blows (a different framing for each of the five, as data); then the story pictures.

**To know**
- Baking `c1.py` on this machine did not give back the committed bytes for untouched layers: after a bake, restore untouched plates and their `painted.json` lines from git.
- `media/kaze` after the merge: 58499667 bytes. That is the line not to grow past.
- An open choice for the viaduct: at true scale the train is taller than the frame, so at rest only its underframe would show; the plan is cold light bands on the street and windows seen when the camera pulls back.

## For the fighters' worker (claude/art-kumite): the light of each KUMITE stage, as plain data

`import { LIGHT, STAGES } from './stages.js'` and read `LIGHT[stageId]` (the same object is `STAGES[id].light`, and `st.light` on a created stage).
Nothing reads it yet, so nothing changes until you use it. The old fields `rim`, `rim2`, `rimSide`, `key` stay as they are and stay true.

Directions are in screen space and point TO the light. x > 0 is screen right, y > 0 is up. They do not flip with the fighter: flip them yourself by `face`.

| field | what it is |
|---|---|
| `rim`, `rimDir`, `rimW` | edge light from the scene behind: colour, direction, width (1 = today's width) |
| `key`, `keyDir`, `keyAmt` | colour that tints the lit tones, where it comes from, strength 0..1 |
| `shade`, `shadeAmt` | colour of the air in the shadow tones, strength 0..1 |
| `bounce`, `bounceAmt` | what the wet ground throws back up, for under chins, forearms, hems |
| `haze` | what colour things take as they recede; contact shadows are this, darkened |
| `pulse` `{ col, dir, amt }` | a light that comes and goes. Its strength now, 0..1, is `st.pulse` on the created stage (0 when I have not built it yet) |

The one idea of light for each stage:
- **viaduct**: sodium light pours out of the bar arches from behind and to the left, low. Everything else is violet night. Pulse: the cold window light of a train passing overhead.
- **alley**: one magenta sign behind and to the right, high, in teal rain. The wet ground throws it back up strongly. Pulse: an acid green sign that stutters, from the left.
- **roof**: lit from below by the burning haze of the city, with a thin cold edge from the sky. Pulse: the red beacon turning.

Values may be tuned as the stages get painted. The form will not change.

## The plan
- KUMITE: stages repainted as backgrounds in planes (sky, far city, mid, back wall, floor, near), haze between planes, a wet floor that mirrors, a crowd of people in light and shadow. Viaduct first, then alley, then roof.
- KAZE: one great shape for each scene, pale far and dark near, 40 percent of the paper left alone; a long lens for standoffs and last blows. Chapter 1 and its boss first. Plates are repainted in place, so the download does not grow.
