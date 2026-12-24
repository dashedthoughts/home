// Tilt to steer. Hold the phone like a wheel, or flat like a tray: right side down is right.
//   const tilt = createTilt({ onAxis: (v) => { input().axis = v; }, onState: (s) => ... });
//   button.onClick = () => tilt.start();      // straight from a tap, iPhones ask then and only then
//   tilt.straight();                          // the way it is held now is straight ahead
// onState: 'off' | 'asking' | 'on' | 'refused' | 'missing'. After the last two everything is off again and start() may be tried once more.
// onAxis hears a number from -1 to 1, up to 60 times a second: put it in a plain variable, never in React state.
// First the sums, which know no browser (test/tilt.test.mjs), then the part that listens to the phone.

const RAD = Math.PI / 180, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const DEAD = 1.5, FULL = 25, MOST = 30; // degrees: nothing below, full lock at, and never asked for more than

/** where "up" is, seen from the phone: x to its right edge, y to its top edge, z out of the glass. Made from the three angles in one go, so the jump they make when the phone stands upright cancels out */
export function upFrom(beta, gamma) { const b = beta * RAD, g = gamma * RAD; return [-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)]; }
/** the same out of a movement reading (gravity). iPhones count it the other way round */
export function upFromPull(x, y, z, apple = false) { const n = Math.hypot(x, y, z); if (!(n > 3)) return null; const k = (apple ? -1 : 1) / n; return [x * k, y * k, z * k]; }
/**
 * How far the picture leans to the right, in degrees. angle: how the page stands on the phone (0, 90, 180, 270).
 * Upright this is the turn of the wheel, flat it is the side that dips; in between, z counts for less than half, so that turning a phone that leans back still gets there within 30 degrees.
 */
export function leanOf([x, y, z], angle = 0) {
  const a = angle * RAD, c = Math.cos(a), s = Math.sin(a), right = x * c - y * s, top = x * s + y * c;
  return Math.atan2(-right, Math.sqrt(top * top + 0.4 * z * z)) / RAD;
}
/** degrees away from straight → -1..1. sens 1: full at 25 degrees. More: sooner. Less: never later than 30 degrees, but softer round the middle */
export function axisOf(lean, sens = 1) {
  const full = clamp(FULL / sens, FULL / 2, MOST), v = clamp((Math.abs(lean) - DEAD) / (full - DEAD), 0, 1);
  return v ? Math.sign(lean) * v ** clamp(1.3 / Math.sqrt(sens), 1.1, 1.9) : 0;
}
/** readings in, wheel out. It smooths over 30 ms: the shake of a hand goes, the hand is not kept waiting */
export function createWheel({ smooth = 30, hold = 300 } = {}) {
  let sens = 1, zero = 0, lean = null, last = 0, angle = null, ask = true, still = -1e9;
  return {
    /** up: see above, now in ms → -1..1 */
    read(up, at, now) {
      const raw = leanOf(up, at);
      if (angle !== null && at !== angle) { still = now + hold; zero = 0; lean = null; } // the page has turned round under the hands: nobody steers for a moment, and level is straight again
      angle = at;
      lean = lean === null ? raw : lean + (raw - lean) * (1 - Math.exp(-Math.max(0, now - last) / smooth)); last = now;
      if (ask) { ask = false; zero = clamp(lean, -45, 45); }
      return now < still ? 0 : axisOf(lean - zero, sens);
    },
    straight() { ask = true; },
    sensitivity(n) { sens = clamp(+n || 1, 0.5, 2); },
  };
}

// ---------------------------------------------------------------- the phone
const angleNow = () => { const a = globalThis.screen?.orientation?.angle ?? globalThis.orientation ?? 0; return ((Math.round(a / 90) * 90) % 360 + 360) % 360; };
const PATIENCE = 1000, STEP = 100, SECOND = 400; // ms: no reading by then and there is no sensor; no angles by then and gravity alone will do

export function createTilt({ onAxis = () => {}, onState = () => {} } = {}) {
  const wheel = createWheel(); let state = 'off', run = 0, going = null, forget = null, sent = 0;
  const say = (s) => { if (s !== state) { state = s; onState(s); } }, send = (v) => { if (v || sent) onAxis(sent = v); };

  function listen(mine, done) {
    const w = globalThis, d = w.document, now = () => performance.now(), t0 = now(); let angles = false, up = null, seen = 0, wait = 0, rest = 0, left = PATIENCE;
    const put = (v) => { if (!v || mine !== run || d?.hidden) return; up = v; seen = now(); send(wheel.read(v, angleNow(), seen)); if (!rest) rest = setTimeout(settle, 60); done('on'); };
    // some browsers send nothing while the phone is quite still: the last reading is then where it stays
    const settle = () => { rest = 0; if (mine !== run || d?.hidden || !up) return; const t = now(); if (t - seen < 50) { rest = setTimeout(settle, 60); return; } send(wheel.read(up, angleNow(), t)); if (t - seen < 500) rest = setTimeout(settle, 60); };
    const turned = (e) => { if (e.beta == null || e.gamma == null) return; angles = true; put(upFrom(e.beta, e.gamma)); };
    const moved = (e) => { const g = e.accelerationIncludingGravity; if (angles || !g || g.x == null || now() - t0 < SECOND) return; put(upFromPull(g.x, g.y, g.z, /Apple/.test(w.navigator?.vendor))); };
    const away = () => { if (d.hidden) { up = null; send(0); } };
    // the second is counted in short steps: while the page is busy laying a road no reading gets through, and that is not the sensor's fault
    const late = () => { left = d?.hidden ? PATIENCE : left - STEP; if (left <= 0) done('missing'); else wait = setTimeout(late, STEP); };
    w.addEventListener('deviceorientation', turned); w.addEventListener('devicemotion', moved); d?.addEventListener('visibilitychange', away); wait = setTimeout(late, STEP);
    const again = () => { if (up && mine === run) send(wheel.read(up, angleNow(), now())); };
    return { again, calm: () => clearTimeout(wait), stop() { done('off'); clearTimeout(wait); clearTimeout(rest); w.removeEventListener('deviceorientation', turned); w.removeEventListener('devicemotion', moved); d?.removeEventListener('visibilitychange', away); } };
  }
  function off(s) { run += 1; going = null; forget?.stop(); forget = null; send(0); say(s); return s; }

  return {
    /** → 'on', 'refused', 'missing', or 'off' when it was stopped meanwhile */
    start() {
      if (going) return going;
      const mine = ++run, w = globalThis, kinds = [w.DeviceOrientationEvent, w.DeviceMotionEvent], ask = kinds.find((k) => typeof k?.requestPermission === 'function');
      wheel.straight(); say('asking');
      let answer; try { answer = ask ? ask.requestPermission() : 'granted'; } catch { answer = 'denied'; } // here and not after an await: the tap counts only now
      return (going = (async () => {
        if (!kinds.some(Boolean)) return off('missing');
        try { answer = await answer; } catch { answer = 'denied'; }
        if (mine !== run) return 'off';
        if (answer !== 'granted') return off('refused');
        const s = await new Promise((done) => { forget = listen(mine, done); });
        if (mine !== run) return 'off';
        if (s !== 'on') return off(s);
        forget.calm(); say('on'); return 'on';
      })());
    },
    stop() { off('off'); },
    /** the way the phone is held now is straight ahead */
    straight() { wheel.straight(); forget?.again(); /* now, and not at the next reading: a phone held quite still may send none until it turns */ },
    /** 0.5 calm, 1, 2 quick */
    sensitivity(n) { wheel.sensitivity(n); },
  };
}
