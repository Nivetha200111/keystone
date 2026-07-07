import { useEffect, useMemo, useState } from 'react'
import Nav from './components/Nav.jsx'
import KpiSection from './components/KpiSection.jsx'
import Playback from './components/Playback.jsx'
import Topology from './components/Topology.jsx'
import CiTable from './components/CiTable.jsx'
import ProvenancePanel from './components/ProvenancePanel.jsx'
import EmptyState from './components/EmptyState.jsx'
import { loadAll } from './lib/api.js'
import { enrichCis } from './lib/derive.js'

export default function App() {
  const [state, setState] = useState({ status: 'loading' })
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    let alive = true
    loadAll()
      .then((res) => {
        if (alive) setState({ status: 'ready', ...res })
      })
      .catch((err) => {
        if (alive) setState({ status: 'error', error: err.message })
      })
    return () => {
      alive = false
    }
  }, [])

  const cis = state.cis?.data || []
  const relationships = state.relationships?.data || []
  const timeline = state.timeline?.data || []
  const health = state.health?.data || null

  const enrichedCis = useMemo(() => enrichCis(cis, timeline), [cis, timeline])

  // Node click from the graph gives a node with an id (sys_id); map back to the
  // full enriched CI so the drawer has every field.
  const openFromNode = (node) => {
    const ci = enrichedCis.find((c) => c.sys_id === node.id)
    if (ci) setSelected(ci)
  }

  if (state.status === 'loading') {
    return (
      <div className="app">
        <div className="main" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
          <span className="mono muted">Loading pipeline output…</span>
        </div>
      </div>
    )
  }

  const allEmpty =
    cis.length === 0 && relationships.length === 0 && timeline.length === 0

  return (
    <div className="app">
      <Nav mock={state.mock} />
      <main className="main">
        {state.status === 'error' ? (
          <div className="section">
            <EmptyState title="Could not reach the pipeline">
              {state.error}. Check <code>VITE_SN_BASE</code> and the proxy, or set{' '}
              <code>VITE_USE_MOCK=true</code> to explore with sample data.
            </EmptyState>
          </div>
        ) : allEmpty ? (
          <div className="section">
            <EmptyState title="Every endpoint is empty">
              The pipeline is reachable but has not published any CIs, relationships or timeline
              events yet. Run an ingest, or set <code>VITE_USE_MOCK=true</code> to preview the
              interface with sample data.
            </EmptyState>
          </div>
        ) : (
          <>
            <KpiSection
              cis={cis}
              relationships={relationships}
              timeline={timeline}
              health={health}
            />
            <Playback
              enrichedCis={enrichedCis}
              timeline={timeline}
              relationships={relationships}
              onNodeClick={openFromNode}
            />
            <Topology
              enrichedCis={enrichedCis}
              relationships={relationships}
              selectedId={selected?.sys_id}
              onNodeClick={openFromNode}
            />
            <CiTable
              enrichedCis={enrichedCis}
              selectedId={selected?.sys_id}
              onRowClick={setSelected}
            />
          </>
        )}
      </main>
      <ProvenancePanel ci={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
