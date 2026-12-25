# Unfinished work, saved 23 December 2026

One file for each piece that was paused. Nothing here is on the site. Each is the whole difference between a commit of this branch (base) and the
worker's last save, without the built pages. Every file was put back on its base and compared: identical.

To continue one: `git worktree add ../x-paint -b wt/x-paint <base>`, then inside it `xz -dc <this folder>/x-paint.patch.xz | git apply --index`, commit,
and merge the working branch. The order and what is missing in each: `../RESUME.md`. Delete a file here once its piece is live.

| Piece | What | Base | Last save |
|---|---|---|---|
| l-bikes | Phone: bikes | 1b722ef | 0f67df4 |
| l-calm | Phone: Night Shift and Chhat | 1b722ef | 0cca1fb |
| l-cases | Phone: case files (done, to be joined) | 1b722ef | a0e6b66 |
| l-fights | Phone: KAZE and KUMITE screens | b899f4c | 19ce7d4 |
| l-pages | Phone: site pages (done, to be joined) | 1b722ef | 101c902 |
| l-redline | Phone: Redline screens | b899f4c | 46b29d4 |
| l-tilt | Phone: tilt steering | b899f4c | 411d884 |
| n-film | Home film | d1b9b91 | 9077190 |
| n-kaze | KAZE movement | 49f7641 | 8de16d3 |
| x-chase | Redline: safe houses and the busted scene | 1ab3d21 | b09b2a0 |
| x-duel | Redline: head to head | 1ab3d21 | 61f717b |
| x-load | Redline: loading in crowded streets | 1ab3d21 | b99bab7 |
| x-paint | Redline liveries | 1ab3d21 | 13457b5 |
| x-wide | Redline: running wide at Suzuka (checking not finished) | de3a500 | 4f66da2 |
