# The last check: every game works, every game is sharp (25 December, closes 09:10 IST for fixes)

The owner: "Resolution on all the games: check whether the games are working as they should. Redline is the hero game. Then check the website for other bugs."

**Sharp** means: the canvas has as many points as the screen shows, or as near as a strong card can carry.
- Read for each size: canvas `width` x `height`, its size on the page, `devicePixelRatio`, the quality step in use, and whether it is stretched (the two ratios must agree within 1%).
- Sizes: 1280x720 @1, 1707x932 @1.5 (the owner's laptop), 1920x1080 @1, 2560x1440 @1, 844x390 @3 and 390x844 @3 (iPhone).
- Judge at 100%, never from a reduced picture: letters, thin lines, faces, the edge of the hero, the far distance. Look also after a resize, after turning the phone, and after coming back from pause.
- In a menu, a title and an end screen too, not only in play.

**Works** means: opens without an error, says what to do, can be started with keys, mouse and touch, can be played for a full round, won and lost, paused, resumed, restarted, left, and opened again. Sound can be switched off. Settings stay. Nothing gets stuck.

**Report**: one short list, worst first: what, where, how to make it happen, and the commit that fixes it, or why not fixed. Only what you saw yourself. If all is well, say so plainly.
**Fixes**: small and safe, with a test where one can hold it. Never weaken a test. Leave `render/marques`, `cabins` and helmets to the laptop.
