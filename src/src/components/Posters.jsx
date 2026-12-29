import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { GAMES } from '../games/registry.js';
import { LARGE } from '../games/big.js';
import { stock } from '../lib/stock.js';

// The floor: every game at once on one screen, the first one large (arcade.css, .hall). sizes=: how wide each picture is drawn to cover its place.
const UPRIGHT = '(max-width: 760px), (orientation: portrait)';
const LEAD = `${UPRIGHT} 100vw, 90vw`, REST = `${UPRIGHT} 60vw, 40vw`;

export default function Posters() {
  const hall = useRef(null);
  useEffect(() => stock(hall.current), []); // the games somebody stands in front of come while he reads
  return (
    <div ref={hall} className="hall">
      {GAMES.map((g, i) => (
        <Link key={g.id} data-game={g.id} to={g.route || `/arcade/${g.id}`} className="poster" style={{ '--accent': g.accent }}>
          <span className="poster__pic" aria-hidden="true">
            <img
              src={`media/arcade/${g.id}-960.webp`} srcSet={`media/arcade/${g.id}-480.webp 480w, media/arcade/${g.id}-960.webp 960w${LARGE.includes(g.id) ? `, media/arcade/${g.id}-1920.webp 1920w` : ''}`}
              sizes={i ? REST : LEAD} width={1920} height={1080} alt="" decoding="async" {...(i ? {} : { fetchpriority: 'high' })}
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
