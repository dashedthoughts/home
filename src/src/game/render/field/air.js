// THE COLOUR SCRIPT of the world of light: which air lies where, and who says so every picture. What the shaders do with it is in ../light-air.js.
//   createLightAir(ctx)   a part of light-view.js: enter, step, leave, and room() for the lobby
// low, top, zenith are what the finished picture shows at the horizon, 25 degrees up and overhead, 0..255 as a picker reads them. The haze is always lighter than what stands in it: that is what parts near from far.
// thin = how thick the haze is for each metre (uFogD): at .0006 a house 300 m off has lost a tenth of itself, one at 1000 m less than half, and one at 2500 m still stands there as an outline.
import { Color } from 'three';
import { main, mapId, sample } from '../../track/circuit.js';
import { GAS_U, seen } from '../light-air.js';

const COOL = { low: [24, 56, 68], top: [9, 24, 32], zenith: [5, 14, 20], thin: 0.0006 }, EMBER = { low: [62, 20, 14], top: [24, 9, 10], zenith: [12, 8, 12], thin: 0.001 };
export const AIRS = {
  axis: COOL, ring: COOL, floor: COOL, room: COOL,
  bridge: { ...COOL, low: [18, 44, 56], top: [5, 15, 22] },
  gate: EMBER, red: EMBER,
  hall: { low: [14, 50, 42], top: [6, 22, 22], zenith: [5, 14, 18], thin: 0.0012 },
  old: { low: [20, 50, 70], top: [8, 20, 33], zenith: [5, 13, 22], thin: 0.0006 },
  tokyo: { low: [26, 48, 60], top: [10, 20, 30], zenith: [5, 12, 18], thin: 0.0008 },
};
/** metres of road from the air of one place into that of the next, and how much of anything the haze takes at the most */
export const OVER = 200, MOST = 0.88;

export function createLightAir({ U }) {
  const now = { low: new Color(), top: new Color(), zenith: new Color(), thin: 0 }, to = new Color(), was = { low: new Color(), top: new Color(), thin: 0 }; let set = false, jump = true;
  const off = () => { if (!set) return; set = false; GAS_U.uGas.value.x = 0; GAS_U.uAirZ.value.w = 0; GAS_U.uAirMost.value = 0; if (U.uFog.value.equals(now.low)) { U.uFog.value.copy(was.low); U.uFogTop.value.copy(was.top); U.uFogD.value = was.thin; } }; // only if nobody has set another hour since
  function lies(id, k) {
    if (!set) { was.low.copy(U.uFog.value); was.top.copy(U.uFogTop.value); was.thin = U.uFogD.value; set = true; k = 1; }
    const a = AIRS[id] || COOL; for (const n of ['low', 'top', 'zenith']) now[n].lerp(seen(a[n], to), k); now.thin += (a.thin - now.thin) * k;
    U.uFog.value.copy(now.low); U.uFogTop.value.copy(now.top); U.uFogD.value = now.thin; const z = now.zenith; GAS_U.uAirZ.value.set(z.r, z.g, z.b, 1); GAS_U.uAirMost.value = 1 - MOST;
  }
  return {
    enter() { jump = true; },
    step(S, dt) { const s = ((S.d % main.L) + main.L) % main.L, id = mapId === 'field' ? main.D[Math.min(main.n, Math.round(s / main.ds))] : 'tokyo'; lies(id, jump ? 1 : 1 - Math.exp((-Math.abs(S.B.V) * dt * 3) / OVER)); jump = false; },
    leave: off, dispose: off,
    /** the lobby */
    room() { lies('room', 1); },
  };
}
