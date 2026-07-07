import { confBand } from '../lib/derive.js'

// Confidence as a small meter + the numeric value. Low confidence is the one
// case that borrows the accent, because it is the thing an operator acts on.

export default function Confidence({ value }) {
  if (value == null) return <span className="muted mono">—</span>
  const band = confBand(value)
  const pct = Math.round(value * 100)
  return (
    <span className={`conf conf--${band}`} title={`${band} confidence`}>
      <span className="conf__bar">
        <span className="conf__fill" style={{ width: `${pct}%` }} />
      </span>
      {(value).toFixed(2)}
    </span>
  )
}
