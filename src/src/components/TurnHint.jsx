import { useEffect, useState } from 'react';
import useMedia from '../lib/useMedia.js';

const KEY = 'nc2:turned';
const seen = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
const note = () => { try { localStorage.setItem(KEY, '1'); } catch { /* private mode: it may come once more */ } };

/** The one line about turning the phone, for all games together: on a touch screen held upright, on a title or menu, never
    while playing. It goes on its button, on the first touch anywhere else, or when the phone is turned, and does not come back.
    It takes its own place in the menu's column, so it lies over nothing. */
export default function TurnHint({ className = '' }) {
  const upright = useMedia('(max-width: 760px) and (orientation: portrait) and (pointer: coarse)');
  const [open, setOpen] = useState(() => !seen()), show = open && upright;
  useEffect(() => {
    if (!show) return undefined;
    const done = () => { note(); setOpen(false); }, side = matchMedia('(orientation: landscape)');
    // after the press that made it go, so nothing moves away under a finger
    const press = () => setTimeout(done, 350);
    window.addEventListener('pointerup', press); window.addEventListener('click', press); side.addEventListener('change', done);
    return () => { window.removeEventListener('pointerup', press); window.removeEventListener('click', press); side.removeEventListener('change', done); };
  }, [show]);
  if (!show) return null;
  return (
    <p className={`turnhint ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="8" height="14" rx="1.6" /><path d="M14 20h5a1.6 1.6 0 0 0 1.6-1.6V13M15 5.5a6 6 0 0 1 4.6 4.6M20.8 8l-1.2 2.4-2.3-1.2" /></svg>
      <span>Plays either way. More room on its side.</span>
      <button type="button" aria-label="Close this line">×</button>
    </p>
  );
}
