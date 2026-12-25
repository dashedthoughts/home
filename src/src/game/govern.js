// How sharp the picture is, so that it holds its frame rate. The clock on the card itself says how long a picture took (engine.js asks it); where a
// browser does not lend it, the gaps between pictures have to do. Pure numbers, no screen: test/govern.test.mjs runs it against made-up machines.
//   const G = createGovernor({ top, budget }); each picture: const r = G.frame(now, gap, gpu, most) -> null, { scale } or { low: true }
// strong: a real graphics card. It dozes while it has little to do and its clock then tells of 15 ms for what takes it 3 awake (measured in the garage on an RTX 4070), so it is not cut below 1 while the pictures arrive in time
// scale multiplies the pixel ratio. top: how far a quick machine may climb. budget: ms of the card's time one picture may take
const mid = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
export const START = 700, FLOOR = 0.7;

export function createGovernor({ top = 1, scale = 1, budget = 11, canLow = false, strong = false } = {}) {
  let gpu = [], gaps = [], last = -1e9, ceil = Infinity, ceilT = 0, wait = 10000, calm = 0, before = 0, was = scale, deaf = 0, stuck = 0, away = 0, born = null;
  const changed = (now, s) => { scale = s; last = now; gpu = []; gaps = []; calm = 0; return { scale: s }; };
  return {
    get scale() { return scale; },
    /** another quality, or another window: what it learned no longer holds */
    reset(o = {}) { if (o.top != null) top = o.top; if (o.budget != null) budget = o.budget; if (o.canLow != null) canLow = o.canLow; if (o.strong != null) strong = o.strong; scale = o.scale ?? scale; ceil = Infinity; wait = 10000; gpu = []; gaps = []; last = -1e9; calm = before = deaf = stuck = 0; born = null; },
    /** now, gap in ms (between frames of the screen); ms: what the card spent on a picture, or null. most: the scale at which every point of the screen has its own pixel */
    frame(now, gap, ms = null, most = Infinity) {
      const is = Math.min(scale, most);
      if (born === null) born = now;
      if (gap <= 250) away = 0; else if (++away < 4) { gaps = []; gpu = []; last = Math.max(last, now - 300); return null; } // the page was away, or something else held it up. Four in a row are no accident
      gap = Math.min(gap, 2000);
      if (ms !== null && now - last > 90) { gpu.push(ms); if (gpu.length > 12) gpu.shift(); } // a clock read just after a change still tells of the old size
      if (now - last > 90) { gaps.push(gap); if (gaps.length > 24) gaps.shift(); }
      if (ceil < Infinity && now - ceilT > wait) { ceil = Infinity; } // what was too much then may be fine now: a laptop on its charger, another tab closed
      const clocked = gpu.length >= 6, load = clocked ? mid(gpu) : 0, g = gaps.length >= 14 || (gaps.length > 4 && gaps.reduce((a, b) => a + b, 0) > 1200) ? mid(gaps) : 0;
      if (!clocked && !g) return null;
      const doubt = clocked && g > 0 && (load > g * 1.1 || (strong && g < 17.6 && is <= 1.001)); // pictures that arrive faster than the card says it can make them: the clock tells of a card that dozes, not of one that is short of time
      if (strong && clocked && !g) return null; // hear both before judging
      const over = doubt ? false : clocked ? load > budget * 1.12 : g > 20.5 && now > deaf, much = clocked ? load / budget : g / 16.7;
      if (over && now - last > (much > 1.6 ? 250 : 600)) {
        if (!clocked && before && g > before * 0.92 && (++stuck > 1 || is <= FLOOR + 0.01)) { deaf = now + 30000; stuck = 0; before = 0; return changed(now, Math.min(top, was)); } // smaller and no quicker: it is not the pixels, so they come back
        if (is <= FLOOR + 0.01) { if (canLow && now - last > 1200) { canLow = false; ceil = Infinity; before = 0; changed(now, 1); return { low: true, scale: 1 }; } return null; }
        const next = Math.max(strong && clocked && g < 17.6 ? Math.min(is, 1) : FLOOR, is * Math.max(0.55, Math.sqrt((clocked ? 0.86 : 0.94) / much)));
        if (!clocked) { if (!before) was = is; before = g; }
        ceil = clocked ? is * 0.97 : (is + next) / 2; ceilT = now; wait = Math.min(240000, wait * 1.6); return changed(now, next);
      }
      const easy = clocked ? load < budget * 0.62 && g < 20.5 : g < 17.6; calm = easy ? calm + gap : 0;
      if (calm > (clocked ? START : 3500) && scale < most * 0.99 && scale < Math.min(top, ceil) - 0.02) { const by = clocked ? Math.min(1.5, Math.sqrt((budget * 0.82) / Math.max(0.5, load))) : 1.14; if (by > 1.03) { before = 0; return changed(now, Math.min(top, ceil, scale * by)); } }
      return null;
    },
  };
}

/** The way back up. On LOW it listens on: a card that has long had more than half its time to spare was short of it for some other reason (another tab, the
    battery, the city still being laid). Asked only where a change of quality does not show, in the garage or before a start, and granted once: a card that falls again stays there */
export function createSecondLook({ budget = 13, secs = 15 } = {}) {
  let ample = 0, given = false;
  return {
    hear(ms, dt, scale = 1) { if (ms === null || dt > 0.25) return; ample = ms < budget * 0.45 && scale > 0.98 ? ample + dt : Math.max(0, ample - dt * 3); },
    take() { if (given || ample < secs) return false; given = true; ample = 0; return true; },
  };
}
