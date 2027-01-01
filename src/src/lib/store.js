import { DEFAULT_CONFIG, CARS, nowIs, MODES, GONE, WRAPS } from '../game/config.js';
import { cleanFit } from '../game/custom.js';
import { cleanLine } from '../game/line.js';
import { allOpen, trying } from './trying.js';

// Per-viewer conveniences only. Everything must still work if storage throws or is empty.
const KEY = 'nc2:', T = trying() ? allOpen() : null; // T: the page was opened to try things out (#/play?open=all). Everything is open, and nothing of it is written down

function read(k, fallback) {
  if (T?.has(k)) return structuredClone(T.get(k));
  try {
    const v = localStorage.getItem(KEY + k);
    return v == null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
function write(k, v) {
  if (T) { T.set(k, structuredClone(v)); return; }
  try {
    localStorage.setItem(KEY + k, JSON.stringify(v));
  } catch {
    /* private mode, blocked storage: ignore */
  }
}

export const getBest = () => read('best', 0);
export const setBest = (n) => write('best', n);
export const getDecrypted = () => new Set(read('decrypted', []));
export const addDecrypted = (slug) => {
  const s = getDecrypted();
  s.add(slug);
  write('decrypted', [...s]);
  window.dispatchEvent(new Event('nc2:decrypted'));
  return s;
};
export const getMood = () => (read('mood', 'street') === 'street' ? 'street' : 'outrun'); // the old 'anime' mood became Outrun
export const setMood = (m) => write('mood', m);

// A car that has left the garage, and the one that drives most like it: whoever had it picked sits in that one, and its laps and ghosts go along
const LEFT = { hibari: 'yoru' };
function moveCars() {
  if (T) return; // what is kept stays as it is
  try {
    const old = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(`${KEY}best:rl:`) && LEFT[k.slice(k.lastIndexOf(':') + 1)]) old.push(k.slice(KEY.length)); }
    for (const k of old) {
      const at = k.lastIndexOf(':') + 1, to = k.slice(0, at) + LEFT[k.slice(at)], was = read(k, null), has = read(to, null);
      if (was?.t > 0 && !(has?.t <= was.t)) write(to, was); // the quicker of the two stays
      localStorage.removeItem(KEY + k);
    }
  } catch { /* blocked storage: nothing to move */ }
}

/** are there lap times here from before the cars had real figures? */
export const oldTimes = () => { try { for (let i = 0; i < localStorage.length; i++) if (/^nc2:best:rl:(lap|race|ghost)[^@]*$/.test(localStorage.key(i))) return !read('best:rl:figures', 0); } catch { /* blocked storage: none */ } return false; };

// REDLINE garage + settings
// v2: graphics moved to AUTO by default; older saves keep their car and livery but get AUTO graphics once
export const getRaceConfig = () => {
  const saved = read('redline', null) || {}; moveCars();
  const c = { ...DEFAULT_CONFIG, ...saved };
  if (saved.v !== 2) c.quality = 'auto';
  if (LEFT[c.car]) c.car = LEFT[c.car];
  c.car = nowIs(c.car); // and one whose place another machine has: the choice goes on, the laps do not, for the new one is quicker
  if (!CARS[c.car]) c.car = 'wedge'; // the coupe and kei retired from the garage
  if (!MODES[c.mode] || MODES[c.mode].hidden) c.mode = 'roam'; // the old free run is part of it now
  if (!WRAPS.some((w) => w.id === c.wrap)) c.wrap = GONE[c.wrap] || ''; // a livery that is not there any more
  c.fit = cleanFit(c.fit); if (c.stats !== 'real') c.stats = 'balanced'; if (c.rider !== 'woman') c.rider = 'man';
  c.line = cleanLine(saved.line); // the other world of the lobby
  c.v = 2;
  return c;
};
export const setRaceConfig = (c) => write('redline', { ...c, v: 2 });
export const getBestBy = (difficulty) => read('best:' + difficulty, 0);
export const setBestBy = (difficulty, n) => write('best:' + difficulty, n);
