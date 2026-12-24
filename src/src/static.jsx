// Run by build.mjs, never shipped: the nav and the hero as plain HTML for index.html, the bar alone for a deep link, and the
// picture in front of each game for somebody who arrives straight at one.
import { renderToStaticMarkup } from 'react-dom/server.browser';
import { StaticRouter } from 'react-router-dom/server';
import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';
import GameCover from './components/GameCover.jsx';
import { GAMES } from './games/registry.js';

const still = (at, page) => renderToStaticMarkup(<StaticRouter location={at}>{page}</StaticRouter>).replace(/href="\//g, 'href="#/');
export default still('/', <main id="content" className="home"><Nav /><Hero /></main>);
export const bar = still('/arcade', <main><Nav /></main>);
export const covers = Object.fromEntries(GAMES.map((g) => [g.id, renderToStaticMarkup(<GameCover id={g.id} />)]));
