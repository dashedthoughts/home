// The expressways between the maps, standing up: portals, the roof over the ramp, what hangs in the tunnel, the signs, and the barrier that
// shuts the slip road in every mode but free drive. The asphalt, walls and lamps of a link road are drawn by track3d.js with all the others.
//
// Nothing here knows which maps there are. It reads links (build.js) and place (each map's own name), so a fourth map needs no change here.
// In the tube everything repeats every BEAT metres and carries the same words in both drawings of it: whoever drives one way reads the name of
// the map ahead, whoever comes the other way reads the name of the one behind. So one drawing can be changed for the other while you are in it.
import * as THREE from 'three';
import { links, main, map, paths, sample, inTunnel, WALL, SCENE } from '../track/circuit.js';
import { BEAT } from '../track/build.js';
import { signMaterial, structMaterial } from './lib.js';
import { box, mat, beam, rgb, panel, quad, signBatch, structBatch } from './batch.js';
import { putPost } from './posts.js';
import { gantry } from './track3d.js';

const DARK = [0.03, 0.031, 0.04], CONC = [0.075, 0.074, 0.078], ROOF = [0.05, 0.051, 0.056], STEEL = [0.07, 0.072, 0.08], AMB = rgb('#ffb35c', 0.9), RED = [0.5, 0.03, 0.03], WHITE = [0.5, 0.5, 0.48];
const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif', EN = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif';

/** green boards for each place (drawn 114 high, kept 98 high so that four places fit): with an arrow either way for the gantry, without one for the tunnel, and the plain word for the barrier */
function boards(places) {
  const W = 1024, H = 512, c = document.createElement('canvas'), uv = {}, cells = []; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); let px = 0, py = 0;
  const cell = (name, w, h, draw) => { if (px + w > W) { px = 0; py += h + 4; } cells.push([px, py, w, h, draw]); uv[name] = [(px + 1) / W, 1 - (py + h - 1) / H, (px + w - 1) / W, 1 - (py + 1) / H]; px += w + 4; };
  const txt = (s, x, y, size, font, max) => { g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 ${size}px ${font}`; while (g.measureText(s).width > max && size > 12) g.font = `700 ${(size -= 2)}px ${font}`; g.fillText(s, x, y); };
  for (const p of places) for (const arrow of [1, -1, 0]) cell(`${['left', 'to', 'right'][arrow + 1]}-${p.id}`, 338, 98, (w, h) => {
    g.fillStyle = '#0b5a3c'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#eef6f0'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
    if (arrow) { g.save(); g.translate(44, h / 2); g.rotate(arrow * 0.7); g.beginPath(); g.moveTo(0, -32); g.lineTo(23, -5); g.lineTo(8, -5); g.lineTo(8, 31); g.lineTo(-8, 31); g.lineTo(-8, -5); g.lineTo(-23, -5); g.fill(); g.restore(); }
    const x = arrow ? 82 : 26; txt(p.jp, x, 38, 34, JP, w - x - 20); txt(p.name, x, 80, 40, EN, w - x - 20);
  });
  cell('shut', 338, 98, (w, h) => { g.fillStyle = '#121214'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb21a'; txt('通行止', 26, 38, 36, JP, w - 50); txt('ROAD CLOSED', 26, 80, 40, EN, w - 50); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const paint = () => { for (const [x, y, w, h, draw] of cells) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.scale(1, h / 114); draw(w, 114); g.restore(); } tex.needsUpdate = true; };
  paint(); for (const f of ['700 34px "Noto Sans JP"', '700 40px Rajdhani']) if (document.fonts && !document.fonts.check(f, f.includes('JP') ? '東京' : 'A')) document.fonts.load(f, f.includes('JP') ? '東京鈴鹿凧湾' : 'A').then(paint).catch(() => {});
  return { tex, uv };
}

const frame = (path, s) => { const o = sample(path, s, {}), c = Math.cos(o.h), n = Math.sin(o.h); return { ...o, at: (x, y = 0, f = 0) => [o.x + c * x + n * f, o.y + y, o.z + n * x - c * f] }; };

/**
 * ground(x, z) = how high the land is there. In steps, like everything that is built while you drive.
 * -> the meshes of the barrier, to be shown only while the link roads are closed
 */
export function* buildLinks({ S, add, addBatch, ground }) {
  const shut = []; if (!links.length || paths.length <= links.length) return shut;
  const mine = { id: map.id, ...map.place }, B = boards([mine, ...links.map((l) => ({ id: l.to, name: l.name, jp: l.jp }))]), T = signBatch(), Q = structBatch(), W2 = signBatch(); yield;
  for (const l of links) for (const way of [l.out, l.in]) {
    const away = way === l.out, path = way.path, ahead = away ? l.to : map.id, behind = away ? map.id : l.to, [t0, t1] = path.TUN[0], b0 = path.tube[0];
    // ---- the portal: lit round its edge, the name of the place over it. dir = which way you go in
    { const f = frame(path, path.mouth), b = S.at(f.x, f.z), dir = away ? 1 : -1, w = f.wl + 0.8, face = dir > 0 ? f.h : f.h + Math.PI;
      for (const k of [-1, 1]) { box(b, mat(...f.at(k * (w + 2.35), 3.1), 4.4, 9, 2.4, f.h), CONC); /* a hand behind the tiles, not level with them */ box(b, mat(...f.at(k * (w + 0.12), 3, dir * -1.3), 0.16, 5.9, 0.2, f.h), AMB, 0.5); }
      box(b, mat(...f.at(0, 7.2), w * 2 + 8.8, 2.5, 2.4, f.h), CONC); box(b, mat(...f.at(0, 5.95, dir * -1.3), w * 2 + 0.4, 0.16, 0.2, f.h), AMB, 0.5);
      panel(T.at(f.x, f.z), B.uv[`to-${dir > 0 ? ahead : behind}`], ...f.at(0, 7.25, dir * -1.3), 5.4, 1.82, face, 1.1); }
    // ---- until it is under the ground, the ramp has a roof and sides of its own
    for (let s = t0; s < t1; s += 8) {
      const a = frame(path, s), c = frame(path, Math.min(t1, s + 8)); if (Math.max(ground(a.x, a.z) - a.y, ground(c.x, c.z) - c.y) > 7.2) continue;
      const b = S.at(a.x, a.z), w = a.wl + 1.7, r = (p, x, y) => p.at(x, y); quad(b, r(a, -w, 6.7), r(a, w, 6.7), r(c, w, 6.7), r(c, -w, 6.7), ROOF); quad(b, r(a, w, -1), r(c, w, -1), r(c, w, 6.7), r(a, w, 6.7), CONC); quad(b, r(c, -w, -1), r(a, -w, -1), r(a, -w, 6.7), r(c, -w, 6.7), CONC);
    }
    // ---- in the tunnel, every BEAT: the name of the place, two pairs of fans, a phone
    for (let s = b0 - Math.ceil(b0 / BEAT) * BEAT; s < path.L; s += BEAT) {
      const hung = s + 30, fans = [s + 15, s + 45], phone = s + 4; if (s < t0) continue;
      if (hung > t0 + 20 && hung < t1) { const f = frame(path, hung), b = S.at(f.x, f.z), g = T.at(f.x, f.z);
        panel(g, B.uv[`to-${ahead}`], ...f.at(0, 5.08, -0.08), 3.3, 1.1, f.h, 1.0); panel(g, B.uv[`to-${behind}`], ...f.at(0, 5.08, 0.08), 3.3, 1.1, f.h + Math.PI, 1.0);
        for (const x of [-1.2, 1.2]) beam(b, ...f.at(x, 5.5), ...f.at(x, 5.95), 0.07, STEEL); }
      for (const q of fans) if (q > t0 + 6 && q < t1 - 4) { const f = frame(path, q), b = S.at(f.x, f.z); for (const x of [-0.75, 0.75]) { box(b, mat(...f.at(x, 5.4), 0.95, 0.72, 3.4, f.h), [0.1, 0.1, 0.105]); box(b, mat(...f.at(x, 5.4, -1.72), 0.7, 0.5, 0.06, f.h), DARK); box(b, mat(...f.at(x, 5.4, 1.72), 0.7, 0.5, 0.06, f.h), DARK); } }
      if (phone > t0 + 6) { const f = frame(path, phone), b = S.at(f.x, f.z), x = -(f.wl + WALL + 0.16); box(b, mat(...f.at(x, 1.5), 0.24, 1.9, 1.1, f.h), [0.02, 0.1, 0.06]); box(b, mat(...f.at(x + 0.1, 2.2), 0.14, 0.42, 1, f.h), rgb('#4dffa6', 0.9), 0.35); }
    }
    yield;
    // ---- where it leaves the lap, or joins it. Somebody coming the other way round finds a way out here too, so both ends are signed both ways
    const s = way.s, o = frame(main, s), sd = Math.sign(way.o), nose = sd * ((sd < 0 ? o.bl : o.br) + 0.9), k = away ? 1 : -1, roof = inTunnel(0, s - k * 62), edge = way.o + sd * way.w, b = S.at(o.x, o.z);
    putPost(add, { s, foot: o.at(nose, 0, k * 1.2), h: o.h });
    if (!roof) gantry(S, T, s - k * 62, [[B.uv[`${sd * k > 0 ? 'right' : 'left'}-${l.to}`], sd * 0.45, 6.6]], edge, !away);
    else { const f = frame(main, s - k * 84), h = f.h + (away ? 0 : Math.PI), x = sd * 3; panel(T.at(f.x, f.z), B.uv[`${sd * k > 0 ? 'right' : 'left'}-${l.to}`], ...f.at(x, 5.02, k * -0.08), 4.2, 1.4, h, 1.05); for (const u of [-1.6, 1.6]) beam(b, ...f.at(x + u, 5.6), ...f.at(x + u, 5.95), 0.07, STEEL); } // under a tunnel's roof it hangs from that, a little earlier
    // ---- shut: a row of plastic barriers along the lane you may not use, two lamps, two words
    const J = (q) => Math.max(0, Math.min(main.n, Math.round((((q % main.L) + main.L) % main.L) / main.ds))), open = sd < 0 ? main.openL : main.openR, wall = sd < 0 ? main.shutL : main.shutR, gone = (q) => open[J(q)] - wall[J(q)];
    if (SCENE?.pass) { // on a mountain at night: the same steel rail goes on along the edge of the road, with one small board on it and one amber lamp
      const P = (q, e, y) => { const f = frame(main, q); return f.at(sd * (wall[J(q)] + WALL + e), y); }, RAIL = [0.17, 0.172, 0.17]; let n = 0;
      for (let q = s - k * 92; k * (s + k * 14 - q) > 0; q += k * 2.1) { if (gone(q) < 0.5) continue; const f = frame(main, q), c = Q.at(f.x, f.z), r = q + k * 2.1; for (const [e0, y0, e1, y1] of [[0.06, 0.42, 0, 0.52], [0, 0.52, 0.08, 0.6], [0.08, 0.6, 0, 0.68], [0, 0.68, 0.06, 0.78]]) quad(c, P(q, e0, y0), P(r, e0, y0), P(r, e1, y1), P(q, e1, y1), RAIL); if (n++ % 2 === 0) beam(c, ...P(q, 0.16, -0.6), ...P(q, 0.16, 0.74), 0.13, STEEL); }
      const q = s - k * 26, f = frame(main, q), c = Q.at(f.x, f.z), e = 0.7; panel(W2.at(f.x, f.z), B.uv.shut, ...((p) => [p[0], p[1], p[2]])(P(q, e, 1.5)), 2.1, 0.7, f.h + (k > 0 ? 0 : Math.PI), 0.3); for (const u of [-0.8, 0.8]) { const p = P(q, e + u, -0.5); beam(c, ...p, p[0], p[1] + 2.0, p[2], 0.08, STEEL); }
      box(c, mat(...P(q, e, 2.02), 0.2, 0.26, 0.2, f.h), rgb('#ff9a1f', 0.8), 0.35);
    } else {
    let n = 0; for (let q = s - k * 92; k * (s + k * 14 - q) > 0; q += k * 2.1) { if (gone(q) < 0.5) continue; const f = frame(main, q), x = sd * (wall[J(q)] + WALL + 0.25), c = Q.at(f.x, f.z), col = n++ % 2 ? RED : WHITE; box(c, mat(...f.at(x, 0.42), 0.5, 0.86, 2.0, f.h), col); if (n % 6 === 0) box(c, mat(...f.at(x, 1.0), 0.2, 0.26, 0.2, f.h), rgb('#ff9a1f', 1), 0.6); }
    { const f = frame(main, s - k * 22), x = sd * (wall[J(s - k * 22)] + 3.4), p = f.at(x, 1.7, 0); for (const back of [0, 1]) panel(W2.at(p[0], p[2]), B.uv.shut, ...f.at(x, 1.7, back ? 0.06 : -0.06), 3.3, 1.1, f.h + (back ? Math.PI : 0), 1.1); for (const u of [-1.2, 1.2]) beam(Q.at(p[0], p[2]), ...f.at(x + u, 0), ...f.at(x + u, 1.4), 0.1, STEEL); }
    }
    yield;
  }
  const M = signMaterial(B.tex); addBatch(T, M);
  for (const m of [...Q.meshes(structMaterial({ side: THREE.DoubleSide })), ...W2.meshes(M)]) { shut.push(m); add(m); }
  return shut;
}
