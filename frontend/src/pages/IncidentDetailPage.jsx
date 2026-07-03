import { useParams, Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import SeverityBadge from '../components/SeverityBadge';
import AsyncState from '../components/AsyncState';
import AiInsightsBox from '../components/AiInsightsBox';
import { useIncident } from '../hooks/useIncident';
import { useUpdateStatus } from '../hooks/useUpdateStatus';
import { useUpdateSeverity } from '../hooks/useUpdateSeverity';
import { useAiInsights } from '../hooks/useAiInsights';
import { useFocusHeading } from '../hooks/useFocusHeading';
import { getAllowedNextStatuses } from '../utils/statusTransitions';
import { formatDateTime } from '../utils/formatDate';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const headingRef = useFocusHeading();
  const { data: incident, isLoading, isError, error } = useIncident(id);
  const updateStatus = useUpdateStatus(id);
  const updateSeverity = useUpdateSeverity(id);
  const aiInsights = useAiInsights(id);

  return (
    <div>
      <p><Link to="/">&larr; Back to incidents</Link></p>
      <h1 tabIndex={-1} ref={headingRef}>Incident #{id}</h1>

      <AsyncState isLoading={isLoading} isError={isError} error={error}>
        {incident && (
          <div className="incident-detail-grid">
            <section aria-labelledby="incident-details-heading">
              <h2 id="incident-details-heading">{incident.title}</h2>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <SeverityBadge severity={incident.severity} />
                <StatusBadge status={incident.status} />
              </div>

              <p>{incident.description}</p>

              <dl>
                <dt style={{ fontWeight: 600, color: 'var(--color-navy)' }}>Created</dt>
                <dd>{formatDateTime(incident.created_at)}</dd>
                <dt style={{ fontWeight: 600, color: 'var(--color-navy)' }}>Last updated</dt>
                <dd>{formatDateTime(incident.updated_at)}</dd>
              </dl>

              <div className="field">
                <label htmlFor="status-select">Update status</label>
                <select
                  id="status-select"
                  value={incident.status}
                  onChange={(e) => updateStatus.mutate(e.target.value)}
                  disabled={updateStatus.isPending}
                >
                  <option value={incident.status}>{incident.status.replace('_', ' ')} (current)</option>
                  {getAllowedNextStatuses(incident.status).map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>

              {updateStatus.isError && (
                <p role="alert">
                  {updateStatus.error?.response?.data?.error?.message || 'Failed to update status.'}
                </p>
              )}
            </section>

            <AiInsightsBox
              insights={aiInsights.data}
              isLoading={aiInsights.isPending}
              isError={aiInsights.isError}
              error={aiInsights.error}
              onGenerate={() => aiInsights.mutate()}
              onAcceptSeverity={(severity) => updateSeverity.mutate(severity)}
              currentSeverity={incident.severity}
            />
          </div>
        )}
      </AsyncState>
    </div>
  );
}
