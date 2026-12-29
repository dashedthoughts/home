import { lazy, useEffect, useMemo } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { benchById, gameById } from '../games/registry.js';
import { painted } from '../lib/chunks.js';
import GameFrame from '../components/GameFrame.jsx';

// Full-screen host for one arcade game. The game owns everything inside .gamehost__stage; what all games share is in GameFrame.
export default function GameHost() {
  const { id } = useParams();
  const nav = useNavigate();
  const bench = useLocation().pathname.startsWith('/workshop/'), g = (bench ? benchById : gameById)(id); // bench: off the floor, being worked on
  const Game = useMemo(() => (g && g.load ? lazy(window.__game0 === id ? g.load : () => painted().then(g.load)) : null), [g, id]);
  useEffect(() => {
    document.documentElement.classList.add('is-gaming');
    const t = document.title;
    if (g) document.title = `${g.title} · Arcade · Anuraag Dash`;
    return () => { document.documentElement.classList.remove('is-gaming'); document.title = t; };
  }, [g]);
  if (g && g.route && !Game) return <Navigate to={g.route} replace />; // e.g. /arcade/redline lives at /play
  if (!g || !Game) return <Navigate to="/arcade" replace />; // unknown cabinet: show the whole arcade
  return (
    <main id="content" className="gamehost" style={{ '--accent': g.accent }}>
      <div className="gamehost__stage">
        <GameFrame id={id}><Game onExit={() => nav('/arcade')} /></GameFrame>
      </div>
    </main>
  );
}
