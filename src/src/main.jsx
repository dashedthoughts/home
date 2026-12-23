import { createRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import { HashRouter } from 'react-router-dom';
import App, { warm } from './App.jsx';
import { watchReleases } from './lib/chunks.js';
import { getMood } from './lib/store.js';
import { SITE } from './data/content.js';

document.documentElement.dataset.mood = getMood();
watchReleases();

// site.json (repo root) overrides links, résumé and the photo folder; never block the page on it for more than a moment
const ready = Promise.race([
  // the head script in template.html asks for it before this file has even arrived
  (window.__site || Promise.resolve({})).then((j) => Object.assign(SITE, j)),
  new Promise((r) => setTimeout(r, 1200)),
]);

// draw once the page's own chunk is here too: straight from the still first screen to the real page, nothing empty between
Promise.all([ready, warm(window.location.hash.slice(1), 'now')]).then(() => {
  // the name in the static hero has been writing itself since first paint: carry on from there, not from the first letter
  if (window.__t0 && !document.documentElement.classList.contains('deep')) document.documentElement.style.setProperty('--boot', `${Math.round(performance.now() - window.__t0)}ms`);
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      {/* a change of page is a transition: the old one stays until the new one can be drawn */}
      <HashRouter future={{ v7_startTransition: true }}>
        <App />
      </HashRouter>
    </StrictMode>,
  );
});

// ---- the next page, fetched while the pointer is still on its way ----
let dwell = 0;
const linkOf = (e) => e.target.closest?.('a[href^="#/"]')?.getAttribute('href').slice(1);
document.addEventListener('pointerover', (e) => { clearTimeout(dwell); const to = e.pointerType === 'mouse' && linkOf(e); if (to) dwell = setTimeout(warm, 70, to, 'near'); }, { passive: true });
document.addEventListener('pointerdown', (e) => { const to = linkOf(e); if (to) warm(to, 'near'); }, { passive: true });
document.addEventListener('focusin', (e) => { const to = linkOf(e); if (to) warm(to); });
// and the light pages once this one has settled, unless the visitor is saving data
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1));
if (!navigator.connection?.saveData) window.addEventListener('load', () => setTimeout(() => idle(() => { warm('/p/'); warm('/arcade'); }), 3500));
