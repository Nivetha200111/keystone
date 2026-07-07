// Pure transforms from raw API slices into everything the UI renders.
// No React, no side effects, so it is easy to reason about and reuse.

// --- Class taxonomy --------------------------------------------------------
// Maps a ServiceNow CMDB class name onto one of four shape groups used by the
// topology graph, plus a short human label.

const CLASS_RULES = [
  { test: /db|database|mysql|oracle|mssql|postgres/i, group: 'database', label: 'Database' },
  { test: /win|windows/i, group: 'server', label: 'Windows Server' },
  { test: /linux|unix|esx|server/i, group: 'server', label: 'Linux Server' },
  { test: /network|switch|router|firewall|ip_switch/i, group: 'network', label: 'Network' },
  { test: /appl|application|service|software/i, group: 'application', label: 'Application' },
]

export const GROUP_LABELS = {
  server: 'Server',
  database: 'Database',
  application: 'Application',
  network: 'Network',
}

export function classify(className) {
  if (!className) return { group: 'application', label: 'Unclassified' }
  // Strip the common `cmdb_ci_` prefix so its "db" (from cm-db) does not match
  // the database rule for every class.
  const suffix = String(className).replace(/^cmdb_ci_/i, '')
  for (const rule of CLASS_RULES) {
    if (rule.test.test(suffix)) return { group: rule.group, label: rule.label }
  }
  return { group: 'application', label: className }
}

// --- Name normalization for joining CIs to timeline events -----------------

export function normName(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

// --- Confidence bands ------------------------------------------------------

export const CONF_BANDS = ['high', 'medium', 'low']

export function confBand(c) {
  if (c == null) return 'low'
  if (c >= 0.85) return 'high'
  if (c >= 0.7) return 'medium'
  return 'low'
}

// --- Operation to outcome bucket (used by KPIs and the Sankey) -------------

export const OUTCOMES = {
  INSERT: 'New CI',
  UPDATE: 'Merged by IRE',
  NO_CHANGE: 'Merged by IRE',
  INSERT_AS_INCOMPLETE: 'Needs Review',
}

export const OUTCOME_ORDER = ['New CI', 'Merged by IRE', 'Needs Review']

export function outcomeFor(operation) {
  return OUTCOMES[operation] || 'New CI'
}

const LOW_CONF_REVIEW = 0.7

export function needsReview(ev) {
  return (
    ev.operation === 'INSERT_AS_INCOMPLETE' ||
    (ev.confidence != null && ev.confidence < LOW_CONF_REVIEW)
  )
}

// --- Synthesized AI reasoning ----------------------------------------------
// The timeline endpoint does not carry a reasoning string, so we compose a
// descriptive one from the fields we do have. A real reasoning field wins.

export function reasoningFor(ev) {
  if (!ev) return null
  if (ev.reasoning || ev.ai_reasoning) return ev.reasoning || ev.ai_reasoning
  const { label } = classify(ev.className)
  const pct = ev.confidence != null ? `${Math.round(ev.confidence * 100)}%` : 'unknown'
  const opText =
    {
      INSERT: `mapped to ${label} and inserted as a new CI`,
      UPDATE: `matched an existing CI; IRE reconciled attributes`,
      NO_CHANGE: `identified as a duplicate of an existing CI; no change applied`,
      INSERT_AS_INCOMPLETE: `mapped to ${label} but flagged incomplete for human review`,
    }[ev.operation] || `mapped to ${label}`
  return `Record from ${ev.source || 'unknown source'} ${opText} (confidence ${pct}).`
}

// --- Enrich CIs with their best matching migration event -------------------
// Prefers an INSERT-style event, else the highest-sequence event by name.

export function enrichCis(cis = [], timeline = []) {
  const byName = new Map()
  for (const ev of timeline) {
    const key = normName(ev.name)
    const arr = byName.get(key) || []
    arr.push(ev)
    byName.set(key, arr)
  }

  return cis.map((ci) => {
    const events = byName.get(normName(ci.name)) || []
    const best =
      events.find(
        (e) => e.operation === 'INSERT' || e.operation === 'INSERT_AS_INCOMPLETE',
      ) || events.slice().sort((a, b) => (b.seq || 0) - (a.seq || 0))[0] || null
    const cls = classify(best?.className)
    return {
      ...ci,
      className: best?.className || null,
      group: cls.group,
      classLabel: cls.label,
      source: best?.source || null,
      confidence: best?.confidence ?? null,
      operation: best?.operation || null,
      reasoning: reasoningFor(best),
      eventCount: events.length,
    }
  })
}

// --- KPIs ------------------------------------------------------------------

export function computeKpis({ cis = [], relationships = [], timeline = [] }) {
  const created = timeline.filter(
    (e) => e.operation === 'INSERT' || e.operation === 'INSERT_AS_INCOMPLETE',
  ).length
  const merged = timeline.filter(
    (e) => e.operation === 'NO_CHANGE' || e.operation === 'UPDATE',
  ).length
  const review = timeline.filter(needsReview).length

  return {
    cisCreated: created || cis.length,
    duplicatesMerged: merged,
    relationshipsInferred: relationships.length,
    needsReview: review,
  }
}

// --- Topology graph data ---------------------------------------------------
// Nodes come from enriched CIs. Edges come from relationships, kept only when
// both endpoints exist.

export function buildGraph(enrichedCis = [], relationships = []) {
  const ids = new Set(enrichedCis.map((c) => c.sys_id))
  const nodes = enrichedCis.map((c) => ({
    id: c.sys_id,
    name: c.name,
    group: c.group,
    classLabel: c.classLabel,
    status: c.status,
    source: c.source,
    confidence: c.confidence,
    operation: c.operation,
  }))
  const links = relationships
    .filter((r) => ids.has(r.parent_sys_id) && ids.has(r.child_sys_id))
    .map((r) => ({ source: r.parent_sys_id, target: r.child_sys_id, type: r.type }))
  return { nodes, links }
}

// --- Sankey data up to a given event index (for playback) ------------------
// Left column = sources, right column = outcome buckets. Value = record count.

export function buildSankey(timeline = [], upToIndex = timeline.length) {
  const slice = timeline.slice(0, Math.max(0, upToIndex))
  const flows = new Map() // key -> { src, out, value }
  const sources = new Set()
  const outcomes = new Set()

  for (const ev of slice) {
    const src = ev.source || 'unknown source'
    const out = outcomeFor(ev.operation)
    sources.add(src)
    outcomes.add(out)
    const key = `${src}__${out}`
    const cur = flows.get(key) || { src, out, value: 0 }
    cur.value += 1
    flows.set(key, cur)
  }

  const sourceList = [...sources].sort()
  const outcomeList = OUTCOME_ORDER.filter((o) => outcomes.has(o))

  const nodes = [
    ...sourceList.map((s) => ({ id: `src:${s}`, label: s, kind: 'source' })),
    ...outcomeList.map((o) => ({ id: `out:${o}`, label: o, kind: 'outcome' })),
  ]
  const nodeIndex = new Map(nodes.map((n, i) => [n.id, i]))

  const links = []
  for (const { src, out, value } of flows.values()) {
    links.push({
      source: nodeIndex.get(`src:${src}`),
      target: nodeIndex.get(`out:${out}`),
      value,
      outcome: out,
    })
  }

  return { nodes, links }
}
