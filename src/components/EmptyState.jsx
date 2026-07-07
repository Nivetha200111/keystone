// Clear empty state in the interface's voice. Says what is missing and why.

export default function EmptyState({ title, children }) {
  return (
    <div className="empty">
      <div className="empty__title">{title}</div>
      <div className="empty__body">{children}</div>
    </div>
  )
}
