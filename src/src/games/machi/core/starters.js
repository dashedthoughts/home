// The blocks you can start from.
import { tokyo, emptyLot, flatPark, randomDistrict } from './gen.js';
import { sleepingBlock } from './sleep.js';

export const TEMPLATES = {
  tokyo: { name: 'The sleepy block', note: 'Twelve neighbours, one evening', make: () => sleepingBlock().world },
  bloom: { name: 'The block at night', note: 'Everything open, nothing to do', make: () => tokyo() },
  park: { name: 'Pond park', note: 'Cherry trees and a red bridge', make: () => flatPark() },
  district: { name: 'Shuffled streets', note: 'A new neon district every time', make: (s) => randomDistrict(s ?? (Date.now() % 100000)) },
  empty: { name: 'Empty lot', note: 'A clean slab, all yours', make: () => emptyLot() },
};
