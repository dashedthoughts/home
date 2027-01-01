// How sharp the picture is, so that it holds its frame rate. The clock on the card itself says how long a picture took (engine.js asks it); where a
// browser does not lend it, the gaps between pictures have to do. Pure numbers, no screen: test/govern.test.mjs runs it against made-up machines.
//   const G = createGovernor({ top, budget }); each picture: const r = G.frame(now, gap, gpu, most) -> null, { scale } or { low: true }. canLow: how many plainer pictures there are below this one (true = one)
// strong: a real graphics card. It dozes while it has little to do and its clock then tells of 15 ms for what takes it 3 awake (measured in the garage on an RTX 4070), so it is not cut below 1 while the pictures arrive in time
// ladder (render/ladder.js): the effects, a rung each. Sharpness comes first: short of time -> rungs go, { rung: how many are left }, and only from the last one down the scale.
// Time to spare -> first the scale, up to a pixel for every point of the screen, then a rung, if what it cost the last time fits. keep: this quality was picked by hand for its pixels, it never gives any away
// scale multiplies the pixel ratio. top: how far a quick machine may climb. budget: ms of the card's time one picture may take
const mid = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
export const START = 700, FLOOR = 0.7;

export function createGovernor({ top = 1, scale = 1, budget = 11, canLow = false, strong = false, keep = false, ladder = null } = {}) {
  let gpu = [], gaps = [], last = -1e9, ceil = Infinity, ceilT = 0, wait = 10000, calm = 0, before = 0, was = scale, deaf = 0, stuck = 0, away = 0, born = null, held = 0;
  // the rungs: shed = which ones went (or came: was below 0) and what the card needed before, while their worth is not measured yet. bars: until when one that had to go stays away, and how long the next time: a rung must not come and go
  let shed = null, spare = 0, vain = 0, mute = 0; const bars = {}, SETTLE = 520; // ms: a rung fades for half a second, and until then the clock tells of something in between
  // what the card needed at the worst place of the last lap or so, without the effects. A rung that has come back once and had to go again is not asked for on a quiet road any more, only when it would fit there too: otherwise it comes on every quiet stretch and goes in every heavy one
  let worst = [0, 0], turnT = 0; const LAP = 120000, under = (n) => { let c = 0; for (let i = 0; i < n; i++) c += ladder.cost(i); return c; };
  const step = (now, n) => { last = now + SETTLE; gpu = []; gaps = []; calm = spare = 0; return { rung: n }; };
  const changed = (now, s) => { scale = s; worst = [0, 0]; last = now; gpu = []; gaps = []; calm = 0; return { scale: s }; };
  return {
    get scale() { return scale; },
    /** in the garage a strong card dozes: there no effect goes on the word of its clock, as long as the pictures arrive in time */
    menu: false,
    /** another quality, or another window: what it learned no longer holds */
    reset(o = {}) { if (o.top != null) top = o.top; if (o.budget != null) budget = o.budget; if (o.canLow != null) canLow = o.canLow; if (o.strong != null) strong = o.strong; if (o.keep != null) keep = o.keep; scale = o.scale ?? scale; shed = null; worst = [0, 0]; spare = vain = mute = 0; for (const k in bars) delete bars[k]; ceil = Infinity; wait = 10000; gpu = []; gaps = []; last = -1e9; calm = before = deaf = stuck = held = 0; born = null; },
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
      if (shed && now > last && (clocked || g)) { // what did it bring, or cost? The guesses for all the others are out by as much: it is the same card, and it may be busier or idler than it was
        const { from, to, was, wasG } = shed; shed = null;
        if (clocked && was) { let known = 0; for (let i = to; i < from; i++) known += ladder.cost(i); const k = Math.max(0.05, was < 0 ? load + was : was - load) / (known || 1); for (let i = 0; i < ladder.top; i++) ladder.learn(i, ladder.cost(i) * Math.min(6, Math.max(0.15, k))); } else if (!clocked && wasG) vain = g > wasG * 0.92 ? vain + 1 : 0;
      }
      if (ladder && clocked && now > last) { if (now - turnT > LAP) { turnT = now; worst = [0, worst[0]]; } worst[0] = Math.max(worst[0], load - under(ladder.level)); }
      const over = doubt ? false : clocked ? load > budget * 1.12 : g > 20.5 && now > deaf, much = clocked ? load / budget : g / 16.7;
      if (!over) held += gap;
      const intime = strong && clocked && g < 17.6; // a card that is nearly out of time is heard, but one that still makes it gets longer to prove it
      if (over && now > mute && ladder?.level && !(intime && this.menu) && now - last > (intime ? 2400 : much > 1.6 ? 120 : 400)) { // the effects first
        if (!clocked && vain > 1) { vain = 0; mute = deaf = now + 30000; while (ladder.level < ladder.top && ladder.up()); return step(now, ladder.level); } // three times fewer and no quicker: it was not the card
        const from = ladder.level, need = clocked ? load - budget * 0.9 : 0; let n = 1, won = ladder.cost(from - 1); const steps = Math.max(3, Math.round(ladder.top * 3 / 7)); while (n < steps && n < from && won < need) won += ladder.cost(from - ++n); // far too slow: as many as it takes, three in seven at most: a longer ladder is not a longer way down
        ladder.down(n); for (let i = ladder.level; i < from; i++) { const b = (bars[i] ||= { until: 0, wait: 6000 }); b.wait = Math.min(240000, b.wait * 2); b.until = now + b.wait; }
        shed = { from, to: ladder.level, was: clocked ? load : 0, wasG: g }; return step(now, ladder.level);
      }
      if (over && (keep || (intime && ladder?.level))) return null;
      if (over && now - last > (much > 1.6 ? 250 : 600)) {
        if (canLow && clocked && !strong && much > 2.2 && held < 4000) { canLow -= 1; ceil = Infinity; before = 0; changed(now, 1); return { low: true, scale: 1 }; } // more than twice too slow, and this card has never held it for long: the plainer one at once, not after three tries. One that could before is only busy with something else, and goes down by size
        if (!clocked && before && g > before * 0.92 && (++stuck > 1 || is <= FLOOR + 0.01)) { deaf = now + 30000; stuck = 0; before = 0; return changed(now, Math.min(top, was)); } // smaller and no quicker: it is not the pixels, so they come back
        if (is <= FLOOR + 0.01) { if (canLow && now - last > (much > 1.6 ? 400 : 1200)) { canLow -= 1; ceil = Infinity; before = 0; changed(now, 1); return { low: true, scale: 1 }; } return null; }
        const next = Math.max(strong && clocked && g < 17.6 ? Math.min(is, 1) : FLOOR, is * Math.max(0.55, Math.sqrt((clocked ? 0.86 : 0.94) / much)));
        if (!clocked) { if (!before) was = is; before = g; }
        ceil = clocked ? is * 0.97 : (is + next) / 2; ceilT = now; wait = Math.min(240000, wait * 1.6); return changed(now, next);
      }
      const easy = clocked ? load < budget * 0.62 && g < 20.5 : g < 17.6; calm = easy ? calm + gap : 0;
      if (calm > (clocked ? START : 3500) && scale < most * 0.99 && scale < Math.min(top, ceil) - 0.02) { const by = clocked ? Math.min(1.5, Math.sqrt((budget * 0.82) / Math.max(0.5, load))) : 1.14; if (by > 1.03) { before = 0; return changed(now, Math.min(top, ceil, scale * by)); } }
      if (ladder && ladder.level < ladder.top) { // every point of the screen has its pixel: now what lies over it
        const i = ladder.level, sharp = scale >= Math.min(top, most) * 0.98, need = bars[i]?.wait > 12000 ? Math.max(load, ...worst.map((w) => w + under(i))) : load, room = clocked ? need + ladder.cost(i) * 1.15 < budget * 0.85 && g < 20.5 : g < 17.6; spare = sharp && room && now > (bars[i]?.until || 0) ? spare + gap : 0;
        if (spare > (clocked ? 1200 : 5000)) { ladder.up(); shed = clocked ? { from: i + 1, to: i, was: -load } : null; return step(now, ladder.level); }
      }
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
