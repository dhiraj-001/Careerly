import { apiClient } from './client';

export async function listApplications(params = {}) {
  const res = await apiClient.get('/applications', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getApplication(id) {
  const res = await apiClient.get(`/applications/${id}`);
  return res.data.data;
}

export async function createApplication(payload) {
  const res = await apiClient.post('/applications', payload);
  return res.data.data;
}

export async function updateApplication(id, payload) {
  const res = await apiClient.patch(`/applications/${id}`, payload);
  return res.data.data;
}

export async function deleteApplication(id) {
  const res = await apiClient.delete(`/applications/${id}`);
  return res.data.data;
}

export async function updateApplicationStatus(id, payload) {
  const res = await apiClient.patch(`/applications/${id}/status`, payload);
  return res.data.data;
}

export async function reapplyApplication(id, payload = {}) {
  const res = await apiClient.post(`/applications/${id}/reapply`, payload);
  return res.data.data;
}

export async function getApplicationStatistics() {
  const res = await apiClient.get('/applications/statistics');
  return res.data.data;
}

