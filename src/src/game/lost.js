// WHEN THE CARD LETS GO OF THE PICTURE (a lost context: the driver was reset, or the browser's graphics process has gone down). Once is an accident: it comes back in its lean form, LOW and with the plain shaders only.
// Twice within a few minutes and it stays away until somebody asks for it: building it again and again only makes it worse, and after a few crashes Chrome switches 3D off for the page altogether.
// Written down for a day, so that the next visit starts lean as well. No screen in here: test/open.test.mjs. The page that acts on it is components/GameCanvas.jsx.
export const KEY = 'nc2:redline-lost', DAY = 864e5, SOON = 3e5, VISIT = 3; // SOON: five minutes. VISIT: so many in one visit are enough, however far apart
const shelf = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const read = (s, now) => { try { const l = JSON.parse(s?.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter((t) => Number.isFinite(t) && t <= now && now - t < DAY) : []; } catch { return []; } };

export function createLosses(store = shelf()) {
  let here = [];
  return {
    /** it has just happened: 'lean' = come back in the plain form, 'stop' = do not come back by yourself */
    note(now = Date.now()) {
      const all = [...new Set([...read(store, now), ...here])].sort((a, b) => a - b); all.push(now); here.push(now); try { store?.setItem(KEY, JSON.stringify(all.slice(-6))); } catch { /* a private window: this visit still knows */ }
      return here.length >= VISIT || all.filter((t) => now - t < SOON).length > 1 ? 'stop' : 'lean';
    },
    /** did it happen lately? Then it starts lean */
    lately: (now = Date.now()) => here.length > 0 || read(store, now).length > 0,
    /** somebody has chosen the quality by hand: that counts for more */
    forget() { here = []; try { store?.removeItem(KEY); } catch { /* nothing was written */ } },
  };
}

/** What is said. A phone takes the card away from a page in the background: that is no crash and none of this is for it */
const CURE = 'Close other tabs, above all those with games or video, then close the browser completely and open it again.';
export const SAYS = {
  lean: 'The graphics card dropped the picture for a moment. REDLINE is coming back with lighter graphics. You can turn them up again in the settings.',
  stop: { head: 'The graphics card has dropped the picture twice', text: `REDLINE has stopped here so that it does not happen again. ${CURE} Then it should run as before.` },
  cannot: { head: 'This browser cannot open 3D graphics right now', text: `${CURE} Chrome switches 3D off for a page after its graphics process has crashed, and a restart brings it back. If that does not help, turn on graphics acceleration in the browser's settings.` },
  broken: { head: 'REDLINE could not be loaded', text: 'The line may have dropped. Try it again.' },
  backdrop: 'This browser cannot open 3D graphics right now, so the city is a still tonight. Restarting the browser often helps.',
};
