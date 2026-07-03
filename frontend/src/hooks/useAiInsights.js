import { useMutation } from '@tanstack/react-query';
import { getAiInsights } from '../api/incidentApi';

export function useAiInsights(id) {
  return useMutation({
    mutationFn: () => getAiInsights(id),
  });
}
