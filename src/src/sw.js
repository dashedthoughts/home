// The second visit: what this site has sent once is kept on the visitor's machine, so the next visit hardly waits for the line.
// build.mjs writes it to ../sw.js with the names of the current files in it; lib/keep.js registers it once the first page has settled.
//
//   the page itself        the line first, always asked afresh. Only if it does not answer in time, the page of the last visit (with the files that belong to it)
//   assets/, media/type/   the name changes with the content: kept, never asked again. The same for media with a number behind it (…webp?9)
//   other pictures         the kept one at once, and a look for a newer one behind it, for the next time. After a release in which any picture
//                          changed, each is first asked about once: new code never meets an old picture
//   everything else        not touched: other sites, films and sound, parts of files (Range), PDFs, site.json, whatever asks for a fresh copy
//
// THE SWITCH: set OFF to true, build and publish: every visitor's browser empties the store and forgets this file at its next visit.
// Without a build: "keep": false in site.json does the same (lib/keep.js).
const OFF = false;

/* global __SW_FILES__, __SW_FIRST__, __SW_PICS__ */ // this build's files in assets/, those a first page needs, and a sum over all pictures
const FILES = new Set(__SW_FILES__), FIRST = __SW_FIRST__;
const CODE = 'home-code-1', PICS = 'home-pics-' + __SW_PICS__, OURS = /^home-(code|pics)-/;
const HOME = new URL('./', self.location.href), DAY = 864e5;
const PATIENCE = 2500;                       // ms the line has for the page, when there is an old one that would do
const ROOM = 50e6, PIECE = 3e6, AGE = 30;    // pictures: bytes in all, bytes for one, days
const KEEP_OLD = 7;                          // days the files of an earlier build stay, for a tab that is still open on it

/** which rule an address falls under: 'page', 'code' (never changes), 'pics' (may change), or '' (hands off) */
function kindOf(url) {
  if (url.origin !== HOME.origin || !url.pathname.startsWith(HOME.pathname)) return '';
  const at = url.pathname.slice(HOME.pathname.length);
  if (at === '' || at === 'index.html') return 'page';
  if (/^assets\/[\w-]+-[\w]{8}\.(js|css)$/.test(at) || /^media\/type\/[\w-]+-[0-9a-f]{8}\.woff2$/.test(at)) return url.search ? '' : 'code';
  if (!/^(media|cases|photos)\/.+\.(webp|avif|jpe?g|png|gif|svg|json|bin|fig|pic)$/i.test(at)) return '';
  return /^\?(v=)?[\da-f]+$/.test(url.search) ? 'fixed' : url.search || /\.(json|bin|fig|pic)$/.test(at) ? '' : 'pics'; // data without a number belongs to the code that reads it: never an old one
}
const good = (r) => r && r.status === 200 && r.type === 'basic';
const old = (r) => Date.now() - (Date.parse(r.headers.get('date')) || 0);
const find = (name, url) => caches.open(name).then((c) => c.match(url, { ignoreVary: true })).catch(() => undefined);
async function put(name, url, r) {
  if (+r.headers.get('content-length') > PIECE) return;
  try { await (await caches.open(name)).put(url, r); if (name === PICS) tidySoon(); } catch (e) { if (e?.name === 'QuotaExceededError') await caches.delete(PICS).catch(() => {}); /* the disk is full. Anything else is a page that no longer wants the file */ }
}

// ---- keeping house: the oldest pictures go first
let tidying = null;
const tidySoon = () => (tidying ||= new Promise((r) => { setTimeout(r, 4000); }).then(tidy).catch(() => {}).then(() => { tidying = null; }));
async function tidy() {
  const c = await caches.open(PICS); let sum = 0;
  for (const q of (await c.keys()).reverse()) { const r = await c.match(q, { ignoreVary: true }); if (!r) continue; sum += +r.headers.get('content-length') || 1e5; if (sum > ROOM || old(r) > AGE * DAY) await c.delete(q); }
}
const oldPics = async () => (await caches.keys()).filter((n) => n.startsWith('home-pics-') && n !== PICS);
async function tidyCode() {
  for (const n of [...(await caches.keys()).filter((n) => /^home-code-/.test(n) && n !== CODE), ...(await oldPics()).slice(0, -1)]) await caches.delete(n); // one older store of pictures stays, to be asked about
  const c = await caches.open(CODE);
  for (const q of await c.keys()) { const at = q.url.split('/assets/')[1]; if (at && !FILES.has(at)) { const r = await c.match(q, { ignoreVary: true }); if (r && old(r) > KEEP_OLD * DAY) await c.delete(q); } }
}

// ---- the page
/** the files a page needs to come up: its script, what that asks for first, and the home page itself (the list in its head, see build.mjs) */
function needs(html) {
  const l = [...html.matchAll(/\.\/assets\/((?:app|chunk)-\w+\.js)/g)].map((m) => m[1]);
  try { l.push(...JSON.parse(/,R=(\{.*?\}),m=/.exec(html)[1])['']); } catch { /* another kind of head */ }
  return [...new Set(l)].map((f) => new URL(`./assets/${f}`, HOME).href);
}
/** the page of the last visit, if all it needs is here as well */
async function lastPage() {
  const r = await find(CODE, HOME.href); if (!r) return null;
  const l = needs(await r.clone().text()); return l.length && (await Promise.all(l.map((f) => find(CODE, f)))).every(Boolean) ? r : null;
}
/** → its text */
async function keepPage(r) { const text = await r.clone().text(); if (needs(text).length) await put(CODE, HOME.href, r); return text; }
let doubt = false; // while true, no kept picture is shown before it has been asked about
/** p, or null when it takes too long */
const inTime = (p) => Promise.race([p, new Promise((ok) => { setTimeout(ok, PATIENCE, null); })]);
async function page(e) {
  const asked = fetch(HOME.href, { cache: 'no-cache' }), kept = find(CODE, HOME.href), last = lastPage().catch(() => null);
  const line = asked.then(async (r) => { if (!good(r)) throw new Error(r.status); const k = await kept; if (k && k.headers.get('etag') !== r.headers.get('etag')) doubt = true; /* a release this worker does not know of */ return r; }); let shown = null;
  e.waitUntil(line.then(async (r) => {
    const is = await keepPage(r.clone());
    if (shown !== null && shown !== is) for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage('newer'); // the old page is on the screen: the new one comes with the next change of page (lib/chunks.js)
  }).catch(() => {}));
  const r = await inTime(line).catch(() => null); if (r) return r;
  const was = await last; if (was) { shown = ''; was.clone().text().then((t) => { shown = t; }); return was; }
  return asked; // nothing kept: as if there were no worker
}

// ---- the rest
async function fixed(e, name) {
  const url = e.request.url; let r = await find(name, url); if (r) return r;
  if (name === PICS) for (const o of await oldPics()) if ((r = await find(o, url))) { e.waitUntil(put(PICS, url, r.clone())); return r; }
  const n = await fetch(e.request); if (good(n)) e.waitUntil(put(name, url, n.clone())); return n;
}
const looked = new Set(); // asked about already, in this life of the worker
const ask = (url, priority) => fetch(url, { cache: 'no-cache', priority });
async function picture(e) {
  const url = e.request.url, r = await find(PICS, url);
  if (r && !doubt) {
    if (old(r) > 6e5 && !looked.has(url)) { // GitHub itself lets a browser keep a file for ten minutes
      looked.add(url);
      e.waitUntil(ask(url, 'low').then((n) => { if (n.status === 404) return caches.open(PICS).then((c) => c.delete(url)); const tag = n.headers.get('etag'); return good(n) && (!tag || tag !== r.headers.get('etag')) ? put(PICS, url, n) : undefined; }).catch(() => {}));
    }
    return r;
  }
  let was = r; for (const o of was ? [] : await oldPics()) was = (await find(o, url)) || was;
  if (!was) { const n = await fetch(e.request); if (good(n)) e.waitUntil(put(PICS, url, n.clone())); return n; }
  const n = await inTime(ask(url, 'high')).catch(() => null); if (!n || n.status >= 500) return was; // no line, or hardly one
  if (good(n)) e.waitUntil(put(PICS, url, n.clone())); return n;
}

/** what the page had fetched before there was a worker: out of the browser's own store into ours */
async function adopt(list) {
  for (const u of list.slice(0, 150)) {
    const url = new URL(u, HOME), k = kindOf(url); if (!k || k === 'page') continue; const name = k === 'code' ? CODE : PICS;
    if (await find(name, url.href)) continue;
    try { const r = await fetch(url.href, { cache: 'force-cache', priority: 'low' }); if (good(r)) await put(name, url.href, r); } catch { /* then not */ }
  }
}

if (OFF) {
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const n of await caches.keys()) if (OURS.test(n)) await caches.delete(n); await self.registration.unregister(); })()));
} else {
  self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(adopt(FIRST.map((f) => `./assets/${f}`))); });
  self.addEventListener('activate', (e) => e.waitUntil(tidyCode().catch(() => {}).then(() => self.clients.claim())));
  self.addEventListener('message', (e) => { if (Array.isArray(e.data?.had)) e.waitUntil(adopt(e.data.had).then(async () => { if (!(await find(CODE, HOME.href))) { const r = await fetch(HOME.href, { cache: 'no-cache' }); if (good(r)) await keepPage(r); } }).catch(() => {})); });
  self.addEventListener('fetch', (e) => {
    const q = e.request; if (q.method !== 'GET' || q.headers.has('range') || /^(audio|video|track)$/.test(q.destination)) return;
    const k = kindOf(new URL(q.url)); if (!k) return;
    if (k === 'page') { if (q.mode === 'navigate') e.respondWith(page(e)); return; } // a page that asks whether there is a newer one gets the truth
    if (/^(no-cache|no-store|reload)$/.test(q.cache)) return;
    e.respondWith(k === 'code' ? fixed(e, CODE) : k === 'fixed' ? fixed(e, PICS) : picture(e));
  });
}
