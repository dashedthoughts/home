# KUMITE stages: where the repaint stands (stopped for the evening, mid build)

## Honest state
The game looks exactly as before. Nothing in play has changed. The new viaduct is NOT wired in: `stages.js` is untouched, so viaduct, alley and roof all run on the old path.
Tests at this commit: `kumite/test.mjs`, `names`, `links`, `govern-games` all pass. Picture of the real game at stop time is today's old look, so no new WebP was saved.

## Done
- Read the guide, rules, notes, `stages.js`, `render.js`, and every use of the stage interface (render.js, index.jsx thumbs and endings, engine.js).
- `src/src/games/kumite/stages/kit.js` (new, 10 KB, not imported by anything yet, never run in a browser): the shared painter's kit for all three stages.
  - wrap-around value noise tiles (`mist`), film grain tile (`grain`), `tex` to lay them over paint
  - `soft` blur by halving and coming back up (no `ctx.filter`), `bloom` for the halo of lamps from a lights-only plane
  - `plane` (a painted layer in units, with optional cut-off bottom), `recede` (haze over paint), `sprite`, `blit`, `put`
  - `makeFloor` / `drawFloorPlane`: the ground painted once in perspective and drawn with a sheared transform. A camera slide is a shear of that picture, so the whole floor is 2 blits
  - `makeMirror`: the wall flipped and smeared, drawn under a floor picture whose alpha is the wetness (wet = see the mirror, dry = opaque)

## Half done (designed, not in the repo)
- `stages/crowd.js`: drafted but not saved. People of 160 units with a 21 unit head, built from Path2D parts, each part with a thin crescent of rim light and one of shade. Nine drawings a person in one sheet (two stances x three head turns, an act, a flinch, a fist), one blit a person a frame, logic at 12 a second, heads follow the fighters, smokers with ember and smoke, a long shadow from a black soft copy.
- `stages/viaduct.js`: planned, not written.

## The plan for viaduct, so the next round can start at once
- Arches every 250 units, opening 180, low basket arch (spring 78, crown 138). Centres 50, 300, 550, 800, 1050. Centre arch (550) is the SHUTTERED one, so the round opens with both fighters against dark. Bar at 300 (warm, left), passage with a far lamp at 800 with the vending machine in its bricked right half (the cool accent at the right edge of the opening frame), bars at 50 and 1050.
- Brick to 152, stone course, riveted girder 158 to 196, rail to 218. Fighters' heads reach about 170 wall units, so everything above the crowns stays dark.
- Bar interiors on their own plane at k 0.58 behind holes in the wall (real parallax through the arch), one point perspective to the eye line at 78.
- Wall = albedo, then a low-res light map multiplied on (violet ambient plus warm bounce, lamp pools, cold from the machine), then lamps, then bloom.
- Train at true size is far taller than the frame: at rest in landscape only its underframe passes above the rail, the windows show in portrait and when the camera pulls back. Its light is cold bands swept over the street as plain quads, and `st.pulse`.
- Catenary posts and wires as a few vector strokes a frame (no tall canvas).
- Near silhouettes anchored to the screen edges, fading when a fighter comes near that edge.
- Expected cost: about 40 drawImage a frame, about 7 megapixels of canvas at res 2.4.

## Next
1. Save `crowd.js`, write `viaduct.js`, branch in `createStage`/`tickStage`/`drawBack`/`drawFloor`/`drawFront` on the new stage only.
2. Look at pixels, many rounds. Greyscale check of the band behind the fighters.
3. Measure bake time and blits, save the WebP pictures, then alley and roof with the same kit.
