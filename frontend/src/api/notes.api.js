import { apiClient } from './client';

export async function listNotes(params = {}) {
  const res = await apiClient.get('/notes', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getNote(id) {
  const res = await apiClient.get(`/notes/${id}`);
  return res.data.data;
}

export async function createNote(payload) {
  const res = await apiClient.post('/notes', payload);
  return res.data.data;
}

export async function updateNote(id, payload) {
  const res = await apiClient.patch(`/notes/${id}`, payload);
  return res.data.data;
}

export async function deleteNote(id) {
  const res = await apiClient.delete(`/notes/${id}`);
  return res.data.data;
}

