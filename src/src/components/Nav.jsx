import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SITE } from '../data/content.js';
import { getMood, setMood } from '../lib/store.js';
import Logo from './Logo.jsx';
import Dock from './Dock.jsx';

const LINKS = [
  { href: '#work', label: 'CASE FILES' },
  { href: '#memes', label: 'MEMES' },
  { href: '#photos', label: 'PHOTOS' },
  { href: '#contact', label: 'CONTACT' },
];

export default function Nav() {
  const { pathname } = useLocation();
  const home = pathname === '/';
  const [mood, setM] = useState(getMood());
  const row = useRef(null);

  // mark the link row when it overflows so CSS can fade its end
  useEffect(() => {
    const el = row.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    // leave the fade's own 28px padding out, or the row would stay 'over' once it fits
    const check = () => { const pad = el.classList.contains('is-over') ? 28 : 0; el.classList.toggle('is-over', el.scrollWidth - pad > el.clientWidth + 2); };
    const ro = new ResizeObserver(check);
    ro.observe(el);
    check();
    document.fonts?.ready.then(check);
    return () => ro.disconnect();
  }, [home]);

  const skip = (e) => {
    e.preventDefault();
    const main = document.querySelector('main');
    const target = main?.querySelector('h1, h2') || main;
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  };

  const jump = (e, id) => {
    e.preventDefault();
    document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
  };
  const toggleMood = () => {
    const next = mood === 'street' ? 'outrun' : 'street';
    document.documentElement.dataset.mood = next;
    setMood(next);
    setM(next);
    window.dispatchEvent(new CustomEvent('nc2:mood', { detail: next }));
  };

  return (<>
    <nav className="nav" aria-label="Main">
      <a className="skip-link" href="#content" onClick={skip}>Skip to content</a>
      <Link to="/" className="nav__brand" aria-label="Anuraag Dash, home">
        <Logo size={38} />
        <span className="nav__word">
          <b>ANURAAG DASH</b>
          <i>● ONLINE · NIGHT BUILD</i>
        </span>
      </Link>
      <div className="nav__links" ref={row}>
        {home ? (
          LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={(e) => jump(e, l.href)}>
              {l.label}
            </a>
          ))
        ) : (
          <Link to="/">← HOME</Link>
        )}
        <Link to="/play" className="nav__play">
          REDLINE ▸
        </Link>
        <Link to="/arcade" className="nav__arcade">
          ARCADE ◆
        </Link>
        <Link to="/chill" className="nav__chill">
          NIGHT SHIFT ☾
        </Link>
        <a href={SITE.resume} target="_blank" rel="noreferrer" className="nav__ext">
          RESUME
        </a>
        <a href={SITE.linkedin} target="_blank" rel="noreferrer" className="nav__ext">
          LINKEDIN
        </a>
      </div>
      <button
          type="button"
          className="nav__mood"
          onClick={toggleMood}
          aria-pressed={mood === 'outrun'}
          title="Switch mood: Street (Midnight Tokyo) or Outrun (sunset synthwave)"
        >
          <span className="nav__moodk">MOOD: </span>{mood.toUpperCase()}
        </button>
    </nav>
    {pathname !== '/chill' && <Dock />}
  </>);
}
