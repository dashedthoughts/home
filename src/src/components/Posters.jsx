import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { GAMES } from '../games/registry.js';
import { LARGE } from '../games/big.js';
import { stock } from '../lib/stock.js';

// The hall: every game's own picture from wall to wall, its name on it, one word to press. How large each picture stands on the screen, for sizes=:
// a picture covers its poster, so a tall poster needs a wider one than the poster is. One large, then two by two (arcade.css, .hall).
const UPRIGHT = '(max-width: 760px) and (orientation: portrait)';
const LEAD = `${UPRIGHT} 200vw, 100vw`, PAIR = `${UPRIGHT} 190vw, max(62vw, 128vh)`;

export default function Posters() {
  const hall = useRef(null);
  useEffect(() => stock(hall.current), []); // the games somebody stands in front of come while he reads
  return (
    <div ref={hall} className="hall">
      {GAMES.map((g, i) => (
        <Link key={g.id} data-game={g.id} to={g.route || `/arcade/${g.id}`} className="poster reveal" style={{ '--accent': g.accent }}>
          <span className="poster__pic" aria-hidden="true">
            <img
              src={`media/arcade/${g.id}-960.webp`} srcSet={`media/arcade/${g.id}-480.webp 480w, media/arcade/${g.id}-960.webp 960w${LARGE.includes(g.id) ? `, media/arcade/${g.id}-1920.webp 1920w` : ''}`}
              sizes={i ? PAIR : LEAD} width={1920} height={1080} alt="" decoding="async" {...(i ? { loading: 'lazy' } : { fetchpriority: 'high' })}
              onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          </span>
          <span className="poster__words">
            <b className="poster__name">{g.title}</b>
            <span className="poster__line">{g.tagline}</span>
            <span className="poster__go">PLAY ▸</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
