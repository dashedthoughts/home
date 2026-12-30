// What the workshop can make (shop.js): the same functions the game would call itself, run to their end.
import { carForm, wreckForm } from './vehicles.js';
import { carGeometry } from './tokyo/kit/parked.js';
import { poses } from './tokyo/kit/people.js';
import { finish } from './batch.js';
import { buildRoad } from './road/index.js';

export const MAKES = {
  /** a car, and what is worked out from its points. It is kept here: the form a crash folds is cut from it */
  car: (kind, q, police) => ({ shape: carForm(kind, q, police), kept: true }),
  wreck: (kind) => ({ shape: wreckForm(kind) }),
  parked: (kind, level, open) => ({ shape: finish(carGeometry(kind, level, open)) }),
  /** the streets of Tokyo. They bring half the game with them, so they are only fetched when somebody wants them */
  streets: async (...a) => ({ shape: (await import('./tokyo/away.js')).layStreets(...a) }),
  road: (id, level) => ({ shape: buildRoad(id, level) }),
  people: (level) => ({ shape: finish(poses(level)) }),
};
