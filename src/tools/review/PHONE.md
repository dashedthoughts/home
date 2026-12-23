# Phone round (queued by the owner on 23 Dec, starts 16:00 India time, FIRST in the queue)

Owner: "Major issues on phone layout with and without playing. On home screen by default the car should be running okay."
"Make it clean on phone too. Overall all the pages. Check aspect ratios and such. Desktop is largely okay I think."
So: every page, upright and on its side; do not disturb the desktop layouts. Their phone: an iPhone, Safari, 393 wide, the browser bar floating at the bottom.

## Seen and photographed (393x660, 375x553, 740x340)
REDLINE menu (styles/play.css, game/Shell.jsx)
- The music slit lies over the REDLINE title and the story line; on 375x553 over the car names too.
- 375x553: the title runs off the top, and Back to arcade / Portfolio lie over it. On its side: Drive, More, Tune, Arcade are cut off at the bottom.
- The menu fills the whole screen and hides the car you are choosing. The car needs a clear window of its own, framed for it (camera too).
- Paint swatches are squashed to ovals (36 px circles in a row too narrow for 12): keep them round, let the row scroll or wrap.
- "Arcade" in the bottom row and "Back to arcade" at the top do the same thing: one is enough.
- The page behind the car is blurry at phone resolution (TENRAI close-up in the owner's picture).
REDLINE driving
- The speed and rev dial is drawn on top of the car, upright. It needs a place of its own.
- The music slit lies over the small map upright, and over the Brake button and half the car on its side.
- The lesson card, the "YouTube is not answering" note and "Stop for ..." all land on each other and on the car. One message at a time, one place.
- Upright the car is small in the middle with a dead lower third: check camera height and field of view for tall screens.
- Safe areas (notch, home bar) and Safari's floating bar: use dvh and env(safe-area-inset-*); nothing to press under the bar.
HOME (components/Drive.jsx)
- The car must run BY DEFAULT, with nobody pressing anything: drop the "motion is off" gate as a blocker; offer a small pause button instead.
- iPhone Low Power Mode refuses to start any video: then fall back to a moving picture that is not a video (animated WebP/AVIF cut from the same film, or stills on a canvas).
- Likely bug: the "first touch starts it" fallback listens for pointerdown, which iPhones do not count as a touch that may start video. Use touchend/click.

## Still to sweep (not looked at yet in this round)
Home sections, every case file, memes, photos, system, resume links, arcade hall, Night Shift, KAZE, Kumite, Chhat, Machi and the other cabinets: menu, playing, paused, results. Also Redline's map, races, garage stop, photo, pause, results.
Look for: things on top of each other, cut off or off screen, squashed pictures, sideways scrolling, text under 12 px, targets under 44 px, content behind the notch or browser bar.

## How to check
Script: photograph each screen at 393x660, 375x553, 430x780, 740x340 and 852x393, list overlaps, cut-offs, squashed images and sideways scroll. Done when the list is empty and the pictures look right, and desktop pictures at 1440x810 are unchanged.
Not possible here: a real iPhone. Say so, and ask the owner for one look at the end.
