// REDLINE free drive: the few things worth finishing, how far along they are, and the paint each one pays. Pure; the page keeps the records.
// M = what a diary remembers (Roam.jsx) · files = the numbers of the case files ever opened, on any map · a goal with a `lock` pays the paint of that name in LIVERIES.
import { MAPS, getMap } from './track/circuit.js';
import { LIVERIES, RIVALS } from './config.js';
import { roads } from './map.js';

const ids = () => Object.keys(MAPS), every = (k) => ids().flatMap((id) => getMap(id)[k].map((q) => q.id));
/** the names of the roads between the maps, each once */
export const tunnels = () => [...new Set(ids().flatMap((id) => getMap(id).links.map((l) => l.road)))];
const count = (all, got) => ({ n: all.filter((id) => got?.[id]).length, of: all.length });
/** -> [{ id, name, kind (its mark on the map, if it has one), n, of, done, lock }] */
export function goals(M, files = []) {
  const R = ids().flatMap((id) => roads(id, M.seen?.[id] || [])), T = count(tunnels(), M.runs); // every road with a name, and every tunnel between two maps
  return [
    { id: 'drift', kind: 'drift', name: 'Drift spots', ...count(every('ZONES'), M.zones) }, { id: 'camera', kind: 'camera', name: 'Speed cameras', ...count(every('CAMERAS'), M.cams) },
    { id: 'tenfiles', kind: 'file', name: 'Case files', n: new Set(files).size, of: 10 }, { id: 'rivals', name: 'Rivals beaten', ...count(RIVALS.map((r) => r.id), M.wins) }, { id: 'roads', name: 'Roads driven', n: R.filter((r) => r.done).length + T.n, of: R.length + T.of },
  ].map((g) => ({ ...g, lock: g.id, done: g.n >= g.of }));
}
export const paintOf = (lock) => LIVERIES.find((l) => l.lock === lock);
/** the locks that have just come open: earned, and not in `had` yet */
export const earned = (M, files, had) => [...(new Set(files).size >= 5 ? ['files'] : []), ...goals(M, files).filter((g) => g.done).map((g) => g.lock)].filter((k) => !had?.[k] && paintOf(k));
