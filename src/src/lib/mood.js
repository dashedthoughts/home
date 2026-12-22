import { useEffect, useState } from 'react';
import { getMood, setMood } from './store.js';

// STREET or OUTRUN. The switch sits in the nav on wide screens and in the footer terminal on phones;
// the event keeps both, and the hero's city, in step.
export function useMood() {
  const [mood, setM] = useState(getMood);
  useEffect(() => {
    const on = (e) => setM(e.detail);
    window.addEventListener('nc2:mood', on);
    return () => window.removeEventListener('nc2:mood', on);
  }, []);
  const toggle = () => {
    const next = mood === 'street' ? 'outrun' : 'street';
    document.documentElement.dataset.mood = next;
    setMood(next);
    window.dispatchEvent(new CustomEvent('nc2:mood', { detail: next }));
  };
  return [mood, toggle];
}
