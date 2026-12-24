import { Suspense, createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import GameCover from './GameCover.jsx';
import { lendEsc } from '../lib/fullscreen.js';

const Frame = createContext(null);

/** What every game stands in: its cabinet's picture until it is there, Alt+Enter, and Esc for its pause menu.
    The picture goes when the game's code has arrived, or, if the game draws <Loading />, when that goes away.
    A game with an opening picture of its own hands it in as `first` and gets no cover. */
export default function GameFrame({ id, first = null, children }) {
  const [waits, setWaits] = useState(0), [here, setHere] = useState(false), [step, setStep] = useState(0), [away, setAway] = useState(false);
  const frame = useMemo(() => ({ hold: () => { setWaits((n) => n + 1); return () => setWaits((n) => n - 1); }, setStep }), []);
  useEffect(lendEsc, []);
  const gone = here && !waits;
  useEffect(() => { if (!gone) { setAway(false); return undefined; } const t = setTimeout(setAway, 900, true); return () => clearTimeout(t); }, [gone]);
  return (
    <Frame.Provider value={frame}>
      <Suspense fallback={first}>{children}<Arrived tell={setHere} /></Suspense>
      {!first && !away && <GameCover id={id} gone={gone} step={step} />}
    </Frame.Provider>
  );
}

// inside the same Suspense as the game: it is there when the game is. Two pictures later the game has drawn its first one
function Arrived({ tell }) {
  useEffect(() => { let r = requestAnimationFrame(() => { r = requestAnimationFrame(() => tell(true)); }); return () => { cancelAnimationFrame(r); tell(false); }; }, [tell]);
  return null;
}

/** draw this while a game is still getting ready: the cabinet's picture stays up until it is gone.
    step 0 to 1 if the game knows how far it is, else the line moves by itself */
export function Loading({ step = 0 }) {
  const f = useContext(Frame);
  useLayoutEffect(() => f?.hold(), [f]);
  useEffect(() => { f?.setStep(step); }, [f, step]);
  return null;
}
