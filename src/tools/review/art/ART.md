# The art guide for the four small games

The owner, 24 December: **"For all games, Ito and all, have anime level design. The design is just childlike."** Earlier: "Your benchmark for animation should be
real anime and manga. Simple as that.", "relative sizing of characters is very off", "too crowded, too much paint and overlap", "run looks borderline comical".
Look at the `before-*.webp` pictures here first. They are what the owner is unhappy with.

## What makes them childlike
Flat single colours. One thick outline of the same width everywhere. Blank facades and copied windows. Ball and block bodies, big round heads, short legs, block feet.
Grey blob crowds. Trees that are lumps on sticks. Everything lit the same. Toy scale, no air between near and far.

## What we want: a frame that could be a still from a good anime film
**People.** Grown proportions: 7 to 7.5 heads tall, long legs, real shoulders, hands with fingers, feet with shoes that bend. A silhouette you would know in black.
Hair as a few big shapes with a cut highlight, not a cap or a ball. Faces with structure: brow, lids, iris with a light in it, nose in one or two strokes, jaw. Cloth that folds
where it bends and swings after the body. Two cel tones with a crisp edge, a third for the deepest fold, a rim of light from the scene behind, and the scene's colour in the shadows.
**Line.** Thin where light falls, thick where weight sits, broken where form turns to light. Never one even outline. Coloured lines inside, dark lines outside.
**Places.** Painted, not coloured in: gradients in every big plane, a warm key and a cool shadow, wet reflections, bounce, light shafts, haze that eats distance in three or four steps. Real
Tokyo clutter where the eye rests (cables, pipes, meters, air units, vending machines, awnings, stickers without words from real brands, plants on steps, laundry, bicycles) and quiet elsewhere. Rooms behind windows, with depth. Skies worth stopping for.
**Movement.** Drawings held on twos for cloth, hair and effects while the camera stays smooth. Anticipation, smear, contact, settle. Impact frames of one or two pictures. Hair and cloth follow through.
**Camera and light as storytelling.** One strong idea of light for each place. Strong diagonals, low angles for size, close ups for feeling.
**Restraint.** One subject in a frame. Detail in the background never fights the player. Every hazard and handhold still reads in half a second, on a phone too.

## Each game keeps its own film
- **ITO** (`src/src/games/ito`): a modern city film at blue hour. The courier becomes a grown young person, lean, in a real jacket with folds, hair and scarf that stream, shoes that plant. The skyline becomes Shinjuku with structure: ledges, frames, balconies, fire stairs, rooms with depth, signs that light the wall and the wet street. Cars and trees that look like cars and trees. Halftone only as a spice.
- **NEON KUMITE** (`src/src/games/kumite`): the key animation of a fight film. All fighters redrawn: anatomy, tapered line, faces that act, cloth and hair with follow-through, stances with weight. The stages become painted backgrounds with depth and one light idea each. The crowd becomes people in light and shadow. Hits get impact frames. Hit boxes, timing and balance do not change.
- **MACHI** (`src/src/games/machi`): a warm small-town film. It stays a building game made of blocks, so placed blocks keep their grid. But the townspeople stop being blocks and become drawn, cel lit people with life in them, the portraits become real anime portraits, and light, water, plants, sky, lanterns, cables, cloth and props get film quality.
- **KAZE** (`src/src/games/kaze`): it is nearest already. Read `../KAZE-BIBLE.md`. Keep the ink, the paper and the calm; the owner likes the wind, the drift and the blood spatter, and rejected crowded pictures. The people get truer anatomy, faces and cloth; the places get grandeur (depth by dilution, one great shape a scene) without filling the paper.

## Rules
- Everything is made by our own code. No generated or downloaded pictures, no copied characters, studios, games or brands, no real names, not in comments or commits either. "Anime" is a level of craft, not somebody's style to copy.
- No new runtime dependencies. Tools with an open licence may be used to bake things; what is baked goes into the repo as WebP or JSON, small.
- **Speed**: 60 pictures a second on a phone, no worse than today. Opening time no worse than today, at most 600 KB more to download per game before play. Real graphics cards crash on some shaders the software browser accepts: ITO was dead on Windows because a shade was tested at exactly a step of `cel()` (see `together/from-local.md`). No comparison at exactly a value a function returns, every variable set, no early return out of deep branches.
- `prefers-reduced-motion`, keyboard, touch, pad, phone upright (390x844) and sideways (844x390) keep working. Rules of play, controls, story and saved games stay. No em or en dashes in text a player reads. Short plain sentences.
- This repository is public: nothing private, no names of people.
- **Look at every picture yourself.** Build one game with `node tools/build-game.mjs <id> <outdir>` in `src/` (after `npm ci`), step time with `window.__game.advance(sec)`, photograph with Playwright (see `tools/arcade-shots.cjs`). Contact sheets of 8 to 16 frames for movement. Be the harshest critic in the room. If a stranger would say "vector clip art" or "toy", it is not done. Several rounds are normal.
- The paths under `/tmp/claude-0/` in `RULES.md` exist only on the lead's machine. Ignore them.

## How the work comes in
1. You own only your game's folder, its style sheet `src/src/styles/games/<id>*.css`, its baked files under `media/<id>/`, and `src/tools/review/art/<id>/`. Nothing else. Need a change elsewhere? Write it in your notes.
2. First: two or three **style frames** in the real game (one figure close, one place in play), as WebP under 250 KB each in `art/<id>/`, with ten lines in `art/<id>/NOTES.md`: the idea, what changes, what it costs. Push, then go on without waiting. If the lead objects it stands in `art/LEAD.md`: pull and read it before each push.
3. Then build it in steps that each leave the game working. Before each push: the game's tests (`node src/games/<id>/test.mjs`, KAZE also `test-craft.mjs`), `node test/names.test.mjs`, `node test/links.test.mjs`, `node test/govern-games.test.mjs`. Update tests to a new truth if you must, never weaken them.
4. Push to `claude/vibrant-curie-0x7eb2` only, after `git pull --rebase`. Never force, never `main`, never publish, no pull request, and do not commit the built site (`index.html`, `assets/`, `p/`).
5. When a step is good enough for the owner to see, add a line at the top of your NOTES: `READY <commit> what it is`. The lead looks, tests and publishes. Publish the biggest visible gain first: the main character and the first place.
