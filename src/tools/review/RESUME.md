# The revamp: where it stands and how to restart it (22 Dec 2026, pause 12:15 to 14:00 IST)

Saved on this branch: everything finished or half finished. Nothing here is published; `main` still serves the previous build.

State
- Suites at the last check: KAZE green; Redline, Kumite, ITO green at the morning pause; MACHI mid-rebuild on wt/itomachi.
- KAZE figures: `actors.js` and `render.js` now know about the second set of drawings (variants of every cut, block and parry, zan1 to zan3 and chiburi after the last blow,
  gale and gale0 for the wind, hat, sky, scarf, gust while standing; for foes idle2, fear, charge, die3 to die5, stun2, atk_b; for bosses enter, taunt, idle2, walk2, hurt, atk_b, atk_c).
  A clip that is not in the pack is simply not chosen. `enter` for bosses is NOT hooked yet, and FORM2 in actors.js (which attack atk_b and atk_c stand in for) must be matched to the comment at the top of clips_boss2.py.
- `pack.py` finds clips in clips_ren2, clips_arms2, clips_foes2 and clips_boss2 by itself.
- KAZE world: agent on wt/kworld (ground edges, chapter 5, scenes.js, more life).

Restart
1. From src/tools/kaze-anim (SKIP=1 keeps finished clips in $KAZE_CACHE): `SKIP=1 NP=4 python3 pack.py shizu,hyoe,sotetsu,r_split,r_spear,r_fans`, then the same with `CINE=1`.
2. Resume the drawings workflow (run wf_08433fe7-7b0; it writes clips_ren2, clips_arms2, clips_foes2, clips_boss2.py). Partly written files are on this branch: continue them.
3. Resume the agents: Redline ae576cb6edfb53b18, Kumite aab0b90307e3eae6d, ITO+MACHI ab27bbd47b3e40108, KAZE world ae94c4435a27b8dde.
4. Bake the new clips (`SKIP=1 NP=4 python3 pack.py ren,bandit,archer,spear,duelist,brute,gonroku,ono,shizu,hyoe,sotetsu,r_split,r_spear,r_fans`), then `python3 pack.py --merge <repo>/media/kaze/fig`.
5. Review every game by eye; director critique of all games and the site; fix; README, arcade covers and taglines; full test; publish; smoke test.
