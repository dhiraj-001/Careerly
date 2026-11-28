import { apiClient } from './client';

export async function listVaultItems(params = {}) {
  const res = await apiClient.get('/vault', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function createVaultItem(payload) {
  const res = await apiClient.post('/vault', payload);
  return res.data.data;
}

export async function updateVaultItem(id, payload) {
  const res = await apiClient.patch(`/vault/${id}`, payload);
  return res.data.data;
}

export async function deleteVaultItem(id) {
  const res = await apiClient.delete(`/vault/${id}`);
  return res.data.data;
}

