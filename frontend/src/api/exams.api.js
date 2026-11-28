import { apiClient } from './client';

export async function listExams(params = {}) {
  const res = await apiClient.get('/exams', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getUpcomingExams(params = {}) {
  const res = await apiClient.get('/exams/upcoming', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getExam(id) {
  const res = await apiClient.get(`/exams/${id}`);
  return res.data.data;
}

export async function createExam(payload) {
  const res = await apiClient.post('/exams', payload);
  return res.data.data;
}

export async function updateExam(id, payload) {
  const res = await apiClient.patch(`/exams/${id}`, payload);
  return res.data.data;
}

export async function deleteExam(id) {
  const res = await apiClient.delete(`/exams/${id}`);
  return res.data.data;
}

