const LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export default function StatusBadge({ status }) {
  return (
    <span className="badge" style={{ background: `var(--color-status-${status})` }}>
      {LABELS[status] || status}
    </span>
  );
}
