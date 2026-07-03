import StatusBadge from './StatusBadge';
import { formatDateTime } from '../utils/formatDate';

export default function StatusHistoryTimeline({ history }) {
  if (!history || history.length === 0) {
    return <p className="empty-state">No status history yet.</p>;
  }

  return (
    <ol className="status-history">
      {history.map((entry, index) => (
        <li className="status-history-item" key={entry.id}>
          {index > 0 && <span className="status-history-arrow" aria-hidden="true">&rarr;</span>}
          <div className="status-history-step">
            <StatusBadge status={entry.to_status} />
            <span className="status-history-time">{formatDateTime(entry.changed_at)}</span>
            {entry.changed_by_name && <span className="status-history-time">by {entry.changed_by_name}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}
