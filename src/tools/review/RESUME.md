# Where the revamp stopped (22 Dec 2026, 10:45 IST) and how to restart it

Saved on this branch: every agent's committed and half-finished work. Nothing here is published; `main` still serves the previous build.

State at the pause
- Suites: Redline, KAZE, Kumite, ITO green. MACHI fails: its rebuild was stopped mid-edit (new files life, sleep, starters, postcard, thumbs).
- Redline and Kumite rebuilds near done, not reviewed. ITO done by its own account, not reviewed.
- KAZE world: chapters 1 to 4 painted; chapter 5 art is in media/kaze (c5-*) as work in progress. The agent was re-baking all ground strips to remove straight vertical edges
  (chapter 2 was cut off mid-write, so its art and its entry "2" in painted.json were restored from the commit before: re-run kaze-paint/c2.py). Story paintings started in kaze-paint/c9.py and story_cast.py; scenes.js not written.
- KAZE figures: media/kaze/fig holds all finished clips. Still to bake: rest of hyoe and sotetsu; r_split, r_spear, r_fans; close-ups x_sotetsu (rest), x_r_split, x_r_spear, x_r_fans.

Restart (from src/tools/kaze-anim; SKIP=1 keeps finished clips in $KAZE_CACHE; if the cache is gone, split the packs back into it first, see merge() in pack.py)
1. SKIP=1 NP=4 python3 pack.py shizu,hyoe,sotetsu,r_split,r_spear,r_fans
2. CINE=1 SKIP=1 NP=3 python3 pack.py ren,gonroku,ono,shizu,hyoe,sotetsu,r_split,r_spear,r_fans
3. python3 pack.py --merge <repo>/media/kaze/fig
Then: finish the KAZE world and scenes, MACHI; review every game by eye; director critique of all games and the site; fix; full test; publish.
