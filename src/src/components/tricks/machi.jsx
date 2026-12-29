// The block wakes: the lights go down, then every lantern, window and sign comes on from left to right. Places are in the picture's own 960 x 540.
const LAMPS = [[119, 366, 46], [289, 349, 46], [440, 183, 20], [457, 196, 26], [478, 168, 20], [499, 166, 24], [524, 192, 26], [549, 191, 28], [558, 272, 52], [599, 270, 50], [659, 263, 56], [697, 261, 50], [711, 328, 50]];
const PANES = [[[4, 57, 32, 41], [68, 56, 32, 42], [4, -8, 30, 20], [68, -8, 28, 24]], [[130, 56, 28, 42], [185, 57, 30, 40], [128, -8, 28, 26], [185, -8, 28, 26]], [[241, 57, 28, 41], [293, 57, 26, 40], [240, -8, 28, 26], [300, 134, 27, 34]], [[345, 58, 26, 39], [342, -8, 27, 26], [349, 133, 26, 36]]];
const SIGNS = [['435,10 485,10 485,118 435,116', 440], ['549,128 586,136 581,226 546,212', 565], ['638,72 712,71 700,215 631,196', 668], ['824,197 886,194 880,262 818,265', 851], ['895,192 952,188 948,254 890,259', 921]];
// from x, y to x, y (in % of the poster), size, seconds, wait
const NEAR = [[6, 20, 74, 62, 1, 5.2, 0], [22, 12, 104, 48, .8, 6, .9], [-4, 34, 62, 70, 1.15, 6.4, 2.1], [14, 4, 108, 30, .9, 5.6, 3.2]];
const FAR = [[16, 26, 80, 50, .5, 7, .2], [26, 18, 104, 38, .42, 7.6, 1.2], [8, 10, 92, 24, .5, 8, 2], [20, 36, 70, 64, .46, 6.8, 3], [2, 22, 86, 58, .4, 7.4, 4.1], [28, 8, 108, 14, .44, 8.2, 5]];
const wait = (x) => ({ '--w': `${(.25 + x / 960 * 1.15).toFixed(2)}s` });
const petals = (list) => list.map(([a, b, c, d, s, t, w], i) => (
  <span className="mc-petal" key={i} style={{ '--x0': a, '--y0': b, '--x1': c, '--y1': d, '--s': s, '--t': `${t}s`, '--w': `${w}s`, '--k': [.3, .75, .62, .5, .12, .85][i], '--r': `${i * 67 - 40}deg` }}>
    <svg viewBox="0 0 60 80"><path d="M30 78C10 62 0 42 5 22 8 9 17 2 24 1l6 11 6-11c7 1 16 8 19 21 5 20-5 40-25 56Z" /><path d="M30 78C32 54 34 34 30 12l6-11c7 1 16 8 19 21 5 20-5 40-25 56Z" /></svg>
  </span>
));

export default function Machi() {
  return (
    <>
      <span className="mc-town">
        <span className="mc-night" />
        <svg className="mc-lights" viewBox="0 0 960 540">
          <defs>
            <radialGradient id="machi-glow"><stop offset="0" stopColor="#fffbe6" /><stop offset=".17" stopColor="#ffe9a8" /><stop offset=".3" stopColor="#ffae4a" stopOpacity=".55" /><stop offset="1" stopColor="#ff7a2e" stopOpacity="0" /></radialGradient>
            <pattern id="machi-pane" patternContentUnits="objectBoundingBox" width="1" height="1"><path fill="#ffdf85" d="M.06.05h.4v.26h-.4zM.54.05h.4v.26h-.4zM.06.37h.4v.26h-.4zM.54.37h.4v.26h-.4zM.06.69h.4v.26h-.4zM.54.69h.4v.26h-.4z" /></pattern>
          </defs>
          {PANES.map((row, i) => <g className="mc-lit" key={i} style={wait(40 + i * 100)}>{row.map(([x, y, w, h]) => <rect key={x + y} x={x} y={y} width={w} height={h} fill="url(#machi-pane)" />)}</g>)}
          {SIGNS.map(([p, x]) => <polygon className="mc-lit mc-sign" key={x} points={p} style={wait(x)} />)}
          {LAMPS.map(([x, y, r]) => <circle className="mc-lamp" key={x} cx={x} cy={y} r={r} fill="url(#machi-glow)" style={wait(x)} />)}
        </svg>
      </span>
      <span className="mc-wind mc-wind--far">{petals(FAR)}</span>
      <span className="mc-wind mc-wind--near">{petals(NEAR)}</span>
    </>
  );
}
