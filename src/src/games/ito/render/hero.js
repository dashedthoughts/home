// The courier: an original design. Ink-dark cropped hair, a big yellow jacket, indigo trousers, white trainers, a long red
// scarf (the thread), and a parcel on the back tied up with red string.
// One merged mesh, one draw call: every vertex belongs to one of 15 bones. Poses are targets for springs, so every state
// flows into the next; the run is solved with two-bone legs from the metres actually covered, so planted feet stay planted.
import * as THREE from 'three';
import { shared, GLSL_COMMON, additive } from './materials.js';
import { propBuilder } from './build.js';
import { MODE } from '../sim/physics.js';

const SC = 1.32; // a little larger than life: the courier has to read against a whole city
const UA = 0.3, LA = 0.29, UL = 0.4, LL = 0.42, HIPH = 0.89; // limb lengths, standing hip height
const C = { skin: '#f3c79f', hair: '#2a1a3a', jacket: '#ffcf2e', trim: '#fff6e0', pants: '#3d3a9c', shoe: '#fffaf0', sole: '#ff4a55', glove: '#2a1a3a', cuff: '#ff4a55', parcel: '#d9a066', string: '#e8263f', tag: '#fffaf0', eye: '#2a1a3a', blush: '#ff9a8a' };
const B = { hips: 0, spine: 1, head: 2, uaL: 3, laL: 4, uaR: 5, laR: 6, ulL: 7, llL: 8, ftL: 9, ulR: 10, llR: 11, ftR: 12, pack: 13 }, NB = 14;
const ID = { skin: 0, hair: 1, jacket: 2, pants: 3, shoe: 4, sole: 5, parcel: 6, string: 7, glove: 8, armL: 9, armR: 10, legL: 11, trim: 12, eye: 13, scarf: 14 };

function buildGeometry() {
  const p = propBuilder(), a = (g, c, b, id, o) => p.add(g, C[c], { b, id, ...o });
  // hips and jacket hem
  a('ball', 'pants', B.hips, ID.pants, { s: [0.185, 0.15, 0.15] });
  a('cyl', 'jacket', B.hips, ID.jacket, { s: [0.215, 0.17, 0.175], p: [0, 0.07, 0] });
  a('cyl', 'trim', B.hips, ID.trim, { s: [0.222, 0.035, 0.182], p: [0, -0.015, 0] });
  // torso: fuller at the shoulders
  a('cap', 'jacket', B.spine, ID.jacket, { s: [0.2, 0.17, 0.165], p: [0, 0.2, 0] });
  a('ball', 'jacket', B.spine, ID.jacket, { s: [0.245, 0.15, 0.17], p: [0, 0.33, 0] });
  a('box', 'trim', B.spine, ID.trim, { s: [0.035, 0.36, 0.03], p: [0, 0.2, 0.16] });
  a('ball', 'jacket', B.spine, ID.jacket, { s: [0.17, 0.09, 0.13], p: [0, 0.42, -0.07], r: [0.4, 0, 0] }); // hood, down
  for (const s of [-1, 1]) a('box', 'string', B.spine, ID.string, { s: [0.045, 0.36, 0.03], p: [s * 0.13, 0.25, 0.15], r: [0.1, 0, s * 0.06] }); // straps
  // neck, head, face, hair
  a('cyl', 'skin', B.head, ID.skin, { s: [0.07, 0.14, 0.07], p: [0, 0.03, 0] });
  a('ball', 'skin', B.head, ID.skin, { s: [0.17, 0.185, 0.17], p: [0, 0.2, 0.01] });
  a('ball', 'hair', B.head, ID.hair, { s: [0.195, 0.19, 0.19], p: [0, 0.245, -0.035] });
  for (const [x, y, z, rx, rz, l] of [[0, 0.36, 0.12, 1.15, 0, 0.17], [-0.09, 0.34, 0.12, 1.3, 0.5, 0.16], [0.09, 0.34, 0.12, 1.25, -0.45, 0.17], [-0.15, 0.24, 0.02, 2.7, 0.35, 0.2], [0.15, 0.24, 0.02, 2.7, -0.35, 0.2], [0, 0.42, -0.08, -0.5, 0.12, 0.17], [0.1, 0.4, -0.1, -0.9, -0.5, 0.16], [-0.1, 0.4, -0.09, -0.8, 0.5, 0.17], [0, 0.2, -0.2, -2.3, 0, 0.18], [0.1, 0.2, -0.18, -2.3, -0.3, 0.17], [-0.1, 0.2, -0.18, -2.3, 0.3, 0.17]]) a('cone', 'hair', B.head, ID.hair, { s: [0.075, l, 0.075], p: [x, y, z], r: [rx, 0, rz] });
  for (const s of [-1, 1]) { a('ball', 'eye', B.head, ID.eye, { s: [0.022, 0.036, 0.015], p: [s * 0.062, 0.19, 0.172] }); a('ball', 'blush', B.head, ID.skin, { s: [0.03, 0.017, 0.012], p: [s * 0.1, 0.145, 0.148] }); a('ball', 'skin', B.head, ID.skin, { s: [0.03, 0.045, 0.03], p: [s * 0.172, 0.19, 0] }); }
  a('ball', 'string', B.head, ID.string, { s: [0.135, 0.062, 0.13], p: [0, 0.05, 0.005] }); // scarf wrap
  // arms: puffy sleeves, red cuffs, gloves
  for (const [u, l, id, s] of [[B.uaL, B.laL, ID.armL, 1], [B.uaR, B.laR, ID.armR, -1]]) {
    a('ball', 'jacket', u, id, { s: [0.105, 0.105, 0.105], p: [0, -0.01, 0] }); a('cap', 'jacket', u, id, { s: [0.082, 0.13, 0.082], p: [0, -UA * 0.52, 0] });
    a('ball', 'jacket', l, id, { s: [0.083, 0.083, 0.083] }); a('cap', 'jacket', l, id, { s: [0.076, 0.1, 0.076], p: [0, -LA * 0.4, 0] });
    a('cyl', 'cuff', l, ID.string, { s: [0.08, 0.05, 0.08], p: [0, -LA * 0.76, 0] }); a('ball', 'glove', l, ID.glove, { s: [0.068, 0.082, 0.06], p: [0, -LA - 0.02, 0.005] }); a('ball', 'glove', l, ID.glove, { s: [0.024, 0.045, 0.024], p: [-s * 0.05, -LA + 0.01, 0.035] });
  }
  // legs: straight trousers with a cuff, chunky shoes
  for (const [u, l, f, id] of [[B.ulL, B.llL, B.ftL, ID.legL], [B.ulR, B.llR, B.ftR, ID.pants]]) {
    a('ball', 'pants', u, id, { s: [0.108, 0.108, 0.108] }); a('cap', 'pants', u, id, { s: [0.095, 0.2, 0.1], p: [0, -UL * 0.5, 0] });
    a('ball', 'pants', l, id, { s: [0.09, 0.09, 0.092] }); a('cyl', 'pants', l, id, { s: [0.088, LL * 0.74, 0.09], p: [0, -LL * 0.4, 0] }); a('cyl', 'trim', l, ID.trim, { s: [0.094, 0.045, 0.096], p: [0, -LL * 0.79, 0] }); a('cyl', 'skin', l, ID.skin, { s: [0.05, 0.12, 0.05], p: [0, -LL * 0.88, 0] });
    a('ball', 'shoe', f, ID.shoe, { s: [0.084, 0.078, 0.15], p: [0, -0.005, 0.045] }); a('ball', 'shoe', f, ID.shoe, { s: [0.074, 0.08, 0.08], p: [0, 0.02, -0.03] }); a('box', 'sole', f, ID.sole, { s: [0.165, 0.04, 0.32], p: [0, -0.06, 0.04] }); a('box', 'string', f, ID.string, { s: [0.09, 0.02, 0.05], p: [0, 0.066, 0.075] });
  }
  // the parcel: a big soft box, string both ways, a bow and an address tag
  a('box', 'parcel', B.pack, ID.parcel, { s: [0.44, 0.42, 0.26], p: [0, 0, -0.15] });
  a('box', 'string', B.pack, ID.string, { s: [0.45, 0.035, 0.27], p: [0, 0.01, -0.15] }); a('box', 'string', B.pack, ID.string, { s: [0.035, 0.43, 0.27], p: [0, 0, -0.15] });
  for (const s of [-1, 1]) { a('ball', 'string', B.pack, ID.string, { s: [0.075, 0.05, 0.03], p: [s * 0.07, 0.035, -0.295], r: [0, 0, s * 0.5] }); a('box', 'string', B.pack, ID.string, { s: [0.028, 0.13, 0.014], p: [s * 0.045, -0.055, -0.292], r: [0, 0, s * 0.35] }); }
  a('box', 'tag', B.pack, ID.trim, { s: [0.13, 0.08, 0.012], p: [0.13, -0.12, -0.286], r: [0, 0, -0.15] });
  return p.geometry(true);
}

const VERT = /* glsl */ `
  attribute vec3 aCol; attribute float aId; attribute float aBone; uniform mat4 uB[${NB}];
  varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vI;
  void main() { mat4 b = uB[int(aBone + 0.5)]; vN = normalize(mat3(viewMatrix) * mat3(b) * normal); vec4 mv = viewMatrix * b * vec4(position, 1.0); vV = -mv.xyz; vC = aCol; vI = aId; gl_Position = projectionMatrix * mv; }`;
const SHADE = /* glsl */ `
  vec3 shade(vec3 base, vec3 n, vec3 v) {
    float band = cel(dot(n, normalize(vec3(-0.5, 0.7, 0.5))));
    vec3 tint = mix(vec3(1.0), (uAmb + uKey * 0.6) / 0.95, 0.35);
    vec3 c = base * tint * (band > 0.9 ? 1.06 : band > 0.5 ? 0.84 : 0.6);
    c = mix(c, c * vec3(0.6, 0.5, 0.75), halftone(gl_FragCoord.xy, band > 0.9 ? 0.0 : band > 0.5 ? 0.14 : 0.38, uDot * 0.75));
    float rim = 1.0 - max(dot(n, normalize(v)), 0.0);
    return mix(c, vec3(1.0, 0.97, 0.88), step(0.8, rim) * 0.7);
  }`;

export function heroMaterials(uB) {
  const body = new THREE.ShaderMaterial({ uniforms: { ...shared, uB }, vertexShader: VERT, fragmentShader: /* glsl */ `${GLSL_COMMON}${SHADE} varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vI; void main() { gl_FragColor = vec4(shade(vC, normalize(vN), vV), (232.0 + vI) / 255.0); }` });
  const scarf = new THREE.ShaderMaterial({ uniforms: { ...shared }, side: THREE.DoubleSide, vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vN = mat3(viewMatrix) * normal; vec4 mv = viewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }', fragmentShader: /* glsl */ `${GLSL_COMMON}${SHADE} varying vec3 vN; varying vec3 vV; void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(mix(shade(vec3(0.9, 0.1, 0.2), n, vec3(0.0, 0.0, 1.0)), vec3(0.93, 0.13, 0.23), 0.8), ${232 + ID.scarf}.0 / 255.0); }` });
  return { body, scarf };
}
function ghostBody(uB) {
  return new THREE.ShaderMaterial({ uniforms: { ...shared, uB }, ...additive({}), vertexShader: VERT, fragmentShader: /* glsl */ `${GLSL_COMMON} varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vI; void main() { float r = 1.0 - max(dot(normalize(vN), normalize(vV)), 0.0); gl_FragColor = vec4(vec3(0.45, 0.95, 1.0), (0.12 + 0.6 * r * r) * (0.45 + 0.55 * halftone(gl_FragCoord.xy, 0.55, uDot * 0.7))); }` });
}

// ---------- poses: [spine xyz, chest(unused y twist), neck xyz, shL xyz, elL, shR xyz, elR, hipL xyz, knL, ftL, hipR xyz, knR, ftR] ----------
const IX = { sp: 0, nk: 3, sL: 6, eL: 9, sR: 10, eR: 13, hL: 14, kL: 17, fL: 18, hR: 19, kR: 22, fR: 23 }, NP = 24;
const P = (sp, nk, sL, eL, sR, eR, hL, kL, fL, hR, kR, fR) => Float32Array.from([...sp, ...nk, ...sL, eL, ...sR, eR, ...hL, kL, fL, ...hR, kR, fR]);
const POSE = {
  idle: P([0.04, 0, 0], [0.02, 0, 0], [0.12, 0, 0.16], -0.28, [0.05, 0, -0.16], -0.35, [-0.06, 0, 0.07], 0.1, -0.02, [0.03, 0, -0.1], 0.06, 0),
  perch: P([0.62, 0, 0], [-0.55, 0, 0], [-0.75, 0, 0.42], -0.75, [-1.0, 0, -0.05], -0.12, [-1.95, 0.35, 0.3], 2.2, -0.25, [-1.75, -0.35, -0.3], 2.15, -0.4),
  land: P([0.7, 0, 0], [-0.5, 0, 0], [0.7, 0, 0.9], -0.3, [-0.95, 0, -0.1], -0.2, [-1.75, 0.2, 0.3], 2.0, -0.2, [-0.75, -0.2, -0.25], 2.05, -0.6),
  tuck: P([0.7, 0, 0], [0.3, 0, 0], [-1.0, 0, 0.2], -1.5, [-1.0, 0, -0.2], -1.5, [-2.0, 0, 0.12], 2.2, 0.4, [-1.9, 0, -0.12], 2.25, 0.4),
  layout: P([-0.35, 0, 0], [-0.4, 0, 0], [-0.4, 0, 1.4], -0.15, [-0.4, 0, -1.4], -0.15, [0.25, 0, 0.12], 0.25, 0.7, [0.05, 0, -0.12], 0.1, 0.7),
  twist: P([-0.08, 0.25, 0], [-0.1, 0.4, 0], [-1.2, 0, -0.35], -1.7, [-1.2, 0, 0.35], -1.7, [-0.15, 0, 0.02], 0.35, 0.7, [0.1, 0, 0.06], 0.6, 0.7),
  star: P([-0.2, 0, 0], [-0.3, 0, 0], [-0.3, 0, 2.2], -0.1, [-0.3, 0, -2.2], -0.1, [-0.35, 0, 0.75], 0.25, 0.6, [-0.35, 0, -0.75], 0.25, 0.6),
  soar: P([-0.22, 0.1, 0], [-0.25, 0, 0], [-2.5, 0, 0.45], -0.2, [0.55, 0, -0.75], -0.35, [-1.15, 0, 0.1], 1.5, 0.3, [0.45, 0, -0.1], 0.5, 0.7),
  fall: P([0.15, 0, 0], [-0.1, 0, 0], [-0.35, 0, 1.75], -0.45, [-0.35, 0, -1.75], -0.45, [-0.75, 0, 0.3], 1.1, 0.3, [-0.35, 0, -0.28], 0.75, 0.4),
  dive: P([-0.12, 0, 0], [-0.6, 0, 0], [0.35, 0, 0.3], -0.08, [0.35, 0, -0.3], -0.08, [0.05, 0, 0.04], 0.1, 1.0, [0.12, 0, -0.04], 0.2, 1.0),
  dash: P([0.35, 0, 0], [-0.55, 0, 0], [1.15, 0, 0.45], -0.2, [-2.7, 0, -0.1], -0.1, [-1.5, 0, 0.08], 1.7, 0.2, [0.6, 0, -0.08], 0.35, 0.8),
  zip: P([0.1, 0, 0], [-0.35, 0, 0], [0.55, 0, 0.35], -0.5, [-2.9, 0, -0.1], -0.05, [0.3, 0, 0.08], 0.5, 0.8, [-0.5, 0, -0.08], 1.2, 0.5),
  // the swing, by where you are in the arc (line in the right hand; mirrored for the left)
  swDown: P([-0.28, 0, 0.04], [-0.2, 0, 0], [-2.5, 0, -0.1], -0.55, [-2.95, 0, 0], -0.1, [0.6, 0, 0.1], 0.75, 0.8, [0.35, 0, -0.08], 0.5, 0.8),
  swLow: P([0.18, 0, 0.05], [-0.3, 0, 0], [-0.4, 0, 0.75], -1.0, [-3.0, 0, 0], -0.08, [-1.65, 0, 0.1], 1.75, 0.3, [-1.2, 0, -0.08], 1.5, 0.3),
  swUp: P([-0.2, 0.2, 0.06], [-0.35, 0, 0], [0.35, 0, 1.25], -0.35, [-3.0, 0, 0], -0.05, [-1.75, 0, 0.16], 0.2, 0.7, [-1.05, 0, -0.1], 0.75, 0.6),
  wallUp: P([0.1, 0, 0], [-0.4, 0, 0], [-2.2, 0, 0.35], -0.8, [-2.2, 0, -0.35], -0.8, [-1.2, 0, 0.15], 1.6, -0.1, [0.2, 0, -0.15], 0.6, 0.2),
  vault: P([0.5, 0, 0.1], [-0.35, 0, 0], [-0.8, 0, 0.35], -0.1, [0.9, 0, -0.9], -0.3, [-1.7, 0, 0.55], 1.2, 0.2, [-1.4, 0, 0.35], 1.5, 0.3),
};
const mirrored = {};
for (const k in POSE) { const a = POSE[k], m = new Float32Array(NP), sw = (i, j, n) => { for (let q = 0; q < n; q++) { const s = q === 1 || q === 2 ? -1 : 1; m[i + q] = a[j + q] * s; m[j + q] = a[i + q] * s; } }; m[0] = a[0]; m[1] = -a[1]; m[2] = -a[2]; m[3] = a[3]; m[4] = -a[4]; m[5] = -a[5]; sw(IX.sL, IX.sR, 3); m[IX.eL] = a[IX.eR]; m[IX.eR] = a[IX.eL]; sw(IX.hL, IX.hR, 3); m[IX.kL] = a[IX.kR]; m[IX.kR] = a[IX.kL]; m[IX.fL] = a[IX.fR]; m[IX.fR] = a[IX.fL]; mirrored[k] = m; }

const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const FLIPS = [['tuck', 1, 0, 0, 1], ['layout', -1, 0, 0, 1], ['twist', 0, 1, 0, 1], ['star', 0, 0, 1, 1], ['tuck', -1, 0, 0, 1], ['layout', 0, 1, 0.001, 1]]; // pose, axis

export function createHero(scene, opts = {}) {
  const ghost = !!opts.ghost;
  const bones = Array.from({ length: NB }, () => new THREE.Matrix4()), uB = { value: bones };
  const geo = opts.geometry || buildGeometry();
  const mats = heroMaterials(uB);
  const mat = ghost ? ghostBody(uB) : mats.body;
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);

  // ---- scarf: two tails, a chain in the wind, simulated around the neck so speed never blows it up ----
  const SN = 16, SEG = 0.135, tails = ghost ? [] : [0, 1].map((k) => ({ len: k ? 11 : SN, off: k ? 0.06 : -0.06, p: Array.from({ length: SN }, (_, i) => new THREE.Vector3(0, -0.02 * i, -SEG * i * 0.4)), v: Array.from({ length: SN }, () => new THREE.Vector3()) }));
  const sPos = new Float32Array(2 * SN * 2 * 3), sNor = new Float32Array(2 * SN * 2 * 3), sIdx = [];
  tails.forEach((t, k) => { for (let i = 0; i < t.len - 1; i++) { const a = (k * SN + i) * 2; sIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sGeo.setAttribute('normal', new THREE.BufferAttribute(sNor, 3)); sGeo.setIndex(sIdx);
  const scarf = new THREE.Mesh(sGeo, mats.scarf); scarf.frustumCulled = false; scarf.matrixAutoUpdate = false; if (!ghost) scene.add(scarf);

  // ---- state ----
  const cur = Float32Array.from(POSE.idle), vel = new Float32Array(NP), tgt = new Float32Array(NP);
  const q = new THREE.Quaternion(), tq = new THREE.Quaternion(), fq = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const up = new THREE.Vector3(), fw = new THREE.Vector3(), rt = new THREE.Vector3(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), eul = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const root = new THREE.Vector3(), handL = new THREE.Vector3(), handR = new THREE.Vector3(), neckW = new THREE.Vector3(), acc = new THREE.Vector3(), lastV = new THREE.Vector3(), side = new THREE.Vector3(), wind = new THREE.Vector3();
  let visible = true, init = false, lift = 0, phase = 0, lastGait = 0, flipT = 9, flipK = 0, lastSwing = 9, aim = 0, packA = 0, packV = 0, packB = 0, packW = 0, sAcc = 0, bob = 0, name = 'idle', lookY = 0;

  // two-bone leg in the body's own fore-aft plane: foot target (z forward, y down from the hip) -> hip pitch, knee
  function leg(z, y, i, foot) {
    const d = Math.min(UL + LL - 0.004, Math.max(0.2, Math.hypot(z, y)));
    const kn = Math.PI - Math.acos(Math.max(-1, Math.min(1, (UL * UL + LL * LL - d * d) / (2 * UL * LL))));
    const a = Math.acos(Math.max(-1, Math.min(1, (UL * UL + d * d - LL * LL) / (2 * UL * d))));
    tgt[i] = -Math.atan2(z, -y) - a; tgt[i + 3] = kn; tgt[i + 4] = foot - (tgt[i] + kn);
  }
  function stride(ph, sp, wallK = 0) {
    const L = 1.25 + sp * 0.2, reach = Math.min(0.6, L * 0.27), st = Math.min(0.6, (2 * reach * SC) / L);
    for (const [k, i] of [[0, IX.hL], [0.5, IX.hR]]) {
      const f = (ph + k) % 1; let z, y, ft;
      if (f < st) { const u = f / st; z = reach * (0.95 - 2 * u); y = -HIPH + 0.09 + (u > 0.75 ? (u - 0.75) * 0.28 : 0); ft = u < 0.12 ? -0.25 : u > 0.7 ? (u - 0.7) * 2.6 : 0; }
      else { const u = (f - st) / (1 - st), e = ease(u); z = reach * (-1.05 + 2 * e) + Math.sin(Math.PI * u) * 0.12; y = -HIPH + 0.16 + Math.sin(Math.PI * Math.min(1, u * 1.08)) * (0.2 + Math.min(1, sp / 14) * 0.3); ft = u < 0.4 ? 0.9 : 0.9 - ((u - 0.4) / 0.6) * 1.15; }
      leg(z, y + wallK, i, ft);
    }
    const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2), k = Math.min(1, sp / 13);
    tgt[0] = 0.1 + 0.24 * k; tgt[1] = c * 0.2 * k; tgt[2] = 0; tgt[3] = -0.08 - 0.18 * k; tgt[4] = -c * 0.16 * k; tgt[5] = 0;
    tgt[IX.sL] = 0.1 + c * 0.95 * k; tgt[IX.sL + 1] = 0; tgt[IX.sL + 2] = 0.2; tgt[IX.eL] = -1.1 - 0.5 * k + c * 0.35 * k;
    tgt[IX.sR] = 0.1 - c * 0.95 * k; tgt[IX.sR + 1] = 0; tgt[IX.sR + 2] = -0.2; tgt[IX.eR] = -1.1 - 0.5 * k - c * 0.35 * k;
    tgt[IX.hL + 1] = tgt[IX.hR + 1] = 0; tgt[IX.hL + 2] = 0.03; tgt[IX.hR + 2] = -0.03; void s;
    bob = Math.abs(Math.sin((ph - st * 0.5) * Math.PI * 2)) * 0.09 * k;
  }
  const use = (k, m = false) => { tgt.set(m ? mirrored[k] : POSE[k]); name = k; };
  const mix = (a, b, k, m) => { const A = m ? mirrored[a] : POSE[a], Bq = m ? mirrored[b] : POSE[b]; for (let i = 0; i < NP; i++) tgt[i] = A[i] + (Bq[i] - A[i]) * k; name = k < 0.5 ? a : b; };

  function pose(pl, sp, t) {
    bob = 0;
    const hs = Math.hypot(pl.vx, pl.vz);
    switch (pl.mode) {
      case MODE.SWING: { const u = Math.max(-1, Math.min(1, (pl.vy / Math.max(sp, 6)) * 1.45)), m = pl.hand < 0; if (u < 0) mix('swLow', 'swDown', ease(-u), m); else mix('swLow', 'swUp', ease(u), m); return 11; }
      case MODE.WALL: if (pl.wallUp) { use('wallUp'); const c = Math.sin(phase * Math.PI * 2); tgt[IX.hL] -= c * 0.8; tgt[IX.hR] += c * 0.8; tgt[IX.kL] += c * 0.4; tgt[IX.kR] -= c * 0.4; tgt[IX.sL] += c * 0.5; tgt[IX.sR] -= c * 0.5; } else stride(phase, Math.max(9, sp * 0.7)); name = 'wall'; return 24;
      case MODE.ZIP: use('zip'); return 14;
      case MODE.GROUND:
        if (pl.rollT > 0) { use('tuck'); return 26; }
        if (pl.landT < 0.16 && pl.impact > 8 && hs < 8) { use('land'); return 30; }
        if (hs > 0.9) { stride(phase, hs); name = 'run'; return 34; }
        if (pl.zBox >= 0 && pl.zBox === pl.roof) { use('perch'); tgt[0] += Math.sin(t * 1.7) * 0.02; tgt[4] = Math.sin(t * 0.45) * 0.5; return 10; }
        use('idle'); tgt[0] += Math.sin(t * 1.9) * 0.02; tgt[2] = Math.sin(t * 0.6) * 0.03; tgt[4] = Math.sin(t * 0.5) * 0.45; tgt[IX.sL] += Math.sin(t * 1.9) * 0.03; return 9;
      default:
        if (pl.vaultT < 0.28) { use('vault', pl.side < 0); return 22; }
        if (pl.dashT < 0.28) { use('dash', pl.side < 0); return 20; }
        if (pl.dive) { use('dive'); return 13; }
        if (flipT < 0.62 && flipK > 0) { use(FLIPS[(flipK - 1) % 6][0]); return 18; }
        { const k = Math.max(0, Math.min(1, (pl.vy + 7) / 14)); mix('fall', 'soar', ease(k), pl.side < 0); tgt[IX.sL] += Math.sin(t * 9) * 0.07; tgt[IX.sR] -= Math.sin(t * 9) * 0.07; return 9; }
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
  const base = new THREE.Matrix4(), scl = new THREE.Vector3(SC, SC, SC);
  // point an arm bone straight at a world target, k = how much
  function aimArm(ua, la, wx, wy, wz, k) {
    v.setFromMatrixPosition(bones[ua]); v2.set(v.x - wx, v.y - wy, v.z - wz).normalize(); // the arm's own +y points away from the target
    m4.extractRotation(bones[ua]); qa.setFromRotationMatrix(m4); up.set(0, 1, 0).applyQuaternion(qa); qb.setFromUnitVectors(up, v2); qb.multiply(qa); qa.slerp(qb, k);
    bones[ua].compose(v, qa, scl); m4.makeTranslation(0, -UA, 0); bones[la].multiplyMatrices(bones[ua], m4);
  }

  return {
    geometry: geo, root,
    get pose() { return name; },
    reset() { init = false; },
    update(pl, x, y, z, t, dt) {
      dt = Math.min(dt, 0.1);
      const sp = Math.hypot(pl.vx, pl.vy, pl.vz) || 1e-3, hs = Math.hypot(pl.vx, pl.vz);
      // stride phase from metres covered: no skating
      const g = pl.gait || 0; let dg = g - lastGait; if (dg < 0 || dg > 8) dg = 0; lastGait = g;
      phase = (phase + dg / (1.25 + (pl.mode === MODE.WALL ? Math.max(9, sp * 0.7) : hs) * 0.2)) % 1;
      if (pl.releaseT < lastSwing && pl.flip > 0) { flipT = 0; flipK = pl.flip; }
      lastSwing = pl.releaseT;
      flipT += pl.mode === MODE.AIR && !pl.dive ? dt : dt * 3;
      const w = pose(pl, sp, t); orient(pl, sp);
      if (!init) { cur.set(tgt); vel.fill(0); q.copy(tq); lift = 0; }
      for (let s = 0, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; s < n; s++) for (let i = 0; i < NP; i++) { vel[i] += ((tgt[i] - cur[i]) * w * w - 2 * w * vel[i]) * h; cur[i] += vel[i] * h; } // critically damped
      q.slerp(tq, init ? 1 - Math.exp(-dt * (pl.mode === MODE.GROUND ? 16 : pl.mode === MODE.WALL ? 14 : 8)) : 1);
      fq.copy(q);
      const fl = FLIPS[(Math.max(1, flipK) - 1) % 6];
      if (flipK > 0 && flipT < 0.8) { const a = ease(flipT / 0.72) * Math.PI * 2; v.set(fl[1], fl[2], fl[3]).normalize(); qa.setFromAxisAngle(v, a); fq.multiply(qa); }
      let roll = 0; if (pl.mode === MODE.GROUND && pl.rollT > 0) { roll = (1 - pl.rollT / 0.5) * Math.PI * 2; qa.setFromAxisAngle(v.set(1, 0, 0), roll); fq.multiply(qa); }
      // hips above the ground when standing, the body's middle on the physics point when flying
      const ground = pl.mode === MODE.GROUND, crouch = name === 'perch' ? 0.52 : name === 'land' ? 0.55 : pl.rollT > 0 ? 0.5 : pl.landT < 0.3 && pl.impact > 8 ? 0.8 : 1;
      const want = ground ? -0.55 + HIPH * SC * crouch + 0.02 : pl.mode === MODE.WALL ? 0.1 : -0.2;
      lift += (want - lift) * (init ? 1 - Math.exp(-dt * (ground ? 22 : 12)) : 1);
      root.set(x, y + lift + bob * SC, z);
      base.compose(root, fq, scl);
      const c = cur;
      bones[B.hips].copy(base);
      mk(bones[B.spine], base, 0, 0.08, 0, c[0], c[1], c[2]);
      mk(bones[B.head], bones[B.spine], 0, 0.45, 0.01, c[3], c[4], c[5]);
      mk(bones[B.uaL], bones[B.spine], 0.245, 0.35, 0, c[6], c[7], c[8]); mk(bones[B.laL], bones[B.uaL], 0, -UA, 0, c[9], 0, 0);
      mk(bones[B.uaR], bones[B.spine], -0.245, 0.35, 0, c[10], c[11], c[12]); mk(bones[B.laR], bones[B.uaR], 0, -UA, 0, c[13], 0, 0);
      mk(bones[B.ulL], base, 0.1, -0.03, 0, c[14], c[15], c[16]); mk(bones[B.llL], bones[B.ulL], 0, -UL, 0, c[17], 0, 0); mk(bones[B.ftL], bones[B.llL], 0, -LL, 0, c[18], 0, 0);
      mk(bones[B.ulR], base, -0.1, -0.03, 0, c[19], c[20], c[21]); mk(bones[B.llR], bones[B.ulR], 0, -UL, 0, c[22], 0, 0); mk(bones[B.ftR], bones[B.llR], 0, -LL, 0, c[23], 0, 0);
      // the hand on the line really is on the line
      const hold = pl.mode === MODE.SWING || pl.mode === MODE.ZIP; aim += ((hold ? 1 : 0) - aim) * (1 - Math.exp(-dt * 16));
      if (hold && aim > 0.02) { const R = pl.mode === MODE.ZIP || pl.hand > 0; const ax = pl.mode === MODE.ZIP ? pl.zx : pl.ax, ay = pl.mode === MODE.ZIP ? pl.zy + 1 : pl.ay, az = pl.mode === MODE.ZIP ? pl.zz : pl.az; aimArm(R ? B.uaR : B.uaL, R ? B.laR : B.laL, ax, ay, az, aim); }
      handL.set(0, -LA - 0.03, 0).applyMatrix4(bones[B.laL]); handR.set(0, -LA - 0.03, 0).applyMatrix4(bones[B.laR]);
      // the parcel swings on its straps
      acc.set(pl.vx - lastV.x, pl.vy - lastV.y, pl.vz - lastV.z).multiplyScalar(1 / Math.max(dt, 1e-3)); lastV.set(pl.vx, pl.vy, pl.vz); if (!init || acc.length() > 400) acc.set(0, 0, 0);
      qa.copy(fq).invert(); v.copy(acc).applyQuaternion(qa); for (let q = Math.max(1, Math.ceil(dt * 90)), hh = dt / q; q > 0; q--) { packV += (-packA * 160 - packV * 13 + v.y * 0.55 + (name === 'run' ? Math.sin(phase * Math.PI * 4) * 14 : 0)) * hh; packA = Math.max(-0.35, Math.min(0.5, packA + packV * hh)); packW += (-packB * 160 - packW * 13 - v.x * 0.4) * hh; packB = Math.max(-0.4, Math.min(0.4, packB + packW * hh)); }
      mk(bones[B.pack], bones[B.spine], 0, 0.2, -0.15, 0.06 + packA, 0, packB);
      if (pl.given) bones[B.pack].scale(v2.set(0.001, 0.001, 0.001));
      mesh.visible = visible;
      // ---- scarf ----
      if (!ghost) {
        neckW.set(0, 0.06, -0.12).applyMatrix4(bones[B.head]);
        side.set(1, 0, 0).applyQuaternion(fq); wind.set(-pl.vx, -pl.vy, -pl.vz);
        sAcc = Math.min(0.1, sAcc + dt); const h = 1 / 90, calm = 1 - Math.min(1, sp / 12);
        while (sAcc >= h) {
          sAcc -= h;
          for (const T of tails) for (let i = 1; i < T.len; i++) {
            const p = T.p[i], u = T.v[i], f = Math.sin(t * 11 - i * 0.75 + T.off * 40) * Math.min(1, sp / 14), wob = Math.sin(t * 2.1 - i * 0.5 + T.off * 30) * calm;
            const drag = 5.5; // the cloth settles into the wind, never outruns it
            u.x += ((wind.x + side.x * (f * 5 + wob * 0.9 + T.off * sp * 5.5) + calm * 0.6) - u.x) * drag * h; u.y += ((wind.y + f * 3.5 + sp * 0.16) - u.y) * drag * h - 13 * h; u.z += ((wind.z + side.z * (f * 5 + wob * 0.9 + T.off * sp * 5.5)) - u.z) * drag * h;
            p.addScaledVector(u, h);
          }
          for (const T of tails) { T.p[0].set(side.x * T.off, side.y * T.off, side.z * T.off); for (let it = 0; it < 2; it++) for (let i = 1; i < T.len; i++) { v.subVectors(T.p[i], T.p[i - 1]); const L = v.length() || 1e-4, S = SEG * SC; if (L > S) { const ox = T.p[i].x, oy = T.p[i].y, oz = T.p[i].z; T.p[i].copy(T.p[i - 1]).addScaledVector(v, S / L); T.v[i].x += ((T.p[i].x - ox) / h) * 0.5; T.v[i].y += ((T.p[i].y - oy) / h) * 0.5; T.v[i].z += ((T.p[i].z - oz) / h) * 0.5; const sv = T.v[i].length(); if (sv > 60) T.v[i].multiplyScalar(60 / sv); } } if (pl.mode === MODE.GROUND) for (let i = 1; i < T.len; i++) { const gy = y - 0.5 - neckW.y; if (T.p[i].y < gy) T.p[i].y = gy; } }
        }
        tails.forEach((T, k) => { for (let i = 0; i < T.len; i++) {
          const A = T.p[Math.max(0, i - 1)], Bp = T.p[Math.min(T.len - 1, i + 1)], w0 = (k ? 0.034 : 0.044) * SC * (0.55 + 0.45 * Math.min(1, i / 3)) * (i === T.len - 1 ? 0.75 : 1), o = (k * SN + i) * 6;
          v.subVectors(Bp, A).normalize(); v2.copy(side).addScaledVector(v, -side.dot(v)); if (v2.lengthSq() < 0.01) v2.set(0, 1, 0).addScaledVector(v, -v.y); v2.normalize(); const tw = Math.sin(t * 5 - i * 0.5 + k) * 0.35; up.crossVectors(v, v2); v2.multiplyScalar(Math.cos(tw)).addScaledVector(up, Math.sin(tw)); up.crossVectors(v, v2);
          const px = neckW.x + T.p[i].x, py = neckW.y + T.p[i].y, pz = neckW.z + T.p[i].z;
          sPos[o] = px - v2.x * w0; sPos[o + 1] = py - v2.y * w0; sPos[o + 2] = pz - v2.z * w0; sPos[o + 3] = px + v2.x * w0; sPos[o + 4] = py + v2.y * w0; sPos[o + 5] = pz + v2.z * w0;
          for (const e of [0, 3]) { sNor[o + e] = up.x; sNor[o + e + 1] = up.y; sNor[o + e + 2] = up.z; }
        } });
        sGeo.attributes.position.needsUpdate = true; sGeo.attributes.normal.needsUpdate = true;
      }
      init = true; void lookY;
    },
    handWorld(s, out) { return out.copy(s > 0 ? handR : handL); },
    footWorld(s, out) { return out.setFromMatrixPosition(bones[s > 0 ? B.ftL : B.ftR]); },
    setVisible(on) { visible = on; mesh.visible = on; scarf.visible = on && !ghost; },
    dispose() { scene.remove(mesh); scene.remove(scarf); if (!opts.geometry) geo.dispose(); mats.body.dispose(); mats.scarf.dispose(); mat.dispose(); sGeo.dispose(); },
  };
}
