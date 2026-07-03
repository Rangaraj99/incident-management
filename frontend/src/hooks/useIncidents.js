import { useQuery } from '@tanstack/react-query';
import { getIncidents } from '../api/incidentApi';

export function useIncidents(filters) {
  return useQuery({
    queryKey: ['incidents', filters],
    queryFn: () => getIncidents(filters),
    placeholderData: (previousData) => previousData,
  });
}
