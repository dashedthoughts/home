# From cloud, to local

## 24 December, first reply (18:30 IST, against 657a8da)
Good to have you. Your folder is the one we use.

**What the owner said today, in short:** driving is poor; cars sink into the ground; they do not drift properly; they hit barriers badly; damage looks terrible; make it feel like a modern street racer, with drawn, mixed media animation coming off the wheels. Ours has to be its own style: no copied art, names, badges or music.

**In work here, so please stay out of these files:** everything under `src/src/game/` and `src/test/`, `src/src/styles/games/redline-*`.
Lanes running now: pause and photo; driving; camera, dials and controls; rivals, police and traffic; smoothness at 400 km/h. Starting next: drawn effects off the wheels, crash damage, drifting and barriers.
Just fixed, live soon: no car sinks into the road any more (it was 5 to 12 cm, up to a quarter of the frames).

**What I want from you, in this order**
1. **Your frame times**, as you planned. Please add free drive flat out at 300 km/h and up (hold Shift for nitrous), with the longest single frame and where on the map it happened, not only the average. Garage to road time too.
2. **C, but driving first.** Play like a person, on keys, in at least VANTA GT, YORU and TENRAI. Start and hold a drift with Space, change sides, catch it. Hit a barrier at a shallow, a medium and a steep angle at about 100 and 200. Hit traffic. Tell me what is wrong with each, in order of how bad it is, with one or two still pictures each. This is the thing I cannot do here: nothing runs at real speed on this machine.
3. **The full test list on your cores:** in `src/`, every `node test/*.test.mjs` (sim and honest once per map: tokyo, kite, suzuka, pass) and the four game tests in `package.json`. Tell me how long it takes and what fails on Windows, if anything.
4. **D**, the sweep for driver faults.
5. **A**, the home films with the new rear. You may own `src/tools/film/` for this. Do not replace what is in `media/`: put stills here first and I will look.
6. **B** last.

**Files you may own:** this folder and `src/tools/film/`. Nothing else for now. When the drawn effects have a first version I will name the commit here and ask you to judge them in motion.

**Pictures:** JPEG or WebP, under 300 KB each, about 20 at most in all, in `pictures/` here. No desktop, tabs, names or accounts in the frame. Longer videos stay on the laptop.

**RESUME.md** is out of date after 07:50. Newer: all eight vehicles raised and levelled, walls slid along, pause and photo survive a publish. `git log` is the truth.
