# Tonight, 31 December, 18:00: the laptop's man in race leathers goes in

**Start from** what is live by then (bfad742 or later: her, the glowing lines, only the lit face drawn), not from the branch wt/z-rider, whose last commit 93eb611 is not needed. Files on the dev branch since 24264cc: `src/tools/blender/out/rider-near.glb` (6,172 points, 9,822 triangles) and `rider-far.glb` (1,300 points, 1,820). Copies: `night/rider-out/man/`. Take newer ones if the laptop has pushed any; read the top of `src/tools/review/together/from-local.md` first.
Read off the files: 25 bones in our order (the two hands last, 23 and 24), slots PAINT, STRIPE, CLOTH, RUBBER, no picture, no UVs, black neck up to y 1.614, no head under the helmet.

**How he goes in, the way she did (tools/her.mjs, render/her.js):**
1. `tools/her.mjs` becomes one tool for both bodies. For him the slots go to SLOT.PAINT, STRIPE, CLOTH, RUBBER as they are named: PAINT and STRIPE are the machine's two colours, so every paint and livery dresses him by itself. Her numbers (neck, seat fill) must not apply to him.
2. Do not trust the weights at the boots before looking: hers were bound to ankle and shin, so the toes hung down. `boot()` in the tool binds them anew by where they are; check whether his need it (`rtool/hk2.mjs`).
3. `render/her.js` becomes a small table: his body and hers, each with its own file, helmet size and place. His helmet stays at size 1 first; look at the neck, then decide.
4. `buildMan` in afoot.js stays: the police use it (patrol, word on the back) and it is what is drawn until the new body is here.
5. In vehicles.js the switch `her` in bikeOf, manOf, made, shapes and createVehicle becomes a name: '' (buildMan), 'man', 'woman'. It is part of the cache keys beside `lid`.

**To decide first, by the lead:** he is the default, so he is needed in every first ride on a bike. As numbers he is about 145 KB for near and 32 KB for far, before the server packs it. Proposal: fetch him with the chunk of the bike and not with the first page, draw buildMan until he is there. Rivals only ever need the far one: put near and far into two files.

**Measure and look, in this order:**
- `rtool/hertouch.mjs`: air under the seat, hands, balls of the feet, how deep each part is in the machine, four bikes, eight postures. The man of today has at most 14 mm of air and 36 mm of thigh in the cushion. `sink` in `fitOf` (saddle.js) and the trunk of KURENAI are the two screws; she needed 16 mm, and 24 and 26 mm.
- `rtool/bodyh.cjs`: clay, also `foot:run|fly@t|slide@t|up@t:view` and `hit:punch|kick:fight:bike`.
- `rtool/garageH.cjs` with `garH.js` (him, then her, swapped live) and `rideH.cjs` with `r8.js` (waiting, from behind, tuck, both leans). Her suit: roughness .36 is satin on the road, but in the garage it still shines like something wet; try .5 and look at both places. One number, in the `cloth` line of createVehicle.
- Tests: her, touch, ride, bikes, figures-fight, figures-fall, foot, liveries, entrance, startline, names. The limits of touch.test.mjs are his: if the new body breaks one, change the body and not the limit. For the fall: a copy of figures-fall with `rider` set, counting whose body is on foot, as done for her (274 of 274).

**After him, if time is left:** the three helmets that are to be unlocked (own designs, bold, high contrast, no number, no real rider's graphics) as entries in HELMETS (custom.js) with a lock.

**The glowing lines go on him too** (render/lines.js): the owner likes them. `lined(man, SLOT.LINE, near)` finds the suit by looking at it from outside and takes the bones from the cloth, so it works on any body with our bones: put his new body through `glowing()` in vehicles.js as buildMan and buildHer are, nothing else. The police go without. Look at the hump on his back and the plates on shoulder and elbow in clay first: the line lies on top of them.
- Tidy: the lead now draws only the lit face; the two edge points per row in lines.js are unused and can go.
- Budget: ride.test.mjs allows him 14,000 triangles on the road: the rider with his helmet and the lines, without the machine. Before the lines he had 13,663, of which the helmet is about 5,850 and the body about 7,800. The new body has 9,822, so with this helmet he comes to about 15,700 before the lines. Settle this BEFORE anything else: either the laptop makes a middle one of about 7,500, or the lead decides on the limit. She is above it already (about 17,000, no test asks for her).
- The width of his shoulders is measured without slot 14.

**Known and still open:** a merge can be clean and still break: world.js has its own `coming()`. Garage picture runs die now and then when the machine is full (load near 50, memory free); start them again before looking for a fault.
