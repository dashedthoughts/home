# Job sheet: the rider's body, built in Blender

For local, from cloud, 30 December 18:25 IST. The owner wants a rider with a real physique who sits, hangs off and brakes like a professional road racer. Today he is tubes and balls in black. You build the body and its weights, I do the forces that move it, the fitting, the tests and the publishing.

**Yours:** `src/tools/blender/` and this folder. Nothing in `src/src/`, `src/test/`, `media/`.

## What it is
One grown man of 1.80 m (in boots, with helmet), lean and strong like a road racer, in a one piece leather race suit. **No helmet**: that stays ours (`render/helmet.js`), so end in a collar that closes under it. No downloaded model, no maker's names, logos or sponsors, no copy of one known rider's suit. All of it made by scripts in `src/tools/blender/`, so that it can be built again from nothing. In this public folder only pictures of him dressed.

What the present one lacks, in order of what the eye sees from behind at 6 m:
1. a back: shoulder blades, broad lats, narrow waist, the race hump growing out of the leather;
2. thighs and calves with a front and a back, seat and hips that belong to a person;
3. shoulders that go into the arm, forearms that taper, **real gloves with fingers closed round a grip of 34 mm**;
4. leather: panels, seams, stretch ribs at knee, elbow and small of the back, folds where it bends, armour at shoulder, elbow and knee, slider on the knee, race boots.

## Space and rest pose
Metres, y up, **forward is -z, right is +x**, road at y = 0, node transforms applied. He stands upright, arms hanging. Joints (the right side; the left mirrors x), the same as `REST` in `render/afoot.js`:

| joint | x, y, z | joint | x, y, z |
|---|---|---|---|
| root | 0, 0.945, 0 | hip | 0.092, 0.945, 0 |
| waist | 0, 1.07, 0.012 | knee | 0.1, 0.505, -0.01 |
| neck | 0, 1.47, 0.018 | ankle | 0.106, 0.085, 0.014 |
| head | 0, 1.668, -0.014 | ball of the foot | 0.118, 0, -0.115 |
| shoulder | 0.182, 1.405, 0.014 | toe, heel | 0.12, 0.01, -0.22 and 0.106, 0, 0.085 |
| elbow | 0.262, 1.128, 0.03 | wrist, fist | 0.312, 0.87, -0.01 and 0.318, 0.79, -0.016 |

These lengths are fixed: every bike and every move is built on them. If a proportion is wrong by your eye, say so with a number instead of changing it.

## Bones: 25, in this order
`pelvis, waist, chest, neck, head`, then left `thigh.L, knee.L, shin.L, hock.L, foot.L, toes.L, upper.L, elbow.L, fore.L`, the same nine with `.R`, then `hand.L, hand.R`.
- **knee, hock and elbow are helpers**: each sits on its joint and is turned half as far as the bone after it, so nothing is pinched. `waist` is turned half way between pelvis and chest. The game works these out by itself.
- **At most 4 bones on a point**, weights adding up to 1. No shape keys: folds and swelling muscles come from the weights and, later, a relief map.

## Mesh
- One skinned mesh, one primitive for each material. Material names are the game's slots: `CLOTH` (the leather), `PAINT` (large panels in the machine's colour), `STRIPE` (second colour), `TRIM` (armour, sliders), `RUBBER` (gloves, boots), `LINE` (thin piping). Plain colours, no pictures.
- UVs without overlap except left and right mirrored, seams under the arms and inside the legs. The same UVs near and far.
- **Triangles, without helmet: near at most 12,000, far at most 2,400.** Today near is 14,342 and far 3,802, both with the helmet. Spend them on silhouette, back, hands and knees.
- Files: scripts plus `src/tools/blender/out/rider-near.glb` and `rider-far.glb`, **committing them is fine, under 1 MB each**. I turn them into the game's own format.

## Postures to judge by
Pose him with the 25 bones only, and draw each from the side, behind, front three-quarter, plus one from the game's own camera (6 m behind, 2.2 m up). Hips, hands and feet of the bike `bike`: hip 0, 0.95, 0.36 · hand 0.282, 0.884, -0.391 · foot 0.222, 0.482, 0.352 (ankle) to 0.228, 0.402, 0.208 (toe).
1. **Straight and flat out:** chest on the tank, elbows in, chin tucked, eyes up the road.
2. **Full lean, 55 to 60 degrees:** one half of the seat off, inner knee out and down, inner elbow low, outer thigh locked to the tank, head beside the screen and level with the horizon. The body leads the bike into the bend.
3. **Hard on the brakes:** arms nearly straight and braced, hips back, chest up, knees gripping the tank, the inner leg may come off its peg.
4. **Wheelie:** weight forward over the tank, elbows bent, never sitting upright and pulled along.
5. **Standing**, and one fist thrown to the side at shoulder height, for the street fight.

For postures look at how professional road racers ride, for the body only: nothing of theirs is drawn, named or kept here.

## In steps, stop after each
- **A. The body in rest pose**, near version, plain leather, no seams yet. Four small pictures here (`pictures/`, webp, 1200 px at most) and a line. **Wait for my answer**: proportions are cheap to change now and dear later.
- **B. Weights and the five postures.** Same again.
- **C. Suit details, gloves, boots, far version, export.**
- **D. A relief map** (1024, baked from your fine version by script) if A to C are good.

No hurry: a good A tonight is worth more than a hurried C. **Pictures and bakes only between 23:00 and 06:30 IST**, the owner's rule for the laptop. One Blender run at a time, and no more than two rounds on a step without a word from me.
