import { Component, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { InkDefs } from './components/Comic.jsx';
import ScrollKeeper from './components/ScrollKeeper.jsx';
import { gameById } from './games/registry.js';
import { coverOf } from './components/GameCover.jsx';
import { later, refresh } from './lib/chunks.js';
import { opening } from './lib/stock.js';

// Every page is its own chunk, so a deep link fetches that page and not the home page too.
const Home = later('', () => import('./pages/Home.jsx'));
const Project = later('p', () => import('./pages/Project.jsx'));
const System = later('system', () => import('./pages/System.jsx'));
const Chill = later('chill', () => import('./pages/Chill.jsx'), 'chill');
const Arcade = later('arcade', () => import('./pages/Arcade.jsx'));
const Chhat = later('chhat', () => import('./pages/Chhat.jsx'));
const Records = later('records', () => import('./pages/Records.jsx'));
const Speed = later('speed', () => import('./pages/Speed.jsx'), 'speed');
const Play = later('play', () => import('./pages/Play.jsx'), 'play');
const hosts = {}; // one per game: the host page is the same, the sheet is not
const hostFor = (id) => (hosts[id] ||= later(id, () => import('./pages/GameHost.jsx'), id));
function Game() { const Host = hostFor(useParams().id); return <Host />; }

/** the page behind an address, fetched ahead. how: 'now' it is about to be drawn, 'near' somebody is pointing at it, 'soon' just in case.
    A game's own code comes too, but only as far as the browser's store: unpacking an engine takes a moment in which nothing on the page moves, and that belongs after the click */
export function warm(path, how = 'soon') {
  const [a, b] = path.split(/[?#]/)[0].split('/').filter(Boolean), near = how === 'near', now = how === 'now';
  const go = (p) => p.catch(() => {}), game = a === 'arcade' && gameById(b)?.load ? b : ''; // the click will ask again, and that one is looked after. /play stands on a picture of its own (still.js), so the cabinet's is not fetched for it
  if (game && (near || now)) new Image().src = coverOf(game);
  if (a === 'play') { if (near || now) new Image().src = opening(); return go(Play.preload(now)); }
  if (a === 'arcade' && b) { const g = gameById(b); if (g?.route) return warm(g.route, how); return go(hostFor(b).preload(now)); }
  if (a === 'p' && b) return go(Project.preload().then((m) => { if (near) m.ahead(b); }));
  return go(({ system: System, chill: Chill, arcade: Arcade, chhat: Chhat, speed: Speed, records: Records }[a] || (!a || ['work', 'memes', 'photos', 'contact', 'content'].includes(a) ? Home : Project)).preload(now));
}

// A page that fails to load or to draw must not leave an empty screen.
class Net extends Component {
  state = { lost: false };
  static getDerivedStateFromError() { return { lost: true }; }
  componentDidCatch() { refresh(); }
  componentDidUpdate(prev) { if (this.state.lost && prev.at !== this.props.at) this.setState({ lost: false }); }
  render() {
    if (!this.state.lost) return this.props.children;
    return (
      <main id="content" className="project project--404">
        <p className="hud-label">// SIGNAL LOST</p>
        <h1 className="project__title">THIS PAGE DID NOT LOAD</h1>
        <p className="project__lost">The connection may have dropped. Try once more.</p>
        <div className="project__ways">
          <button type="button" className="btn btn--signal" onClick={() => window.location.reload()}>TRY AGAIN</button>
          <a className="btn btn--ghost" href="#/">GO HOME</a>
        </div>
      </main>
    );
  }
}

export default function App() {
  return (
    <>
    <InkDefs />
    <Net at={useLocation().pathname}>
    <Suspense fallback={<main id="content" className="arcade" />}>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/p/:slug" element={<Project />} />
      <Route path="/play" element={<Play />} />
      <Route path="/system" element={<System />} />
      <Route path="/chill" element={<Chill />} />
      <Route path="/arcade" element={<Arcade />} />
      <Route path="/speed" element={<Speed />} />
      <Route path="/records" element={<Records />} />
      <Route path="/chhat" element={<Chhat />} />
      <Route path="/arcade/:id" element={<Game />} />
      <Route path="/workshop/:id" element={<Game />} />
      {/* bare #work, #memes... (middle-click, copied links) mean a section of home */}
      {['work', 'memes', 'photos', 'contact', 'content'].map((id) => (
        <Route key={id} path={`/${id}`} element={<Navigate to={{ pathname: '/', hash: `#${id}` }} replace />} />
      ))}
      <Route path="*" element={<Project />} />
    </Routes>
    </Suspense>
    </Net>
    <ScrollKeeper />
    </>
  );
}
