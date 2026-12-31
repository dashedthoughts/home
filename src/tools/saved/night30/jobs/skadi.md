SKADI V8, what is left for tonight (written 31 Dec, 07:20 IST; branch wt/z-skadi at 74ccb27, joined by the lead)

Done: form, smoked tail lamps, head lamps with a line of points, dark fins, white rim band, livery KAMAITACHI, patch behind the side window under liveries.

Left, in order
1. Livery, small: the 33 on the bonnet runs over the red blade on that side (liveries.js, ART.kamaitachi). Move the number or end the blade before it.
2. Livery on the others: seen on yoru, wedge, vespera, tenrai, aliseo, ryusei, diva only. vespera, ryusei and diva were not looked at again after the last edit. Not seen on sturm, vektor and the other bikes. The 33 is not to be seen on wedge from the front, and half hidden on tenrai.
3. Form, not reached: low corners behind BRR +34 mm and BFA +54 mm; 95 percent of points within 10 mm; the splitter has no step; mirrors a little too large.
4. Same fault on other cars? The shader takes paint with |x| < .62, z -.36 to .80, y < .92 for the inside when a livery is on. vespera and tenrai have paint points there (list: node box.mjs <src>). Skin that lies outside gets PAINT + .0012, as in skadi-cover.js and skadi-side.js. Only skadi was looked at close.
5. No picture in full daylight in the game: dawn is its lightest hour. Daylight was judged in the studio only.

Tools (all under $S/night/skadi-t): cam/cam.cjs with wrap= for game pictures (load 280 s is too short when the machine is full, use 500), st/studio.cjs for daylight, box.mjs, cars1.mjs, side.py. Photographs in $S/night/skadi-ref, never into the repo.
