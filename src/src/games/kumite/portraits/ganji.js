import { mix, rgba } from './pen.js';
// GANJI · doorman with a steel arm, late forties, in no hurry at all
export const pal = { lit: '#efbb8c', deep: '#7c3d40', weight: 0.85, skin: '#dc9c74', shade: '#b97054', line: '#54221c', ink: '#1a1018', hair: '#443745', hairS: '#241a29', tint: '#8f6c58', tintS: '#664a44', shine: '#b3a6bd', grey: '#c4bfcc', coat: '#a08a56', coatS: '#5e4e46', lapel: '#664c3a', lapelS: '#38282c', shirt: '#efe8da', shirtS: '#9a92a6', tie: '#f07030', tieS: '#a03c30', cuff: '#b65a36', cuffS: '#642e2e', steel: '#c3cedd', steelS: '#5e6a8a', gold: '#e6bb68', goldS: '#8a5e34', glass: 'rgba(255,164,64,0.24)', glint: 'rgba(255,244,214,0.38)', rim: '#ffc48a', iris: '#3c1a0e', irisM: '#96501c', iris2: '#d8923c', iris3: '#ffdc8c', lip: '#b8685a' };
export const alt = { coat: '#55646f', coatS: '#2a3142', lapel: '#3a3438', lapelS: '#1c1820', shirt: '#c8b8a4', shirtS: '#74667a', tie: '#4ab0a4', tieS: '#235a64', cuff: '#3f8f88', cuffS: '#1f4852' };
export const view = { x: 536, y: 452, h: 640, tilt: -4, chin: [604, 772] };
// where the head and the coat stand on the sheet: [scale x, scale y, pivot x, pivot y, up]
const HEAD = [0.74, 0.78, 566, 790, 60], COAT = [1.18, 1, 530, 60];
const seen = (x, y) => { const a = (view.tilt * Math.PI) / 180, X = x - 560, Y = y - 484; return [Math.round(560 + X * Math.cos(a) - Y * Math.sin(a)), Math.round(484 + X * Math.sin(a) + Y * Math.cos(a))]; };
const onHead = (x, y) => seen(HEAD[2] + (x - HEAD[2]) * HEAD[0], HEAD[3] + (y - HEAD[3]) * HEAD[1] - HEAD[4]), onCoat = (x, y) => seen(COAT[2] + (x - COAT[2]) * COAT[0], y - COAT[3]);
export const marks = { crown: onHead(500, 186), chin: onHead(610, 776), eye: onHead(600, 484), brow: onHead(608, 414), nose: onHead(640, 594), ear: [onHead(382, 446), onHead(390, 566)], neck: [seen(412, 690), seen(630, 690)], shoulders: [onCoat(50, 920), onCoat(976, 1040)] }; // the picture's measures, as seen
const TEAL = '#4fe0e6', LAMP = '#ffb066', rnd = (i) => { const x = Math.sin(i * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
const within = (P, x, y) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; };
// part 'head': only the head, to be set on another body
export function draw(T, C, part) {
  const { fill, inside, line, soft, softline, cel, glow, turn, locks, mode, dot } = T, LIT = C.lit, SHD = C.shade, ACC = C.deep, K = C.line, I = C.ink, DK = '#120b18', bend = (q) => T.curve(q.map(([x, y]) => ({ x, y })), false, 6);
  const hair = { root: C.hairS, mid: mix(C.hair, C.hairS, 0.25), tip: C.hair, shine: C.shine, dark: DK };
  if (part !== 'head') { T.g.save(); T.g.translate(COAT[2], -COAT[3]); T.g.scale(COAT[0], COAT[1]); T.g.translate(-COAT[2], 0); cloth(T, C, DK); T.g.restore(); }
  // the head, long and a little small on wide shoulders
  const hs = part === 'head' ? [0.95, 1, 604, 772, 0] : HEAD; T.g.save(); T.g.translate(hs[2], hs[3] - hs[4]); T.g.scale(hs[0], hs[1]); T.g.translate(-hs[2], -hs[3]);
  // the knot of hair on top, tied with a strip of cloth
  T.g.save(); T.g.translate(0, 30);
  for (const [q, w] of [['346 110, 322 88, 304 60', 3], ['358 98, 344 74, 340 46', 2.6], ['430 100, 454 84, 474 60', 3], ['410 86, 420 66, 418 44', 2.2]]) line(q, [w, w, 0.4], C.hair);
  const knot = '352 218!, 320 172, 326 114, 372 80, 430 86, 458 130, 440 182, 418 220!'; fill(knot, turn([326, 170, 460, 110], [0, DK], [0.6, C.hairS], [1, C.hair]));
  inside(knot, () => { locks('364 222, 316 180, 316 104, 380 74, 450 90', '392 222, 366 184, 366 136, 396 114, 428 124', 11, { ...hair, w: 13, seed: 4, jit: 5, at: [0.55, 0.55], band: 0.12 }); locks('430 80, 470 126, 448 184, 410 222', '404 112, 424 138, 414 180, 396 222', 9, { ...hair, w: 11, seed: 9, jit: 4, at: [0.2, 0.25], band: 0.14 }); soft('340 226!, 380 204, 430 226!', 'rgba(10,6,20,0.7)', 6); softline('352 218, 320 172, 326 114, 372 80', 10, rgba(TEAL, 0.8), 3); softline('440 100, 460 130, 442 180', 6, rgba(LAMP, 0.7), 3); });
  T.g.restore();
  // hair combed back from the brow to the knot: a dark mass, then locks that start in the skin
  const mass = '676 300!, 660 254, 610 214, 540 190, 460 186, 372 226, 302 296, 272 390, 282 490, 318 562, 366 606!, 420 520!, 430 400!, 480 340!, 580 318!';
  fill(mass, turn([280, 400, 660, 240], [0, DK], [1, C.hairS]));
  // ear
  const ear = '410 474!, 382 446, 356 450, 352 490, 364 534, 390 566, 412 562!';
  // face, chin a little up: the light finds it from the right
  const face = '640 262!, 690 296, 706 340, 709 380, 716 416, 702 458, 714 514, 706 574, 710 660, 700 730!, 650 772, 560 770, 474 746, 416 706!, 400 640, 394 560!, 388 450, 404 350, 470 262!';
  fill(face, LIT);
  inside(face, () => { // a film cel: one light tone, one shade, one accent
    cel('370 250!, 452 330!, 436 392, 452 430!, 444 500, 458 540, 492 556!, 482 590, 520 620, 560 650!, 480 760!, 360 640!', SHD);
    cel('390 440!, 430 392, 470 344, 540 314, 620 312, 676 330, 712 372!, 712 270!, 390 250!', SHD);
    cel('436 446!, 500 420, 586 432!, 608 444!, 604 474, 588 490!, 578 470, 550 452, 506 444, 460 452!', SHD); cel('624 440!, 676 414, 712 424!, 704 446, 672 442, 644 456, 632 480!', SHD);
    cel('604 440!, 600 480, 606 526, 592 560, 600 592!, 644 596!, 634 572, 632 540, 618 496, 624 452!', SHD);
    fill('588 440!, 604 446!, 602 478, 594 500!, 590 470!', ACC); fill('606 592!, 630 584, 662 582!, 662 594, 642 604, 616 604!', ACC); fill('370 420!, 420 440!, 424 520, 440 580!, 420 620!, 370 600!', ACC);
    line('584 598, 572 612, 562 630', [0.4, 4, 0.6], ACC); line('452 516, 500 530, 548 520', [0.4, 2.2, 0.4], SHD); line('648 520, 676 525, 696 514', [0.4, 1.8, 0.4], SHD); line('508 372, 560 364, 606 370', [0.3, 2.2, 0.3], SHD);
    line('708 350, 714 416, 700 458, 712 514, 702 580', [2, 7, 6, 7, 2], '#ffe0b2');
  });
  line('706 340, 709 380, 716 416, 702 458, 714 514, 704 580', [0.4, 1.4, 2.4, 2.8, 1.4, 2], '#8c3c28');
  // nose, seen a little from below
  line('630 474, 640 520, 650 552', [0.4, 3.4, 0.4], '#ffe0b2'); dot(629, 595, 8, 3.4, '#3c1014', -0.15); dot(654, 591, 5, 3, '#3c1014', 0.3); line('652 548, 666 574, 664 588, 654 594', [0.4, 2.2, 3, 0.6], '#8c3c28'); line('612 574, 605 588, 614 598, 624 596', [0.5, 2.6, 2.4, 0.5], K);
  // eyes, half shut, looking down at whoever is at the door
  const c = { dark: C.iris, mid: C.irisM, light: C.iris2, tip: C.iris3 }, eye = { c, ink: I, cel: 1, cast: 5, lit: '255,180,80', lowc: '#8a4436', foldc: '#6a2822', hi: 0.02, warm: '#4a1c1c' };
  T.look({ ...eye, up: '562 489!, 546 478, 514 473, 484 474, 458 484!', lo: '562 489!, 542 495, 512 497, 482 493, 458 484!', iris: [508, 483, 18, 19], over: '566 492, 547 476, 514 470, 484 471, 454 483, 444 486', lash: [1, 6, 9, 9, 5, 0.4], fold: '562 476, 516 462, 478 464, 446 476' });
  T.look({ ...eye, up: '641 489!, 650 478, 664 474, 677 475, 689 483!', lo: '641 489!, 650 494, 664 496, 678 491, 689 483!', iris: [658, 483, 12.5, 18], over: '638 492, 650 476, 664 471, 678 472, 691 481, 697 483', lash: [1, 6, 8, 8, 5, 0.4], fold: '644 476, 664 462, 688 468' });
  for (const q of ['438 490, 424 494, 414 504', '438 484, 422 482, 410 486']) line(q, [0.4, 1.8, 0.3], '#7a3028');
  // brows of hair, heavy, one a shade higher
  const brow = (a, b, n, sd) => { line(T.curve(a).map(([x, y]) => [x, y + 9]), [3, 12, 9, 1], C.hairS); locks(a, b, n, { ...hair, mid: C.hairS, tip: C.hairS, shine: null, w: 8, seed: sd, jit: 3, uneven: 0.5, wp: [0.1, 1, 0.8, 0.1] }); };
  brow('592 418, 552 402, 504 394, 456 401, 414 426', '590 438, 548 422, 504 412, 460 415, 418 428', 15, 3); brow('626 412, 654 396, 684 390, 716 404', '628 431, 656 412, 684 404, 713 409', 12, 5);
  for (let i = 0; i < 26; i++) { const u = i / 25, x = 590 - 150 * u, y = 433 - 32 * Math.sin(0.25 + u * 2.2); line(bend([[x, y + 4], [x - 5 - 5 * u, y - 5 + 3 * u], [x - 14 - 5 * u, y - 11 + 11 * u]]), [0.4, 2, 0.3], i % 4 ? C.hairS : C.hair); if (i % 2) { const X = 632 + 66 * u, Y = 424 - 27 * Math.sin(0.2 + u * 2); line(bend([[X, Y + 4], [X + 4, Y - 4], [X + 11, Y - 8 + 9 * u]]), [0.4, 2, 0.3], C.hairS); } }
  // beard: short, cut square, thin on the cheek and thick at the chin
  const beard = '392 440!, 414 500, 432 556, 474 594, 528 616!, 560 612, 600 616, 648 620, 690 604!, 702 592, 712 570!, 720 640, 718 706, 702 750!, 656 786, 600 796, 530 786, 462 756, 414 716!, 398 660, 392 600!';
  const B = T.curve(beard, true); soft('394 450!, 408 510, 424 570, 470 612, 530 634, 600 626, 690 616, 706 600!, 710 640, 710 704, 694 744!, 652 776, 600 786, 532 776, 468 748, 422 708!, 406 656, 400 600!', C.hairS, 3);
  const spots = []; for (let i = 0; i < 1500 && spots.length < 450; i++) { const x = 392 + 326 * rnd(i), y = 440 + 350 * rnd(i + 5000); if (within(B, x, y)) spots.push([x, y, i]); } spots.sort((a, b) => b[1] - a[1]);
  for (const [x, y, i] of spots) { const u = (x - 392) / 326, v = (y - 440) / 350, L = Math.min((24 + 30 * rnd(i + 5)) * (0.6 + 0.6 * v), Math.max(9, 808 - y - Math.max(0, Math.abs(x - 600) - 60) * 0.42)), dx = (610 - x) * 0.0026 * (0.4 + v) + (rnd(i + 9) - 0.5) * 0.35, ey = y + L, ex = x + dx * L, w = 3.2 + 5 * rnd(i + 3) * (0.5 + 0.6 * v), wv = (rnd(i + 60) - 0.5) * 9;
    const lit = Math.max(0, Math.min(1, (u - 0.25) * 1.1 - Math.max(0, v - 0.7) * 1.6)), gr = Math.abs(x - 556) < 20 && y > 650 && rnd(i + 40) > 0.35 || Math.abs(x - 648) < 13 && y > 655 && rnd(i + 40) > 0.45 || x < 440 && y < 560 && rnd(i + 40) > 0.6, m = gr ? mix(C.grey, C.hairS, 0.3 + 0.3 * rnd(i)) : mix(C.hairS, rnd(i + 21) > 0.7 ? C.tint : C.hair, 0.12 + 0.75 * lit * rnd(i + 8) + 0.1);
    T.lock(bend([[x, y - 6], [x + dx * L * 0.35 + wv, y + L * 0.35], [x + dx * L * 0.8 + wv, y + L * 0.72], [ex, ey]]), [0.4, w, w * 0.8, 0.4], [[0, C.hairS], [0.45, m], [1, mix(m, C.tint, 0.35)]], rgba(DK, 0.4), lit > 0.3 && rnd(i + 77) > 0.62 ? rgba(C.shine, 0.4) : null); }
  inside(B.concat([]), () => { soft('390 660!, 430 700!, 520 746, 600 760, 696 734!, 716 830!, 380 830!', 'rgba(18,8,28,0.66)', 11); soft('384 430!, 408 430!, 424 560, 470 660, 540 720!, 460 780!, 370 640!', 'rgba(18,8,28,0.5)', 14); softline('397 580, 402 650, 420 706, 470 750, 540 780', 9, rgba(TEAL, 0.5), 5); softline('716 600, 716 700, 700 746, 654 780', 12, rgba(LAMP, 0.5), 6); });
  // the mouth: a smile kept to one corner
  soft('560 648!, 620 640, 690 634!, 676 668, 620 690, 580 676!', 'rgba(20,8,22,0.7)', 7);
  const low = '558 647!, 592 662, 632 663, 678 647!, 662 670, 626 682, 586 673!'; fill(low, '#a8624f'); inside(low, () => fill('560 646!, 596 662, 640 662, 690 644!, 660 664, 620 670, 590 668!', '#83403a')); 
  soft('600 690!, 630 694, 652 688!, 640 702, 612 702!', DK, 5);
  const tash = (a, b, n, sd, sh) => locks(a, b, n, { ...hair, mid: mix(C.hair, C.hairS, 0.1), tip: C.tint, shine: sh, wp: [0.15, 1, 0.9, 0.1], w: 7, seed: sd, jit: 5, at: [0.3, 0.4], band: 0.16, uneven: 0.2 });
  soft('526 634!, 570 622, 630 606, 690 612, 704 640!, 664 638, 630 641, 580 646!', C.hairS, 1.5); tash('642 610, 604 611, 562 626, 518 628', '642 637, 612 645, 574 646, 522 634', 17, 6, C.shine); tash('646 610, 672 606, 694 620, 708 648', '646 638, 664 642, 684 642, 704 650', 12, 8, mix(C.shine, LAMP, 0.35)); line('530 634, 548 648, 594 663, 632 663, 662 653, 686 640', [0.6, 4, 4, 3.4, 3, 0.8], '#280a14');
  // ear in front of the hair behind, the steel grey at the temple
  // hair, from the brow back
  const G = ['706 340, 690 280, 636 226, 556 192, 470 182, 402 226', '636 304, 606 258, 552 222, 480 204, 398 232', '548 306, 514 264, 474 238, 432 226, 394 238', '462 344, 428 298, 406 268, 396 250, 390 242', '416 436, 374 372, 350 320, 354 268, 384 242', '398 486, 326 430, 294 352, 314 280, 378 238', '366 604, 286 502, 266 392, 298 298, 374 234'];
  fill('708 344!, 694 322, 676 322, 656 306, 638 311, 612 299, 588 307, 562 302, 540 314, 516 311, 494 329, 470 334, 456 358, 438 370, 434 396, 420 410, 420 436, 410 458!, 398 492!, 340 440!, 330 320!, 420 240!, 600 230!, 690 280!', C.hairS);
  const back = (i, n, o) => locks(G[i], G[i + 1], n, { ...hair, jit: 6, uneven: 0, band: 0.13, wp: [0.05, 1, 1, 0.75], ...o });
  back(5, 15, { w: 22, seed: 31, shine: null, mid: mix(C.hairS, DK, 0.3), wp: [0.4, 1, 1, 0.6] }); back(4, 12, { w: 17, seed: 5, at: [0.45, 0.42], tip: C.hairS });
  back(3, 11, { w: 17, seed: 14, at: [0.42, 0.45] }); back(2, 11, { w: 18, seed: 7, at: [0.4, 0.42] }); back(1, 11, { w: 21, seed: 19, at: [0.36, 0.4] }); back(0, 11, { w: 22, seed: 23, at: [0.3, 0.36], shine: mix(C.shine, LAMP, 0.3) });
  locks('430 392, 390 352, 366 306, 362 268', '412 456, 372 396, 338 340, 336 292', 9, { ...hair, mid: C.grey, tip: C.hair, shine: '#f0ecf4', w: 6, seed: 41, jit: 6, at: [0.3, 0.3], band: 0.16, uneven: 0.4, wp: [0.2, 1, 0.8, 0.1] });
  inside(mass.replace('430 400!, 480 340!, 580 318!', '420 440!, 470 330!, 580 296!'), () => { soft('360 612!, 268 500, 246 390, 290 280!, 312 330, 310 420, 340 500, 400 560!', 'rgba(14,8,26,0.6)', 18); mode('soft-light', 0.8, () => glow(610, 250, 130, 60, '255,190,110', 0.9, 0.5)); });
  softline('440 184, 364 222, 293 292, 261 390, 272 492, 316 580', [2, 9, 11, 11, 9, 1], rgba(TEAL, 0.75), 3); line('436 184, 362 223, 291 292, 259 390, 270 492, 312 576', [0.4, 3, 4.6, 4.6, 3, 0.4], '#c9fbff'); softline('570 194, 640 226, 690 282, 704 330', [1, 7, 7, 1], rgba(LAMP, 0.85), 2.5);
  // the short hairs at the brow, skin between them
  const edge = T.curve('424 420, 440 376, 470 340, 516 314, 562 305, 612 302, 656 310, 700 334');
  for (let k = 0; k < 17; k++) { const q = edge[Math.min(edge.length - 1, Math.round(((k + 0.2 + 0.6 * rnd(k + 3)) / 17) * edge.length))], m = 3 + Math.floor(3 * rnd(k + 8)), kx = 400 - q[0], ky = 200 - q[1], l = Math.hypot(kx, ky); for (let i = 0; i < m; i++) { const n = k * 5 + i, x = q[0] + (i - m / 2) * 5 + 3 * rnd(n), y = q[1] + 3 + 9 * rnd(n + 7), L = 30 + 30 * rnd(n + 13); line(bend([[x, y], [x + (kx / l) * L * 0.3 - 1, y + (ky / l) * L * 0.4 - 8], [x + (kx / l) * L, y + (ky / l) * L - 9]]), [0.3, 3, 0.6], k < 3 && i % 2 ? C.grey : rgba(C.hairS, 0.6 + 0.4 * rnd(n + 30))); } }
  for (const q of ['520 312, 512 326, 498 334', '586 302, 594 316, 590 328', '452 362, 456 378, 450 390', '674 320, 686 334, 688 350']) line(q, [1.6, 1.4, 0.3], rgba(C.hairS, 0.75)); // baby hairs
  line('406 444, 378 432, 348 446, 343 490, 356 540', 8, DK);
  fill(ear, SHD); inside(ear, () => { fill('412 466!, 388 462, 374 486, 384 526, 404 566!, 424 560!', ACC); line('356 450, 352 490, 364 534, 390 566', [1, 5, 4, 1], '#a8f6fb'); }); line('408 468, 382 446, 356 450, 352 490, 364 534, 390 566', [0.6, 2, 2.6, 2.4, 2, 0.6], K);
  // two strands that never stay put
  inside(face, () => line('620 312, 660 344, 680 390, 680 436', [2, 8, 7, 1], SHD)); locks('604 282, 662 304, 696 352, 688 430', '626 280, 680 310, 706 360, 690 432', 4, { ...hair, w: 7, seed: 3, jit: 3, at: [0.4, 0.4], band: 0.12, uneven: 0.1 }); line('590 280, 636 314, 656 360, 652 398', [2.4, 3, 2.6, 0.3], C.hair);
  for (const [q, w] of [['410 420, 396 470, 404 520', 2.2], ['300 300, 262 340, 250 400', 2], ['286 500, 276 550, 292 600', 2.2], ['520 190, 470 164, 430 168', 1.8]]) line(q, [w, w, 0.3], C.hair);
  // glasses: amber glass, a wire with a round to it, and what they throw on the cheek
  const near = [508, 484, 71, 57, -0.04], far = [670, 481, 46, 55, 0.03];
  const oval = ([x, y, rx, ry, a], w, col, dx = 0, dy = 0, s = 0, e = 7) => { const g = T.g; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, a, s, e); g.stroke(); };
  inside(face, () => { for (const [x, y, rx, ry] of [near, far]) { const P = []; for (let i = 0; i <= 24; i++) { const a = -0.2 + (i / 24) * 3.5; P.push([x - 7 + Math.cos(a) * rx, y + 12 + Math.sin(a) * ry]); } line(P, [0.6, 5, 5, 0.6], SHD); } line('434 494, 404 486, 380 480', 5, ACC); });
  const lens = (L) => inside(L, () => { const [x, y, rx, ry] = L; fill([x - rx, y - ry, 1, 1], C.glass); fill(L, turn([x - rx, y - ry, x + rx, y + ry], [0, 'rgba(255,176,84,0.3)'], [0.5, 'rgba(255,150,60,0.1)'], [1, 'rgba(255,130,50,0.36)'])); mode('screen', 0.7, () => { fill([[x - rx, y + ry * 0.05], [x - rx * 0.3, y - ry], [x + rx * 0.02, y - ry], [x - rx * 0.8, y + ry * 0.6]], turn([x - rx, y, x, y - ry * 0.6], [0, 'rgba(120,230,236,0.16)'], [1, 'rgba(255,240,214,0.34)'])); fill([[x + rx * 0.12, y - ry], [x + rx * 0.2, y - ry], [x - rx * 0.62, y + ry * 0.8], [x - rx * 0.7, y + ry * 0.72]], 'rgba(255,240,214,0.2)'); }); softline([[x + rx * 0.35, y + ry * 0.86], [x + rx * 0.74, y + ry * 0.6], [x + rx * 0.9, y + ry * 0.2]], 5, 'rgba(255,226,170,0.75)', 2); });
  lens(near); lens(far);
  const wire = (q, w) => { line(q, w.map((v) => v + 2.6), '#3a1c12'); line(q, w, C.goldS); line(T.curve(q).map(([x, y]) => [x + 0.4, y - 1.3]), w.map((v) => v * 0.45), '#ffe9ac'); };
  wire('436 480, 400 470, 362 460', [6, 5, 4]); wire('579 474, 602 456, 625 472', [5.4, 6, 5.4]);
  for (const L of [near, far]) { oval(L, 8.4, '#3a1c12'); oval(L, 6, C.goldS); oval(L, 3.4, C.gold, 0.6, -0.8); oval(L, 1.8, '#fff3c4', 0.8, -1.2, -1.5, -0.2); oval(L, 1.6, '#fff3c4', 0, 0.8, 1.9, 2.9); oval(L, 1.4, TEAL, -1.4, 0, 2.9, 3.9); }
  dot(437, 480, 5, 7, C.goldS); dot(437.6, 478.6, 2.6, 4, '#ffe9ac');
  T.g.restore();
}
function cloth(T, C, DK) {
  const { fill, inside, line, cel, edge, dot } = T, K = C.line, LIT = C.lit, SHD = C.shade, ACC = C.deep, RIM = '#a8f6fb', LAMP = '#ffb066';
  const neck = '428 560!, 426 690, 404 752, 350 790, 262 822!, 420 990, 580 1010, 700 838!, 650 800, 620 750, 616 650!';
  fill(neck, LIT); inside(neck, () => { cel('360 560!, 700 560!, 660 770, 610 800, 584 830!, 560 822, 540 870, 500 920, 470 1000!, 290 960!', SHD); fill('380 560!, 700 560!, 664 740, 610 776, 540 786, 480 770, 440 790, 390 850!', ACC); line('576 846, 590 862, 580 880', [0.6, 4, 0.6], SHD); line('480 830, 506 890, 548 934', [0.4, 4, 0.6], ACC); });
  line('426 690, 404 752, 350 790, 262 822', [1, 4, 2], K); line('617 690, 622 752, 650 800, 700 838', [1, 3, 1], K);
  // the coat: one light, one shade, folds that end in points
  const D = mix(C.coatS, '#1c1830', 0.15), Q = mix(C.coatS, '#140c1c', 0.72), P = (q) => cel(q, D, null);
  const coat = '330 790!, 226 826, 114 862, 50 920, 30 1000!, 150 1030, 266 1010!, 280 1520!, 990 1520!, 976 1110, 934 970, 846 888, 736 840, 650 810!, 600 940, 540 1000!, 440 940, 370 850!';
  fill(coat, C.coat); inside(coat, () => {
    P('330 780!, 220 826, 100 860, 0 920, 0 1060!, 150 1040, 206 1020!, 168 960!, 220 990, 244 1040!, 250 1520!, 340 1520!, 326 1200, 300 1080!, 330 1120, 352 1180!, 344 1040, 300 940, 330 880!'); P('990 1000!, 900 1056, 846 1130!, 884 1112, 910 1112!, 850 1250, 836 1520!, 1010 1520!'); P('744 836!, 790 900, 812 990, 796 1140!, 790 1240, 760 1520!, 690 1520!, 700 1000!');
    P('860 900!, 872 960, 850 1040!, 846 960!'); P('930 980!, 880 1004, 840 1050!, 880 1026!');
    line('330 790, 226 826, 114 862, 50 920, 30 1000', [4, 10, 12, 12, 6], RIM); line('690 824, 846 890, 934 972, 974 1110, 988 1520', [1, 8, 8, 6, 3], LAMP); });
  for (const [q, w] of [['330 790, 226 826, 114 862, 50 920, 30 1000', [2, 4, 5, 6, 3]], ['650 810, 736 840, 846 888, 934 970, 976 1110, 990 1520', [1, 3.4, 4, 4, 4, 3]], ['206 1020, 168 960', [3, 0.5]], ['326 1200, 300 1080', [2.4, 0.4]], ['912 1110, 852 1250, 836 1520', [0.6, 4, 4]], ['266 1010, 274 1200, 280 1520', [2, 5, 5]], ['930 980, 880 1004, 840 1050', [0.6, 3, 0.4]]]) line(q, w, Q);
  // the steel arm: hard bands of light
  const arm = '54 1030!, 150 1050, 254 1032!, 264 1096, 250 1180, 236 1520!, 58 1520!, 40 1160, 42 1090!', S = C.steelS, L = C.steel, N = mix(S, '#141428', 0.6);
  fill(arm, S); inside(arm, () => { fill('96 1000!, 198 1000!, 208 1100, 196 1200, 190 1520!, 104 1520!, 90 1180!', L); fill('128 1000!, 154 1000!, 150 1180, 158 1520!, 134 1520!, 124 1180!', '#fbfdff'); fill('166 1000!, 174 1000!, 170 1180, 176 1520!, 168 1520!, 163 1180!', '#fbfdff'); fill('226 1000!, 252 1000!, 238 1180, 226 1520!, 206 1520!, 216 1180!', N); line('40 1040, 42 1160, 58 1520', 13, '#7fd8e2'); line('262 1040, 252 1180, 238 1520', 8, LAMP);
    fill('20 1016!, 150 1050, 280 1016!, 280 1052!, 150 1086, 20 1052!', N); for (const y of [1130, 1290]) { line(`36 ${y}, 144 ${y + 23}, 266 ${y - 2}`, 5, '#161428'); line(`36 ${y + 6}, 144 ${y + 29}, 266 ${y + 4}`, 2, '#f2f8ff'); } for (const [x, y] of [[78, 1192], [226, 1186]]) { dot(x, y, 8, 8, '#161428'); dot(x - 1, y - 1, 5, 5, '#e8f0fa'); } }); edge(arm, 4.4, N);
  const cuff = '30 960!, 150 988, 268 964!, 280 1006, 272 1048!, 150 1070, 32 1048!, 20 1006!'; fill(cuff, C.cuff); inside(cuff, () => { fill('0 940!, 86 970!, 78 1010, 92 1080!, 0 1080!', C.cuffS); fill('10 1036!, 150 1056, 290 1034!, 290 1090!, 10 1090!', C.cuffS); fill('214 970!, 206 1010, 222 1060!, 196 1010!', C.cuffS); line('30 960, 20 1006, 32 1048', 14, RIM); }); edge(cuff, 4.6, mix(C.cuffS, '#140c1c', 0.5));
  // shirt with the collar undone, tie pulled loose
  const shirt = '372 814!, 440 930, 520 990, 600 950, 652 820!, 720 1000, 724 1520!, 520 1520!, 480 1100, 420 960!', V = mix(C.shirtS, '#2a2038', 0.55); fill(shirt, C.shirt); inside(shirt, () => { fill('372 814!, 440 940, 530 1060, 566 1150!, 552 1160, 566 1520!, 440 1520!', C.shirtS); fill('664 830!, 700 960, 686 1520!, 780 1520!', C.shirtS); fill('646 1090!, 664 1180, 650 1320!, 652 1190!', C.shirtS); });
  const chest = '446 870!, 520 1020, 572 1068!, 604 1010, 632 860!, 540 920!'; fill(chest, LIT); inside(chest, () => { cel('430 850!, 512 900!, 546 960, 562 1010, 574 1080!, 500 1030!', SHD); line('564 930, 566 980, 574 1030', [0.4, 4, 0.6], ACC); }); line('474 918, 512 934, 546 936', [0.4, 3.2, 0.4], K); line('586 934, 610 926, 628 908', [0.4, 3, 0.4], K);
  const tie = '570 1102!, 610 1100!, 640 1200, 652 1520!, 548 1520!, 562 1190!', tk = '560 1064!, 588 1054, 616 1062!, 612 1104!, 566 1106!', TQ = mix(C.tieS, '#1a0a18', 0.5);
  fill(tie, C.tie); inside(tie, () => { fill('556 1090!, 624 1090!, 620 1118!, 592 1130, 598 1210, 588 1520!, 530 1520!', C.tieS); }); edge(tie, 3.6, TQ); fill(tk, C.tie); inside(tk, () => fill('556 1050!, 580 1050!, 576 1080, 586 1112!, 556 1112!', C.tieS)); edge(tk, 3.6, TQ);
  const c1 = '376 764!, 370 840, 420 944, 508 1056!, 526 1086!, 542 1006, 488 912, 422 838!', c2 = '642 794!, 666 860, 660 956, 612 1064!, 604 1000, 616 920, 626 846!';
  fill(c1, C.shirt); inside(c1, () => { fill('376 750!, 420 850, 476 922, 534 1020!, 500 990, 430 916, 386 850!', C.shirtS); line('376 764, 370 840, 420 944', [2, 6, 1], RIM); }); edge(c1, 4, V); fill(c2, C.shirt); inside(c2, () => fill('640 780!, 616 850, 600 1000, 612 1070!, 632 960, 642 870!', C.shirtS)); edge(c2, 3.6, V);
  // the wide brown lapels
  const l1 = '340 776!, 292 834, 282 920, 326 1036, 400 1160, 450 1520!, 556 1520!, 536 1160, 480 1040, 410 940, 366 846!', l2 = '654 798!, 722 826, 772 894, 794 1000, 772 1130, 732 1520!, 680 1520!, 706 1130, 700 1000, 672 880!', LQ = mix(C.lapelS, '#140a16', 0.6);
  fill(l1, C.lapel); inside(l1, () => { fill('340 776!, 366 846, 410 940, 480 1040, 536 1160, 556 1520!, 510 1520!, 470 1190, 400 1060, 392 1080!, 340 950, 322 860!', C.lapelS); line('340 776, 292 834, 282 920, 326 1036', [2, 7, 6, 1], RIM); }); edge(l1, 5, LQ);
  fill(l2, C.lapel); inside(l2, () => { fill('654 798!, 672 880, 700 1000, 706 1130, 680 1520!, 704 1520!, 742 1130, 736 1000!, 720 960, 704 880!', C.lapelS); line('722 826, 772 894, 794 1000, 774 1120', [1, 7, 6, 1], LAMP); }); edge(l2, 4.6, LQ);
}
