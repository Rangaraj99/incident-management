import { useQuery } from '@tanstack/react-query';
import { getIncidentStatusHistory } from '../api/incidentApi';

export function useIncidentStatusHistory(id) {
  return useQuery({
    queryKey: ['incident-status-history', id],
    queryFn: () => getIncidentStatusHistory(id),
    enabled: Boolean(id),
  });
}
