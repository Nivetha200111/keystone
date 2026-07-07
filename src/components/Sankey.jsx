import { useMemo } from 'react'
import { sankey, sankeyLinkHorizontal, sankeyJustify } from 'd3-sankey'

// SVG Sankey of source files -> outcome buckets. Recomputed each playback tick
// from the cumulative flow, so it visibly grows as records migrate.
//
// Color discipline: links are greyscale by default; the "Needs Review" outcome
// borrows the accent because it is the flow an operator cares about.

const WIDTH = 520
const HEIGHT = 300
const PAD = { top: 8, right: 8, bottom: 8, left: 8 }

export default function Sankey({ data }) {
  const layout = useMemo(() => {
    if (!data || data.nodes.length === 0 || data.links.length === 0) return null
    const gen = sankey()
      .nodeWidth(10)
      .nodePadding(16)
      .nodeAlign(sankeyJustify)
      .extent([
        [PAD.left, PAD.top],
        [WIDTH - PAD.right, HEIGHT - PAD.bottom],
      ])
    // Clone so d3 does not mutate the source arrays across renders.
    const nodes = data.nodes.map((d) => ({ ...d }))
    const links = data.links.map((d) => ({ ...d }))
    try {
      return gen({ nodes, links })
    } catch {
      return null
    }
  }, [data])

  if (!layout) {
    return (
      <div className="graph-frame" style={{ height: HEIGHT }}>
        <div className="graph-hint">Awaiting the first event.</div>
      </div>
    )
  }

  return (
    <div className="graph-frame">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width="100%" height={HEIGHT} role="img"
        aria-label="Record flow from source to outcome">
        <g>
          {layout.links.map((l, i) => {
            const review = l.outcome === 'Needs Review'
            return (
              <path
                key={i}
                d={sankeyLinkHorizontal()(l)}
                fill="none"
                stroke={review ? 'var(--accent)' : 'var(--g-40)'}
                strokeOpacity={review ? 0.5 : 0.32}
                strokeWidth={Math.max(1, l.width)}
                style={{ transition: 'stroke-width 0.25s ease' }}
              />
            )
          })}
        </g>
        <g>
          {layout.nodes.map((n) => {
            const isOutcome = n.kind === 'outcome'
            const review = n.label === 'Needs Review'
            return (
              <g key={n.id}>
                <rect
                  x={n.x0}
                  y={n.y0}
                  width={n.x1 - n.x0}
                  height={Math.max(1, n.y1 - n.y0)}
                  fill={review ? 'var(--accent)' : 'var(--g-60)'}
                  style={{ transition: 'height 0.25s ease, y 0.25s ease' }}
                />
                <text
                  x={isOutcome ? n.x0 - 8 : n.x1 + 8}
                  y={(n.y0 + n.y1) / 2}
                  textAnchor={isOutcome ? 'end' : 'start'}
                  dominantBaseline="middle"
                  fontFamily="var(--font-mono)"
                  fontSize="11"
                  fill="var(--text-2)"
                >
                  {n.label}
                  <tspan fill="var(--text-3)"> {n.value}</tspan>
                </text>
              </g>
            )
          })}
        </g>
      </svg>
      <div className="graph-hint">Source files to reconciliation outcome</div>
    </div>
  )
}
