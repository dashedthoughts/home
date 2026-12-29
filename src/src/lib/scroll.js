// Who moves the page: section jumps, the way back, and where the keyboard goes afterwards.
// The browser's own restore is off, because it guesses before a route has drawn. Every history entry keeps
// its own spot here (page, rows, focused link), and a reload finds them again in sessionStorage.
const KEY = 'nc2:spots';
const ROWS = '.cat .grid, .home .cabs, .meme-wall, .photos';
const spots = new Map();
const spotId = (loc) => `${loc.key}|${loc.pathname}`;

if (typeof window !== 'undefined') {
  try {
    history.scrollRestoration = 'manual';
    if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') for (const [k, v] of JSON.parse(sessionStorage.getItem(KEY) || '[]')) spots.set(k, v);
  } catch { /* old browser or blocked storage: pages simply open at the top */ }
}

export const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// a heading that takes focus shows its ring only to someone using the keyboard
let keys = false;
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', () => { keys = true; }, true);
  window.addEventListener('pointerdown', () => { keys = false; }, true);
}
export function focusOn(el) {
  if (!el) return;
  if (!el.matches('a, button, input, [tabindex]')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true, focusVisible: keys });
}

// Sections far away are drawn only as they come near, and pictures land late, so one jump can miss:
// keep correcting for a moment, and let go the instant the visitor takes over.
const HANDS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
let letGo = () => {};
function hold(fn, ms) {
  letGo();
  const end = performance.now() + ms;
  let raf = 0;
  const stop = () => { cancelAnimationFrame(raf); HANDS.forEach((n) => window.removeEventListener(n, stop, true)); letGo = () => {}; };
  const tick = (now) => { if (now > end) { stop(); return; } fn(now); raf = requestAnimationFrame(tick); };
  HANDS.forEach((n) => window.addEventListener(n, stop, { capture: true, passive: true }));
  letGo = stop;
  raf = requestAnimationFrame(tick);
}

/** go to a section by id (no id: the top of the page) and take the keyboard along */
export function jumpTo(id, { instant = calm(), focus = true } = {}) {
  const el = id ? document.getElementById(id) : null;
  if (id && !el) return;
  const go = (behavior) => (el ? el.scrollIntoView({ behavior, block: 'start' }) : window.scrollTo({ top: 0, behavior }));
  go(instant ? 'instant' : 'smooth');
  if (focus) focusOn(el ? el.querySelector('h1, h2') : document.querySelector('main h1'));
  let y = -1, since = performance.now();
  hold((now) => {
    if (!instant && window.scrollY !== y) { y = window.scrollY; since = now; return; }
    if (instant || now - since > 250) go('instant');
  }, instant ? 1200 : 2500);
}

function remember(loc) {
  let at = null; // the section being read, and where its top sat: survives late layout, a bare scrollY does not
  for (const el of document.querySelectorAll('main > [id]')) { const t = el.getBoundingClientRect().top; if (t < window.innerHeight * 0.4) at = [el.id, t]; }
  const href = document.activeElement?.closest?.('a[href]')?.getAttribute('href');
  const link = href ? [href, [...document.querySelectorAll('a[href]')].filter((a) => a.getAttribute('href') === href).indexOf(document.activeElement.closest('a[href]'))] : null;
  spots.set(spotId(loc), { y: window.scrollY, at, rows: [...document.querySelectorAll(ROWS)].map((r) => r.scrollLeft), link });
}

function restore(loc) {
  const s = spots.get(spotId(loc));
  if (!s) return false;
  const put = () => {
    document.querySelectorAll(ROWS).forEach((r, i) => { if (Math.abs(r.scrollLeft - (s.rows[i] || 0)) > 1) r.scrollTo({ left: s.rows[i] || 0, behavior: 'instant' }); });
    const el = s.at && document.getElementById(s.at[0]);
    const y = el ? window.scrollY + el.getBoundingClientRect().top - s.at[1] : s.y;
    if (Math.abs(y - window.scrollY) > 1) window.scrollTo({ top: y, behavior: 'instant' });
  };
  put();
  hold(put, 900);
  if (s.link) focusOn([...document.querySelectorAll('a[href]')].filter((a) => a.getAttribute('href') === s.link[0])[s.link[1]]);
  return true;
}

// a new page: the keyboard and the screen reader start at its title. Games look after their own keys.
function meetTitle(loc) {
  if (/^\/(play|arcade\/.|workshop\/.)/.test(loc.pathname)) return;
  const end = performance.now() + 3000;
  const look = () => {
    if (document.activeElement && document.activeElement !== document.body) return;
    const h = document.querySelector('main h1');
    if (h) focusOn(h); else if (performance.now() < end) setTimeout(look, 60); // the page's own chunk is still loading
  };
  look();
}

export const spotKeeper = {
  leave: remember,
  save(loc) { remember(loc); try { sessionStorage.setItem(KEY, JSON.stringify([...spots].slice(-40))); } catch { /* ignore */ } },
  /** the first page of the visit */
  open(loc) { if (!restore(loc) && loc.hash) jumpTo(loc.hash.slice(1), { instant: true, focus: false }); },
  arrive(loc, from, type) {
    document.documentElement.style.removeProperty('--boot');
    if (type === 'POP' && restore(loc)) { if (loc.pathname !== from.pathname) meetTitle(loc); return; }
    const moved = loc.pathname !== from.pathname;
    if (loc.hash) { jumpTo(loc.hash.slice(1), { instant: moved || calm(), focus: type !== 'REPLACE' }); return; }
    if (!moved) return;
    letGo();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    meetTitle(loc);
  },
};
