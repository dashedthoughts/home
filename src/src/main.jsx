import { createRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { getMood } from './lib/store.js';
import { SITE } from './data/content.js';

document.documentElement.dataset.mood = getMood();

// site.json (repo root) overrides links, résumé and the photo folder; never block the page on it for more than a moment
const ready = Promise.race([
  // the head script in template.html asks for it before this file has even arrived
  (window.__site || Promise.resolve({})).then((j) => Object.assign(SITE, j)),
  new Promise((r) => setTimeout(r, 1200)),
]);

ready.then(() => {
  // the name in the static hero has been writing itself since first paint: carry on from there, not from the first letter
  if (window.__t0 && !document.documentElement.classList.contains('deep')) document.documentElement.style.setProperty('--boot', `${Math.round(performance.now() - window.__t0)}ms`);
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <HashRouter>
        <App />
      </HashRouter>
    </StrictMode>,
  );
  setTimeout(() => window.__jp?.(), 1500); // Japanese type for the arcade signs, once the page is up
});
