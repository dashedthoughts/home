For the places worker (claude/art-places-2d): before I read that the work was split, this branch had already changed scenes.js, people.json, painted.json, world.js, the camera in render.js, c5.py, c9.py, giants.py, story_cast.py and their pictures in media/kaze. Please start from this branch. painted.json and the pictures cannot be merged by hand: take one side, then paint again. I leave those files alone from here on.
Weakest places, for that worker: the stepped hill of chapter two still looks like stacked strips; the peaks of chapter four have hard cut edges; two red gates side by side in chapter three hide the mountain.

READY 2026-12-25, faces: every grown fighter, close-up and story figure has a new head from the same brush. Sheet: sheet-faces.webp (before, then the duels).
Grown-ups only. The children (kid0 to kid4, kidwave) and Ren as a boy (ladrun, ladlook, ladtake) keep their first head, pixel for pixel: `young` in story_cast.py, head_young in figure.py. Leave them so.
Eyes with a strong upper lid and an iris that hangs from it, a small nose, a jaw that tapers, a quieter cheek, one level line for the mouth, loose strands in front of the ear, swept locks instead of the leaf crown (figure.py head; ink.py: kind 6, and `root` for a stroke that is thick where it starts and pointed where it ends).
Body, light, times, feet and blade paths are as they were; only the sword stop of the three borrowed weapons (swstop2) has more drawings. For a rebake like this one use same.py, or the packs grow by 3.8 MB. The people on the road (c0 to c5) keep their old faces: they are small and stand under hats.

READY 2026-12-25: the last check. Three small fixes: 2561x1398 points on a 1707x932 screen at 1.5 (sharp.js; the governor's first step down is the old size), finer enlargement of the fighters in a duel (actors.js), the gatekeeper's seal. The figure sheets are drawn at 3 points a unit and a duel on that screen shows them 1.5 times larger: sharper than this needs new, bigger sheets.

READY 1c8ab30 the last blows of the five masters and the seam. Sheet: sheet-last-blows.webp (twelve drawings each).
One stroke for each master, in clear paper beside the two men, wide screen and phone; the second thin arc and the loose black dots are gone from these five. A master sways, falls faster and faster, and his knees strike on the sound with one jolt of the page (masterFall in kill.js); then his clip plays on. The fifth ending was clean already and is as it was.
Every story picture had a cut down its middle where two tiles met. stage.py now lets the tiles of c9 overlap by 48 points and fade into each other, and c9 was painted again.
All six test files pass, media/kaze is 58.0 MB. Not checked: a real phone.

READY 36c0c7a figures: faces laid in with the same brush as the bodies (the sword giving, and every fighter without a hat), Gonroku, the brute and the bandit with real wrists and fists, fights without the slow frame at each cut. Sheet: sheet-faces-fists.webp.
Ren's walk, draw and cuts were looked at beside the new run and left as they are.
Frame time of the fights, script only, browser slowed four times, 844x390: about 6 ms in the middle, 11 to 14 at the 95th frame of a hundred. A cut's brush cost 7 to 12 ms at its first use, now about 1; a plucked note cost up to 31 ms the first time it was played, now made on the walk. Not checked: a real phone.
For the places worker: c9 was painted again for the faces only (story_cast.py, then c9.py). 

READY 4755a5d second look, after a harsh outside reading: the sword changes hands at the waist, two children in the dark of the coat, long hair that falls instead of standing up, the brute's open hand in his big lift, a plainer burnt gate, one trunk for the old tree. Sheets: style-2, style-4, style-5, sheet-shizu, sheet-brute, sheet-places. All five tests pass, merged with the lead branch. media/kaze is 58.0 MB (58.7 at the start). Not checked: a real phone. Paint chapters one at a time (c5.py, c9.py): they share painted.json; run giants.py -p last.
READY 6e162d5 the story pictures (style-4-story.webp): each night is one great black shape on a plain sky with small people, no paper outlines, no cartoon flames; close shots reframed. All five tests pass. media/kaze is smaller than at the start.
READY 05e6e38 the first master, the brute and the bandit in torn cloth with real hands; the second master stalks. test.mjs and test-craft.mjs pass; the three site tests passed on the step before.
READY 75acf84 the new run, ten great shapes behind the road, the long lens in standoffs. All five test files pass.

# KAZE, art notes

Idea: one great shape a scene. A thing far bigger than anybody on the road, cut by the edge of the picture, in two flat tones with one light, gone to bare paper before it comes down to the height of a man.
Movement: he ran upright with his hands folded. Now he lopes low, one hand on the scabbard, or with the blade trailing. The stops, starts and turns that join onto the run were painted again with it.
Places: ten great shapes (`tools/kaze-paint/giants.py`): grove, wall of rock, stair of fields, old tree, first gate, mountain of gates, blue mountain, notch, rampart, keep. They replace the pale far ranges and the middle tiles that stood in the same place.
Staging: in a standoff the lens stays far back, two small people under one shape, and comes in only with the blade. In a fight the page still clears, but the shape and the sun stay as clean silhouettes. The first master's duel has its sun.
Cost: all of `media/kaze` is smaller than before. No new code of weight, one or two extra pictures drawn a frame in place of the tiles taken out.
Outside the folders I own, all of it this game's own baking tools: `src/tools/kaze-anim` and `src/tools/kaze-paint`.
After any `c<n>.py -p`, run `giants.py -p` again: the first clears its chapter's files.
Rules, timing, controls, words and saves are untouched.
Next: the first master's trousers and free hand, the second master's walk, last blows and story pictures.
