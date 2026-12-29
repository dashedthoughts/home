// The street takes off: light shoots out of the end of the road, past the car, while the needle climbs into the red.
const RAYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'j', 'k', 'l'];
const TICKS = [-120, -90, -60, -30, 0, 30, 60, 90];

export default function RedlineTrick() {
  return (
    <>
      <span className="rush">
        {RAYS.map((r) => <span key={r} className={`ray ray--${r}`}><b /></span>)}
      </span>
      <svg className="rev" viewBox="-100 -100 200 200">
        <circle className="rev__face" r="96" />
        <path className="rev__arc" d="M-72.7 42A84 84 0 1 1 72.7 -42" />
        <path className="rev__red" d="M72.7 -42A84 84 0 0 1 72.7 42" />
        <path className="rev__ticks" d={TICKS.map((t) => {
          const a = ((t - 90) * Math.PI) / 180;
          const at = (r) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
          return `M${at(76)}L${at(60)}`;
        }).join('')} />
        <svg x="-30" y="16" width="60" height="60" viewBox="0 0 60 60">
          <g className="rev__gear">{[1, 2, 3, 4].map((g, i) => <text key={g} x="30" y={52 + i * 60}>{g}</text>)}</g>
        </svg>
        <path className="rev__needle" d="M-7 18L-2 -88H2L7 18Z" />
        <circle className="rev__hub" r="10" />
      </svg>
    </>
  );
}
