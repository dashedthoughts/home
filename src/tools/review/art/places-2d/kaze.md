# KAZE places and staging: state when work was paused (24 December, evening)

## Done
- `claude/art-kaze` is merged into `claude/art-places-2d` (commit 2c0feb3) and pushed. After the merge: `test.mjs` 10440/10440, `test-craft.mjs`, names, links and govern-games all pass.
- Bytes after the merge, the line nothing may grow past: `du -sb media/kaze` 58499667. Chapter files: c1 1098960, c2 1402638, c3 1226158, c4 1241066, c5 1510384. (Before the merge: 58701108 and c1 1328478.)
- No kaze file in the tree differs from the merge. My own first attempt (a framing table, a painted cliff, a baking helper) was thrown away on the architect's order because art-kaze had already made the great shapes. Nothing of it is committed.

## Half done: hard vertical cut edges
Only chapter 1 was walked and looked at (a picture every 400 units, 1280x720). Chapters 2 to 5 were NOT looked at.
- **Found, chapter 1, x about 5300 to 5700 (the crooked pine to the last shrine):** the huge green sun of the last clearing ends in a straight vertical line on its left side. Cause, read from the code and not yet proven by a fix: that sun is painted into the `mid` layer (`c1.py`, `sun_pool` at layer x 1975, radius 168), and it lies across the seam of tiles `mid2` and `mid3` (the seam is at layer x 1939). `giants.py` drops `mid2` (list `DROP`) and feathers the first 30 percent of `mid3`, so the left part of the disc is gone and the rest starts at a ruled edge. At x 6100 the disc looks whole only because its missing part is off the page.
- **Likely the same kind of cut in other chapters:** every `mid` tile that stays next to a dropped one (c2 mid0 and mid3, c3 mid3, c4 mid0 and mid3, c5 mid0, mid2, mid3) carries whatever was painted across the seam. Each needs a look.
- Not a fault, but to check on a tall or very wide screen: the great shapes are single plates whose sides dry out over 90 units (`giants.py paint`), and tops are cut by the page on purpose.

## What comes next (the architect's order of work)
1. Fix the cut sun of chapter 1. The clean way: take the sun out of the `mid` layer in `c1.py` and let it be a thing of its own (the `sun` sprite hung large, or a small plate of its own drawn like a great shape), so no tile seam can cross it. Then run `c1.py -p` and `giants.py -p` (the first clears the chapter's files). Careful: a bake here does not give the same bytes as the committed plates for layers that were not touched (far, near, sky and atlas came out a little different on this machine). Put the untouched files back with `git checkout` and keep their old lines in `painted.json`, or the download grows for nothing.
2. Walk chapters 2 to 5 the same way and fix what is found.
3. Last blows: staging for the killing stroke, one row of data for each master. A sketch that worked in the thrown away attempt: a function `framing(s, mode)` that names the beat (in, wait, cut, after), a camera hook of two lines in `updateCamera`, the horizon lowered by moving `v.cy` (not `camY`: the wash under the line and the veil hang from `v.cy`), and a `still` value that stops the world clock, the wind and the falling leaves for the last beat while the figures keep breathing. The sim was not touched.
4. Story pictures in `scenes.js`: not started.

## Measured before the merge (old state, for comparison only)
Paper within 14 levels of the paper colour, HUD and bars left out: road frames 36 to 57 percent (the worst at x 5700 to 6500, the last clearing), standoff and boss frames 85 to 89 percent, which was the empty page the owner disliked. Not measured again after the merge.
