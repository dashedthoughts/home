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
 * → { on: the tilt has the wheel, bar: for <Lean>, take(): in a tap, straight(): held like this is straight ahead, set(v): the switch, note: why it is off again, to be read beside the stick until heard(), why: 'refused' | 'missing' | '' }
 */
export function useTilt({ touch, want, driving, input, onWant }) {
  const [state, setState] = useState('off'), [note, setNote] = useState(''), bar = useRef(null), live = useRef({}); live.current = { want: touch && want, driving, input, onWant };
  const tilt = useMemo(() => {
    const steer = (v) => { const L = live.current, i = L.input(), to = L.driving ? v : 0; if (i) i.axis = to; if (bar.current) bar.current.style.setProperty('--v', to.toFixed(3)); };
    return createTilt({ onAxis: steer, onState: (s) => { setState(s); if (s === 'on') steer(0); /* whatever the stick held is let go */ if (s === 'refused' || s === 'missing') { live.current.onWant(false); setNote(WORDS[s]); } } });
  }, []);
  useEffect(() => () => tilt.stop(), [tilt]);
  const straight = tilt.straight, on = touch && want && state === 'on';
  const take = useCallback(() => { if (live.current.want) tilt.start(); }, [tilt]);
  const set = useCallback((v) => { live.current.onWant(v); setNote(''); if (v) tilt.start(); else tilt.stop(); }, [tilt]);
  // the start, and every time you come back to the road
  useEffect(() => { if (driving) straight(); }, [driving, straight]);
  useAwake(on && driving); // nobody touches the glass for minutes
  return { on, bar, take, straight, set, note, heard: () => note && setNote(''), why: state === 'refused' || state === 'missing' ? state : '' };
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
