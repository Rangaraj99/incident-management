const SEVERITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

export default function FilterBar({ severity, status, onChange }) {
  const hasFilters = Boolean(severity || status);

  return (
    <div className="filter-bar" role="search" aria-label="Filter incidents">
      <div className="field">
        <label htmlFor="filter-severity">Severity</label>
        <select
          id="filter-severity"
          value={severity || ''}
          onChange={(e) => onChange({ severity: e.target.value || undefined, status })}
        >
          <option value="">All severities</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-status">Status</label>
        <select
          id="filter-status"
          value={status || ''}
          onChange={(e) => onChange({ severity, status: e.target.value || undefined })}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      <button
        type="button"
        className="btn"
        onClick={() => onChange({ severity: undefined, status: undefined })}
        disabled={!hasFilters}
      >
        Clear filters
      </button>
    </div>
  );
}
