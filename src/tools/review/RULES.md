# House rules for every worker on this build (read fully first)

**The site**: dashedthoughts.github.io/home, a portfolio that is also an arcade. React 18 + esbuild, source in `src/src`. The owner has very high
taste, has rejected timid tuning passes three times, and wants this to be MEMORABLE. Their words on the games: "fix all of the games", "it's not
calm and it's not fun", "make this a website that actually feels memorable rather than shit". Rebuild what is weak; keep what is good.

**Where you work**: only in your own git worktree (path in your brief), on its branch. Commit there often (every solid step), never push, never touch
`main`, never touch other worktrees or `/home/user/home` itself. Commit messages end with these two lines:
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_0144tmRGrouwSLJYET1pLX2M
Do not commit rebuilt root `index.html`/`assets/` (the lead builds once at the end; `git checkout -- index.html assets` before committing).
Stay in the files your brief says you own; if you must touch a shared file, keep it tiny and say so in your report.

**Originality**: everything is original work. No copied game, character, brand, logo, track, art or music. No real car makes. No AI-generated or
downloaded images/audio/models; make it in code. No new npm runtime dependencies. No em/en dashes in player-facing copy; short, plain, human sentences.

**Looking at it**: you cannot trust code, only pixels. Work in a loop: build, capture, LOOK (Read the PNG), criticise like a harsh art director,
fix, repeat. Contact sheets for motion (8 to 16 consecutive frames), close crops for detail, both 1280x720 and phone 844x390 and 390x844.
- Solo build: `node tools/build-game.mjs <id> <outdir>` from `<worktree>/src` (kaze, kumite, ito, machi). Full build: `node build.mjs` (needed for Redline: route `#/play`).
- `require('/tmp/claude-0/s/358011932596/scratchpad/rv/lib.cjs')` has `run(root, async (page, url) => {...}, contextOptions)`: serves a folder and opens software-GL Chromium.
  `/tmp/claude-0/s/358011932596/scratchpad/rv/sheet.py out.png cols width files...` makes contact sheets (env CROP=x0,y0,x1,y1). Examples: `others.cjs`, `kz.cjs` in the same folder.
- ALWAYS launch Chromium through the machine-wide semaphore: `/tmp/claude-0/s/358011932596/scratchpad/rv/chrome node yourscript.cjs`. Only two run at once on
  this 4-core box, shared by five workers. Keep each hold under 90 seconds; close the browser. Never `pkill` broadly (you would kill another worker's job).
- Games expose `window.__game` (Redline: `window.__redline`) with `advance(sec)` so you can step time deterministically instead of waiting.
- Software GL is slow: do not judge frame rate from it. Judge draw calls, triangles, allocations per frame and CPU sim time instead.
- Put scratch files in your own folder under `/tmp/claude-0/s/358011932596/scratchpad/`, not in the repo.

**Bar for done**: a stranger understands what to do in 10 seconds, wants a second go, and says "wait, this is a portfolio?". Works with keyboard, touch and
pad. Pause works. `prefers-reduced-motion` respected. No console errors. Tests updated to the new truth (never weakened to pass) and green.

**Report back** (under 400 words): what changed and why it is better, what you measured, what is still weak (be honest), any shared-file edits, the branch
head commit, and paths of 3 to 5 final screenshots that prove it.
