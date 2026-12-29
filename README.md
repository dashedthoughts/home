# home: Dash's Playground

Anuraag Dash, the night build.

Live: https://dashedthoughts.github.io/home/ · The classic site stays at https://dashedthoughts.github.io/portfolio/

## Swap things without touching code
Everything below goes live about a minute after you commit it (GitHub web: open the file → ✏️ edit, or **Add file → Upload files**).

| To change | Do this |
|---|---|
| **Photos** (home page strip) | Upload, replace or delete images in [`photos/`](photos). Any JPG, PNG or WebP; shown in name order. |
| **Résumé** | Replace [`resume.pdf`](resume.pdf) with a file of the same name (or point `resume` in `site.json` at a new file name). |
| **Email, LinkedIn, Reddit, classic-site link** | Edit [`site.json`](site.json). |

```json
{
  "email": "anur.dash@gmail.com",
  "linkedin": "https://www.linkedin.com/in/adash14/",
  "reddit": "https://www.reddit.com/user/dashedthoughts",
  "classic": "https://dashedthoughts.github.io/portfolio/",
  "resume": "resume.pdf",
  "photosRepo": "dashedthoughts/home",
  "photosFolder": "photos"
}
```

## What's here
| Path | What |
|---|---|
| `index.html`, `assets/` | the built site (do not edit by hand) |
| `p/<slug>/` | one tiny built page per case file: its own title and picture for link previews, then on to `#/p/<slug>`. Share these addresses (the COPY LINK button does) |
| `cases/` | case-study media: deck pages, PDFs, demo video. An optional `share.jpg` (1200x630) is that file's link-preview picture; `src/tools/share-cards.py` makes the ones for tall decks |
| `photos/` | the photo strip |
| `media/arcade/` | one capture per game for the arcade cabinets (`<game>.jpg`, 16:9) |
| `media/memes/` | the animated meme as a small looping video (the Reddit original is a 23 MB GIF) |
| `resume.pdf`, `site.json` | résumé and links (see above) |
| `poster.jpg` | the home hero's first frame and the link-preview image |
| `404.html` | sends old path-style links (`/home/p/<slug>`, `/home/arcade`…) to the hash routes |

Routes: `#/` home · `#/p/<slug>` case study · `#/arcade` the arcade · `#/arcade/<game>` one game · `#/play` REDLINE · `#/chill` Night Shift · `#/chhat` छत, a year on a terrace (generative piece) · `#/system` design system.

## Build and deploy
`main` holds only the built site. The source (React 18, esbuild) lives on the `claude/vibrant-curie-0x7eb2` branch under `src/`.

1. `cd src && npm install`
2. `npm test` runs the REDLINE sim and the four arcade game suites.
3. `npm run build` writes `../index.html`, `../assets/` and `../p/`. It also prints the nav and hero into `index.html` as plain HTML, so the first screen paints before any script arrives.
   A game's rules and its Japanese letters are a sheet of their own in `assets/`, fetched with the game (`src/src/lib/chunks.js`).
   New Japanese words on a page or a sign: `node tools/type.mjs` (`test/type.test.mjs` tells). New case, arcade or photo pictures: `python3 tools/webp.py`.
4. Commit only the built files to `main`. Pages rebuilds in about a minute; check with a cache-busting query (`?v=…`) because the CDN caches hard.

## The arcade
`#/arcade` is a floor of original games. Each one is its own lazy chunk, so nothing downloads until someone opens it; all of them run on keyboard, touch and gamepad, and keep their saves in the browser.

| Game | What it is |
|---|---|
| **REDLINE** `#/play` | the night race (below) |
| **ITO 糸** `#/arcade/ito` | 3D swing traversal in a comic-book city: three timed delivery runs with a dispatcher, medals and a ghost, plus free roam |
| **NEON KUMITE 組手** `#/arcade/kumite` | a versus fighter: four hand-animated fighters, three living stages, one plain story about a sealed box with an ending for each fighter, a five-step playable lesson, 1P vs CPU or 2P on one keyboard |
| **KAZE 風** `#/arcade/kaze` | ink-wash duels: a ronin carries his teacher's sword home through five painted chapters. Thousands of brush drawings, five masters, four weapons, and one night told five times. Steel is parried, clubs are slipped, sweeps are jumped, arrows are turned by the wind |
| **MACHI 街** `#/arcade/machi` | a sleeping voxel block of Tokyo that wakes up as you help: twelve small favours for the neighbours, then free building, walk mode, photo mode and three save slots |

To take a game off the floor, set `hidden: true` on its entry in `src/src/games/registry.js` (on the source branch) and rebuild. The cabinet pictures are `media/arcade/<game>.jpg`; after a game changes its looks, retake them with `node tools/arcade-shots.cjs` (from `src/`, after a build).

## REDLINE
A night race around an original city: a closed 6 km loop with six districts (Skyway, Lantern Row, the Underline tunnel, the Docks, Kite Bridge and the Coil) and two shortcuts that pay if you can thread them.

- **Machines:** Vanta GT (planted), Yoru 90 (a drift coupe) and the Falce V4 superbike, with paints to unlock.
- **Handling:** a tyre model with quick steering, drifts you can hold and catch, slipstream, a launch bonus, and boost earned by driving well.
- **Around you:** three rival couriers, traffic, police once you make enough noise, and your own ghost in the time trial.
- **Modes:** Race, Time Trial, Zen and Free Run. Ten case files are loose on the loop; each one opens a project, and its card on the home page gets a BROUGHT HOME stamp.
- **Endings:** win, lose, wrecked, busted and dawn each get their own staged shot and a results card.
- **Garage:** pick a machine, a paint and a mode; everything else is in one drawer. Keyboard, touch and gamepad.

Art direction borrows the language of 80s cel-anime cities and light-cycle films; no vehicles, logos, characters or places from any film or game are used.

Graphics: AUTO by default (Balanced on desktop, Low on phones, steps down by itself if frames drop); High adds 2.1 MP and 4× MSAA.
