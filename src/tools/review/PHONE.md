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

## On its side, and tilt to steer (owner, 23 Dec: "Allow phone to work in landscape and gyro use too.")
Landscape: every page and every game must work fully with the phone on its side, not only survive it.
- template.html's viewport has no viewport-fit=cover, so env(safe-area-inset-*) is always 0: add it, then keep controls clear of the notch and the home bar on both sides.
- iPhone sideways in Safari leaves only about 330 to 390 px of height: menus in two columns, Drive always in view, nothing cut off.
- Turning the phone mid-drive must not restart, lose the race or leave the picture stretched: resize, reframe the camera, let go of held buttons.
- Do not force an orientation (iPhone Safari has no orientation lock): offer "better on its side" once in Redline, easy to dismiss.
Tilt (none exists yet; touch steering is Touch in game/Shell.jsx and writes input().axis, -1 to 1; tilt should feed the same axis):
- Redline first: a Steering choice, Thumb or Tilt, in the menu and in pause, remembered. Thumb stays the default. With Tilt the left thumb zone goes, brake/drift/nitro stay.
- iPhone asks permission: DeviceOrientationEvent.requestPermission() must be called straight from a tap (the choice itself, or Drive after a reload) and only on https. Refused or no sensor: say so in one line and go back to Thumb. Never ask on page load.
- Work out the roll from gravity against the screen's own angle (screen.orientation.angle, window.orientation as fallback), so upright, left side and right side all steer the right way; take the grip at the start of the drive as straight ahead, with a "Set straight" button in pause.
- Small dead zone, about 25 to 30 degrees for full lock, a gentle curve, light smoothing under 50 ms so it does not feel laggy; sensitivity in Tune. Same steering limits as the thumb, no added help.
- Pause and going out of the page zero the axis; the lesson card's words change to match ("Tilt the phone to steer").
- Then see where else tilt really helps (Machi/ITO riding, looking around in the photo stop); not in KAZE or Kumite unless it plays better.
- Test here by sending made-up deviceorientation/devicemotion events at every screen angle, with permission granted, refused and missing. How it FEELS can only be judged on the owner's phone: ask.

## Still to sweep (not looked at yet in this round)
Home sections, every case file, memes, photos, system, resume links, arcade hall, Night Shift, KAZE, Kumite, Chhat, Machi and the other cabinets: menu, playing, paused, results. Also Redline's map, races, garage stop, photo, pause, results.
Look for: things on top of each other, cut off or off screen, squashed pictures, sideways scrolling, text under 12 px, targets under 44 px, content behind the notch or browser bar.

## How to check
Script: photograph each screen at 393x660, 375x553, 430x780, 740x340 and 852x393, list overlaps, cut-offs, squashed images and sideways scroll. Done when the list is empty and the pictures look right, and desktop pictures at 1440x810 are unchanged.
Not possible here: a real iPhone. Say so, and ask the owner for one look at the end.
