import { apiClient } from './client';

export const signup = (name, email, password) => apiClient
  .post('/auth/signup', { name, email, password })
  .then((r) => r.data);

export const login = (email, password) => apiClient
  .post('/auth/login', { email, password })
  .then((r) => r.data);

export const logout = () => apiClient.post('/auth/logout').then((r) => r.data);

export const getMe = () => apiClient.get('/auth/me').then((r) => r.data);
