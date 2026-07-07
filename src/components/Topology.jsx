import { useMemo, useState } from 'react'
import NetworkGraph from './NetworkGraph.jsx'
import EmptyState from './EmptyState.jsx'
import { buildGraph, confBand, GROUP_LABELS } from '../lib/derive.js'

// Full topology. Filter by class, source and confidence band. Node shape
// encodes class; a legend spells the mapping out because shape alone is not
// self-evident.

const SHAPE_LEGEND = [
  { group: 'server', glyph: '■', label: 'Server' },
  { group: 'database', glyph: '●', label: 'Database' },
  { group: 'application', glyph: '◆', label: 'Application' },
  { group: 'network', glyph: '▲', label: 'Network' },
]

export default function Topology({ enrichedCis, relationships, selectedId, onNodeClick }) {
  const [group, setGroup] = useState('all')
  const [source, setSource] = useState('all')
  const [band, setBand] = useState('all')

  const sources = useMemo(
    () => [...new Set(enrichedCis.map((c) => c.source).filter(Boolean))].sort(),
    [enrichedCis],
  )

  const filtered = useMemo(() => {
    return enrichedCis.filter((c) => {
      if (group !== 'all' && c.group !== group) return false
      if (source !== 'all' && c.source !== source) return false
      if (band !== 'all' && confBand(c.confidence) !== band) return false
      return true
    })
  }, [enrichedCis, group, source, band])

  const graphData = useMemo(
    () => buildGraph(filtered, relationships),
    [filtered, relationships],
  )

  const hasData = enrichedCis.length > 0

  return (
    <section id="topology" className="section">
      <div className="section__head">
        <span className="section__index">03</span>
        <span className="section__title">Topology</span>
        <span className="section__desc">
          Every reconciled CI and the relationships the pipeline inferred. Click a node for provenance.
        </span>
      </div>

      {!hasData ? (
        <EmptyState title="No CIs to plot">
          The <code>/cis</code> endpoint is empty. The topology renders once reconciled CIs exist.
        </EmptyState>
      ) : (
        <>
          <div className="filters">
            <div className="filter">
              <span className="label">Class</span>
              <select value={group} onChange={(e) => setGroup(e.target.value)}>
                <option value="all">All classes</option>
                {Object.entries(GROUP_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter">
              <span className="label">Source</span>
              <select value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="all">All sources</option>
                {sources.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter">
              <span className="label">Confidence</span>
              <select value={band} onChange={(e) => setBand(e.target.value)}>
                <option value="all">All bands</option>
                <option value="high">High (0.85+)</option>
                <option value="medium">Medium (0.70 to 0.85)</option>
                <option value="low">Low (under 0.70)</option>
              </select>
            </div>
            <div className="filter" style={{ marginLeft: 'auto' }}>
              <span className="label">Showing</span>
              <span className="mono" style={{ fontSize: 13 }}>
                {filtered.length} / {enrichedCis.length} CIs
              </span>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No CIs match these filters">
              Widen the class, source or confidence filters to see nodes.
            </EmptyState>
          ) : (
            <div className="panel" style={{ overflow: 'hidden' }}>
              <NetworkGraph
                graphData={graphData}
                selectedId={selectedId}
                onNodeClick={onNodeClick}
                height={460}
              />
              <div className="legend">
                {SHAPE_LEGEND.map((s) => (
                  <span className="legend__item" key={s.group}>
                    <span className="legend__shape" aria-hidden="true">
                      {s.glyph}
                    </span>
                    {s.label}
                  </span>
                ))}
                <span className="legend__item" style={{ marginLeft: 'auto' }}>
                  <span className="legend__shape" style={{ color: 'var(--accent)' }} aria-hidden="true">
                    ◆
                  </span>
                  Selected / recent
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}
