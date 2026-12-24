// A phone has room for one thing under the top edge at a time. Everything that wants to be said there is in this list, the most important first; the rest waits its turn or
// folds away (styles/games/redline-phone.css shows the one whose name is written on the page as data-say). Pure except for createBanner. node test/banner.test.mjs
export const PLACES = [
  ['flag', '.rl-toast.flag'], ['count', '.rl-count'], // the finish, and the lights at the start
  ['bust', '.rl-bust.show'], ['gap', '.rl-gap.show'], ['brake', '.rl-sign.show.brake'], // what the police and the road want of you now
  ['offer', '.rl-duel'], ['sign', '.rl-sign.show'], ['toast', '.rl-toast:not(.flag)'], ['how', '.rl-how'], ['chain', '.rl-chain.show'], ['call', '.rl-call.show'], ['music', '.rl-fm'],
];
const ORDER = PLACES.map(([k]) => k), REST = 260, TUNE = 5000; // ms: a breath between two that follow each other, and how long the name of a song stays
/** what a message has to wait for */
export const URGENT = ['count', 'bust', 'gap', 'brake', 'sign'];
/** which one it is now. is = the one that stands there, gone = for how long it has had nothing to say, up = who wants to */
export function pick(is, gone, up) {
  const top = ORDER.find((k) => up[k]) || ''; if (top === is || !is) return top;
  if (up[is]) return top; // still there, but something more important came
  return URGENT.includes(top) || gone >= REST ? top : is === '' ? top : null; // null = nobody, for a moment
}
export const PHONE = '(max-aspect-ratio: 9/10), (max-height: 520px)';

/** root = the page of the game. tick(now, song): song = the name of what is playing, or nothing */
export function createBanner(root) {
  let is = '', at = 0, off = 0, song = null, left = 0; const has = {};
  return {
    /** must a message wait? */
    busy: () => URGENT.includes(root()?.dataset.say),
    tick(now, name) {
      const el = root(); if (!el || now - at < 100) return; const dt = Math.min(250, now - at); at = now;
      if (name !== song) { song = name; left = name ? TUNE : 0; } else if (el.dataset.say === 'music') left -= dt;
      for (const [k, q] of PLACES) has[k] = k === 'music' ? (left > 0 || !!el.querySelector('.rl-fm--wide')) && !!song : !!el.querySelector(q);
      off = has[is] ? 0 : off + dt; const p = pick(is, off, has); if (p) { is = p; off = 0; } const say = p || ''; if (p === '') is = '';
      if (el.dataset.say !== say) el.dataset.say = say;
      const chase = el.querySelector('.rl-heat.show') ? '1' : ''; if (el.dataset.chase !== chase) el.dataset.chase = chase;
    },
  };
}
