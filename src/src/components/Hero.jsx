import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Drive from './Drive.jsx';
import { jumpTo } from '../lib/scroll.js';
import { SITE } from '../data/content.js';

const KEY = 'nc2:drive'; // 'off': this visitor stopped the drive, and it stays stopped
const resting = () => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } };

// The first screen. build.mjs also renders this once into index.html, so it paints before any script arrives.
export default function Hero() {
  const box = useRef(null), panel = useRef(null);
  const [paused, setPaused] = useState(resting);
  const pause = () => { const on = !paused; setPaused(on); try { localStorage.setItem(KEY, on ? 'off' : 'on'); } catch { /* private mode */ } };
  // the speed is written straight into the page a few times a second: nothing else up here has to be drawn again for it
  const kmh = useRef(null), heat = useRef(null);
  const setSpeed = useCallback((v) => { if (!kmh.current) return; kmh.current.textContent = `${v} KM/H`; heat.current.style.transform = `scaleX(${Math.max(0.1, Math.min(1, (v - 120) / 60)).toFixed(2)})`; }, []);

  // On a tall window that is not a phone the words fill the lower part: the film takes the gap above them (--words, site.css)
  useEffect(() => {
    const aim = () => { if (box.current && panel.current) box.current.style.setProperty('--words', `${panel.current.offsetTop}px`); };
    aim();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(aim);
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  return (
    <header className="hero" ref={box}>
      <Drive
        className="hero__canvas"
        onSpeed={setSpeed}
        paused={paused}
        label="Animated backdrop: a courier car on autopilot, past Tokyo Tower and over the harbour bridge at night"
      />
      <div className="hero__shade" aria-hidden="true" />

      <div className="hero__panel" ref={panel}>
        <blockquote className="hero__quote">
          &ldquo;Aut viam inveniam aut faciam.&rdquo;
          <cite>~ Hannibal // find a way, or make one</cite>
        </blockquote>
        <p className="hud-label hero__hi">
          <span className="caret-mark">&gt;</span> HELLO THERE, I&apos;M<span className="caret">_</span>
        </p>
        <h1 className="hero__name" aria-label="Anuraag Dash">
          {'ANURAAG DASH'.split(' ').map((w, wi) => (
            <span className="hero__word" key={wi}>
              {w.split('').map((c, ci) => (
                <span className="hero__ch" key={ci} style={{ '--d': `${(wi * 7 + ci) * 45}ms` }} aria-hidden="true">
                  {c}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <p className="hero__sub">
          Marketer, math-head, and resident Ferrari wonk. Brand wiz and traveling salesman (pun intended) at{' '}
          <b>
            <img
              className="inline-brand"
              loading="lazy" // not on this page's bill when somebody arrives at another one, and the film does not wait for it
              src="https://cdn.simpleicons.org/unilever/00A0DF"
              alt=""
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />{' '}
            Unilever
          </b>
          . Scaled Reddit&apos;s <b>r/memes</b> from 15.9M to <b>35.4M members</b>. <b>ISB</b> MBA grad and recovering
          engineer.
        </p>
        <div className="btn-row">
          <a className="btn btn--signal" href={`mailto:${SITE.email}`}>
            PING ME <span className="btn__k">↗</span>
          </a>
          <a className="btn btn--ghost" href="#work" onClick={(e) => { e.preventDefault(); jumpTo('work'); }}>
            <span className="on-wide">OPEN CASE FILES ↓</span><span className="on-phone">CASE FILES</span>
          </a>
          <Link className="btn btn--data" to="/play">
            <span className="on-wide">PLAY REDLINE ▸</span><span className="on-phone">REDLINE</span>
          </Link>
        </div>
      </div>

      <aside className="hero__tele" aria-label="Backdrop telemetry">
        <span>{paused ? 'PAUSED' : 'AUTOPILOT'}</span>
        <b ref={kmh}>0 KM/H</b>
        <span className="heatbar heatbar--sm">
          <i ref={heat} style={{ width: '100%', transform: 'scaleX(0)', transformOrigin: '0 50%' }} />
        </span>
        <Link to="/play">TAKE THE WHEEL ›</Link>
        <button type="button" className="hero__pause" onClick={pause} aria-label={paused ? 'Start the drive' : 'Pause the drive'} title={paused ? 'Start the drive' : 'Pause the drive'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? 'M8 5l11 7-11 7z' : 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z'} /></svg>
        </button>
      </aside>
    </header>
  );
}
