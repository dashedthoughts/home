import { lazy, useLayoutEffect } from 'react';
import GameFrame from '../components/GameFrame.jsx';

// The game, its map and its HUD load only when someone comes here, so the rest of the site stays light.
const Shell = lazy(() => { import('../game/engine.js').catch(() => {}); return import('../game/Shell.jsx'); }); // both at once: the menu does not have to come first for the city to be fetched
export default function Play() {
  // Every other page draws under the notch and keeps clear of it by itself (tokens.css: --sl --sr --st --sb). This game's screens hug the edges
  // (play.css), so here the browser keeps the notch and the home bar free. Take this out when play.css uses those four.
  useLayoutEffect(() => {
    const m = document.querySelector('meta[name=viewport]'), was = m?.content; if (!was) return undefined;
    m.content = was.replace(/,\s*viewport-fit=cover/, '');
    return () => { m.content = was; };
  }, []);
  return <GameFrame id="redline"><Shell /></GameFrame>;
}
