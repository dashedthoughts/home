import { lazy, Suspense, useEffect } from 'react';
import { getRaceConfig } from '../lib/store.js';
import { stillFor } from '../game/still.js';

// The game, its map and its HUD load only when someone comes here, so the rest of the site stays light.
const Shell = lazy(() => { import('../game/engine.js').catch(() => {}); return import('../game/Shell.jsx'); }); // both at once: the menu does not have to come first for the city to be fetched
/** before the menu itself has come: the same picture it will stand on, so the page is never black */
function First() { const { map } = getRaceConfig(); return <main className="rl"><div className="rl-still" style={stillFor(map)} aria-hidden="true" /></main>; }
export default function Play() {
  useEffect(() => document.getElementById('still')?.remove(), []); // the same picture again, put there by the head of the page before any script had come
  return <Suspense fallback={<First />}><Shell /></Suspense>;
}
