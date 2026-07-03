import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateIncidentSeverity } from '../api/incidentApi';

export function useUpdateSeverity(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (severity) => updateIncidentSeverity(id, severity),
    onSuccess: (incident) => {
      queryClient.setQueryData(['incident', id], incident);
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
    },
  });
}
