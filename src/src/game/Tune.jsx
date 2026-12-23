import * as CONFIG from './config.js';

// The bench: one slider for every dial in config.js TUNING. With no table there is no bench.
const { TUNING = null, DEFAULT_CONFIG } = { ...CONFIG };
export const hasBench = !!TUNING;
export const hasGears = DEFAULT_CONFIG.gears != null;

export default function Tune({ tune, onChange }) {
  if (!TUNING) return null; const at = tune || {}, stock = Object.keys(TUNING).every((k) => !at[k]);
  return (
    <div className="rl-tune">
      {Object.entries(TUNING).map(([k, d]) => (
        <label key={k}>
          <b>{d.name.toLowerCase()}</b><small>{d.hint}</small>
          <input type="range" min={d.min ?? -1} max={d.max ?? 1} step={d.step ?? 0.25} value={at[k] || 0} aria-label={d.name} aria-valuetext={!at[k] ? 'Stock' : `${Math.round(Math.abs(at[k]) * 100)}% towards ${(at[k] < 0 ? d.low : d.high).toLowerCase()}`} onChange={(e) => onChange({ ...at, [k]: +e.target.value })} />
          <span>{d.low.toLowerCase()}</span><span>{d.high.toLowerCase()}</span>
        </label>
      ))}
      <button type="button" className="rl-btn" disabled={stock} onClick={() => onChange(Object.fromEntries(Object.keys(TUNING).map((k) => [k, 0])))}>Back to stock</button>
    </div>
  );
}
