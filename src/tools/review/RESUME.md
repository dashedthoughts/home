# The revamp: where it stands and how to restart it (22 Dec 2026, pause 12:15 to 14:00 IST)

Saved on this branch: everything finished or half finished. Nothing here is published; `main` still serves the previous build.

State
- All five suites green on the merged branch at 12:07 IST. Redline (dbb7622), Kumite (5d3f18f), ITO+MACHI (07ef04a) and KAZE world (f55da6d) are merged here.
- Redline and Kumite: finished by their agents. Mine to do: look at them closely; Kumite matchups are lopsided (Sayo beats Suzu 88%, Suzu beats Rin 76%) and its stage select is plain; Redline facades repeat and the road light leans brown.
- MACHI: suite green; its agent still has favours 10 to 12, postcard, menus, weather, walk mode, landscape phone, real clicks and taps, reduced motion and gamepad to check.
- KAZE figures: `actors.js` and `render.js` now know about the second set of drawings (variants of every cut, block and parry, zan1 to zan3 and chiburi after the last blow,
  gale and gale0 for the wind, hat, sky, scarf, gust while standing; for foes idle2, fear, charge, die3 to die5, stun2, atk_b; for bosses enter, taunt, idle2, walk2, hurt, atk_b, atk_c).
  A clip that is not in the pack is simply not chosen. `enter` for bosses is NOT hooked yet, and FORM2 in actors.js (which attack atk_b and atk_c stand in for) must be matched to the comment at the top of clips_boss2.py.
- `pack.py` finds clips in clips_ren2, clips_arms2, clips_foes2 and clips_boss2 by itself.
- Second set of drawings: all three animators had a full draft on disk at the pause (clips_ren2 25 clips 634 drawings, clips_foes2 40 clips 1,361, clips_boss2 35 clips 1,301; clips_arms2.py not started).
  None has been through the art director yet, none is baked. Bake cache and packs hold 6,809 drawings; r_spear has 12 of its clips, r_fans none, so those two weapons are incomplete in the packs.
- KAZE world: ground repainted in all chapters (not yet looked at while panning), eight story paintings packed under key "9" of painted.json (preview: scratchpad kw/c9.png). Next: scenes.js that moves them, animals and villagers frame by frame, then hooks in render.js and .kz-narr in kaze.css.

Restart
1. From src/tools/kaze-anim (SKIP=1 keeps finished clips in $KAZE_CACHE): `SKIP=1 NP=4 python3 pack.py shizu,hyoe,sotetsu,r_split,r_spear,r_fans`, then the same with `CINE=1`.
2. Resume the drawings workflow (run wf_08433fe7-7b0; it writes clips_ren2, clips_arms2, clips_foes2, clips_boss2.py). Partly written files are on this branch: continue them.
3. Resume the agents: ITO+MACHI ab27bbd47b3e40108, KAZE world ae94c4435a27b8dde (tell both to merge claude/vibrant-curie-0x7eb2 first). Redline ae576cb6edfb53b18 and Kumite aab0b90307e3eae6d only for fixes.
4. Bake the new clips (`SKIP=1 NP=4 python3 pack.py ren,bandit,archer,spear,duelist,brute,gonroku,ono,shizu,hyoe,sotetsu,r_split,r_spear,r_fans`), then `python3 pack.py --merge <repo>/media/kaze/fig`.
5. Review every game by eye; director critique of all games and the site; fix; README, arcade covers and taglines; full test; publish; smoke test.
