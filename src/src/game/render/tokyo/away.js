// THE STREETS, LAID IN THE WORKSHOP (../shop.worker.js): the landmarks first, because the houses stand round them and the dice are the same, then
// the streets. Nothing is drawn here: whoever asks for a canvas gets one that swallows everything. The page puts it up (stage.js).
import { mapId, useMap, openLinks, inWater } from '../../track/circuit.js';
import { structBatch, facadeBatch, signBatch, finish } from '../batch.js';
import { cityKit } from '../kit.js';
import { kitUniforms } from './kit/signbase.js';
import { buildMarks } from './marks.js';
import { buildStreets } from './streets.js';
import { plan } from './plan.js';
import { crateStreets, scribe, seal, stuffs } from './stage.js';

const nothing = () => {}, paper = () => ({ width: 0, height: 0, getContext: () => ink }), slope = { addColorStop: nothing };
const has = { measureText: (s) => ({ width: s.length * 50 }), createLinearGradient: () => slope, createRadialGradient: () => slope, createPattern: () => null, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) };
const ink = new Proxy(has, { get: (o, k) => o[k] ?? nothing, set: () => true });

export function layStreets(phone, q, calm) {
  const own = typeof document === 'undefined'; if (own) globalThis.document = { createElement: paper, nobody: true };
  try {
    if (mapId !== 'tokyo') useMap('tokyo'); openLinks(true); kitUniforms.uCalm.value = calm;
    const S = structBatch(), F = facadeBatch(), G = signBatch(), kit = cityKit(S, F, G, { detail: 1, seed: 1964 }), put = (o) => o, sky = [], hang = (p) => p, air = { add: nothing }; hang.watch = nothing;
    const ctx = { S, F, G, L: structBatch(), atlas: { uv: new Proxy({}, { get: () => [0, 0, 1, 1] }), names: 1, boards: 1 }, add: put, addStatic: put, addBatch: nothing, detail: 1, lite: false, phone, ticks: [], before: [], air, glints: [], q, inWater, done: {}, away: true, trees: [], plan: plan(), hang, mirrored: put, ...kit };
    finish(buildMarks(ctx)); const was = seal(ctx), marks = [S, F, G].map((b) => b.mark()), lights = kit.lights.length; air.add = (...a) => { sky.push(a); };
    const log = [], H = (ctx.scribe = scribe(log)), it = finish(buildStreets(ctx)), names = new Map(Object.entries(finish(stuffs(q))).map(([k, m]) => [m, k])); buildStreets.stats = null;
    const [s, f, g] = [S, F, G].map((b, i) => b.since(marks[i])); if (g.length) throw new Error('the streets have no signs of the city sheet');
    return { was, S: s, F: f, G: g, lights: kit.lights.slice(lights), air: sky, ...crateStreets(it, log, H, names) };
  } finally { if (own) delete globalThis.document; }
}
