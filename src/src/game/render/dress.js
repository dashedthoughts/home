// THE CITY IN THE DARK, for the race of light in Tokyo (render/light-view.js says how a part is made). Nothing is built twice for it: one uniform, U.uDark, puts out lamps, signs and windows in every shader that has any
// (lib.js, lampOn; tokyo/blocks.js, kit/signbase.js, kit/screens.js), and a line of light comes up along the kerbs. At uDark.w = 0 the city is what it always was, to the dot.
// The sky, the haze and the wet of it are TIMES.lines and WEATHER.slick (config.js), HOURS.lines (air.js) and GRADES.lines (grade.js).
import * as THREE from 'three';
import { main, sample, wrap, mapId, TUNNELS, DISTRICTS } from '../track/circuit.js';
import { COMMON, U } from './lib.js';
import { LIFE, setStreet } from './tokyo/kit/life-lib.js';
import { trackLight } from './track3d.js';
import { DOOR, doorAt, soon, SHUT } from './field/ends.js';

/** out: metres the lamps go dark, for so many seconds · back: they return to whoever has won, from, to metres, rows, seconds from one to the next · ahead: metres the lines run before you at the start, for so many seconds */
export const DARK = { out: 900, for: 2, back: [18, 900, 7, 0.125], ahead: 120, run: 1.5, city: 0.35, street: { a: '#9fd8ff', b: '#9fd8ff', shop: '#20343e', gain: 0.25 } };
/** the line of light: metres from the edge of the asphalt and over it, by the kind of kerb (track3d.js, wallProfile). core, halo = half heights, thin = the least half height for every metre it is away, so that it never breaks into dots */
export const KERB = { colour: '#bfe6ff', bright: 0.8, halo: 0.16, core: 0.05, edge: 0.13, thin: 0.0016, step: 4, piece: 480, at: { street: [0.4, 0.1], plaza: [0.4, 0.05], lot: [0.4, 0.42], rail: [0.48, 0.8], tunnel: [0.5, 0.95] } };

/** the light of a lamp (THREE.Color) on whoever rides under it, w = how much of the dark there is: a fifth of it, and of no colour, so that nothing turns copper in the tunnel */
export const dulled = (c, w) => { const m = (c.r + c.g + c.b) / 3; c.r += (m * 0.9 - c.r) * w; c.g += (m - c.g) * w; c.b += (m * 1.08 - c.b) * w; return c.multiplyScalar(1 - 0.8 * w); };

const lineMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...U, uLine: { value: new THREE.Color(KERB.colour).multiplyScalar(KERB.bright) }, uRun: { value: new THREE.Vector4(0, 0, 0, 1) } }, // uRun: where you are along the lap, how far ahead of you it is lit, how much you burn, how long the lap is
  vertexShader: `attribute vec2 aV; varying float vV, vS, vK; varying vec3 vWp; void main(){ float d = distance(position, cameraPosition), h = max(${KERB.edge.toFixed(3)}, d * ${KERB.thin.toFixed(5)}); vV = aV.y; vS = aV.x; vK = sqrt(${KERB.edge.toFixed(3)} / h); vWp = position + vec3(0., aV.y * h, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
  fragmentShader: `${COMMON} uniform vec3 uLine; uniform vec4 uRun; varying float vV, vS, vK; varying vec3 vWp;
    void main(){ float g = mod(vS - uRun.x + uRun.w * .5, uRun.w) - uRun.w * .5, lit = smoothstep(uRun.y, uRun.y - 14., g); if (lit <= 0.) discard; float y = abs(vV), w = fwidth(vV), c = smoothstep(${(KERB.core / KERB.edge).toFixed(3)} + w, ${(KERB.core / KERB.edge).toFixed(3)} - w, y), e = max(0., 1. - y);
      vec3 l = uLine * (c + ${KERB.halo.toFixed(2)} * e * e) + vec3(.35) * smoothstep(${(KERB.core / KERB.edge * 0.6).toFixed(3)}, 0., y); // white in the core
      l *= lit * vK * (1. + .7 * uRun.z * exp(-abs(g - 30.) / 45.)); float k = uFogD * distance(vWp, cameraPosition); gl_FragColor = vec4(l * exp(-k * k * .5 - k * .2) * (uRows.z < 1e8 ? smoothstep(uRows.z, uRows.z - 6., length(vWp.xz - uRows.xy)) : 1.), 1.); }`,
});

/** the lines along both kerbs of the lap, in pieces, so that what is behind the lens is not drawn */
function kerbs(mat) {
  const g = new THREE.Group(), a = {}, b = {}; g.name = 'kerb lines'; let P, V, I; const open = () => { P = []; V = []; I = []; }, shut = () => { if (!I.length) return; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('aV', new THREE.Float32BufferAttribute(V, 2)); q.setIndex(I); q.computeBoundingSphere(); q.boundingSphere.radius += 2; const m = new THREE.Mesh(q, mat); m.renderOrder = 6; g.add(m); };
  const kind = (s) => { if (TUNNELS.some((t) => s + 1 > t[0] && s < t[1])) return 'tunnel'; let d = main.D[Math.min(Math.round(s / main.ds), main.n)]; if (DISTRICTS[d].bare) d = DISTRICTS[d].bare; return KERB.at[DISTRICTS[d].wall] ? DISTRICTS[d].wall : 'rail'; };
  const L = main.L, n = Math.round(L / KERB.step), put = (o, side, k, s) => { const [out, h] = KERB.at[k], x = side * ((side < 0 ? o.wl : o.wr) + out - 0.03), y = o.y - Math.sin(o.cam) * x + h; P.push(o.x + Math.cos(o.h) * x, y, o.z + Math.sin(o.h) * x, o.x + Math.cos(o.h) * x, y, o.z + Math.sin(o.h) * x); V.push(s, -1, s, 1); };
  open(); for (let i = 0; i < n; i++) {
    const s0 = (i * L) / n, s1 = ((i + 1) * L) / n, k = kind((s0 + s1) / 2); sample(main, s0, a); sample(main, wrap(s1), b);
    for (const side of [-1, 1]) { if (Math.abs(side < 0 ? a.wl - b.wl : a.wr - b.wr) > 2) continue; const v = P.length / 3; put(a, side, k, s0); put(b, side, k, s1); I.push(v, v + 2, v + 3, v, v + 3, v + 1); }
    if (s1 % KERB.piece < s0 % KERB.piece || i === n - 1) { shut(); open(); }
  }
  return g;
}

export function createDress({ scene, place }) {
  let lines = null, mat = null, of = '', was = null, sprites = [], since = 0; const D = U.uDark.value;
  const lamps = (k) => { for (const [m, g, f] of sprites) { if (m.uniforms.uGain) m.uniforms.uGain.value = g * k; if (f) m.uniforms.uFlood.value.copy(f).multiplyScalar(k); } }; // the round glows of the street lamps have no place in the world of their own: they go down together
  return {
    enter(S) {
      if (mapId !== 'tokyo') return; mat ||= lineMaterial(); if (of !== mapId) { lines?.removeFromParent(); lines = kerbs(mat); of = mapId; } if (!lines.parent) scene.add(lines); lines.visible = true;
      if (!was) { was = { a: LIFE.uNeonA.value.clone(), b: LIFE.uNeonB.value.clone(), shop: LIFE.uShop.value.clone(), gain: LIFE.uStreet.value }; sprites = []; const seen = new Set(); place().root.traverse((m) => { const M = m.userData.real || m.material, u = M?.uniforms; if (m.userData.glow && (u?.uGain || u?.uFlood) && !seen.has(M)) { seen.add(M); sprites.push([M, u.uGain?.value, u.uFlood?.value.clone()]); } }); }
      setStreet(DARK.street); U.uCity.value = DARK.city; D.set(0, 0, 0, 0); lamps(1);
    },
    step(S, dt, see) {
      if (!was) return; const t = S.count > 0 ? -1 : S.raceT, R = mat.uniforms.uRun.value; sample(main, wrap(S.d), at);
      if (S.done || (t > DARK.for && first(S))) { // past the flag: behind the door (field/ends.js) the city is lit, and here it is dark
        const past = S.d - doorAt(S), won = S.light.won; if (past > 0 && won) since += dt; else since = 0;
        if (since > 0) { const [from, to, rows, each] = DARK.back, k = see.full ? Math.floor(since / each) : rows, u = Math.min(1, k / (rows - 1)); D.set(at.x, at.z, -Math.max(DOOR.lit, from * (to / from) ** u), k >= rows ? 0 : 1); lamps(Math.min(1, k / rows)); } // through it: the light runs on, away from you, row by row
        else if (S.done && !won && soon(S) <= SHUT[3]) { D.set(0, 0, 1e6, 1); lamps(0); } else { sample(main, wrap(doorAt(S) + DOOR.lit), there); D.set(there.x, there.z, -DOOR.lit, 1); lamps(0); }
      }
      else if (t < 0) { D.w = 0; lamps(1); } else { const u = see.full ? Math.min(1, t / DARK.for) : 1; D.set(u < 1 ? at.x : 0, u < 1 ? at.z : 0, u < 1 ? 30 + DARK.out * u * u : 1e6, 1); lamps(1 - u); }
      R.x = wrap(S.d); R.y = t < 0 ? -20 : !see.full ? 1e6 : t < DARK.run ? DARK.ahead * (1 - (1 - t / DARK.run) ** 2) : DARK.ahead + (t - DARK.run) * 900; R.y = Math.min(R.y, main.L * 0.5); R.z = S.light.burn; R.w = main.L;
    },
    leave() { if (lines) lines.visible = false; D.set(0, 0, 0, 0); if (!was) return; lamps(1); setStreet(was); trackLight(); was = null; },
    dispose() { lines?.traverse((m) => m.geometry?.dispose()); mat?.dispose(); },
  };
}
const at = {}, there = {}, first = (S) => S.d >= S.end || S.rivals.some((r) => r.d >= S.end);
