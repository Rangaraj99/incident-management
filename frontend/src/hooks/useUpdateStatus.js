import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateIncidentStatus } from '../api/incidentApi';

export function useUpdateStatus(id) {
  const queryClient = useQueryClient();
  const queryKey = ['incident', id];

  return useMutation({
    mutationFn: (status) => updateIncidentStatus(id, status),
    onMutate: async (status) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (old) => (old ? { ...old, status } : old));
      return { previous };
    },
    onError: (err, status, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['incident-status-history', id] });
    },
  });
}
