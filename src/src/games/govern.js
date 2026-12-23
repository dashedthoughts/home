// How sharp a painted game is drawn. When its pictures keep coming late it is drawn with fewer points, as before; when they come in time again
// the points come back. It goes by the middle one of the last two seconds of pictures, so a single hitch says nothing.
//   const G = makeGovern(); ratio = G.levels([2, 1.5, 1]); each drawn picture: if (G.frame(now, { down, up })) resize to G.ratio
// down, up: is this a moment at which the picture may change its size? Pure numbers, no screen: test/govern-games.test.mjs runs made-up machines
const LATE = 24, SPAN = 2000, REST = 4000, GOOD = 7000, SLEEP = 300000; // ms
const mid = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };

export function makeGovern() {
  let L = [1], i = 0, gaps = [], sum = 0, last = 0, from = null, good = 0, late = 0, first = 0, deaf = 0, away = 0; const fell = {};
  const clear = (now) => { gaps = []; sum = 0; good = 0; late = 0; from = now; };
  const to = (now, n) => { i = n; clear(now); return true; };
  return {
    get level() { return i; }, get ratio() { return L[i]; },
    /** the ratios it may choose from, the sharpest first; steps that would hardly show are left out. Gives the one in use */
    levels(list) { L = [list[0]]; for (const q of list) if (q < L[L.length - 1] * 0.92) L.push(q); i = Math.min(i, L.length - 1); return L[i]; },
    /** a new page or a new chapter: what comes in the next seconds is loading, not drawing */
    pause(now) { clear(now); },
    /** one picture was drawn at `now` (ms). true: the size has changed */
    frame(now, { down = true, up = true } = {}) {
      const gap = now - last; last = now; if (from === null) clear(now); if (gap <= 0 || gap > 3000) { clear(now); return false; }
      if (gap > 250) { if (++away < 4) return false; } else away = 0; // the page was away, or something else held it up. Four in a row are no accident
      if (now - from < (i || first ? 1000 : REST)) return false; // it settles
      gaps.push(gap); sum += gap; while (sum - gaps[0] > SPAN) sum -= gaps.shift(); if (sum < SPAN * 0.9) return false;
      const m = mid(gaps);
      if (m > LATE) {
        good = 0; if (now < deaf) return false;
        // smaller and no quicker: it is not the points (a phone that saves its battery shows thirty pictures and no more). They come back, and stay
        if (i && first && m > first * 0.88) { if (!up) return false; deaf = now + SLEEP; first = 0; return to(now, 0); }
        if (i >= L.length - 1 || (late += gap) < 1000 || !down) return false;
        if (!i || !first) first = m; fell[i] = (fell[i] || 0) + 1; return to(now, i + 1);
      }
      late = 0; if (m > 20.5) { good = 0; return false; }
      good += gap; if (good > GOOD) { first = deaf = 0; if (i && up && (fell[i - 1] || 0) < 2) return to(now, i - 1); } // a level that was too much twice is let alone
      return false;
    },
  };
}
