import { createRoot } from 'react-dom/client';
import { StrictMode, startTransition } from 'react';
import { HashRouter } from 'react-router-dom';
import App, { warm } from './App.jsx';
import { watchReleases } from './lib/chunks.js';
import { getMood } from './lib/store.js';
import { dwell } from './lib/dwell.js';
import { clearTheLine } from './lib/stock.js';
import { keepForNextTime } from './lib/keep.js';
import { SITE } from './data/content.js';

document.documentElement.dataset.mood = getMood();
watchReleases();

// site.json (repo root) overrides links, résumé and the photo folder; never block the page on it for more than a moment
const ready = Promise.race([
  // the head script in template.html asks for it before this file has even arrived
  (window.__site || Promise.resolve({})).then((j) => Object.assign(SITE, j)),
  new Promise((r) => setTimeout(r, 1200)),
]);

// On the home page the still first screen writes the name while everything else arrives. The real page takes its place when that is done: building it
// is the heaviest moment of the visit, and in the middle of the writing it would show. A visitor who does something gets the real page at once.
const atHome = !document.documentElement.classList.contains('deep');
const written = !atHome || !document.getAnimations ? Promise.resolve() : new Promise((done) => {
  const hands = ['pointerdown', 'keydown', 'wheel', 'touchstart'], end = () => { hands.forEach((k) => window.removeEventListener(k, end, true)); done(); };
  hands.forEach((k) => window.addEventListener(k, end, { capture: true, passive: true })); setTimeout(end, Math.max(0, 2400 - performance.now()));
  Promise.all(document.getAnimations().filter((a) => a.animationName === 'ch-in').map((a) => a.finished)).then(end, end);
});

// draw once the page's own chunk is here too: straight from the still first screen to the real page, nothing empty between
Promise.all([ready, warm(window.location.hash.slice(1), 'now'), written]).then(() => {
  // the name in the static hero has been writing itself since its letters came: carry on from there, not from the first one
  if (atHome) { const ch = [...document.querySelectorAll('.hero__ch')].pop()?.getAnimations?.()[0]; /* the last letter: the first one's clock stops when it has landed */ document.documentElement.style.setProperty('--boot', `${Math.round(ch?.currentTime ?? 9000)}ms`); }
  // built in small steps, so that the film goes on under it; it takes the place of the still screen in one
  startTransition(() => createRoot(document.getElementById('root')).render(
    <StrictMode>
      {/* a change of page is a transition: the old one stays until the new one can be drawn */}
      <HashRouter future={{ v7_startTransition: true }}>
        <App />
      </HashRouter>
    </StrictMode>,
  ));
});

// ---- the next page, fetched while the pointer is still on its way ----
let off = () => {};
const linkOf = (e) => e.target.closest?.('a[href^="#/"]')?.getAttribute('href').slice(1);
const heavy = (to) => /^\/(play|chill|arcade\/.|workshop\/.)/.test(to); // a megabyte or more: only for a pointer that really stays
document.addEventListener('pointerover', (e) => { off(); const to = e.pointerType === 'mouse' && linkOf(e); if (to) off = dwell(() => warm(to, 'near'), heavy(to) ? 240 : 70, heavy(to)); }, { passive: true });
document.addEventListener('pointerdown', (e) => { const to = linkOf(e); if (to) { clearTheLine(to); warm(to, 'near'); } }, { passive: true });
document.addEventListener('focusin', (e) => { off(); const to = linkOf(e); if (to) off = dwell(() => warm(to), 240); }); // not every one the Tab key passes
// and the light pages once this one has settled, unless the visitor is saving data
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1));
if (!navigator.connection?.saveData) window.addEventListener('load', () => setTimeout(() => idle(() => { warm('/p/'); warm('/arcade'); }), 3500));
if (!navigator.connection?.saveData) window.addEventListener('load', () => setTimeout(() => idle(keepForNextTime), 5000));
