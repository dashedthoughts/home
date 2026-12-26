import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { board, filmNow, TALL } from '../lib/ride.js';

const useNow = typeof window === 'undefined' ? useEffect : useLayoutEffect; // build.mjs draws this once too

// The home page's drive: past the Tower and over the bridge, out of a tunnel and into the next, filmed out of the game itself (tools/film), one exact
// picture at a time, in one take that ends where it begins. A film starts at once on any graphics chip; the engine is only fetched where somebody drives.
// lib/ride.js does the rest. onSpeed(km/h) five times a second
export default function Drive({ className = '', label, paused = false, onSpeed }) {
  const box = useRef(null), film = useRef(null), now = useRef({}); now.current = { paused, onSpeed };
  const [name, setName] = useState(() => (typeof window === 'undefined' ? '' : filmNow()));
  useEffect(() => {
    const q = window.matchMedia(TALL), look = () => setName(filmNow()); look();
    q.addEventListener('change', look); window.addEventListener('nc2:mood', look);
    return () => { q.removeEventListener('change', look); window.removeEventListener('nc2:mood', look); };
  }, []);
  useNow(() => {
    const r = film.current = board(box.current, name, now.current.paused); r.onSpeed = (k) => now.current.onSpeed?.(k);
    return () => { film.current = null; r.end(); };
  }, [name]);
  useEffect(() => { film.current?.pause(paused); }, [paused]);
  return <div ref={box} className={`drive ${className}`} role="img" aria-label={label} />;
}
