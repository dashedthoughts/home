// The start lights somebody can play with while the city is on its way: five lamps come on, hold, and go out. Rules and clock only, no page: Wait.jsx draws it.
// Nothing here measures by a timer: a press counts from the moment the dark lamps were on the screen (painted), by the moment the key itself went down.
export const LAMPS = 5, STEP = 400, HOLD = [500, 1400]; // a lamp every STEP ms, then all five stand for a while nobody can know
export const LONGEST = 4000; // once the game is ready, it waits this long for a round and no longer
export const SHOWN = 700, AGAIN = 1700, BOUNCE = 350; // how long a result is there at least before the game comes, before the next round, and before a press means "again"
export const PATIENCE = 1500, LONG = 6000, FIRST = 700, QUIET = 500; // a quick load shows nothing at all. LONG: then it says why. FIRST: a look at it before the first lamp. QUIET: a press that comes too late for the lights is still nobody else's
export const HUMAN = 100, SLOW = 1500; // nobody reacts within a tenth of a second (who does, has guessed), and after SLOW nobody was looking

export const LIT = {
  ask: { keys: 'Press any key when they go out', touch: 'Tap when they go out' }, name: 'Start lights', rest: { keys: 'Space to try your start', touch: 'Tap here to try your start' }, now: 'Now',
  early: ['Too early', 'You jumped the start. Wait until all five are out'], quick: ['Too quick', 'Under a tenth of a second is a guess'], late: ['Too late', 'They were out already'], lost: ['That one does not count', 'The computer was busy at that moment'],
  first: 'Your first time. Beat it', best: 'Your best yet', than: 'Your best is {t} s',
};
/** what is going on, in a few words, by how far the engine says it is (openRedline in engine.js: laid by 0.7, cars by 0.8, then the shaders) */
export const STAGES = [[0, 'Fetching the game'], [0.72, 'Laying the streets'], [0.8, 'Building the cars'], [1, 'Handing it all to the graphics card']];
export const MORE = { laying: 'Laying the streets', paint: 'Painting the car', slow: 'The first visit after an update takes longest. After that it is quicker.' };
export const stageAt = (v) => (STAGES.find(([to]) => v <= to) || STAGES.at(-1))[1];
export const thousandths = (ms) => (ms / 1000).toFixed(3);

/** after(ms, fn) hands back a way to call it off. tell(view) hears of every change: { phase: rest | lit | out | said, n, round, say, over, shown, long } */
export function createLights({ after, now, dice = Math.random, best = 0, keep = () => {}, tell = () => {} }) {
  let phase = 'rest', n = 0, round = 0, say = null, tick = null, cap = null, saidAt = -1e9, dark = null, hit = null, played = false, closing = false, over = false, shut = 0, waits = false, shown = false, long = false, clocks = [];
  const show = () => tell({ phase, n, round, say, over, shown, long }), next = (ms, fn) => { tick?.(); tick = after(ms, fn); }, still = () => { tick?.(); tick = null; }, running = () => phase === 'lit' || phase === 'out';
  const end = () => { still(); cap?.(); cap = null; over = true; if (running()) { phase = 'rest'; n = 0; } show(); };
  const lamp = () => { n += 1; if (n < LAMPS) next(STEP, lamp); else next(HOLD[0] + dice() * (HOLD[1] - HOLD[0]), out); show(); };
  const out = () => { phase = 'out'; n = 0; dark = hit = null; next(closing && !played ? 700 : SLOW + 300, () => { if (played) verdict({ k: 'late' }); else { still(); phase = 'rest'; if (closing) end(); else show(); } }); show(); };
  function start() { if (closing || running()) return; phase = 'lit'; n = 0; say = null; round += 1; lamp(); }
  function verdict(v) {
    phase = 'said'; n = 0; say = v; saidAt = now(); show();
    if (closing) next(Math.max(0, Math.min(SHOWN, shut - saidAt)), end); else if (v.k === 'late') still(); else next(AGAIN, start); // nobody there any more: the lamps stay dark until somebody asks
  }
  const judge = () => {
    const ms = Math.round(hit - dark.t); if (!dark.sure || !Number.isFinite(ms)) return verdict({ k: 'lost' });
    if (ms < 0) return verdict({ k: 'early' }); if (ms < HUMAN) return verdict({ k: 'quick' }); if (ms > SLOW) return verdict({ k: 'late' });
    const was = best; if (!was || ms < was) { best = ms; keep(ms); } return verdict({ k: 'time', ms, best, was });
  };
  return {
    start, /** a press, by the clock of the press itself. NaN = nobody knows when. → was it for the lights? */
    press(t) {
      if (over) return false; if (phase === 'lit') { played = true; verdict({ k: 'early' }); return true; }
      if (phase === 'out') { if (hit != null) return true; played = true; hit = t; if (dark) judge(); return true; }
      if (!closing && (phase === 'rest' || now() - saidAt > BOUNCE)) start(); return true;
    },
    /** the dark lamps were on the screen at t. sure = false if the page stood still just then and nobody can say */
    painted(t, sure = true, of = round) { if (phase !== 'out' || dark || of !== round) return; dark = { t, sure }; if (hit != null) judge(); },
    /** the game is there. A round under way goes to its end, LONGEST at most, and no new one begins. → may it come now? */
    ready() { if (waits) { waits = false; clocks.forEach((c) => c()); clocks = []; } if (!closing) { closing = true; shut = now() + LONGEST; if (running()) cap = after(LONGEST, end); else end(); } return over; },
    /** the wait begins, or the game is not there after all: another map is being laid. Nothing is shown before PATIENCE is over */
    open() { if (!waits) { waits = true; clocks = [after(PATIENCE, () => { if (!shown) { shown = true; show(); } }), after(LONG, () => { long = true; show(); })]; } if (!closing) return; cap?.(); cap = null; closing = over = false; if (phase === 'said' && say.k !== 'late') next(AGAIN, start); else if (!running()) phase = 'rest'; show(); },
    /** put away in the middle: nobody lost anything */
    stop() { still(); cap?.(); cap = null; phase = 'rest'; n = 0; say = null; if (closing) over = true; show(); },
    leave() { shown = long = false; this.stop(); },
    get phase() { return phase; }, get over() { return over; }, get played() { return played; },
  };
}

const CONTROLS = 'button, a, input, select, textarea, label, summary, iframe, [role="dialog"], .rl-more';
/** when the key or the finger went down, by the page's clock. NaN if what the event says cannot be true */
export const momentOf = (e, now = performance.now()) => (e.timeStamp > 0 && e.timeStamp <= now + 5 && now - e.timeStamp < 3000 ? e.timeStamp : NaN);
/** a key that can mean "go": not Tab, Esc, the function keys or anything held with Ctrl */
export const forLights = (e) => !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && (e.key?.length === 1 || e.key === 'Enter' || /^Arrow/.test(e.key || ''));
/** the presses. They are taken before anybody else in the page hears of them, and whoever takes one takes its letting go and its click as well, even if the drive has begun meanwhile.
    up(): are the lamps on the screen. box(): their place in the page. hand: { quiet, place } until when and where a late press is still theirs */
export function catcher({ win, game: G, up, box, hand: H, now = () => performance.now() }) {
  const keys = new Set(), take = (e) => { e.preventDefault(); e.stopImmediatePropagation(); return true; }, late = () => now() < H.quiet && G.played; let finger = false, walk = false, last = '';
  const down = (e) => {
    if (keys.has(e.code)) { if (e.repeat) return take(e); keys.delete(e.code); }
    if (e.key === 'Tab') { walk = true; return false; } if (e.repeat || !forLights(e)) return false;
    if (walk && /^( |Enter|Arrow.*)$/.test(e.key) && e.target?.closest?.(CONTROLS)) { if (e.key[0] !== 'A' && e.target.closest('.rl-btn--go')) walk = false; return false; } // somebody walking through the menu with the Tab key means the button he stands on, and with the arrows the next one of its row. After Drive he only waits
    if (!(up() && !G.over ? (G.phase !== 'rest' || e.key === ' ') && G.press(momentOf(e, now())) : late() && e.code === last)) return false; // late: any other key is for the road already
    walk = false; last = e.code; keys.add(e.code); return take(e);
  };
  const rise = (e) => { if (keys.delete(e.code)) take(e); };
  const press = (e) => {
    finger = walk = false; if (e.button > 0) return; const at = box()?.contains(e.target), free = !e.target?.closest?.(CONTROLS), r = H.place;
    if (up() && !G.over ? (at || (free && G.phase !== 'rest')) && G.press(momentOf(e, now())) : late() && r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { finger = true; take(e); }
  };
  const click = (e) => { if (!finger || !e.detail) return; /* a click without a finger comes from a key or a reader */ finger = false; take(e); };
  const away = (e) => { if (e.target === win) keys.clear(); /* not when a button loses the focus: the key is still down */ }, all = [['keydown', down], ['keyup', rise], ['pointerdown', press], ['click', click], ['blur', away]];
  for (const [n, f] of all) win.addEventListener(n, f, true); return () => { for (const [n, f] of all) win.removeEventListener(n, f, true); };
}
