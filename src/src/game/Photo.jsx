// Photo mode, what a player sees: the picture, a frame, and one slim strip that can be put away. The camera work is in render/photo.js.
// A finger or the mouse: drag to go round, pinch or wheel to come closer, two fingers (or the right button) to move, a tap is where it is sharp.
// Keys: arrows go round, WASD moves, Q and E lower and raise, + and - come closer, H hides the strip, Enter takes the picture, Escape drives on.
// Pad: left stick moves, right stick goes round, triggers come closer, shoulders change the lens, the cross up and down lifts, A takes the picture, X the next look, Y hides, B drives on.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPhoto, LOOKS, SHAPES, LENS } from './render/photo.js';
import { TIMES, WEATHER } from './config.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), cap = (n) => n[0] + n.slice(1).toLowerCase();
const TABS = [['camera', 'Camera'], ['focus', 'Focus'], ['light', 'Light'], ['sky', 'Sky'], ['look', 'Look'], ['frame', 'Frame']];
let told = false; // how it works, once a visit
const metresOf = (z) => (z < 10 ? `${z.toFixed(1)} m` : z < 150 ? `${Math.round(z)} m` : 'Far');

function Slide({ label, value, min, max, step, show, onChange, wide }) {
  return <label className={`ph-slide ${wide ? 'wide' : ''}`}><span>{label}<b>{show}</b></span><input type="range" min={min} max={max} step={step} value={value} aria-valuetext={String(show)} style={{ '--v': `${((value - min) / (max - min)) * 100}%` }} onChange={(e) => onChange(+e.target.value)} /></label>;
}
const Pick = ({ label, value, options, onChange }) => <div className="ph-pick" role="radiogroup" aria-label={label}>{options.map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}>{t}</button>)}</div>;

export default function Photo({ game, garage, end, back, touch, calm, onClose, onLost }) {
  const [ph, setPh] = useState(null), [, turn] = useState(0), [tab, setTab] = useState('look'), [bare, setBare] = useState(false), [sign, setSign] = useState(false), [note, setNote] = useState(''), [blink, setBlink] = useState(0), [spot, setSpot] = useState(null), [size, setSize] = useState([1, 1]);
  const pad = useRef(null), bar = useRef(null), live = useRef({}), noteT = useRef(0), link = useRef(null); live.current = { ph, sign, onClose, onLost, bare };
  const again = useCallback(() => turn((n) => n + 1), []);

  useEffect(() => {
    let p; try { p = createPhoto(game.current.engine, { garage, end }); } catch (e) { console.error(e); (live.current.onLost || live.current.onClose)(); return undefined; }
    setPh(p); const off = p.on(again), fit = () => setSize([window.innerWidth, window.innerHeight]); fit(); window.addEventListener('resize', fit);
    return () => { off(); window.removeEventListener('resize', fit); clearTimeout(noteT.current); p.close(); if (link.current) URL.revokeObjectURL(link.current); };
  }, [game, garage, again]);
  const say = useCallback((t, ms = 2200) => { clearTimeout(noteT.current); setNote(t); noteT.current = setTimeout(() => setNote(''), ms); }, []);
  useEffect(() => { if (!ph) return; pad.current?.focus({ preventScroll: true }); if (!told) { told = true; say(touch ? 'Drag to go round, pinch to come closer, tap to focus' : 'Drag to go round, scroll to come closer, click to focus', 4200); } }, [ph, say, touch]);

  const shoot = useCallback(async () => {
    const { ph: p, sign: word } = live.current; if (!p) return; p.sound(); setBlink((n) => n + 1);
    await new Promise((r) => { setTimeout(r, 60); }); // the blink is on the screen before the big picture is made
    const font = getComputedStyle(document.querySelector('.ph')).getPropertyValue('--f-display') || 'sans-serif', got = await p.save(word ? 'REDLINE' : '', font); if (!got?.blob) { if (got) say('That picture was too big for this device'); return; }
    const name = `redline-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`, file = new File([got.blob], name, { type: 'image/png' });
    if (touch && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); say('Done'); return; } catch (e) { if (e.name === 'AbortError') return; } } // no share sheet after all: it is saved like on a laptop
    if (link.current) URL.revokeObjectURL(link.current); const a = document.createElement('a'); a.href = link.current = URL.createObjectURL(got.blob); a.download = name; document.body.append(a); a.click(); a.remove(); say(`Saved, ${got.W} by ${got.H}`);
  }, [say, touch]);
  const hide = useCallback((v) => { const to = typeof v === 'boolean' ? v : !live.current.bare; setBare(to); if (to && touch) say('Tap the picture for the controls', 1800); pad.current?.focus({ preventScroll: true }); }, [say, touch]);
  // what is chosen can be seen, however narrow the strip is
  useEffect(() => { const t = bar.current?.querySelector('.ph-tray'), b = t?.querySelector('[aria-checked=true]'); if (t) t.scrollLeft = b && b.offsetLeft + b.offsetWidth > t.offsetLeft + t.clientWidth - 24 ? b.offsetLeft - t.offsetLeft - 24 : 0; }, [tab, bare, ph]);

  // ---- the hands: keys and a pad held down move it smoothly, a picture at a time
  useEffect(() => {
    if (!ph) return undefined; const held = new Set(), was = [];
    const typing = (e) => e.target?.tagName === 'INPUT', K = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, KeyQ: 1, KeyE: 1, Equal: 1, Minus: 1, NumpadAdd: 1, NumpadSubtract: 1 };
    const down = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape' || (e.code === 'KeyP' && !e.repeat)) { e.preventDefault(); e.stopImmediatePropagation(); live.current.onClose(); return; }
      const mine = e.target?.closest?.('.ph-bar'); if (typing(e) && /^Arrow/.test(e.code)) return; if (mine && e.target.getAttribute('role') === 'radio' && /^Arrow/.test(e.code)) { const L = [...e.target.parentNode.children], n = L[(L.indexOf(e.target) + (/Right|Down/.test(e.code) ? 1 : L.length - 1)) % L.length]; n.focus(); n.click(); e.preventDefault(); return; }
      if (K[e.code]) { held.add(e.code); e.preventDefault(); return; } if (e.repeat) return;
      if (e.code === 'KeyH') hide(); else if (e.code === 'KeyR') ph.home(); else if ((e.code === 'Enter' || e.code === 'Space') && !mine) { e.preventDefault(); shoot(); }
    };
    const up = (e) => held.delete(e.code), none = () => { held.clear(); D.current.clear(); }; window.addEventListener('keydown', down, true); window.addEventListener('keyup', up); window.addEventListener('blur', none);
    ph.hands((dt) => {
      let ax = 0, ay = 0, mx = 0, my = 0, mu = 0, z = 0; const k = (c) => (held.has(c) ? 1 : 0);
      ax += k('ArrowLeft') - k('ArrowRight'); ay += k('ArrowUp') - k('ArrowDown'); mx += k('KeyD') - k('KeyA'); my += k('KeyW') - k('KeyS'); mu += k('KeyE') - k('KeyQ'); z += k('Minus') + k('NumpadSubtract') - k('Equal') - k('NumpadAdd');
      const g = [...(navigator.getGamepads?.() || [])].find((q) => q && q.connected); if (g) {
        const s = (v) => { v = v || 0; return Math.abs(v) < 0.14 ? 0 : v * Math.abs(v); }, b = (i) => !!g.buttons[i]?.pressed, hit = (i) => { const on = b(i), old = was[i]; was[i] = on; return on && old === false; };
        mx += s(g.axes[0]); my -= s(g.axes[1]); ax -= s(g.axes[2]); ay -= s(g.axes[3]); z += (g.buttons[6]?.value || 0) - (g.buttons[7]?.value || 0); mu += (b(12) ? 1 : 0) - (b(13) ? 1 : 0); const mm = (b(5) ? 1 : 0) - (b(4) ? 1 : 0); if (mm) ph.change({ mm: ph.set.mm * (1 + mm * dt) });
        if (hit(0)) shoot(); if (hit(3)) hide(); if (hit(2)) { const L = Object.keys(LOOKS); ph.change({ look: L[(L.indexOf(ph.set.look) + 1) % L.length] }); } const out = hit(1), menu = hit(9); if (out || menu) { live.current.onClose(); return false; }
      }
      if (!(ax || ay || mx || my || mu || z)) return false; if (ax || ay) ph.orbit(ax * dt * 1.3, ay * dt * 0.8); if (mx || my || mu) ph.move(mx * dt * 3, my * dt * 3, mu * dt * 1.4); if (z) ph.zoom(1 + z * dt * 1.1); return true;
    });
    return () => { window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up); window.removeEventListener('blur', none); ph.hands(null); };
  }, [ph, shoot, hide]);

  // ---- the hands: a mouse and fingers
  const D = useRef(new Map()), far = useRef(0);
  const press = (e) => { if (!ph) return; D.current.delete(e.pointerId); /* a mouse that was let go outside the window */ if (!D.current.size) far.current = 0; else far.current = 99; D.current.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a finger already gone */ } };
  const drag = (e) => {
    const M = D.current, p = M.get(e.pointerId); if (!p || !ph) return; if (e.pointerType === 'mouse' && !e.buttons) { M.delete(e.pointerId); return; } const dx = e.clientX - p.x, dy = e.clientY - p.y, per = 1 / Math.min(window.innerWidth, window.innerHeight); far.current += Math.abs(dx) + Math.abs(dy);
    const other = [...M].find(([id]) => id !== e.pointerId)?.[1], reach = ph.pose.dist * 36 / ph.set.mm;
    if (other) { const a = Math.hypot(p.x - other.x, p.y - other.y), b = Math.hypot(e.clientX - other.x, e.clientY - other.y); ph.zoom(Math.max(0.5, Math.min(2, Math.max(20, a) / Math.max(20, b)))); ph.move(-dx * per * reach * 0.35, 0, dy * per * reach * 0.35); }
    else if (p.b === 2 || e.shiftKey) ph.move(-dx * per * reach * 0.7, 0, dy * per * reach * 0.7); else if (far.current > 4) ph.orbit(dx * per * 3.2, dy * per * 2.2);
    p.x = e.clientX; p.y = e.clientY;
  };
  const lift = (e) => { const p = D.current.get(e.pointerId); D.current.delete(e.pointerId); if (!p || !ph || far.current > 6 || p.b === 2 || e.type !== 'pointerup') return; if (bare && touch) { hide(false); return; } const z = ph.point(e.clientX / window.innerWidth, e.clientY / window.innerHeight); setSpot({ x: e.clientX, y: e.clientY, z, k: Date.now() }); };
  useEffect(() => { const el = pad.current; if (!el || !ph) return undefined; const w = (e) => { e.preventDefault(); ph.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -240, 240) * 0.0011)); }; el.addEventListener('wheel', w, { passive: false }); return () => el.removeEventListener('wheel', w); }, [ph]); // a wheel that may not scroll the page

  const s = ph?.set, set = (p) => { ph.change(p); }, b = ph?.box() || { w: 1, h: 1 }, [W, H] = size, box = { left: (W * (1 - b.w)) / 2, top: (H * (1 - b.h)) / 2, width: W * b.w, height: H * b.h }, q = Math.min(box.width, box.height), logs = (v) => Math.log(v);
  const tray = !s ? null : tab === 'camera' ? <>
    <Slide label="Lens" wide show={`${Math.round(s.mm)} mm`} min={logs(LENS[0])} max={logs(LENS[1])} step={0.005} value={logs(s.mm)} onChange={(v) => set({ mm: Math.exp(v) })} />
    <Slide label="Height" show={`${ph.pose.y.toFixed(1)} m`} min={0.1} max={5} step={0.05} value={clamp(ph.pose.y, 0.1, 5)} onChange={(v) => { ph.height(v); again(); }} />
    <Slide label="Tilt" show={`${Math.round(s.roll)}°`} min={-25} max={25} step={1} value={s.roll} onChange={(v) => set({ roll: v })} />
    <button type="button" className="ph-chip" onClick={() => ph.home()}>Reset</button></>
    : tab === 'focus' ? <>
      <Slide label="Blur" wide show={s.blur < 0.03 ? 'Off' : `${Math.round(s.blur * 100)}`} min={0} max={1} step={0.01} value={s.blur} onChange={(v) => set({ blur: v })} />
      <Slide label="Distance" wide show={metresOf(s.focus || 6)} min={logs(0.6)} max={logs(150)} step={0.01} value={logs(clamp(s.focus || 6, 0.6, 150))} onChange={(v) => set({ focus: Math.exp(v) })} />
      <button type="button" className="ph-chip" aria-pressed={s.auto} onClick={() => ph.change({ auto: true })}>On the car</button></>
      : tab === 'light' ? <>
        <Slide label="Exposure" show={`${s.ev > 0 ? '+' : ''}${s.ev.toFixed(1)}`} min={-2} max={2} step={0.1} value={s.ev} onChange={(v) => set({ ev: v })} />
        <Slide label="Vignette" show={`${Math.round(s.vig * 100)}`} min={0} max={1} step={0.05} value={s.vig} onChange={(v) => set({ vig: v })} /></>
        : tab === 'sky' ? <>
        {ph.tunnel ? <p className="ph-note">No sky in the tunnel</p> : <><Pick label="Time of day" value={s.time} options={Object.entries(TIMES).map(([k, t]) => [k, cap(t.name)])} onChange={(v) => set({ time: v })} /><i className="ph-gap" /><Pick label="Weather" value={s.weather} options={Object.entries(WEATHER).map(([k, t]) => [k, cap(t.name)])} onChange={(v) => set({ weather: v })} /></>}</>
        : tab === 'look' ? <>
          <Pick label="Look" value={s.look} options={Object.entries(LOOKS).map(([k, l]) => [k, l.name])} onChange={(v) => set({ look: v })} /></>
          : <><Pick label="Frame" value={s.shape} options={Object.entries(SHAPES).map(([k, f]) => [k, f[0]])} onChange={(v) => set({ shape: v })} /><i className="ph-gap" /><button type="button" className="ph-chip" aria-pressed={sign} onClick={() => setSign((v) => !v)}>Signature</button></>;

  return (
    <div className={`ph ${bare ? 'ph--bare' : ''} ${calm ? 'ph--calm' : ''}`} role="dialog" aria-modal="true" aria-label="Photo mode">
      <div ref={pad} className="ph-pad" tabIndex={-1} onPointerDown={press} onPointerMove={drag} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} onContextMenu={(e) => e.preventDefault()} />
      {s && s.shape !== 'full' && <div className="ph-frame" style={box} aria-hidden="true" />}
      {s && sign && <span className="ph-sign" aria-hidden="true" style={{ left: box.left + q * 0.045, bottom: H - box.top - box.height + q * 0.045, fontSize: q * 0.026 }}>REDLINE</span>}
      {spot && <i className="ph-spot" key={spot.k} style={{ left: spot.x, top: spot.y }} aria-hidden="true" />}
      {blink > 0 && <div className="ph-blink" key={blink} aria-hidden="true" />}
      {note && <p className="ph-said" role="status">{note}</p>}
      {ph && (bare ? !touch && <button type="button" className="ph-back" onClick={() => hide(false)}>Controls<kbd>H</kbd></button> : (
        <div className="ph-bar" ref={bar} role="group" aria-label="Photo controls" onPointerUp={() => setTimeout(() => pad.current?.focus({ preventScroll: true }), 0)}>{/* a click gives the arrows back to the camera */}
          <nav role="tablist" aria-label="Controls">{TABS.filter(([k]) => k !== 'sky' || !end) /* the closing shot has a sky of its own */.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}</nav>
          <div className="ph-tray" role="tabpanel">{tray}</div>
          <div className="ph-end"><button type="button" className="ph-chip" onClick={() => hide(true)}>Hide</button><button type="button" className="ph-chip" onClick={onClose}>{back || 'Drive'}</button><button type="button" className="ph-take" onClick={shoot}>Save</button></div>
        </div>
      ))}
    </div>
  );
}
