import { useCallback, useEffect, useRef, useState } from 'react';

// The car radio's face. A wide panel when you are choosing (garage, pause, a tap on a phone), and while you drive a strip with the sleeve,
// the name, the moving level, mute and next: after a few seconds it folds down to the name, until the track changes or you reach for it. On a phone the strip is only the level and the name, clear of the thumbs. The bars are the
// music itself, read from the analyser every frame; when nothing plays, words that say so stand in their place. The words come from
// audio.js's one radio state, which the screen in the car reads too.
const TINT = { sunset: ['#ff4f8b', '#ffd21a'], teeth: ['#ff3b30', '#ffb020'], glow: ['#22d3c5', '#a78bfa'] };
const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const SIZE = { slim: [13, 6, 46, 18], drive: [32, 5, 160, 20], wide: [34, 5, 170, 20] }; // bars, steps, width, height
function Bars({ radio, id, on, size }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return undefined; const g = c.getContext('2d'), [n, rows, W, H] = SIZE[size], lv = new Float32Array(n), show = new Float32Array(n), dpr = Math.min(3, window.devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr;
    const [a, b] = TINT[id] || TINT.sunset, grad = g.createLinearGradient(0, H, 0, 0); grad.addColorStop(0, a); grad.addColorStop(1, b); let raf = 0, last = 0;
    const paint = () => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const w = W / n, h = H / rows; for (let i = 0; i < n; i++) { const top = Math.max(1, Math.round(show[i] * rows)); for (let r = 0; r < rows; r++) { g.fillStyle = r < top ? grad : 'rgba(255,255,255,.13)'; g.fillRect(i * w, H - (r + 1) * h, w - 1, h - 1); } } };
    const loop = (now) => { raf = requestAnimationFrame(loop); if (now - last < 28) return; last = now; if (on) radio()?.levels(lv); else for (let i = 0; i < n; i++) lv[i] = 0.08 + 0.34 * Math.max(0, Math.cos(i * 0.42 - now * 0.0021)) ** 6; for (let i = 0; i < n; i++) show[i] = Math.max(Math.min(1, lv[i]), show[i] - 0.055); paint(); };
    for (let i = 0; i < n; i++) show[i] = on ? 0.35 + 0.3 * Math.sin(i * 1.3) : 0.1; paint(); if (!calm()) raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [radio, id, on, size]);
  return <canvas ref={ref} className="rl-fm__bars" aria-hidden="true" />;
}

/** a sleeve for each track, drawn here: the sun going down behind a road, two rows of concrete teeth, a lit machine in a dark lane */
const SLEEVE = {
  sunset: <><path fill="#2a0f3a" d="M0 0h64v64H0z" /><path fill="#8c1f5c" d="M0 22h64v20H0z" /><circle cx="32" cy="32" r="19" fill="#ffd21a" /><path fill="#ff4f8b" d="M13.4 28h37.2a19 19 0 0 1 .2 8H13.2a19 19 0 0 1 .2-8z" /><path fill="#8c1f5c" d="M12 30h40v2.4H12zM12 35h40v3H12z" /><path fill="#120818" d="M0 41h64v23H0z" /><path fill="#ffd21a" d="M31.4 42h1.2l1 5h-3.2zM30 50h4l1.4 14h-6.8z" /><path stroke="#ff4f8b" strokeWidth="1.6" d="M27 41L4 64M37 41l23 23" /></>,
  teeth: <><path fill="#17171b" d="M0 0h64v64H0z" /><path fill="#ff3b30" d="M0 24h64v16H0z" /><path fill="#d9d5ca" d="M0 0h64v14l-8 15-8-15-8 15-8-15-8 15-8-15-8 15L0 14z" /><path fill="#8d8a82" d="M0 64h64V50l-8-15-8 15-8-15-8 15-8-15-8 15-8-15-8 15z" /><path fill="#17171b" d="M0 7h64v2H0zM0 56h64v2H0z" /></>,
  glow: <><path fill="#071a24" d="M0 0h64v64H0z" /><path fill="#0d3a44" d="M0 52h64v12H0z" /><path fill="#22d3c5" d="M18 10h28v44H18z" /><path fill="#eafffb" d="M21 13h22v24H21z" /><g fill="#a78bfa"><path d="M23 15h4v8h-4zM30 15h4v8h-4zM37 15h4v8h-4z" /><path fill="#ff5c8a" d="M23 26h4v8h-4zM37 26h4v8h-4z" /><path fill="#0d3a44" d="M30 26h4v8h-4zM21 42h13v7H21zM39 41h4v3h-4z" /></g><path fill="#22d3c5" opacity=".45" d="M14 56h36l6 8H8z" /></>,
};
const Sleeve = ({ id }) => <svg className="rl-fm__art" viewBox="0 0 64 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{SLEEVE[id] || SLEEVE.sunset}</svg>;

/** eng() gives the engine, on = music wanted, mode = garage | race | pause | end */
export default function Radio({ eng, on, mode, touch, onSet, hush, muteKey = true }) {
  const [, bump] = useState(0), [open, setOpen] = useState(true), t = useRef(0), hover = useRef(false);
  const radio = useCallback(() => eng()?.radio, [eng]);
  const slim = useCallback((ms = 4200) => { clearTimeout(t.current); t.current = setTimeout(() => (hover.current ? slim(1500) : setOpen(false)), ms); }, []);
  const R = radio(), i = R ? R.index() : 0, tr = R?.tracks[i], live = !!(R && on && R.playing()), strip = mode === 'race' && !touch, was = useRef(-1);
  useEffect(() => { const r = radio(); return r ? r.on(() => bump((n) => n + 1)) : undefined; }, [radio, R]);
  useEffect(() => { if (mode === 'race') { setOpen(!touch); slim(); } else { clearTimeout(t.current); setOpen(true); } return () => clearTimeout(t.current); }, [mode, slim, touch]);
  useEffect(() => { was.current = i; if (tr) onSet({ track: tr.id }, true); if (mode === 'race' && !touch) { setOpen(true); slim(6000); } }, [i, mode, slim, touch]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!R || !tr) return null;
  const wide = open || mode !== 'race', go = (cmd) => { if (!on) onSet({ music: true, radio: 'synth' }); eng()?.tune(cmd); if (mode === 'race') slim(); bump((n) => n + 1); };
  const press = (f) => (e) => { f(); if (mode === 'race') e.currentTarget.blur(); };
  const mute = () => (live ? onSet({ music: false }) : go('play'));
  const level = (size, off) => (live ? <Bars radio={radio} id={tr.id} on size={size} /> : <span>{off}</span>);
  const icon = live ? <path d="M15 8.5a5 5 0 0 1 0 7M17.6 5.8a8.8 8.8 0 0 1 0 12.4" className="ln" /> : <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" className="ln" />;
  if (strip) return (
    <section key={tr.id} className={`rl-fm rl-fm--drive ${live ? '' : 'off'} ${hush ? 'hush' : ''} ${open ? '' : 'rest'}`} style={{ '--a': TINT[tr.id][0], '--b': TINT[tr.id][1] }} aria-label="Radio" onPointerEnter={() => { hover.current = true; setOpen(true); }} onPointerLeave={() => { hover.current = false; slim(1500); }} onFocus={() => { setOpen(true); slim(6000); }}>
      <Sleeve id={tr.id} />
      <div className="rl-fm__txt"><b>{tr.name}</b>{level('drive', on ? 'Press N to play' : 'Music off. N to play')}</div>
      <div className="rl-fm__btns">
        <button type="button" aria-label={live ? 'Mute the music' : 'Play the music'} aria-pressed={!live} onClick={press(mute)}><svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3z" />{icon}</svg>{muteKey && <kbd>M</kbd>}</button>
        <button type="button" aria-label="Next track" onClick={press(() => go('next'))}><svg viewBox="0 0 24 24"><path d="M15 5h3v14h-3zM4 5l10 7L4 19z" /></svg><kbd>N</kbd></button>
      </div>
    </section>
  );
  if (!wide) return <button type="button" className={`rl-fm rl-fm--slim ${on ? '' : 'off'} ${hush ? 'hush' : ''}`} style={{ '--a': TINT[tr.id][0] }} aria-label={`Radio: ${tr.name}. Open the radio`} onClick={press(() => { setOpen(true); slim(); })}><Bars radio={radio} id={tr.id} on={live} size="slim" /><b>{on ? tr.name : 'Music off'}</b></button>;
  return (
    <section className={`rl-fm rl-fm--wide ${on ? '' : 'off'} ${hush ? 'hush' : ''}`} style={{ '--a': TINT[tr.id][0], '--b': TINT[tr.id][1] }} aria-label="Radio" onPointerEnter={() => { hover.current = true; }} onPointerLeave={() => { hover.current = false; }}>
      <Sleeve id={tr.id} />
      <div className="rl-fm__txt"><b>{tr.name}</b>{level('wide', on ? 'Press play' : 'Music off')}{live && <span className="mood">{tr.mood}, {tr.bpm} BPM</span>}</div>
      <div className="rl-fm__btns">
        <button type="button" aria-label="Previous track" onClick={press(() => go('prev'))}><svg viewBox="0 0 24 24"><path d="M6 5h3v14H6zM20 5v14L10 12z" /></svg></button>
        <button type="button" aria-label={live ? 'Mute the music' : 'Play the music'} aria-pressed={!live} onClick={press(mute)}><svg viewBox="0 0 24 24">{live ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M7 4v16l13-8z" />}</svg>{!touch && muteKey && <kbd>M</kbd>}</button>
        <button type="button" aria-label="Next track" onClick={press(() => go('next'))}><svg viewBox="0 0 24 24"><path d="M15 5h3v14h-3zM4 5l10 7L4 19z" /></svg>{!touch && <kbd>N</kbd>}</button>
      </div>
    </section>
  );
}
