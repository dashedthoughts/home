# The plan for the whole site (23 Dec): speed, full screen, phone

Made by six planners and two independent reviewers from photographs and timings of every screen; details, evidence and corrections per item are in PLAN-ITEMS.md, the owner's phone faults in PHONE.md.
70 changes: 27 kept as written, 40 kept with corrections, 3 wait for the owner's own numbers. Work starts 16:00 India time. Order from the owner: phone, performance, Redline, KAZE.

## The rules everybody builds to (decided once, so the parts agree)
- Phone upright = max-width 760 and portrait. Phone on its side = max-height 500 and landscape. Never both.
- Edges: --sl --sr --st --sb = max(14px, env(safe-area-inset-*)). viewport-fit=cover goes live only when every screen uses them.
- Full screen: Alt+Enter and a button; the whole page (documentElement) goes full screen. Hidden where Safari on iPhone cannot; there the tip is Add to Home Screen.
- While playing only Pause is on screen. Sound, Full screen and Back to the arcade sit in one row on the title and in pause, the same in every game.
- One place for messages on a phone, one message at a time: upright under the top block, sideways top centre. One hint about turning the phone, same words everywhere.
- One size factor for menus and dials on big screens, at most 1.75; nothing changes at 1440x810.
- The screen stays awake during a drive or a fight (wakeLock). Coming back from a call: paused.
- Sizes to check, always: 393x660, 375x553, 667x331, 740x340, 852x340, 1440x810, 1536x730, 1536x960 (the owner's full screen, probably), 2560x1440. One look each in Outrun mood, with the keyboard, with less motion, and at 820x1180.

## Step 0. Foundations (one person, short)
The standing photograph test (fails on overlaps, cut-offs, content under the dock or notch, targets under 44 px, text under 12 px, squashed pictures, sideways scroll) and the loading budget check (P1-load-12). Edge names, phone conditions, shared game frame (GameHost). The one-frame black flash on resize (S3-arcade-3). Night Shift's rules into chill.css.

## Step 1. Phone round, published by itself (six lanes, no shared files)
A Pages: car runs by default with a pause button and a fallback for Low Power Mode, first screen fits (S1-pages-3), sideways bar and hero (6), photos (4, phone half). Also P1-load-2.
B Case files: the work comes first on a phone (5), viewer with next, previous, swipe and a way out (7).
C Redline, one person: menu with a clear window for the car (S2-redline-1), one place for messages (4), driving upright (2) and sideways (3), tilt steering (5).
D ITO and MACHI controls clear of notch and home bar (S3-arcade-6, 7).
E KAZE and Kumite sideways menus (4, 6, 7), KAZE's Begin moved off the dark boat.
F Night Shift, Chhat, arcade hall (5, 8, 10).
Beside it, touching none of those files: P1-load-5 and keeping old files after a release; Redline P2-redline-5 and 6 (one needless full-size picture; sharpness in Low Power Mode); Chhat P3-games-6 and 7.
Then the owner's look on the iPhone.

## Step 2. Speed (the big gains)
1. Redline menu: map drawings worked out at build time (P1-load-1 with its four corrections, then the parking bays of P1-load-3). Tap to menu on a slowed phone about 1.8 to 3.0 s down to 0.8 s, laptop about 0.8 s down to 0.3 s, measured in a prototype.
2. Redline memory: merged tiles and smaller sign sheets on phones (P2-redline-3 limited, 4).
3. One shared sharpness governor that also climbs back (P3-games-4): KAZE, Kumite, MACHI and ITO go soft and stay soft today.
4. Openings: ITO (P1-load-8, P3-games-11), MACHI (P3-games-9), Night Shift without the whole game on a phone (P3-games-5), menu still that shows YOUR car. Every game shows its own cabinet picture at once while it gets ready.
5. Later in engine.js, one person at a time: P2-redline-2, 10, 11, 8 (mirror), 12. P2-redline-7 and 9 only with the owner's numbers.

Budgets, phone slowed 4 times on 4 Mbit: home picture 0.6 s; case file 1.0 s; hall 0.9 s; Redline menu 1.6 s; Night Shift words 0.9 s; KAZE 2.0, Kumite 1.0, MACHI 2.0, ITO 1.5 s; no single freeze over 200 ms after the first picture. Laptop: half of that.

## Step 3. Full screen
Case files use the whole screen, slides big (S1-pages-1). Home and System scale up instead of sitting in a column (2), photographs whole and wide (4), fuller lower half (8). Games: full-screen button, menus and dials that grow with the screen (S3-arcade-1, 2; S2-redline-6, 7), the big map and small sheets (S2-redline-10, 11).

## Step 4. Redline and KAZE
Cars (rv/CARS.md) together with P2-redline-2, then NFS (rv/NFS.md), then engine leftovers S2-redline-8, 9, 12. KAZE: no painting of the next finishing stroke during play (P3-games-1), smooth camera turns and hits (3), more drawings a second in the run (2), lighter phone download (8). Present faces and wind stay.

## Not worth doing (measured)
Trimming three.js (14 KB), squeezing shaders (13 KB), splitting off Suzuka (19 KB), a service worker, an H.265 film, a sharper home film (weight).
