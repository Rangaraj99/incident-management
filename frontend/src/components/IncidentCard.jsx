import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import SeverityBadge from './SeverityBadge';
import { formatDateTime } from '../utils/formatDate';

export default function IncidentCard({ incident }) {
  return (
    <Link to={`/incidents/${incident.id}`} className="incident-card">
      <h3 style={{ margin: '0 0 0.4rem 0', border: 'none', color: 'var(--color-navy)' }}>{incident.title}</h3>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.4rem' }}>
        <SeverityBadge severity={incident.severity} />
        <StatusBadge status={incident.status} />
      </div>
      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-periwinkle)' }}>
        Created {formatDateTime(incident.created_at)}
      </p>
    </Link>
  );
}
