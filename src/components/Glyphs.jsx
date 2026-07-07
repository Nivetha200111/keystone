// Status and operation shown by shape + text, never color alone.

const STATUS_SHAPE = {
  Operational: '●', // filled circle
  'Non-Operational': '▲', // triangle
  Retired: '○', // hollow circle
  Absent: '✕', // cross
}

export function StatusGlyph({ status }) {
  const shape = STATUS_SHAPE[status] || '▫'
  return (
    <span className="status" title={status || 'Unknown'}>
      <span className="status__glyph" aria-hidden="true">
        {shape}
      </span>
      {status || 'Unknown'}
    </span>
  )
}

const OP_SHAPE = {
  INSERT: '+', // plus
  UPDATE: '◐', // half circle
  NO_CHANGE: '=', // equals
  INSERT_AS_INCOMPLETE: '△', // hollow triangle
}

const OP_LABEL = {
  INSERT: 'Insert',
  UPDATE: 'Update',
  NO_CHANGE: 'No change',
  INSERT_AS_INCOMPLETE: 'Incomplete',
}

export function OpGlyph({ operation }) {
  if (!operation) return <span className="muted mono">—</span>
  const shape = OP_SHAPE[operation] || '·'
  return (
    <span className="status" title={operation}>
      <span className="status__glyph" aria-hidden="true">
        {shape}
      </span>
      {OP_LABEL[operation] || operation}
    </span>
  )
}
