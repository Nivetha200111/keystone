import { OpGlyph, StatusGlyph } from './Glyphs.jsx'
import Confidence from './Confidence.jsx'

// Side drawer showing where a CI came from and what the AI + IRE did with it.
// Fed by an enriched CI (CI table) or a graph node (topology). Both carry the
// same provenance fields.

function Field({ k, children, prose }) {
  return (
    <div className="field">
      <div className="field__k">{k}</div>
      <div className={`field__v ${prose ? 'field__v--prose' : ''}`}>{children}</div>
    </div>
  )
}

export default function ProvenancePanel({ ci, onClose }) {
  const open = Boolean(ci)
  return (
    <aside className="drawer" data-open={open} aria-hidden={!open}>
      {ci && (
        <>
          <div className="drawer__head">
            <div>
              <div className="label">Provenance</div>
              <div className="display" style={{ fontSize: 18, marginTop: 4 }}>
                {ci.name}
              </div>
              <div className="mono muted" style={{ fontSize: 12, marginTop: 2 }}>
                {ci.classLabel || 'Unclassified'}
              </div>
            </div>
            <button className="iconbtn" onClick={onClose} aria-label="Close panel">
              ✕
            </button>
          </div>
          <div className="drawer__body">
            <Field k="Source">{ci.source || 'Not recorded'}</Field>
            <Field k="AI reasoning" prose>
              {ci.reasoning || 'No mapping rationale recorded for this record.'}
            </Field>
            <Field k="IRE operation">
              <OpGlyph operation={ci.operation} />
            </Field>
            <Field k="Confidence">
              <Confidence value={ci.confidence} />
            </Field>
            <Field k="Status">
              <StatusGlyph status={ci.status} />
            </Field>
            {ci.os ? <Field k="OS">{ci.os}</Field> : null}
            {ci.ip ? <Field k="IP">{ci.ip}</Field> : null}
            {ci.ram ? <Field k="RAM (MB)">{ci.ram}</Field> : null}
            <Field k="Owner">{ci.owner ? ci.owner : 'Unassigned'}</Field>
            <Field k="sys_id">{ci.sys_id}</Field>
          </div>
        </>
      )}
    </aside>
  )
}
