import Nav from '../components/Nav.jsx';
import Cabinets from '../components/Cabinets.jsx';
import useReveal from '../lib/useReveal.js';
import { GAMES } from '../games/registry.js';
import PieceCard from '../components/PieceCard.jsx';
import { useTitle } from '../lib/title.js';

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'], games = GAMES.filter((g) => !g.toy).length;
const THERE = `${COUNT[games] || games} games${games < GAMES.length ? ' and a record player' : ''}`;

// The arcade floor: one cabinet per game.
export default function Arcade() {
  useTitle('Arcade · Anuraag Dash');
  useReveal();
  return (
    <main id="content" className="arcade">
      <Nav />
      <header className="arcade__head">
        <p className="hud-label">// BASEMENT LEVEL · ゲームセンター</p>
        <h1 className="arcade__title">ARCADE</h1>
        <p className="arcade__lede arcade__lede--short">{THERE}, all built for this site. Nothing to install: just touch and play.</p>
        <p className="arcade__lede arcade__lede--long">
          {THERE}, all original, all built for this site. They run in the browser
          with nothing to install: keyboard on a laptop, touch on a phone. Each one loads on its own, so this page stays light.
        </p>
      </header>
      <Cabinets first />
      <section className="pieces" aria-label="Pieces">
        <p className="pieces__label"><span>// PIECES · NOT GAMES, JUST TO WATCH</span><span>01</span></p>
        <PieceCard />
      </section>
    </main>
  );
}
