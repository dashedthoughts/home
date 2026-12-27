// THE OTHER SIGNS. Most of the city sells something. These do not: black slabs, cold white light, one red. They look as if
// somebody left them on for you. Use them sparingly, about one sign in six, and leave some dark wall round each.
//
//   makeSuit({ suit, size, mount })        a giant suit in open glass tube, half of it dying. mount: 'wall' | 'roof' | 'stand'
//   makeCard({ suit, rank, w, mount })     a tall playing-card light box (FACES lists the painted ones, or back: true)
//   makeCards({ cards, w, gap })           a row of them on the pavement
//   makeArrow({ len, dir })                a free-standing arrow, lit piece by piece towards the road. dir 1 points to +x, -1 to -x
//   makeCountdown({ w, h, y })             a tall black screen on a tower: hours, minutes, seconds until morning
//   makeRules({ w, y, mount, seed })       a black screen with one short rule at a time
//   makePlayers({ w, y, mount })           how many are still out there
//   makeBeam({ h, r, y })                  a red beam going up off a roof into the haze
//   makeShutters({ count, w, h, open })    a row of garage shutters in lit frames. One is half up, and there is something low in it with its lamps on
//                                          (makeDoors({ count }) is the old name: the same length of wall, as shutters)
//   makeCover({ w, h, x, y, z })           lay it over anybody else's screen: invisible, until the square cuts to the card
//   makeFlood({ w, d })                    the card's light over a whole wet square. One, flat on the ground, in the middle
//
// All: { group, update(t, dt), dispose(), stats, pools }. Metres, y up, front +z, origin on the ground (wall in the plane z = 0).
// turn: anything with mount 'wall' can hang off the wall at an angle to face the traffic, on its own arms: 1.1 turns it towards +x,
// -1.1 towards -x. Do that instead of rotating the group, which would bury one edge in the building.
// Two draw calls each (solid, and light in the air). userData.kit is set and the buffers match signbase.js, so mergeKit() folds
// any number of them into two per tile; everything moves in the shader, so merged ones still flicker, count and cut together.
//
//   takeover(t)      THE CONDUCTOR. Call once a frame with the clock (any part's update does it too). About every forty seconds
//                    everything here goes dark for a breath, then every screen and every suit shows one card for two seconds.
//                    Returns a shared object: { on, hush, suit, rank, color [r, g, b], start, end }. hush: turn ordinary signs down by it.
//   callCard(s, n)   cut to that card now (the crossing, the start of a race). setCountdown(sec | null), setPlayers(n | null)
//   setCalm(b)       steady light: no flicker, no cuts. Follows prefers-reduced-motion by itself; pass true for "no flashes", null to let go
//
// REQUIRED of every map that uses these: the kit cannot see the game's own switch ("Camera shake and flashes", cfg.effects). When
// it is off call setCalm(true), when it is on setCalm(null), from the map's tick: if (still !== was) { was = still; setCalm(still || null); }
// suzuka/calls.js does it; world.js knows it as !fx.full.
//
// Nothing flashes more than three times a second: LEVEL below is the one place that flickers, and test/cards.test.mjs runs it.
// The painted sheet (4096 x 2048 at high, three quarters at mid, half at low) goes with the map: it lets go when the map's materials are
// disposed, as world.js does, and the next map paints it at its own size. disposeCards() does the same by hand.
import * as THREE from 'three';
import { U, COMMON } from '../../lib.js';
import { CELL, DEEP, FACES, LABELS, REACH, RULES, SUITS, cardAtlas, suitTubes } from './cardart.js';
export { FACES, RULES, SUITS };

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const COLD = lin('#cfe0ff'), RED = lin('#ff1420'), GLASS = [0.05, 0.05, 0.056], BLACK = [0.012, 0.013, 0.016], STEEL = [0.1, 0.105, 0.115];
const v4 = (a) => `vec4(${a.map((x) => x.toFixed(6)).join(', ')})`;
export const cardUniforms = { tCards: { value: null }, uOn: { value: 0 }, uHush: { value: 0 }, uSuit: { value: 0 }, uRank: { value: 1 }, uGround: { value: new THREE.Color() }, uInk: { value: new THREE.Color() }, uCast: { value: new THREE.Color() }, uStill: { value: 0 }, uFig: { value: new Float32Array(9) } };

// ---------------------------------------------------------------- the conductor
const PERIOD = 40, BREATH = 0.45, HOLD = 2, AFTER = 0.3, BACK = 0.7, state = { on: 0, hush: 0, suit: 'spade', rank: 1, color: [0, 0, 0], start: 0, end: 0 };
const hash = (p) => { p = (p * 0.1031) % 1; p *= p + 33.33; p *= p + p; return p % 1; };
let last = NaN, calmSet = null, media = null, called = null, wantCall = null, count = null, countAt = 0, players = null;
const calmNow = () => { if (calmSet !== null) return calmSet; if (media === null) media = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }; return media.matches; };
export const setCalm = (v) => { calmSet = v; last = NaN; };
export const setCountdown = (sec) => { count = sec; countAt = -1; };
export const setPlayers = (n) => { players = n; };
export const callCard = (suit = 'spade', rank = 1) => { wantCall = { suit: SUITS.indexOf(suit), rank, at: 0 }; };
export function takeover(t) {
  if (lost && !cardUniforms.tCards.value) sheetFor(asked); // two maps were up and one of them went
  if (t === last) return state; last = t; const u = cardUniforms, calm = calmNow(), F = u.uFig.value;
  if (wantCall) { called = wantCall; called.at = t + BREATH; wantCall = null; }
  // the one that was asked for, or the one that was coming anyway
  let n = Math.floor(t / PERIOD), at = n * PERIOD + 15 + hash(n * 3 + 5) * 10, suit = (n + (hash(n * 7 + 2) < 0.5 ? 0 : 2)) % 4, rank = 1 + Math.floor(hash(n * 11 + 3) * 13); suit = suit < 0 ? 0 : suit;
  if (called) { const q = t - called.at; if (q > HOLD + 12 || q < -1) called = null; else { at = called.at; suit = called.suit; rank = called.rank; } }
  const q = t - at; let on = 0, hush = 0;
  if (!calm) { if (q >= 0 && q < HOLD) on = 1; if (q > -BREATH && q < HOLD + AFTER) hush = Math.min(1, (q + BREATH) / 0.12); else if (q >= HOLD + AFTER && q < HOLD + AFTER + BACK) hush = 1 - (q - HOLD - AFTER) / BACK; }
  const red = suit === 1 || suit === 2; u.uStill.value = calm ? 1 : 0; u.uOn.value = on; u.uHush.value = hush; u.uSuit.value = suit; u.uRank.value = rank;
  if (red) { u.uGround.value.setRGB(1.75, 0.02, 0.034); u.uInk.value.setRGB(0.012, 0.003, 0.004); u.uCast.value.setRGB(1, 0.02, 0.045); } else { u.uGround.value.setRGB(0.86, 1.0, 1.24); u.uInk.value.setRGB(0.004, 0.005, 0.008); u.uCast.value.setRGB(0.7, 0.84, 1); }
  state.on = on; state.hush = hush; state.suit = SUITS[suit]; state.rank = rank; state.start = at; state.end = at + HOLD; const c = u.uCast.value; state.color[0] = c.r * on; state.color[1] = c.g * on; state.color[2] = c.b * on;
  // the counters
  if (countAt < 0) countAt = t; let s = count === null ? 13632 - (t % 13600) : Math.max(0, count - (t - countAt)); s = Math.ceil(s); const h = Math.floor(s / 3600) % 100, m = Math.floor(s / 60) % 60; s %= 60;
  F[0] = (h / 10) | 0; F[1] = h % 10; F[2] = (m / 10) | 0; F[3] = m % 10; F[4] = (s / 10) | 0; F[5] = s % 10;
  const p = players === null ? 213 - ((Math.floor(t / 13 + hash(Math.floor(t / 26))) + (q > 0 ? n + 1 : n) * 4) % 211) : Math.max(0, Math.min(999, players)); F[6] = (p / 100) | 0; F[7] = ((p / 10) | 0) % 10; F[8] = p % 10;
  return state;
}

// ---------------------------------------------------------------- two shaders
const KIND = { PAINT: 0, SHEET: 1, TUBE: 2, CALL: 3, LIGHT: 4, SLAB: 5 }, MODE = { ON: 0, DYING: 1, SUIT: 2, SLEEP: 3, CHASE: 4, DOOR: 5, FIGURE: 6, RULE: 7, TIRED: 8, AWAKE: 9 }, AIR = { HALO: 0, SPILL: 1, BEAM: 2, SUIT: 3 };
/** how bright each kind of tube is at time t. Plain enough GLSL that the test can run it as JavaScript: keep it that way */
export const LEVEL = /* glsl */ `
uniform float uOn, uHush, uSuit, uStill;
float hh(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
// how alive a thing is, before the card is called. Steps are 0.4 s long, so one tube alone never flashes more than 1.25 times a second
float alive(float mode, float seed, float par, float t){
  if (mode < .5 || mode == 2. || mode == 6. || mode == 7. || mode == 9.) return 1.;
  if (mode == 3.) return 0.;
  if (uStill > .5) return mode == 1. ? .06 : 1.;
  if (mode == 1.) { float w = floor(t / 3.2 + seed * .37); return hh(w + seed) < .58 ? .05 : hh(floor(t * 2.5) + seed * 1.7) < .5 ? .05 : .62; }  // one half that keeps trying
  if (mode == 4.) { float c = fract(t / 4.4 + seed * .13) * 4.4, a = par * .42; return .035 + .965 * smoothstep(a, a + .12, c) * (1. - smoothstep(3.9, 4.25, c)); }                // segment by segment, a hold, then dark
  if (mode == 5.) { float c = mod(floor(t / 5. + seed), 9.); return mix(1., .05, step(abs(c - par), .5) * smoothstep(0., .9, fract(t / 5. + seed) * 5.) * (1. - smoothstep(4., 5., fract(t / 5. + seed) * 5.))); } // one shutter's light goes out, and thinks better of it
  return .8 + .2 * smoothstep(-.3, .3, sin(t * 1.3 + seed) + sin(t * .47 + seed * 2.));                                                                                       // mode 8: a tired tube
}`;
let solid = null, air = null;
function solidMaterial() {
  return solid || (solid = watched(new THREE.ShaderMaterial({
    uniforms: { ...U, ...cardUniforms },
    vertexShader: /* glsl */ `
      uniform float uTime, uFig[9]; ${LEVEL}
      attribute vec4 aC; attribute vec4 aK; attribute vec4 aE;   // colour + gain | kind, seed, mode, par | paint: light baked on it. tube: suit + 1, radius (mm / 4). screen: half size (m / 10)
      varying vec4 vC; varying vec2 vK; varying vec3 vE; varying vec2 vUv; varying vec3 vWp, vNn;
      void main(){
        float kind = aK.x, mode = aK.z, L = alive(mode, aK.y, aK.w, uTime) * (mode == 9. ? 1. : 1. - uHush), gone = 0.; vec2 uv1 = uv; vec4 wp = modelMatrix * vec4(position, 1.); vNn = mat3(modelMatrix) * normal; vK = vec2(kind, aK.y); vE = aE.rgb; vC = vec4(aC.rgb * aC.rgb, aC.a * 10.2);
        if (mode == 6.) uv1.x += uFig[int(aK.w + .5)] * ${CELL.figureStep.toFixed(6)};
        if (mode == 7.) { float c = uTime / 11. + aK.y * .61, f = fract(c) * 11., i = uStill > .5 ? mod(aK.y, 12.) : mod(floor(c) * 5. + aK.y, 12.); uv1 += vec2(mod(i, 6.), floor(i / 6.)) * vec2(${CELL.ruleStep[0].toFixed(6)}, ${CELL.ruleStep[1].toFixed(6)}); L *= uStill > .5 ? 1. : smoothstep(0., .1, f) * step(f, 10.6); }
        if (kind == 2.) {
          float his = aE.r > 0. ? step(abs(aE.r * 255. - 1. - uSuit), .5) : 0.; if (aE.r > 0.) L += uOn * his; 
          float r = aE.g * 1.02, d = -(viewMatrix * wp).z, px = d * .0021 / projectionMatrix[1][1]; wp.xyz += normalize(vNn) * max(0., px - r);   // far off a tube never gets thinner than a pixel or so
          if (aE.r > 0. && uOn > .5) { if (his < .5) gone = 1.; else { vC.a *= 1.5; wp.xyz += normalize(cameraPosition - wp.xyz) * .16; } }   // called: only the one suit is there, a little in front of its own light
        }
        if (kind == 3.) gone = step(uOn, .5);
        if (kind == 1.) gone = step(.5, uOn);
        vC.a *= L; vUv = uv1; vWp = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp;
        gl_Position.z -= (kind == 1. ? 2e-6 : kind == 3. ? 4e-6 : 0.) * gl_Position.w; if (gone > .5) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D tCards; uniform vec3 uGround, uInk; uniform float uSuit, uRank;
      varying vec4 vC; varying vec2 vK; varying vec3 vE; varying vec2 vUv; varying vec3 vWp, vNn;
      float mask(vec4 cell, vec2 p, vec2 s){ if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) return 0.; vec2 k = (cell.zw - cell.xy) / s; return texture2DGradEXT(tCards, mix(cell.xy, cell.zw, p), dFdx(vUv) * k, dFdy(vUv) * k).r; }
      float suit(vec2 p, float s){ vec4 c = ${v4(CELL.suit)}; c.xz += uSuit * ${CELL.suitStep.toFixed(6)}; return mask(c, p / s + .5, vec2(s)); }
      float fig(float d, vec2 p, vec2 s){ vec4 c = ${v4(CELL.figure)}; c.xz += d * ${CELL.figureStep.toFixed(6)}; return mask(c, p / s, s); }
      float number(vec2 p, float h){ vec2 s = vec2(h * .56, h); return uRank > 9.5 ? fig(1., p, s) + fig(uRank - 10., p - vec2(s.x * 1.02, 0.), s) : fig(uRank, p, s); }   // p from its bottom left corner
      float heavy(vec2 p, float h){ float o = h * .022; return max(max(number(p + vec2(o, 0.), h), number(p - vec2(o, 0.), h)), max(number(p + vec2(0., o), h), number(p - vec2(0., o), h))); }   // the same figure, bolder: it has to hold at sixty metres
      vec3 card(vec2 p, vec2 b){ // the called card: one figure, one suit, as big as this shape of screen will take
        float k, two = step(9.5, uRank);
        if (b.y > b.x * 1.05) { // upright: figure in the corner, suit below it, and the figure again upside down where there is room
          float m = min(b.x, b.y / 1.6), h = .8 * m, room = b.y / m; vec2 a = vec2(m * .14, h + m * .14);
          k = max(suit(p + vec2(0., .29 * m * clamp((2.05 - room) / .45, 0., 1.)), m * 1.86), heavy(p + vec2(b.x, -b.y) + vec2(-a.x, a.y), h)); if (room > 2.05) k = max(k, heavy(-p + vec2(b.x, -b.y) + vec2(-a.x, a.y), h));
        } else { float u = min(b.y, b.x / 1.9), h = 1.3 * u; k = max(suit(p - vec2(.86 * u, 0.), 1.68 * u), heavy(p + vec2(mix(1.42, 1.72, two) * u, h * .5), h)); }
        return mix(uGround, uInk, clamp(k, 0., 1.)); }
      void main(){
        float kind = floor(vK.x + .5); vec3 n = normalize(vNn), V = normalize(cameraPosition - vWp), col;
        if (kind < .5 || kind == 5.) {
          vec3 light = uAmb * (1.1 + .5 * n.y) + uGlowC * .05 * exp(-max(vWp.y, 0.) / 9.) + vec3(.016, .017, .021) + vE * vE * 4. * min(vC.a, 1.5) + vec3(1., .72, .5) * uDay * .4;
          float grime = .7 + .5 * vn(vec2(vWp.x + vWp.z, vWp.y * .3) * 2.1);
          col = vC.rgb * light * grime + vC.rgb * vec3(1., .95, .85) * headlight(vWp, n) * 3.;
          col += vC.rgb * grime * sunFall(vWp, n, sunSeen(vWp, n)); // SUN
          if (kind == 5.) col += mix(uFog, uFogTop, .5) * (.05 + .8 * spow(1. - abs(dot(n, V)), 4.));                       // a dark screen still holds a little sky
        } else if (kind == 1.) { col = texture2D(tCards, vUv).rgb * vC.rgb * vC.a; }
        else if (kind == 3.) {
          vec2 b = vE.xy * 25.5; col = card(vUv, b); vec2 f = fract(vUv / .05) - .5; float a = smoothstep(.5, .12, fwidth(vUv.x) / .05); col *= mix(1., smoothstep(.52, .3, max(abs(f.x), abs(f.y))) * 1.35, a);
          vec2 e = b - abs(vUv); col *= .82 + .18 * smoothstep(0., .5, min(e.x, e.y));
        } else if (kind == 2.) { float f = abs(dot(n, V)); vec3 dead = vec3(.028, .03, .034) * (1. + 2.5 * spow(1. - f, 3.)) * (uAmb * 6. + .6) * vE.b; col = dead + (vC.rgb * (.5 + .7 * f) + vec3(1.) * spow(f, 5.) * .3) * vC.a; }
        else col = vC.rgb * vC.a;
        gl_FragColor = vec4(mix(col, fogged(col, vWp), kind < .5 ? 1. : kind == 3. ? .3 : .72), 1.);   // the called card cuts through the haze, or its ink goes grey at a distance
      }`,
  })));
}
function airMaterial() {
  return air || (air = watched(new THREE.ShaderMaterial({
    side: THREE.FrontSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, uniforms: { ...U, ...cardUniforms },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform vec3 uCast; ${LEVEL}
      attribute vec4 aC; attribute vec4 aK; attribute vec4 aB;   // colour + gain | shape, seed, mode, par | half size, reach, what it gives when the card is on
      varying vec3 vC; varying vec2 vUv; varying vec3 vB; varying vec3 vWp; varying float vT;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.); vT = aK.x; vUv = uv; vB = aB.xyz;
        if (abs(aK.x - 2.) < .5) { vec3 d = cameraPosition - wp.xyz; vec2 r = normalize(vec2(d.z, -d.x) + 1e-5); float w = max(mix(aB.x, aB.y, uv.y), length(d) * .0035); wp.xz += r * uv.x * w; }
        vC = aC.rgb * aC.rgb * aC.a * 10.2 * alive(aK.z, aK.y, aK.w, uTime) * (abs(aK.x - 2.) < .5 ? 1. + uOn * .9 : aK.z == 9. ? 1. : 1. - uHush) + uCast * uOn * aB.w;
        vWp = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; if (vC.r + vC.g + vC.b < .0005) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D tCards; uniform float uOn, uSuit;
      varying vec3 vC; varying vec2 vUv; varying vec3 vB; varying vec3 vWp; varying float vT;
      float edge(vec2 p, float who){ vec4 c = ${v4(CELL.field)}; c.xz += who * ${CELL.fieldStep.toFixed(6)}; vec2 q = clamp(p / ${(REACH * 2).toFixed(2)} + .5, 0., 1.); return (.5 - texture2DLodEXT(tCards, mix(c.xy, c.zw, q), 0.).r) * ${DEEP.toFixed(2)}; }   // how far from the edge of a suit, below nought inside
      void main(){
        float D = length(cameraPosition - vWp), k = uFogD * D, a;
        if (vT < .5) { vec2 q = abs(vUv) - vB.xy; float d = length(max(q, 0.)) / abs(vB.z); a = max(0., 1. - d); a = a * a * a * .75 + spow(a, 12.) * .25; a *= .75 + .5 * uWet; if (vB.z < 0.) a *= smoothstep(-.02, .01, max(q.x, q.y)); }   // reach below nought: keep off the face, or the ink goes grey
        else if (vT < 1.5) { float d = length(vUv); a = max(0., 1. - d); a *= a; float dry = vn(vWp.xz * vec2(.55, .5)) * .6 + vn(vWp.xz * 2.3) * .4; a *= mix(1., .35 + 1.3 * smoothstep(.3, .75, dry), .4 + .6 * uWet); }
        else if (vT > 2.5) { // the light of a suit on its own board, in its own shape: each half with its own tubes, or all of it, filled, when it is called
          float d = edge(vUv, uOn > .5 ? uSuit : vB.x), out1 = max(d, 0.), round = smoothstep(${REACH.toFixed(2)}, .75, length(vUv));
          if (uOn > .5) { float cold = abs(abs(uSuit - 1.5) - 1.5) < .5 ? .45 : 1., foot = uSuit > 2.5 ? step(abs(vUv.x), .2) * step(vUv.y, .2) : step(vUv.y, -.6) * step(uSuit, .5); // white light spreads further than red, so it gets less
            a = d < 0. ? cold * (.3 + .6 * exp(d * 7.)) + 1.3 * exp(-(d + .13) * (d + .13) / .000256) * (1. - foot) : .8 * cold * exp(-out1 * 7.) * round; }
          else a = (exp(-abs(d) * 9.) + .22 * step(d, 0.)) * round * smoothstep(-.12, .12, vUv.x * vB.y);
        }
        else { float x = abs(vUv.x), y = vUv.y; float layer = .5 + .6 * vn(vec2(y * 11. - uTime * .03, 3. + x * .6)) + .7 * smoothstep(.5, .85, vn(vec2(y * 5. + 7., uTime * .02 + vUv.x * .35))); a = (exp(-x * x * 9.) * .7 + exp(-x * x * 3.) * .3) * (1. - x * x) * layer * spow(1. - y, 1.6) * (.22 + .78 * exp(-y * 3.4)); k *= .35; }
        gl_FragColor = vec4(vC * a * exp(-k * k * .8 - k * .2), 1.);
      }`,
  })));
}

// ---------------------------------------------------------------- putting them together
const V3 = THREE.Vector3, a1 = new V3(), a2 = new V3(), nn = new V3(), pv = new V3(), u8 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v)), root = (v) => Math.sqrt(Math.max(0, v));
class Kit {
  constructor(o = {}) { this.o = o; this.q = o.quality || 'high'; this.hi = this.q === 'high'; this.lo = this.q === 'low'; sheetFor(this.q); this.m = new THREE.Matrix4(); this.stack = []; this.s = { P: [], N: [], T: [], C: [], K: [], E: [], I: [], n: 0 }; this.h = { P: [], T: [], C: [], K: [], B: [], I: [], n: 0 }; this.pools = []; this.lamps = []; this.ground = o.ground ?? 0; }
  at(x, y, z, turn, fn, tilt = 0) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, turn, 0, 'YXZ')).setPosition(x, y, z)); fn(); this.m.copy(this.stack.pop()); }
  vert(p, n, u, v, c, gain, kind, seed, mode, par, e) { const s = this.s; pv.set(...p).applyMatrix4(this.m); s.P.push(pv.x, pv.y, pv.z); pv.set(...n).transformDirection(this.m); s.N.push(Math.round(pv.x * 127), Math.round(pv.y * 127), Math.round(pv.z * 127), 0); s.T.push(u, v); s.C.push(u8(root(c[0]) * 255), u8(root(c[1]) * 255), u8(root(c[2]) * 255), u8(gain * 25)); s.K.push(kind, u8(seed), mode, u8(par)); s.E.push(e ? u8(e[0]) : 0, e ? u8(e[1]) : 0, e ? u8(e[2] || 0) : 0, 255); return s.n++; }
  quad(p0, p1, p2, p3, c, o = {}) { // counter-clockwise from the front
    a1.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); a2.set(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]); nn.crossVectors(a1, a2).normalize(); const N = [nn.x, nn.y, nn.z], w = a1.length(), h = a2.length(), div = o.div || 0, nx = div ? Math.max(1, Math.min(16, Math.round(w / div))) : 1, ny = div ? Math.max(1, Math.min(24, Math.round(h / div))) : 1, st = this.s.n, uv = o.uv || [0, 0, 1, 1];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = i / nx, t = j / ny; this.vert([0, 1, 2].map((k) => (p0[k] * (1 - a) + p1[k] * a) * (1 - t) + (p3[k] * (1 - a) + p2[k] * a) * t), N, uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * t, c, o.gain ?? 1, o.kind || 0, o.seed || 0, o.mode || 0, o.par || 0, o.e); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = st + j * (nx + 1) + i, d = a + nx + 1; this.s.I.push(a, a + 1, d + 1, a, d + 1, d); }
  }
  panel(x, y, z, w, h, c, o = {}) { this.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], c, o); }
  box(x, y, z, w, h, d, c, o = {}) {
    const X = w / 2, Y = h / 2, Z = d / 2, s = o.skip || '', p = (a, b, e) => [x + a * X, y + b * Y, z + e * Z];
    if (!s.includes('f')) this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), c, o); if (!s.includes('b')) this.quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), c, o); if (!s.includes('r')) this.quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), c, o);
    if (!s.includes('l')) this.quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), c, o); if (!s.includes('t')) this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), c, o); if (!s.includes('d')) this.quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), c, o);
  }
  bar(a, b, t, c) { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-4) return; const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.divideScalar(L))).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); this.stack.push(this.m.clone()); this.m.multiply(m); this.box(0, 0, 0, t, L, t, c); this.m.copy(this.stack.pop()); }
  /** a glass tube along points [x, y, z]. suit: 1..4, whose it is; r in metres */
  tube(L, r, c, gain, o = {}) {
    const n = o.sides || (this.hi ? 6 : this.lo ? 3 : 5), st = this.s.n, t = new V3(), s = new V3(), q = new V3(), e = [o.suit || 0, r * 250, (o.glass ?? 0.5) * 255];
    for (let i = 0; i < L.length; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); q.set(0, 0, 1); if (Math.abs(t.z) > 0.9) q.set(1, 0, 0); s.crossVectors(t, q).normalize(); q.crossVectors(s, t); for (let j = 0; j < n; j++) { const g = (j / n) * Math.PI * 2, u = Math.cos(g), v = Math.sin(g), N = [s.x * u + q.x * v, s.y * u + q.y * v, s.z * u + q.z * v]; this.vert([L[i][0] + N[0] * r, L[i][1] + N[1] * r, L[i][2] + N[2] * r], N, 0, 0, c, gain, KIND.TUBE, o.seed || 0, o.mode || 0, o.par || 0, e); } }
    for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) { const a = st + i * n + j, b = st + i * n + ((j + 1) % n); this.s.I.push(a, a + n, b + n, a, b + n, b); }
  }
  airQuad(P, T, c, gain, type, B, o) { const h = this.h, i = h.n; P.forEach((p, k) => { pv.set(...p).applyMatrix4(this.m); h.P.push(pv.x, pv.y, pv.z); h.T.push(...T[k]); h.C.push(u8(root(c[0]) * 255), u8(root(c[1]) * 255), u8(root(c[2]) * 255), u8(gain * 25)); h.K.push(type, u8(o.seed || 0), o.mode || 0, u8(o.par || 0)); h.B.push(...B); }); h.I.push(i, i + 1, i + 2, i, i + 2, i + 3); h.n += 4; }
  halo(x, y, z, w, h, r, c, gain, o = {}) { const X = w / 2 + r, Y = h / 2 + r; this.airQuad([[x - X, y - Y, z], [x + X, y - Y, z], [x + X, y + Y, z], [x - X, y + Y, z]], [[-X, -Y], [X, -Y], [X, Y], [-X, Y]], c, gain, AIR.HALO, [w / 2, h / 2, o.clear ? -r : r, o.call || 0], o); }
  /** a suit's light on the board behind it. side 1 right half, -1 left. R = half its height */
  suitGlow(x, y, z, R, suit, side, c, gain, o = {}) { const X = R * REACH, q = REACH; this.airQuad([[x - X, y - X, z], [x + X, y - X, z], [x + X, y + X, z], [x - X, y + X, z]], [[-q, -q], [q, -q], [q, q], [-q, q]], c, gain, AIR.SUIT, [suit, side, 1, o.call || 0], o); }
  /** light lying on the ground in front of a sign: centre z, half width, half depth */
  spill(x, z, X, Z, c, gain, o = {}) { if (this.o.spill === false) return; const y = this.ground + 0.035; this.airQuad([[x - X, y, z + Z], [x + X, y, z + Z], [x + X, y, z - Z], [x - X, y, z - Z]], [[-1, -1], [1, -1], [1, 1], [-1, 1]], c, gain, AIR.SPILL, [X, Z, 1, o.call || 0], o); }
  /** a lamp the painted parts near it are lit by, handed on for the road as well */
  lamp(x, y, z, c, strength, w = 1, h = 1) { pv.set(x, y, z).applyMatrix4(this.m); const p = { x: pv.x, y: pv.y, z: pv.z, color: c.slice(), strength, radius: 2 + Math.sqrt(strength) * 2.2, w, h, mode: 0, seed: 0 }; this.pools.push(p); this.lamps.push(p); }
  /** a dark screen: slab, what is written on it goes in front with sheet(), and the card waiting behind both. x, y = centre */
  screen(x, y, z, w, h, d = 0.4) { this.box(x, y, z - d / 2 - 0.02, w + 0.24, h + 0.24, d, BLACK, { skip: 'f' }); this.quad([x - w / 2 - 0.12, y - h / 2 - 0.12, z - 0.02], [x + w / 2 + 0.12, y - h / 2 - 0.12, z - 0.02], [x + w / 2 + 0.12, y + h / 2 + 0.12, z - 0.02], [x - w / 2 - 0.12, y + h / 2 + 0.12, z - 0.02], BLACK, { kind: KIND.SLAB, gain: 0 }); this.cover(x, y, z, w, h); }
  cover(x, y, z, w, h) { this.panel(x, y, z + 0.02, w, h, COLD, { kind: KIND.CALL, uv: [-w / 2, -h / 2, w / 2, h / 2], e: [w * 5, h * 5] }); const a = w * h; this.halo(x, y, z + 0.1, w, h, 1 + Math.min(w, h) * 0.5, COLD, 0, { call: 0.2, clear: true }); const far = Math.max(4, y - this.ground); this.spill(x, z + far * 0.7 + 2, w * 0.6 + far * 0.7, far * 0.9 + 3, COLD, 0, { call: Math.min(0.34, (0.5 * a) / (a + far * far * 0.9)) }); }
  sheet(cell, x, y, z, w, h, c, gain, o = {}) { this.panel(x, y, z + 0.012, w, h, c, { kind: KIND.SHEET, uv: cell, gain, ...o }); }
  /** On a wall but turned towards the traffic: everything after this hangs off two pairs of arms, far enough out to clear the wall. hw = half its width */
  hang(hw, y, h, turn) { if (!turn) return; const c = Math.cos(turn), q = Math.sin(turn), off = hw * Math.abs(q) + 0.12; for (const v of [0.22, 0.78]) for (const u of [-0.55, 0.55]) { const x = u * hw * c, z = off - u * hw * q; this.box(x, y + h * v, z / 2, 0.14, 0.14, z, STEEL); if (!this.lo) this.box(x, y + h * v, 0.04, 0.4, 0.4, 0.08, STEEL); } this.m.makeRotationY(turn).setPosition(0, 0, off); }
  /** legs and base plates for something that stands on the pavement */
  feet(x, z, w, h, d = 0.9) { for (const s of [-1, 1]) { const q = x + s * w; this.box(q, h / 2, z, 0.1, h, 0.1, STEEL, { gain: 1 }); this.box(q, 0.03, z, 0.34, 0.06, d, STEEL); if (!this.lo) { this.bar([q, 0.06, z - d * 0.42], [q, Math.min(h, 1.1), z - 0.02], 0.05, STEEL); this.box(q, 0.13, z - d * 0.3, 0.42, 0.15, 0.26, [0.05, 0.047, 0.04]); } } }
  done(extra = {}) {
    const { s, h, lamps } = this, A = THREE.BufferAttribute, out = [];
    for (let i = 0; i < s.n; i++) { const kd = s.K[i * 4]; if (kd !== KIND.PAINT || !lamps.length) continue; const x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2], nx = s.N[i * 4] / 127, ny = s.N[i * 4 + 1] / 127, nz = s.N[i * 4 + 2] / 127; let r = 0, g = 0, b = 0;
      for (const l of lamps) { const X = l.x - x, Y = l.y - y, dx = Math.sign(X) * Math.max(0, Math.abs(X) - l.w / 2), dy = Math.sign(Y) * Math.max(0, Math.abs(Y) - l.h / 2), dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + 1e-4, f = Math.max(0, (nx * dx + ny * dy + nz * dz) / d) * 0.75 + 0.25, e = (l.strength * f) / (0.55 + d2 * 0.9); r += l.color[0] * e; g += l.color[1] * e; b += l.color[2] * e; }
      s.E[i * 4] = u8(root(r / 4) * 255); s.E[i * 4 + 1] = u8(root(g / 4) * 255); s.E[i * 4 + 2] = u8(root(b / 4) * 255); }
    const mesh = (P, n, I, rest, mat, kit) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new A(new Float32Array(P), 3)); for (const [k, a, T, size, norm] of rest) g.setAttribute(k, new A(new T(a), size, norm)); g.setIndex(new A(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.userData.kit = kit; out.push(m); return m; };
    if (s.n) mesh(s.P, s.n, s.I, [['normal', s.N, Int8Array, 4, true], ['uv', s.T, Float32Array, 2, false], ['aC', s.C, Uint8Array, 4, true], ['aK', s.K, Uint8Array, 4, false], ['aE', s.E, Uint8Array, 4, true]], solidMaterial(), 'cards');
    if (h.n) mesh(h.P, h.n, h.I, [['uv', h.T, Float32Array, 2, false], ['aC', h.C, Uint8Array, 4, true], ['aK', h.K, Uint8Array, 4, false], ['aB', h.B, Float32Array, 4, false]], airMaterial(), 'cardair').renderOrder = 6;
    const group = new THREE.Group(); let tris = 0; for (const m of out) { group.add(m); tris += m.geometry.index.count / 3; }
    return { group, pools: this.pools, stats: { draws: out.length, tris }, update(t) { takeover(t); }, dispose() { for (const m of out) m.geometry.dispose(); }, ...extra };
  }
}
// The sheet belongs to the materials: when a map throws those away, as world.js does, the picture goes as well
let lost = false, asked = 'low';
function sheetFor(q) { if (!cardUniforms.tCards.value) asked = q; else if (q === 'high' || asked === 'low') asked = q; cardUniforms.tCards.value = cardAtlas({ quality: asked }).tex; lost = false; }
function letGo() { if (cardUniforms.tCards.value) { cardAtlas({ quality: 'low' }).dispose(); cardUniforms.tCards.value = null; lost = true; } solid = air = null; }
const watched = (m) => { m.addEventListener('dispose', () => { if (!solid || m === solid || m === air) letGo(); }); return m; };
/** the two stuffs they are made of, with the picture sheet they need, for a mesh whose points were made elsewhere */
export const cardStuff = (q) => { sheetFor(q); return { cards: solidMaterial(), cardair: airMaterial() }; };
export function disposeCards() { const a = solid, b = air; letGo(); a?.dispose(); b?.dispose(); lost = false; }
const redSuit = (s) => s === 'heart' || s === 'diamond';

// ---------------------------------------------------------------- the parts
export function makeSuit({ suit = 'spade', size = 9, mount = 'wall', y, dead = 'right', plate = true, turn = 0, seed = SUITS.indexOf(suit) * 31 + 7, ...o } = {}) {
  const k = new Kit(o), R = size / 2, foot = mount === 'roof' ? 1.6 : 1.1, cy = (y ?? (mount === 'wall' ? 7 : 0)) + (mount === 'wall' ? R : foot + R * 1.12), hw = R * 1.12, hh = R * 1.16, zp = mount === 'wall' ? 0.35 : 0, col = redSuit(suit) ? RED : COLD, me = SUITS.indexOf(suit) + 1, badSide = dead === 'right' ? 1 : dead === 'left' ? -1 : 9, r = Math.max(0.028, size * 0.0105), z = zp + Math.max(0.24, r + 0.16), lk = redSuit(suit) ? 1.25 : 0.8;
  if (mount === 'wall') k.hang(hw, cy - hh, hh * 2, turn);
  if (plate) { k.box(0, cy, zp - 0.06, hw * 2, hh * 2, 0.24, [0.017, 0.018, 0.022], { div: k.lo ? 0 : Math.max(0.5, size / 11) }); if (!k.lo) for (const s of [-1, 1]) { k.box(s * hw, cy, zp, 0.09, hh * 2 + 0.09, 0.4, STEEL); k.box(0, cy + s * hh, zp, hw * 2, 0.09, 0.4, STEEL); } } else for (let i = 0; i < 5; i++) k.box(0, cy + (i / 2 - 1) * R * 0.86, zp, hw * 1.7, 0.07, 0.07, STEEL);
  const pt = (off) => ([a, b]) => [a * R, cy + b * R, z + off];
  for (const T of suitTubes(suit, { fine: k.hi ? 16 : k.lo ? 7 : 11 })) { const bad = T.side === badSide; k.tube(T.L.map(pt(0)), r * (T.w < 0.75 ? 0.75 : 1), T.red ? (redSuit(suit) ? COLD : RED) : T.white ? COLD : col, (T.w < 0.75 ? 1.7 : 2.7) * lk, { suit: me, mode: bad ? MODE.DYING : MODE.ON, seed }); if (k.hi) for (const e of [T.L[0], T.L[T.L.length - 1]]) k.tube([[e[0] * R, cy + e[1] * R, zp + 0.06], [e[0] * R, cy + e[1] * R, z]], r * 0.9, GLASS, 0, { suit: me, sides: 4 }); }
  // the other three are in there too, behind the glass. They only light when they are called
  SUITS.forEach((s, i) => { if (i + 1 !== me) for (const T of suitTubes(s, { fine: k.hi ? 10 : 6, outline: true })) k.tube(T.L.map(pt(-0.1 - i * 0.012)), r * 0.8, redSuit(s) ? RED : COLD, 3, { suit: i + 1, mode: MODE.SLEEP, glass: 0.07, sides: k.lo ? 3 : 4 }); });
  k.halo(0, cy, z - 0.06, 0, 0, R * 2.1, col, 0, { call: 0.22 });   // called, it lights the air round the board as well
  for (const s of [-1, 1]) { const bad = s === badSide; k.suitGlow(0, cy, z - 0.05, R, me - 1, s, col, 0.2 * lk, { mode: bad ? MODE.DYING : MODE.ON, seed, call: s > 0 ? 1 : 0 }); if (!bad) k.lamp(s * R * 0.45, cy, z + 0.6, col, R * R * 0.12, R * 0.7, R * 1.4); }
  const drop = Math.max(2.5, cy - R - k.ground); if (mount !== 'roof') k.spill(0, zp + drop * 0.6 + 2.5, R * 0.9 + drop * 0.5, drop * 0.7 + 3.4, col, Math.min(0.2, (0.9 * R * R) / (R * R + drop * drop * 4)) * lk, { call: 0.16 });
  if (mount === 'wall') for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) k.box(a * R, cy + b * R, 0.1, 0.16, 0.16, 0.3, STEEL);
  else { const n = k.lo ? 2 : 4, y0 = y ?? 0; for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * hw * 1.7; k.bar([x, y0, -0.1], [x, cy + hh * 0.7, -0.24], 0.13, STEEL); k.bar([x, y0, -R * 0.62 - 0.6], [x, cy + hh * 0.35, -0.24], 0.1, STEEL); if (i < n - 1 && !k.lo) { const x2 = ((i + 1) / (n - 1) - 0.5) * hw * 1.7; k.bar([x, y0 + 0.1, -0.12], [x2, y0 + foot, -0.12], 0.07, STEEL); k.bar([x2, y0 + 0.1, -0.12], [x, y0 + foot, -0.12], 0.07, STEEL); } } }
  if (!k.lo) { k.box(hw * 0.62, cy - hh - 0.02, zp + 0.05, 0.7, 0.34, 0.3, [0.05, 0.052, 0.055]); k.bar([hw * 0.62, cy - hh + 0.1, zp + 0.18], [hw * 0.4, cy - hh * 0.55, zp + 0.16], 0.035, [0.02, 0.02, 0.022]); }
  return k.done({ size: [hw * 2, hh * 2] });
}

function addCard(k, x, { suit = 'heart', rank = 4, w = 2.6, mount = 'stand', y, back = false, tired = false, turn = 0 }) {
  const cell = back ? CELL.card.back : CELL.card[`${suit}${rank}`] || CELL.card.spade1, night = back || (FACES.find(([s, n]) => s === suit && n === rank) || [])[2], h = w * 1.6, lift = y ?? (mount === 'wall' ? 4.5 : 0.34), d = mount === 'wall' ? 0.3 : 0.42, zc = mount === 'wall' ? d / 2 + 0.06 : 0, m = tired ? { mode: MODE.TIRED, seed: 11 } : {}, gain = night ? 1.5 : 0.98, tone = night ? (redSuit(suit) ? RED : COLD) : COLD, cy = lift + h / 2;
  k.at(x, 0, 0, turn, () => {
    k.box(0, cy, zc, w + 0.14, h + 0.14, d, BLACK, { skip: mount === 'wall' ? 'b' : 'fb' }); const face = (q, uv) => { k.sheet(uv, 0, cy, q, w, h, [1, 1, 1], gain, m); k.quad([-w / 2 - 0.07, lift - 0.07, q - 0.01], [w / 2 + 0.07, lift - 0.07, q - 0.01], [w / 2 + 0.07, lift + h + 0.07, q - 0.01], [-w / 2 - 0.07, lift + h + 0.07, q - 0.01], BLACK, { kind: KIND.SLAB, gain: 0 }); k.panel(0, cy, q + 0.02, w, h, COLD, { kind: KIND.CALL, uv: [-w / 2, -h / 2, w / 2, h / 2], e: [w * 5, h * 5] }); };
    face(zc + d / 2, cell); if (mount !== 'wall') k.at(0, 0, 0, Math.PI, () => face(zc + d / 2, CELL.card.back));
    k.halo(0, cy, zc + d / 2 + 0.05, w, h, w * 0.5, night ? COLD : tone, night ? 0.008 : 0.075, { ...m, call: 0.16, clear: true }); k.lamp(0, cy, zc + d / 2 + 0.5, tone, w * h * (night ? 0.06 : 0.22), w, h);
    if (mount !== 'wall') { k.box(0, lift / 2 - 0.02, 0, w * 0.86, lift, 0.7, [0.03, 0.031, 0.035]); k.box(0, 0.04, 0, w + 0.3, 0.08, 1.2, STEEL); }
    const f = Math.max(1.2, lift); k.spill(0, zc + d / 2 + h * 0.36 + f * 0.4, w * 0.85 + f * 0.4, h * 0.42 + f * 0.5, tone, night ? 0.035 : Math.min(0.2, 0.34 / f), { ...m, call: Math.min(0.3, 0.5 / f) });
  });
  return h;
}
export function makeCard(o = {}) { const k = new Kit(o), W = o.w || 2.6; if (o.mount === 'wall') { k.hang(W / 2, o.y ?? 4.5, W * 1.6, o.turn); o = { ...o, turn: 0 }; } const h = addCard(k, 0, o); return k.done({ size: [(o.w || 2.6), h] }); }
/** a row of light boxes. cards: [suit, rank] pairs, or 'back' */
export function makeCards({ cards = [['spade', 1], ['heart', 4], 'back', ['diamond', 7], ['club', 9]], w = 2.2, gap = 1.1, ...o } = {}) { const k = new Kit(o), n = cards.length; cards.forEach((c, i) => addCard(k, (i - (n - 1) / 2) * (w + gap), { w, ...o, ...(c === 'back' ? { back: true } : { suit: c[0], rank: c[1] }), tired: i === n - 2 })); return k.done(); }

export function makeArrow({ len = 5.4, dir = 1, y = 1.5, seed = 0, label = true, ...o } = {}) {
  const k = new Kit(o), H = len * 0.27, cy = y + H / 2, n = 5, head = H * 0.86, shaft = len - head - 0.3, step = shaft / n, r = Math.max(0.022, H * 0.024), X = (u) => dir * (u - len / 2), both = [0, Math.PI];
  k.box(0, cy, 0, len + 0.3, H + 0.34, 0.2, [0.016, 0.017, 0.02], { div: 0.4 }); for (const s of [-1, 1]) k.box(0, cy + s * (H / 2 + 0.17), 0, len + 0.36, 0.05, 0.3, STEEL);
  for (const f of both) k.at(0, 0, 0, f, () => {
    const g = f ? -1 : 1, P = (u, v) => [X(u) * g, cy + v * H, 0.2], t = H * 0.27, tv = 0.39;   // the far side points the same way down the street
    for (let i = 0; i < n; i++) { const a = 0.15 + i * step + step * 0.07, b = 0.15 + (i + 1) * step - step * 0.07, q = t * 0.42, m = { mode: MODE.CHASE, par: i, seed }; k.tube([P(a, -tv), P(b, -tv), P(b + q, 0), P(b, tv), P(a, tv), P(a + q, 0), P(a, -tv)], r, COLD, 2.2, m); k.tube([P(a + step * 0.2, -tv * 0.52), P(b - step * 0.16, -tv * 0.52), P(b + q - step * 0.2, 0), P(b - step * 0.16, tv * 0.52), P(a + step * 0.2, tv * 0.52)], r * 0.75, COLD, 1.3, m); k.halo(X((a + b) / 2) * g, cy, 0.18, step * 0.5, t * 1.3, H * 0.55, COLD, 0.07, m); }
    const m = { mode: MODE.CHASE, par: n, seed }, a = 0.15 + shaft + step * 0.12, b = len - 0.12; k.tube([P(a, -0.46), P(b, 0), P(a, 0.46), P(a + head * 0.1, 0), P(a, -0.46)], r * 1.2, RED, 3.2, m); k.tube([P(a + head * 0.2, -0.25), P(b - head * 0.32, 0), P(a + head * 0.2, 0.25)], r, RED, 2.4, m); k.halo(X(a + head * 0.4) * g, cy, 0.18, head * 0.4, H * 0.4, H * 0.8, RED, 0.12, m);
    k.lamp(X(len * 0.4) * g, cy, 0.6, COLD, H * 0.5, len * 0.6, H * 0.4);
    if (label) k.sheet(CELL.label(LABELS.towards), 0, cy - H / 2 - 0.36, 0.09, 2.3, 0.246, [1, 1, 1], 1, { mode: MODE.ON }), k.box(0, cy - H / 2 - 0.36, 0, 1.5, 0.34, 0.15, BLACK, { skip: 'fb' }), k.panel(0, cy - H / 2 - 0.36, 0.075, 1.5, 0.34, BLACK, {});
  });
  k.feet(0, 0, len * 0.36, y, 1.1); k.spill(X(len * 0.42), 0.9, len * 0.7, 3.2, COLD, 0.1, { mode: MODE.CHASE, par: 2, seed }); k.spill(X(len * 0.95), 0.9, len * 0.42, 2.9, RED, 0.17, { mode: MODE.CHASE, par: n, seed });
  if (!k.lo) { const e = X(-0.5); k.box(e, 0.3, -0.5, 0.75, 0.5, 0.5, [0.05, 0.05, 0.05]); for (const s of [-1, 1]) k.box(e + s * 0.3, 0.6, -0.5, 0.05, 0.16, 0.5, STEEL); k.bar([e, 0.5, -0.4], [X(len * 0.14), y, -0.05], 0.03, [0.01, 0.01, 0.01]); k.panel(e, 0.36, -0.245, 0.06, 0.06, RED, { kind: KIND.LIGHT, gain: 1.5 }); }
  return k.done();
}

export function makeCountdown({ w = 8, h = 19, y = 22, mount = 'wall', turn = 0, ...o } = {}) {
  const k = new Kit(o), z = mount === 'wall' ? 0.6 : 0.3, cy = y + h / 2, top = h * 0.085, rowH = (h - top * 2) / 3, fw = Math.min(w * 0.4, rowH * 0.53), fh = Math.min(rowH * 0.86, fw * 1.65); if (mount === 'wall') k.hang(w / 2 + 0.12, y, h, turn); k.screen(0, cy, z, w, h, 0.55);
  for (let i = 0; i < 6; i++) { const r = (i / 2) | 0; k.sheet(CELL.figure, (i % 2 ? 1 : -1) * fw * 0.54, y + h - top - rowH * (r + 0.5), z, fw, fh, r === 2 ? RED : COLD, r === 2 ? 2.4 : 1.25, { mode: MODE.FIGURE, par: i }); }
  for (const r of [1, 2]) k.panel(0, y + h - top - rowH * r, z + 0.012, fw * 2.06, 0.05, COLD, { kind: KIND.LIGHT, gain: 0.3 });
  const lw = w * 0.86; k.sheet(CELL.label(LABELS.morning), 0, y + h - top * 0.56, z, lw, lw * 0.107, [1, 1, 1], 1.2); k.panel(0, y + top * 0.55, z + 0.012, w * 0.86, 0.09, RED, { kind: KIND.LIGHT, gain: 1.6 });
  k.halo(0, y + h - top - rowH * 2.5, z + 0.05, fw * 1.8, fh * 0.8, w * 0.35, RED, 0.05); k.halo(0, y + h - top - rowH, z + 0.05, fw * 1.8, rowH * 1.6, w * 0.3, COLD, 0.022);
  const f = Math.max(4, y - k.ground); k.spill(0, z + 6 + f * 0.15, w * 0.8, 7 + f * 0.1, RED, 0.045); if (!k.lo) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(s * w * 0.4, y + h * (0.12 + i * 0.25), z / 2 - 0.25, 0.2, 0.2, z, STEEL);
  return k.done();
}

export function makeRules({ w = 6, y, mount = 'wall', turn = 0, seed = 0, ...o } = {}) {
  const k = new Kit(o), h = w * 0.5, stand = mount === 'stand', y0 = y ?? (stand ? 1.5 : 5), z = stand ? 0.12 : 0.36; if (!stand) k.hang(w / 2 + 0.12, y0, h, turn); k.screen(0, y0 + h / 2, z, w, h, stand ? 0.2 : 0.34); k.sheet(CELL.rule, 0, y0 + h / 2, z, w * 0.96, w * 0.48, [0.92, 0.96, 1], 1.35, { mode: MODE.RULE, seed });
  if (stand) k.feet(0, -0.08, w * 0.36, y0, 1.2); else if (!k.lo) for (const s of [-1, 1]) k.box(s * w * 0.32, y0 + h + 0.18, 0.2, 0.12, 0.16, 0.4, STEEL);
  k.halo(0, y0 + h / 2, z + 0.03, w * 0.7, h * 0.5, w * 0.16, COLD, 0.016); k.spill(0, z + 2.6 + y0 * 0.4, w * 0.62, 2.2 + y0 * 0.3, COLD, Math.min(0.05, 0.16 / y0)); return k.done();
}
export function makePlayers({ w = 5, y, mount = 'wall', turn = 0, ...o } = {}) {
  const k = new Kit(o), h = w * 0.72, stand = mount === 'stand', y0 = y ?? (stand ? 1.4 : 6), z = stand ? 0.12 : 0.36, fw = w * 0.25, fh = fw * 1.65, cy = y0 + h * 0.5; if (!stand) k.hang(w / 2 + 0.12, y0, h, turn); k.screen(0, y0 + h / 2, z, w, h, stand ? 0.2 : 0.34);
  for (let i = 0; i < 3; i++) k.sheet(CELL.figure, (i - 1) * fw * 1.12, cy - h * 0.01, z, fw, fh, COLD, 1.6, { mode: MODE.FIGURE, par: 6 + i }); const lw = w * 0.86, lh = lw * 0.107; k.sheet(CELL.label(LABELS.drivers), 0, y0 + h * 0.89, z, lw, lh, [1, 1, 1], 1.2); k.sheet(CELL.label(LABELS.driving), 0, y0 + h * 0.11, z, lw, lh, [1, 1, 1], 1.0); k.panel(0, y0 + h * 0.2, z + 0.012, lw, 0.03, RED, { kind: KIND.LIGHT, gain: 1.6 });
  if (stand) k.feet(0, -0.08, w * 0.36, y0, 1.2); k.halo(0, cy, z + 0.03, w * 0.6, h * 0.4, w * 0.18, COLD, 0.03); k.spill(0, z + 2.4 + y0 * 0.4, w * 0.6, 2.2 + y0 * 0.3, COLD, Math.min(0.06, 0.2 / y0)); return k.done();
}

export function makeBeam({ h = 230, r = 1.3, y = 0, ...o } = {}) {
  const k = new Kit(o); for (const [a, b, g] of [[r * 1.5, r * 8, 0.24], [r * 4, r * 17, 0.09]]) k.airQuad([[0, y + 1.2, 0], [0, y + 1.2, 0], [0, y + h, 0], [0, y + h, 0]], [[-1, 0], [1, 0], [1, 1], [-1, 1]], RED, g, AIR.BEAM, [a, b, 1, 0], {});
  // the lamp it comes out of: a drum on a frame, red glass on top
  k.box(0, y + 0.15, 0, r * 3.4, 0.3, r * 3.4, STEEL); const n = k.lo ? 8 : 16, R = r * 1.25; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, p = (q, s, v) => [Math.sin(q) * s, y + v, Math.cos(q) * s]; k.quad(p(a, R, 0.3), p(b, R, 0.3), p(b, R, 1.25), p(a, R, 1.25), [0.05, 0.052, 0.058]); k.quad(p(a, R * 0.86, 1.2), p(b, R * 0.86, 1.2), [0, y + 1.2, 0], [0, y + 1.2, 0], RED, { kind: KIND.LIGHT, gain: 5 }); if (!k.lo && i % 4 === 0) k.bar(p(a, r * 2.1, 0.3), p(a, R, 1.1), 0.09, STEEL); }
  for (const t of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) k.at(0, y + 1.4, 0, t, () => k.halo(0, 0, 0, 0.5, 0.5, r * 5, RED, 0.12)); k.lamp(0, y + 2, 0, RED, 6, r, r); const m = k.done(); m.group.traverse((q) => { if (q.isMesh) q.frustumCulled = true; }); return m;
}

/** Garage shutters. The front of the row is at z = depth, the backs at 0, so it stands against a wall or by itself */
export function makeShutters({ count: n = 4, w = 3.05, h = 2.7, open = (n * 0.6) | 0, label = true, depth = 1.05, seed = 0, ...o } = {}) {
  const k = new Kit(o), pier = 0.42, P = w + pier, W = n * P + pier, zf = depth, head = 0.62, X0 = (i) => (i - (n - 1) / 2) * P, WALL = [0.026, 0.027, 0.031], SLAT = [0.052, 0.055, 0.063], r = 0.028, lift = 1.24;
  k.box(0, 0.05, zf / 2 + 0.1, W, 0.1, zf + 0.5, [0.03, 0.031, 0.035], { div: k.lo ? 0 : 1 }); k.box(0, h + head / 2 + 0.1, zf / 2, W, head, zf + 0.1, WALL, { div: k.lo ? 0 : 0.9 }); k.box(0, h + head + 0.13, zf / 2, W + 0.12, 0.07, zf + 0.24, STEEL);
  k.quad([W / 2, 0, 0.01], [-W / 2, 0, 0.01], [-W / 2, h + head, 0.01], [W / 2, h + head, 0.01], BLACK); for (let i = 0; i <= n; i++) k.box(X0(i) - P / 2, h / 2 + 0.1, zf / 2, pier, h, zf + 0.06, WALL, { div: k.lo ? 0 : 0.7 });
  for (let i = 0; i < n; i++) k.at(X0(i), 0.1, 0, 0, () => {
    const up = i === open, c = up ? RED : COLD, m = { mode: up ? MODE.ON : MODE.DOOR, par: i, seed }, y0 = up ? lift : 0, X = w / 2 - 0.05, z = zf + 0.05, F = [[-X, 0.03, z], [-X, h - 0.05, z], [X, h - 0.05, z], [X, 0.03, z]];
    for (let q = 0; q < 3; q++) k.tube([F[q], F[q + 1]], r, c, up ? 3 : 1.9, m); for (const s of [-1, 1]) k.lamp(s * X, h * 0.55, z + 0.12, c, 0.5, 0.05, h); k.lamp(0, h - 0.05, z + 0.12, c, 0.4, w, 0.05);
    // the slats: each a shallow roof shape, so every one of them catches the tube above it
    const step = k.hi ? 0.15 : k.lo ? h : 0.3, zs = zf - 0.12, div = k.lo ? 0 : 0.8; for (let y = y0; y < h - 0.02; y += step) { const t = Math.min(h, y + step), a = (y + t) / 2; if (k.lo) k.quad([-w / 2, y, zs], [w / 2, y, zs], [w / 2, t, zs], [-w / 2, t, zs], SLAT); else { k.quad([-w / 2, y, zs - 0.03], [w / 2, y, zs - 0.03], [w / 2, a, zs], [-w / 2, a, zs], SLAT, { div }); k.quad([-w / 2, a, zs], [w / 2, a, zs], [w / 2, t, zs - 0.03], [-w / 2, t, zs - 0.03], SLAT, { div }); } }
    k.box(0, y0 + 0.04, zs, w - 0.04, 0.09, 0.09, STEEL); k.box(w * 0.18, y0 + 0.05, zs + 0.06, 0.3, 0.05, 0.05, [0.3, 0.3, 0.32]);
    if (up) { // it is idling. It does not come out
      k.panel(0, lift / 2, 0.05, w, lift, RED, { kind: KIND.LIGHT, gain: 0.55 }); const D = [0.004, 0.004, 0.005], zc = 0.42, dark = { kind: KIND.LIGHT, gain: 1 };
      k.quad([-0.94, 0.16, zc], [0.94, 0.16, zc], [0.98, 0.5, zc], [-0.98, 0.5, zc], D, dark); k.quad([-0.98, 0.5, zc], [0.98, 0.5, zc], [0.86, 0.68, zc - 0.05], [-0.86, 0.68, zc - 0.05], D, dark); k.quad([-0.72, 0.67, zc - 0.1], [0.72, 0.67, zc - 0.1], [0.5, 1.06, zc - 0.2], [-0.5, 1.06, zc - 0.2], D, dark); for (const s of [-1, 1]) { k.panel(s * 0.78, 0.13, zc - 0.02, 0.24, 0.26, D, dark); k.panel(s * 0.68, 0.52, zc + 0.012, 0.36, 0.05, COLD, { ...dark, gain: 6, mode: MODE.AWAKE }); k.halo(s * 0.68, 0.52, zc + 0.04, 0.3, 0.02, 0.42, COLD, 0.2, { mode: MODE.AWAKE }); }
      k.spill(0, zf + 2.3, w * 0.62, 3.6, RED, 0.34, m); k.spill(0, zf + 3.4, 1.5, 3.8, COLD, 0.07, { mode: MODE.AWAKE }); k.halo(0, lift / 2, zf + 0.06, w * 0.7, lift * 0.5, 0.9, RED, 0.05, m); k.lamp(0, lift * 0.5, zf + 0.2, RED, 1.6, w, lift);
      if (label) { k.panel(0, h + head / 2, zf + 0.07, 2.76, 0.42, BLACK); k.sheet(CELL.label(LABELS.shutter), 0, h + head / 2, zf + 0.07, 2.6, 0.278, [1.6, 1.6, 1.6], 1.5); } for (const s of [-1, 1]) { k.box(s * (w / 2 - 0.02), h + head / 2, zf + 0.12, 0.13, 0.2, 0.13, RED, { kind: KIND.LIGHT, gain: 2.2, mode: MODE.TIRED, seed: 5 }); k.halo(s * (w / 2 - 0.02), h + head / 2, zf + 0.2, 0.05, 0.1, 0.5, RED, 0.12, { mode: MODE.TIRED, seed: 5 }); }
    } else { k.halo(0, h - 0.05, zf + 0.06, w * 0.96, 0.02, 0.5, c, 0.07, m); for (const s of [-1, 1]) k.halo(s * X, h * 0.45, zf + 0.06, 0.02, h * 0.8, 0.42, c, 0.05, m); k.spill(0, zf + 1.2, P * 0.52, 1.7, c, 0.075, m); }
  });
  return k.done({ size: [W, h + head + 0.2] });
}
/** the old name, for a wall already measured in doors: the same length of it, as shutters */
export const makeDoors = ({ count = 7, ajar, red, gap, ...o } = {}) => makeShutters({ ...o, count: Math.max(2, Math.round((count * 2.14 - 0.42) / 3.47)) });

export function makeCover({ w = 8, h = 4.5, x = 0, y = 10, z = 0.05, ...o } = {}) { const k = new Kit(o); k.cover(x, y, z, w, h); return k.done(); }
export function makeFlood({ w = 70, d = 70, gain = 0.3, ...o } = {}) { const k = new Kit(o); k.spill(0, 0, w / 2, d / 2, COLD, 0, { call: gain }); return k.done(); }
