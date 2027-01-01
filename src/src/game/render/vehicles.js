// Every vehicle, modelled in code from curves: lofted side panels that follow the wheel arches, a crowned deck, a glass
// canopy you can see into, and details laid ON the surfaces so they follow the shape. Forward is -z, right is +x, metres.
// One shader paints everything: a vertex carries a slot number, a slot is a colour plus how it shines (or glows).
import { BURN } from './burn.js';
import { fight, fighter, ware, WARES, createRope, linked, lowWay, markOf, jointsOf } from './fight.js';
import { REST, buildMan, createBody, dressed, liftFor, lieOn, patrolWord, plain, shellPoints } from './afoot.js';
import { hullOf } from './suit/press.js'; import { createLife } from './suit/life.js'; import { SUIT_U, SUIT_VERT, SUIT_SET, SUIT_FRAG, SUIT_LID, clothed } from './suit/cloth.js'; import { WORN_U, WORN_VERT, WORN_SET, WORN_FRAG } from './suit/worn.js';
import { ownOf, sitDown, laidDown, hangOn, wear as wearRide, CALM, twoHelmets, limbs } from './saddle.js';
import { createRide, alive } from '../ride.js';
import * as THREE from 'three';
import { U, COMMON, LAMP_H, TUBE_H } from './lib.js';
import { COAT } from './coat.js';
import { INK, PALE } from './satin.js';
import { ENV, THIN } from './env.js';
import { MARQUES, WHEELS } from './marques.js';
import { COPS } from './cops/cops.js';
import { ATLAS, drawWrap } from './liveries.js'; import { bannerOf, headOf } from './banner.js';
import { helmet, forge } from './helmet.js'; import { buildHer, HERS } from './her.js'; import { lined } from './lines.js';
import { order } from './shop.js';
import { createFit } from './fit.js';
import { BIKES, isBike } from './bikes/index.js';
import { kitOf, room, VIEW } from './bikes/kit.js';
import { OUTSIDE, createWipers, screenOf } from './wipers.js';
import { createDamage, worked, wreckSteps, damageUniforms, DAMAGE_DECL, DAMAGE_VERT, DAMAGE_MOVE, DAMAGE_FRAG, DAMAGE_PAINT, DAMAGE_GLASS } from './damage.js';
const WAITS = { V: 0, ease: 1, side: -1 }; // how a rider waits (ride.js)

export const SLOT = { PAINT: 0, STRIPE: 1, TRIM: 2, RUBBER: 3, METAL: 4, HEAD: 5, TAIL: 6, CLOTH: 7, DRL: 8, LENS: 9, CALIPER: 10, RED: 11, BLUE: 12, RIM: 13, LINE: 14 };
const { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, CLOTH, DRL, LENS, CALIPER, RED, BLUE, RIM, LINE } = SLOT;
/** one shade of the matt black: a bike's panel that is dark as it leaves the works. A livery that runs over the whole side (measure.faired) runs over it too */
const SKIN = RUBBER + 0.3375;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** smooth curve through points, no overshoot */
function curve(p) {
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])); m.push(d[n - 2]);
  return (x) => {
    if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

class Mesh {
  constructor() { this.p = []; this.n = []; this.s = []; this.i = []; this.c = 0; this.jobs = null; } // jobs = a list: the points of its surfaces are worked out later, a few at a time (buildCar). null = at once
  /** n more points, and the work that fills them in: at once, or later into arrays made in one go */
  room(n, fill) { this.c += n; if (this.jobs) { this.jobs.push(() => { if (!this.p.length) { this.p = new Float32Array(this.c * 3); this.n = new Float32Array(this.c * 3); } fill(this.p, this.n); }); return this; } const { p, n: N } = this; for (let k = 0; k < n; k++) { p.push(0, 0, 0); N.push(0, 0, 0); } fill(p, N); return this; }
  /** a surface f(a,b) -> [x,y,z] over a grid of parameters. near(a, b, da) = the point da further along and level with this one, where f itself would step up or down there */
  surf(f, as, bs, slot, lift = 0, near = (a, b, d) => f(a + d, b)) {
    const st = this.c, w = bs.length, n = as.length * w, { s: Sl, i: I } = this; for (let k = 0; k < n; k++) Sl.push(slot);
    for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < w - 1; j++) { const k = st + i * w + j; I.push(k, k + w, k + w + 1, k, k + w + 1, k + 1); }
    return this.room(n, (P, Nn) => {
      const e = 1e-3, a0 = as[0], a1 = as[as.length - 1], b0 = bs[0], b1 = bs[bs.length - 1], ea = e * ((a1 - a0) || 1), eb = e * ((b1 - b0) || 1); let k = st * 3;
      for (const a of as) for (const b of bs) {
        const q = f(a, b), u0 = near(a, b, -ea), u1 = near(a, b, ea), v0 = f(a, b - eb), v1 = f(a, b + eb), ax = u1[0] - u0[0], ay = u1[1] - u0[1], az = u1[2] - u0[2], bx = v1[0] - v0[0], by = v1[1] - v0[1], bz = v1[2] - v0[2];
        let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = x * x + y * y + z * z; if (l < 1e-26) { x = z = 0; y = l = 1; } l = 1 / (Math.sqrt(l) || 1); x *= l; y *= l; z *= l;
        P[k] = q[0] + x * lift; P[k + 1] = q[1] + y * lift; P[k + 2] = q[2] + z * lift; Nn[k] = x; Nn[k + 1] = y; Nn[k + 2] = z; k += 3;
      }
    });
  }
  /** a detail laid on a surface: four corners in the surface's own parameters. out = +1 / -1 picks the outside */
  patch(f, c, slot, lift = 0.004, na = 6, nb = 3, out = null) {
    if (this.fine) { na = na * 2; nb = nb * 2; }
    const g = (s, t) => { const a = (c[0][0] * (1 - s) + c[1][0] * s) * (1 - t) + (c[3][0] * (1 - s) + c[2][0] * s) * t, b = (c[0][1] * (1 - s) + c[1][1] * s) * (1 - t) + (c[3][1] * (1 - s) + c[2][1] * s) * t; return f(a, b); };
    // decide which way is out by comparing with the middle of the car
    const q = g(0.5, 0.5), e = 0.01, u = g(0.5 + e, 0.5), v = g(0.5, 0.5 + e);
    const N = new THREE.Vector3(u[0] - q[0], u[1] - q[1], u[2] - q[2]).cross(new THREE.Vector3(v[0] - q[0], v[1] - q[1], v[2] - q[2]));
    const o = out || new THREE.Vector3(q[0], (q[1] - 0.5) * 1.2, q[2] * 0.42);
    return this.surf(g, lin(0, 1, na), lin(0, 1, nb), slot, N.dot(o) < 0 ? -lift : lift);
  }
  box(x, y, z, w, h, d, slot, { rx = 0, ry = 0, rz = 0, taper = 1 } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position; if (taper !== 1) for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * taper); P.setZ(i, P.getZ(i) * taper); }
    return this.geo(g.applyMatrix4(m), slot);
  }
  geo(g, slot) {
    const P = g.attributes.position, N = g.attributes.normal, st = this.c, n = P.count; for (let i = 0; i < n; i++) this.s.push(slot);
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(st + g.index.getX(i)); else for (let i = 0; i < n; i++) this.i.push(st + i);
    return this.room(n, (p, q) => { for (let i = 0, k = st * 3; i < n; i++, k += 3) { p[k] = P.getX(i); p[k + 1] = P.getY(i); p[k + 2] = P.getZ(i); q[k] = N.getX(i); q[k + 1] = N.getY(i); q[k + 2] = N.getZ(i); } });
  }
  ball(x, y, z, rx, ry, rz, slot, a = 16, b = 10, rot = null) { const g = new THREE.SphereGeometry(1, a, b).scale(rx, ry, rz); if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); g.computeVertexNormals(); return this.geo(g.translate(x, y, z), slot); }
  cyl(x, y, z, r0, r1, len, slot, axis = 'z', seg = 16, open = false) { const g = new THREE.CylinderGeometry(r0, r1, len, seg, 1, open); if (axis === 'z') g.rotateX(Math.PI / 2); if (axis === 'x') g.rotateZ(Math.PI / 2); return this.geo(g.translate(x, y, z), slot); }
  /** a limb or tube: points [x,y,z,rx,ry], smooth between them */
  tube(pts, slot, seg = 10, ring = 10, power = 1) {
    const c = [0, 1, 2, 3, 4].map((k) => curve(pts.map((p, i) => [i, p[k]]))), n = pts.length - 1, U0 = new THREE.Vector3(), T = new THREE.Vector3(), R = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const f = (t, a) => {
      T.set(c[0](t + 0.01) - c[0](t - 0.01), c[1](t + 0.01) - c[1](t - 0.01), c[2](t + 0.01) - c[2](t - 0.01)).normalize();
      R.crossVectors(T, Math.abs(T.y) > 0.95 ? U0.set(0, 0, 1) : Y).normalize(); U0.crossVectors(R, T).normalize();
      const co = Math.cos(a), si = Math.sin(a), ca = Math.sign(co) * Math.abs(co) ** power * c[3](t), sa = Math.sign(si) * Math.abs(si) ** power * c[4](t);
      return [c[0](t) + R.x * ca + U0.x * sa, c[1](t) + R.y * ca + U0.y * sa, c[2](t) + R.z * ca + U0.z * sa];
    };
    return this.surf(f, lin(0, n, seg), lin(0, Math.PI * 2, ring), slot);
  }
  mirrorX(fn) { const a = this.c, ai = this.i.length; fn(); const n = this.c - a, m = this.i.length, { s: S, i: I } = this; for (let k = a; k < a + n; k++) S.push(S[k]); for (let k = ai; k < m; k += 3) I.push(I[k] + n, I[k + 2] + n, I[k + 1] + n);
    return this.room(n, (P, N) => { for (let k = a * 3, o = (a + n) * 3; k < (a + n) * 3; k += 3, o += 3) { P[o] = -P[k]; P[o + 1] = P[k + 1]; P[o + 2] = P[k + 2]; N[o] = -N[k]; N[o + 1] = N[k + 1]; N[o + 2] = N[k + 2]; } }); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

// ---------------------------------------------------------------- the shader
const PAL = 15;
/** a struck car of the traffic: dent = how hard, 0..1, end = which end. Below the glass the metal crumples; from the foot of the windscreen up it only goes back as one piece, and
 * the pane stands a little proud of it, or the body, whose corners lie elsewhere, comes through the glass in patches (test/fleet.test.mjs) */
export const FLEET_DENT = /* glsl */ `float f = smoothstep(uEnd - 1.15, uEnd, position.z * end) * (1. - .8 * smoothstep(.9, 1.7, position.y)), low = 1. - smoothstep(.8, 1.1, position.y);
            pos.z -= end * f * dent * (.4 + low * (.16 * sin(position.x * 5.1 + 1.) + .1 * sin(position.y * 13. + position.x * 9.))); pos.y += low * f * dent * .1 * sin(position.x * 7. + position.z * 9.); if (k == ${SLOT.LENS}) pos.z += end * .06 * f * dent;`;
// A livery is one picture (liveries.js) laid on the car from five sides: left, right, above, front, back. The panel's own direction says which, so nothing
// is stretched over an arch or the roof, and it is measured in the car's own metres, so it cannot swim. Every car has the sampler bound, a blank of one
// pixel when it wears none: choosing a livery makes no new shader. alpha 0 = the paint underneath shows · 0.75 = matt film · 1 = gloss film
const BLANK = new THREE.DataTexture(new Uint8Array(4), 1, 1); BLANK.needsUpdate = true;
const fl = (v) => v.toFixed(3), FILM = /* glsl */ `
      uniform sampler2D tWrap; uniform vec4 uWrap; uniform float uNose[6]; varying vec4 vW; varying vec3 vE; // is there one, shine of the gloss film, do its teeth cross the dark parts of the nose, how far back those go
      vec4 lay(vec2 px, vec2 dx, vec2 dy){ const vec2 S = 1. / vec2(${fl(ATLAS.W)}, ${fl(ATLAS.H)}); return textureGrad(tWrap, px * S, dx * S, dy * S); }
      // the nose as one smooth shell over its own holes: how far behind it a point lies, and which way it slopes there. The teeth are painted on that shell, so slats, mesh, cooler and the dark
      // behind them all show the piece of tooth the eye would see there, and a tooth stays whole over a hole
      float shell(vec3 p, out vec2 g){ float a = p.x * p.x, y = p.y - .4; g = vec2(2. * p.x * (uNose[1] + 2. * uNose[2] * a), uNose[3] + 2. * uNose[4] * y); return p.z - (uNose[0] + a * (uNose[1] + uNose[2] * a) + y * (uNose[3] + uNose[4] * y)); }
      vec4 film(vec3 p, vec3 a, vec3 dx, vec3 dy, vec2 fw, out float up){ // how fast things change from pixel to pixel comes in from outside: measured in a branch it is nonsense along the edge of every panel
        const float K = ${fl(ATLAS.K)}, F = ${fl(ATLAS.KF)}, B = ${fl(ATLAS.KB)}; vec4 c = vec4(0.);
        vec2 w = vec2(a.y - max(a.x, a.z), a.x - a.z); w = clamp(w / max(fw, vec2(1e-4)) + .5, 0., 1.); up = w.x; float s = p.x < 0. ? -1. : 1.;
        if (w.x > 0.) c += w.x * lay(vec2((p.z + ${fl(ATLAS.HL)}) * K, ${fl(ATLAS.top)} + (${fl(ATLAS.HW)} - clamp(p.x, -${fl(ATLAS.HW - 0.01)}, ${fl(ATLAS.HW - 0.01)})) * K), vec2(dx.z, -dx.x) * K, vec2(dy.z, -dy.x) * K);
        if (w.x < 1. && w.y > 0.) c += (1. - w.x) * w.y * lay(vec2((${fl(ATLAS.HL)} - s * p.z) * K, (s > 0. ? ${fl(ATLAS.right)} : ${fl(ATLAS.left)}) + (${fl(ATLAS.HS)} - clamp(p.y, .01, ${fl(ATLAS.HS - 0.01)})) * K), vec2(-s * dx.z, -dx.y) * K, vec2(-s * dy.z, -dy.y) * K);
        if (w.x < 1. && w.y < 1.) { float y = ${fl(ATLAS.HF)} - clamp(p.y, .01, ${fl(ATLAS.HF - 0.01)}), x = clamp(p.x, -${fl(ATLAS.HW - 0.01)}, ${fl(ATLAS.HW - 0.01)}); c += (1. - w.x) * (1. - w.y) * (p.z < 0. ? lay(vec2((${fl(ATLAS.HW)} - x) * F, ${fl(ATLAS.face)} + y * F), -dx.xy * F, -dy.xy * F) : lay(vec2(${fl(ATLAS.rear)} + (${fl(ATLAS.HW)} + x) * B, ${fl(ATLAS.face)} + y * B), vec2(dx.x, -dx.y) * B, vec2(dy.x, -dy.y) * B)); }
        return c; }`;
export function vehicleMaterial({ glass = false, instanced = false, suit = false, worn = false } = {}) { // suit: the rider of a finished body, with maps (suit/cloth.js)
  const ink = !glass && !instanced; // satin black paint (satin.js): only on a machine of its own
  const u = {
    ...U,
    uCol: { value: Array.from({ length: PAL }, () => new THREE.Color()) },
    uMt: { value: Array.from({ length: PAL }, () => new THREE.Vector4(0.04, 0.3, 0, 0)) }, // f0, roughness, flake, glow
    uRp: { value: new THREE.Vector3() },            // a point on the road under the car, world
    uRd: { value: new THREE.Vector2(0, -1) },       // the way the road runs there
    uRs: { value: new THREE.Vector4(0, 0, 7, 38) }, // s, x, half width, lamp gap
    uRc: { value: new THREE.Color('#ffc98f') },     // lamp colour
    uEnv: { value: new THREE.Vector4(1, 12, 0, 0) }, // lit windows, how far the walls are, tunnel, studio
      uLamp: { value: 0.5 }, uSt: { value: 0 },       // the lamp overhead; how much of a street of signs this is, 0..1: there the lamps step back and the signs do the lighting
      uBend: { value: 0 },                            // 1 = a body all curves (opts.bend): what it mirrors is spread where the skin turns faster than the picture can show
      uFuzz: { value: 0 },                            // 1 = bodywork shows passing windows as a soft shine
    uSg: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uSgC: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) }, // the nearest real signs: where, how big, what colour
  };
  if (instanced) u.uEnd = { value: 2.3 }; else Object.assign(u, damageUniforms(), { uSee: { value: 1 } }); // uSee: how much of it is there. A car between the lens and yours steps out of the picture (world.js, aside). // traffic: from its middle to its ends. Everybody else: what a crash has done to it (damage.js)
  if (!glass && !instanced) { u.tWrap = { value: BLANK }; u.uWrap = { value: new THREE.Vector4(0, 0.06, 0, -9) }; u.uNose = { value: [0, 0, 0, 0, 0, 0] }; }
  if (!instanced) Object.assign(u, { uCell: { value: new THREE.Vector4(5, 9, 0, 1) }, uFlare: { value: 1 } }); // a machine of light: its cells that glow, where the light is that runs through its lines, how strong, how bright the lines are; how hot the cells are (burn.js)
  if (suit) Object.assign(u, SUIT_U()); if (worn) Object.assign(u, WORN_U());
  return new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: glass, depthWrite: !glass, defines: instanced ? { FLEET: 1 } : {},
    vertexShader: /* glsl */ `
      attribute float aS; uniform vec3 uCol[${PAL}]; uniform vec4 uMt[${PAL}];
      #ifdef FLEET
        attribute vec4 aI; uniform float uEnd; varying float vSee; // paint, brake (0..1) + 2 x how far an end of it is folded in: 1..8 the tail, 9..16 the nose, + 64 x how much of it is out of the picture, in fifteenths (world.js, aside)
      #else
        uniform vec4 uCell; uniform float uFlare; uniform vec4 uWrap; varying vec4 vW; varying vec3 vE; // vE = where the eye is, in the car's own metres. vW = the way the panel looks, and whether a film sticks to it: 1 = paint, 0.5 = a dark part
        ${instanced ? '' : DAMAGE_DECL + DAMAGE_VERT}
      #endif
      varying vec3 vN, vP, vC; varying vec4 vM; varying vec3 vL, vT; varying float vK; uniform float uHigh;${suit ? SUIT_VERT : ''}${worn ? WORN_VERT : ''}
      void main(){
        float slot = aS, piece = floor((aS + .5) / 16.); slot -= piece * 16.; int k = int(slot + .5); // the cut form of a body says which piece a point belongs to, in sixteens (damage.js)
        #ifndef FLEET
          bool panel = uWrap.w < -9.5 && abs(slot - ${SKIN}) < .0006; if (uWrap.x > 0. && (k <= ${STRIPE} || panel)) { if (panel || (k == ${STRIPE} && uWrap.w < -9.5)) slot = 0.; bool cab = uWrap.w > -9.5 && abs(position.x) < .62 && abs(position.z - .22) < .58 && abs(slot - .0012) > .0002; k = cab && k == ${STRIPE} && position.y < 1.02 ? ${STRIPE} : cab && position.y < .92 || (slot > .0002 && slot < .0009) ? ${TRIM} : ${PAINT}; } // under a livery the car's own stripe is painted over, but not the seats, and what is painted under the back window goes dark: no second number in there (but for the skin over an engine that lies as far in as the seats: it says so with .0012). Nor on the doors: the car's own (a hair over PAINT) goes
        #endif
        vC = uCol[k]; vM = uMt[k]; vL = position; vK = k == 0 ? 1. : 0.; vec3 pos = position; float sh = slot - float(k); vec3 nrm = normal;
        #ifndef FLEET
          if (k == ${LINE}) { // lines of light: a pulse runs through them from the heart of the machine. From .40 on they are its cells, .01 for each and .004 more for the white in the middle of it; .46 is the edge of the drive, dark but for the boost (bikes/vektor.js)
            if (sh < .395) { float d = (abs(position.z - (${BURN.heart.toFixed(2)})) - uCell.y) / .17; vM.w *= uCell.w * (1. + uCell.z * exp(-d * d)); }
            else { float q = (sh - .395) * 100., i = floor(q), lit = i > 5.5 ? clamp((uFlare - 1.) * 1.4, 0., 1.) : smoothstep(.04, .3, uCell.x - i); sh = 0.; if (fract(q) > .7) { vC = mix(vC, vec3(1.), .6); vM.w *= 1.15; } else vM.w *= .36; vC *= .07 + .93 * lit; vM.w *= (.1 + .9 * lit) * uFlare; } }
        #endif
        if (k <= ${STRIPE} && abs(sh - .12) < .004) { vM = vec4(.045, .46, 0., 0.); vK = 0.; sh = .04; vec3 big = uCol[0], thin = uCol[1]; if (max(big.r, max(big.g, big.b)) < .06) { big = thin; thin = vec3(.42, .43, .45); } /* on a dark machine he wears its second colour, or nobody would see him */ if (max(big.r, max(big.g, big.b)) < .06) big = vec3(.2, .21, .23); vC = k == 0 ? big : thin; } /* the leather of a rider in the colours of his machine: satin, no lacquer and no flake */ if (sh > .001) { sh = sh < .32 ? 1. - 2.6 * sh : 1. + 50. * (sh - .32); vC *= sh; vM.w *= sh; } // a slot and a fraction is a shade of it: up to .3 darker, from .35 lighter
        #ifndef FLEET
        ${instanced ? '' : DAMAGE_MOVE}
        #endif
        mat4 m = modelMatrix;
        #ifdef FLEET
          float gone = floor(aI.a / 64.), own = aI.a - gone * 64., dent = floor(own * .5), lit = own - dent * 2., end = dent > 8. ? -1. : 1.; m = m * instanceMatrix; vSee = 1. - gone / 15.; if (k == 0) vC = aI.rgb; if (k == ${TAIL}) vM.w *= .5 + lit * 2.2;
          if (dent > 0.) { dent = (dent > 8. ? dent - 8. : dent) / 8.; ${FLEET_DENT} if (vM.w > .001 && f * dent > .3 && sin(position.x * 3. + 1.) > 0.) { vM.w *= .05; vC *= .3; } }
        #else
          { mat3 q = mat3(modelMatrix); vec3 e = cameraPosition - modelMatrix[3].xyz; vE = vec3(dot(e, q[0]) / dot(q[0], q[0]), dot(e, q[1]) / dot(q[1], q[1]), dot(e, q[2]) / dot(q[2], q[2])); }
          vec3 way = normal; if (uWrap.w < -8. && way.y < 0.) way.y *= .4; // under the snout of a motorbike you see its face, not its back
          vW = vec4(way, k == ${PAINT} ? 1. : k == ${TRIM} || k == ${RUBBER} || k == ${METAL} || k == ${RIM} ? .5 : 0.);
        #endif
        vec4 w = m * vec4(pos, 1.); vP = w.xyz; vN = mat3(m) * nrm; vT = vec3(0.); // the light of its own tail lamps on the panels round them, where nothing else lights them (the mountain)
        #ifndef FLEET
          vT = uHigh * uCol[${TAIL}] * min(uMt[${TAIL}].w, 2.4) * smoothstep(.1, .7, normal.z) * smoothstep(1.2, 1.9, position.z) * exp(-(position.y - .62) * (position.y - .62) * 14.);
        #endif
        ${suit ? SUIT_SET(CLOTH, LINE, RIM) : ''}${worn ? WORN_SET : ''}gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      #define STEADY
      ${COMMON}
      ${ENV}
      ${THIN}
      uniform vec3 uRp, uRc; uniform vec2 uRd; uniform vec4 uRs, uEnv, uSg[4]; uniform vec3 uSgC[4]; uniform float uLamp, uSt, uFuzz, uBend; float gBend = 0., gSeen = 1.; // gSeen: does the sun reach this point
      varying vec3 vN, vP, vC; varying vec4 vM; varying vec3 vL, vT; varying float vK;${suit ? SUIT_FRAG : ''}${worn ? WORN_FRAG : ''}${glass || instanced || suit || worn ? '' : FILM}${instanced ? '' : DAMAGE_DECL + DAMAGE_FRAG}
      float soft(float a, float w, float b){ return smoothstep(w + b, max(0., w - b), abs(a)); }
      float hill(float q){ q = max(0., 1. - q * .27); q *= q; return q * q; } // a soft round light, q = how far from its middle, squared
      // what a polished panel sees: the lamps overhead, the lit walls going by, the sky, the road
      vec3 city(vec3 r, vec3 p, float rough){
        vec3 d = p - uRp; float al = dot(d.xz, uRd), ac = dot(d.xz, vec2(-uRd.y, uRd.x));
        float ra = dot(r.xz, uRd), rc = dot(r.xz, vec2(-uRd.y, uRd.x));
        vec3 q = vec3(ac + uRs.y, d.y, al + uRs.x), v = vec3(rc, r.y, ra);
        float bl = .15 + rough * 3.;
        vec3 sky = mix(uFog * 1.3, uFogTop * 1.25, smoothstep(-.02, .5, r.y));
        #if defined(LEAN) || defined(EARLY)
        #else
          vec3 skyR = vec3(0.); if (uFxSky > 0. && uPass < .5) { skyR = skyLit(r, max(rough, min(gBend * 2., .9))); sky = mix(sky, skyR, uFxSky); } // SKY: the real one, as sharp as the panel is polished
        #endif
        vec3 c = sky;
        if (uEnv.w > .5) { // the showroom: long softboxes over a dark floor, city behind
          float t = (4.2 - d.y) / max(r.y, .02); vec2 h = d.xz + r.xz * t;
          float b = 0.; for (int i = 0; i < 3; i++) b += soft(h.x - (float(i) - 1.) * 3.1, .34, .1 + rough) * soft(h.y, 3.4, .5);
          c = vec3(.012, .014, .022) + sky * .5 * smoothstep(.5, .0, abs(r.y - .08)) + vec3(1., .97, .92) * b * step(.02, r.y) * 7.;
          c += vec3(1., .72, .45) * soft(r.y - .07, .05, .05 + rough * .2) * (.35 + .5 * vn(vec2(atan(r.x, r.z) * 9., 2.)));
          #if defined(LEAN) || defined(EARLY)
          #else
            c += skyR * uFxSky * .65 * smoothstep(-.02, .06, r.y); // it stands in the open: the sky and the town are all round it
          #endif
          if (r.y < 0.) c = mix(c, vec3(.02, .021, .026), smoothstep(0., -.12, r.y));
          return c;
        }
        // the street beside the car, as a polished curve sees it: no picture of it but its light, long and soft. The shop fronts low down in one band along the pavement, the signs over them in the colours
        // that really hang there (airAt at the foot of that wall), floors with a light on here and there, a roof line. Dark at the foot of the wall: that is the line of the horizon in the paint
        float sd = v.x < 0. ? -1. : 1., tw = min(160., max(0., (sd * uEnv.y - q.x) / (abs(v.x) < .001 ? sd * .001 : v.x))); // a car parked beyond the wall looks at the wall, not through infinity
        vec2 w = vec2(q.z + v.z * tw, q.y + v.y * tw); float far = exp(-tw * .012), h = abs(w.y), b = .1 + tw * (.007 + max(0., rough - .03) * .6); // h: a ray that goes down meets the wet road and comes up again to the same wall. b: how wide this panel gathers there, metres. All of it is as soft as that, so nothing has corners and nothing sparkles
        vec3 air = airAt(p + r * min(tw, 30.));
        if (uEnv.z < .5 && rough > .85) { // what the flake under the lacquer gathers has no lines left in it: only how light it is there, and which colour
          c = mix(c, uFog * .5 + (mix(vec3(1., .8, .56), uRc, .35) * .2 * uEnv.x + air * .35) * smoothstep(-1., 2.5, h) * smoothstep(16., 3., h), smoothstep(34., 12., h) * far);
        } else if (uEnv.z < .5) {
          float n = w.x * .085 + sd * 7.3, i = floor(n), a = n - i; a = mix(h11(i), h11(i + 1.), a * a * (3. - 2. * a)); 
          #if defined(LEAN) || defined(EARLY)
            float f = 1. - a;
          #else
            float f = vn(vec2(w.x * .06 + sd * 31., h * .3));
          #endif
          float bh = 13. + 18. * a, up = 1. - smoothstep(bh - 3. - 2. * b, bh + 3. + 2. * b, h);
          float e = .25 + 2. * b, shop = smoothstep(.8 - e, .8 + e, h) * (1. - smoothstep(3. - e, 3.4 + e, h)) * (.1 + smoothstep(.3, .8, a));
          float th = 1. / (.14 + b), tube = (hill(sq((h - 3.9) * th)) * smoothstep(.36, .56, a) ${glass ? '' : '+ .6 * hill(sq((h - 7.4) * th)) * smoothstep(.5, .7, f)'}) / (1. + 5. * b); // the lit boards over the shops: thin and far brighter than a wall. In a curve they are the long bright lines
          float hot = max(air.r, max(air.g, air.b)); vec3 own = air / max(hot, .02), hue = .5 + .5 * cos(6.283 * (a * 1.6 + f * .5 + vec3(0., .67, .33))); // each its own colour, leaning to what the signs of this very place have. Where there are no signs they are lamps, warm white
          hue = mix(hue * hue, own * own, .4) * 1.25; vec3 board = mix(vec3(1., .86, .68), hue, .85 * uSt) * tube * 7.;
          ${glass ? '' : `
          #if defined(LEAN) || defined(EARLY)
          #else
            float g = fract(w.x / 6.5 + sd * .23) - .5, bx = b / max(.12, abs(v.x)); board += hue * uSt * 4.4 * hill(sq(g * 6.5 / (.42 + bx))) * sq(1. - 4. * g * g) * smoothstep(4.4 - b, 5. + b, h) * (1. - smoothstep(9. - b, 10.5 + b, h)) / (1. + 1.6 * bx); // and the tall ones on the corner of a house, one every six metres
          #endif`}
          vec3 wall = uFog * .5 + (mix(vec3(1., .8, .56), uRc, .35) * shop * .5 + board${glass ? '' : ' + vec3(.95, .82, .66) * .22 * smoothstep(.52, .86, f) * smoothstep(5., 9., h)'}) * uEnv.x + air * smoothstep(3., 6., h) * (1. - smoothstep(8., 15. + b, h)) * f * .5;
          ${glass ? `vec2 cell = w / vec2(3.4, 3.1), ci = floor(cell), cf = fract(cell); wall += vec3(1., .8, .56) * step(.62, h21(ci + sd * 7.)) * soft(cf.x - .5, .32, .1 + rough) * soft(cf.y - .5, .26, .1 + rough) * .5 * step(4., w.y) * uEnv.x * (1. - min(uFuzz, 1.));` : ''} // flat glass shows the windows themselves
          c = mix(c, wall, up * far);
        } else c = mix(vec3(.02), uRc * .34 * smoothstep(-.4, 3., h), far);
        if (v.y < 0.) { // the road: dark, a little of the lamp over it, its white edge lines. What stands beside it comes back out of it, more the wetter it is and the flatter one looks
          vec3 ground = vec3(.013, .014, .018) + uRc * uLamp * .06 + (uFog * .3 + uSunC * .05) * uDay; float dry = 1. + v.y;
          ${glass ? '' : `
          #if defined(LEAN) || defined(EARLY)
          #else
            { float t = max(d.y, .05) / max(-v.y, .02), wide = .1 + t * (.02 + rough * .6); ground += vec3(1., .96, .88) * uLamp * .16 * hill(sq((abs(q.x + v.x * t) - uRs.z) / wide)) * min(1., .16 / wide) * exp(-t * .05); }
          #endif`}
          c = mix(c, ground + c * (.08 + .62 * uWet * uWet) * (.35 + .65 * dry * dry), smoothstep(.0, -.05 - rough * .4, v.y)); }
        // lamps
        float lh = uEnv.z > .5 ? ${TUBE_H.toFixed(1)} : ${LAMP_H.toFixed(1)};
        if (v.y > .03) {
          float t = (lh - q.y) / v.y; vec2 h = q.xz + v.xz * t; float fade = exp(-t * .03);
          if (uEnv.z > .5) c += uRc * (soft(h.x - 2.7, .22, .2 + bl * .4) + soft(h.x + 2.7, .22, .2 + bl * .4)) * soft(mod(h.y + 4.5, 9.) - 4.5, 2.4, .4) * fade * 3.2;
          else { float G = uRs.w, wd = min(gBend * t * 2.2 / max(v.y, .2), 12.); fade *= .7 / (.7 + wd) * .5 / (.5 + wd); bl += wd; // a skin that turns fast sees many lamps in one pixel: it gets their light spread out, not a scribble
            float a = mod(h.y + G * .5, G) - G * .5, b = mod(h.y, G) - G * .5;
            vec2 k = 1. / vec2(.55 + bl, 1.1 + bl * 1.6); c += uRc * (hill(sq((h.x + uRs.z - 1.5) * k.x) + sq(a * k.y)) + hill(sq((h.x - uRs.z + 1.5) * k.x) + sq(b * k.y))) * fade * 5.; } // each a long drop of light along the road, never a tile
        }
        return c + vec3(1., .6, .4) * uDay * smoothstep(-.2, .5, r.y) * .4 + air * mix(.14, .5, smoothstep(.06, .5, rough)) * smoothstep(-.3, .1, r.y) + uSunC * gSeen * (spow(max(0., dot(r, uSunD)), 60.) * 2.4 + spow(max(0., dot(r, uSunD)), 6.) * .16); // the signs and the low sun, in the paint. The light in the air has no shape: a sharp mirror takes little of it, or glass and lacquer turn to milk
      }
      // the signs going by: what falls on the paint, and what is seen in it. Colour of the sign, softer on a dull panel
      void signs(vec3 p, vec3 n, vec3 r, float rough, out vec3 fall, out vec3 seen){ fall = vec3(0.); seen = vec3(0.); vec3 m = vec3(r.x, abs(r.y), r.z);
        for (int i = 0; i < 4; i++) { vec4 g = uSg[i]; if (g.w <= 0.) break; vec3 v = g.xyz - p; float d2 = dot(v, v), d = sqrt(d2), al = dot(v.xz, uRd), q = .5 * sq(min(g.w / d, 1.)) + .004; v /= d;
          vec3 sc = uSgC[i]; sc = max(vec3(0.), mix(vec3(dot(sc, vec3(.33))), sc, .88)); fall += sc * (.04 + .96 * max(0., dot(n, v))) * (2. - 1.72 * sq(n.y)) * min(1., (.25 + .2 * g.w) * 230. / (60. + d2 - al * al)) * exp(-al * al / 72.); // each one passes: it swells as you come level with it and is gone ten metres on
          vec3 o = m - v; float hi = q + rough * .3 + .012, run = dot(o.xz, uRd); seen += uSgC[i] * hill((o.y * o.y * 1.6 + sq(dot(o.xz, vec2(-uRd.y, uRd.x))) + run * run * .28) / (hi * 1.3)) * .85 / (1. + rough * 5.); } // a smear, three times as long down the road as it is high
        seen *= r.y < 0. ? mix(1., .12 + .4 * uWet * uWet, smoothstep(0., -.1, r.y)) : 1.; } // and again, darker, out of the wet road
      ${suit ? SUIT_LID : ''}${COAT}
      ${instanced ? 'varying float vSee;' : 'uniform float uSee;'}
      vec4 gOut; void shade(){ // the haze is laid over it at one place, in main(): Windows writes it out again for every way that leads there
        ${`if (${instanced ? 'vSee' : 'uSee'} < .98 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= ${instanced ? 'vSee' : 'uSee'}) discard;`}
        vec3 V = normalize(cameraPosition - vP), n = normalize(vN); if (dot(n, V) < 0.) n = -n; vec4 mt = vM; vec3 alb = vC;${ink ? ' float pale = step(vM.z, -1.5), ink = step(vM.z, -.5) - pale; mt.z = max(mt.z, 0.);' : ''}${suit ? ' vec3 lit = vec3(0.); wearing(n, alb, mt, lit);' : ''}${worn ? ' worn(n, alb, mt);' : ''}
        ${glass || instanced || suit || worn ? '' : /* glsl */ `vec3 ab = abs(vW.xyz), dx = dFdx(vL), dy = dFdy(vL); vec2 fw = fwidth(vec2(ab.y - max(ab.x, ab.z), ab.x - ab.z));
        vec3 fp = vL; float hole = 0.; if (uWrap.z > 0. && vW.w < .9) { vec2 g; vec3 d = normalize(vL - vE); hole = smoothstep(-.05, -.02, shell(vL, g)) * step(vL.z, uWrap.w) * step(uNose[5], vL.y); for (int i = 0; i < 4; i++) { float f = shell(fp, g); fp -= d * clamp(f / max(d.z - g.x * d.x - g.y * d.y, .22), -.5, .5); } ab = vec3(step(1., abs(g.x)), 0., 1. - step(1., abs(g.x))); fw = vec2(1e-4); dx = dFdx(fp); dy = dFdy(fp); }
        if (uWrap.x > 0. && vW.w > .4) { // the livery: its colour, and gloss or matt from the same picture. Where it is cut away the paint is the paint
          float up; vec4 q = film(fp, ab, dx, dy, fw, up); vec3 e = q.rgb / max(q.a, .004);
          float on = smoothstep(0., .7, q.a) * (vW.w > .9 ? 1. : hole * max(smoothstep(.12, .66, 2.5 * min(e.r, min(e.g, e.b)) - 1.5 * max(e.r, max(e.g, e.b))), smoothstep(.28, .42, e.g - e.b) * smoothstep(.75, .88, e.r))); // teeth (all that is nearly white, or gold) cross an intake, nothing else does
          if (vW.w < .9) { float k = 1. - .8 * hole * smoothstep(.5, .9, q.a) * smoothstep(.42, .3, max(e.r, max(e.g, e.b))); alb *= k; mt.x *= k; } // and it is dark between them, also where a cooler shines
          alb = mix(alb, e * (e * (e * .3053 + .6822) + .0125), on); mt = mix(mt, vec4(.05, mix(.5, uWrap.y, smoothstep(.78, .97, q.a)), 0., 0.), on); mt.y = max(mt.y, on * max(.66 * smoothstep(.3, .8, n.y), .68 * max(0., uFuzz - 1.))); }`} // a film on a bonnet or a roof is satin: lacquer there is all mirror and washes the picture out. From the seat you look along the bonnet, where any gloss is all mirror: there the film is matt, so you see the picture
        gBend = uBend > .5 ? uBend * length(fwidth(n)) : 0.;
        float glow = mt.w;
        if (glow > .001) { // a lamp: hot in the middle, coloured at the edge
          float f = spow(clamp(dot(n, V), .001, 1.), .6); vec3 c = vC * glow * (.55 + .6 * f) + vec3(1.) * max(0., glow - 2.) * .12 * f;
          #if defined(LEAN) || defined(EARLY)
          #else
            if (uFxSkin > 0.) { float hi = max(vC.r, max(vC.g, vC.b)), way = 1. / max(.28, dot(n, V)) - 1.; c = mix(c, c * exp(-(1. - vC / max(hi, .001)) * way * .9) * (1. + .12 * way), uFxSkin * step(uEnv.w, 2.)); } // coloured plastic: the longer the way through it, the deeper the colour
          #endif
          if (uEnv.w > .5 && uEnv.w < .9) { float pale = smoothstep(.1, .25, min(vC.r, min(vC.g, vC.b))); c = mix(c, vec3(max(c.r, max(c.g, c.b))), pale * (.25 + .45 * f)) * (1. - .42 * pale); } // the pale ones burn white in the middle there and keep their colour for the glow; a full colour stays what it is
          gOut = vec4(c + vC * .05, 1.); return; }
        ${instanced ? '' : glass ? DAMAGE_GLASS : DAMAGE_PAINT}
        gSeen = sunSeen(vP, n);                                      // SUN
        float lacquer = max(vK, step(.02, mt.z)) * smoothstep(.45, .2, mt.y)${ink ? ' * (1. - ink)' : ''}; // 1 on polished paint (a stripe in the body's own colour is body: it has the flake), 0 on matt film and everything that is not bodywork
        vec3 nc = lacquer < .5 ? n : coatSkin(n, vL, length(cameraPosition - vP) * .0016); // COAT
        vec3 R = reflect(-V, nc);
        float nv = clamp(dot(n, V), 0., 1.), F = mt.x + (1. - mt.x) * spow(1. - nv, 5.) * (1. - mt.y * .8);
        vec3 tx = dFdx(n), ty = dFdy(n); float turn = min(.45, max(0., 2.2 * sqrt(dot(tx, tx) + dot(ty, ty)) - .06)), rough = min(1., mt.y + turn); // a panel that turns away within one pixel sees many lamps at once: it glows softly, it does not spark
        vec3 refl = vec3(0.), flake = vec3(0.), fall, seen;
        ${glass ? 'refl = city(R, vP, rough);' : 'for (int i = 0, m = mt.z != 0. ? 2 : 1; i < m; i++) { vec3 c = city(i == 0 ? R : normalize(mix(R, n, .55)), vP, i == 0 ? rough : .9); if (i == 0) refl = c; else flake = c; }'} // what the lacquer sees and what the flake under it sees: one text, asked twice only where there is flake
        refl /= 1. + 5. * turn; signs(vP, n, R, rough, fall, seen); refl += seen * 3.4;${suit ? ' if (vSuit > 1.5) { gOut = vec4(lid(n, V, min(.5, length(fwidth(R)) * .6 + .004)), 1.); return; }' : ''}${ink ? INK : ''}
        ${glass ? /* glsl */ `
        if (mt.x > .5) { float f = .045 + .955 * spow(1. - nv, 5.); vec3 e = refl * (f * 1.5 + .02) * min(1., vC.g * 6.2); float o = clamp(f * .5 + max(e.r, max(e.g, e.b)), .02, .92); gOut = vec4(e / o, o); return; } // METAL among the glass is the clear cover of a lamp: nothing of its own but what it mirrors
        float a = clamp(.5 + F * .9 + max(refl.r, refl.g) * .12, 0., 1.);
        vec3 c = vC * .3 + refl * (F * 1.1 + .05); ${instanced ? '' : 'if (web > 0.) { a = mix(a, .9, web); c = mix(c, vec3(.34, .37, .4) * (.35 + 2. * max(uAmb.r, max(uAmb.g, uAmb.b))) + refl * .3 + fall * .5, web); }'}
        gOut = vec4(c / a, a);` : /* glsl */ `
        float up = n.y * .5 + .5;
        vec3 amb = uAmb * (.3 + .9 * up) + uGlowC * .035 * (1. - up);
        if (uEnv.w > .5) amb = vec3(.075, .085, .115) * (.25 + .9 * up);
        vec3 L = mix(uRc, vec3(dot(uRc, vec3(.33))), .35) * uLamp * (.1 + .75 * spow(max(0., n.y), 1.5)) * .74 + uDay * vec3(1., .6, .4) * (.25 + .5 * max(0., dot(n, normalize(vec3(.34, .3, .94)))));
        if (uEnv.w > .5) L = vec3(1., .97, .93) * (.42 * spow(max(0., n.y), 1.4) + .05 + .16 * smoothstep(.2, 1., dot(n, normalize(vec3(-.5, .3, -.8)))));
        // metal flake: the base coat brightens face-on and sparkles close up
        float fl = mt.z; float spark = fl > .02 ? spow(h21(floor(vL.xz * 700.) + floor(vL.y * 700.) * 17.), 14.) * smoothstep(6., 2.5, length(cameraPosition - vP)) : 0.;
        float seat = max(0., uFuzz - 1.); spark *= 1. - seat; // over your own bonnet the paint is dark and deep, and what it mirrors is the picture: no glitter, no putty
        float still = 1. - .66 * uSt; amb *= still; L *= still;
        vec3 base = alb * (amb + L) * (1. + fl * (.8 * spow(nv, 2.) - .25));
        base += alb * fl * flake * .55 * still + alb * spark * fl * L * 1.6;
        base += alb * fall * 1.6 / (1. + .6 * max(fall.r, max(fall.g, fall.b))); base *= 1. - .55 * seat * smoothstep(.3, .9, n.y);
        base += alb * sunFall(vP, n, gSeen) * (.2 + .32 * max(0., dot(n, uSunD))); /* paint keeps its form: what faces the sun gets the most */                         // SUN
        vec3 spec = refl * F * max(.12, 1. - mt.y * 1.1) * mix(vec3(1.), alb * 1.6 + .15, step(.4, mt.x)) * (1. + 1.4 * seat);
        float under = smoothstep(.02, .42, vP.y - uRp.y + .0);
        vec3 c = base * mix(.35, 1., under) + spec * mix(.75, 1., under) + alb * vec3(1., .95, .85) * headlight(vP, n) * 1.6 + (alb + .02) * beacons(vP, n) * 2.4;
        // on the mountain no lamp and no lit wall draws the car: there the night sky does, a cold edge along everything that turns away and a little moon on what you see of it (uHigh is 1 up there and nowhere else)
        float open = uHigh * (1. - uDay) * (1. - min(1., uSunC.r)) * step(uEnv.z, .5) * step(uEnv.w, .5) * (1. - min(1., seat));
        c += open * (alb * .75 + .012) * vec3(.62, .74, 1.) * mix(.35, 1., under) * (.045 + .16 * max(0., dot(n, uSunD)) + .07 * up * up + .42 * (.2 + .8 * up) * spow(1. - nv, 3.5));
        c += (alb + .02) * vT * .055 * step(uEnv.w, .5) * (1. - uDay);
        if (uEnv.w > .5 && uEnv.w < .9) c += vec3(.6, .82, 1.) * mix(.35, 1., under) * (.3 + .7 * up) * (.13 * spow(1. - nv, 4.5)); // OUTLINE: in the world of light the pale air behind draws every form, black on black it would be gone
        c = coat(c, base, refl, nc, V, F, rough, lacquer);           // COAT
        ${ink ? PALE : ''}gOut = vec4(c${suit ? ' + lit' : ''}${worn ? ' + edged(n, V, alb, mt, beacons(vP, n), mix(uRc, vec3(1.), .45) * (1. - uDay))' : ''}, 1.);`}
      }
      void main(){ shade(); gl_FragColor = vec4(fogged(gOut.rgb, vP), gOut.a); }`,
  });
}
/** fill a material's palette. paint: {body, stripe, trim, flake} */
export function dress(mat, paint, { head = '#eaf2ff', tail = '#ff1420', caliper = '#d8121f', drl = '#dfeaff', rim = '#8d929c', cloth = '#16161c', blue = null, red = null, metal = null, smoke = 0, satin = 0, ink = null } = {}) {
  const c = mat.uniforms.uCol.value, m = mat.uniforms.uMt.value;
  const set = (i, col, f0, rough, flake, glow) => { c[i].set(col); m[i].set(f0, rough, flake, glow); };
  set(PAINT, paint.body, 0.08, 0.04, paint.flake ?? 0.4, 0); set(STRIPE, paint.stripe, ...(paint.stripe === paint.body ? [0.08, 0.04, paint.flake ?? 0.4, 0] : [0.05, 0.08, 0, 0])); // a stripe in the body's own colour is body, not a dull patch on it
  set(TRIM, '#08080a', 0.045, 0.12, 0, 0); set(RUBBER, '#111113', 0.035, 0.8, 0, 0); set(METAL, ...(paint.metal || metal || ['#6c7078', 0.55, 0.3, 0, 0]));
  set(HEAD, head, 0.04, 0.1, 0, 2.6); set(TAIL, paint.lamps?.[0] || tail, 0.04, 0.1, 0, 0.9 * (paint.lamps?.[1] || 1)); set(CLOTH, ...(Array.isArray(cloth) ? cloth : [cloth, 0.03, 0.8, 0, 0])); set(DRL, drl, 0.04, 0.1, 0, 1.6);
  set(LENS, '#020203', 0.09, 0.02, 0, 0); set(CALIPER, paint.caliper || caliper, 0.05, 0.3, 0, 0); set(RED, ...(paint.red || red || ['#ff1020', 0.04, 0.1, 0, 0.12])); set(BLUE, ...(blue || ['#1040ff', 0.04, 0.1, 0, 0.12])); /* only the police have a use for it: anybody else may keep one more finish in it */ set(RIM, paint.alloy || rim, 0.5, 0.2, 0, 0); set(LINE, paint.lit || paint.line || '#8ff2ff', 0.04, 0.1, 0, 1.9); /* lit: what a lamp has to be made of to look like line when it burns, for a colour that goes pale */
  if (satin) { m[TRIM].z = m[LENS].z = -1; m[PAINT].set(0.06, satin, -2, 0); if (paint.stripe === paint.body) m[STRIPE].copy(m[PAINT]); m[RIM].z = -2; } // ceramic and not lacquer, and white in any light (satin.js): -2 says so
  if (smoke) { const d = Math.max(c[PAINT].r, c[PAINT].g, c[PAINT].b, 0.02); c[PAINT].multiplyScalar(((1 - smoke) * (0.35 + 0.65 * d)) / d); m[PAINT].set(0.09, 0.03, 0, 0); } // glass and not lacquer: the paint is only the tint in it, and equally deep whichever paint it is
  if (ink) { c[PAINT].set(ink[0]); m[PAINT].set(ink[1], ink[2], -1, 0); c[TRIM].set(ink[0]); m[TRIM].set(ink[1] * 0.8, ink[2] + 0.06, -1, 0); m[METAL].z = m[RIM].z = m[LENS].z = -1; } // satin black: -1 where the flake stands says so to the shader
  return mat;
}
const SPLIT = { vespera: 'aft', tenrai: 'fore' }; // strakes as long as the door, or one hollowed out from end to end: the number stands on the back wing, or right behind the front wheel
const FLAP = new Set(['aliseo', 'tenrai', 'skadi', 'sturm', 'colosse']); // a blade lies close over the tail: words there would be read twice
const BOOT = { yoru: [0.27, 0.15], ryusei: [0.3, 0.17], wedge: [0.3, 0.17] }; // and room for one between the back window and the edge of the tail: how far in, how big. The others have an engine there
const LID = { tenrai: [0.23, 0.135], yoru: [0.3, 0.19] }; // a duct opens in the middle of the bonnet: how far back from the nose there is room for a number, and how big it may be
/** a car that brings its own body has no curves to read, so its painted panels are felt with a hand: how wide, how high the shoulder and the nose are, where the screen
 *  meets the bonnet and the roof is flat. Points every few centimetres on every painted piece, once, when the car first wears a livery */
function feel(G, S) {
  const D = 0.06, Z0 = -S.L / 2, n = Math.ceil(S.L / D) + 1, row = (v) => new Array(n).fill(v), wide = row(0), high = row(0), top = row(0), glass = row(0), pts = []; let nose0 = 9, tail0 = 9, brow = 0, sill = 9;
  const over = (g, paint, f) => { const P = g.attributes.position.array, N = g.attributes.normal.array, a = g.attributes.aS?.array, I = g.index.array; for (let t = 0; t < I.length; t += 3) { const [i, j, k] = [I[t], I[t + 1], I[t + 2]]; if (paint && Math.round(a[i]) !== PAINT) continue; const q = [0, 1, 2].map((d) => [P[i * 3 + d], P[j * 3 + d], P[k * 3 + d]]), m = Math.min(12, Math.max(1, Math.ceil((Math.max(...q[2]) - Math.min(...q[2])) / D * 1.5))); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const w = m - u - v, at = q.map((c) => (c[0] * u + c[1] * v + c[2] * w) / m); f(...at, N[i * 3], N[i * 3 + 1], N[i * 3 + 2], Math.min(n - 1, Math.max(0, Math.round((at[2] - Z0) / D)))); } } };
  over(G.body, true, (x, y, z, a, b, c, i) => { x = Math.abs(x); a = Math.abs(a); if (y < 0.8) wide[i] = Math.max(wide[i], x); if (x < 0.25) top[i] = Math.max(top[i], y); if (a > Math.abs(b) && y < 1.02) pts.push([x, y, i]); if (z < Z0 + 0.3) { nose0 = Math.min(nose0, y); if (x < 0.5 && -c > Math.abs(b) && -c > a) brow = Math.max(brow, y); } if (z > -Z0 - 0.15) tail0 = Math.min(tail0, y); if (Math.abs(z) < 0.3) sill = Math.min(sill, y); });
  over(G.glass, false, (x, y, z, a, b, c, i) => { if (Math.abs(x) < 0.25) glass[i] = Math.max(glass[i], y); }); for (const [x, y, i] of pts) if (x > wide[i] - 0.11) high[i] = Math.max(high[i], y); if (brow) high[0] = brow;
  const line = (r) => { const o = r.map((v, i) => [Z0 + i * D, v]).filter(([, v]) => v > 0); return o.filter((_, i) => i % 3 === 0 || i === o.length - 1); }, roof = top.map((v, i) => Math.max(v, glass[i])), peak = Math.max(...roof), first = glass.findIndex((v) => v > 0), last = n - 1 - [...glass].reverse().findIndex((v) => v > 0), up = roof.findIndex((v) => v > peak - 0.025); let down = up; while (down < n - 1 && roof[down + 1] > peak - 0.09) down++;
  const at = (i) => Z0 + i * D; return { hw: line(wide), ys: line(high), sill, nose0, tail0, cz: [at(first), at(last)], screen: [at(first), at(up) - 0.03], roofPanel: [at(up) + 0.04, Math.max(at(up) + 0.3, at(down))] };
}
/** the front of a car as one smooth sheet, holes closed: z = n0 + n1 x^2 + n2 x^4 + n3 y + n4 y^2 (y from 0.4 up), laid through all the paint there that looks forward */
export function shellOf(G, M) {
  if (G.shell) return G.shell; const P = G.body.attributes.position.array, N = G.body.attributes.normal.array, a = G.body.attributes.aS.array, I = G.body.index.array, y0 = M.low(M.Z0) - 0.03, y1 = M.ys(M.Z0) + 0.03, f = (x, y) => [1, x * x, x ** 4, y - 0.4, (y - 0.4) ** 2], fore = new Map(); let n = [M.Z0, 0.3, 0.1, 0, 0];
  for (let t = 0; t < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]]; if (Math.round(a[q[0]]) !== PAINT) continue; const at = q.map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), z = Math.min(...at.map((v) => v[2])), [u, v, w] = [0, 1, 2].map((d) => Math.abs(N[q[0] * 3 + d] + N[q[1] * 3 + d] + N[q[2] * 3 + d])); if (z > M.zf - M.af || w < u * 0.7 || w < v * 0.7) continue;
    const m = Math.min(16, Math.max(1, Math.ceil(Math.max(...[0, 1, 2].map((d) => Math.max(...at.map((v) => v[d])) - Math.min(...at.map((v) => v[d])))) / 0.04))); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const [x, y, z] = [0, 1, 2].map((d) => (at[0][d] * i + at[1][d] * j + at[2][d] * (m - i - j)) / m); if (y < y0 || y > y1 || z > M.zf - M.af) continue; const cell = `${Math.round(Math.abs(x) / 0.08)} ${Math.round(y / 0.04)}`, was = fore.get(cell); if (!was || z < was[2]) fore.set(cell, [x, y, z]); } }
  const pts = [...fore.values()]; // of all that looks forward, only what stands in front
  for (let pass = 0; pass < 6; pass++) { const A = n.map((_, i) => n.map((_, j) => (i === j ? 1e-5 : 0))), b = n.map((v, i) => 1e-5 * v); for (const [x, y, z] of pts) { const v = f(x, y), off = z - v.reduce((s, q, i) => s + q * n[i], 0), k = pass && off > 0.03 ? 0.0009 / off ** 2 : 1; for (let i = 0; i < 5; i++) { b[i] += k * v[i] * z; for (let j = 0; j < 5; j++) A[i][j] += k * v[i] * v[j]; } } // what lies behind the sheet (the inside of an intake) counts less every time round
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { const k = A[j][i] / A[i][i]; b[j] -= k * b[i]; for (let l = i; l < 5; l++) A[j][l] -= k * A[i][l]; } n = [0, 0, 0, 0, 0]; for (let i = 4; i >= 0; i--) n[i] = (b[i] - n.reduce((s, v, j) => s + (j > i ? A[i][j] * v : 0), 0)) / A[i][i]; }
  return (G.shell = [...n, M.low(M.Z0) - 0.005]); // and how low it hangs: a splitter is not a lip
}
/** the car as a livery's brush needs it: its own wheels, sills, shoulders, roof and lamps, in metres. liveries.js draws to these, never to numbers of its own.
 *  Lamps that lift out of the bonnet: the eye is on the lid, whether they stand or lie when the picture is drawn */
export function measure(kind, G) {
  if (isBike(kind)) { const k = (v) => () => v, own = BIKES[kind].measure; return { kind, bike: true, L: own.Z1 - own.Z0, ...own, ...Object.fromEntries(['hw', 'ys', 'yc', 'edge', 'low', 'roof'].map((n) => [n, typeof own[n] === 'function' ? own[n] : k(own[n])])), lamp: G.lamps.head[0], tail: G.lamps.tail[0] }; }
  const S = SPECS[kind], Z0 = -S.L / 2, Z1 = S.L / 2, ar = S.archR || S.arch, ry = S.wrR || S.wr, bare = !(S.ys && S.screen && S.roofPanel && S.prof && S.nose0 != null), F = bare && G.body ? (G.felt ||= feel(G, S)) : {};
  const hw = curve(S.hw || F.hw), ys = curve(S.ys || F.ys), r1 = S.prof ? curve(S.prof)(1) : 0.12, sill = S.sill ?? F.sill, n0 = S.nose0 ?? F.nose0, t0 = S.tail0 ?? F.tail0;
  const low = (z) => sill + (n0 - sill) * ss(S.zf - S.arch, Z0, z) + (t0 - sill) * ss(S.zr + ar, Z1, z);
  return { kind, L: S.L, Z0, Z1, zf: S.zf, zr: S.zr, af: S.arch, ar, ry: S.wr, rr: ry, sill, hw, ys, edge: (z) => hw(z) - r1, low, cz: S.cz || F.cz, screen: S.screen || F.screen, roofPanel: S.roofPanel || F.roofPanel, split: SPLIT[kind], lid: LID[kind], boot: BOOT[kind], flap: FLAP.has(kind), lamp: G.lids?.[0]?.open || G.lamps.head[0], tail: G.lamps.tail[0] };
}
// the picture itself: one at a time, for the car you drive. Changing the car draws it again, to that car's measure
let worn = null; // { key, tex, look, by }, by = the materials that wear it: for a moment that is two, the far form of your car and the near one that takes its place
const bare = (u) => { u.tWrap.value = BLANK; u.uWrap.value.x = 0; }, shed = () => { worn?.tex.dispose(); worn = null; }, undress = (mat) => { if (worn?.by.delete(mat) && !worn.by.size) shed(); }; // a picture nobody wears goes back at once: it is 30 MB of the graphics card
const sheetOf = (p, kind, G, k) => { const c = document.createElement('canvas'); c.width = Math.round(ATLAS.W * k); c.height = Math.round(ATLAS.H * k); const look = drawWrap(c.getContext('2d'), p.wrap, { ...measure(kind, G), pale: !!p.pale, body: p.body, head: isBike(kind) ? null : (G.head ??= headOf(G.glass)) }, k); return look && { canvas: c, look }; };
function wear(mat, p, kind, G) {
  const u = mat.uniforms, id = p.wrap, small = !!p.small, k = small ? 0.5 : p.fine ? 1.5 : 1, key = `${id}|${kind}|${k}|${p.body}`, W = typeof document !== 'undefined' && id; // pale: some liveries put a dark film on a light paint
  if (!u.uWrap) return;
  if (!W) { undress(mat); bare(u); return; }
  if (worn?.key !== key) {
    shed(); const S = sheetOf(p, kind, G, k); if (!S) { bare(u); return; } const { canvas: c, look } = S;
    const tex = new THREE.CanvasTexture(c); tex.flipY = false; tex.premultiplyAlpha = true; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = small ? 4 : 8; worn = { key, tex, look, by: new Set() }; tex.onUpdate = () => { if (tex.source.dataReady) c.width = c.height = 1; }; /* it is on the card now (dock.js sends it in strips, and says so at the end): the canvas gives its 20 to 50 MB back */ // the shader opens the colours itself, after the mixing, so no dark rim grows round a cut edge
  }
  worn.by.add(mat); u.tWrap.value = worn.tex; if (worn.look.over && SPECS[kind]) u.uNose.value = shellOf(G, measure(kind, G)); u.uWrap.value.set(1, worn.look.shine ?? 0.06, worn.look.over ? 1 : 0, SPECS[kind] ? SPECS[kind].zf - SPECS[kind].arch - 0.01 : BIKES[kind]?.measure?.faired ? -10 : -9); // -10: a bike whose sides are all panel, the livery runs over the whole of them
}

// ---------------------------------------------------------------- car bodies from a spec
export const SPECS = {
  // VANTA GT: long, low, wide at the hips. Blade lamps, a cab-forward canopy, one unbroken tail light
  wedge: {
    L: 4.6, wr: 0.35, zf: -1.4, zr: 1.36, tw: 0.27, arch: 0.39, sill: 0.15, tail0: 0.4, floor1: 0.2, nose0: 0.17,
    hw: [[-2.3, 0.66], [-2.22, 0.78], [-2.05, 0.885], [-1.75, 0.945], [-1.4, 0.975], [-0.85, 0.94], [-0.1, 0.905], [0.55, 0.93], [1.0, 0.975], [1.4, 0.99], [1.85, 0.955], [2.12, 0.885], [2.25, 0.8], [2.3, 0.72]],
    ys: [[-2.3, 0.47], [-2.05, 0.565], [-1.75, 0.7], [-1.4, 0.79], [-0.95, 0.755], [-0.2, 0.735], [0.5, 0.79], [1.1, 0.875], [1.5, 0.895], [2.0, 0.875], [2.3, 0.86]],
    yc: [[-2.3, 0.455], [-2.0, 0.53], [-1.5, 0.625], [-1.0, 0.7], [-0.6, 0.76], [0.6, 0.84], [1.4, 0.875], [1.9, 0.885], [2.2, 0.93], [2.3, 0.955]],
    prof: [[0, 0.075], [0.08, 0.02], [0.17, 0.028], [0.4, 0.05], [0.62, 0.012], [0.74, 0], [0.88, 0.012], [1, 0.055]], scallop: 0.05, bulge: 0.13, bulgeR: 0.07, peak: 0.42,
    roof: [[-0.98, 0.7], [-0.7, 0.835], [-0.3, 1.005], [0.05, 1.105], [0.36, 1.14], [0.75, 1.115], [1.2, 1.02], [1.6, 0.93], [1.86, 0.88]],
    cab: [[-0.98, 0.4], [-0.75, 0.6], [-0.35, 0.735], [0.1, 0.775], [0.6, 0.76], [1.15, 0.67], [1.6, 0.5], [1.86, 0.3]], cz: [-0.98, 1.86], tumble: 0.2, square: 0.4,
    rail: 0.8, screen: [-0.93, -0.06], roofPanel: [0.02, 0.82], style: 'gt',
  },
  sedan: {
    L: 4.7, wr: 0.33, zf: -1.42, zr: 1.36, tw: 0.22, arch: 0.375, sill: 0.2, tail0: 0.26, nose0: 0.2, plain: true,
    hw: [[-2.35, 0.7], [-2.2, 0.82], [-1.9, 0.88], [0, 0.9], [1.9, 0.88], [2.25, 0.82], [2.35, 0.72]],
    ys: [[-2.35, 0.7], [-1.8, 0.8], [-0.8, 0.88], [0.8, 0.93], [2, 0.95], [2.35, 0.93]], yc: [[-2.35, 0.73], [-1.8, 0.84], [-0.8, 0.93], [0.8, 0.98], [2, 1.0], [2.35, 0.97]],
    prof: [[0, 0.05], [0.3, 0.01], [0.7, 0], [1, 0.05]], scallop: 0.01, bulge: 0.09, bulgeR: 0.05, peak: 0.1,
    roof: [[-1.0, 0.93], [-0.35, 1.28], [0, 1.4], [0.5, 1.43], [1.0, 1.38], [1.55, 1.14], [1.85, 1.0]], cab: [[-1, 0.66], [-0.3, 0.76], [0.6, 0.77], [1.85, 0.62]], cz: [-1, 1.85], tumble: 0.17, square: 0.5,
    rail: 0.92, screen: [-0.97, -0.1], roofPanel: [-0.02, 1.0], style: 'plain',
  },
  hatch: {
    L: 3.95, wr: 0.31, zf: -1.24, zr: 1.22, tw: 0.2, arch: 0.355, sill: 0.2, tail0: 0.24, nose0: 0.2, plain: true,
    hw: [[-1.975, 0.68], [-1.85, 0.8], [-1.5, 0.85], [0, 0.87], [1.6, 0.86], [1.9, 0.8], [1.975, 0.72]],
    ys: [[-1.975, 0.72], [-1.4, 0.86], [-0.7, 0.93], [1, 1.0], [1.975, 1.0]], yc: [[-1.975, 0.76], [-1.4, 0.92], [-0.7, 1.0], [1, 1.03], [1.975, 1.02]],
    prof: [[0, 0.05], [0.3, 0.01], [0.7, 0], [1, 0.05]], scallop: 0.01, bulge: 0.12, bulgeR: 0.05, peak: 0.1,
    roof: [[-0.95, 1.0], [-0.4, 1.34], [0, 1.5], [0.6, 1.54], [1.3, 1.5], [1.75, 1.3], [1.95, 1.05]], cab: [[-0.95, 0.64], [-0.3, 0.74], [1.2, 0.75], [1.95, 0.66]], cz: [-0.95, 1.95], tumble: 0.14, square: 0.45,
    rail: 0.92, screen: [-0.92, -0.14], roofPanel: [-0.05, 1.4], style: 'plain',
  },
  ...COPS, // the four of the police: cops/
  ...MARQUES, // the ones from marques.js: they bring their own channels, glass and faces
};

/** q 0..1 = how fine. driver = someone in the seat */
export function buildCar(spec, q = 1, o) { const w = carSteps(spec, q, o); let r = w.next(); while (!r.done) r = w.next(); return r.value; }
/** the same, a panel at a time: call next() while there is time. The last one has the car */
export function* carSteps(spec, q, { driver = true, police = false, taxi = false } = {}) {
  const S = spec, jobs = [], m = new Mesh(), g = new Mesh(), Z0 = -S.L / 2, Z1 = S.L / 2, hi = q > 0.7, mid = q > 0.35; m.fine = hi; m.jobs = g.jobs = jobs;
  if (S.body) return yield* ownBody(S, q, { driver }); // a car that brings its own skin
  const AX = [[S.zf, S.wr, S.arch], [S.zr, S.wrR || S.wr, S.archR || S.arch]], aR = AX[1][2], tw = [S.tw, S.twR || S.tw], own = !!S.faces, bare = S.skin === false, sz = S.sz || 0; // each axle: z, tyre radius, arch radius
  if (S.own) { // a car with a body of its own: the same pieces come out, made its own way
    const w = curve(S.hw), lamps = { head: [], tail: [], pipe: [] }, aero = new Mesh(), stay = new Mesh(), shut = {}; aero.fine = stay.fine = hi; aero.jobs = stay.jobs = jobs;
    yield* S.own({ THREE, m, g, aero, stay, S, q, hi, mid, driver, police, lamps, slab, lin, curve, shut, ...SLOT }); for (const f of jobs) { f(); yield; }
    return { body: m.build(), glass: g.build(), aero: aero.c ? aero.build() : null, stay: stay.c ? stay.build() : null, shut, wheels: [0, 0, 1, 1].map((k, i) => { const sg = i % 2 ? 1 : -1, z = AX[k][0]; return [sg * (w(z) - tw[k] / 2 - 0.022 + (S.poke?.[k] || 0)), AX[k][1], z, sg, tw[k], S.camber?.[k] || 0]; }), wr: S.wr, tw: S.tw, lamps, lids: [], L: S.L, W: w(S.zr) };
  }
  const hw = curve(S.hw), ys = curve(S.ys), yc = curve(S.yc), prof = curve(S.prof), roof = curve(S.roof), cab = curve(S.cab);
  const End = S.end ?? Z1; // a car may bring a tail of its own: the shared skin then stops at S.end, and S.foot says how high the bottom edge runs behind the back wheel
  const flat = (z) => S.foot && z > S.zr ? S.foot(z) : S.sill + (S.tail0 - S.sill) * ss(S.zr + aR * (S.floor1 ? 0.55 : 1), S.floor1 ? S.zr + aR + 0.16 : Z1, z) + (S.nose0 - S.sill) * ss(S.zf - S.arch, Z0, z); // the bottom edge as if there were no wheels
  const low = (z) => { // the bottom edge: sill, arches, and a lift towards the tail
    let y = flat(z);
    for (const [w, r, a] of AX) { const d = a * a - (z - w) * (z - w); if (d > 0) y = Math.max(y, r + Math.sqrt(d)); }
    return y;
  };
  // the bow of the nose and tail seen from above. u = across the deck, so it is nothing at the edge and the corner closes on the flank
  const front = (z, u) => S.bulge * (1 - Math.min(1, u * u)) * Math.max(0, 1 - (z - Z0) / 0.95) ** 2, rear = (z, u) => S.bulgeR * (1 - Math.min(1, u * u)) * Math.max(0, 1 - (Z1 - z) / 0.8) ** 2;
  const flank = (sg, fx) => (z, h) => {
    z = clamp(z, Z0, Z1); const yb = low(z), yt = ys(z), y = yb + (yt - yb) * h, H = clamp((y - S.sill) / (yt - S.sill), 0, 1);
    let x = hw(z) - prof(H);
    x -= S.scallop * ss(-0.95, -0.35, z) * ss(0.95, 0.45, z) * Math.exp(-(((H - 0.42) / 0.24) ** 2)); // waisted doors
    for (const [w, r, a] of AX) { const d = Math.hypot(z - w, y - r) - a; x += (S.lip ?? (S.style === 'box' ? 0.0 : 0.022)) * Math.exp(-((d / 0.07) ** 2)) * (S.even ? 1 - ss(0.86, 1, H) : 1); } // rolled arches
    if (fx) x -= fx(z, H, y);                                                                                       // channels cut into the body
    return [sg * x, y, S.rake ? z + S.rake(z, y) : z];
  };
  const side = (sg) => flank(sg, S.cut);
  const deck = ((z, u) => { // u -1..1 across
    z = clamp(z, Z0, Z1); const xs = hw(z) - prof(1), a = Math.abs(u), k = 1 - ss(S.peak * 0.25, S.peak + 0.28, 1 - a); let y = yc(z) + (ys(z) - yc(z)) * k - (S.dip ? S.dip(z, a) : 0);
    const x = xs * u; if (S.dip) { const d = aR * aR - (z - S.zr) ** 2; if (d > 0) y += Math.max(0, AX[1][1] + Math.sqrt(d) + 0.012 - y) * ss(0.42, 0.56, Math.abs(x)); } // never down into the wheel arch
    y += 0.018 * (1 - u * u); return [x, y, z - front(z, u) + rear(z, u) + (S.rake ? S.rake(z, y) : 0)];
  });
  const nose = ((u, v) => { const e = side(1)(Z0, v), x = e[0] * u; const c = 0.018 * (1 - u * u); return [x, e[1] + c * v + (deck(Z0, u)[1] - ys(Z0) - c) * ss(0.5, 1, v), e[2] - S.bulge * (1 - u * u) - (S.snout ?? 0.045) * Math.sin(Math.PI * clamp(v, 0, 1)) * (1 - u ** 6)]; });
  const tail = ((u, v) => { const e = side(1)(Z1, v), x = e[0] * u, top = deck(Z1, u)[1]; return [x, e[1] + (top - ys(Z1)) * ss(0.5, 1, v), e[2] + S.bulgeR * (1 - u * u) + 0.03 * Math.sin(Math.PI * clamp(v, 0, 1)) * (1 - u ** 8) - 0.1 * (1 - ss(0, 0.5, v)) * (1 - u ** 8)]; });
  const canopy = (z, a) => { // a 0..pi, right side to left side
    z = clamp(z, S.cz[0], S.cz[1]); const b = Math.min(ys(z), yc(z)) - 0.05, H = roof(z) - b, c = Math.cos(a), s = Math.max(0, Math.sin(a));
    const x = c * (1 + S.square - S.square * c * c) * cab(z), yn = s ** (S.crown || 0.72);
    return [x * (1 - S.tumble * yn * yn), b + H * yn, z];
  };
  // stations: dense where it curves
  const zs = new Set(), hard = []; const ns = Math.round(14 + 40 * q); for (let i = 0; i <= ns; i++) zs.add(+(Z0 + (S.L * (1 - Math.cos((Math.PI * i) / ns))) / 2 * 0.5 + (S.L * i) / ns * 0.5).toFixed(4));
  if (S.zs && mid) for (const z of S.zs) zs.add(z);
  for (const [w, r, a] of AX) { const k = Math.round(6 + 12 * q); for (let i = 0; i <= k; i++) zs.add(+(w - a * Math.cos((Math.PI * i) / k) * 0.9999).toFixed(4)); for (const e of [-1, 1]) hard.push(w + e * a * 0.9999, w + e * (a + 0.003)); } // a station either side of the arch's edge: the sill ends there, clean
  const Z = [...[...zs].filter((z) => hard.every((h) => Math.abs(h - z) > 0.006)).sort((a, b) => a - b).filter((z, i, A) => !i || z - A[i - 1] > 0.004), ...hard].sort((a, b) => a - b).filter((z) => z < End - 0.004 || !S.end).concat(S.end ? [End] : []);
  const KR = [0, 0.26, 0.36, 0.66, 0.78, 1], hs = S.rows && mid ? KR.slice(1).flatMap((b, i) => lin(KR[i], b, (hi ? [7, 3, 8, 3, 5] : [2, 1, 3, 1, 2])[i] + 1).slice(i ? 1 : 0)) : own && hi ? lin(0, 1, 27) : own && mid ? lin(0, 1, 11) : hi ? [0, 0.05, 0.1, 0.16, 0.24, 0.33, 0.42, 0.52, 0.6, 0.66, 0.72, 0.8, 0.88, 0.94, 1] : mid ? [0, 0.1, 0.25, 0.42, 0.62, 0.74, 0.88, 1] : [0, 0.3, 0.7, 1];
  // where a channel is cut, the rows of the mesh follow its edges, so the edge is a line and not a row of teeth
  // even = a car all of soft light: its rows go on level over the arches and the light is worked out along them, so a reflection runs over a wheel without a step
  const bend = S.even && mid ? (z, k) => {
    const b = low(z), t = ys(z) - b, f = flat(z), w = ss(S.zf + S.arch, S.zf + S.arch + 0.12, z) * (1 - ss(S.zr + aR + 0.03, Z1 - 0.05, z)), r = S.rows(z), at = (i) => (i < 1 ? 0 : i > 4 ? 1 : Math.max(i * 0.02, (f + (ys(z) - f) * KR[i] + (r[i - 1] - f - (ys(z) - f) * KR[i]) * w - b) / t));
    let i = 0; while (i < 4 && k > KR[i + 1]) i++; return at(i) + (at(i + 1) - at(i)) * (k - KR[i]) / (KR[i + 1] - KR[i]);
  } : S.rows && mid ? (z, k) => { const w = ss(S.zf + S.arch, S.zf + S.arch + 0.12, z) * (1 - ss(S.zr - aR - 0.02, S.zr - aR + 0.02, z)); if (w <= 0) return k; const b = low(z), t = ys(z) - b, R = [0, ...S.rows(z).map((y) => clamp((y - b) / t, 0, 1)), 1]; let i = 0; while (i < 4 && k > KR[i + 1]) i++; return k + (R[i] + (R[i + 1] - R[i]) * (k - KR[i]) / (KR[i + 1] - KR[i]) - k) * w; } : (z, k) => k;
  if (!bare) { // a car with skin: false brings its own body, floor, wells and glass (marques/skin.js)
  m.mirrorX(() => { const F = side(1); m.surf((z, k) => F(z, bend(z, k)), Z, hs, PAINT, 0, S.even ? (z, k, d) => { const b = low(z), y = b + (ys(z) - b) * clamp(bend(z, k), 0, 1), q = clamp(z + d, Z0, Z1), l = low(q); return F(q, clamp((y - l) / (ys(q) - l), 0, 1)); } : undefined); m.surf(deck, Z, lin(0, 1, own && hi ? 19 : hi ? 13 : mid ? 7 : 4), PAINT); });
  // nose and tail: each half drawn as the other's mirror, and a strip at the corner that has the flank's own rows, so no crack opens there
  for (const f of S.end ? [nose] : [nose, tail]) { const E = [0.88, 0.93, 0.97, 1]; if (mid) m.mirrorX(() => { m.surf(f, [...lin(0, 0.8, hi ? 9 : 4), 0.88, 0.94], lin(0, 1, hi ? 13 : 7), PAINT); m.surf(f, hi ? E : [0.88, 1], hs, PAINT); }); else m.surf(f, lin(-1, 1, 9), lin(0, 1, 5), PAINT); }
  // wheel wells: a liner that meets the body all the way round, and a wall behind the wheel so nobody sees into the cabin
  m.mirrorX(() => { AX.forEach(([w, r, A], i) => {
    const n = hi ? 20 : 10, x0 = hw(w) - tw[i] - 0.082 + (S.poke?.[i] || 0), P = (t) => { const e = t < 0 ? 1 : -1, z = w + e * (A + 0.002); if (t < 0 || t > 1) { const d = Math.min(1, t < 0 ? -t : t - 1), y1 = low(w + e * (A + 0.003)), y = r + (y1 - r) * d; return [side(1)(w + e * (A + 0.003), clamp((y - y1) / (ys(z) - y1), 0, 1))[0], y, z]; } const a = t * Math.PI; return [side(1)(w + Math.cos(a) * A * 0.9998, 0)[0], r + Math.sin(a) * (A - (S.even ? 0 : 0.002)), w + Math.cos(a) * (A + (S.even ? 0 : 0.002))]; };
    const T = [-1, -0.001, ...(S.even && mid ? Z.filter((z) => Math.abs(z - w) < A).map((z) => Math.acos((z - w) / A) / Math.PI).reverse() : lin(0, 1, n)), 1.001, 2]; m.surf((t, k) => { const p = P(t); return [x0 + (p[0] - (S.even ? 0.0005 : 0.003) - x0) * k, p[1], p[2]]; }, T, [0, 1], RUBBER); if (mid) m.surf((t, k) => { const p = P(t); return [x0, r - 0.05 + (p[1] - r + 0.05) * k, w + (p[2] - w) * k]; }, T, [0, 1], RUBBER);
  }); });
  const back = S.even ? tail(0, 0)[2] : Z1; // the floor ends where the tail does, however far that tucks under
  m.surf((z, x) => [x * (hw(z) - 0.1), S.sill + 0.03 + (S.floor1 || 0.12) * ss(S.zr + 0.3, Z1, z), z], lin(Z0 + 0.1, S.end ? S.zr - aR - 0.01 : back - (S.even ? 0.03 : 0.02), 8), [-1, 1], RUBBER); if (S.end) m.box(0, S.sill + 0.03, S.zr, 1.23, 0.02, aR * 2 + 0.02, RUBBER); // a car with a tail of its own: between its back wheels the floor stays between them
  if (own && !S.end) { const y = S.sill + 0.03 + S.floor1 * (S.even ? ss(S.zr + 0.3, Z1, back - 0.03) : 1); m.surf((x, t) => [x * (hw(Z1) - 0.03), y + (tail(x, 0)[1] + 0.02 - y) * t, back - 0.03], lin(-1, 1, 7), [0, 1], RUBBER); } // and up to the bumper, so nobody looks in from behind
  }

  yield;
  // ---- glasshouse
  const cz = lin(S.cz[0], S.cz[1], Math.round(8 + 22 * q)), ca = lin(0, Math.PI, Math.round(9 + 18 * q));
  if (!bare) g.surf(canopy, cz, ca, LENS);
  const rail = S.rail, rw = S.style === 'plain' ? 0.1 : 0.085, a0 = 0.06;
  const strip = (za, zb, f0, f1, n, slot = PAINT, lift = 0.007) => { for (const sg of [0, 1]) m.surf((z, t) => { const a = f0(z) + (f1(z) - f0(z)) * t; const p = canopy(z, sg ? Math.PI - a : a), c = 0.007 * (slot === PAINT ? 1 : 0.6) + lift - 0.007; return [p[0] * (1 + c / 0.7), p[1] + c, p[2]]; }, lin(za, zb, n), [0, 0.5, 1], slot); };
  const nz = Math.round(8 + 20 * q);
  if (!S.visor && !bare) {
  { const at = S.railAt || (() => rail); strip(S.cz[0] + 0.02, S.cz[1] - 0.02, (z) => at(z) - rw, (z) => at(z) + rw, nz); }                                     // roof rails, bonnet to boot
  strip(S.cz[0] + 0.02, S.cz[1] - 0.02, () => -0.02, () => a0 + 0.05, nz, TRIM);                                   // the seal round the bottom
  if (!own) {
  const bp = S.style === 'gt' ? 0.62 : S.style === 'box' ? 0.72 : 0.36;                                              // the pillar behind the door
  m.mirrorX(() => m.patch(canopy, [[bp, a0], [bp + (S.style === 'gt' ? 0.55 : S.style === 'box' ? 0.62 : 0.1), a0], [bp + (S.style === 'gt' ? 0.28 : S.style === 'box' ? 0.34 : 0.08), rail], [bp - 0.02, rail]], S.style === 'gt' ? TRIM : PAINT, 0.006, 6, 4));
  if (S.style === 'plain') m.mirrorX(() => m.patch(canopy, [[S.cz[1] - 0.62, a0], [S.cz[1] - 0.03, a0], [S.cz[1] - 0.2, rail], [S.cz[1] - 0.6, rail]], PAINT, 0.006, 5, 4));
  }
  m.surf((z, a) => { const p = canopy(z, a); return [p[0], p[1] + (S.roofSlot == null ? 0.008 : 0.014), p[2]]; }, lin(S.roofPanel[0], S.roofPanel[1], Math.round(5 + 8 * q)), lin(rail - 0.02, Math.PI - rail + 0.02, Math.round(5 + 8 * q)), S.roofSlot ?? PAINT);
  m.patch(canopy, [[S.screen[1] - 0.02, rail], [S.screen[1] - 0.02, Math.PI - rail], [S.roofPanel[0] + 0.01, Math.PI - rail], [S.roofPanel[0] + 0.01, rail]], TRIM, 0.006, 9, 2);
  }
  // someone lives in there
  if (mid) {
    m.box(0, ys(-0.4 + sz) - 0.02, -0.5 + sz, S.visor || bare ? 0.94 : 1.2, 0.1, 0.4, CLOTH, { rx: 0.1 }); // under a visor the dash is as narrow as the glass over it
    const st = 0.36, su = S.seatUp || 0, at = (p) => p.map(([x, y, z, a, b]) => [x + st - 0.36, y + su, z + sz, a, b]);
    for (const x of [-st, st]) { m.tube([[x, 0.42 + su, 0.02 + sz, 0.23, 0.07], [x, 0.44 + su, 0.36 + sz, 0.24, 0.09], [x, 0.62 + su, 0.52 + sz, 0.23, 0.09], [x, 0.88 + su, 0.62 + sz, 0.19, 0.075], [x, 1.0 + su, 0.66 + sz, 0.11, 0.06], [x, 1.03 + su, 0.67 + sz, 0.02, 0.02]], x > 0 ? CLOTH : STRIPE + 0.31, 10, 8, 0.7); } // the driver's in the colour of the car's stripe, as dark as cloth under a roof is
    m.geo(new THREE.TorusGeometry(0.17, 0.018, 6, 18).rotateX(-0.45).translate(st, ys(sz) + 0.05 + (S.helm || 0), -0.26 + sz), RUBBER);
    if (driver) { const y = Math.min(roof(0.4 + sz) - 0.24, 0.98 + su); const t = y - su; /* a neck, two shoulders and the belts over them, so the helmet sits on somebody */ m.tube(at([[0.36, 0.5, 0.38, 0.2, 0.12], [0.36, t - 0.23, 0.42, 0.225, 0.125], [0.36, t - 0.175, 0.42, 0.17, 0.1], [0.36, t - 0.135, 0.41, 0.075, 0.075]]), CLOTH + 0.36, 7, 8); if (hi) for (const e of [-1, 1]) m.tube(at([[0.36 + e * 0.085, t - 0.155, 0.4, 0.026, 0.012], [0.36 + e * 0.088, t - 0.2, 0.302, 0.026, 0.01], [0.36 + e * 0.06, 0.56, 0.262, 0.026, 0.01]]), CALIPER, 5, 5); const who = Object.keys(SPECS).find((k) => SPECS[k] === S), fine = hi ? 0.5 : 0.2; yield* forge(who, fine); helmet(m, { x: st, y: y - 0.004, z: 0.36 + sz, size: 0.94 }, who, fine); const w = ys(sz) + 0.08 + (S.helm || 0) - su; m.tube(at([[0.18, 0.72, 0.4, 0.05, 0.05], [0.16, 0.62, 0.12, 0.045, 0.045], [0.25, w, -0.2, 0.035, 0.035]]), CLOTH, 5, 6); m.tube(at([[0.54, 0.72, 0.4, 0.05, 0.05], [0.57, 0.62, 0.12, 0.045, 0.045], [0.48, w, -0.2, 0.035, 0.035]]), CLOTH, 5, 6); }
  }
  // mirrors
  if (!S.mirrors) m.mirrorX(() => { const z = S.screen[0] + (S.style === 'gt' ? 0.62 : 0.42), y = ys(z) + 0.14, x = hw(z) + 0.07; m.ball(x, y, z, 0.105, 0.062, 0.075, PAINT, hi ? 14 : 8, hi ? 9 : 5); m.box(x, y, z + 0.055, 0.16, 0.08, 0.02, LENS); m.box(x - 0.1, y - 0.06, z, 0.18, 0.025, 0.05, TRIM, { rz: 0.5 }); });

  yield;
  // the outline seen from above, for the splitter
  const plan = (x) => { const e = side(1)(Z0, 0.3)[0], a = Math.abs(x); if (a < e) return Z0 - S.bulge * (1 - (a / e) ** 2); let z = Z0; while (z < Z0 + 0.7 && hw(z) - 0.05 < a) z += 0.01; return z; };
  // ---- faces
  const Sd = side(1);
  const lids = [], lamps = { head: [], tail: [], pipe: [] }, aero = new Mesh(); aero.fine = hi; aero.jobs = jobs; const stay = new Mesh(); stay.fine = hi; stay.jobs = jobs; // the blade that turns, and the legs that only rise with it
  if (own) {
    const hAt = (z, y) => clamp((y - low(z)) / (ys(z) - low(z)), 0, 1); // the side's own parameter at a height in metres
    const steps = S.faces({ THREE, m, g, aero, stay, S, Z0, Z1, hi, mid, hw, ys, yc, roof, low, deck, nose, tail, canopy, plan, Sd, skin: flank(1, null), hAt, lamps, lids, AX, tw, slab, lin, ss, clamp, curve, ...SLOT }); if (steps?.next) yield* steps; // a big drawing may stop for breath too
  } else if (S.style === 'gt') {
    // front: one dark mouth, two side ducts, blade lamps wrapping the corner
    m.patch(nose, [[-0.56, 0.1], [0.56, 0.1], [0.44, 0.5], [-0.44, 0.5]], RUBBER, 0.004, 14, 4);
    for (let k = 0; k < (hi ? 4 : 2); k++) { const v = 0.17 + k * 0.085, w = 0.53 - k * 0.026; m.patch(nose, [[-w, v], [w, v], [w, v + 0.022], [-w, v + 0.022]], TRIM, 0.016, 14, 2); }
    m.mirrorX(() => {
      m.patch(nose, [[0.66, 0.1], [0.97, 0.14], [0.97, 0.52], [0.58, 0.46]], RUBBER, 0.004, 6, 4); m.patch(nose, [[0.8, 0.12], [0.83, 0.12], [0.8, 0.5], [0.77, 0.5]], PAINT, 0.03, 2, 4);
      m.patch(nose, [[0.52, 0.68], [1, 0.62], [1, 0.9], [0.56, 0.84]], LENS, 0.005, 10, 4); m.patch(Sd, [[-2.3, 0.62], [-1.98, 0.8], [-1.9, 0.93], [-2.3, 0.9]], LENS, 0.005, 10, 4);
      m.patch(nose, [[0.55, 0.8], [1, 0.82], [1, 0.875], [0.56, 0.83]], DRL, 0.011, 10, 2); m.patch(Sd, [[-2.3, 0.82], [-1.96, 0.89], [-1.93, 0.915], [-2.3, 0.875]], DRL, 0.011, 10, 2);
      if (mid) for (let k = 0; k < 3; k++) { const u = 0.62 + k * 0.125, v = 0.73; const p = nose(u, v); m.ball(p[0], p[1], p[2] - 0.004, 0.032, 0.024, 0.022, HEAD, 10, 7); m.patch(nose, [[u - 0.05, v - 0.075], [u + 0.05, v - 0.075], [u + 0.05, v - 0.06], [u - 0.05, v - 0.06]], METAL, 0.012, 2, 2); }
      { // bonnet vents: a dark opening with a fine edge and painted blades across, each with its front lip lifted, so from the seat you look down on paint and thin dark slots
        const P = [[-1.7, 0.32], [-1.38, 0.35], [-1.42, 0.56], [-1.65, 0.53]], at = (a, b) => [P[0][0] + (P[1][0] - P[0][0]) * a + ((P[3][0] - P[0][0]) * (1 - a) + (P[2][0] - P[1][0]) * a) * b, P[0][1] + (P[1][1] - P[0][1]) * a + ((P[3][1] - P[0][1]) * (1 - a) + (P[2][1] - P[1][1]) * a) * b];
        m.patch(deck, P, RUBBER, 0.004, 7, 7); const n = hi ? 5 : 3;
        for (let k = 0; k < n; k++) m.surf((a, b) => { const [z, u] = at((k + 0.04 + a * 0.74) / n, 0.02 + 0.96 * b), p = deck(z, u); return [p[0], p[1] + 0.004 + 0.02 * Math.max(0, 1 - a) ** 1.5, p[2]]; }, [0, 0.33, 0.66, 1], lin(0, 1, hi ? 7 : 4), PAINT);
        const e = 0.022; for (const c of [[[0, -e], [1, -e], [1, 0.02], [0, 0.02]], [[0, 0.98], [1, 0.98], [1, 1 + e], [0, 1 + e]], [[-e, -e], [0.02, -e], [0.02, 1 + e], [-e, 1 + e]], [[0.98, -e], [1 + e, -e], [1 + e, 1 + e], [0.98, 1 + e]]]) m.patch(deck, c.map(([a, b]) => at(a, b)), TRIM, 0.017, 6, 2);
      }
      m.patch(Sd, [[-0.93, 0.18], [-0.72, 0.16], [-0.62, 0.78], [-0.86, 0.72]], RUBBER, 0.012, 5, 9); if (hi) for (let k = 0; k < 3; k++) m.patch(Sd, [[-0.9 + k * 0.02, 0.27 + k * 0.15], [-0.7 + k * 0.02, 0.26 + k * 0.15], [-0.69 + k * 0.02, 0.3 + k * 0.15], [-0.89 + k * 0.02, 0.31 + k * 0.15]], TRIM, 0.016, 3, 2); // behind the front wheel
      m.patch(Sd, [[0.46, 0.4], [0.93, 0.5], [0.9, 0.86], [0.62, 0.82]], RUBBER, 0.01, 7, 8); m.patch(Sd, [[0.46, 0.38], [0.52, 0.38], [0.67, 0.84], [0.6, 0.84]], PAINT, 0.022, 3, 7);                         // the big side intake
      m.patch(Sd, [[-0.86, 0.045], [0.86, 0.045], [0.86, 0.085], [-0.86, 0.085]], STRIPE, 0.006, 22, 2);                                  // a coloured blade along the sill
      m.patch(Sd, [[-0.6, 0.12], [-0.592, 0.12], [-0.53, 0.99], [-0.538, 0.99]], RUBBER, 0.003, 2, 12); m.patch(Sd, [[0.4, 0.12], [0.408, 0.12], [0.545, 0.99], [0.537, 0.99]], RUBBER, 0.003, 2, 12);  // door
      m.patch(Sd, [[0.22, 0.79], [0.4, 0.8], [0.4, 0.825], [0.22, 0.815]], TRIM, 0.005, 4, 2);
      m.patch(tail, [[0.0, 0.0], [0.995, 0.0], [0.995, 0.3], [0.0, 0.36]], TRIM, 0.004, 12, 4);
      const e = tail(0.24, 0.42); m.cyl(e[0], e[1], e[2] + 0.0, 0.062, 0.055, 0.14, METAL, 'z', hi ? 20 : 10, true); m.cyl(e[0], e[1], e[2] + 0.02, 0.05, 0.05, 0.02, RUBBER, 'z', hi ? 18 : 10); if (!lamps.pipe.length) lamps.pipe.push([e[0], e[1], e[2] + 0.08], [-e[0], e[1], e[2] + 0.08]);
      for (const u of [0.36, 0.58, 0.8]) { const p = tail(u, 0); m.box(p[0], 0.34, Z1 - 0.2, 0.014, 0.17, 0.36, TRIM, { rx: -0.2 }); }
      lamps.head.push(nose(0.78, 0.74)); lamps.tail.push(tail(0.8, 0.74));
      m.patch(deck, [[-2.28, 0.0], [-0.95, 0.0], [-0.95, 0.075], [-2.28, 0.055]], STRIPE, 0.0035, 18, 2); m.patch(deck, [[-2.28, 0.066], [-0.95, 0.09], [-0.95, 0.1], [-2.28, 0.073]], STRIPE, 0.0035, 18, 2);
    });
    m.patch(tail, [[-0.99, 0.5], [0.99, 0.5], [0.97, 0.88], [-0.97, 0.88]], TRIM, 0.004, 20, 4);
    m.patch(tail, [[-0.99, 0.68], [0.99, 0.68], [0.99, 0.745], [-0.99, 0.745]], TAIL, 0.012, 24, 2);
    m.mirrorX(() => { m.patch(Sd, [[2.02, 0.7], [2.3, 0.68], [2.3, 0.745], [2.04, 0.735]], TAIL, 0.01, 8, 2); m.patch(tail, [[0.62, 0.6], [0.97, 0.6], [0.97, 0.64], [0.62, 0.64]], TAIL, 0.012, 8, 2); });
    // splitter, engine louvres
    slab(m, (x) => plan(x) - 0.05, 0.9, 0.115, 0.022, 0.4, TRIM);
    for (let k = 0; k < (hi ? 5 : 3); k++) { const z = 1.02 + k * 0.13; m.surf((x, t) => { const p = canopy(z + t * 0.085, Math.PI / 2 - x); return [p[0], p[1] + 0.012 + 0.022 * t, p[2]]; }, lin(-0.62 + k * 0.03, 0.62 - k * 0.03, 11), [0, 1], TRIM); }
    m.mirrorX(() => m.tube([[hw(0) - 0.05, S.sill - 0.012, -0.95, 0.07, 0.014], [hw(0) + 0.03, S.sill - 0.016, 0, 0.08, 0.014], [hw(0) + 0.05, S.sill - 0.012, 0.93, 0.07, 0.014]], TRIM, 8, 6));
  } else if (S.style === 'box') {
    m.patch(nose, [[-0.98, 0.56], [0.98, 0.56], [0.97, 0.9], [-0.97, 0.9]], RUBBER, 0.004, 14, 4); // full-width dark grille
    for (let k = 0; k < (hi ? 3 : 1); k++) m.patch(nose, [[-0.4, 0.62 + k * 0.08], [0.4, 0.62 + k * 0.08], [0.4, 0.645 + k * 0.08], [-0.4, 0.645 + k * 0.08]], METAL, 0.012, 8, 2);
    m.patch(nose, [[-0.55, 0.1], [0.55, 0.1], [0.55, 0.38], [-0.55, 0.38]], RUBBER, 0.004, 12, 4);
    m.patch(nose, [[-0.5, 0.16], [0.5, 0.16], [0.5, 0.33], [-0.5, 0.33]], METAL, 0.01, 10, 3); // intercooler
    m.mirrorX(() => {
      for (const u of [0.56, 0.82]) { const p = nose(u, 0.73); m.cyl(p[0], p[1], p[2] - 0.012, 0.083, 0.083, 0.03, METAL, 'z', hi ? 24 : 12, true); m.cyl(p[0], p[1], p[2] - 0.006, 0.076, 0.076, 0.012, LENS, 'z', hi ? 24 : 12); m.geo(new THREE.TorusGeometry(0.066, 0.009, 6, hi ? 24 : 12).translate(p[0], p[1], p[2] - 0.022), DRL); m.ball(p[0], p[1], p[2] - 0.014, 0.036, 0.036, 0.018, HEAD, 12, 7); }
      m.patch(nose, [[0.66, 0.14], [0.94, 0.14], [0.94, 0.36], [0.66, 0.36]], RUBBER, 0.004, 4, 3); { const p = nose(0.8, 0.25); m.cyl(p[0], p[1], p[2] - 0.01, 0.045, 0.045, 0.02, DRL, 'z', 14); }
      for (const w of [S.zf, S.zr]) { // bolt-on arches with their bolts
        const F = (a, t) => [hw(w) - 0.075 + 0.1 * t + 0.0, S.wr + Math.sin(a) * (S.arch + 0.075 * (1 - t) - 0.004), w + Math.cos(a) * (S.arch + 0.085 * (1 - t) - 0.004)];
        m.surf(F, lin(0.02, Math.PI - 0.02, hi ? 22 : 10), [0, 0.35, 0.75, 1], TRIM); m.surf((a, t) => [hw(w) + 0.025 - 0.06 * t, S.wr + Math.sin(a) * (S.arch - 0.004), w + Math.cos(a) * (S.arch - 0.004)], lin(0.02, Math.PI - 0.02, hi ? 22 : 10), [0, 1], TRIM);
        if (hi) for (let k = 0; k < 7; k++) { const p = F(0.35 + k * 0.405, 0.3); m.ball(p[0] + 0.004, p[1], p[2], 0.013, 0.013, 0.013, METAL, 6, 4); }
      }
      m.patch(Sd, [[-0.62, 0.1], [-0.612, 0.1], [-0.6, 0.99], [-0.608, 0.99]], RUBBER, 0.003, 2, 10); m.patch(Sd, [[0.62, 0.1], [0.628, 0.1], [0.64, 0.99], [0.632, 0.99]], RUBBER, 0.003, 2, 10);
      m.patch(Sd, [[0.4, 0.78], [0.56, 0.78], [0.56, 0.82], [0.4, 0.82]], TRIM, 0.01, 3, 2);
      m.patch(Sd, [[S.zf + S.arch + 0.1, 0.3], [S.zr - S.arch - 0.1, 0.3], [S.zr - S.arch - 0.1, 0.5], [S.zf + S.arch + 0.1, 0.42]], STRIPE, 0.004, 14, 3); m.patch(Sd, [[-0.7, 0.55], [0.7, 0.62], [0.7, 0.645], [-0.7, 0.57]], STRIPE, 0.004, 14, 2);                                        // a broad side stripe
      m.patch(deck, [[-1.62, 0.2], [-1.12, 0.2], [-1.12, 0.52], [-1.62, 0.52]], RUBBER, 0.004, 5, 4); if (hi) for (let k = 0; k < 4; k++) m.patch(deck, [[-1.58 + k * 0.12, 0.22], [-1.52 + k * 0.12, 0.22], [-1.52 + k * 0.12, 0.5], [-1.58 + k * 0.12, 0.5]], TRIM, 0.018, 2, 3);
      m.patch(tail, [[0.42, 0.58], [0.95, 0.58], [0.95, 0.84], [0.42, 0.84]], LENS, 0.004, 5, 3);
      for (const u of [0.54, 0.78]) { const p = tail(u, 0.71); m.geo(new THREE.TorusGeometry(0.056, 0.015, 6, hi ? 22 : 12).translate(p[0], p[1], p[2] + 0.012), TAIL); m.ball(p[0], p[1], p[2] + 0.008, 0.02, 0.02, 0.012, TAIL, 8, 5); }
      m.patch(tail, [[0.2, 0], [0.96, 0], [0.96, 0.2], [0.2, 0.2]], RUBBER, 0.004, 6, 3);
      // the wing
      const y = 1.24; m.box(0.52, 1.06, 1.93, 0.022, 0.38, 0.16, TRIM, { rx: -0.22 }); m.box(0.82, y + 0.01, 1.98, 0.016, 0.17, 0.4, STRIPE);
      lamps.head.push(nose(0.68, 0.73)); lamps.tail.push(tail(0.68, 0.71));
    });
    m.surf((x, a) => [x * 0.82, 1.24 + 0.03 * Math.sin(a) * (a < Math.PI ? 1 : 0.35) + 0.035 * (0.5 + 0.5 * Math.cos(a)) , 1.98 + 0.165 * Math.cos(a)], lin(-1, 1, 9), lin(0, Math.PI * 2, hi ? 18 : 10), TRIM);
    { const e = tail(-0.62, 0.08); m.cyl(e[0], e[1] - 0.02, e[2] + 0.06, 0.066, 0.06, 0.2, METAL, 'z', hi ? 20 : 10, true); m.cyl(e[0], e[1] - 0.02, e[2] + 0.08, 0.054, 0.054, 0.02, RUBBER, 'z', 14); lamps.pipe.push([e[0], e[1] - 0.02, e[2] + 0.17]); }
    slab(m, (x) => plan(x) - 0.08, 0.84, 0.115, 0.022, 0.4, TRIM);
    m.tube([[-0.55, 0.96, 0.98, 0.03, 0.03], [-0.55, 1.2, 0.72, 0.03, 0.03]], METAL, 4, 6); m.tube([[0.55, 0.96, 0.98, 0.03, 0.03], [0.55, 1.2, 0.72, 0.03, 0.03]], METAL, 4, 6); m.tube([[-0.55, 1.18, 0.74, 0.024, 0.024], [0.55, 1.18, 0.74, 0.024, 0.024]], METAL, 3, 6);
  } else {
    m.patch(nose, [[-0.62, 0.42], [0.62, 0.42], [0.56, 0.78], [-0.56, 0.78]], RUBBER, 0.004, 10, 3); m.patch(nose, [[-0.7, 0.08], [0.7, 0.08], [0.66, 0.28], [-0.66, 0.28]], RUBBER, 0.004, 10, 3);
    m.mirrorX(() => {
      m.patch(nose, [[0.64, 0.6], [1, 0.56], [1, 0.88], [0.6, 0.82]], LENS, 0.005, 6, 3); m.patch(nose, [[0.68, 0.66], [0.96, 0.64], [0.96, 0.78], [0.66, 0.76]], HEAD, 0.011, 5, 3); m.patch(Sd, [[Z0, 0.56], [Z0 + 0.35, 0.72], [Z0 + 0.35, 0.85], [Z0, 0.88]], DRL, 0.005, 5, 2);
      m.patch(tail, [[0.6, 0.6], [0.99, 0.58], [0.99, 0.84], [0.58, 0.82]], LENS, 0.004, 5, 3); m.patch(tail, [[0.64, 0.66], [0.96, 0.64], [0.96, 0.76], [0.62, 0.76]], TAIL, 0.01, 5, 2); m.patch(Sd, [[Z1 - 0.28, 0.66], [Z1, 0.62], [Z1, 0.8], [Z1 - 0.26, 0.78]], TAIL, 0.006, 4, 2);
      m.patch(Sd, [[-0.72, 0.1], [-0.71, 0.1], [-0.66, 0.99], [-0.67, 0.99]], RUBBER, police ? 0.0085 : 0.003, 2, 6); m.patch(Sd, [[0.28, 0.1], [0.29, 0.1], [0.29, 0.99], [0.28, 0.99]], RUBBER, police ? 0.0085 : 0.003, 2, 6);
      lamps.head.push(nose(0.8, 0.72)); lamps.tail.push(tail(0.8, 0.7));
    });
    m.patch(tail, [[-0.3, 0.34], [0.3, 0.34], [0.3, 0.52], [-0.3, 0.52]], RUBBER, 0.004, 4, 2);
  }
  if (!own) { const p = tail(0, S.style === 'box' ? 0.42 : S.style === 'gt' ? 0.57 : 0.44); m.box(p[0], p[1], p[2] + 0.012, 0.32, 0.1, 0.012, RIM); }
  if (police) { // white doors, a light bar, no badge
    m.mirrorX(() => m.patch(Sd, [[-0.7, 0.12], [0.95, 0.12], [1.0, 0.985], [-0.62, 0.985]], STRIPE, S.style === 'plain' ? 0.007 : 0.0025, 18, 8)); // the van's flank is coarse: closer in, its corners come through the white
    const y = roof(0.45) + 0.03; m.box(0, y + 0.01, 0.45, 1.1, 0.03, 0.3, TRIM); m.box(-0.34, y + 0.075, 0.45, 0.44, 0.1, 0.24, RED); m.box(0.34, y + 0.075, 0.45, 0.44, 0.1, 0.24, BLUE); m.box(0, y + 0.07, 0.45, 0.2, 0.09, 0.22, TRIM);
  }
  if (taxi) { const y = roof(0.3) + 0.02; m.box(0, y + 0.07, 0.3, 0.5, 0.14, 0.2, DRL, { taper: 0.8 }); }
  yield; for (const f of jobs) { f(); yield; }
  return { body: m.build(), glass: g.build(), aero: aero.c ? aero.build() : null, stay: stay.c ? stay.build() : null, wheels: [0, 0, 1, 1].map((k, i) => { const sg = i % 2 ? 1 : -1, z = AX[k][0]; return [sg * (hw(z) - tw[k] / 2 - 0.022 + (S.poke?.[k] || 0)), AX[k][1], z, sg, tw[k], S.camber?.[k] || 0]; }), wr: S.wr, tw: S.tw, lamps, lids, L: S.L, W: hw(S.zr) + (S.poke?.[1] || 0) };
}
/** a car whose own file draws all of it: S.body(c) is a generator, and the shared skin, glass and faces stay out of it */
function* ownBody(S, q, { driver }) {
  const jobs = [], mesh = () => { const o = new Mesh(); o.fine = q > 0.7; o.jobs = jobs; return o; }, m = mesh(), g = mesh(), aero = mesh(), stay = mesh(), hw = curve(S.hw), AX = [[S.zf, S.wr, S.arch], [S.zr, S.wrR || S.wr, S.archR || S.arch]], tw = [S.tw, S.twR || S.tw], lamps = { head: [], tail: [], pipe: [] }, lids = [];
  const wheels = [0, 0, 1, 1].map((k, i) => { const sg = i % 2 ? 1 : -1, z = AX[k][0]; return [sg * (hw(z) - tw[k] / 2 - 0.022 + (S.poke?.[k] || 0)), AX[k][1], z, sg, tw[k], S.camber?.[k] || 0]; });
  yield* S.body({ THREE, S, q, hi: q > 0.7, mid: q > 0.35, m, g, aero, stay, AX, tw, wheels, lamps, lids, driver, lin, ss, clamp, curve, ...SLOT });
  yield; for (const f of jobs) { f(); yield; }
  return { body: m.build(), glass: g.build(), aero: aero.c ? aero.build() : null, stay: stay.c ? stay.build() : null, wheels, wr: S.wr, tw: S.tw, lamps, lids, L: S.L, W: hw(S.zr) + (S.poke?.[1] || 0) };
}
/** a flat blade whose front edge follows a curve */
function slab(m, edge0, w, y, t, depth, slot, rise = 0, end = 9) { // end = it goes no further back than this: where the wheel arch starts
  const edge = (x) => Math.min(end, edge0(x)), f = (dy) => (x, k) => [x, y + dy + rise * k, Math.min(end, edge(x) + depth * k)];
  const xs = lin(-w, w, 15); m.surf(f(t), xs, [0, 1], slot); m.surf(f(0), xs, [0, 1], slot); m.surf((x, k) => [x, y + t * k, edge(x)], xs, [0, 1], slot);
}

// ---------------------------------------------------------------- wheels
export function buildWheel(r, w, q = 1, style = 'gt', tread = false) {
  const m = new Mesh(), seg = Math.round(14 + 26 * q), rr = r * (style === 'box' ? 0.72 : style === 'five' ? 0.71 : style === 'fork' ? 0.8 : style === 'twist' ? 0.795 : 0.77), h = w / 2, T = Math.PI * 2, round = (q > 0.9 && WHEELS[style]?.round) || seg;
  const lathe = (pts, slot, seg_ = seg) => m.surf((i, a) => { const k = Math.min(pts.length - 2, Math.max(0, Math.floor(i))), t = i - k, x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t; return [x, Math.cos(a) * y, Math.sin(a) * y]; }, pts.map((_, i) => i + (i === pts.length - 1 ? -0.002 : i ? 0 : 0.002)), lin(0, T, seg_), slot);
  if (WHEELS[style]?.tyre) lathe(WHEELS[style].tyre(h, r, rr, q), RUBBER);
  else if (tread && q > 0.7) { // a tyre you can see: dark grey rubber, a soft shoulder, four grooves cut round it
    const g = [-0.5, -0.17, 0.17, 0.5].flatMap((x) => { const a = x * h, d = 0.0045; return [[a - d, r], [a, r - 0.008], [a + d, r]]; }), W = RUBBER + 0.49;
    lathe([[-h, rr], [-h - 0.004, rr + 0.02], [-h - 0.002, r - 0.04]], RUBBER); lathe([[h, rr], [h + 0.004, rr + 0.02], [h + 0.002, r - 0.04]], RUBBER); for (const s of [-1, 1]) lathe([[s * (h + 0.002), r - 0.04], [s * (h - 0.003), r - 0.02], [s * (h - 0.014), r - 0.008], [s * (h - 0.03), r - 0.0015], [s * (h - 0.045), r]], W);
    const P = [[-h + 0.045, r], ...g, [h - 0.045, r]]; for (let i = 0; i < P.length - 1; i++) lathe([P[i], P[i + 1]], P[i][1] < r || P[i + 1][1] < r ? RUBBER + 0.25 : W);
  } else lathe([[-h, rr], [-h - 0.004, rr + 0.02], [-h, r - 0.03], [-h + 0.022, r - 0.006], [-h + 0.05, r], [h - 0.05, r], [h - 0.022, r - 0.006], [h, r - 0.03], [h + 0.004, rr + 0.02], [h, rr]], RUBBER);
  const bed = WHEELS[style]?.bed || 0, B = [[h, rr + 0.004], [h + 0.006, rr - 0.004], [h - 0.012, rr - 0.018], [h - 0.05, rr - 0.03], [-h * 0.6, rr - 0.03]]; if (bed) { lathe(B.slice(0, 3), RIM, round); lathe(B.slice(2), bed, round); } else lathe(B, RIM);
  // disc and caliper sit behind the spokes (the caliper turns with nothing: it is its own mesh)
  const deep = WHEELS[style]?.deep || 0; m.cyl(h - 0.115 - deep, 0, 0, rr * 0.8, rr * 0.8, 0.02, METAL, 'x', seg); m.cyl(h - 0.1 - deep, 0, 0, rr * 0.4, rr * 0.4, 0.03, RUBBER, 'x', 14);
  if (WHEELS[style]) { WHEELS[style]({ THREE, m, r, rr, h, q, seg, round, lin, lathe, ...SLOT }); return m.build(); }
  const ns = style === 'box' ? 6 : 5, dish = style === 'box' ? 0.075 : 0.045;
  for (let k = 0; k < ns; k++) {
    const a0 = (k / ns) * T;
    for (const s of style === 'box' ? [0] : [-1, 1]) {
      const wd = style === 'box' ? 0.062 : 0.026;
      const f = (t, v) => { // v 0..1 across the spoke, raised in the middle
        const rad = 0.035 + (rr - 0.045) * t, a = a0 + s * (style === 'box' ? 0 : 0.1 + 0.2 * t) , ww = wd * (1 - 0.25 * t) * (style === 'box' ? 1 + 0.5 * t * t : 1), u = (v - 0.5) * 2 * ww, d = h - dish + (dish - 0.014) * t * t * (style === 'box' ? 1 : 0.8) + 0.004 - 0.02 * Math.abs(v - 0.5) * 2;
        return [d, Math.cos(a) * rad - Math.sin(a) * u, Math.sin(a) * rad + Math.cos(a) * u];
      };
      m.surf(f, lin(0, 1, q > 0.5 ? 6 : 3), [0, 0.25, 0.5, 0.75, 1], RIM);
      if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.034 * e, p[1], p[2]]; }, lin(0, 1, 5), [0, 1], TRIM);
    }
  }
  m.cyl(h - dish + 0.012, 0, 0, 0.034, 0.046, 0.03, TRIM, 'x', 14);
  return m.build();
}
/** a brake caliper. way = which end of the wheel's own z it sits at (caliperWay): 1 behind the axle, -1 in front of it, as built for the car's right side.
 *  bow: a car with a long caliper gives its own [half its angle, inner, outer radius as a share of the tyre's] */
export function buildCaliper(r, w, way = 1, bow = null) { const m = new Mesh(), R = r * (bow ? bow[2] : 0.77 * 0.72), low = bow ? r * (bow[2] - bow[1]) : 0.081, up = bow ? 0 : 0.009, A = bow ? lin(Math.PI / 2 - bow[0], Math.PI / 2 + bow[0], 11) : lin(0.9, 1.75, 7), turn = (v) => (way < 0 ? v.reverse() : v); m.surf((a, x) => [w / 2 - 0.15 + x * 0.075, Math.cos(a) * R, way * Math.sin(a) * R], A, turn([0, 1]), CALIPER); m.surf((a, t) => [w / 2 - 0.075, Math.cos(a) * (R - low + (low + up) * t), way * Math.sin(a) * (R - low + (low + up) * t)], A, turn([0, 1]), CALIPER); return m.build(); }
/** which end of its axle a brake sits at: [front, rear], 1 behind, -1 in front. Most cars have both in the middle of the car, and a car that differs says so (brakes). On the left the whole wheel is turned half round, so there the other end is meant */
export const caliperWay = (z, sg, brakes = [1, -1]) => brakes[z < 0 ? 0 : 1] * (sg < 0 ? -1 : 1);

/** the recovery truck at the end of a bad night: flat bed, crane arm, amber bar */
export function buildTow() {
  const m = new Mesh(), z0 = -3.8, pr = curve([[0, z0 + 0.02], [0.45, z0], [0.95, z0 + 0.22], [1, z0 + 0.36]]), F = (u, v) => [u * 1.16 * (1 - 0.09 * v * v), 0.55 + 1.9 * v, pr(v) + 0.07 * Math.abs(u) ** 6], out = new THREE.Vector3(0, 0, -1);
  m.surf(F, lin(-1, 1, 11), lin(0, 1, 9), PAINT);
  for (const s of [-1, 1]) { const D = (tt, v) => { const a = F(s, v); return [a[0], a[1], a[2] + (z0 + 1.9 - a[2]) * tt]; }; m.surf(D, lin(0, 1, 6), lin(0, 1, 7), PAINT); m.patch(D, [[0.12, 0.45], [0.7, 0.45], [0.66, 0.86], [0.2, 0.86]], LENS, 0.006, 3, 2, new THREE.Vector3(s, 0, 0)); m.patch(D, [[0.02, 0.2], [0.98, 0.2], [0.98, 0.3], [0.02, 0.3]], STRIPE, 0.006, 3, 2, new THREE.Vector3(s, 0, 0)); }
  m.surf((u, k) => [u * 1.05, 2.45, pr(1) + (z0 + 1.9 - pr(1)) * k], [-1, 1], [0, 1], PAINT); m.box(0, 1.5, z0 + 1.9, 2.2, 1.9, 0.04, PAINT);
  m.patch(F, [[-0.92, 0.46], [0.92, 0.46], [0.9, 0.9], [-0.9, 0.9]], LENS, 0.008, 9, 4, out); m.patch(F, [[-0.55, 0.08], [0.55, 0.08], [0.55, 0.28], [-0.55, 0.28]], RUBBER, 0.006, 5, 2, out);
  for (const s of [-1, 1]) { m.patch(F, [[s * 0.66, 0.16], [s * 0.94, 0.16], [s * 0.94, 0.3], [s * 0.66, 0.3]], HEAD, 0.012, 3, 2, out); m.box(s * 0.4, 2.56, z0 + 1.1, 0.7, 0.16, 0.24, RED); m.box(s * 1.1, 0.95, 3.7, 0.24, 0.13, 0.06, TAIL); m.box(s * 1.12, 1.12, 1, 0.08, 0.14, 5.6, STRIPE); for (const z of [z0 + 0.95, 1.9, 2.95]) { m.cyl(s * 1.02, 0.46, z, 0.46, 0.46, 0.28, RUBBER, 'x', 18); m.cyl(s * 1.165, 0.46, z, 0.26, 0.28, 0.02, RIM, 'x', 12); } }
  m.box(0, 0.98, 0.95, 2.24, 0.14, 5.7, METAL); m.box(0, 0.72, 0.6, 1, 0.3, 6, RUBBER);
  m.tube([[0, 1.0, -1.7, 0.16, 0.16], [0, 2.6, -1.35, 0.14, 0.14], [0, 3.0, 0.3, 0.1, 0.1]], STRIPE, 8, 8, 0.6); m.tube([[0, 3.0, 0.28, 0.015, 0.015], [0, 1.95, 0.32, 0.015, 0.015]], RUBBER, 3, 5);
  return m.build();
}

// ---------------------------------------------------------------- the bikes (render/bikes/) and who rides them
/** on the back wheel: the arms straighten, the shoulders go back until the hands stop them, and the head stays level. brake = 0..1: on the brakes he comes up from behind the screen in the same way. up = how far the front is off the road, radians. It is laid over whatever the bend did to him */
function sitBack(geo, G, up, brake = 0) {
  const rest = G.rider.attributes.position.array, P = geo.attributes.position.array, k = Math.max(0, Math.min(1, (up - 0.24) / 0.5)), M = (G.sits ||= (() => { const o = {}; for (const [n, a, b] of G.parts) { const q = (o[n] ||= { y0: 9, y1: -9, z0: 9, z1: -9 }); for (let i = a * 3; i < b * 3; i += 3) { q.y0 = Math.min(q.y0, rest[i + 1]); q.y1 = Math.max(q.y1, rest[i + 1]); q.z0 = Math.min(q.z0, rest[i + 2]); q.z1 = Math.max(q.z1, rest[i + 2]); } } return o; })());
  const B = M.back, H = M.head, A = M.arm; if (!B || !H || !A) return; const hy = B.y0 + 0.1, hz = B.z1 - 0.12, L = G.hold, at = (t, Y = L.S[1] - hy, Z = L.S[2] - hz) => [0, Y * (Math.cos(t) - 1) - Z * Math.sin(t), Y * Math.sin(t) + Z * (Math.cos(t) - 1)]; if (G.joints && G.joints.neck[1] > G.joints.hip[1]) brake = 0; /* who leans back against his seat stays there */ let t = Math.max(0.24 * k, 0.2 * brake); if (L) for (let i = 0; i < 24 && L.far(at(t)) > 0; i++) t -= 0.01; /* no further than his arms are long */ t = Math.max(0, t);
  const c = Math.cos(t) - 1, s = Math.sin(t), D = L && at(t), e = L && L.elbow(D), ny = H.y0 + 0.04, nz = (H.z0 + H.z1) / 2 + 0.04, r = Math.min(-(0.8 * up + 0.08) * k, -0.08 * brake), cr = Math.cos(r), sr = Math.sin(r);
  for (const [name, a, b] of G.parts) { if (name !== 'back' && name !== 'head' && name !== 'arm') continue;
    for (let i = a * 3; i < b * 3; i += 3) { const y = rest[i + 1], z = rest[i + 2]; let w = 1, Y = y - hy, Z = z - hz;
      if (name === 'arm' && L) { const v = L.share[(i / 3) * 2], u = L.share[(i / 3) * 2 + 1]; P[i] += Math.sign(P[i]) * e[0] * u; P[i + 1] += D[1] * v + e[1] * u; P[i + 2] += D[2] * v + e[2] * u; continue; } // his bones keep their length, the elbow opens
      if (name === 'arm') { w = Math.max(0, Math.min(1, (z - A.z0 - 0.1) / (A.z1 - A.z0 - 0.16))); w = w * w * (3 - 2 * w); } else if (name === 'back') { w = Math.max(0, Math.min(1, Math.hypot(Y, Z) / 0.16)); } else { Y = ny - hy; Z = nz - hz; const u = P[i + 1] - ny, v = P[i + 2] - nz; P[i + 1] = ny + u * cr - v * sr; P[i + 2] = nz + u * sr + v * cr; }
      P[i + 1] += w * (Y * c - Z * s); P[i + 2] += w * (Y * s + Z * c); } }
}

/** one of the six of the race of light asks for his own suit and helmet with a lid called six-red, six-ice ... (light.js, sixOf). A machine that has them says so with `six: true` (bikes/vektor.js): it is then built once for each of them, and finds in its tools who it is for: six = 'red', '' in the ordinary game. Until then all of them wear the same */
const ofSix = (kind, lid, near = false) => (BIKES[kind].sits?.worn ? BIKES[kind].sits.worn.name(lid, near) : lid?.startsWith('six-') && !BIKES[kind].six ? '' : lid), sixth = (lid) => (lid?.startsWith('six-') ? lid.slice(4) : '');
let LIVES = 0; const HOTTEST = new THREE.Color(1, 1, 1);
/** the name of the clothes he gets with this lid just now, '' = those that are drawn with the machine */
export const dressedAs = (kind, lid, q = 1) => (isBike(kind) ? ofSix(kind, lid, q > 0.6) : '');
/** one machine for all who ride it, each in his own clothes: piece by piece */
const bareOf = (kind, q) => once(`bare${kind}${q}`, () => bikeOf_(kind, q));
/** only the machine, for whoever comes later */
export function* machine(kind, q) { if (BIKES[kind].sits?.worn) bareOf(kind, q); }
function* wornSteps(kind, q, lid) { const G = bareOf(kind, q); yield; const hull = once(`hull${kind}${q}`, () => hullOf(G.body, [SLOT.PAINT, SLOT.RUBBER], G.broad)); yield; const man = suited(kind, q, lid); yield; const sat = yield* laidDown(man, G.joints, BIKES[kind].sits, hull); return { ...G, sat, rider: sat.rider, parts: sat.parts, joints0: G.joints, joints: sat.joints }; }
/** any bike, made once for each fineness */
const tools = (q, shell = helmet, lid = '') => kitOf({ THREE, Mesh, SLOT, lin, ss, curve, helmet: shell, plain, patrolWord, SKIN, six: sixth(lid), lid: sixth(lid) ? '' : lid /* the helmet he has picked, '' = the one that comes with the machine */ }, q), bikeKey = (kind, q, police, lid = '', her = false) => `${kind}${q}${police && BIKES[kind].force ? 'patrol' : ofSix(kind, lid, q > 0.6)}${her ? ' her' : ''}`; // force: it has a form for the patrol
/** the suit that belongs to one machine alone (its sits.man), standing, worn in the saddle and on foot */
const glowing = (man, q, police) => (police ? man : lined(man, SLOT.LINE, q > 0.6)); // the lines in the colour of the machine, for racers only
const suited = (kind, q, six = '') => once(`suit${kind}${q > 0.6 ? 1 : 0.5}${six}`, () => BIKES[kind].sits.man(tools(q > 0.6 ? 1 : 0.5, helmet, six), six));
const ROAD = (m, at, look, q) => helmet(m, at, look, Math.min(q, 0.85)); // on the road he wears the plainer helmet. Up close the full one is drawn in its place (saddle.js, twoHelmets)
const bikeOf_ = (kind, q, lid = '', police = false) => { const G = BIKES[kind].build(q, tools(q, BIKES[kind].sits ? ROAD : helmet, lid), police); for (const g of G.wheelGeos) { const S = g.attributes.aS; for (let i = 0; i < S.count; i++) if (S.getX(i) < 0.0002) S.setX(i, 0.0005); } /* a hair over PAINT: a livery stays off a disc that turns with the wheel, it goes dark */ return G; };
const bikeOf = (kind, q, police = false, lid = '', her = false) => once(bikeKey(kind, q, police, lid, her), () => { lid = ofSix(kind, lid, q > 0.6); if (BIKES[kind].sits?.worn && lid) { const w = wornSteps(kind, q, lid); for (;;) { const r = w.next(); if (r.done) return r.value; } }
  if (her) { // the same machine, somebody else on it
    const G = bikeOf(kind, q, police, lid), fit = BIKES[kind].sits; if (!fit || fit.own || fit.man) return G; const sat = sitDown(manOf(q, false, lid, true), G.joints0, { ...fit, sink: 0.016, trunk: fit.trunk && [fit.trunk[0] - 0.024, fit.trunk[1] - 0.026, fit.trunk[2], fit.trunk[3]] }); if (q > 0.6) twoHelmets(sat, new Mesh(), (m) => helmet(m, HERS, lid || 'bike', 1)); return { ...G, sat, rider: sat.rider, parts: sat.parts, joints: sat.joints, fighter: undefined };
  }
  const fit = BIKES[kind].sits, G = bikeOf_(kind, q, lid, police);
  if (!fit) return G; // sits: the man of afoot.js rides it, and saddle.js moves him
  const sat = fit.own ? hangOn(G, fit) : sitDown(fit.man ? suited(kind, q, sixth(lid) && lid) : once(`sat${q > 0.6 ? 1 : 0.5}${police}${!!fit.trunk}${police ? '' : lid}`, () => glowing(buildMan({ ...tools(q > 0.6 ? 1 : 0.5, helmet, lid), flat: !!fit.trunk }, police, patrolWord, 0.72), q, police)), G.joints, fit);
  if (q > 0.6 && !fit.man) twoHelmets(sat, new Mesh(), (m) => { helmet(m, fit.own ? G.joints.head : { x: 0, y: REST.head[1], z: REST.head[2] }, (!police && lid) || 'bike', 1); if (police) plain(m.s, 0, SLOT); }, fit.own);
  return Object.assign(G, { sat, rider: sat.rider, parts: sat.parts, joints0: G.joints, joints: sat.joints });
});
/** only the helmet, for the small pictures: look = whose, '' = the one that comes with this machine */
export const helmetShape = (kind, look = '') => once(`lid${look || kind}`, () => { const fit = BIKES[kind].sits; if (look || (fit && !fit.own)) { const m = new Mesh(); helmet(m, {}, look || 'bike', 0.5); return m.build(); }
  const G = bikeOf(kind, 0.5), g = new THREE.BufferGeometry(), I = G.rider.index.array, [, a, b] = G.parts.find(([n]) => n === 'head'), tri = []; for (let i = 0; i < I.length; i += 3) if (I[i] >= a && I[i] < b) tri.push(I[i] - a, I[i + 1] - a, I[i + 2] - a);
  for (const k of ['position', 'normal', 'aS']) { const A = G.rider.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(A.array.slice(a * A.itemSize, b * A.itemSize), A.itemSize)); } g.setIndex(tri); const P = g.attributes.position, lo = [9, 9, 9], hi = [-9, -9, -9]; for (const i of tri) for (let c = 0; c < 3; c++) { const v = P.getComponent(i, c); lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); } g.translate(...lo.map((v, c) => -(v + hi[c]) / 2)); return g; });
/** a rider standing on his own feet, the same for every machine: he wears the colours of whoever it is (afoot.js). Made once for each fineness */
export const manOf = (q, police = false, lid = '', her = false) => once(`man${q > 0.6 ? 1 : 0.5}${police}${police ? '' : lid}${her ? ' her' : ''}`, () => glowing(her ? buildHer(tools(q > 0.6 ? 1 : 0.5, helmet, lid)) : buildMan(tools(q > 0.6 ? 1 : 0.5, helmet, lid), police, patrolWord), q, police));
const wareOf = (name) => once(`ware-${name}`, () => { const m = new Mesh(), long = ware(m, name, SLOT, lin); return { geo: m.build(), long }; });
/** the paint of the patrol: white and midnight blue */
export const PATROL = { name: 'PATROL', body: '#dfe4ea', stripe: '#0d1830', trim: '#111', line: '#9fb0c4', flake: 0 };
const patrolled = (m) => { const c = m.uniforms.uCol.value, t = m.uniforms.uMt.value; c[CLOTH].set('#0c111d'); t[CLOTH].set(0.035, 0.62, 0, 0); c[CALIPER].set('#c4d0de'); t[CALIPER].set(0.05, 0.5, 0, 0.16); /* pale cloth that throws a little light back */ c[RUBBER].set('#2a2c31'); /* his tyres are a grey black: on a black road seen from above there were only thin rims */ for (const k of [RED, BLUE]) { c[k].set('#1450ff'); t[k].set(0.04, 0.12, 0, 0.2); } t[LINE].w = 0.25; return m; };

/** lift-up lamps: k = 0 shut, 1 standing. A few hundred points turn about the back edge of each lid, only while they move, and the light goes with them */
function lift(G, k) {
  if (G.lids[0].k === k) return; G.body.attributes.position.clearUpdateRanges(); G.body.attributes.normal.clearUpdateRanges();
  G.lamps.halo = k * 0.6; // the soft light round them (world.js, tails). Shut in the bonnet they light nothing: only the small lamps behind the grille burn, and those have their own glow
  for (const L of G.lids) { const a = G.body.attributes, P = a.position.array, N = a.normal.array, A = L.from * 3, B = L.to * 3; L.p ||= P.slice(A, B); L.n ||= N.slice(A, B); if (L.k === k) continue; L.k = k;
    const w = L.phi * k * k * (3 - 2 * k), C = Math.cos(w), S = Math.sin(w); for (let i = A, j = 0; i < B; i += 3, j += 3) { const y = L.p[j + 1] - L.y, z = L.z - L.p[j + 2], ny = L.n[j + 1], nz = L.n[j + 2]; P[i + 1] = L.y + y * C + z * S; P[i + 2] = L.z - (z * C - y * S); N[i + 1] = ny * C - nz * S; N[i + 2] = nz * C + ny * S; }
    for (const q of [a.position, a.normal]) { q.addUpdateRange(A, B - A); q.needsUpdate = true; } for (let i = 0; i < 3; i++) L.lamp[i] = L.shut[i] + (L.open[i] - L.shut[i]) * k; }
}
// ---------------------------------------------------------------- a drivable vehicle: body on springs, wheels that steer and turn
/** the most a body nods and rolls for the eye (radians), and the air that is always left under its lowest part (metres) */
export const SWAY = [0.05, 0.075], CLEAR = 0.03; const soft = (v, most) => most * Math.tanh(v / most);
/** the underside of a body as a few points: in every stretch of its length the lowest and the outermost one, left and right */
function bellyOf(G) {
  const P = G.body.attributes.position.array, at = new Map(); for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1]; if (y > 0.5) continue; const k = `${Math.round(P[i + 2] / 0.35)}${x < 0 ? 'l' : 'r'}`;
    for (const [q, f] of [['a', y], ['b', y - Math.abs(x) * 0.08], ['c', y - Math.abs(P[i + 2]) * 0.06]]) { const o = at.get(k + q); if (!o || f < o[0]) at.set(k + q, [f, x, y, P[i + 2]]); } }
  return Float32Array.from([...new Set([...at.values()].map((o) => o.slice(1).join()))].flatMap((t) => t.split(',').map(Number)));
}
/** the body as this paint wants it: one of the six in the world of light (p.rider) has no mirrors, inside or out. The same points, fewer triangles */
const plainOf = (G, p) => { const g = G.body, n = p?.rider && g.userData.bare; if (!n) return g; if (!G.plain) { const o = (G.plain = new THREE.BufferGeometry()); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, n), 1)); o.userData = { ...g.userData }; o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; } return G.plain; };
const cache = {}, NONE = [];
const once = (k, f) => (cache[k] ||= f()), carKey = (kind, q, police) => `${kind}${q}${!!police}`;
const wheelOf = (kind, q, r, w) => once(`w${kind}${q}${r}${w}`, () => buildWheel(r, w, q, SPECS[kind].wheel || SPECS[kind].style, SPECS[kind].tread && w > 0.28)), caliperOf = (kind, r, w, way) => once(`c${kind}${r}${w}${way}`, () => buildCaliper(r, w - 2 * (WHEELS[SPECS[kind].wheel]?.deep || 0), way, SPECS[kind].bow));
/** is this form of a car made already? */
export const made = (kind, q = 1, police = false, lid = '', her = false) => !!cache[isBike(kind) ? bikeKey(kind, q, police, lid, her) : carKey(kind, q, police)];
/** the shapes of a car, made ahead of time and kept: createVehicle finds them ready. Call next() while there is time */
export function* shapes(kind, q = 1, police = false, lid = '', her = false) {
  if (isBike(kind) && BIKES[kind].sits?.worn) { const l = ofSix(kind, lid, q > 0.6), k = bikeKey(kind, q, police, lid, her); if (l) { if (!cache[k]) { const G = yield* wornSteps(kind, q, l); cache[k] ||= G; } return; } if (BIKES[kind].sits.worn.due(lid, q > 0.6)) { bareOf(kind, q); return; } } // his clothes are on their way: only the machine, so far
  if (isBike(kind)) { yield* forge((!sixth(lid) && lid) || 'bike', q); yield; if (BIKES[kind].sits?.man) { const l = ofSix(kind, lid); suited(kind, q, sixth(l) && l); yield; } bikeOf(kind, q, police, lid); if (her) { yield; bikeOf(kind, q, police, lid, true); } return; }
  const k = carKey(kind, q, police); if (!cache[k]) { const r = yield* order('car', [kind, q, police], function* () { return { G: yield* carSteps(SPECS[kind], q, { police }), parts: {} }; }); cache[k] ||= r.G; for (const p in r.parts) cache[p] ||= r.parts[p]; }
  for (const [, y, z, sg, w] of cache[k].wheels) { yield; wheelOf(kind, q, y, w); if (q > 0.7) caliperOf(kind, y, w, caliperWay(z, sg, SPECS[kind].brakes)); }
}
/** a whole car for the workshop: its body, its wheels and brakes by their names in the cache, and what is worked out from the points once for each kind */
export function carForm(kind, q, police) {
  const G = once(carKey(kind, q, police), () => buildCar(SPECS[kind], q, { police })), parts = {}; G.belly ||= bellyOf(G); worked(G, SPECS[kind]);
  for (const [, y, z, sg, w] of G.wheels) { wheelOf(kind, q, y, w); if (q > 0.7) caliperOf(kind, y, w, caliperWay(z, sg, SPECS[kind].brakes)); } for (const k in cache) if (k.startsWith(`w${kind}${q}`) || (q > 0.7 && k.startsWith(`c${kind}`))) parts[k] = cache[k];
  return { G, parts };
}
export function wreckForm(kind) { const { G } = carForm(kind, 1, false), w = wreckSteps(G, SPECS[kind], kind, SLOT); let r = w.next(); while (!r.done) r = w.next(); return r.value; }
let riders = 0;
export function createVehicle(kind, paint, { q = 1, police = false, ghost = false, lid = '', her = false } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(), bike = isBike(kind), frame = bike ? new THREE.Group() : root; if (bike) root.add(frame); frame.add(body); // a bike lifts a wheel as one piece, so all of it hangs in a frame
  const dim = (m) => { if (SPECS[kind]?.blind && m.uniforms) { const on = U.uHeadI.value > 0.05, q = m.uniforms.uMt.value; q[BLUE].w = on ? SPECS[kind].hue?.[4] ?? 0.75 : 0; q[TAIL].w = (on ? 0.65 : 0) + (v?.stop || 0) * 2.2; } }; let v = null; // lamps behind a blind are dark till they are lit
  const amber = (m) => { const hue = SPECS[kind]?.hue; if (hue) { m.uniforms.uCol.value[BLUE].set(hue[0]); m.uniforms.uMt.value[BLUE].set(...hue.slice(1)); } if (SPECS[kind]?.amber) { m.uniforms.uCol.value[BLUE].set('#ff7a14'); m.uniforms.uMt.value[BLUE].set(0.04, 0.1, 0, 0.55); dim(m); } return m; }; // a car with no blue lamp may use that slot for its amber ones
  const force = bike && police; const O = SPECS[kind]?.opts || (BIKES[kind]?.sits && !BIKES[kind].sits.own ? { cloth: her ? ['#1e1f26', 0.05, 0.36, 0, 0] : ['#353740', 0.05, 0.4, 0, 0], ...BIKES[kind].opts } /* leather: it takes the light and shows how round he is */ : BIKES[kind]?.opts) || {}, own = (p) => { const t = (SPECS[kind] || BIKES[kind])?.tint?.[p.name]; return t ? { ...p, ...(typeof t === 'string' ? { stripe: t } : t) } : p; }; // some cars wear a stripe or a wheel of their own
  const mat = amber(dress(vehicleMaterial(), own(paint), O)), glass = dress(vehicleMaterial({ glass: true }), own(paint), O);
  mat.uniforms.uBend.value = O.bend || 0; if (force) patrolled(mat);
  glass.uniforms = { ...glass.uniforms, uRp: mat.uniforms.uRp, uRd: mat.uniforms.uRd, uRs: mat.uniforms.uRs, uRc: mat.uniforms.uRc, uEnv: mat.uniforms.uEnv, uLamp: mat.uniforms.uLamp, uSg: mat.uniforms.uSg, uSgC: mat.uniforms.uSgC, uSee: mat.uniforms.uSee }; if (!bike) for (const k in damageUniforms()) glass.uniforms[k] = mat.uniforms[k]; // the covers of the lamps fold with the metal round them
  const spec = SPECS[kind], G = bike ? bikeOf(kind, q, police, lid, her) : once(carKey(kind, q, police), () => buildCar(spec, q, { police }));
  const belly = bike ? null : (G.belly ||= bellyOf(G)), at = { cp: 1, sp: 0, cr: 1, sr: 0, up: 0 }; /* how the body stands just now */ let hurt = null;
  /** the lowest of some points that hang from the body by M, over the road */
  const lowest = (P, M) => { const E = M.elements; let low = 9; for (let i = 0; i < P.length; i += 3) { const x = E[0] * P[i] + E[4] * P[i + 1] + E[8] * P[i + 2] + E[12], y = E[1] * P[i] + E[5] * P[i + 1] + E[9] * P[i + 2] + E[13], z = E[2] * P[i] + E[6] * P[i + 1] + E[10] * P[i + 2] + E[14]; low = Math.min(low, (y * at.cr - x * at.sr) * at.cp - z * at.sp); } return low + at.up - CLEAR; };
  const add = (geo, mt, parent = body) => { const o = new THREE.Mesh(geo, mt); parent.add(o); return o; };
  const skin = add(plainOf(G, paint), mat);
  const rider = bike ? new THREE.Group() : null;
  let suitMat = null, v_due = false, life = null; const fitted = bike && BIKES[kind].sits?.worn; // v_due: his clothes are on their way (suit/read.js), and he is not seen in others
  const rideGeo = bike ? (G.sat?.hands ? ownOf(G.rider) : G.rider.clone()) : null; let hung = 0, rose = 0, sat = 0, fought = false, still = null, sprung = null, idle = null, downs = null, worn = null, prop = 0, rests = 0; const breath = {}; const foot_ = (++riders * 7) % 5 < 2 ? 1 : -1 /* the foot he puts down when he waits */, eye = { drawn: false, unseen: 0, far: 0, close: 0, full: true, tick: riders }; // eye: how the lens sees him: riders far away or behind it are not worked out in every picture
  if (bike) {
    body.add(rider); const o = add(rideGeo, mat, rider), T = G.sat?.tris; if (T) rideGeo.setDrawRange(...T.road); if (G.sat?.hands) { o.material = suitMat = clothed(vehicleMaterial({ suit: true }), mat, G.sat.look, LINE); suitMat.name = 'suit'; } if (BIKES[kind].closed || (v_due = !!fitted?.due(lid, q > 0.6) && !G.sat?.hands)) o.visible = false; // he lies inside, behind black glass. Off it (afoot) he is somebody again
    if (G.sat) o.onBeforeRender = (_, scene, lens) => { if (!lens.isPerspectiveCamera) return; const e = o.matrixWorld.elements, c = lens.matrixWorld.elements, h = J.head, d = Math.hypot(e[4] * h.y + e[8] * h.z + e[12] - c[12], e[5] * h.y + e[9] * h.z + e[13] - c[13], e[6] * h.y + e[10] * h.z + e[14] - c[14]); eye.drawn = true; eye.unseen = 0; eye.far = d; if (T) { if (d * Math.tan(lens.fov * 0.00873) < 1.2) eye.close = 20; const t = eye.close > 0 && eye.full ? T.close : T.road; rideGeo.setDrawRange(t[0], t[1]); } };
  }
  const gl = add(G.glass, glass); gl.renderOrder = 6; let band = null; const banner = (p) => { const on = !!p.wrap && !bike && q > 0.7 && !police && !ghost; if (on && !band) { const g = (G.band ??= bannerOf(G.glass, PAINT) || false); if (g) { band = add(g, mat); band.name = 'band'; } } if (band) band.visible = on; }; banner(paint); // a livery with a name has it on the windscreen too
  const wipers = q > 0.7 && !police && OUTSIDE[kind] ? createWipers(kind, (G.screen ||= screenOf(G.glass, G.body)), OUTSIDE) : null; if (wipers) add(wipers.geometry, mat).name = 'wipers'; // they lie at rest until somebody moves them (wipe)
  const wheels = G.wheels.map(([x, y, z, sg, tw = G.tw, camber = 0], i) => {
    const hub = new THREE.Group(); hub.position.set(x, y, z); hub.rotation.z = sg * camber; frame.add(hub);
    const spin = new THREE.Group(); hub.add(spin);
    const geo = bike ? G.wheelGeos[i] : wheelOf(kind, q, y, tw); const o = add(geo, mat, spin); if (sg < 0) o.rotation.y = Math.PI;
    if (!bike && q > 0.7) { const c = add(caliperOf(kind, y, tw, caliperWay(z, sg, SPECS[kind].brakes)), mat, hub); if (sg < 0) { c.rotation.y = Math.PI; } }
    return { hub, spin, disc: o, front: z < 0, y, sg, r: y, tw, a: 0 };
  });
  /** the wheels a livery brings: the car's own finish everywhere else, one colour changed. The plate and the cooler share the slot of the rims, so the wheels get a palette of their own, and share all the rest */
  let hoop = null; const rimmed = (m, p) => { if (p.rim && !bike) m.uniforms.uCol.value[kind === 'yoru' /* a polished lip, and the spokes in the colour of the brakes */ ? CALIPER : RIM].set(p.rim); return m; };
  const shoe = (p) => { if (bike || police || ghost || !(q > 0.7) || (!p.rim && !hoop)) return; if (p.rim) { hoop ||= Object.assign(vehicleMaterial(), { uniforms: { ...mat.uniforms, uCol: { value: mat.uniforms.uCol.value.map((c) => c.clone()) } } }); mat.uniforms.uCol.value.forEach((c, i) => hoop.uniforms.uCol.value[i].copy(c)); rimmed(hoop, p); } for (const w of wheels) w.disc.material = p.rim ? hoop : mat; }; shoe(paint); const fit = (!bike || kind === 'white') && !ghost && !police && q > 0.7 ? createFit({ kind, G, mat, body, Mesh, SLOT, material: vehicleMaterial, W: G.W }) : null; fit?.set(paint);
  const wing = G.aero ? new THREE.Group() : null, carry = (g, o) => { const [x, y, z] = spec.wing.at; o.position.set(x, y, z); body.add(o); if (!g.userData.home) { g.translate(x, y, z); g.userData.home = true; } add(g, mat, o).position.set(-x, -y, -z); }; if (wing) carry(G.aero, wing); const legs = wing && G.stay ? new THREE.Group() : null; if (legs) { legs.name = 'legs'; carry(G.stay, legs); } // the one that moves. Its points are the car's own metres, so a livery runs on over it
  if (!bike && !ghost) hurt = createDamage({ G, S: spec, kind, u: mat.uniforms, root, body, skin, mat, own: q > 0.7 && !police, slot: SLOT }); const lidded = () => hurt?.lidded();
  /** a wing on one drive (spec.wing.way: k 0..1 -> where it stands). Down up to 14 m/s, a good half up at speed, down again flat out, all the way up under hard braking. It starts and stops softly, however long a frame is */
  const swing = (w, V, brake, dt) => { const stand = brake > 0.3 && V > 12, to = stand ? 1 : 0.55 * clamp((V - 14) / 14, 0, 1) * (1 - 0.75 * clamp((V - 62) / 16, 0, 1)), r = stand ? 17 : 8, d = flap.up - to, c = (flap.v + r * d) * dt, e = Math.exp(-r * dt);
    flap.v = (flap.v - r * c) * e; flap.up = clamp(to + (d + c) * e, 0, 1); const p = w.way(flap.up); wing.position.y = p.y; wing.position.z = p.z; wing.rotation.x = p.wing; if (legs) { legs.position.copy(wing.position); legs.rotation.x = p.lever; } };
  const flap = { up: 0, tilt: 0, v: 0 }, lids = G.lids?.length ? G : null; if (lids) lift(G, U.uHeadI.value > 0.9 ? 1 : 0); // lift-up lamps stand when the lamps are fully lit: at night, not in the garage or against a low sun
  if (ghost) root.traverse((o) => { if (o.isMesh) o.visible = o.geometry === G.body; });
  // ---- off the bike, and what he has in his hand
  let legs_ = null, hull = null, arms = null, own1 = null; const J = bike ? G.joints : null;
  /** one drawing for each thing, in the light of the bike it is on */
  function armoury() { if (arms) return arms; const m = dress(vehicleMaterial(), { body: '#a8713c', stripe: '#201d1d', trim: '#111', flake: 0 }), c = m.uniforms.uCol.value, t = m.uniforms.uMt.value; for (const [k, hue, f0, r] of WARES) { c[SLOT[k]].set(hue); t[SLOT[k]].set(f0, r, 0, 0); } for (const k of ['uRp', 'uRd', 'uRs', 'uRc', 'uEnv', 'uLamp', 'uSg', 'uSgC', 'uSee', 'uSt']) m.uniforms[k] = mat.uniforms[k]; return (arms = { mat: m, all: {}, name: null, rope: null, t: 0 }); }
  const swap = { k: 1, hand: 0, from: [0, 0, 0], at: [0, 0, 0], for: 0.12 }, UPY = new THREE.Vector3(0, 1, 0), DV = new THREE.Vector3(), place = (grip, st) => { const o = arms.all[arms.name]; if (arms.name === 'chain') { linked(o.geometry, wareOf('chain').geo, (arms.rope ||= createRope()).step(grip.at, grip.dir, st.dt || 0, st.pull || 0, st.V || 0, 0.02, st.man || null)); } else { o.position.set(...grip.at); o.quaternion.setFromUnitVectors(UPY, DV.set(...grip.dir)); } };
  /** how far a leaning bike has to come up so that its round tyres stand on the road and not in it, metres: front and back, from the tyres as they are drawn. A step is EDGE radians */
  const EDGE = 0.05, tread = () => (G.tread ||= G.wheels.map(([, y], i) => { const P = G.wheelGeos[i].attributes.position.array, l = []; for (let a = 0; a < 1.4; a += EDGE) { const c = Math.cos(a), s = Math.sin(a); let far = 0; for (let k = 0; k < P.length; k += 3) far = Math.max(far, Math.hypot(P[k + 1], P[k + 2]) * c + Math.abs(P[k]) * s); l.push(far - y * c); } return l.map((q) => q - l[0]); }));
  const edgeOf = (i, lean) => { if (G.broad) return Math.max(0, G.broad[0] * Math.sin(Math.abs(lean)) - G.broad[1] * Math.cos(lean)); /* one whose flanks reach the road first comes up on those */ const l = tread()[i], a = Math.min(Math.abs(lean) / EDGE, l.length - 1.001), k = Math.floor(a); return l[k] + (l[k + 1] - l[k]) * (a - k); };
  /** the whole bike about its road line: up on one wheel (tip), and up on the edge of its tyres when it leans. Each tyre touches the road */
  function onTyres() {
    const tip = v.tip || 0, on = wheels[tip < 0 ? 0 : 1], zt = on.hub.position.z, up = on.y, c = Math.cos(hung), zf = wheels[0].hub.position.z, zr = wheels[1].hub.position.z, F = edgeOf(0, hung), R = edgeOf(1, hung), nod = ((R - F) / ((zf - zr) * c)) * Math.max(0, 1 - Math.abs(tip) / 0.1), h = (tip < 0 && !nod ? F : R + zr * nod * c);
    frame.rotation.set(tip + nod, 0, -prop); frame.position.set(-Math.sin(hung - prop) * h, zt * Math.sin(tip) + up * (1 - Math.cos(tip)) + (tip > 0 ? (G.heel || 0) * Math.min(1, tip / 0.8) : 0) + h * c, zt * (1 - Math.cos(tip)) - up * Math.sin(tip));
  }
  /** his tail lamps burn in the colour of his light, in the world where everybody has one */
  const toned = (p) => { v.hue_ = p?.rider ? (v.hue_ || new THREE.Color()).set(p.lamps?.[0] || p.line) : null; };
  v = {
    root, body, mat, joints: J, glass, wheels, rider, kind, lid: bike ? lid : '', look: bike ? ofSix(kind, lid, q > 0.6) : '', due: v_due, suit: suitMat, spec, bike, view: bike ? { ...VIEW, ...G.view } : null, trail: G.trail, lamps: hurt ? hurt.lamps : G.lamps, broad: G.broad, man: bike ? { geo: rideGeo, rest: G.rider, parts: G.sat?.all || G.parts, J: G.joints } : null /* its rider, for whoever wants to move him (entrance.js) */, L: G.L, W: G.W, wr: G.wr, tw: G.tw, wing, steer: 0, rise: bike ? (lean) => (edgeOf(0, lean) + edgeOf(1, lean)) / 2 : null,
    paint(p) { if (p.rider || v.hue_) { skin.geometry = plainOf(G, p); toned(p); } banner(p); wear(mat, p, kind, G); amber(dress(mat, own(p), { ...O, ...v.opts })); dress(glass, own(p), { ...O, ...v.opts }); shoe(p); fit?.set(p); }, fit,
    /** for the pictures on the livery buttons (portrait.js): the sheet of p for this car at the size k, and the colours of p in the material m */
    sheet(p, k) { const on = !!band?.visible; banner(p); if (band) band.visible = on; const S = sheetOf(p, kind, G, k); return S && { ...S, panel: BIKES[kind]?.measure?.faired ? SKIN : 0 }; }, tone: (m, p, wheel) => { amber(dress(m, own(p), { ...O, ...v.opts })); return wheel ? rimmed(m, p) : m; }, near: q > 0.7,
    /** an open car puts its hard roof on for the rain. The roof is the end of the body's own list, so it is one drawing either way */
    roof(on) { if (!G.shut) return; v.closed = !!on; for (const [geo, k] of [[G.body, 'body'], [G.glass, 'glass']]) geo.setDrawRange(0, on ? Infinity : G.shut[k]); hurt?.dress(); },
    opts: {},
    /** what a crash did to it (damage.js): damage.hit(where, which way, how hard), .rub(where, how much), .heal(). null for a bike */
    damage: hurt,
    /** one blow by depth, metres: nothing under a centimetre and a half. The cut form of the body is there afterwards: world.js asks for one behind the cover (stock) */
    dent(p, a, deep) { if (!hurt || !(deep > 0.015)) return false; hurt.prepare(true); return hurt.hit(p, a, 9 + deep * 160); },
    /** the wipers: swing 0 = at rest at the foot of the screen, 1 = where they turn round */
    wipe(swing) { wipers?.set(swing); },
    /** as it left the works */
    heal() { return hurt ? hurt.heal() : false; },
    /** the body as it was made. What a crash does to it is done by the graphics card, point by point */
    get metal() { return G.body; }, get whole() { return hurt ? G.body : skin.geometry; }, get dents() { return hurt ? hurt.list : NONE; },
    brake(k) { mat.uniforms.uMt.value[TAIL].w = 0.75 + 2.6 * k; if (v.hue_) mat.uniforms.uCol.value[TAIL].copy(v.hue_).lerp(HOTTEST, 0.6 * k); /* his own colour, and white in the middle of it when he brakes */ v.stop = k; dim(mat); },
    beacon(t) { const m = mat.uniforms.uMt.value, a = Math.sin(t * 14) > 0; m[RED].w = a ? 3 : 0.1; m[BLUE].w = a ? 0.1 : 3.4; },
    /** pose the springs: pitch (nose up +), roll (leans right +), heave, steer angle, how far the front and the rear wheels rolled since last call
     *  (metres), and for a bike tip = the whole of it up on its back wheel (+) or its front one (-), radians */
    pose(pitch, roll, heave, steer, front, rear = front, tip = 0) {
      if (lids && !U.uHeadI.value && G.lids[0].k !== 0) { lift(G, 0); lidded(); }
      for (const w of wheels) w.a = (w.a - (w.front ? front : rear) / w.r) % (Math.PI * 2); v.steer = steer;
      if (bike) {
        // the fork: under the brakes the front sinks and the back stays where it is; under power the back sinks
        if (BIKES[kind].sits?.lies) pitch *= 0.3; /* its shell closes round the wheels down to the road and it has no fork: it hardly dips, or the shell would go into the road */ const zp = wheels[pitch < 0 ? 1 : 0].hub.position.z, on = wheels[tip < 0 ? 0 : 1], zt = on.hub.position.z, up = on.y; v.tip = tip; onTyres();
        body.rotation.set(pitch, 0, 0); body.position.set(0, heave + zp * Math.sin(pitch), zp * (1 - Math.cos(pitch)));
        // about the axle of the tyre that stays down: it is round, so its lowest point stays on the road however far the bike goes up
        for (const w of wheels) { w.spin.rotation.x = w.a; w.hub.rotation.y = w.front ? -steer * (G.turn ?? 0.4) : 0; w.hub.position.y = w.y; } return; }
      pitch = soft(pitch, SWAY[0]); roll = soft(roll, SWAY[1]); // it leans on its springs as far as they go, and then they are at the stop
      const cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll); let low = 9; for (let i = 0; i < belly.length; i += 3) low = Math.min(low, (belly[i + 1] * cr - belly[i] * sr) * cp - belly[i + 2] * sp);
      v.gap = low + heave; if (v.gap < CLEAR) { heave = CLEAR - low; v.gap = CLEAR; } // the lowest part of it stays clear of the road, whatever the springs do
      body.rotation.set(pitch, 0, -roll); body.position.y = heave; at.cp = cp; at.sp = sp; at.cr = cr; at.sr = sr; at.up = heave; hurt?.frame(front, lowest);
      for (const w of wheels) { w.spin.rotation.x = w.a; w.hub.rotation.y = w.front ? -steer : 0; }
    },
    /** the wing that moves: it rises with speed and stands up to help the brakes. V in m/s, brake 0..1 */
    air(V, brake, dt) {
      if (lids) { const L = G.lids[0].k, to = U.uHeadI.value > 0.9 ? 1 : 0; if (L !== to) { lift(G, clamp(L + clamp(to - L, -dt * 2.4, dt * 2.4), 0, 1)); lidded(); } }
      if (!wing) return; const w = spec.wing; if (w.way) { swing(w, V, brake, dt); return; } const k = 1 - Math.exp(-dt * 7), up = clamp((V - 14) / 18, 0, 1), t = brake > 0.3 && V > 12 ? 1 : up * (1 - 0.75 * clamp((V - 62) / 16, 0, 1)); // flat out it lies down again
      flap.up += (Math.max(up, t) - flap.up) * k; const stand = brake > 0.3 && V > 12; flap.tilt += ((stand ? w.tilt[1] : w.tilt[0] * t) - flap.tilt) * (1 - Math.exp(-dt * (stand ? 13 : 5))); // up in a sixth of a second, down again in its own time
      wing.position.y = w.at[1] + w.rise * flap.up + 0.11 * clamp(flap.tilt / w.tilt[1], 0, 1); wing.rotation.x = flap.tilt; if (legs) legs.position.y = wing.position.y; // minus: the back edge rises and the blade faces the wind
    },
    /** what he has in his hand: 'bat', 'chain', 'baton' or null. It is there with the next ride() */
    arm(name) {
      if (!bike || (arms?.name || null) === (name || null)) return; const A = armoury(); if (A.name) A.all[A.name].visible = false; A.name = name || null; if (!name) return; let o = A.all[name]; if (!o) { const g = wareOf(name).geo; o = A.all[name] = new THREE.Mesh(name === 'chain' ? g.clone() : g, A.mat); o.name = name; o.userData.now = true; if (name === 'chain') o.frustumCulled = false; }
      if (o.parent !== body) body.add(o); o.position.set(0, 0, 0); o.quaternion.identity(); o.visible = true; A.rope?.reset(); fought = true; },
    get weapon() { return arms?.name ? arms.all[arms.name] : null; },
    /** he lets go of it: the drawing is handed over with its place in the world, for whoever lets it fall (world.js). A chain is let go as a heap */
    drop() { const o = v.weapon; if (!o) return null; o.updateWorldMatrix(true, false); const M = o.matrixWorld.clone(), n = arms.name; arms.all[n] = null; delete arms.all[n]; arms.name = null; o.removeFromParent(); if (n === 'chain') { const P = arms.rope.P, w = new THREE.Vector3(...P[0]).applyMatrix4(M); linked(o.geometry, wareOf('chain').geo, P.map((_, i) => { const a = i * 0.62, r = 0.03 + 0.0065 * i; return [Math.cos(a) * r + i * 0.004, 0.014 + 0.004 * (i % 2), Math.sin(a) * r * 1.3]; })); M.makeTranslation(w.x, w.y, w.z); } o.matrixWorld.copy(M); M.decompose(o.position, o.quaternion, o.scale); return { mesh: o, name: n, long: n === 'chain' ? 0 : wareOf(n).long }; },
    /** the points of the machine that can touch the road, and how it lies on a side: { roll, pitch } */
    get hull() { return (hull ||= G.hull ||= shellPoints([[G.body.attributes.position.array, 0, 0, 0], ...G.wheels.map(([x, y, z], i) => [G.wheelGeos[i].attributes.position.array, x, y, z])])); },
    lies(side) { const k = side < 0 ? 'lieL' : 'lieR'; return (G[k] ||= lieOn(v.hull, side < 0 ? -1 : 1)); },
    /** lay it on its side by k (0 stands, 1 lies): its root stands on the road already. Its lowest point touches the road, whatever the angle. up = how far it hops, nod = its nose up for a moment */
    lay(side, k, up = 0, nod = 0) { if (hung || prop) { v.edge_ = [frame.position.x, frame.position.y]; hung = prop = 0; onTyres(); } const L = v.lies(side), r = L.roll * k, p = L.pitch * k + nod, h = liftFor(v.hull, r, p) + up; DV.set(0, h, 0).applyQuaternion(root.quaternion); root.position.add(DV); root.rotateX(p); root.rotateZ(-r); v.laid = [r, p, h]; root.updateMatrixWorld(); },
    /** a place on the machine as it lies or stands, in the frame of the road under it */
    onRoad(p) { const [r, q, h] = v.laid || [0, 0, 0], c = Math.cos(r), n = Math.sin(r), x = p[0] * c + p[1] * n, y = p[1] * c - p[0] * n; return [x, y * Math.cos(q) - p[2] * Math.sin(q) + h, p[2] * Math.cos(q) + y * Math.sin(q)]; },
    afoot_: () => legs_,
    /** the man on his own feet: { root: stands on the road where he is, step(f, dt, bike) }. One drawing, for which the one in the saddle goes away */
    afoot() {
      if (legs_) return legs_; const man = BIKES[kind]?.sits?.man && !police ? suited(kind, v.look ? 0.5 : q, v.look) : manOf(q, force, lid, her && !BIKES[kind].sits?.own), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(man.geo.attributes.position.array.slice(), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(man.geo.attributes.normal.array.slice(), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aS', man.geo.attributes.aS); if (man.hands) geo.setAttribute('aU', man.geo.attributes.aU); geo.setIndex(man.geo.index); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
      const m = vehicleMaterial({ suit: !!man.hands }); m.uniforms.uCol.value = mat.uniforms.uCol.value; m.uniforms.uMt.value = mat.uniforms.uMt.value; if (man.hands) clothed(m, null, man.look, LINE); const o = new THREE.Mesh(geo, m), at = new THREE.Group(), who = createBody({ easy: !!man.hands }); at.add(o); at.name = 'afoot'; o.userData.now = true; at.visible = false;
      const B = bike ? { J, side: 1, at: (p) => v.onRoad(p) } : null;
      return (legs_ = { root: at, mesh: o, mat: m, W: 0.3, L: 0.6, bike: true, wheels: [], body: who, bones: null, reset: () => who.reset(), step(f, dt, side) { at.updateMatrixWorld(); if (B) { B.side = side || 1; B.sat = null; if (!who.pose && f.phase === 'fly') { const K = jointsOf((G.fighter ||= fighter(G.rider.attributes.position.array, G.parts, J)), rideGeo.attributes.position.array), mid = (a, b) => a.map((x, i) => (x + b[i]) / 2); B.sat = { hands: [K['arm-1'][2], K.arm1[2]], shoulders: mid(K['arm-1'][0], K.arm1[0]), hips: mid(K['leg-1'][0], K.leg1[0]) }; { const [x, y] = hung ? [frame.position.x, frame.position.y] : v.edge_ || [0, 0]; for (const q of [...B.sat.hands, B.sat.shoulders, B.sat.hips]) { q[0] += x; q[1] += y; } } /* leaning it had come up on the edge of its tyres, and he with it */ } } this.bones = who.step(f, dt, at.matrixWorld, B); dressed(man, this.bones, geo); } });
    },
    /** he moves on by dt on his own springs (../ride.js): what the machine does goes in, where he is comes out, for ride() below. null = this one has a rider of its own kind */
    /** how he fits this machine (saddle.js) */
    seat_: () => G.sat?.F || null,
    worn: () => G.sat, wornTris: () => { const [a, n] = G.sat.tris?.road || [0, G.rider.index.count]; return G.rider.index.array.subarray(a, a + n); }, // his points, their bones and the triangles he has on the road: for the tests
    sit(i, dt) { if (!G.sat) return null; i.side ??= foot_; const s = (sprung ||= createRide()).step(i, dt); if (G.sat.hands) s.life = (life ||= createLife((LIVES++ * 0.37) % 1)).step(i, dt); return s; },
    /** he is in the pose he was drawn in, as an entrance leaves him: from there he goes on */
    settle() { if (!G.sat) return; (sprung ||= createRide()).rest(CALM); v.came = true; },
    /** set down somewhere else: he sits there at once as he is to sit, and does not have to get there */
    afresh() { sprung?.forget(); v.heavy_ = null; },
    /** he waits, one foot on the road and a hand on his thigh: for ride() where nothing moves (the garage, the arrest). After an entrance (settle) both his feet are up: with dt he puts the one down from there, in his own time */
    wait(dt = 0) { if (!G.sat) return null; if (v.came && dt) { v.came = false; downs = createRide(); downs.rest(CALM); } rests += dt; if (downs && dt) return alive(downs.step(WAITS, dt), rests, breath); idle ||= createRide().rest(WAITS); return dt ? alive(idle, rests, breath) : idle; },
    /** WHERE A SKINNED RIDER TAKES OVER: the 25 bones of how he sat at the last ride(), as matrices (saddle.js, limbs). null = there is none, or he is fighting just now: then the points of rider.children[0] are what is drawn */
    limbs(out) { return G.sat && !fought && !arms?.name ? limbs(G.sat.F, worn || (still ||= createRide()).rest({ ...CALM, lean: hung, up: rose, brake: sat }), hung, v.rise(hung), out) : null; },
    /** the rider's weight, lean in radians (right +) */
    ride(lean, up = 0, f = null, brake = 0, s = null) { // s = where he is on his springs (../ride.js). Without it he sits as he would after a while // up = how far the front is off the road because he wants it there · f = what he is doing with his arms and legs besides (fight.js), null = riding
      if (up < 0.24) up = 0; /* the small lift under power is the bike's own affair */ if (!bike) return; if (G.sat && s && s !== idle && eye.drawn) { const every = eye.unseen++ > 2 && eye.far > 8 /* your own arm is wanted also when the lens sits in your head */ ? 10 : eye.far > 45 ? 6 : 1; if (++eye.tick % every) return; } if (eye.close > 0) eye.close--; if ((!f && !fought && !arms?.name && !(s && G.sat && (s !== idle || worn !== idle)) && !(worn === idle && s !== idle) && (eye.full || !eye.close) && Math.abs(lean - hung) < 0.002 && Math.abs(up - rose) < 0.004 && (up > 0) === (rose > 0) && Math.abs(brake - sat) < 0.01 && (brake > 0) === (sat > 0))) return;
      v.edge_ = null; prop = !BIKES[kind].closed && s?.stand > 0 && G.sat?.F.top && !f ? (Math.max(0, 0.075 - Math.abs(lean)) * s.stand * (s.footL > s.footR ? -1 : 1)) : 0; /* standing, he lets it lean on to the foot he has down */ lean += prop; hung = lean; rose = up; sat = brake; worn = s; const rest = G.rider.attributes.position.array, N = rideGeo.attributes.normal; const edge = v.rise(lean); onTyres(); if (G.sat) { const T = G.sat.tris; eye.full = !T || (!f && (eye.close > 0 || !s)); if (!s && !lean && !up && !brake) { rideGeo.attributes.position.array.set(rest); N.array.set(G.rider.attributes.normal.array); rideGeo.attributes.position.needsUpdate = N.needsUpdate = true; } else if (!(v.rare > 1) || (v.beat = ((v.beat || 0) + 1) % v.rare) === 0) /* far away he is bent anew in every second or third picture only: his points are the dearest thing in it (world.js) */ wearRide(G.sat, s || (still ||= createRide()).rest({ ...CALM, lean, up, brake }), lean, edge, rideGeo, eye.full ? undefined : G.sat.points); } else { G.swing(rideGeo, rest, G.parts, lean, edge); if (up || brake) sitBack(rideGeo, G, up, brake); } if (!G.sat && (f || fought)) { N.array.set(G.rider.attributes.normal.array); N.needsUpdate = true; } fought = !!f;
      const F = (f || arms?.name) && (G.fighter ||= fighter(rest, G.parts, J)); if (f) { f.arm = arms?.name || null; fight(F, rideGeo.attributes.position.array, f, N.array); }
      if (arms?.name) { const s = f?.hand || v.hand || 1, h = J.wrist || J.hand, far = f && (f.show > 0 || (f.u < 1 && f.side === s)); if (!far) { F.grip.at = [h[0] * s, h[1], h[2]]; F.grip.dir = lowWay(J, arms.name, s); } const st = f || v.air_ || NONE, h2 = f?.side && f.u < 1 ? f.side : s; if (swap.hand && swap.hand !== h2 && !(swap.k < 1)) { swap.k = 0; swap.from = [...swap.at]; } swap.hand = h2;
        if (swap.k < 1) { swap.k = Math.min(1, swap.k + (st.dt || 0) / swap.for); const k = swap.k * swap.k * (3 - 2 * swap.k), a = F.grip.at; F.grip.at = [0, 1, 2].map((e) => swap.from[e] + (a[e] - swap.from[e]) * k + (e === 1 ? (swap.taken ? 0.24 : 0.12) * Math.sin(Math.PI * k) : 0)); if (swap.taken) { const g = F.grip.dir, q = [g[0] * k + (swap.hand || 1) * 0.7 * Math.sin(Math.PI * k), g[1] * k + 1 - k, g[2] * k], l = Math.hypot(...q) || 1; F.grip.dir = q.map((x) => x / l); } /* he held it up, it comes over and down */ } else { swap.for = 0.12; swap.taken = false; } /* from one hand to the other in front of the tank, or out of somebody else's into his (take) */ swap.at = [...F.grip.at]; place(F.grip, st); v.grip = F.grip; } },
    /** it was somebody else's a moment ago: it comes from there (world) into his hand, in the hand that is out just now */
    take(from, hand) { body.updateWorldMatrix(true, false); const p = body.worldToLocal(DV.copy(from)); swap.from = [p.x, p.y, p.z]; swap.at = [...swap.from]; swap.hand = hand; swap.k = 0; swap.for = 0.22; swap.taken = true; },
    fighter_: () => (G.fighter ||= fighter(G.rider.attributes.position.array, G.parts, J)),
    /** a place on this rider that somebody aims at: 'chest', 'head', 'thigh' or 'guard' on his side s, as he sits just now, in the metres of his machine { p, r } */
    mark(what, s) { return bike ? markOf((G.fighter ||= fighter(G.rider.attributes.position.array, G.parts, J)), rideGeo.attributes.position.array, what, s) : null; },
    /** what you see of yourself from your own eyes: only the arm (or the leg) that strikes, and what is in that hand. at = the eyes, in the world. The hand is where it is; the shoulder comes to your own shoulder, under the lens. Hands back the drawings, for the world to hang up */
    self(side, leg, at) {
      if (!bike) return null; if (!side) { if (own1) own1.limb.visible = own1.ware.visible = false; return own1; } const F = (G.fighter ||= fighter(G.rider.attributes.position.array, G.parts, J)), Q = rideGeo.attributes.position.array, M = rideGeo.attributes.normal.array, key = (leg ? 'leg' : 'arm') + side, L = F.limbs[key];
      if (!own1) { const one = () => { const o = new THREE.Mesh(new THREE.BufferGeometry(), mat); o.frustumCulled = false; o.matrixAutoUpdate = false; o.userData.now = true; o.visible = false; return o; }; own1 = { limb: one(), ware: one(), geo: {} }; own1.limb.name = 'own'; own1.ware.name = 'ware'; }
      const g = (own1.geo[key] ||= (() => { const on = new Map(), I = [], X = rideGeo.index.array; for (const i of [...L.at, ...L.foot]) on.set(i, on.size); for (let i = 0; i < X.length; i += 3) if (on.has(X[i]) && on.has(X[i + 1]) && on.has(X[i + 2])) I.push(on.get(X[i]), on.get(X[i + 1]), on.get(X[i + 2])); const from = [...on.keys()], n = from.length, q = new THREE.BufferGeometry(), S = rideGeo.attributes.aS; for (const k of ['position', 'normal']) q.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('aS', new THREE.BufferAttribute(new S.array.constructor(from.map((i) => S.array[i])), 1)); q.setIndex(I); q.userData.from = from; const R = G.rider.attributes.position.array, along = (p, a, b) => { const d = b.map((v, e) => v - a[e]), t = clamp(d.reduce((s, v, e) => s + v * (p[e] - a[e]), 0) / d.reduce((s, v) => s + v * v, 0), 0, 1); return [t, Math.hypot(...p.map((v, e) => v - a[e] - d[e] * t))]; }; q.userData.near = from.map((i) => { const p = [R[i * 3], R[i * 3 + 1], R[i * 3 + 2]], [t, m] = along(p, L.P[0], L.P[1]), [u, k] = along(p, L.P[1], L.P[2]); return 1 - (m < k ? t * L.la : L.la + u * L.lb) / (L.la + L.lb); }); /* 1 at the shoulder, 0 at the wrist */ if (!leg) { const w = q.userData.near, J = []; for (let i = 0; i < I.length; i += 3) if (Math.max(w[I[i]], w[I[i + 1]], w[I[i + 2]]) < 0.82) J.push(I[i], I[i + 1], I[i + 2]); q.setIndex(J); q.userData.line = G.sat ? [] /* the strips of the finished suits lie all round the arm: he sees them as they are */ : from.map((_, i) => i).filter((i) => Math.round(q.attributes.aS.array[i]) === LINE); } return q; })());
      body.updateWorldMatrix(true, false); const E = body.worldToLocal(DV.copy(at)), K = jointsOf(F, Q)[key], S = K[0], d = leg ? [0, 0, 0] : [E.x + side * 0.3 - S[0], E.y - 0.44 - S[1], E.z + 0.04 - S[2]], /* the shoulder hangs low beside you: from right under your eyes the upper arm would black out a quarter of the picture */ A = g.attributes.position.array, N = g.attributes.normal.array, { from, near } = g.userData;
      for (let k = 0; k < from.length; k++) { const i = from[k] * 3, j = k * 3, w = near[k]; for (let e = 0; e < 3; e++) { A[j + e] = Q[i + e] + d[e] * w; N[j + e] = M[i + e]; } }
      if (!leg) { const at_ = L.la / (L.la + L.lb), ln = g.userData.line, eye = [E.x, E.y, E.z]; for (let c = 0; c + 4 < ln.length; c += 5) { const w = near[ln[c]], up = 1 - w < at_, u = up ? (1 - w) / at_ : (1 - w - at_) / (1 - at_), a = K[up ? 0 : 1], b = K[up ? 1 : 2]; let m = 0, h = 0, off = 0; const mid = [0, 0, 0], ax = [0, 0, 0], seg = b.map((x, e) => x - a[e]), way = Math.abs(1 - w - at_) < 0.12 ? K[2].map((x, e) => x - K[0][e]) : seg, len = Math.hypot(...way) || 1, to = [0, 0, 0], thin = 0.75 - 0.45 * w; for (let e = 0; e < 3; e++) { for (let k = 0; k < 4; k++) mid[e] += A[ln[c + k] * 3 + e] / 4; ax[e] = a[e] + seg[e] * u + d[e] * w; to[e] = eye[e] - ax[e]; m += (to[e] * way[e]) / len; off += (mid[e] - ax[e]) ** 2; }
        for (let e = 0; e < 3; e++) { to[e] -= (way[e] / len) * m; h += to[e] ** 2; } h = Math.sqrt(h) || 1; off = Math.min(0.09, Math.sqrt(off) + 0.004); for (let k = 0; k < 5; k++) for (let e = 0; e < 3; e++) A[ln[c + k] * 3 + e] = ax[e] + (to[e] / h) * off + (A[ln[c + k] * 3 + e] - mid[e]) * thin; } } /* the light line of the suit runs on the outside, where he does not see it himself: here it lies on the side towards him, or his arm is black on black */
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; const { limb, ware } = own1; limb.geometry = g; limb.visible = true; limb.matrix.copy(body.matrixWorld); limb.matrixWorldNeedsUpdate = true; const o = leg ? null : v.weapon; if ((ware.visible = !!o)) { ware.geometry = o.geometry; ware.material = arms.mat; o.updateMatrix(); ware.matrix.multiplyMatrices(body.matrixWorld, o.matrix); ware.matrixWorldNeedsUpdate = true; } return own1; },
    dispose() { if (own1) { for (const o of [own1.limb, own1.ware]) o.removeFromParent(); for (const k in own1.geo) own1.geo[k].dispose(); } undress(mat); mat.dispose(); suitMat?.dispose(); hoop?.dispose(); fit?.dispose(); glass.dispose(); rideGeo?.dispose(); wipers?.geometry.dispose(); hurt?.dispose(); if (legs_) { legs_.root.removeFromParent(); legs_.mesh.geometry.dispose(); legs_.mat.dispose(); } arms?.all.chain?.geometry.dispose(); arms?.mat.dispose(); },
  }; toned(paint);
  wear(mat, paint, kind, G);
  v.roof(false);
  return v;
}
export { TUBE_H };
export { Mesh, curve, lin };
