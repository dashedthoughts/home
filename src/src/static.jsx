// Run by build.mjs, never shipped: the nav and the hero as plain HTML for index.html, and the bar alone for a deep link.
import { renderToStaticMarkup } from 'react-dom/server.browser';
import { StaticRouter } from 'react-router-dom/server';
import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';

const still = (at, page) => renderToStaticMarkup(<StaticRouter location={at}>{page}</StaticRouter>).replace(/href="\//g, 'href="#/');
export default still('/', <main id="content" className="home"><Nav /><Hero /></main>);
export const bar = still('/arcade', <main><Nav /></main>);
