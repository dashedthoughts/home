import { lazy, Suspense } from 'react';

// The game, its map and its HUD load only when someone comes here, so the rest of the site stays light.
const Shell = lazy(() => import('../game/Shell.jsx'));
export default function Play() {
  return <Suspense fallback={<main className="rl" />}><Shell /></Suspense>;
}
