// RIN · bike courier. Chin down, eyes up from under the peak, already sure how this ends.
function paint(T) {
  srand(11); const { layer, put } = T, g = layer();
  const pose = { yaw: 31, pitch: 11, roll: 7, cx: 478, cy: 440, S: 196 }, pr = T.space(pose), hd = T.head({ chinW: 0.86, jaw: -0.035, len: -0.06, lip: 1.2, nose: 0.84, cheek: 0.95 });
  const Lt = { key: [0.62, 0.42, 0.62], rim: [-0.86, 0.2, -0.2], a: 0.36, b: 0.6, c: 0.88, soft: 0.085 }, LINE = '#4a1a34';
  const skin = { deep: '#4a2440', shade: '#8d4a5a', half: '#cf7c62', light: '#f3b58c', bright: '#ffdcb0', rim: '#4fc6c4' };
  const lime = T.mat('#a9b536', '#3c4a3a', { bright: rgb('#eee27a'), deep: rgb('#171d2c') }), dark = T.mat('#3d3a5e', '#1b1833', { bright: rgb('#d09a78') }), tee = T.mat('#4a3f5c', '#1d1830'), orange = T.mat('#e57430', '#6f2a36'), white = T.mat('#efe8e0', '#7d7898');
  const tn = (C, o = {}) => T.tones(C, { ...Lt, ...o }), tone = tn(skin);
  const hair = { deep: '#120b22', shade: '#23173e', mid: '#38275c', tip: '#6d3f82', light: '#cfa6d8', rim: '#59d0d0' };

  // ---- the ponytail, thrown back by the wind
  const back = layer(); for (const [S, o] of [
    ['300 380 40, 250 430 70, 226 560 70, 214 690 46, 178 820 1', { n: 90, cut: 0.6 }], ['300 380 30, 262 450 40, 250 560 34, 250 660 22, 226 750 1', { n: 40 }],
    ['300 350 56, 215 370 96, 160 500 104, 146 670 76, 84 880 1', { n: 130, cut: 0.6 }], ['300 330 56, 196 318 100, 104 430 116, 66 600 84, -10 790 1', { n: 140, cut: 0.6 }], ['298 366 30, 214 400 44, 176 540 44, 158 700 26, 128 800 1', { n: 50 }],
    ['290 326 30, 186 290 50, 80 366 56, 30 500 40, -40 610 1', { n: 70, rim: 1 }], ['290 340 26, 190 336 34, 112 470 36, 100 620 24, 40 740 1', { n: 44 }], ['300 390 18, 270 470 20, 236 600 18, 190 740 12, 200 860 1', { n: 24 }], ['290 330 14, 190 316 20, 130 420 20, 60 520 14, 10 680 1', { n: 22 }],
  ]) T.lock(back, S.split(',').map((q) => q.trim().split(' ').map(Number)), hair, { band: [0.24, 0.08], side: -1, w: 1.7, ...o });
  T.edge(back, '#0e0820', 0.8); put(g, back);

  // ---- neck
  const neck = T.puff('352 520!, 356 640, 350 740, 300 830!, 420 1010, 560 1000, 610 820!, 560 770, 540 690, 556 600!', tn(skin, { a: 0.42, b: 0.66 }), { r: 30, amp: 46, folds: [['392 640, 440 750, 512 872', 20, 6, 12], ['540 850, 580 838, 610 826', 16, 5, 7], ['500 880, 440 862, 380 850', 14, 3, 7], ['505 800, 520 850, 520 890', 20, -4, 10]], occ: (x, y) => 0.95 * (1 - sm(-14, 14, y - (760 + (x - 540) * -0.22 + 20 * Math.sin(x * 0.02)))) });
  const body = layer(); T.edge(neck, LINE, 1); put(body, neck);

  // ---- clothes: dark shirt, lime shell, white band, orange strap
  const shirt = T.puff('386 850!, 450 905, 530 926, 590 890, 612 846!, 680 1110!, 400 1110!', tn(tee), { r: 24, amp: 50, folds: [['400 880, 470 936, 540 950, 600 912', 12, 14, 3], ['470 1000, 500 1050, 505 1110', 14, -10, 6]] }); T.shadowOn(shirt, neck, -6, 22, 10, '#0d0818', 0.8); T.edge(shirt, '#120a20', 1); put(body, shirt);
  const coat = T.puff('340 806!, 250 848, 160 884, 84 960, 40 1110!, 520 1110!, 500 1010, 430 912!', tn(lime), { r: 46, amp: 105, folds: [['210 960, 236 1040, 226 1110', 16, -26, 5], ['230 950, 262 1030, 256 1110', 14, 20, 6], ['330 900, 372 980, 380 1090', 14, -18, 5], ['120 960, 100 1030, 110 1110', 12, -14, 6], ['300 850, 260 900, 250 960', 12, -14, 7], ['420 960, 452 1030, 460 1110', 10, 16, 4]] });
  T.soft(coat, curve(pts('40 1030!, 150 1052, 246 1040!, 250 1078!, 150 1090, 30 1070!'), true), '#8b86a8', 1, 0.5); T.soft(coat, curve(pts('90 1040!, 160 1052, 200 1048!, 200 1084!, 90 1080!'), true), '#c9bfc4', 0.7, 6); T.edge(coat, '#1d1426', 1.2);
  const far = T.puff('604 836!, 690 862, 776 902, 830 980, 850 1110!, 610 1110!, 620 1000, 640 930!', tn(lime, { a: 0.2, b: 0.44 }), { r: 40, amp: 80, folds: [['760 950, 742 1030, 750 1110', 14, -20, 5], ['690 890, 676 990, 690 1110', 6, -16, 2]] }); T.soft(far, curve(pts('706 868!, 742 884!, 734 1000, 742 1110!, 700 1110!, 696 1000!'), true), '#f3e4cc', 0.95, 0.6); T.edge(far, '#1d1426', 1.2); put(body, far); put(body, coat);
  const strap = T.puff('222 862!, 282 838!, 392 940, 500 1040, 556 1110!, 470 1110!, 350 990!', tn(orange), { r: 9, amp: 14 }); T.line(strap, curve(pts('236 862, 356 976, 486 1110')), 1.6, '#ffd0a0', 0.5); T.line(strap, curve(pts('276 848, 392 950, 542 1108')), 1.6, '#ffd0a0', 0.6); T.edge(strap, '#3a1220', 1.1); { const q = layer(); T.shadowOn(coat, strap, 5, 9, 5, '#2a2a2c', 0.6); put(body, coat); } put(body, strap);
  const colR = T.puff('566 742!, 610 748, 646 790, 654 870, 626 990!, 604 930, 588 880, 566 806!', tn(lime, { a: 0.12, b: 0.4 }), { r: 16, amp: 30, folds: [['590 760, 612 850, 622 960', 8, -10, 3]] }); T.edge(colR, '#1d1426', 1.2); put(body, colR);
  const colL = T.puff('344 676!, 306 720, 300 790, 340 870, 420 950, 498 1040!, 494 960, 452 880, 404 800, 372 730!', tn(lime), { r: 20, amp: 46, folds: [['330 730, 350 820, 440 920, 494 1010', 10, -14, 4], ['316 780, 360 870, 420 930', 8, 10, 4]] }); T.shadowOn(colL, neck, 16, 6, 8, '#2c2f38', 0.25); T.edge(colL, '#1d1426', 1.2); put(body, colL);

  for (const [q, w] of [['668 918, 710 936, 780 950, 822 960', 1.6]]) { T.line(body, curve(pts(q)), w, '#232a30', 0.8); T.line(body, curve(pts(q)).map((p) => [p[0], p[1] + 3]), 1, '#e6e08a', 0.35); }
  T.dusk(body, 560, 880, 160, 1110, '#141028', 0.72); T.air(body, 760, 900, 190, 150, '#ff9a3c', 0.25, 'source-atop'); { const q = T.move(body, 1.14, 0, 0, 470, 1110); T.shadowOn(back, q, 0, -10, 14, '#0a0618', 0.5); put(g, q); }

  // ---- ear, behind the cheek
  const ear = T.puff('352 420!, 326 392, 298 402, 296 446, 312 490, 334 520, 352 512!', tn(skin, { a: 0.35 }), { r: 8, amp: 16, folds: [['342 412, 316 408, 310 446, 330 492', 7, -14, 3]] }); T.edge(ear, LINE, 1); put(g, ear);
  T.poly(g, curve([[330, 526], [337, 533], [330, 541], [323, 533]], true), '#c9d640'); T.poly(g, curve([[331, 528], [334, 531], [331, 534], [328, 531]], true), '#fffbe0');

  // ---- the face and its light, the peak's shadow across the brow
  const G = T.gbuf(); T.surf(G, pr, hd.fn, 220, 260, 1);
  const f = T.shade(G, (n, u, v, id, x, y) => { const q = hd.fn(u, v), e = sm(-0.035, 0.035, q[1] - (0.2 + 0.05 * q[0] - 0.05 * q[0] * q[0] + 0.03 * (fbm(x * 0.03, 3) - 0.5))); return tone(n, x, y, e * 0.62 + hd.noseLift(q[0], q[1])); });
  const C = { socket: '#8a3f50', lid: '#a04c56', shadow: '#a0525c', white: '#efe2da', iris: ['#5a1f10', '#c8641a', '#f5a52e', '#ffe48a'], ink: '#1c0a1c', cast: '#5a3868', wet: '#ffe9d8', line: '#7c2f3c', lashC: '#1d1024', brow: '#241732', browL: '#4c3458', lip: ['#8c2f42', '#c9545c', '#f59a86'], mouth: '#4c1428', nos: '#9a4450' };
  const F = Face(T, f, hd, pr, C);
  F.air(-0.5, -0.33, 0.3, 0.16, '#e0563f', 0.35); F.air(0.52, -0.33, 0.24, 0.14, '#ee6a4c', 0.35); F.air(0, -0.45, 0.12, 0.1, '#e8694c', 0.3);
  F.nose({ near: -1 }); F.lips({ x: -0.015, up: [0.09, 0.04], full: 1.0, w: 0.235 });
  const eye = { hu: 0.122, hl: 0.08, tilt: 0.075, look: [0.035, 0.03], r: 0.145, w: 0.258, y: -0.02, pu: 0.4, lash: 1.12 };
  F.eye({ ...eye, side: -1 }); F.eye({ ...eye, side: 1, look: [0.03, 0.03], lash: 0.95 });
  F.brow('-0.13 0.13, -0.34 0.2, -0.56 0.25, -0.76 0.18', [0.06, 0.085, 0.06, 0.01], 260); F.brow('0.13 0.14, 0.34 0.23, 0.55 0.28, 0.72 0.22', [0.06, 0.085, 0.06, 0.01], 260);
  // the plaster
  { const c = F.cv('-0.66 -0.35!, -0.42 -0.42!, -0.4 -0.335!, -0.64 -0.265!', true, 6), q = layer(); T.poly(q, c, '#e9cfb4'); T.soft(q, F.cv('-0.575 -0.37!, -0.49 -0.395!, -0.475 -0.315!, -0.56 -0.29!', true, 6), '#c99a80', 0.9, 0.8); T.rim(q, '#fff2dc', -2, 3, 1.2, 0.7); T.shadowOn(f, q, -2, 3, 2, '#7a3546', 0.55); T.edge(q, LINE, 0.7); put(f, q, 1, 'source-atop'); }
  T.edge(f, LINE, 1.1);

  // ---- helmet
  const dot3 = T.dot;
  const R = [1.1, 1.1, 1.26], cc = [0, 0.4, -0.14], az = (u) => (u - 0.5) * 2 * Math.PI, rimY = (a) => { const c = Math.cos(a); return c > 0 ? mix(0.3, 0.58, sm(0, 0.8, c)) : mix(0.3, -0.12, sm(0, 1, -c)); };
  const dome = (u, v, up = 0) => { const a = az(u), p0 = Math.asin((rimY(a) - cc[1]) / R[1]), p = mix(p0, Math.PI / 2 - 0.001, v), x = Math.sin(a) * Math.cos(p) * R[0], k = 1 + up + 0.02 * sm(0.24, 0.2, Math.abs(x)) + 0.012 * Math.exp(-(((Math.abs(x) - 0.62) / 0.05) ** 2)); return [x * k, cc[1] + Math.sin(p) * R[1] * k, cc[2] + Math.cos(a) * Math.cos(p) * R[2] * k]; };
  const pk = (u, v, dy = 0) => { const a = (u - 0.5) * 2 * 1.12, e = dome(0.5 + a / (2 * Math.PI), 0.02), L = 0.6 * Math.pow(Math.max(0, Math.cos(a * 1.4)), 0.62); return [e[0] + Math.sin(a) * L * v * 0.55, e[1] + 0.02 - dy - (0.1 * v * v + 0.16 * a * a * v) * (L / 0.6), e[2] + Math.cos(a * 0.6) * L * v]; };
  const Gc = T.gbuf(); T.surf(Gc, pr, (u, v) => dome(u, v), 260, 150, 1); T.surf(Gc, pr, (u, v) => pk(u, v), 160, 50, 2, -1); T.surf(Gc, pr, (u, v) => pk(u, v, 0.045), 160, 50, 3);
  const td = tn(dark, { a: 0.42, b: 0.72, c: 0.9, wob: 0.35 }), tl = tn(lime, { wob: 0.4 }), slot = (x, z, x0, z0, z1) => (1 - sm(0.03, 0.05, Math.abs(x - x0))) * sm(z0, z0 + 0.06, z) * (1 - sm(z1 - 0.06, z1, z));
  const cap = T.shade(Gc, (n, u, v, id, x, y) => { if (id === 3) return rgb('#2a3226'); if (id === 2) return mixc(tl(n, x, y, 0.42 * (1 - sm(0, 0.3, v)) + 0.3 * sm(0.4, 0.1, u)), '#fff0b0', 0.5 * sm(0.93, 0.98, v) * sm(0.3, 0.6, u)); const q = dome(u, v), X = Math.abs(q[0]), z = q[2] - 0.5 * (q[1] - 1); let c = X < 0.2 ? tl(n, x, y) : td(n, x, y); c = mixc(c, '#0c0818', 0.8 * Math.exp(-(((X - 0.2) / 0.012) ** 2))); const s = Math.max(slot(X, z, 0.41, -0.1, 0.42), slot(X, z, 0.41, 0.52, 0.9), slot(X, z, 0.8, 0.05, 0.6)); c = mixc(c, '#090614', s); const gl = Math.exp(-(((dot3(n, [0.42, 0.62, 0.66]) - 0.985) / 0.012) ** 2)); if (X >= 0.2) c = mixc(c, '#ffd9a8', 0.55 * gl * (1 - s)); if (id === 1) c = mixc(c, '#0c0818', 0.55 * (1 - sm(0.02, 0.05, v))); return c; });
  T.edge(cap, '#0f0a1e', 1.2);

  // ---- hair out of the cap: swept back at the temple, a loose lock, a few strands over the brow
  const side = layer(), LK = (S, o) => T.lock(side, S.split(',').map((q) => q.trim().split(' ').map(Number)), hair, { band: [0.45, 0.1], rim: 0, ...o });
  LK('420 300 60, 360 350 74, 310 380 60, 268 366 40', { n: 60, tip: 0.2 }); LK('372 310 60, 316 350 80, 270 360 60, 250 340 40', { n: 60, tip: 0.2, rim: 1 });
  LK('404 300 40, 372 390 44, 350 480 34, 356 590 24, 338 700 3', { n: 46, side: 1 }); LK('384 310 30, 350 400 32, 334 500 26, 330 610 16, 300 690 2', { n: 34, side: 1, rim: 1 }); LK('420 300 24, 400 380 24, 376 470 18, 384 560 12, 402 630 2', { n: 26 });
  T.shadowOn(f, side, 7, 10, 7, '#5c2444', 0.75);
  const fr = layer(), LF = (S, o) => T.lock(fr, S.split(',').map((q) => q.trim().split(' ').map(Number)), hair, { band: [0.4, 0.13], n: 22, ...o });
  LF('470 300 40, 436 356 40, 420 420 26, 430 480 12, 446 520 1', { n: 40 }); LF('500 300 34, 474 356 28, 462 410 14, 470 452 1'); LF('590 300 34, 604 362 26, 600 420 16, 580 480 8, 566 512 1', { n: 30 }); LF('560 300 26, 580 356 20, 584 400 10, 574 440 1'); LF('640 300 34, 672 364 26, 690 440 18, 684 510 10, 694 560 1', { n: 30 });
  T.shadowOn(f, fr, 5, 13, 5, '#5c2444', 0.8); 
  put(g, f); put(g, side); put(g, fr); { const q = layer(); put(q, g); T.shadowOn(q, cap, 2, 16, 8, '#160a26', 0.7); put(g, q); } put(g, cap);
  // flyaways
  for (const s of ['430 380, 410 470, 424 560, 404 640', '300 330, 190 262, 90 290, 6 380', '290 340, 170 300, 80 360, 20 480', '680 420, 704 480, 694 560, 716 600', '262 480, 262 600, 226 700, 240 790', '350 560, 330 640, 336 700, 316 750']) T.hair(g, s, rnd() < 0.4 ? '#8d6fb4' : '#2c1e4e', rr(0.8, 1.4));
  T.finish(g); return g.c;
}
