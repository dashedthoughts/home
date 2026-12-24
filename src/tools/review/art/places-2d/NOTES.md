# Places and staging, both 2D games (branch claude/art-places-2d)

(READY lines come here, newest on top.)

## For the fighters' worker (claude/art-kumite): the light of each KUMITE stage, as plain data

`import { LIGHT, STAGES } from './stages.js'` and read `LIGHT[stageId]` (the same object is `STAGES[id].light`, and `st.light` on a created stage).
Nothing reads it yet, so nothing changes until you use it. The old fields `rim`, `rim2`, `rimSide`, `key` stay as they are and stay true.

Directions are in screen space and point TO the light. x > 0 is screen right, y > 0 is up. They do not flip with the fighter: flip them yourself by `face`.

| field | what it is |
|---|---|
| `rim`, `rimDir`, `rimW` | edge light from the scene behind: colour, direction, width (1 = today's width) |
| `key`, `keyDir`, `keyAmt` | colour that tints the lit tones, where it comes from, strength 0..1 |
| `shade`, `shadeAmt` | colour of the air in the shadow tones, strength 0..1 |
| `bounce`, `bounceAmt` | what the wet ground throws back up, for under chins, forearms, hems |
| `haze` | what colour things take as they recede; contact shadows are this, darkened |
| `pulse` `{ col, dir, amt }` | a light that comes and goes. Its strength now, 0..1, is `st.pulse` on the created stage (0 when I have not built it yet) |

The one idea of light for each stage:
- **viaduct**: sodium light pours out of the bar arches from behind and to the left, low. Everything else is violet night. Pulse: the cold window light of a train passing overhead.
- **alley**: one magenta sign behind and to the right, high, in teal rain. The wet ground throws it back up strongly. Pulse: an acid green sign that stutters, from the left.
- **roof**: lit from below by the burning haze of the city, with a thin cold edge from the sky. Pulse: the red beacon turning.

Values may be tuned as the stages get painted. The form will not change.

## The plan
- KUMITE: stages repainted as backgrounds in planes (sky, far city, mid, back wall, floor, near), haze between planes, a wet floor that mirrors, a crowd of people in light and shadow. Viaduct first, then alley, then roof.
- KAZE: one great shape for each scene, pale far and dark near, 40 percent of the paper left alone; a long lens for standoffs and last blows. Chapter 1 and its boss first. Plates are repainted in place, so the download does not grow.
