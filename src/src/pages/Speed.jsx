import { useEffect, useRef, useState } from 'react';
import Nav from '../components/Nav.jsx';
import GameCanvas from '../components/GameCanvas.jsx';
import { effects, frames, home, machine, rows, sunny, walk, word, why } from '../lib/gauge.js';
import { useTitle } from '../lib/title.js';

// #/speed: how fast is this site on the machine in front of you? No link leads here. It opens the home page over the whole window, walks through a few
// pages, lets REDLINE drive by itself, weighs what each of its effects takes, and puts the numbers in a list one can copy (lib/gauge.js). Nothing is sent anywhere.
export default function Speed() {
  useTitle('How fast is it here? · Anuraag Dash');
  const [at, setAt] = useState('ready'), [say, setSay] = useState(''), [res, setRes] = useState(null), [told, setTold] = useState(''); // ready, site, game, done
  const frame = useRef(null), run = useRef(0), live = useRef(null), text = useRef(null);
  const stop = () => { run.current += 1; setAt('ready'); };
  useEffect(() => () => { run.current += 1; }, []);
  useEffect(() => { if (at !== 'site' && at !== 'game') return undefined; const k = (e) => { if (e.key === 'Escape') stop(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [at]);

  const go = async () => {
    const mine = ++run.current, alive = () => run.current === mine; setTold(''); setRes(null); setSay('Getting ready'); setAt('site');
    await new Promise((r) => { setTimeout(r, 300); }); if (!alive()) return;
    const r = await home(frame.current, setSay, alive); if (!alive()) return;
    r.walk = await walk(frame.current, setSay, alive); if (!alive()) return;
    const ready = new Promise((ok) => { live.current = ok; }), t = performance.now(); setSay('REDLINE is on its way'); setAt('game');
    const up = await Promise.race([ready, new Promise((ok) => { setTimeout(ok, 45000, null); })]); if (!alive()) return;
    if (up) { r.gameUp = performance.now() - t; await new Promise((ok) => { setTimeout(ok, 2500); }); if (!alive()) return; setSay('REDLINE drives by itself'); r.game = await frames(window, 8000); if (!alive()) return; try { r.sun = await sunny(up, setSay, alive); } catch (e) { console.error(e); /* the rest of the numbers still stands */ } if (!alive()) return; }
    r.on = machine(); setRes(r); setAt('done');
  };
  const list = res ? rows(res) : [], fx = effects(res?.sun), but = why(res?.sun), all = res ? [`Speed of dashedthoughts.github.io/home, ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`, word(res), ...[...list, ...(fx.length ? [['REDLINE, its effects in the sun', but]] : []), ...fx].map(([k, v]) => `${k}: ${v}`.trim()), `Measured on: ${res.on.join('; ')}`, navigator.userAgent].join('\n') : '';
  const copy = async () => {
    try { await navigator.clipboard.writeText(all); setTold('Copied'); } catch { const s = window.getSelection(), a = document.createRange(); a.selectNodeContents(text.current); s.removeAllRanges(); s.addRange(a); setTold('Marked. Copy it with your keyboard'); }
  };
  const busy = at === 'site' || at === 'game';
  return (
    <main id="content" className="speed">
      <Nav />
      <section className="section">
        <p className="hud-label">// HOW FAST IS IT HERE</p>
        <h1 className="project__title">SPEED</h1>
        <p className="lede">This opens the home page, walks through a few pages, then lets REDLINE drive by itself, at night and into the sun. It takes about a minute. Keep this tab in front and touch nothing until it is done. The numbers stay on your machine unless you copy them.</p>
        <div className="btn-row">
          <button type="button" className="btn btn--signal" onClick={go} disabled={busy}>{res ? 'MEASURE AGAIN' : 'MEASURE'}</button>
          {res && <button type="button" className="btn btn--data" onClick={copy}>COPY THE RESULT</button>}
          <span role="status" className="speed__told">{told}</span>
        </div>
        {res && <div className="speed__out" aria-live="polite">
          <p className="speed__word">{word(res)}</p>
          <dl>{list.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {fx.length > 0 && <><h2 className="speed__part">REDLINE, its effects in the sun</h2>{but && <p>{but}</p>}<dl>{fx.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>}
          <p className="speed__on">Measured on: {res.on.join('; ')}. What is already on your machine from an earlier visit was not fetched again.</p>
          <pre ref={text} className="speed__text">{all}</pre>
        </div>}
      </section>
      {busy && <div className="speed__stage">
        {at === 'site' ? <iframe ref={frame} title="The home page, being measured" tabIndex={-1} /> : <GameCanvas mode="attract" lockTime onReady={(g) => live.current?.(g)} onState={(s) => { if (s === 'failed' || s === 'still') live.current?.(null); }} label="REDLINE, driving by itself" />}
        <div className="speed__bar"><span role="status">{say}</span><button type="button" onClick={stop}>STOP</button></div>
      </div>}
    </main>
  );
}
