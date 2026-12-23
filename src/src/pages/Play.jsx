import { lazy, Suspense } from 'react';

// The game, its map and its HUD load only when someone comes here, so the rest of the site stays light.
const Shell = lazy(() => { import('../game/engine.js').catch(() => {}); return import('../game/Shell.jsx'); }); // both at once: the menu does not have to come first for the city to be fetched
export default function Play() {
  return <Suspense fallback={<main className="rl" />}><Shell /></Suspense>;
}
