// When may a film start, so that it never has to stop? It is fetched while it stands on its first picture; what is here, and how fast more of it comes,
// says whether it will last. Everything in seconds of film: rate 1 = a second of film arrives every second.
export const LIGHT = 1.15; // a line slower than this would only just keep up: a lighter film, if there is one
/** have: seconds ready ahead of the picture, rate: how fast they come, rest: how much film is still to be fetched and shown, idle: the browser has stopped asking for more */
export const enough = ({ have, rate, rest, idle }) => have >= rest - 0.4 || (idle && have >= 2.5) || (rate >= 3 && have >= 1.5) || (rate >= 2.2 && have >= 2) || (rate >= 1.6 && have >= 3) || (rate >= LIGHT && have >= 6);
/** the seconds of film ready from where it stands */
export const readyAhead = (v) => { const t = v.currentTime, b = v.buffered; for (let i = 0; i < b.length; i++) if (b.start(i) <= t + 0.25 && b.end(i) > t) return b.end(i) - t; return 0; };

/** watches a film that stands still and calls ready() when it can run through, or slow() when this line cannot carry it. since: when it was asked for. → stop */
export function gather(v, { ready, slow, since = 0 }) {
  const t0 = performance.now(), h0 = readyAhead(v); let last = h0, grew = t0, over = false;
  const stop = () => { over = true; clearInterval(id); }, id = setInterval(() => {
    if (over || !(v.duration > 0)) return; const now = performance.now(), have = readyAhead(v), secs = (now - t0) / 1000; if (have > last + 0.01) { last = have; grew = now; }
    const still = now - grew, asked = since && have >= 3 ? have / Math.max(0.25, (now - since) / 1000) : 0; // on a fast line most of it is here before anybody looks: count from the asking too
    const rate = Math.max(asked, (have - h0) / Math.max(0.25, secs));
    if (enough({ have, rate, rest: v.duration - v.currentTime, idle: still > 1200 })) { stop(); ready(); } else if ((secs > 3 && rate < LIGHT) || still > 6000) { stop(); slow(); }
  }, 80);
  return stop;
}
