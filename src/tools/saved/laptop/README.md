# From the laptop: tools and drafts, saved 30 December 2026

Until today these lay on the laptop only. Nothing here is part of the site.

## tools/
They ran in one folder (the "rig") with `playwright-core`, a Python with Pillow in `venv/`, worktrees in `wt/`, output in `out/`. Copied as they were, only private folder names are out, so paths need a look before the first run. `check.sh` wants `RIG`, `watch-cloud.sh` wants `REPO`.

| File | For |
|---|---|
| `lib.cjs` | serves a folder and opens real Chrome on the NVIDIA or the Intel chip |
| `studio.cjs`, `studio/` | one car alone in a studio from fixed views, a cabin too (`cabin-page.js`) |
| `film-gpu.cjs` | a whole home film on the card, with its own small mp4 writer (no ffmpeg on the laptop) |
| `stills-gpu.cjs` | the loading pictures on the card |
| `live-check.cjs` | the live site on the card: `redline`, `home` or an arcade game; size, frames a second, longest frame |
| `radio-check.cjs` | which YouTube uploads play on our page, waits up to 65 s for an advert |
| `car-sizes.mjs` | the sizes of the cars beside those of the real ones (belongs in `src/test/` or a folder beside it) |
| `check.sh` | the nine car tests at once |
| `sheet.py`, `watch-cloud.sh`, `open-redline.ps1` | pictures of a film on one sheet; waits for a new note; Redline on the NVIDIA card |

## drafts/
Unfinished changes of 25 December from the workers of that night. **Do not apply them**: what went live later was chosen instead. They are kept for the ideas only. Checked today: `c-aliseo` and `v-final` would still fit, the others do not fit any more.

| File | What it changes |
|---|---|
| `c-aliseo` | where the glass display stands behind the wheel of ALISEO |
| `c-vespera` | cabin and wheel of VESPERA |
| `h-c` | the driver's helmets |
| `k-ryusei` | rear of RYUSEI's wide kit |
| `r-yoru`, `v-final` | body and body kit of YORU |
| `x-skadi` | front, side and rear of SKADI |
