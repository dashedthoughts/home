import { useCallback, useEffect, useRef, useState } from 'react';
import { thrown, stageOf, IN } from './line.js';

// The switch between the two lobbies, thrown: the page follows the clock of the picture (engine.js, changing), so both say the same on a slow machine too.
// Nothing of your settings is touched before the picture is black: at 500 ms they change places, in one frame.
export function useLine({ kept, set, eng, front, shut, calm, close }) {
  const [act, setAct] = useState(null), now = useRef(null), raf = useRef(0); now.current = { kept, shut, calm }; // act: { way: 1 in, -1 out, n: how many of the steps are done }
  const swap = useCallback(() => { const next = thrown(now.current.kept); now.current.kept = next; front.line(next.line.on, next); set(next); }, [front, set]);
  const throwIt = useCallback(() => {
    if (raf.current) { eng()?.hurry(); return; } const { kept: k, shut: no, calm: still } = now.current; if (no || !eng()) return; const way = k.line.on ? -1 : 1; close();
    if (still) { eng().struck(); swap(); return; } eng().lobby(way); setAct({ way, n: 0 }); let n = 0, done = false;
    const end = () => { cancelAnimationFrame(raf.current); raf.current = 0; for (const e of ['pointerdown', 'keydown']) window.removeEventListener(e, quick, true); setAct(null); }, quick = () => eng()?.hurry();
    const look = () => {
      raf.current = requestAnimationFrame(look); const g = eng(), t = g?.changing ?? 1e6, m = stageOf(t, way); // no clock: the card was reset in the middle of it. Then it is simply done
      if (m > 0 && !done) { done = true; swap(); } if (m !== n) { n = m; setAct({ way, n }); if (way > 0 && m === IN.length) navigator.vibrate?.(20); }
      if (t >= (way > 0 ? 2700 : 1200)) { g?.lobby(0); end(); }
    };
    for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, quick, true); raf.current = requestAnimationFrame(look);
  }, [eng, swap, close]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const on = act ? act.way > 0 : !!kept.line.on, name = !act ? '' : act.way > 0 ? (act.n ? '' : 'rl--sw-out') : ['rl--sw-leave', 'rl--sw-dark', 'rl--sw-back'][act.n] || '';
  return { on, acting: !!act, swapped: !!act?.n /* the settings of the other world are in force, the picture is still coming */, stage: act && act.way > 0 ? Math.max(0, act.n - 1) : 5, name, throwIt, flying: () => !!raf.current /* at once, before the page has been drawn again */ };
}
