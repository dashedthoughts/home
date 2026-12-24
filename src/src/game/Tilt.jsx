// Tilt to steer, the part between the phone (lib/tilt.js) and the game: the switch, the bar, and who gets the wheel.
// On touch devices only. An iPhone asks for the sensor in a tap and nowhere else, so take() is called straight from one: the switch, Drive, Keep driving.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createTilt } from '../lib/tilt.js';
import { useAwake } from '../lib/awake.js';

export const WORDS = {
  label: 'Tilt to steer', how: 'Turn the phone like a wheel. However you hold it when the race starts is straight ahead.',
  refused: 'Motion was not allowed. The stick steers.', missing: 'No tilt sensor here. The stick steers.',
};

/**
 * want: the setting. driving: the road is yours (no pause, no menu, no results). input: () => the engine's input.
 * → { on: the tilt has the wheel, bar: for <Lean>, take(): in a tap, straight(): held like this is straight ahead, set(v): the switch, why: 'refused' | 'missing' | '' }
 */
export function useTilt({ touch, want, driving, input, onWant, onFail }) {
  const [state, setState] = useState('off'), bar = useRef(null), live = useRef({}), owed = useRef(''); live.current = { want: touch && want, driving, input, onWant, onFail };
  const tilt = useMemo(() => {
    const steer = (v) => { const L = live.current, i = L.input(), to = L.driving ? v : 0; if (i) i.axis = to; if (bar.current) bar.current.style.setProperty('--v', to.toFixed(3)); };
    return createTilt({ onAxis: steer, onState: (s) => { setState(s); if (s === 'on') steer(0); /* whatever the stick held is let go */ if (s === 'refused' || s === 'missing') { const L = live.current; L.onWant(false); if (L.driving) L.onFail(WORDS[s]); else owed.current = WORDS[s]; } } });
  }, []);
  useEffect(() => () => tilt.stop(), [tilt]);
  const straight = tilt.straight, on = touch && want && state === 'on';
  const take = useCallback(() => { if (live.current.want) tilt.start(); }, [tilt]);
  const set = useCallback((v) => { live.current.onWant(v); if (v) { owed.current = ''; tilt.start(); } else tilt.stop(); }, [tilt]);
  // the start, and every time you come back to the road. A no that came while the road was being laid is said here, where it can be read
  useEffect(() => { if (!driving) return; straight(); if (owed.current) { live.current.onFail(owed.current); owed.current = ''; } }, [driving, straight]);
  useAwake(on && driving); // nobody touches the glass for minutes
  return { on, bar, take, straight, set, why: state === 'refused' || state === 'missing' ? state : '' };
}

/** how far you steer: a thin line that fills from its middle. Written to directly, never through React */
export const Lean = ({ bar }) => <div className="rl-lean" ref={bar} aria-hidden="true"><i /></div>;

export function TiltSwitch({ tilt, checked, note }) {
  return (
    <>
      <label className="rl-switch"><span>{WORDS.label}</span><input type="checkbox" checked={!!checked} onChange={(e) => tilt.set(e.target.checked)} /><i aria-hidden="true" /></label>
      {(tilt.why || note) && <p className="rl-note" role="status">{tilt.why ? WORDS[tilt.why] : WORDS.how}</p>}
    </>
  );
}
