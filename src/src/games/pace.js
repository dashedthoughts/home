// Screens of 144, 165 or 240 pictures a second: every second one is enough, and the machine has twice the time for it. Below that every one is drawn.
export function makePace() {
  let last = 0, ema = 16, odd = false;
  return (now) => { const d = now - last; last = now; if (d > 0 && d < 100) ema += (d - ema) * 0.05; odd = !odd; return ema > 7.4 || odd; };
}
// Between two stretches of a long job: the page gets to draw, scroll and answer a key first.
export const breathe = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((go) => { setTimeout(go, 0); }));
