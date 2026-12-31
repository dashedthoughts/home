// THE SOUNDS OF THE RACE OF LIGHT: a few clean tones and nothing else, so that the music leads. audio.js lends its instruments and plays none of this in the ordinary game; engine.js says when.
//   cross: through somebody's wall, on the side it lay · follow: into his light · snap: a right angle, one step higher for each in a row; early: without the bright one; caught: you were caught · thread: one of the threads in the hall, up a scale of five · fire: through the bright half, or the dark one · shatter, rebuild: you break into points of light and stand again
/** the hum of the machine in such a race, against the ordinary game */
export const HUM = 0.6;
const STEPS = [392, 494, 587, 784], AGAIN = 0.2; // one of a kind at most five times a second
export function createTones({ now, tone, noise, bus }) {
  const last = {};
  return (e, chain = 0) => {
    const t = now(); if (t - (last[e.type] ?? -9) < (e.type === 'thread' ? 0.1 : AGAIN)) return; last[e.type] = t; const at = bus(e.side || 0);
    switch (e.type) {
      case 'cross': tone('sine', 740, 660, 0.32, 0.05, 0, at); tone('sine', 1480, 1320, 0.18, 0.016, 0.01, at); break;
      case 'follow': tone('sine', 220, 330, 0.4, 0.035); break;
      case 'snap': { const f = STEPS[Math.min(STEPS.length - 1, Math.max(0, chain))]; if (e.how === 'caught') { tone('triangle', 196, 92, 0.4, 0.12, 0, at); noise(0.3, 0.12, 2600, 700, 'bandpass'); break; } tone('sine', f, f, 0.5, 0.1); tone('triangle', f / 2, f / 2, 0.22, 0.09); if (e.how === 'hit') tone('sine', f * 2, f * 2, 0.6, 0.035, 0.02); break; }
      case 'fire': tone('sine', e.bright ? 330 : 165, e.bright ? 494 : 147, 0.45, e.bright ? 0.08 : 0.04, 0, at); noise(0.35, e.bright ? 0.07 : 0.1, 420, 180, 'lowpass'); break;
      case 'thread': { const f = 1175 * [1, 1.125, 1.25, 1.5, 1.667][(e.n - 1) % 5]; tone('sine', f, f, 0.5, 0.04, 0, at); if (e.all) tone('sine', 587, 1175, 0.6, 0.07); break; }
      case 'shatter': tone('sine', 120, 40, 0.4, 0.4); [1760, 2349, 2794, 3520].forEach((f, i) => tone('sine', f, f * 0.97, 0.35, 0.022, i * 0.035)); noise(0.25, 0.14, 5200, 2400, 'highpass'); break;
      case 'rebuild': tone('sine', 196, 392, 0.45, 0.07); break;
    }
  };
}
