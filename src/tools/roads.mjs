// The road under the game never changes, so what takes long to find out about it is found out once, here, when the site is built: how long the free straights
// of every road must be for it to close, and the racing line of every map. circuit.js reads it as a constant, and test/roads.test.mjs holds it to the real sums.
import { found } from '../src/game/track/build.js';
const NAMES = { tokyo: 'tokyo', kite: 'kitebay', suzuka: 'suzuka', pass: 'pass', field: 'field' };
export async function roads() {
  const out = {};
  for (const [id, file] of Object.entries(NAMES)) { const { lens, line } = found((await import(`../src/game/track/${file}.js`)).default); out[id] = { lens, line: Buffer.from(line.buffer).toString('base64') }; }
  return out;
}
