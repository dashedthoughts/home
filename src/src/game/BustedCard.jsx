// Over the cut scene of an arrest: the black bars, what is said, and then the stamp, the numbers and one press to go on.
// Shell.jsx mounts it while an arrest is on. b = { ...report() of busted.js, first: { who, text }, line, second: { who, text } or null, stamped }
import { PAD } from './story.js';
import { useEffect, useRef } from 'react';
import { WORDS as W } from './busted.js';

const mins = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, num = (n) => Math.round(n).toLocaleString('en-GB');

export default function BustedCard({ b, touch, pad, main, others }) {
  const go = useRef(null), born = useRef(0), ripe = (f) => () => { if (performance.now() - born.current > 350) f(); }; // the tap that skipped the scene does not press a button too
  useEffect(() => { if (b.stamped) { born.current = performance.now(); go.current?.focus({ preventScroll: true }); } }, [b.stamped]);
  const talk = b.second || b.first;
  return (
    <div className={`rl-nab ${b.stamped ? 'done' : ''}`} role="dialog" aria-label={W.title}>
      {!b.stamped && <>
        {talk && <p className="rl-nab__say" key={talk.text}><b>{talk.who}</b>{talk.text}</p>}
        <span className="rl-nab__skip">{pad ? PAD.skip : touch ? W.tap : W.skip}</span>
      </>}
      {b.stamped && <section>
        <h2><span>{W.title}</span></h2>
        <p>{b.line}</p>
        <div className="rl-nab__heat"><span>{W.heat} {b.heat}</span><ol aria-hidden="true">{[1, 2, 3, 4, 5].map((i) => <li key={i} className={i <= b.heat ? 'on' : ''} />)}</ol></div>
        <dl>
          <div><dt>{W.chase}</dt><dd>{mins(b.time)}</dd></div>
          <div><dt>{W.wrecked}</dt><dd>{b.wrecked}</dd></div>
          <div className="lost"><dt>{W.lost}</dt><dd>{num(b.lost)}</dd></div>
        </dl>
        {b.note && <p className="rl-nab__note">{b.note}</p>}
        <div className="rl-nab__btns">
          <button ref={go} type="button" className="rl-btn rl-btn--go" onClick={ripe(main.do)}>{main.text}</button>
          {others.map((o) => <button key={o.text} type="button" className="rl-btn" onClick={ripe(o.do)}>{o.text}</button>)}
        </div>
      </section>}
    </div>
  );
}
