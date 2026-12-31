# Saved Wednesday 30 December, 23:05 IST
Every lane as one patch against the commit named here (`git apply --3way --whitespace=nowarn`). What is live is not listed.

| Patch | Base | Last commit | State |
|---|---|---|---|
| fight-joined | 1c16e90 | a241d20 | the street fight joined with the new traffic and the four liveries. Start here. Two checks still fail in it, see below |
| fight | 7d41e42 | a2f20dc | the street fight alone, all of its own tests pass |
| small | 1c16e90 | 2822054 | four liveries and the steady start line |
| rider | 54b1eed | eb7c8b4 | four riders sit right, tyres on the road. Three sport bikes not yet seen in the game itself |
| vektor | 54b1eed | 4a98610 | pose, hollow, grips. Suit and helmet are to be drawn anew |
| light | 05203c0 | 1ec9a00 | reflections, untested |
| radio | f3c50f0 | 0212dd3 | the engine of `sturm`, not wired |

What failed in fight-joined at 23:01:
- `brawl`: in Tokyo the rider is alone for 16.3 s. The street traffic is different now, so the race plays out differently.
- `figures-fall`: one of the falls starts with the hips 0.222 m from where they were (limit 0.2).
Both limits stay. The cause is looked for at 05:30.

What stopped the liveries at 23:02 (both to be mended first, minutes each):
- `white`: in `render/portrait.js` `pow(1. - max(0., dot(n, V)), 4.)` needs `pow(max(0., 1. - max(0., dot(n, V))), 4.)`, else white flecks on a real card. The shader text changes, so the Windows check runs again.
- `type`: the signs ザ ゾ 瓦 鬼 are not in the served font. `node tools/type.mjs`.
