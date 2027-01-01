# The riders of the machines of light

One body for a man and one for a woman, six drawings of light, as text in modules, and two helmets worked out in code. All of it is only fetched with the machine they belong to.

- **Licence of the body:** both bodies start from "Human Base Meshes" v1.2.0 by Blender Studio, licence CC0 1.0 (public domain). Suit, drawings of light, helmets and maps are our own work on top of it.
- `you.js`: the man for the road, the full drawing, his maps. `you-near.js`: the man up close, for the garage. `six.js`: the woman for the road, the other drawings. `woman-near.js`: the woman up close.
- Made by `tools/suit/pack.py`, read by `read.js`. `who.js`: who wears what. `lid.js`: which helmets there are. `helmet-edge.js` (BLADE): its glass and light are in `cloth.js`. `shell.js` (VISOR), plates in layers: what one sees of it is in `shell-light.js`. `cloth.js`: the cloth in the light of the game. `press.js`: where he gives way to the machine.
- `patrol.js`: what an officer wears in the cut scene of an arrest (`../officer.js`), in two sizes, and its maps. Jacket, breeches and boots are cloth that fell on the man's body above in a simulation, the rest is built on top, all of it our own. Made by `tools/suit/officer/make.sh`, read and lit by `worn.js`. It is fetched when somebody is after you, not before; until then, and if it does not come, the officer is the plainer one worked out in `../officer.js`.
