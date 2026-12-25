// The second visit (src/sw.js): registered once the page has settled, so it never competes with the first one.
import { SITE } from '../data/content.js';

/** "keep": false in site.json takes it away again from everybody, without a build */
export function keepForNextTime() {
  const S = navigator.serviceWorker; if (!S || !(window.location.protocol === 'https:' || /[?&]sw\b/.test(window.location.search))) return; // ?sw: to try it on this machine
  if (SITE.keep === false) {
    S.getRegistration('./').then((r) => { if (r?.active?.scriptURL === new URL('./sw.js', window.location.href).href) r.unregister(); }).catch(() => {});
    window.caches?.keys().then((l) => l.filter((n) => /^home-/.test(n)).forEach((n) => window.caches.delete(n))).catch(() => {}); return;
  }
  const first = !S.controller; // what came before there was a worker, it has not seen
  S.register('./sw.js', { scope: './' }).then(() => S.ready).then((r) => { if (first) r.active?.postMessage({ had: performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(window.location.origin)) }); }).catch(() => {});
}
