// THE COLOUR SCRIPT of the world of light: which air lies where, and who says so every picture. What the shaders do with it is in ../light-air.js.
//   createLightAir(ctx)   a part of light-view.js: enter, step, leave, and room() for the lobby
// low, top, zenith are what the finished picture shows at the horizon, 25 degrees up and overhead, 0..255 as a picker reads them. The haze is always lighter than what stands in it: that is what parts near from far.
// thin = how thick the haze is for each metre (uFogD): at .0006 a house 300 m off has lost a tenth of itself, one at 1000 m less than half, and one at 2500 m still stands there as an outline.
import { Color } from 'three';
import { main, mapId, map, sample } from '../../track/circuit.js';
import { GAS_U, seen } from '../light-air.js';
import { PLATE, SPIRE } from './plan.js';

const COOL = { low: [24, 56, 68], top: [9, 24, 32], zenith: [5, 14, 20], thin: 0.0006, black: [4, 10, 14] }, EMBER = { low: [62, 20, 14], top: [32, 12, 12], zenith: [15, 9, 13], thin: 0.001, black: [9, 7, 9] };
export const AIRS = {
  axis: COOL, ring: COOL, floor: COOL, room: COOL,
  bridge: { ...COOL, low: [25, 57, 70], top: [9, 25, 33], zenith: [4, 12, 17], under: 0.008 },
  gate: { ...EMBER, low: [52, 22, 17], top: [22, 11, 12], zenith: [11, 8, 12] }, /* its fire is the colour here, the air keeps back */ red: { ...EMBER, low: [80, 28, 20], top: [56, 22, 18], thin: 0.0022 },
  hall: { low: [14, 50, 42], top: [6, 22, 22], zenith: [5, 14, 18], thin: 0.0012, black: [4, 11, 11] },
  old: { low: [28, 64, 82], top: [15, 39, 52], zenith: [9, 24, 33], thin: 0.0007, black: [4, 10, 15] },
  tokyo: { low: [26, 48, 60], top: [10, 20, 30], zenith: [5, 12, 18], thin: 0.0008, black: [5, 9, 13] },
};
/** the tower's own light in the air round it, how strong. And the lamps that are seen from afar, wherever you are: where along the lap, metres over the road (or its height), how wide, colour, how strong */
const ROUND = 0.045, LAMPS = [{ at: (m) => m.gate.s0 + 4, up: 12, wide: 45, c: '#ff6a24', k: 0.28 }, { at: (m) => m.hall2.s0, up: 14, wide: 90, c: '#58e0aa', k: 0.05 }, { at: (m) => m.gap.s0, y: -40, wide: 60, c: '#8fd4e6', k: 0.09 } /* far down under the bridge */];
/** metres of road from the air of one place into that of the next, and how much of anything the haze takes at the most */
export const OVER = 200, MOST = 0.88;

export function createLightAir({ U }) {
  const now = { low: new Color(), top: new Color(), zenith: new Color(), thin: 0, under: 0, black: new Color(), lead: new Color('#bfe6ff') }, at = {}, to = new Color(), was = { low: new Color(), top: new Color(), thin: 0 }; let set = false, jump = true, of = '';
  /** the leader, whose light the tower wears (field/index.js tells the tower the same) */
  const front = (S) => { const L = S.light; let who = L.me, d = S.d; S.rivals.forEach((r, i) => { if (r.d > d && L.others[i]) { d = r.d; who = L.others[i]; } }); return who.line; };
  const lamps = () => { const id = mapId + set; if (of === id) return; of = id; const f = mapId === 'field' && set; LAMPS.forEach((l, i) => { const p = GAS_U.uGasP.value[i], c = GAS_U.uGasPc.value[i]; if (!f) { p.set(0, -1e4, 0, 1); c.setRGB(0, 0, 0); return; } sample(main, l.at(map.at), at); p.set(at.x, l.y ?? at.y + l.up, at.z, l.wide); c.set(l.c).multiplyScalar(l.k); }); GAS_U.uGasT.value.set(SPIRE.x, SPIRE.z, SPIRE.top, PLATE); if (!f) GAS_U.uGasTc.value.setRGB(0, 0, 0); };
  const off = () => { if (!set) return; set = false; GAS_U.uGas.value.x = 0; GAS_U.uAirZ.value.w = 0; GAS_U.uAirMost.value = 0; if (U.uFog.value.equals(now.low)) { U.uFog.value.copy(was.low); U.uFogTop.value.copy(was.top); U.uFogD.value = was.thin; } }; // only if nobody has set another hour since
  function lies(id, k) {
    if (!set) { was.low.copy(U.uFog.value); was.top.copy(U.uFogTop.value); was.thin = U.uFogD.value; set = true; k = 1; }
    const a = AIRS[id] || COOL; for (const n of ['low', 'top', 'zenith', 'black']) now[n].lerp(seen(a[n], to), k); now.thin += (a.thin - now.thin) * k; now.under += ((a.under || 0) - now.under) * k;
    U.uFog.value.copy(now.low); U.uFogTop.value.copy(now.top); U.uFogD.value = now.thin; const z = now.zenith; GAS_U.uAirZ.value.set(z.r, z.g, z.b, 1); GAS_U.uAirMost.value = 1 - MOST; GAS_U.uGas.value.set(1, -52, 8, now.under); GAS_U.uGasB.value.copy(now.black); GAS_U.uGasF.value.copy(now.low);
  }
  return {
    enter() { jump = true; },
    step(S, dt) { const s = ((S.d % main.L) + main.L) % main.L, id = mapId === 'field' ? main.D[Math.min(main.n, Math.round(s / main.ds))] : 'tokyo'; if (mapId === 'field') { const far = Math.min(1, Math.max(0, (Math.abs(s - map.at.gate.s0 - 4) - 150) / 450)); GAS_U.uGasPc.value[0].set(LAMPS[0].c).multiplyScalar(LAMPS[0].k * (0.18 + 0.82 * far * far * (3 - 2 * far))); /* the light of the wall of fire is a sign from afar; before the wall itself it would lie over everything */ now.lead.lerp(to.set(front(S)), jump ? 1 : 1 - Math.exp(-dt * 3)); GAS_U.uGasTc.value.copy(now.lead).multiplyScalar(ROUND); } lies(id, jump ? 1 : 1 - Math.exp((-Math.abs(S.B.V) * dt * 3) / OVER)); jump = false; lamps(); },
    leave: off, dispose: off,
    /** the lobby */
    room() { lies('room', 1); of = ''; for (const c of [GAS_U.uGasTc.value, ...GAS_U.uGasPc.value]) c.setRGB(0, 0, 0); },
  };
}
