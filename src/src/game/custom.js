// What you can change on a car or a bike besides its paint and its livery (Customise.jsx shows it, render/fit.js puts it on). Pure data, saved in the settings under `fit`.
// '' is always how it left the works, or how the livery has it. lock and how as with the paints (config.js): the same feats open them.
export const FIT = { rim: '', brake: '', rear: '', lamps: '', plate: '', plateBy: '', helmet: '', seat: '' };

const WIN = { lock: 'win', how: 'Win a race' }, CAMERA = { lock: 'camera', how: 'Pass every speed camera in free drive' }, RIVALS = { lock: 'rivals', how: 'Beat all three rivals in free drive' }, DRIFT = { lock: 'drift', how: 'Score at every drift spot in free drive' }, FILES = { lock: 'files', how: 'Find 5 files' };
export const RIMS = [
  { id: '', name: 'As built' }, { id: 'silver', name: 'Silver', color: '#c2c6cd' }, { id: 'black', name: 'Black', color: '#121317' }, { id: 'white', name: 'White', color: '#e9e8e2' },
  { id: 'bronze', name: 'Bronze', color: '#8a5a2c' }, { id: 'red', name: 'Red', color: '#b3101c' }, { id: 'gold', name: 'Gold', color: '#d8a62a', ...WIN },
];
export const BRAKES = [
  { id: '', name: 'As built' }, { id: 'red', name: 'Red', color: '#d8121f' }, { id: 'yellow', name: 'Yellow', color: '#f2c200' }, { id: 'blue', name: 'Blue', color: '#1b62d8' }, { id: 'green', name: 'Green', color: '#8fd21a' }, { id: 'black', name: 'Black', color: '#17181c' },
];
/** what stands on the tail. for = the cars it fits: those that carry a wing of their own, or raise one, keep it */
export const REARS = [
  { id: '', name: 'As built' }, { id: 'lip', name: 'Lip', for: ['wedge', 'vespera'] }, { id: 'wing', name: 'Track wing', for: ['wedge', 'vespera'], ...DRIFT },
];
export const LAMPS = [
  { id: '', name: 'As built' }, { id: 'smoked', name: 'Smoked', tail: ['#6d0810', 0.55] }, { id: 'bright', name: 'Bright', tail: ['#ff2a22', 1.7] }, { id: 'amber', name: 'Amber', tail: ['#ff7a10', 1], ...CAMERA },
];
export const PLATES = [
  { id: '', name: 'As built' }, { id: 'white', name: 'White', color: '#eceae2', ink: '#14151a' }, { id: 'yellow', name: 'Yellow', color: '#f4c414', ink: '#14151a' }, { id: 'black', name: 'Black', color: '#101115', ink: '#eceae2' }, { id: 'green', name: 'Green', color: '#0e5a3c', ink: '#eceae2', ...FILES },
];
export const PLATED = ['wedge', 'yoru', 'vespera', 'tenrai', 'ryusei', 'skadi', 'aliseo', 'sturm', 'colosse'];
export const SEATS = [
  { id: '', name: 'As built' }, { id: 'black', name: 'Black', color: '#24262c' }, { id: 'tan', name: 'Tan', color: '#a8713f' }, { id: 'red', name: 'Red', color: '#8d1519' }, { id: 'cream', name: 'Cream', color: '#cdbf9f' }, { id: 'blue', name: 'Blue', color: '#264a86' },
];
export const HELMETS = [
  { id: '', name: 'As built' }, { id: 'bike', name: 'Two blades', for: ['vektor'] /* the others wear this one as built */ }, { id: 'wedge', name: 'Three sweeps' }, { id: 'vespera', name: 'Flames' }, { id: 'ryusei', name: 'Shooting star' }, { id: 'yoru', name: 'Lightning' }, { id: 'aliseo', name: 'Curls' }, { id: 'skadi', name: 'Northern cut' }, { id: 'sturm', name: 'Storm front' }, { id: 'tenrai', name: 'Dragon', ...RIVALS },
];
export const LISTS = { rim: RIMS, brake: BRAKES, rear: REARS, lamps: LAMPS, plateBy: PLATES, seat: SEATS, helmet: HELMETS };

/** letters, figures and a dash, seven at most: what our own plates can be written with */
export const plateOf = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 7);
/** a saved fit, whatever may stand in it: anything that is not there any more is as built */
export const cleanFit = (f) => { const o = { ...FIT }; if (f && typeof f === 'object') { for (const k in LISTS) if (LISTS[k].some((q) => q.id === f[k])) o[k] = f[k]; o.plate = plateOf(f.plate); } return o; };
/** may this one be changed here? Bikes have a rider with a helmet, cars have brakes, a plate and seats of their own */
export const fits = (k, car, bike) => (k === 'helmet' ? !!bike : k === 'plate' || k === 'plateBy' ? PLATED.includes(car) : k === 'rear' ? REARS.some((r) => r.for?.includes(car)) : k === 'lamps' ? true : !bike);
/** the parts of a paint that a fit decides (config.js, paintFor), only what differs from the works */
export function fitted(f, car, bike) {
  if (!f) return null; const o = {}, get = (k) => (f[k] && fits(k, car, bike) ? LISTS[k].find((q) => q.id === f[k]) : null), rim = get('rim'), brake = get('brake'), rear = get('rear'), lamps = get('lamps'), by = get('plateBy'), seat = get('seat');
  if (rim) o.rim = rim.color; if (brake) o.caliper = brake.color; if (rear && (!rear.for || rear.for.includes(car))) o.rear = rear.id; if (lamps) o.lamps = lamps.tail; if (seat) o.seat = seat.color;
  if ((f.plate || by) && fits('plate', car, bike)) o.plate = { text: plateOf(f.plate), color: (by || PLATES[1]).color, ink: (by || PLATES[1]).ink };
  if (car === 'white') o.plate = { text: plateOf(f.plate), color: PLATES[3].color, ink: PLATES[3].ink }; // the first machine always wears one in the street, black, with its own word on it (render/fit.js)
  return Object.keys(o).length ? o : null;
}
/** the helmet the rider wears, '' = the one that comes with the machine */
export const helmetOf = (c, bike) => (bike && c.fit?.helmet) || '';
