import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import SeverityBadge from './SeverityBadge';
import IncidentCard from './IncidentCard';
import { formatDateTime } from '../utils/formatDate';

export default function IncidentList({ incidents }) {
  if (incidents.length === 0) {
    return <p className="empty-state">No incidents match the current filters.</p>;
  }

  return (
    <>
      <table>
        <caption style={{ textAlign: 'left', marginBottom: '0.5rem', fontWeight: 600, color: 'var(--color-navy)' }}>
          Incidents
        </caption>
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">Severity</th>
            <th scope="col">Status</th>
            <th scope="col">Created</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr key={incident.id}>
              <td>
                <Link to={`/incidents/${incident.id}`}>{incident.title}</Link>
              </td>
              <td><SeverityBadge severity={incident.severity} /></td>
              <td><StatusBadge status={incident.status} /></td>
              <td>{formatDateTime(incident.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="card-list">
        {incidents.map((incident) => (
          <IncidentCard key={incident.id} incident={incident} />
        ))}
      </div>
    </>
  );
}
