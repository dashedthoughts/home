# The figures the cars drive on

Every car in REDLINE does what the table says, within 5 percent. `test/figures.test.mjs` drives each one and compares. This sheet is the only place where the real cars are described, by class, with a link for each published figure.

How to read it: **published** figures have a link. *Worked out* means no measured figure was found for that exact car, so it follows from its power, weight and tyres, or from a near relative. Nothing here was taken from memory without being marked.

**The cars are an arcade class, each after its real one.** On 24 December the owner asked for stronger, level cars; on 25 December for variety. So nobody is more than 20 percent off the best at anything, the two hypercars are ahead of the grand tourer in launch, pull and top speed, and whatever a car gains it pays for elsewhere. The table is what they do in the game, and the test holds them to it. The entries below are where each car's character comes from (layout, weight, engine, gears) and what the real ones do.

| | 0-100 | 100-200 | 400 m | top | 100-0 | g at 100 |
|---|---|---|---|---|---|---|
| VANTA GT | 2.7 s | 3.65 s | 9.6 s | 390 km/h | 21.5 m | 1.67 |
| YORU 90 | 2.4 s | 3.15 s | 9.1 s | 365 km/h | 21.5 m | 1.62 |
| VESPERA 12 | 2.75 s | 3.7 s | 9.6 s | 385 km/h | 22.5 m | 1.6 |
| TENRAI HX | 2.3 s | 3.1 s | 9 s | 415 km/h | 20 m | 1.76 |
| RYUSEI TT | 2.7 s | 3.5 s | 9.6 s | 375 km/h | 21 m | 1.77 |
| SKADI V8 | 2.45 s | 3.1 s | 9.1 s | 425 km/h | 20.5 m | 1.66 |
| ALISEO V6 | 2.4 s | 3.35 s | 9.2 s | 395 km/h | 19.5 m | 1.8 |
| STURM V8 | 2.4 s | 3.2 s | 9.1 s | 405 km/h | 20.5 m | 1.75 |
| COLOSSE W16 | 2.45 s | 3.05 s | 9.05 s | 415 km/h | 22 m | 1.62 |
| FALCE V4 | 2.35 s | 3.25 s | 9.1 s | 356 km/h | 21.5 m | 1.85 |
| VELENO V4 | 2.3 s | 3.15 s | 9 s | 362 km/h | 22.5 m | 1.9 |
| DIVA 4 | 2.5 s | 3.45 s | 9.35 s | 368 km/h | 22 m | 1.78 |
| VEKTOR | 2.4 s | 3.1 s | 9.1 s | 378 km/h | 23 m | 1.66 |
| KURENAI | 2.3 s | 3.4 s | 9.2 s | 360 km/h | 23 m | 1.68 |

## Real: the second set of figures
The owner, 30 December: a switch for real stats. Balanced (the table above) stays the default. Real is `src/game/real.js`, held within 5 percent by `test/real.test.mjs`. Records are kept apart. In a race the others drive on their own real figures; a street fight stays in one class; the police are scaled with you.

| | PS | kg | 0-100 | top | 100-0 | g at 100 | published | ours |
|---|---|---|---|---|---|---|---|---|
| VANTA GT | 680 | 1,790 | 3.6 s | 325 km/h | 32.7 m | 1.04 | power, 0-100, top, braking | g, 100-200 in 7.0 s |
| YORU 90 | 780 | 1,370 | 3.6 s | 270 km/h | 35 m | 1.15 | power, weight | the rest: worked out, as below |
| VESPERA 12 | 390 | 1,630 | 5.5 s | 290 km/h | 39 m | 0.87 | all of it, 100-200 in 12.7 s | |
| TENRAI HX | 963 | 1,585 | 2.9 s | 350 km/h | 32.7 m | 1.16 | all but the weight on the road | the stop is 136 ft from 70 mph, brought to 100 km/h |
| RYUSEI TT | 456 | 1,300 | 4.4 s | 285 km/h | 35 m | 1.02 | power of a street build | the rest: worked out |
| SKADI V8 | 1,140 | 1,435 | 2.8 s | 440 km/h | 30.5 m | 1.3 | power, weight, 0-100, braking | top is the claimed 439 to 442 read in search results, g at 100 is under the published 1.6, which is with the air pressing down. 100-200 comes out at 3.7 s, the maker says 5.0 |
| ALISEO V6 | 830 | 1,630 | 2.9 s | 330 km/h | 30 m | 1.2 | power, 0-100, 0-200, top | g, and 100-0 from the published 200-0 in 107 m |
| STURM V8 | 887 | 1,674 | 2.6 s | 345 km/h | 31 m | 1.2 | power, weight, 0-100, 100-200 in 4.6 s, top; the stop from the published 60 mph to 0 in 29 m | g |
| COLOSSE W16 | 1,500 | 1,995 | 2.4 s | 420 km/h | 31.3 m | 1.2 | power, 0-100, 100-200 in 3.7 s, top, braking | g; the weight is the one most often given, see below |
| FALCE V4 | 220 | 202 | 3.3 s | 305 km/h | 38 m | 1.3 | power, weight, top | the rest: worked out |
| VELENO V4 | 221 | 203 | 3.0 s | 300 km/h | 38 m | 1.32 | power, weight without fuel | the rest: worked out |
| DIVA 4 | 204 | 206 | 3.3 s | 298 km/h | 39 m | 1.25 | top, weight dry | the rest: worked out. One magazine measured 3.8 s |
| VEKTOR | 204 | 265 | 2.6 s | 200 km/h | 39 m | 1.15 | an electric bike of today: 2.5 s, held to 200 | the rest: ours, there is no real one |
| KURENAI | 203 | 170 | 2.9 s | 243 km/h | 40 m | 1.05 | power, weight, top of the drawn one | the rest: ours, there is no real one |

The 3.6 s of the grand tourer is the maker's: https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/aston-martin/db12/1generation/328723 . Every other link stands under its machine below.

## VANTA GT: a present day front mid engined V8 grand tourer
- Published: 680 PS class, 800 Nm at 2,750 rpm, rear drive, 8 speeds (4.71, 3.14, 2.11, 1.67, 1.28, 1.00, 0.84, 0.67, final 3.08), tyres 275/35 R21 and 325/30 R21, 100-0 in 32.7 m, 325 km/h: https://www.auto-motor-und-sport.de/test/aston-martin-db12/technische-daten/
- Worked out: 0-100 from the claimed 0-60 mph of 3.5 to 3.6 s; 100-200, quarter mile and sideways g from power, weight and tyre.

## YORU 90: a nineties Japanese turbo coupe in professional drift trim
- Published: a professional series car of 1995 weighs 3,020 lb, 51/49, 1,017 hp at the wheels, 5 speed sequential: https://dsportmag.com/the-cars/features/rad-dans-1017-whp-toyota-supra/2/
- Published: a milder one makes about 700 PS at the wheels, which is the one we follow (780 PS at the engine): https://www.speedhunters.com/?p=231685
- Published: steering kits turn the front wheels 60 to 70 degrees: https://news.formulad.com/2019/fd-news/10-car-mods-used-for-professional-drifting/
- Published: the road car, 0-60 mph 4.6 s, quarter mile 13.1 s, held to 155 mph: https://autos.yahoo.com/1993-toyota-supra-turbo-takes-154600457.html
- Worked out: all of its times, braking, g and gear speeds. Drift cars are not timed this way. They run short gears, so 270 km/h is the end of fifth.

## VESPERA 12: a 1984 Italian flat twelve
- Published: 390 PS, 490 Nm, 1,506 kg dry and 1,630 to 1,708 kg on the road, 0-100 in 5.3 to 5.8 s, 290 km/h: https://en.wikipedia.org/wiki/Ferrari_Testarossa and https://rossoautomobili.com/blogs/ferrari-models/1984-ferrari-testarossa/
- Published, read in a search result only because the page does not take automated readers: 100-200 in 12.7 s, 0.87 g, 100-0 in 36 to 48 m depending on the test (we use 39): https://fastestlaps.com/models/ferrari-testarossa
- From memory, not checked against a page: gear ratios 3.139, 2.014, 1.526, 1.167, 0.875. The speeds in gears follow from them.

## TENRAI HX: a 2013 Italian V12 hybrid
- Published: 963 PS, 0-100 under 3.0 s, 0-200 under 7.0 s, 0-300 in 15 s, over 350 km/h, 7 speeds, rear drive: https://www.supercars.net/blog/ferrari-laferrari/
- Published, tests read in search results: quarter mile 9.7 to 9.8 s at 150 mph, 70-0 mph in 136 ft, 1.16 g, 360 kg of downforce at 200 km/h: https://fastestlaps.com/models/ferrari-laferrari and https://www.topspeed.com
- Worked out: weight on the road 1,585 kg from the dry figure; speeds in gears.

## RYUSEI TT: a nineties twin turbo rotary coupe, tuner trim
- Published: the car as built, 240 PS, 294 Nm, 5 speeds (3.48, 2.02, 1.39, 1.00, 0.72, final 4.10), wheelbase 2,425 mm: https://www.auto-motor-und-sport.de/test/mazda-rx-7-1992/technische-daten/
- Published: a street build of 450 hp: https://www.speedhunters.com/?p=3971
- Worked out: all times, top speed, braking and g for the tuned car.

## SKADI V8: a Swedish twin turbo V8 of 2011 to 2018
- Published by its maker: 1,140 PS at 7,100, 1,200 Nm at 4,100, 1,330 kg dry, 1,435 kg on the road, 44/56, 7 speeds, 0-100 in 2.8 s, 0-200 in 7.8 s, 100-0 in 30.5 m, 1.6 g, 300 kg of downforce at 250 km/h, drag 0.33 to 0.37 on 1.873 m2, tyres 265/35-19 and 345/30-20, wheelbase 2,662 mm: https://www.koenigsegg.com/technical-specifications-agera-r
- How we read it: 1.6 g is with the air pressing down, so ours pulls the more the faster it goes: 1.66 at 100 km/h and 2.30 at 250, on arcade tyres.
- 0-300 is claimed in 14.5 s. Ours takes 10.6, on 94 percent of its engine and 0.87 m² of air.
- Shape, published on the same page: 4,293 long, 1,996 wide, 1,120 high, overhangs 885 and 752 mm. Ours: 4,305, 2,006 and 1,131, wheelbase and tyres exact. The rest was read off photographs with solved cameras: bonnet within 12 mm on average, flank mostly within 10, the two lowest corners behind (34 and 54 mm off) not reached.

## FALCE V4: the winged Italian superbike with the narrow V4, 2021 on
- The owner asked for "an Aprilia F4". There is no such model (the F4 is a four of MV Agusta); it was read as Aprilia's V4 superbike, the RSV4 and RSV4 Factory in the shape of 2021. It stands where TSUBAME stood and keeps that one's id (`bike`), so old saves and records open it. It carries no name and no badge.
- Published: length 2,055 mm, wheelbase 1,435.8, bars 735 wide, seat 845, steering head 24.5 degrees, trail 103.8, fork 43, tyres 120/70 and 200/55 on 17 inch, discs 330 and 220, tank 17.9 l, 202 kg ready to ride and 177 dry, 1,099 cc, a V4 of 65 degrees, 81 by 53.3 mm, 13.6 to 1, 217 hp at 13,000, 125 Nm at 10,500: https://www.motoboom.ro/downloads/Aprilia_RSV4_1100_Factory_data_sheet_EN.pdf and https://motorcyclespecs.co.za/model/aprilia/aprilia-rsv-4-1100-21.html and https://cyclenews.com/2021/05/article/2021-aprilia-rsv4rsv4-factory-review and https://www.moto.it/news/aprilia-rsv4-factory-ecco-la-versione-2021.html
- Published in one database only: 305 km/h (motorcyclespecs, above).
- From the sheet of the generation before (2019 and 2020), not confirmed for 2021: gears 2.600, 2.063, 1.700, 1.476, 1.307, 1.222, primary 73 to 44, chain 16 and 41 teeth: https://apriliaindia.com/images/rsv4/RSV4_Factory_tech_spec_EN.pdf
- Worked out: every time, the braking, the g and the speeds in gears of the table (arcade class). The 226 PS on its papers stand to the real 217 as VELENO's 228 stand to 218. Its character against the other bikes: the strongest pull in the middle, the shortest stop, less nervous in a turn than VELENO.
- The sound. The firing at 0, 180, 425 and 605 degrees (each bank fires half a turn apart, the second bank a whole turn and 65 degrees after the first) follows from the 65 degrees between the banks and crank pins 180 degrees apart; that the engine fires so, in the order 1 3 2 4, and that it is held at 13,600 were read only in search results, and the firing in a text about the older 999 cc. VELENO fires at 0, 90, 290 and 380, so it gallops once in two turns; this one goes two and two, with nearly nothing at one beat a turn.
- Measured on our own loops and model (`test/motor.test.mjs`): the once a turn note lies more than 12 dB under the loudest (VELENO's more than 6 dB above that), the notes at 1.5 and 2.5 lead; in thirds of an octave the two bikes lie 7 to 9 dB apart at rest, at half, at three quarters and at the top.
- Not found: its idle speed (1,400 is ours), 0-100 and 0-200, the length of its pipes, how long its change of gear takes. No free recording of it was measured: how strong each order is was worked out from the firing.
- The shape is measured from five press pictures (side, front, rear and two at an angle), shown at https://www.asphaltandrubber.com/?p=199959 and https://mcnews.com.au/?p=333695 . Where each camera stood was worked out from 294 points with the published measures held fixed; half of the points then agree within 2.0 mm. Height over the screen 1,170 and width over the mirrors 836 were read there; published heights disagree (1,090 to 1,165).
- From the saddle: yoke, caps, lock, clocks, bars, levers, pot and mirrors stand where those pictures and photographs of the cockpit show them (stem 902 mm up at the yoke, caps 204 apart, ends of the bars 722 apart, clocks 176 by 104 with their glass). The picture on the clocks is our own drawing in the order of the real one: revs up the left side and along the top, speed in the middle, gear in a slanted red box. Sizes of small parts (nuts, switches) were judged by eye from the photographs, within a few millimetres at best.
- Checked by comparing 293 of those points with ours: from the side 1.8 mm off on average, from the front 1.7, from the rear 3.0. Four are more than 14 mm off: the front end of the hollow for the knee (23, blended softly there, so that no edge is left to measure), the rear tip of the light flash on the belly (20), the low front corner of the seat cover (14) and the outer edge of the wing in the picture from behind (15; the front view puts it where ours is).
- By eye, not measured: the flutes in the lamps, the insides of caliper and swingarm, hoses, bolts, the hanger of the second seat, the underside. Its colours are black and red in the manner of the top version; the lettering and the drawings on its flanks are left out.

## VELENO V4: a present day Italian V4 superbike
- Published: wheelbase 1,469 mm, seat 850 mm: https://www.ducati.com/us/en/bikes/panigale/panigale-v4-2024
- Published: 218 hp at 13,500, 120.6 Nm at 11,000, 191 kg ready to ride without fuel: https://www.ducati.com/gb/en/bikes/panigale/panigale-v4-2027
- Worked out: every time, braking and g in the table (arcade class), the speeds in gears, and the firing at 0, 90, 290 and 380 degrees that the voice is made of.
- The shape is measured from the generation of 2020 to 2024 (Panigale V4, press drawing in the 2022 brochure, side and front, true to scale, read as lines): https://ducatipolska.pl/plik/930f4af52e245c1261045f730760096b.pdf . Length 2,105, wheelbase 1,469, height 1,170, width 805 over the mirrors and 734 at the bars, seat 850, rake 24.5 degrees, trail 100, tyres 120/70 and 200/60 on 17 inch (radius 300 and 336), front discs 330, rear disc 245, chain 16 and 41 teeth: also https://www.motorcycle.com (2022 first look and specification).
- Checked against that drawing: 118 points in side view and 43 in front view, all within 15 mm. The rear tyre is drawn 10 mm smaller there than its size and the stated length say; the stated numbers were followed. It carries no badge.
- The sound. Published: crank pins 70 degrees apart in a 90 degree V, firing at 0, 90, 290 and 380 degrees: front, rear, front, rear: https://blog.motorcycle.com/manufacturer/ducati/ducati-desmosedici-stradale-v-4-engine-revealed.html . At most 14,500 revs, 15,000 in sixth: https://manualshive.com/en/manual/ducati/panigale-v4/2537727?page=315 (ours: 14,000).
- Published: the road bike of 2022 has a wet clutch, and an assistant that changes up and down: https://www.motorcyclespecs.co.za/model/ducati/ducati_panigale_v4_22.html . The dry clutch that rattles at rest belongs to its racing versions (https://www.motorbiscuit.com/ducati-motorcycles-still-come-dry-clutches , read only as a search result), so ours does not rattle.
- Not found: its idle speed (1,450 is ours), how it blips on the way down, the length of its pipes, how long its change of gear takes. No free recording of it was measured: how strong each order is was worked out from the firing and our own estimates.

## DIVA 4: the Italian inline four with four pipes, 2013 to 2018
- The owner asked for the MV Agusta F4. It is read as the F4 RR in the body of 2010 on, as sold from 2013 to 2018. It stands where KOLBEN 12 stood, which has left; an old save with that one opens this one, and the old laps are not counted as its own. It carries no name, no badge and no lettering.
- Published, in the maker's own sheet: 998 cc, 79 by 50.9 mm, 13.4 to 1, 201 hp (147.7 kW) at 13,600, 111 Nm at 9,600, primary 48 to 82 teeth, gears 14/37, 16/33, 18/31, 20/30, 22/29, 21/25, chain 15 and 41 teeth, a wet clutch, a shifter that works up and down, 298 km/h, length 2,115 mm, wheelbase 1,430, width 750, seat 830, clearance 115, trail 100.4, fork 43, travel 120 and 120, discs 320 and 210, tyres 120/70 and 200/55 on 17 inch, tank 17 l, 190 kg dry: https://cdn.abicart.com/shop/8037/art22/98731322-9ac2fc-_f4_rr_en.pdf
- The same sizes elsewhere: https://bikez.com/motorcycles/mv_agusta_f4_rr_2013.php (297.5 km/h) and https://www.ultimatespecs.com/motorcycles-specs/mv-agusta/mv-agusta-f4-rr-2015 . The makers of tables disagree on the revs of the strongest power: 13,400 in https://www.motorcycle.com/specs/mv-agusta/sport/2013/f4/rr/detail.html .
- Published by one magazine, about the RR Corsa Corta: the limiter at 13,700 revs, 300 to 303 km/h against it in sixth, 114 Nm at 9,200 (the sheet says 111 at 9,600), and 0-100 in 3.8 s as they measured it: https://www.carmag.co.za/driving-impressions-blog/mv-agusta-f4-rr-corsa-corta/ . With the teeth above and a rear tyre of 326 mm, 13,700 revs in sixth come to 303 km/h, so the two agree.
- Measured by a magazine at the rear wheel: 172.4 hp at 13,500: https://www.motorcycle.com/manufacturer/2013-mv-agusta-f4-rr-review-street-ride-91602.html
- Read only in a search result, page not opened: 0-60 mph in 2.9 s and a quarter mile of 10.1 s for the RR of 2012.
- Not found: its weight ready to ride (211 kg on its papers here is ours: 190 dry, 17 l of petrol and 8 kg for oil, water and battery, by estimate), 100-200, its braking distance, its height.
- Worked out: every time, the braking, the g, the top speed and the speeds in gears of the table (arcade class). The 210 PS on its papers stand to the real 201 hp as the other two superbikes' stand to theirs. The gears keep the order of the real box, a long first and five close behind it, but ours are stretched to the arcade top speed: first to second is 1.48 here and 1.28 in the real one.
- Its character against the other bikes: the least pull at low and middle revs, the strongest pull of its own at nine tenths of the red line, the highest top speed of the three with pipes, the lowest g of those three, and a front wheel that comes up more easily when it is pushed (`pop`). It is not the quickest from a standstill.
- The sound. Published is only what stands above. That an inline four with a flat crank pushes once every half turn (0, 180, 360, 540 degrees) is general knowledge; no page we opened says so for this engine. Red line 13,500 is ours, just under the published limiter. Idle 1,200 is ours: 1,150 to 1,250 was read only in search results about earlier models.
- Measured on our own model (`test/motor.test.mjs`): at 5,000, 7,000, 9,800 and 13,000 revs the notes of two or four a turn lead, and every note between them (half, one, one and a half, two and a half, three, three and a half) lies more than 10 dB lower; the notes of 1.5 and 2.5 lie at least 9 dB lower than FALCE's, the once a turn note at least 9 dB lower than VELENO's. It is as loud as the others, behind it and in the saddle.
- Ours, not found anywhere: the pipe pitches (they are chosen short and bright, 450, 1,150 and 2,600 Hz), a flap that opens between 8,600 and 10,400 revs, how long a change takes, the clunk into first and second. No free recording was found and none was measured, and nobody has yet listened to it beside the real one.
- The shape is measured from a drawing of the 2010 body and press pictures of 2013 to 2016 (side from both sides, front, rear and parts of them), shown at https://www.totalmotorcycle.com/photos/2010models/2010-MVAgusta-F4.htm , https://www.totalmotorcycle.com/motorcycles/2013models/2013-MV-Agusta-F4RR.htm , https://www.auto123.com/en/multimedia/2013-mv-augusta-f4-rr-pictures/37225/ and https://www.bikewale.com/news/mv-agusta-f4-picture-gallery/ , with the published wheelbase, length and tyres held fixed. 318 points were read (223 in side view, 56 in front, 39 in rear). Points seen in several pictures agree within 4.4 mm in the middle, 21.6 at most. Widths on the belly, the rear arm, the shield of the pipes and the engine covers were judged by likeness; nothing was seen from below or exactly from above. The pictures were used for measuring only.
- From the saddle: the stem follows from the published trail and the measured rake (about 23.5 degrees). The caps, bar ends, lever balls, pots, damper, clocks, mirrors and the edge of the screen stand where the measured sheet of the pictures has them: caps 210 mm apart, stem 927 up at the yoke, clocks 185 wide with their frame, glass of the mirrors 178 by 96. Those points were read with a spread of 2 to 20 mm (the bars worst: the steering was turned a little in some pictures). The arch and the flat faces of the yoke, the ring of holes on the stem nut, the switches and the lock were judged by eye from photographs of the cockpit.
- Not as the real one: the picture on the clocks is our own drawing in the order of the real one (scale of revs to 15 along the upper edge, speed on the right, gear on the left, three lines below), and those three lines show the nitrous, the tyres and the lean. The lock stands about 20 mm lower than it was judged to be, so that it does not cover the clocks. The gloves and sleeves are those of every rider here.

## VEKTOR and KURENAI: two electric bikes of our own
Both began as a wish for two famous film bikes. Those designs belong to their films. VEKTOR now follows the proportions of the first closely, because that is what was asked for: a likeness, with no name, emblem or lettering of the film. KURENAI now does the same with the second, for the same reason: its proportions and panels, and none of the film's stickers, badges or lettering.
- Published, for what electric bikes really do: 1,200 Nm, 0-100 in 2.5 s, held to 200 km/h, wheelbase 1,607 mm: https://www.vergemotorcycles.com/gl_en/ts-ultra/
- Published: 1,490 mm between the axles, 177 km/h: https://livewire.com/en-ch/livewire-one-electric-motorcycle ; 850 Nm, 0-100 in 3.0 s, 1,538 mm: https://www.motorcycledb.com/DC100_2026/69877
- Worked out: everything else. VEKTOR stands 1.80 m between the axles and is 2.59 m long (next lines), KURENAI 2.194 m and 2.947 m (last lines). One gear each: a steady shove up to a base speed (121 and 104 km/h), then steady power.
- The sound of both is ours, made of tones in motor/hum.js and taken from no film. Two real things stand behind it: an inverter can switch in step with the motor, so that its tone climbs with the speed instead of standing still and shrill (https://saemobilus.sae.org/papers/new-inverter-switching-control-method-enhance-sound-quality-electric-vehicles-2026-01-0437), and two motors that are not quite in step beat.
- VEKTOR's outline is measured, after the light cycle of the 2010 film as built for the road. Published: 8.5 ft long (2,591 mm), 23.25 in wide (591 mm), 474 lb: https://collider.com/tron-legacy-light-cycle-replica/ ; the seat 28.5 in high (724 mm): https://rmsothebys.com/auctions/ac15/lots/r176-2011-custom-electric-motorcycle/ . The first page gives the 28.5 in as the whole height, but in the pictures only the pad is that high; the hood stands at about 0.82 m.
- Read from a side picture scaled to the published length, not published: 1,802 mm between the axles, tyres 760 mm high (that of a 225/70 R17.5), the ring of light 630 mm across, the hole through the wheel 380 mm. Widths come from two three quarter pictures and are less sure (about 1 to 2 cm). There was no straight front or rear picture to check against. The lights, seams, colours and the display are drawn by us; no emblem or lettering is taken over. What it does on the road (the table) is ours: the built one is far slower.
- KURENAI's outline is measured, after the red motorcycle of the 1988 film Akira. Published for it: 2,947 mm long, 831 mm wide, 1,171 mm high, 2,194 mm between the axles, seat at 340 mm, 200 hp, 154 kg dry, 243 km/h: https://www.motoplanete.us/special--fiction/212/AKIRA---moto-de-Kaneda-2019/contact.html . It is a drawn machine: other sheets may say otherwise.
- Read from photographs of a sixth scale model of it (https://collectiondx.com/toy_review/project_bm_kanedas_bike and https://tamashiiweb.com/item/13522), the cameras worked out from the pictures and fitted to that sheet: everything else. Tyres 712 mm high and 205 mm wide in front, 794 and 226 at the back, covers 502 mm wide, tail lamps 154 mm apart. No page gives rake, trail or tyre sizes, and with the front wheel held in the cowl none can be seen: they are not claimed. What it does on the road (the table) is ours.

## ALISEO V6: an open Italian V6 hybrid of 2022
- Published: 830 PS at 8,000, 740 Nm, 1,540 kg dry, 8 speeds, 0-100 in 2.9 s, 0-200 in 7.6 s, 330 km/h, 200-0 in 107 m, 360 kg of downforce at 250 km/h with the track pack: https://openers.jp/en/car/car_news/m6Jdf and https://www.autotijd.be
- Worked out: speeds in gears, 100-200 as 4.7 s, quarter mile 10.3 s, 100-0 in 31 m, 1.15 g.

## STURM V8: an open German V8 hybrid of 2013
- Published: 887 PS and 1,280 Nm from a V8 of 608 PS at 8,700 and two motors of 156 PS (rear) and 129 PS (front), 1,634 to 1,720 kg on the road, 0-100 in 2.6 s (measured 2.5), 0-200 in 7.2 s (7.0), 0-300 in 19.9 s (19.1), 345 km/h (measured 352), quarter mile 9.8 s, 60 mph to standstill in 29 m, 7 speeds: https://en.wikipedia.org/wiki/Porsche_918_Spyder
- Published, read in a search result: 1,674 kg on the road: https://www.auto-data.net/en/porsche-918-spyder-4.6-v8-887hp-hybrid-pdk-21380. The 2.6 s, 7.2 s and 19.9 s belong to the light package; the plain car is given 2.8 s, 7.9 s and 23 s: https://www.topspeed.com/cars/porsche/2014-porsche-918-spyder-ar100648/pictures.html and https://www.cars.com/articles/porsche-reveals-an-itsy-bit-of-news-on-918-spyder-plus-photos-1420663068188
- For the Real figures: 887 PS, 1,674 kg, 2.6 s, 345 km/h, 7.2 s to 200, 9.8 s, 100-0 worked out as 31 m from the 29 m at 97 km/h.
- Not found: a measured sideways g (worked out: 1.3 to 1.4 from its tyres), the gear ratios.
- Ours is driven by its back wheels alone; the real one has a motor in front as well. Four driven wheels made it quicker than the class allows.

## COLOSSE W16: a French sixteen cylinder of 2016
- Published, read in search results: 1,500 PS from 8.0 litres and four turbos, 7 speeds, four driven wheels, 0-100 in 2.4 s, 0-200 in 6.1 s, 0-300 in 13.1 s, 420 km/h, 100-0 in 31.3 to 31.4 m: https://www.auto-data.net/en/bugatti-chiron-8.0-w16-1500hp-awd-dsg-23587 and https://autotijd.be/en/specs/bugatti/chiron/w16-1500-hp-awd-3586
- Other pages give 2.5 s, 6.5 s and 13.6 s: https://en.wikipedia.org/wiki/Bugatti_Chiron
- Not sure: the weight. We use 1,995 kg; the pages above also say 2,043 and 2,070 kg. Not found: a measured sideways g (1.2 is worked out from its tyres), the red line (6,700 is ours), the firing order (an even one is ours), the gear ratios.
- Ours is driven by its back wheels alone; the real one drives all four.

## The four police cars: shape and size
Real names stand only here. The bodies are drawn by our own code from numbers read off the sheets below; no drawing or photograph is in the repository, and nothing on the cars names a maker or a real force. Each was laid over its drawing (grid of 100 mm) and corrected until outline, glass, arches and lamps lay within about 25 mm, judged by eye on the overlay. How they drive is ours: a game's police, not the makers' figures. `node test/cops.test.mjs` holds length, width and wheelbase.

- **patrol**: Toyota Crown Athlete S210 as a highway patrol car. Published: 4,895 x 1,800 x 1,450 mm, wheelbase 2,850, track 1,545 front and rear: https://toyota.jp/ucar/catalog/brand-TOYOTA/car-CROWN/201212/10080821/. Side from the maker's nearly square press photograph: https://global.toyota/en/detail/92353. Livery and lamps from photographs of the patrol car: https://kuruma-news.jp/post/563752, https://bestcarweb.jp/news/1656, https://www.atpress.ne.jp/news/304597. No true drawing of front and rear was found: those two are read off photographs and are the least certain of all.
- **swift**: Nissan GT-R R35 of 2017 as given to a highway patrol. 1,895 mm wide, 1,372 high, wheelbase 2,780, and 4,690 long by https://en.wikipedia.org/wiki/Nissan_GT-R; we built to 4,710, the home market figure: https://carview.yahoo.co.jp/article/detail/3266d62716be7d95f84708c57cea676e6aab888d/?page=6. Four views: https://www.the-blueprints.com/modules/vectordrawings/preview-wm/nissan_gt-r_r35_2016.jpg. Livery, bar and lamps: https://car.watch.impress.co.jp/docs/news/1127873.html.
- **heavy**: Toyota Land Cruiser 250 (diesel) as given to a prefecture's mountain unit in 2026. 4,925 x 1,980 mm, 1,925 high on 18 inch wheels, wheelbase 2,850: https://toyota.jp/pages/contents/landcruiser250/001_p_001/pdf/landcruiser250_spec_202612.pdf. Four views: https://www.the-blueprints.com/vectordrawing/26049/toyota_land_cruiser_250_first_edition/. Livery, bar, rack and spotlights from photographs of the patrol car: https://trafficnews.jp/post/677669. It took the place of a North American saloon with a push bumper: no force in Japan drives one.
- **elite**: Lexus LC 500, which has served as a highway patrol car since 2020; ours is black and unmarked. 4,770 x 1,920 x 1,345 mm, wheelbase 2,870: https://car.watch.impress.co.jp/img/car/docs/1057/781/html/06.jpg.html and https://www.carsensor.net/catalog/lexus/lexus_lc/F001/M007G005/. Four views: https://www.the-blueprints.com/vectordrawing/13591/lexus_lc_500/. The patrol car: https://kuruma-news.jp/post/306869. It took the place of a North American coupe.

Known to be off: the swift's head lamp is 60 to 100 mm too narrow on its inner side where it runs back over the wing, and its overall length comes to 4,740 with the lip; the patrol car's tail ends up to 50 mm short of the photograph, which is taken with perspective; the heavy one is about 30 mm too wide between shoulder and belt, and its mirrors stand 40 mm too high. The elite is 15 mm long because of its plate.

## New cars being measured: shape and size
Real names stand only here. The points are in `together/match/<id>.json`; the photographs they come from are not in the repository.

- **colosse**: Bugatti Chiron, 2016 on, the first version without later aero parts. 4,544 x 2,038 x 1,212 mm, wheelbase 2,711: https://en.wikipedia.org/wiki/Bugatti_Chiron and https://autotijd.be/en/dimensions/bugatti/chiron-2016-2024. Track 1,749 and 1,661, one source only: https://autotijd.be/en/dimensions/bugatti/chiron/w16-1500-hp-awd-3586. Tyres 285/30 R20 and 355/25 R21: https://www.autocar.co.uk/node/68621. All read in search results, the pages were not opened. One source counts the width with mirrors; the photographs say without. Photographs: two cars in a dealer's catalogue, https://www.tomhartleyjnr.com/?p=99959 (light blue and black, 2017) and https://www.tomhartleyjnr.com/?p=87888 (dark, for the straight front and the high view).
- **kaminari**: Nissan Skyline GT-R V-Spec, R34 (BNR34), 1999 to 2002. 4,600 x 1,785 x 1,360 mm, wheelbase 2,665: https://www.goo-net-exchange.com/catalog/NISSAN__SKYLINE/1505321 and https://autozine.org/Archive/Nissan/old/Skyline_GTR.html. Track 1,480 and 1,490, tyres 245/40 ZR18, from the maker's page on the last special version, which gives the width as 1,780: https://www.nissan-global.com/EN/HERITAGE/306_skyline_gt-r_m-spec_nur.html. Wheels 9 inches wide: https://www.j-pn.co.uk/jdm-auto-data-listing/Nissan-Skyline-GT-R-(GF-BNR34)/998/. All read in search results, the pages were not opened. Photographs: one car of 1999 all round, https://www.importavehicle.com/vehicles/1466/1999-nissan-skyline-gtr-v-spec, for all measured points; details of a second, white one from the catalogue of rmsothebys.com, lot r108.
- **tetsu**: Nissan GT-R, R35, as built from 2016 on (model year 2017). 4,710 x 1,895 x 1,370 mm, wheelbase 2,780, tyres 255/40ZRF20 and 285/35ZRF20: https://usa.nissannews.com/en-US/releases/release-62f81e97d93647be82016192f6a37fd4-us-2017-nissan-gt-r-press-kit and https://global.nissannews.com/en/releases/160401-01-e, both read in search results, the pages were not opened. Track 62.6 and 63.0 in (1,590 and 1,600 mm) from the same press kit. Photographs: one black car of 2017 all round, https://www.exoticcartrader.com/listing/2017-nissan-gt-r-261068956, for all points of the standard car. The wide arches: Liberty Walk LB-Works Type 1.5 on two cars, a black and a turquoise one, https://bulletproofautomotive.com/product/liberty-walk-lb-works-type-1-5-widebody-kit-for-r35-nissan-gt-r/; no sizes are published there, all of them are worked out from the pictures. For comparison another maker gives 50 mm more in front and 75 mm behind for its own flares: https://www.greddy.com/products/17020635.

## The cars on the road: shape and size
Real names stand only here. Drawn by our own code (`src/src/game/render/road/`) from numbers read off the sheets below; no drawing or photograph is in the repository, and nothing on the cars names a maker or a firm. `src/src/game/road.js` gives the rules the same sizes, and `node test/road.test.mjs` holds length, width, height, wheelbase and tyres to within two in a hundred.

- **cab**: Toyota JPN Taxi. 4,400 x 1,695 x 1,750 mm, wheelbase 2,750: https://global.toyota/jp/jpntaxi/specs and the specification sheet on toyota.jp. Side and face from the maker's page pictures; the widths of front and rear helped by a sheet of the concept car: https://www.the-blueprints.com/vectordrawing/15608/.
- **box**: Toyota Hiace, long, standard body and roof. 4,695 x 1,695 x 1,980 mm, wheelbase 2,570: https://carview.yahoo.co.jp and the specification sheet on toyota.jp. Four views of a wider body, brought to this one's sizes: https://www.the-blueprints.com/vectordrawing/3997/.
- **hybrid**: Toyota Prius, third generation. 4,480 x 1,745 x 1,490 mm, wheelbase 2,700: https://toyota.jp/pages/contents/prius/003_p_007/pdf/spec/prius_spec_201504.pdf and https://car.motor-fan.jp/catalog/TOYOTA/10101040/10073420. The face is that of 2009, which its drawing gives as 4,460 long: https://www.the-blueprints.com/vectordrawing/20025/.
- **saloon**: Toyota Camry WS, XV70. 4,910 x 1,840 x 1,445 mm, wheelbase 2,825: https://toyota.jp/ucar/catalog/brand-TOYOTA/car-CAMRY/202008/10130681/ and https://221616.com/catalog/toyota/camry/201707_202312/10130681/. Four views: https://www.the-blueprints.com/vectordrawing/14842/.

- **lounge**: Toyota Alphard G, third generation. 4,915 x 1,850 x 1,880 mm, wheelbase 3,000: https://toyota.jp/ucar/catalog/brand-TOYOTA/car-ALPHARD/201501/10095406/ and https://221616.com/catalog/toyota/alphard/201501_202306/10095406/. Four views, the side brought to these sizes: https://www.the-blueprints.com/vectordrawing/13524/. The tyre, 235/50 R18, is that of the dearer grades.
- **compact**: Toyota Vitz, third generation. 3,885 x 1,695 x 1,500 mm, wheelbase 2,510: https://221616.com/catalog/toyota/vitz/201012_202003/10067121/ and, for all but the length, https://toyota.jp/pages/contents/vitz/003_p_017/pdf/spec/vitz_spec_201805.pdf. Four views: https://www.the-blueprints.com/vectordrawing/26143/.
- **kei**: Suzuki Every Wagon, standard roof. 3,395 x 1,475 x 1,815 mm, wheelbase 2,430, tyres 165/60 R14: https://221616.com/catalog/suzuki/everywagon/201502_299912/10142702/. The drawing gives the same: https://www.the-blueprints.com/vectordrawing/12153/.
- **roadster**: Mazda Roadster ND, cloth roof up. 3,915 x 1,735 x 1,235 mm, wheelbase 2,310, tyres 195/50 R16: https://car.motor-fan.jp/catalog/MAZDA/10251020/10163912 and https://221616.com/catalog/mazda/roadster/201505_299912/10155870/. Four views: https://www.the-blueprints.com/vectordrawing/12147/.
- **tray**: Suzuki Carry (DA16T). 3,395 x 1,475 x 1,765 mm, wheelbase 1,905, tyres 145R12: https://www.suzuki.co.jp/suzuki_digital_library/pdf/1_auto/carry/107.pdf. Four views: https://www.the-blueprints.com/vectordrawing/27005/.
- **lorry**: Mitsubishi Fuso Canter with a cold box. Published: wheelbase 3,400 and front overhang 1,140 (https://www.fuso.com.au/siteassets/media/documents/spec-sheets/canter/canter-615-wide-cab-s.pdf), cab 1,995 wide (https://www.fuso-trucks.com/wp-content/uploads/sites/2/2023/02/TD_Canter_2022_EN_220909.pdf). The box is read off the drawing at the scale of that wheelbase, not published: 6.47 m long in all, 3.38 high, 2.2 wide: https://www.the-blueprints.com/vectordrawing/31043/.
- **bus**: a city bus of the Isuzu Erga kind, the short one. 10.43 m long, 2.485 wide, 3.04 high, wheelbase 5.30, all read off the drawing at its own scale: https://www.the-blueprints.com/vectordrawing/27618/. No maker's page with the same figures was found; the round ones (10.5, 2.5, 3.2, 5.3) are at https://en.wikipedia.org/wiki/Isuzu_LT.

Their plates stand off the bumpers and count in the length, up to 34 mm. The mirrors of the bus reach past its nose and count too, 0.14 m in all.

## How they drive
The last two columns of the table are ours, not published. The test holds them to what is believable: 0.70 to 0.95 of the engine, 0.5 to 1.2 m² of air for a car. VESPERA 12 and YORU 90 push the most air: one is two metres wide with open flanks, the other wears a drift car's wings.

The same hands on the level cars of 24 December (81cd25f) and on these: what a car can do has changed, how hard it is to hold has not. `node tools/review/traces.mjs 81cd25f`, and `--laps` for a lap of every car on every map. `test/handling.test.mjs` holds the limits.

| before (81cd25f) / now | full lock at 108 km/h | lift in a bend, degrees | brake in a bend, degrees | slalom, degrees | gas at 50, 70, 100%, degrees | drift held, degrees |
|---|---|---|---|---|---|---|
| VANTA GT | 1.69 g, 0.17 s / 1.64 g, 0.17 s | 1 / 1 | 2 / 2 | 1 / 1 | 4 11 13 / 4 12 12 | 23 / 24 |
| YORU 90 | 1.70 g, 0.17 s / 1.64 g, 0.17 s | 4 / 4 | 31 / 36 | 1 / 1 | 10 31 60 / 11 34 59 | 41 / 41 |
| VESPERA 12 | 1.58 g, 0.19 s / 1.55 g, 0.19 s | 5 / 6 | 3 / 3 | 2 / 2 | 2 4 13 / 2 5 13 | 23 / 23 |
| TENRAI HX | 1.70 g, 0.17 s / 1.74 g, 0.17 s | 1 / 1 | 2 / 3 | 1 / 1 | 4 7 7 / 4 7 7 | 22 / 23 |
| RYUSEI TT | 1.71 g, 0.16 s / 1.74 g, 0.16 s | 2 / 2 | 1 / 1 | 1 / 1 | 1 4 17 / 1 5 18 | 21 / 23 |
| SKADI V8 | 1.69 g, 0.17 s / 1.61 g, 0.17 s | 2 / 2 | 2 / 2 | 1 / 1 | 1 4 11 / 1 5 13 | 23 / 22 |
| ALISEO V6 | 1.74 g, 0.17 s / 1.79 g, 0.17 s | 1 / 1 | 2 / 3 | 0 / 0 | 1 5 10 / 1 5 10 | 23 / 25 |
