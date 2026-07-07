import { useEffect, useMemo, useRef, useState } from 'react'
import ForceGraph2D from 'react-force-graph-2d'

// Force-directed network of CIs and relationships. Shared by the playback
// (grows tick by tick) and the topology section (full graph, filterable).
//
// Node shape encodes class. New/highlighted nodes take the accent; everything
// else sits in the greyscale ramp. No decorative motion, only the layout
// settling and, in playback, nodes appearing.

const GROUP_SHAPE = {
  server: 'square',
  database: 'circle',
  application: 'diamond',
  network: 'triangle',
}

function drawShape(ctx, shape, x, y, r) {
  ctx.beginPath()
  switch (shape) {
    case 'square':
      ctx.rect(x - r, y - r, r * 2, r * 2)
      break
    case 'diamond':
      ctx.moveTo(x, y - r * 1.3)
      ctx.lineTo(x + r * 1.3, y)
      ctx.lineTo(x, y + r * 1.3)
      ctx.lineTo(x - r * 1.3, y)
      ctx.closePath()
      break
    case 'triangle':
      ctx.moveTo(x, y - r * 1.3)
      ctx.lineTo(x + r * 1.2, y + r)
      ctx.lineTo(x - r * 1.2, y + r)
      ctx.closePath()
      break
    default: // circle
      ctx.arc(x, y, r, 0, 2 * Math.PI)
  }
}

// Resolve CSS variables to concrete colors once (canvas cannot read var()).
function cssVar(name, fallback) {
  if (typeof window === 'undefined') return fallback
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

export default function NetworkGraph({
  graphData,
  highlight,
  selectedId,
  onNodeClick,
  height = 420,
}) {
  const wrapRef = useRef(null)
  const fgRef = useRef(null)
  const [width, setWidth] = useState(600)

  const colors = useMemo(
    () => ({
      accent: cssVar('--accent', '#d6a441'),
      node: cssVar('--g-60', '#7a838d'),
      nodeMuted: cssVar('--g-40', '#454d56'),
      text: cssVar('--g-80', '#c2c8ce'),
      line: cssVar('--g-30', '#333a42'),
      bg: cssVar('--g-00', '#0f1114'),
    }),
    [],
  )

  useEffect(() => {
    if (!wrapRef.current) return
    const el = wrapRef.current
    const ro = new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width
      if (w) setWidth(w)
    })
    ro.observe(el)
    setWidth(el.clientWidth || 600)
    return () => ro.disconnect()
  }, [])

  const paintNode = (node, ctx, scale) => {
    const isHi = highlight ? highlight.has(node.id) : false
    const isSel = node.id === selectedId
    const r = isHi || isSel ? 5.5 : 4.5
    const shape = GROUP_SHAPE[node.group] || 'circle'

    drawShape(ctx, shape, node.x, node.y, r)
    ctx.fillStyle = isHi || isSel ? colors.accent : colors.node
    ctx.globalAlpha = isHi || isSel ? 1 : 0.85
    ctx.fill()
    if (isSel) {
      ctx.lineWidth = 1.5 / scale
      ctx.strokeStyle = colors.text
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    // Labels only when zoomed in enough to stay legible.
    if (scale > 1.3) {
      ctx.font = `${10 / scale}px 'IBM Plex Mono', monospace`
      ctx.fillStyle = colors.text
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(node.name, node.x, node.y + r + 2 / scale)
    }
  }

  const paintPointerArea = (node, color, ctx) => {
    const shape = GROUP_SHAPE[node.group] || 'circle'
    drawShape(ctx, shape, node.x, node.y, 7)
    ctx.fillStyle = color
    ctx.fill()
  }

  return (
    <div className="graph-frame" ref={wrapRef} style={{ height }}>
      <ForceGraph2D
        ref={fgRef}
        width={width}
        height={height}
        graphData={graphData}
        backgroundColor="transparent"
        nodeRelSize={4}
        nodeCanvasObject={paintNode}
        nodePointerAreaPaint={paintPointerArea}
        linkColor={() => colors.line}
        linkWidth={1}
        linkDirectionalParticles={0}
        cooldownTicks={80}
        onNodeClick={onNodeClick}
        d3VelocityDecay={0.3}
      />
    </div>
  )
}
