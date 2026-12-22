import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

// Phones only: the whole site within reach of a thumb. On home it follows the section you are reading.
const TABS = [
  { id: 'work', label: 'Work', d: 'M3 7h6l2 2h10v10H3z' },
  { id: 'arcade', label: 'Play', d: 'M6 4l14 8-14 8z' },
  { id: 'memes', label: 'Memes', d: 'M4 4h16v12h-9l-4 4v-4H4zM8.5 9v1.6M15.5 9v1.6M9 12.6c2 1.6 4 1.6 6 0' },
  { id: 'photos', label: 'Photos', d: 'M3 7h4l2-3h6l2 3h4v13H3zM12 9.5a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2z' },
  { id: 'contact', label: 'Chat', d: 'M3 5h18v14H3zM3 6l9 7 9-7' },
];

export default function Dock() {
  const { pathname } = useLocation();
  const home = pathname === '/';
  const [on, setOn] = useState('');
  useEffect(() => {
    if (!home) { setOn(pathname.startsWith('/arcade') ? 'arcade' : pathname.startsWith('/p/') ? 'work' : ''); return undefined; }
    const els = TABS.map((t) => document.getElementById(t.id)).filter(Boolean);
    let q = 0;
    const read = () => { q = 0; const y = window.innerHeight * 0.45; let k = ''; for (const e of els) if (e.getBoundingClientRect().top < y) k = e.id; if (window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 40) k = 'contact'; setOn(k); };
    const ask = () => { if (!q) q = requestAnimationFrame(read); };
    read(); window.addEventListener('scroll', ask, { passive: true });
    return () => { window.removeEventListener('scroll', ask); if (q) cancelAnimationFrame(q); };
  }, [home, pathname]);
  const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return (
    <nav className="dock" aria-label="Sections">
      {TABS.map((t) => (
        <Link key={t.id} to={{ pathname: '/', hash: `#${t.id}` }} className={on === t.id ? 'is-on' : ''} aria-current={on === t.id ? 'true' : undefined}
          onClick={(e) => { if (!home) return; e.preventDefault(); document.getElementById(t.id)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.d} /></svg><span>{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}
