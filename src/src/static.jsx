// Run by build.mjs, never shipped: the nav and the hero as plain HTML for index.html.
import { renderToStaticMarkup } from 'react-dom/server.browser';
import { StaticRouter } from 'react-router-dom/server';
import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';

export default renderToStaticMarkup(
  <StaticRouter location="/"><main id="content" className="home"><Nav /><Hero /></main></StaticRouter>,
).replace(/href="\//g, 'href="#/');
