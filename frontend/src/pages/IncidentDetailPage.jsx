import { useParams, Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import SeverityBadge from '../components/SeverityBadge';
import AsyncState from '../components/AsyncState';
import AiInsightsBox from '../components/AiInsightsBox';
import StatusActions from '../components/StatusActions';
import StatusHistoryTimeline from '../components/StatusHistoryTimeline';
import { useIncident } from '../hooks/useIncident';
import { useIncidentStatusHistory } from '../hooks/useIncidentStatusHistory';
import { useUpdateStatus } from '../hooks/useUpdateStatus';
import { useUpdateSeverity } from '../hooks/useUpdateSeverity';
import { useAiInsights } from '../hooks/useAiInsights';
import { useFocusHeading } from '../hooks/useFocusHeading';
import { formatDateTime } from '../utils/formatDate';
import { useAuth } from '../context/AuthContext';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const headingRef = useFocusHeading();
  const { user } = useAuth();
  const { data: incident, isLoading, isError, error } = useIncident(id);
  const statusHistory = useIncidentStatusHistory(id);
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
                <dt style={{ fontWeight: 600, color: 'var(--color-navy)' }}>Reported by</dt>
                <dd>{incident.created_by_name || 'Unknown'}</dd>
                <dt style={{ fontWeight: 600, color: 'var(--color-navy)' }}>Created</dt>
                <dd>{formatDateTime(incident.created_at)}</dd>
                <dt style={{ fontWeight: 600, color: 'var(--color-navy)' }}>Last updated</dt>
                <dd>{formatDateTime(incident.updated_at)}{incident.updated_by_name ? ` by ${incident.updated_by_name}` : ''}</dd>
              </dl>

              <h3>Status</h3>
              <StatusActions
                currentStatus={incident.status}
                isPending={updateStatus.isPending}
                onTransition={(status) => updateStatus.mutateAsync(status).catch(() => {})}
              />

              {updateStatus.isError && (
                <p role="alert">
                  {updateStatus.error?.response?.data?.error?.message || 'Failed to update status.'}
                </p>
              )}

              <h3>History</h3>
              <StatusHistoryTimeline history={statusHistory.data} />
            </section>

            <AiInsightsBox
              insights={aiInsights.data}
              isLoading={aiInsights.isPending}
              isError={aiInsights.isError}
              error={aiInsights.error}
              onGenerate={() => aiInsights.mutate()}
              onAcceptSeverity={(severity) => updateSeverity.mutate(severity)}
              currentSeverity={incident.severity}
              canManageSeverity={user?.role === 'admin'}
            />
          </div>
        )}
      </AsyncState>
    </div>
  );
}
