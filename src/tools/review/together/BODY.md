# The rider's body in numbers

Rider: 1.78 m, 70 kg, lean and trained, one piece leather suit, boots, helmet. Metres in the model, millimetres here.
Written 30 Dec 2026, 21:00 IST, for the body in code (`render/afoot.js`) and for the Blender body.

## Where the numbers come from
- **[A]** = measured. ANSUR II, men, public file (4,082 men): https://tools.openlab.psu.edu/publicData/ANSUR_II_MALE_Public.csv . I averaged the 79 leanest waists among the 158 men between 1.755 and 1.805 m and 66 and 75 kg. Their mean: 1.778 m, 69.9 kg, waist 785 round, age 23. A worldwide check is not in it: these are soldiers.
- **[A+]** = worked out from [A]: round and depth are measured, width is that of a slightly squared ellipse with that circumference. Where only the round is measured, the ratio of width to depth is by eye.
- **[E]** = by eye or common knowledge, no source checked. Treat as +/- 5 %.
- Build check: a 2026 Hungarian study of three road racers gives about 1.78 m and 73.9 kg (seen only in a search summary, not opened): https://ojs.lib.unideb.hu/SJSC/article/download/16903/14795/44983

## Heights, barefoot (boots add 22 [E])
| Point | Height | Source |
|---|---|---|
| Top of the head | 1778 | A |
| Ear (tragion) | 1647 | A |
| Chin | about 1548 | E |
| Bone at the back of the neck (C7) | 1532 | A |
| Top of the shoulder (acromion) | 1452 | A |
| Notch between the collar bones | 1450 | A |
| Armpit | 1349 | A |
| Chest at the nipples | 1312 | A |
| Tenth rib, about the narrowest place | 1136 | A |
| Waist at the navel | 1083 | A |
| Outer hip bone (trochanter) | 921 | A |
| Buttocks at their furthest back | 909 | A |
| Crotch | 869 | A |
| Middle of the kneecap | 499 | A |
| Calf at its widest | about 345 (70 % of the way from ankle to knee) | E |
| Outer ankle bone | 71 | A |

## Joint to joint
| Bone | Body | Our skeleton till now | Our skeleton new |
|---|---|---|---|
| Hip to knee | 425 to 435, A+ (trochanter to knee line) | 440 | 440, kept |
| Knee to ankle | 420, A+ | 421 | 421, kept |
| Shoulder to elbow | 290, A+ (acromion to elbow 339, less 45 to the middle of the joint) | 289 | 289, kept |
| Elbow to wrist | 262, A+ (274 from the outside of the elbow) | 266 | 266, kept |
| Between the shoulder joints | 360, A+ (413 over the bones, less about 25 a side) | 364 | 364, kept |
| Between the hip joints | 175 to 185, E | 184 | 184, kept |
| Hip line to shoulder line, up | 490, A+ | 460 | 485 |
| Hip line to root of the neck, up | 550, A+ | 525 | 550 |
| Root of the neck to the middle of the helmet | 195 standing | 198 | 195 |

New places in boots, standing: shoulder y 1430 (was 1405), neck 1495 (was 1470), middle of the helmet 1690 (was 1668), top of the helmet 1827 (was 1805). All else is as it was.
In the saddle the head is NOT on top of the neck: the middle of the helmet lies about 158 up and 50 forward of the root of the neck, turned half way between chest and head.

## Sections: width x depth (not round)
| Place | Skin | Round | In the suit | Source |
|---|---|---|---|---|
| Skull | 152 x 199 | 571 | helmet | A |
| Helmet over all | 252 wide, 330 long, 272 high | | the same | ours; E |
| Neck in the middle | 116 x 122 | 374 | collar 128 x 134 | A+ |
| Neck at its root | 132 x 132 | 414 | collar 150 x 145 | A+ |
| Over the deltoids, arms hanging | 478 wide | 1126 with arms | 500 (pads) | A |
| Chest with lats, under the armpit | 340 to 358 x 219 | 948 | 356 x 228 | A+ |
| Chest without lats | 275 wide | | | A |
| Waist | 279 x 196 | 785 | 286 x 203 | A |
| Hip bones | 263 wide | | | A |
| Hips at the buttocks | 320 (standing) x 212 | 927 | 336 x 222 | A |
| Upper arm, biceps | 86 x 102 | 296 hanging, 322 flexed | 94 x 110 | A+ |
| Elbow | 82 x 88 | 268 | pad: 96 x 102 | E |
| Forearm, 22 % down from the elbow | 93 x 83 | 276 | 98 x 88 | A+ |
| Wrist | 61 x 45 | 171 | gauntlet 80 x 74 | A+ |
| Hand | 87 wide, 195 long, 30 thick | 208 | glove: 96 wide, fist 100 x 78 x 88 | A, E |
| Thigh at the top | 168 x 181 | 549 | 172 x 186 | A+ |
| Thigh half way | 150 x 168 | 500 | 156 x 174 | E |
| Thigh just above the knee | 114 x 123 | 371 | 120 x 129 | A+ |
| Knee | 108 x 122 | 365 | 116 x 132, slider 20 proud outside | E |
| Below the knee | 98 x 110 | 330 | 104 x 116 | E |
| Calf at its widest | 111 x 120 | 362 | boot or suit 117 x 126 | A+ |
| Ankle at its thinnest | 62 x 77 | 219 | boot 82 x 100 | A+ |
| Foot | 100 wide, 273 long | 247 round the ball | boot 108 wide, 295 long | A, E |

Shoulders over deltoids to hips = 478 : 320, that is 1.49 : 1. Chest to waist = 948 : 785, 1.21 : 1.

## Where the outline bulges [E, the usual artists' landmarks]
- **Neck to shoulder:** no step. The trapezius runs from half way up the neck in a slope down to the outer end of the collar bone.
- **Deltoid:** widest about 60 below the top of the shoulder, then in to the arm at 45 % of the upper arm.
- **Lats:** the trunk is widest just under the armpit and falls in straight to the tenth rib.
- **Side view:** chest forward at the nipples, upper back furthest back at the shoulder blades, small of the back hollow by 25 to 35 against both, buttocks out again at 909, belly flat.
- **Forearm:** thickest at 20 to 25 % from the elbow, more on the outside; the last third is narrow.
- **Thigh:** outside high (at a third), inside low (the drop just above the knee, inside lower than outside); front bows forward, back is flatter.
- **Knee:** narrower than both what is above and what is below it.
- **Calf:** all at the back; from the front the outside is widest at 74 % of the way up from the ankle, the inside lower, at 66 %. The shin in front is nearly straight.
- **Buttocks:** two, furthest back at 909, a fold at the crotch line.

## What a suit adds [E]
Leather and lining 2 to 3 a side; tight, so it does not hide the shape. Pads: shoulder cup 12, elbow 10, knee 8 plus slider 20, shin 8, hip 8. Hump: 200 wide, 330 long, 65 high at its highest between the shoulder blades, its top end 20 below the helmet. Collar 40 high. Boots reach half way up the shin, sole 22 with the heel.
