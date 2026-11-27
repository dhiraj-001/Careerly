import { apiClient } from './client';

export async function listWatches(params = {}) {
  const res = await apiClient.get('/watches', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getWatch(id) {
  const res = await apiClient.get(`/watches/${id}`);
  return res.data.data;
}

export async function createWatch(payload) {
  const res = await apiClient.post('/watches', payload);
  return res.data.data;
}

export async function updateWatch(id, payload) {
  const res = await apiClient.patch(`/watches/${id}`, payload);
  return res.data.data;
}

export async function deleteWatch(id) {
  const res = await apiClient.delete(`/watches/${id}`);
  return res.data.data;
}

export async function checkWatch(id, payload = {}) {
  const res = await apiClient.patch(`/watches/${id}/check`, payload);
  return res.data.data;
}

