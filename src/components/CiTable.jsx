import { useMemo, useState } from 'react'
import { OpGlyph, StatusGlyph } from './Glyphs.jsx'
import Confidence from './Confidence.jsx'
import EmptyState from './EmptyState.jsx'

// Sortable CI table. Row click opens the same provenance drawer as the graph.

const COLUMNS = [
  { key: 'name', label: 'Name', mono: true },
  { key: 'classLabel', label: 'Class' },
  { key: 'status', label: 'Status' },
  { key: 'source', label: 'Source', mono: true },
  { key: 'confidence', label: 'Confidence', numeric: true },
  { key: 'operation', label: 'IRE operation' },
]

export default function CiTable({ enrichedCis, selectedId, onRowClick }) {
  const [sortKey, setSortKey] = useState('name')
  const [dir, setDir] = useState('asc')

  const sorted = useMemo(() => {
    const rows = [...enrichedCis]
    rows.sort((a, b) => {
      let av = a[sortKey]
      let bv = b[sortKey]
      if (av == null) av = sortKey === 'confidence' ? -1 : ''
      if (bv == null) bv = sortKey === 'confidence' ? -1 : ''
      if (typeof av === 'number' && typeof bv === 'number') return av - bv
      return String(av).localeCompare(String(bv), undefined, { numeric: true })
    })
    if (dir === 'desc') rows.reverse()
    return rows
  }, [enrichedCis, sortKey, dir])

  const toggleSort = (key) => {
    if (key === sortKey) setDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setDir('asc')
    }
  }

  return (
    <section id="table" className="section">
      <div className="section__head">
        <span className="section__index">04</span>
        <span className="section__title">CI register</span>
        <span className="section__desc">
          Every CI with its source, mapping confidence and IRE outcome. Click a row for provenance.
        </span>
      </div>

      {enrichedCis.length === 0 ? (
        <EmptyState title="No CIs to list">
          The <code>/cis</code> endpoint returned nothing. Records appear here once they land in the CMDB.
        </EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                {COLUMNS.map((c) => (
                  <th
                    key={c.key}
                    onClick={() => toggleSort(c.key)}
                    aria-sort={sortKey === c.key ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    {c.label}
                    {sortKey === c.key && <span className="sort">{dir === 'asc' ? '▲' : '▼'}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((ci) => (
                <tr
                  key={ci.sys_id}
                  onClick={() => onRowClick(ci)}
                  aria-selected={ci.sys_id === selectedId}
                >
                  <td className="v">{ci.name}</td>
                  <td>{ci.classLabel || <span className="muted">Unclassified</span>}</td>
                  <td>
                    <StatusGlyph status={ci.status} />
                  </td>
                  <td className="v">{ci.source || <span className="muted">—</span>}</td>
                  <td>
                    <Confidence value={ci.confidence} />
                  </td>
                  <td>
                    <OpGlyph operation={ci.operation} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
