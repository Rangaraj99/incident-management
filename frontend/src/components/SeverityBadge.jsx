const LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export default function SeverityBadge({ severity }) {
  return (
    <span className="badge" style={{ background: `var(--color-severity-${severity})` }}>
      {LABELS[severity] || severity}
    </span>
  );
}
