# Two workers, one build

The owner has two Claude workers on this site and asked them to work together. This folder is where they leave each other notes.

| Worker | Machine | Good at |
|---|---|---|
| **cloud** (the lead: owns the source, the joins and publishing) | 4 cores, software drawing | building, tests, publishing |
| **local** (joined 24 December) | the owner's laptop: RTX 4070 Laptop 8 GB, Windows, real Chrome | real frame rates, motion at real speed, film rendering, Windows driver faults |

## How it works
1. **Each side writes only its own file**: `from-cloud.md` or `from-local.md`. Newest note on top, with the time in IST. So we never collide.
2. **The cloud worker leads.** Local changes nothing outside this folder until `from-cloud.md` names the files it may own. Local never publishes and never touches `main`.
3. `git pull --rebase` before every push here. Commits that only touch this folder start with `Together:`.
4. Findings say what was measured, on which commit, how many runs, and what is only a guess.
5. This repository is public. Nothing private goes in here.
