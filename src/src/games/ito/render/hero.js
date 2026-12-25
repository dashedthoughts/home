// The courier in motion. The figure is sculpted and baked (figure.js, courier.json); here it is posed and played.
// Poses are targets for springs, the hips first and the hands last, so every state breaks through the body into the next. The run is
// solved with two-bone legs from the metres actually covered, so a planted foot stays planted.
import * as THREE from 'three';
import { joinFigure, buildOf, HEAD_SIZE, ARM, figureMaterials, ghostMaterials, faceTexture, BIND_INV } from './figure.js';
import { B, NB, UA, LA, UL, LL, FOOT, HIPX, HIPY, HIPJ, SHX, SHY, SPINE, CHEST, NECK, HEAD, BIND } from './rig.js';
import { IX, NP, POSE, MIRROR, RUN, WALK, sample, LEAD } from './poses.js';
import { shared } from './materials.js';
import COURIER from './courier.json';
import HEAD_ from './head-courier.json';
import HAIR from './hair-courier.json';
import { MODE } from '../sim/physics.js';

export const SC = 1.34; // a little larger than life: the courier has to read against a whole city
const STAND = HIPY - 0.012; // hips above the ground, knees not quite locked
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const FLIPS = [['tuck', 1, 0, 0, 1], ['layout', -1, 0, 0, 1], ['twist', 0, 1, 0, 1], ['star', 0, 0, 1, 1], ['tuck', -1, 0, 0, 1], ['layout', 0, 1, 0.001, 1]]; // pose, axis

// a grown man's build: a little broader across the shoulders than the figure was sculpted
const WIDE = 0.02, figure = () => { const g = joinFigure([COURIER, HEAD_, HAIR]), at = g.attributes; buildOf(at.position.array, at.aA.array, at.aW.array, at.position.count, 0.12, 0.03); return g; };
const small = new THREE.Matrix4(), SHORT = new THREE.Vector3(1, ARM, 1);
const ARC = [[-1.05, 'swCatch'], [-0.7, 'swDown'], [-0.3, 'swArch'], [0.04, 'swLow'], [0.46, 'swUp'], [0.98, 'swHang']]; // angle on the thread, below the anchor = 0
export function createHero(scene, opts = {}) {
  const ghost = !!opts.ghost, XYZ = ['x', 'y', 'z'], pt = new THREE.Vector3();
  const bones = Array.from({ length: NB }, () => new THREE.Matrix4()), skin = Array.from({ length: NB }, () => new THREE.Matrix4()), uB = { value: skin };
  const geo = opts.geometry || figure(), face = ghost ? null : faceTexture({ fine: true, eye: 0.92, brow: 1.2 }, Math.min(innerWidth, innerHeight) > 500 ? 1024 : 512);
  const mats = ghost ? ghostMaterials(uB) : figureMaterials(uB, undefined, face, true), U = mats.uniforms;
  const mesh = new THREE.Mesh(geo, mats.body); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);

  // ---- scarf: two tails, a chain in the wind, simulated around the neck so speed never blows it up ----
  const SN = 18, SEG = 0.125, tails = ghost ? [] : [0, 1].map((k) => ({ len: k ? 12 : SN, off: k ? 0.05 : -0.045, p: Array.from({ length: SN }, (_, i) => new THREE.Vector3(0, -0.02 * i, -SEG * i * 0.4)), v: Array.from({ length: SN }, () => new THREE.Vector3()) }));
  const SUB = 4, SR = (SN - 1) * SUB + 1, sPos = new Float32Array(2 * SR * 2 * 3), sNor = new Float32Array(2 * SR * 2 * 3), sSt = new Float32Array(2 * SR * 2 * 2), sIdx = [];
  tails.forEach((t, k) => { const m = (t.len - 1) * SUB + 1; for (let i = 0; i < m; i++) { const a = (k * SR + i) * 2; sSt.set([i / m, -1, i / m, 1], a * 2); if (i < m - 1) sIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute('normal', new THREE.BufferAttribute(sNor, 3)); sGeo.setAttribute('aS', new THREE.BufferAttribute(sSt, 2)); sGeo.setIndex(sIdx);
  const scarf = ghost ? null : new THREE.Mesh(sGeo, mats.cloth); if (scarf) { scarf.frustumCulled = false; scarf.matrixAutoUpdate = false; scene.add(scarf); }

  // ---- state ----
  const cur = Float32Array.from(POSE.idle), vel = new Float32Array(NP), tgt = new Float32Array(NP);
  const q = new THREE.Quaternion(), tq = new THREE.Quaternion(), fq = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const up = new THREE.Vector3(), fw = new THREE.Vector3(), rt = new THREE.Vector3(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), eul = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const root = new THREE.Vector3(), handL = new THREE.Vector3(), handR = new THREE.Vector3(), neckW = new THREE.Vector3(), acc = new THREE.Vector3(), lastV = new THREE.Vector3(), side = new THREE.Vector3(), wind = new THREE.Vector3(), spine = new THREE.Vector3(), eye = new THREE.Vector3(), perp = new THREE.Vector3(), flow = new THREE.Vector3();
  let visible = true, init = false, lift = 0, phase = 0, lastGait = 0, flipT = 9, flipK = 0, lastSwing = 9, aim = 0, packA = 0, packV = 0, packB = 0, packW = 0, sAcc = 0, bob = 0, name = 'idle', crouch = 1, blink = 0, lee = 1;

  // two-bone leg in the hips' own fore-aft plane: ankle target (z forward, y down from the hip joint) -> hip pitch, knee, ankle
  function leg(z, y, i, foot, toe) {
    const d = Math.min(UL + LL - 0.003, Math.max(0.22, Math.hypot(z, y)));
    const kn = Math.PI - Math.acos(Math.max(-1, Math.min(1, (UL * UL + LL * LL - d * d) / (2 * UL * LL))));
    const a = Math.acos(Math.max(-1, Math.min(1, (UL * UL + d * d - LL * LL) / (2 * UL * d))));
    const hip = -Math.atan2(z, -y) - a; tgt[i] = hip - tgt[IX.h]; tgt[i + 3] = kn; tgt[i + 4] = foot - (hip + kn); tgt[i + 5] = -toe;
  }
  const footOf = (K, f, st, zc, zt) => { // stance: straight back under the body; swing: along the drawn path
    if (f < st) { const u = f / st, o = sample(K, 1), a = o[1], c0 = o[2], b = sample(K, 0); S4[0] = zc + (zt - zc) * u; S4[1] = a + (b[1] - a) * Math.max(0, u - 0.62) / 0.38 - Math.sin(Math.PI * Math.min(1, u * 1.3)) * 0.004; S4[2] = u < 0.18 ? c0 * (1 - u / 0.18) : u > 0.55 ? b[2] * Math.pow((u - 0.55) / 0.45, 1.4) : 0; S4[3] = u > 0.55 ? b[3] * ((u - 0.55) / 0.45) : 0; }
    else { const o = sample(K, (f - st) / (1 - st)); S4[0] = o[0]; S4[1] = o[1]; S4[2] = o[2]; S4[3] = o[3]; }
    return S4;
  };
  const S4 = new Float64Array(4), SA = new Float64Array(4);
  function stride(ph, sp) {
    const L = 1.25 + sp * 0.2, k = ease((sp - 2.6) / 6.5), K = Math.min(1, sp / 15), TAU = Math.PI * 2, c = Math.cos(ph * TAU), cl = Math.cos((ph - 0.06) * TAU);
    const zc = 0.29 + 0.08 * k, zt = -0.3 - 0.17 * k, st = Math.min(0.6, ((zc - zt) * SC) / L);
    tgt[IX.h] = 0.03 + 0.15 * k; tgt[IX.h + 1] = -c * (0.1 + 0.14 * k); tgt[IX.h + 2] = Math.sin(ph * TAU) * (0.05 + 0.03 * k);
    tgt[IX.s] = 0.03 + 0.12 * k; tgt[IX.s + 1] = c * 0.1; tgt[IX.s + 2] = -Math.sin(ph * TAU) * 0.05;
    tgt[IX.c] = 0.02 + 0.08 * k; tgt[IX.c + 1] = cl * (0.12 + 0.26 * k); tgt[IX.c + 2] = -Math.sin(ph * TAU) * 0.04;
    tgt[IX.n] = -0.04 - 0.27 * k; tgt[IX.n + 1] = -cl * (0.08 + 0.18 * k); tgt[IX.n + 2] = 0;
    for (const [d, i] of [[0, IX.l], [0.5, IX.r]]) { const f = (ph + d) % 1; const a = footOf(WALK, f, st, zc, zt); SA.set(a); const b = footOf(RUN, f, st, zc, zt); leg(SA[0] + (b[0] - SA[0]) * k, SA[1] + (b[1] - SA[1]) * k, i, SA[2] + (b[2] - SA[2]) * k, SA[3] + (b[3] - SA[3]) * k); tgt[i + 1] = 0; tgt[i + 2] = (d ? 1 : -1) * 0.045 * k; }
    for (const [sg, i, w] of [[1, IX.L, cl], [-1, IX.R, -cl]]) { // arms against the legs; bent and driving in a sprint, loose in a walk
      const fwd = Math.max(0, -w), bk = Math.max(0, w);
      tgt[i] = 0.06 + w * (0.32 + 0.62 * K) + bk * 0.25 * k; tgt[i + 1] = -sg * fwd * 0.38 * k; tgt[i + 2] = sg * (0.12 + 0.14 * k + bk * 0.14 * k); tgt[i + 3] = -sg * 0.25 * k; tgt[i + 4] = -0.35 - 1.05 * k - fwd * 0.5 * k - fwd * 0.2; tgt[i + 5] = 0.1; tgt[i + 6] = 0.35 + 0.5 * k;
    }
    bob = -Math.cos((ph - st * 0.5) * 2 * TAU) * (0.016 + 0.03 * k) - 0.012 - 0.03 * k;
  }
  const use = (k, m = false) => { tgt.set(m ? MIRROR[k] : POSE[k]); name = k; };
  const mix = (a, b, k, m) => { const A = m ? MIRROR[a] : POSE[a], Bq = m ? MIRROR[b] : POSE[b]; for (let i = 0; i < NP; i++) tgt[i] = A[i] + (Bq[i] - A[i]) * k; name = k < 0.5 ? a : b; };

  function pose(pl, sp, t) {
    bob = 0;
    const hs = Math.hypot(pl.vx, pl.vz);
    switch (pl.mode) {
      case MODE.SWING: { // key poses by where the body is on its arc, so that it never stops moving: catch, fall, hips through, squeeze, kick out, hang
        const m = pl.hand < 0, dx = hs > 2 ? pl.vx / hs : Math.sin(pl.yaw), dz = hs > 2 ? pl.vz / hs : Math.cos(pl.yaw), a = Math.atan2((pl.x - pl.ax) * dx + (pl.z - pl.az) * dz, Math.max(1, pl.ay - pl.y));
        let k = 0; while (k < ARC.length - 2 && a > ARC[k + 1][0]) k++; const A = ARC[k], C = ARC[k + 1]; mix(A[1], C[1], ease((a - A[0]) / (C[0] - A[0])), m);
        if (pl.lineT < 0.26) { const c = m ? MIRROR.swCatch : POSE.swCatch, e = 1 - ease(pl.lineT / 0.26); for (let i = 0; i < NP; i++) tgt[i] += (c[i] - tgt[i]) * e; }
        const w = Math.sin(t * 5) * 0.07, w2 = Math.sin(t * 5 - 1.1) * 0.08; tgt[IX.l] += w * 0.6; tgt[IX.r] -= w * 0.6; tgt[IX.l + 3] += w2; tgt[IX.r + 3] -= w2; tgt[(m ? IX.R : IX.L)] += w2; return 10; }
      case MODE.WALL: if (pl.wallUp) { use('wallUp'); const c = Math.sin(phase * Math.PI * 2); tgt[IX.l] -= c * 0.8; tgt[IX.r] += c * 0.8; tgt[IX.l + 3] += c * 0.4; tgt[IX.r + 3] -= c * 0.4; tgt[IX.L] += c * 0.5; tgt[IX.R] -= c * 0.5; } else stride(phase, Math.max(9, sp * 0.7)); name = 'wall'; return 34;
      case MODE.ZIP: use('zip'); return 14;
      case MODE.GROUND:
        if (pl.rollT > 0) { use('tuck'); return 26; }
        if (pl.stage === 'lookout') { use('lookout'); tgt[IX.c] += Math.sin(t * 1.6) * 0.018; tgt[IX.n + 1] += Math.sin(t * 0.37) * 0.16; tgt[IX.n] += Math.sin(t * 0.61) * 0.03; tgt[IX.L + 5] += Math.sin(t * 1.6) * 0.03; return 7; }
        if (pl.landT < 0.2 && pl.impact > 8 && hs < 8) { use('land', pl.side < 0); return 30; }
        if (pl.landT < 0.42 && pl.impact > 8 && hs < 3) { use('settle', pl.side < 0); return 13; }
        if (hs > 0.9) { stride(phase, hs); name = 'run'; return 30; }
        if (pl.zBox >= 0 && pl.zBox === pl.roof) { use('perch', pl.side < 0); tgt[IX.c] += Math.sin(t * 1.7) * 0.02; tgt[IX.n + 1] += Math.sin(t * 0.45) * 0.4; return 11; }
        use('idle'); { const b = Math.sin(t * 1.7); tgt[IX.c] += b * 0.018; tgt[IX.L + 2] += b * 0.012; tgt[IX.n + 1] += Math.sin(t * 0.43) * 0.35; tgt[IX.h + 2] += Math.sin(t * 0.5) * 0.015; } return 8;
      default:
        if (pl.vaultT < 0.28) { use('vault', pl.side < 0); return 22; }
        if (pl.dashT < 0.28) { use('dash', pl.side < 0); return 22; }
        if (pl.dive) { use('dive'); tgt[IX.l + 3] += Math.sin(t * 11) * 0.05; tgt[IX.r + 3] += Math.sin(t * 9) * 0.05; return 13; }
        if (flipT < 0.84 && flipK > 0) { if (flipT < 0.17) { use('soar', pl.side < 0); return 12; } use(FLIPS[(flipK - 1) % 6][0]); return 15; } // two drawings of letting go before the turn
        { const k = Math.max(0, Math.min(1, (pl.vy + 7) / 14)); mix('fall', 'soar', ease(k), pl.side < 0); const w = Math.sin(t * 8); tgt[IX.L] += w * 0.09; tgt[IX.R] -= w * 0.07; tgt[IX.L + 4] += Math.sin(t * 8 - 0.9) * 0.1; tgt[IX.l + 3] += Math.sin(t * 5) * 0.09; tgt[IX.r + 3] -= Math.sin(t * 5 + 0.7) * 0.09; return 9; }
    }
  }
  function orient(pl, sp) {
    const hs = Math.hypot(pl.vx, pl.vz);
    fw.set(Math.sin(pl.yaw), 0, Math.cos(pl.yaw));
    switch (pl.mode) {
      case MODE.SWING: up.set(pl.ax - pl.x, pl.ay - pl.y, pl.az - pl.z).normalize(); up.y += 0.25; if (sp > 3) fw.set(pl.vx, pl.vy, pl.vz); break;
      case MODE.ZIP: up.set(pl.zx - pl.x, pl.zy - pl.y + 6, pl.zz - pl.z); if (hs > 1) fw.set(pl.vx, 0, pl.vz); break;
      case MODE.WALL: if (pl.wallUp) { up.set(pl.wnx * 0.25, 1, pl.wnz * 0.25); fw.set(-pl.wnx, 0, -pl.wnz); } else up.set(pl.wnx * 0.95, 0.75, pl.wnz * 0.95); break;
      case MODE.GROUND: up.set(pl.vx * 0.006, 1, pl.vz * 0.006); break;
      default:
        if (pl.dive || pl.pull > 0) { const k = pl.dive ? 1 : pl.pull / 0.5; up.set((pl.vx / sp) * k, (pl.vy / sp) * k + (1 - k) * 1.2, (pl.vz / sp) * k); if (pl.dive) { v.copy(up); fw.set(v.x * -v.y + fw.x * 0.35, -(1 - v.y * v.y) - 0.1, v.z * -v.y + fw.z * 0.35); } }
        else up.set(pl.vx * 0.013, 1, pl.vz * 0.013);
    }
    up.normalize(); fw.addScaledVector(up, -fw.dot(up));
    if (fw.lengthSq() < 1e-4) { fw.set(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)); fw.addScaledVector(up, -fw.dot(up)); }
    fw.normalize(); rt.crossVectors(up, fw).normalize(); m4.makeBasis(rt, up, fw); tq.setFromRotationMatrix(m4);
  }

  // forward kinematics: parent matrix -> child at offset with euler rotation
  const mk = (out, parent, x, y, z, rx, ry, rz) => { eul.set(rx, ry, rz, 'YXZ'); qa.setFromEuler(eul); v.set(x, y, z); out.compose(v, qa, one); out.premultiply(parent); };
  const base = new THREE.Matrix4(), scl = new THREE.Vector3(SC, SC, SC), tw4 = new THREE.Matrix4();
  // point an arm bone straight at a world target, k = how much
  function aimArm(ua, la, ha, fi, wx, wy, wz, k) {
    v.setFromMatrixPosition(bones[ua]); v2.set(v.x - wx, v.y - wy, v.z - wz).normalize(); // the arm's own +y points away from the target
    m4.extractRotation(bones[ua]); qa.setFromRotationMatrix(m4); up.set(0, 1, 0).applyQuaternion(qa); qb.setFromUnitVectors(up, v2); qb.multiply(qa); qa.slerp(qb, k);
    bones[ua].compose(v, qa, scl); mk(bones[la], bones[ua], 0, -UA * ARM, 0, -0.06, 0, 0); mk(bones[ha], bones[la], 0, -LA * ARM, 0, 0.04, 0, 0); void fi;
  }
  const arm = (i, s, ua, la, ha, fi) => {
    const c = cur, up1 = Math.max(0, Math.min(1, (-c[i] - 1.1) / 1.6)) + Math.max(0, Math.min(1, (Math.abs(c[i + 2]) - 1.2) / 1.2)) * 0.7, l = Math.min(1, up1); // the shoulder rides up with the arm
    mk(bones[ua], bones[B.chest], s * (SHX - 0.012 + WIDE - l * 0.02), SHY - CHEST - 0.02 + l * 0.075, -0.01 + l * 0.012, c[i], c[i + 1], c[i + 2]); if (c[i + 3]) { tw4.makeRotationY(c[i + 3]); bones[ua].multiply(tw4); }
    mk(bones[la], bones[ua], 0, -UA * ARM, 0, c[i + 4], 0, 0); mk(bones[ha], bones[la], 0, -LA * ARM, 0, c[i + 5], 0, 0); mk(bones[fi], bones[ha], 0, -0.086, 0, 0, 0, -s * c[i + 6]);
  };
  const legs = (i, s, ul, ll, ft, to) => { const c = cur; mk(bones[ul], bones[B.hips], s * HIPX, HIPJ - HIPY, 0, c[i], c[i + 1], c[i + 2]); mk(bones[ll], bones[ul], 0, -UL, 0, c[i + 3], 0, 0); mk(bones[ft], bones[ll], 0, -LL, 0, c[i + 4], 0, 0); mk(bones[to], bones[ft], 0, -0.05, 0.098, c[i + 5], 0, 0); };

  return {
    geometry: geo, root, uniforms: U,
    get pose() { return name; },
    get phase() { return phase; },
    reset() { init = false; },
    update(pl, x, y, z, t, dt) {
      dt = Math.min(dt, 0.1);
      const sp = Math.hypot(pl.vx, pl.vy, pl.vz) || 1e-3, hs = Math.hypot(pl.vx, pl.vz);
      // stride phase from metres covered: no skating
      const g = pl.gait || 0; let dg = g - lastGait; if (dg < 0 || dg > 8) dg = 0; lastGait = g;
      phase = (phase + dg / (pl.mode === MODE.WALL && !pl.wallUp ? 2.4 + sp * 0.24 : 1.25 + (pl.mode === MODE.WALL ? Math.max(9, sp * 0.7) : hs) * 0.2)) % 1;
      if (pl.releaseT < lastSwing && pl.flip > 0) { flipT = 0; flipK = pl.flip; }
      lastSwing = pl.releaseT;
      flipT += pl.mode === MODE.AIR && !pl.dive ? dt : dt * 3;
      const w = pose(pl, sp, t); orient(pl, sp);
      if (!init) { cur.set(tgt); vel.fill(0); q.copy(tq); lift = 0; }
      for (let s = 0, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; s < n; s++) for (let i = 0; i < NP; i++) { const wi = name === 'run' || name === 'wall' ? w * (0.6 + 0.4 * LEAD[i]) : w * LEAD[i], z2 = i >= IX.L && i < IX.l ? 1.7 : 2; vel[i] += ((tgt[i] - cur[i]) * wi * wi - z2 * wi * vel[i]) * h; cur[i] += vel[i] * h; } // arms a touch under-damped: they overshoot and settle
      q.slerp(tq, init ? 1 - Math.exp(-dt * (pl.mode === MODE.GROUND ? 16 : pl.mode === MODE.WALL ? 14 : 8)) : 1);
      fq.copy(q);
      const fl = FLIPS[(Math.max(1, flipK) - 1) % 6];
      if (flipK > 0 && flipT < 0.94) { const a = ease((flipT - 0.08) / 0.84) * Math.PI * 2; v.set(fl[1], fl[2], fl[3]).normalize(); qa.setFromAxisAngle(v, a); fq.multiply(qa); }
      if (pl.mode === MODE.GROUND && pl.rollT > 0) { qa.setFromAxisAngle(v.set(1, 0, 0), (1 - pl.rollT / 0.5) * Math.PI * 2); fq.multiply(qa); }
      // hips above the ground when standing, the body's middle on the physics point when flying
      const ground = pl.mode === MODE.GROUND, want = name === 'perch' ? 0.4 : name === 'land' ? 0.42 : pl.rollT > 0 ? 0.42 : name === 'settle' ? 0.76 : 1;
      crouch += (want - crouch) * (init ? 1 - Math.exp(-dt * (want < crouch ? 34 : 9)) : 1);
      const wl = ground ? -0.55 + STAND * SC * crouch : pl.mode === MODE.WALL ? 0.05 : -0.12;
      lift += (wl - lift) * (init ? 1 - Math.exp(-dt * (ground ? 26 : 12)) : 1);
      root.set(x, y + lift + bob * SC, z);
      base.compose(root, fq, scl);
      const c = cur;
      mk(bones[B.hips], base, 0, 0, 0, c[0], c[1], c[2]);
      mk(bones[B.spine], bones[B.hips], 0, SPINE - HIPY, 0, c[3], c[4], c[5]);
      mk(bones[B.chest], bones[B.spine], 0, CHEST - SPINE, 0, c[6], c[7], c[8]);
      mk(bones[B.neck], bones[B.chest], 0, NECK - CHEST, -0.015, c[9] * 0.45, c[10] * 0.4, c[11] * 0.4);
      mk(bones[B.head], bones[B.neck], 0, HEAD - NECK, 0.01, c[9] * 0.55, c[10] * 0.6, c[11] * 0.6); bones[B.head].scale(v2.setScalar(HEAD_SIZE));
      arm(IX.L, 1, B.uaL, B.laL, B.haL, B.fiL); arm(IX.R, -1, B.uaR, B.laR, B.haR, B.fiR);
      if (name === 'lookout') bones[B.haL].scale(v2.setScalar(0.01)); // in the pocket
      legs(IX.l, 1, B.ulL, B.llL, B.ftL, B.toL); legs(IX.r, -1, B.ulR, B.llR, B.ftR, B.toR);
      // the hand on the thread really is on the thread
      const hold = pl.mode === MODE.SWING || pl.mode === MODE.ZIP; aim += ((hold ? 1 : 0) - aim) * (1 - Math.exp(-dt * 18));
      if (hold && aim > 0.02) { const Rh = pl.mode === MODE.ZIP || pl.hand > 0, ax = pl.mode === MODE.ZIP ? pl.zx : pl.ax, ay = pl.mode === MODE.ZIP ? pl.zy + 1 : pl.ay, az = pl.mode === MODE.ZIP ? pl.zz : pl.az; if (Rh) aimArm(B.uaR, B.laR, B.haR, B.fiR, ax, ay, az, aim); else aimArm(B.uaL, B.laL, B.haL, B.fiL, ax, ay, az, aim); const s = Rh ? -1 : 1; mk(bones[Rh ? B.fiR : B.fiL], bones[Rh ? B.haR : B.haL], 0, -0.086, 0, 0, 0, -s * 1.5); }
      handL.set(-0.02, -0.075, 0).applyMatrix4(bones[B.haL]); handR.set(0.02, -0.075, 0).applyMatrix4(bones[B.haR]);
      // the parcel swings on its sling
      acc.set(pl.vx - lastV.x, pl.vy - lastV.y, pl.vz - lastV.z).multiplyScalar(1 / Math.max(dt, 1e-3)); lastV.set(pl.vx, pl.vy, pl.vz); if (!init || acc.length() > 400) acc.set(0, 0, 0);
      qa.copy(fq).invert(); v.copy(acc).applyQuaternion(qa); for (let k = Math.max(1, Math.ceil(dt * 90)), hh = dt / k; k > 0; k--) { packV += (-packA * 160 - packV * 13 + v.y * 0.4 + (name === 'run' ? Math.sin(phase * Math.PI * 4) * 11 : 0)) * hh; packA = Math.max(-0.3, Math.min(0.4, packA + packV * hh)); packW += (-packB * 160 - packW * 13 - v.x * 0.3) * hh; packB = Math.max(-0.3, Math.min(0.3, packB + packW * hh)); }
      { const o = BIND.pack.o, r = BIND.pack.r; mk(bones[B.pack], bones[B.chest], o[0], o[1] - CHEST, o[2], r[0] + Math.max(-0.05, packA), 0, r[2] + packB); }
      if (pl.given) bones[B.pack].scale(v2.set(0.001, 0.001, 0.001));
      for (let k = 0; k < NB; k++) skin[k].multiplyMatrices(bones[k], BIND_INV[k]);
      for (const k of [B.uaL, B.laL, B.uaR, B.laR]) skin[k].multiplyMatrices(small.copy(bones[k]).scale(SHORT), BIND_INV[k]);
      { const c = bones[B.chest].elements, H = (b) => { const a = bones[b].elements, d = (a[4] * c[4] + a[5] * c[5] + a[6] * c[6]) / (Math.hypot(a[4], a[5], a[6]) * Math.hypot(c[4], c[5], c[6])), k = Math.max(0, Math.min(1, (d - 0.72) / 0.26)); return k * k * (3 - 2 * k); }; U.uHang.value.set(H(B.uaL), H(B.uaR)).multiplyScalar(1.7); }
      mesh.visible = visible;
      // ---- hair, hem and scarf in the wind (hair and flutter are held for two drawings, like the rest of a drawn film) ----
      wind.set(-pl.vx, -pl.vy, -pl.vz); if (pl.stage === 'lookout') { const s = U.uSun.value, g = 6.5 + Math.sin(t * 0.7) * 1.6; wind.set(-s.z * g, 2.2, s.x * g); } const wk = Math.min(1, sp / 26);
      v.copy(wind).multiplyScalar((0.2 * SC * (0.35 + 0.65 * wk)) / Math.max(sp, 9)); if (sp < 4) { v.x += 0.035 * Math.sin(t * 0.9); v.z += 0.03 * Math.cos(t * 0.7); v.y += 0.012; }
      flow.lerp(v, init ? 1 - Math.exp(-dt * 9) : 1); U.uFlow.value.copy(flow); U.uT.value = Math.floor(t * 12) / 12;
      if (U.uBlink) { blink = (t % 3.7 < 0.13 || (t % 11.3 > 5 && t % 11.3 < 5.12)) ? 1 : 0; U.uBlink.value = blink; }
      if (!ghost) {
        neckW.set(0.012, -0.055, -0.1).applyMatrix4(bones[B.neck]);
        side.set(1, 0, 0).applyQuaternion(fq); spine.set(0, 1, 0).applyQuaternion(fq);
        sAcc = Math.min(0.1, sAcc + dt); lee += ((pl.mode === MODE.SWING ? pl.hand : Math.sign(lee) || 1) - lee) * (1 - Math.exp(-dt * 2.5)); const blow = lee * sp * 0.34, h = 1 / 90, calm = 1 - Math.min(1, sp / 12);
        while (sAcc >= h) {
          sAcc -= h;
          for (const T of tails) for (let i = 1; i < T.len; i++) {
            const p = T.p[i], u = T.v[i], f = Math.sin(t * 9.5 - i * 0.62 + T.off * 40) * Math.min(1, sp / 14), wob = Math.sin(t * 1.9 - i * 0.42 + T.off * 30) * calm;
            const drag = 4.4; // the cloth settles into the wind, never outruns it
            u.x += ((wind.x + side.x * (f * 5 + wob * 0.9 + T.off * sp * 3 + blow) + calm * 1.5) - u.x) * drag * h; u.y += ((wind.y + f * 3.2 + sp * 0.07 + calm * (0.9 + wob * 0.7)) - u.y) * drag * h - 13 * h; u.z += ((wind.z + side.z * (f * 5 + wob * 0.9 + T.off * sp * 3 + blow) - calm * 0.7) - u.z) * drag * h;
            // off the head and the parcel: down one side of the back, never along the middle of it
            if (sp > 6) { const al = p.dot(spine), sd = p.dot(side) * lee, room = 0.3 + T.off * 1.4 * lee; if (al < 0.55 && al > -1.25 && sd < room) u.addScaledVector(side, lee * (room - sd) * 260 * Math.min(1, i / 3) * h); }
            p.addScaledVector(u, h);
          }
          for (const T of tails) { T.p[0].set(side.x * T.off, side.y * T.off, side.z * T.off); for (let it = 0; it < 2; it++) for (let i = 1; i < T.len; i++) { v.subVectors(T.p[i], T.p[i - 1]); const L = v.length() || 1e-4, S = SEG * SC; if (L > S) { const ox = T.p[i].x, oy = T.p[i].y, oz = T.p[i].z; T.p[i].copy(T.p[i - 1]).addScaledVector(v, S / L); T.v[i].x += ((T.p[i].x - ox) / h) * 0.5; T.v[i].y += ((T.p[i].y - oy) / h) * 0.5; T.v[i].z += ((T.p[i].z - oz) / h) * 0.5; const sv = T.v[i].length(); if (sv > 60) T.v[i].multiplyScalar(60 / sv); } } if (ground) for (let i = 1; i < T.len; i++) { const gy = y - 0.5 - neckW.y; if (T.p[i].y < gy) T.p[i].y = gy; } }
        }
        tails.forEach((T, k) => { const m = (T.len - 1) * SUB; for (let j = 0; j <= m; j++) {
          const i = Math.min(T.len - 2, Math.floor(j / SUB)), u = j / SUB - i, P0 = T.p[Math.max(0, i - 1)], P1 = T.p[i], P2 = T.p[i + 1], P3 = T.p[Math.min(T.len - 1, i + 2)], f = j / m, s = j / SUB, w0 = (k ? 0.045 : 0.058) * SC * (0.5 + 0.5 * Math.min(1, s / 4)) * (1 - 0.35 * f * f), o = (k * SR + j) * 6;
          for (const e of XYZ) { const a = P0[e], b = P1[e], c1 = P2[e], d = P3[e]; pt[e] = 0.5 * (2 * b + (c1 - a) * u + (2 * a - 5 * b + 4 * c1 - d) * u * u + (3 * b - a - 3 * c1 + d) * u * u * u); v[e] = 0.5 * (c1 - a + 2 * (2 * a - 5 * b + 4 * c1 - d) * u + 3 * (3 * b - a - 3 * c1 + d) * u * u); }
          v.normalize(); v2.copy(side).addScaledVector(v, -side.dot(v)); if (v2.lengthSq() < 0.01) v2.set(0, 1, 0).addScaledVector(v, -v.y); v2.normalize(); const tw = Math.sin(t * 4.2 - s * 0.42 + k) * 0.55 * Math.min(1, s / 3); up.crossVectors(v, v2); v2.multiplyScalar(Math.cos(tw)).addScaledVector(up, Math.sin(tw));
          const px = neckW.x + pt.x, py = neckW.y + pt.y, pz = neckW.z + pt.z, cp = shared.uCamPos.value; // cloth never turns quite edge on to the eye: a drawn ribbon has no gaps
          eye.set(cp.x - px, cp.y - py, cp.z - pz); const thin = Math.min(0.05, eye.length() * 0.0026); eye.normalize(); let wd = w0; perp.crossVectors(v, eye); if (perp.lengthSq() > 0.02) { perp.normalize(); const c0 = v2.dot(perp), c1 = Math.max(Math.abs(c0), 0.42); v2.addScaledVector(perp, c1 - c0); wd = Math.max(w0, thin / c1); }
          up.crossVectors(v, v2).normalize();
          sPos[o] = px - v2.x * wd; sPos[o + 1] = py - v2.y * wd; sPos[o + 2] = pz - v2.z * wd; sPos[o + 3] = px + v2.x * wd; sPos[o + 4] = py + v2.y * wd; sPos[o + 5] = pz + v2.z * wd;
          for (const e of [0, 3]) { sNor[o + e] = up.x; sNor[o + e + 1] = up.y; sNor[o + e + 2] = up.z; }
        } });
        sGeo.attributes.position.needsUpdate = true; sGeo.attributes.normal.needsUpdate = true;
      }
      init = true;
    },
    // how much of the low sun reaches them, eased
    sunlit(k, dt) { if (U.uSelf) U.uSelf.value += (k - U.uSelf.value) * Math.min(1, dt * 7); },
    handWorld(s, out) { return out.copy(s > 0 ? handR : handL); },
    footWorld(s, out) { return out.setFromMatrixPosition(bones[s > 0 ? B.ftL : B.ftR]); },
    headWorld(out) { return out.set(0, 0.1, 0).applyMatrix4(bones[B.head]); },
    setVisible(on) { visible = on; mesh.visible = on; if (scarf) scarf.visible = on; },
    dispose() { scene.remove(mesh); if (scarf) scene.remove(scarf); if (!opts.geometry) geo.dispose(); mats.body.dispose(); mats.cloth?.dispose(); face?.dispose(); sGeo.dispose(); },
  };
}
