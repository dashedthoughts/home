import { lazy, useEffect, useLayoutEffect } from 'react';
import { painted } from '../lib/chunks.js';
import GameFrame from '../components/GameFrame.jsx';
import { getRaceConfig } from '../lib/store.js';
import { stillFor } from '../game/still.js';

// The game, its map and its HUD load only when someone comes here, so the rest of the site stays light.
const Shell = lazy(async () => { if (!document.getElementById('still')) await painted(); import('../game/engine.js').catch(() => {}); return import('../game/Shell.jsx'); }); // both at once: the menu does not have to come first for the city to be fetched
/** before the menu itself has come: the same picture it will stand on, so the page is never black */
function First() { const { map } = getRaceConfig(); return <main className="rl"><div className="rl-still" style={stillFor(map)} aria-hidden="true" /></main>; }
export default function Play() {
  useEffect(() => document.getElementById('still')?.remove(), []); // the same picture again, put there by the head of the page before any script had come
  // Every other page draws under the notch and keeps clear of it by itself (tokens.css: --sl --sr --st --sb). This game's screens hug the edges
  // (play.css), so here the browser keeps the notch and the home bar free. Take this out when play.css uses those four.
  useLayoutEffect(() => {
    const m = document.querySelector('meta[name=viewport]'), was = m?.content; if (!was) return undefined;
    m.content = was.replace(/,\s*viewport-fit=cover/, '');
    return () => { m.content = was; };
  }, []);
  return <GameFrame first={<First />}><Shell /></GameFrame>;
}
