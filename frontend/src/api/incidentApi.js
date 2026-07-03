import { apiClient } from './client';

export const getIncidents = (params) => apiClient.get('/incidents', { params }).then((r) => r.data);

export const getIncidentById = (id) => apiClient.get(`/incidents/${id}`).then((r) => r.data);

export const createIncident = (data) => apiClient.post('/incidents', data).then((r) => r.data);

export const updateIncidentStatus = (id, status) => apiClient
  .patch(`/incidents/${id}/status`, { status })
  .then((r) => r.data);

export const getIncidentStatusHistory = (id) => apiClient
  .get(`/incidents/${id}/status-history`)
  .then((r) => r.data);

export const updateIncidentSeverity = (id, severity) => apiClient
  .patch(`/incidents/${id}/severity`, { severity })
  .then((r) => r.data);

export const getAiInsights = (id) => apiClient.post(`/incidents/${id}/ai-insights`).then((r) => r.data);
