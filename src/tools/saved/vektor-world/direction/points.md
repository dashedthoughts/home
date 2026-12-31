# The switch in points of light

The owner, Thursday 11:00: look at the entry of a friend's site, "the particle effects, and how it comes up. You can maybe have such particle effects for when the user toggles onto the other screen". This page replaces the change in `script.md` 1 and `screens.md` where they differ. The two seconds, the sounds and the hit at 2.0 stay.

## What makes that entry good (studied, not copied)
1. The points *settle*: first a scatter, then you see it is a road. The eye does the work.
2. Every point has its own clock, and comes in on an arc, never in a straight line.
3. They keep breathing a little after they have settled.
4. They are small and hard. None is allowed to become a blob in front of the lens.
5. Light grows out of one place until it fills the picture, and only then the new room is there.
His pictures (a road of stars, a small door) stay his.

## Ours
**The car you have chosen breaks into light, and the same light comes back as VEKTOR and his rider.** Nothing is faded in. Whoever owns the red car sees *red* points become ice.

| T, s | What happens |
|---|---|
| 0 | Press. Knob slides, click. |
| 0.06 to 0.55 | A front runs along the car from nose to tail. Where it has passed, the body is points, in the car's own paint; its lamps leave as the brightest ones. The city goes out row by row, as planned. |
| 0.3 to 1.5 | The points lift 0.9 m, come at you and open round the lens, like flying into snow (none drawn nearer than 0.35 m), and turn from the paint to your light on the way. The lens sinks from 105 to 45 cm meanwhile: you go *through* it. |
| 0.75 to 1.5 | The same light lays the floor: the net, from the middle outwards, each line first a row of points. |
| 1.18 to 1.3 | First thing to be recognised: **the lines on his suit.** A man made of eleven lines, in the air. |
| 1.35 to 1.6 | his body and helmet |
| 1.5 to 1.85 | the machine, rear to front |
| 1.72, 1.86 | rear ring, front ring; the ring on the floor closes at 1.96 |
| 2.0 | All of it is solid in one picture: lamps on, the hit, the song, 20 ms of buzz. |
| 2.0 to 2.7 | The points that were left over sink to the floor and go out. A few stay in the air, slow, 40 of them. |

**Way back,** 1.2 s: he breaks from the helmet down, the stream runs the other way round, the car stands there. **Changing the colour:** 1,500 points run along the lines from rear to front, 240 ms.

**The same language in the whole world,** because one idea is worth more than ten:
- START: the row of riders builds out of points, RED first.
- A hard hit: you break into points, not cubes, that fly on in your direction, stream back and are you again (1.8 s, as planned).
- **The way out: in the last 0.4 s of the white the points of light turn into the rain of Tokyo.** They keep their places, lose their colour, grow into strokes, and fall.

## How it is made
- `field/points.js` (B): one `THREE.Points`, one draw. Laptop 40,000 points, LOW 14,000. All motion in the vertex shader; nothing per frame on the processor.
- Attributes: `aA` (place on the car), `aB` (place on the machine or rider), `aT` (leaves, arrives), `aS` (three random numbers), `aC` (paint, glows or not). Uniforms: `uT`, `uColour`, two control points of the stream.
- Path: Bezier A, 0.8·A+(-1.7, 3.0, 0.75)±0.45, a ring round the lens (-2.9, 6.6, 1.25) of radius 1.2 to 3.8, B; x across, y ahead, z up, metres. `u = (uT-leave)/(arrive-leave)`, eased in and out.
- Pairing: both lists sorted by time (first to leave, first to arrive), so the stream has a head and a tail and does not cross itself.
- Points on a skin: by triangle area, lines seven times as dense. Taken from the drawn geometry (`position`, `index`, `aS`), worked out in slices of 4 ms while the lobby is idle, again when another car is chosen.
- Brightness very uneven (log-normal, spread 1.05): a few sparks, much dust. In flight each is a stroke as long as 1/70 s. Size 1.4 to 3.2 px at the lens's scale, never over 6; gone nearer than 0.5 m. Colour after grading between 1.0 and 1.9 so that bloom takes it. On the floor the mirror plane shows them; on LOW a second, turned copy at a fifth.
- The car itself disappears behind the front by a `discard` on its length, with a hot edge 6 cm wide; the machine appears at 2.0, not before.
- Reduced effects: no flight. Black for 0.3 s, then the room.

**Right when:** at T 1.3 a stranger says "a rider"; no frame over 20 ms on the laptop, 33 on the phone; press again in the middle and it turns round where it is; the car can be any of the twelve.

A motion study in numbers: `../concept/film.py`; its film is the picture to hold it against.
