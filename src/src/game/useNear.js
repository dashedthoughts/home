import { useEffect } from 'react';

/** the pause mark of the race of light: there while a mouse moves or a finger touches the picture, and gone again after this long */
export const NEAR = 1500;
// Said on the root itself (data-near), so the page is not drawn anew for it. A finger on the controls does not count: it is there all the time.
export function useNear(root, on) {
  useEffect(() => {
    const n = root.current; if (!on || !n) return undefined; let t = 0, x = null, y = null;
    const show = () => { n.dataset.near = '1'; clearTimeout(t); t = setTimeout(() => { delete n.dataset.near; }, NEAR); };
    const move = (e) => { if (e.pointerType !== 'mouse') return; const was = x !== null && Math.hypot(e.clientX - x, e.clientY - y) > 2; if (x === null || was) { x = e.clientX; y = e.clientY; } if (was) show(); };
    const down = (e) => { if (e.pointerType === 'mouse' || !e.target.closest?.('.rl-touch button, .rl-touch [role=slider], .rl-stick, .rl-touch__zone')) show(); };
    window.addEventListener('pointermove', move, { passive: true }); window.addEventListener('pointerdown', down, { passive: true });
    return () => { clearTimeout(t); delete n.dataset.near; window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', down); };
  }, [root, on]);
}
