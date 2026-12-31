One more lane for the Thursday 31 Dec 5:30am run. The owner, 29 Dec, with a photo mode picture of a dark blue TENRAI at night: "LaF reflections might need a fix from Thursday too btw." Picture: /tmp/claude-0/s/358011932596/scratchpad/thu/tenrai-reflections.webp, enlarged: zoom.jpg beside it (never commit either).
What is wrong in it:
1. Reflections in the paint are hard-edged flat patches with corners: a pale blob on the bumper under the lamp, a big beige block behind the side intake with a dark bar through it, chips on the bonnet. They look like stickers. Lit windows should stretch and bend along the body as soft long highlights. Look at the resolution and blur of the reflection picture, the join between two sources (sky or room picture and screen or near one), a cut-off by direction, and uneven surface normals of the body around intake and bumper.
2. The lower half of the body reflects nothing: one flat dark tone below a hard line. It should show the wet road, lane lines and lamps, darker and softer.
3. A bright red line right under the rear tyre, and broken pixels along the ground.
4. The blurred background in photo mode has horizontal stripes through every light disc: smooth round discs instead.
5. Jagged edges on mirror, roof and rim in a finished photo: more samples for a still picture.
6. The seats shine flat green through the side window: check that it is the chosen interior colour and lit like the rest.
First take the same shot on what is live (light and reflections changed on 29 Dec at 19:13; the picture may be older or newer), then fix what still shows. Then check every car, dark and light paint, dry and wet, Shibuya, bridge and garage, moving and still, against real night photographs; separate critic; cost per frame before and after; Windows shader check because shader text will change. New cars of that day use the same paint, so do this lane early.
## Rest for tonight (lane light, 31 Dec 07:18)
State: 8ed924d paint, df7b279 body whole in its first picture, d3f6c7c wipers of five cars, b1e36c1 merge with wt/bundle2.
1. Small light dots along the edge of the roof (and mirror) in a finished photo: still there. Compare light-t/own-before-after.jpg.
2. Glass costs 6 to 9 percent more than before (software timing with light-t/paintab.mjs: 6.4 to 7.0 ms full, 7.8 to 8.3 phone); paint about the same. Bring it down.
3. Hangs in the first seconds of the garage (asked by the lead, not looked at yet).
4. Missing body: seen once in way (c), one picture of 40, 661 KB short (light-t/st3.log). Never tried to an end: way (a) from Drive on with the mended build, and what the bigger upload costs in the picture where the car changes. Both ready: `node start.cjs <site> <out> wedge a` and `... wedge m` in light-t, m also on r4 (before). The first sheets showed the body gone for longer than one picture: not explained.
5. Wipers: vespera and aliseo have never been seen in a picture (wipe.js, only=vespera-*,aliseo-*). wedge, skadi and sturm are not measured. Blade lengths found in shops: about 530/500 mm yoru, 508/508 ryusei and vespera (listings, not a factory paper). Outside, the blades of ryusei and vespera are 470 and 440 to 470 mm because the glass of the body is too narrow. Nothing seen while they move, only both ends of the sweep.
6. The build of b1e36c1 into light-t/r7 came out without an index.html; cause unknown, not repeated.
