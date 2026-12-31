// ROUND THE TOWER: for 650 metres the road lies round the great shaft, which stands square beside you, where no lens that looks along the road can see it. So the lens turns towards it while you are there: its foot and the road round it stay in the picture, you ride in the outer half,
// and the bend you ride into lies in the middle. It hangs on the place alone, so it is as calm as the road.
import { SCENE, wrap } from '../../track/circuit.js';

/** turn: radians at most, towards the tower · stand: how much of that the lens itself goes round you, the rest it only looks · fov: degrees more · in, out: metres past the beginning of the bank, and before its end, over which it comes and goes · tall: how much of it for a picture that is higher than wide */
export const AROUND = { turn: 0.7, stand: 0.5, fov: 8, in: [-40, 110], out: [110, 0], tall: 0.35 };
const soft = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * u * (u * (u * 6 - 15) + 10); };
/** how far the lens is turned at d, radians, + to the right */
export function aroundTower(d, aspect = 1.7) { if (!SCENE?.bank) return 0; const [a, b, high] = SCENE.bank, s = wrap(d); if (s < a + AROUND.in[0] || s > b) return 0; return -high * AROUND.turn * soft(a + AROUND.in[0], a + AROUND.in[1], s) * (1 - soft(b - AROUND.out[0], b - AROUND.out[1], s)) * (aspect > 1 ? 1 : AROUND.tall); }
