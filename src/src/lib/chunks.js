// Pages that download on demand: their code, their sheet, the head start while a finger is still on the link,
// and what happens when a page left open since the last release asks for a file that is gone.
import { createElement, lazy, useState } from 'react';

/* global __SHEETS__ */ // { play: './assets/play-1a2b3c4d.css', ... } from build.mjs
const SHEETS = typeof __SHEETS__ === 'undefined' ? {} : __SHEETS__;
const sheets = {}, ahead = new Set();
/** a page's own rules, in the place they had when everything was one sheet */
export function sheet(name) {
  if (!SHEETS[name]) return Promise.resolve();
  return (sheets[name] ||= new Promise((done, fail) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = SHEETS[name]; l.onload = done;
    l.onerror = () => { delete sheets[name]; l.remove(); fail(new Error(`the sheet ${name} did not load`)); };
    const next = name === 'play' && document.getElementById('after-play');
    if (next) next.before(l); else document.head.append(l);
  }));
}

// a page's chunk names the chunks it needs only once it is here itself; the list in the head (build.mjs) asks for them all at once
function announce(key) {
  for (const f of window.__ahead?.[key] || []) {
    const css = /css$/.test(f), href = `./assets/${f}`;
    if (css || document.head.querySelector(`link[href="${href}"]`)) continue;
    const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = href; document.head.append(l);
  }
}

/** like React.lazy, but once .preload(true) is through, the page is drawn at once, with no empty frame first.
    key: its line in the list; name: its sheet. .preload() alone fetches both and leaves this page's rules as they are */
export function later(key, load, name) {
  let page = null, code = null, all = null;
  const fetchCode = () => (code ||= (announce(key), load().then(async (m) => { await m.ready; /* a page may wait for a file it can do without (Play.jsx) */ return m; }).catch((e) => { code = null; throw e; })));
  const get = () => (all ||= Promise.all([fetchCode(), sheet(name)]).then(([m]) => { page = m.default; return m; }, (e) => { all = null; throw e; }));
  const Wait = lazy(() => { const p = get(); busy(p); return p; });
  function Later(props) { const [Page] = useState(() => page || Wait); return createElement(Page, props); }
  Later.preload = (now) => {
    if (now || !SHEETS[name]) return get();
    if (!sheets[name] && !ahead.has(name)) { ahead.add(name); fetch(SHEETS[name]).then((r) => r.text()).catch(() => ahead.delete(name)); } // into the browser's own store; a link to preload it would complain in the console if nobody goes there
    return fetchCode();
  };
  return Later;
}

/** once what has just been drawn is on the screen: unpacking an engine holds the page still for a moment, and the game's picture should stand there by then, not the page before it */
export const painted = () => new Promise((r) => { const t = setTimeout(r, 400); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); }, 0))); });

// the page you are on stays until the next one is there; if that takes a moment, a thin line at the top says so (site.css)
let waiting = 0;
function busy(p) {
  waiting += 1; document.documentElement.classList.add('is-fetching');
  const end = () => { waiting -= 1; if (!waiting) document.documentElement.classList.remove('is-fetching'); };
  p.then(end, end);
}

// ---- a new release ----
// Every release has new file names and the old ones are gone. Is the page still the one the site serves?
const mine = () => document.querySelector('script[type="module"][src*="/app-"]')?.getAttribute('src').split('/').pop();
export async function newer() {
  const live = (await (await fetch('./', { cache: 'no-cache' })).text()).match(/assets\/(app-[\w-]+\.js)/)?.[1];
  return live && mine() && live !== mine() ? live : null;
}
/** reload, but only if there is something newer to get, and only once for it. → is a reload under way? */
export async function refresh() {
  try {
    const live = await newer();
    if (!live || sessionStorage.getItem('nc2:fresh') === live) return false;
    sessionStorage.setItem('nc2:fresh', live);
    window.location.reload();
    return true;
  } catch { return false; } // offline, or no storage to count in: leave the page as it is
}
/** whoever is asked: now, whatever was tried before */
export async function takeNewer() { try { const live = await newer(); if (live) sessionStorage.setItem('nc2:fresh', live); } catch { /* then without a note of it */ } window.location.reload(); }
// The biggest game can stay open for hours without a change of page: it wants to be told (game/News.jsx). f(back): back = somebody has just come back to the tab after a while
let old = false; const ears = new Set(), found = (back) => { old = true; for (const f of ears) f(back); };
export function onNewer(f) { ears.add(f); if (old) f(false); return () => { ears.delete(f); }; }
export const LOOK = 6e5, AWAY = 3e5; // ms: a page in front looks every ten minutes; away for five, and it looks as you come back
const LOST = /dynamically imported module|Importing a module script failed|did not load/i;
export function watchReleases() {
  // code asked for outside a page (a card's drawing, the next page fetched early)
  window.addEventListener('unhandledrejection', (e) => { if (LOST.test(e.reason?.message || '')) refresh(); });
  let seen = Date.now(), left = 0; const look = (back) => { seen = Date.now(); if (old) { if (back) found(true); return; } newer().then((n) => { if (n) found(back); }, () => {}); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { left = Date.now(); return; } const back = left > 0 && Date.now() - left > AWAY; if (back || Date.now() - seen > LOOK) look(back); });
  setInterval(() => { if (!document.hidden && !old && Date.now() - seen > LOOK - 1000) look(false); }, LOOK / 5);
  navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data !== 'newer') return; if (performance.now() < 12000 && !navigator.userActivation?.hasBeenActive) { old = true; refresh().then((r) => { if (!r) found(false); }); } else found(false); }); // the line was slow and this is the page of the last visit (sw.js)
  window.addEventListener('hashchange', () => {
    if (old) { refresh(); return; }
    if (!/^#\/play/.test(window.location.hash)) return; // into the biggest game: its engine is worth a look whether there is a newer one. Quickly, or not until the next change of page
    const t = performance.now(); newer().then((n) => { if (!n) return; if (performance.now() - t < 1500) { old = true; refresh(); } else found(false); }, () => {});
  });
}
