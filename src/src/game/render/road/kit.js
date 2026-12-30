// What the cars on the road are fitted with: number plates, door mirrors, wipers, wheels. The bodies are cut from the same kind of skin as the police cars (cops/frame.js).
// Their paint slots have a few words of their own (dressed in road/index.js): LINE = the ground of the plate, BLUE = its figures, CALIPER = amber glass, RED = red glass that is not lit, DRL = clear glass.
import { spokes, steel } from '../cops/kit.js';
import { tag } from '../marques/tools.js';

/** a plate of the size they have here, with figures nobody owns. back = 1 behind, -1 in front */
export function number(k, { y, z, back = 1, text = '43-18' }) { const { m, TRIM, LINE, BLUE, mid } = k; m.box(0, y, z, 0.35, 0.185, 0.01, TRIM); tag({ m, hi: mid, RIM: LINE, RUBBER: BLUE }, [0, y, z + back * 0.006], back, text, 0.33, 0.165, 0.011); }
/** a round lamp in its own bowl, looking along d */
export function eye(k, [x, y], r, slot, { d = [0.12, 0, -1], out = 0.012, ring = k.METAL } = {}) { const z = (d[2] < 0 ? k.noseZ : k.tailZ)(x, y) - Math.sign(d[2]) * -out; k.m.mirrorX(() => { k.turn([x, y, z], d, [[r, 0], [r * 0.55, 0.006], [0, 0.009]], slot, 14); if (k.mid && ring !== null) k.turn([x, y, z], d, [[r * 1.22, -0.004], [r, 0.004]], ring, 14); }); }
/** two arms at the foot of the screen */
export function wipers(k, list) { if (k.mid) for (const p of list) k.line(p, 'top', 0.008, k.RUBBER, 0.012); }

export const ROAD_WHEELS = {
  roadFine: spokes({ F: 0.655, n: 16, w0: 0.013, w1: 0.017, dish: 0.018, cap: 0.045, capSlot: 'RIM', lip: 0.012 }), // the taxi: a cover with sixteen fine spokes
  roadSteel: steel({ F: 0.6 }), // vans: pressed steel and a small cap
  roadStar: spokes({ F: 0.665, n: 5, w0: 0.036, w1: 0.05, dish: 0.026, cap: 0.05, capSlot: 'RIM' }), // the hybrid: five broad ones
  roadTen: spokes({ F: 0.7, n: 10, twin: 0.4, w0: 0.012, w1: 0.012, dish: 0.03 }), // the saloon: ten fine pairs
};
