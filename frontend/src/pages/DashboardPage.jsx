import { useState } from 'react';
import FilterBar from '../components/FilterBar';
import IncidentList from '../components/IncidentList';
import IncidentForm from '../components/IncidentForm';
import Pagination from '../components/Pagination';
import AsyncState from '../components/AsyncState';
import { useIncidents } from '../hooks/useIncidents';
import { useCreateIncident } from '../hooks/useCreateIncident';
import { useFocusHeading } from '../hooks/useFocusHeading';

const PAGE_SIZE = 10;

export default function DashboardPage() {
  const headingRef = useFocusHeading();
  const [filters, setFilters] = useState({ severity: undefined, status: undefined, page: 1 });
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading, isError, error } = useIncidents({ ...filters, pageSize: PAGE_SIZE });
  const createIncident = useCreateIncident();

  const handleFilterChange = (next) => setFilters({ ...next, page: 1 });
  const handlePageChange = (page) => setFilters((f) => ({ ...f, page }));

  const handleCreate = async (payload) => {
    try {
      await createIncident.mutateAsync(payload);
      setShowForm(false);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div>
      <h1 tabIndex={-1} ref={headingRef}>Incidents</h1>

      <button type="button" className="btn btn-accent" onClick={() => setShowForm((v) => !v)} style={{ marginBottom: '1.5rem' }}>
        {showForm ? 'Cancel' : 'New Incident'}
      </button>

      {showForm && (
        <section aria-labelledby="new-incident-heading" style={{ marginBottom: '2rem' }}>
          <h2 id="new-incident-heading">New Incident</h2>
          <IncidentForm
            onSubmit={handleCreate}
            isSubmitting={createIncident.isPending}
            submitError={createIncident.isError ? (createIncident.error?.response?.data?.error?.message || 'Failed to create incident.') : null}
          />
        </section>
      )}

      <FilterBar severity={filters.severity} status={filters.status} onChange={handleFilterChange} />

      <AsyncState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={Boolean(data) && data.data.length === 0}
        emptyMessage="No incidents match the current filters."
      >
        {data && (
          <>
            <IncidentList incidents={data.data} />
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={handlePageChange} />
          </>
        )}
      </AsyncState>
    </div>
  );
}
