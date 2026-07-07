import { computeKpis } from '../lib/derive.js'

// Big-number cards. The numbers are the hero. One card (needs review) borrows
// the accent because it is the figure an operator acts on.

function Kpi({ label, value, foot, flag }) {
  return (
    <div className={`kpi ${flag ? 'kpi--flag' : ''}`}>
      <div className="kpi__label">
        <span className="label">{label}</span>
      </div>
      <div className="kpi__value">{value}</div>
      <div className="kpi__foot">{foot}</div>
    </div>
  )
}

function HealthStrip({ health }) {
  const metrics = [
    { k: 'score', label: 'Health score' },
    { k: 'completeness', label: 'Completeness' },
    { k: 'correctness', label: 'Correctness' },
    { k: 'compliance', label: 'Compliance' },
  ]
  if (!health) {
    return (
      <div className="panel" style={{ marginTop: 'var(--s-4)' }}>
        <div className="panel__body">
          <span className="label">Governance</span>
          <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>
            No health score published yet. The <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>/health</code> endpoint returned nothing.
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="panel" style={{ marginTop: 'var(--s-4)' }}>
      <div className="panel__head">
        <span className="label">Governance</span>
        <span className="mono muted" style={{ fontSize: 11 }}>0 to 100</span>
      </div>
      <div className="panel__body" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--s-4)' }}>
        {metrics.map((m) => {
          const v = health[m.k]
          return (
            <div key={m.k}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="label">{m.label}</span>
                <span className="mono" style={{ fontSize: 14 }}>{v == null ? '—' : v}</span>
              </div>
              <div className="conf__bar" style={{ width: '100%', marginTop: 6, height: 6 }}>
                <span
                  className="conf__fill"
                  style={{ width: `${Math.max(0, Math.min(100, v ?? 0))}%`, background: 'var(--g-70)' }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function KpiSection({ cis, relationships, timeline, health }) {
  const k = computeKpis({ cis, relationships, timeline })
  return (
    <section id="kpis" className="section">
      <div className="section__head">
        <span className="section__index">01</span>
        <span className="section__title">Signals</span>
        <span className="section__desc">
          What the AI mapping and the IRE reconciliation produced across the ingest.
        </span>
      </div>
      <div className="kpi-grid">
        <Kpi label="CIs created" value={k.cisCreated} foot="INSERT + INSERT_AS_INCOMPLETE" />
        <Kpi
          label="Merged by IRE"
          value={k.duplicatesMerged}
          foot="NO_CHANGE + UPDATE"
        />
        <Kpi
          label="Relationships inferred"
          value={k.relationshipsInferred}
          foot="parent / child edges"
        />
        <Kpi
          label="Needs review"
          value={k.needsReview}
          foot="incomplete or low confidence"
          flag
        />
      </div>
      <HealthStrip health={health} />
    </section>
  )
}
