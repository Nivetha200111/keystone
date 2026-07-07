import { useEffect, useMemo, useRef, useState } from 'react'
import Sankey from './Sankey.jsx'
import NetworkGraph from './NetworkGraph.jsx'
import EmptyState from './EmptyState.jsx'
import { buildSankey, normName, outcomeFor } from '../lib/derive.js'

// The signature view. Press play and migration events replay in sequence: the
// Sankey grows source -> outcome, and the network graph gains a node per new
// CI (highlighted on arrival, muted afterward). The scrubber jumps anywhere.

const TICK_MS = 750

function fmtClock(ts) {
  if (!ts) return '--:--:--'
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return String(ts)
  return d.toISOString().slice(11, 19)
}

export default function Playback({ enrichedCis, timeline, relationships, onNodeClick }) {
  const ordered = useMemo(
    () => [...timeline].sort((a, b) => (a.seq || 0) - (b.seq || 0)),
    [timeline],
  )
  const total = ordered.length

  // Stable node objects for the whole dataset. Reused across steps so the
  // force layout keeps positions and nodes appear to accrete.
  const nodeObjs = useMemo(() => {
    const ciByName = new Map(enrichedCis.map((c) => [normName(c.name), c]))
    const map = new Map()
    ordered.forEach((ev, i) => {
      if (ev.operation === 'INSERT' || ev.operation === 'INSERT_AS_INCOMPLETE') {
        const ci = ciByName.get(normName(ev.name))
        if (ci && !map.has(ci.sys_id)) {
          map.set(ci.sys_id, {
            id: ci.sys_id,
            name: ci.name,
            group: ci.group,
            classLabel: ci.classLabel,
            status: ci.status,
            source: ci.source,
            confidence: ci.confidence,
            operation: ci.operation,
            appearanceStep: i + 1,
          })
        }
      }
    })
    return map
  }, [ordered, enrichedCis])

  const [step, setStep] = useState(total)
  const [playing, setPlaying] = useState(false)

  // Reset to the end whenever the dataset changes.
  useEffect(() => {
    setStep(total)
    setPlaying(false)
  }, [total])

  // Advance while playing. Stops at the end.
  useEffect(() => {
    if (!playing) return
    if (step >= total) {
      setPlaying(false)
      return
    }
    const id = setTimeout(() => setStep((s) => Math.min(total, s + 1)), TICK_MS)
    return () => clearTimeout(id)
  }, [playing, step, total])

  const sankeyData = useMemo(() => buildSankey(ordered, step), [ordered, step])

  const graphData = useMemo(() => {
    const present = [...nodeObjs.values()].filter((n) => n.appearanceStep <= step)
    const ids = new Set(present.map((n) => n.id))
    const links = relationships
      .filter((r) => ids.has(r.parent_sys_id) && ids.has(r.child_sys_id))
      .map((r) => ({ source: r.parent_sys_id, target: r.child_sys_id, type: r.type }))
    return { nodes: present, links }
  }, [nodeObjs, relationships, step])

  const highlight = useMemo(() => {
    const s = new Set()
    for (const n of nodeObjs.values()) if (n.appearanceStep === step) s.add(n.id)
    return s
  }, [nodeObjs, step])

  if (total === 0) {
    return (
      <section id="playback" className="section">
        <SectionHead />
        <EmptyState title="No migration timeline yet">
          The <code>/timeline</code> endpoint returned nothing. Once it serves migration
          events, this is where you watch each record move from its source file into the CMDB.
        </EmptyState>
      </section>
    )
  }

  const current = step > 0 ? ordered[step - 1] : null

  const togglePlay = () => {
    if (step >= total) setStep(0)
    setPlaying((p) => !p)
  }

  return (
    <section id="playback" className="section">
      <SectionHead />

      <div className="playback">
        <div className="playback__stage">
          <div className="label" style={{ marginBottom: 8 }}>Reconciliation flow</div>
          <Sankey data={sankeyData} />
        </div>
        <div className="playback__stage">
          <div className="label" style={{ marginBottom: 8 }}>CMDB topology, accreting</div>
          <NetworkGraph
            graphData={graphData}
            highlight={highlight}
            onNodeClick={onNodeClick}
            height={300}
          />
        </div>
      </div>

      <div className="transport">
        <button
          className="btn btn--primary btn--icon"
          onClick={togglePlay}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <button
          className="btn btn--icon"
          onClick={() => {
            setPlaying(false)
            setStep(0)
          }}
          aria-label="Reset to start"
        >
          ⟲
        </button>
        <input
          className="scrubber"
          type="range"
          min={0}
          max={total}
          value={step}
          onChange={(e) => {
            setPlaying(false)
            setStep(Number(e.target.value))
          }}
          aria-label="Timeline position"
        />
        <span className="transport__clock">
          {step} / {total}
        </span>
      </div>

      <div className="event-line">
        {current ? (
          <>
            <span className="mono muted">{fmtClock(current.ts)}</span>
            <span>
              <b>{current.name}</b> from {current.source || 'unknown'} →{' '}
              {outcomeFor(current.operation)} ({current.operation})
            </span>
          </>
        ) : (
          <span className="muted">At start. Press play to replay the ingest.</span>
        )}
      </div>
    </section>
  )
}

function SectionHead() {
  return (
    <div className="section__head">
      <span className="section__index">02</span>
      <span className="section__title">Migration playback</span>
      <span className="section__desc">
        Replay of the real ingest. Each event flows a record to its outcome and grows the graph.
      </span>
    </div>
  )
}
