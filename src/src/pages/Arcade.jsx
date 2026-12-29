import Nav from '../components/Nav.jsx';
import Posters from '../components/Posters.jsx';
import useReveal from '../lib/useReveal.js';
import { GAMES } from '../games/registry.js';
import { Link } from 'react-router-dom';
import { useTitle } from '../lib/title.js';

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'], games = GAMES.filter((g) => !g.toy).length;
const THERE = `${COUNT[games] || games} games${games < GAMES.length ? ' and a record player' : ''}`;

// The arcade hall: the games' own pictures from wall to wall.
export default function Arcade() {
  useTitle('Arcade · Anuraag Dash');
  useReveal();
  return (
    <main id="content" className="arcade">
      <Nav />
      <header className="arcade__head">
        <h1 className="arcade__title"><span className="sr-only">ARCADE</span><span aria-hidden="true">{[...'ARCADE'].map((c, n) => <i key={n} style={{ '--n': n }}>{c}</i>)}</span></h1>
        <p className="arcade__lede">{THERE}, all built for this site. Nothing to install.</p>
      </header>
      <Posters />
      <Link to="/chhat" className="footbar"><b><span lang="hi">छत</span> · Chhat</b><span>A year on an Indian terrace in 24 seconds</span><em>WATCH ▸</em></Link>
    </main>
  );
}
