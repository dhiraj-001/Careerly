import { apiClient } from './client';

export async function listReminders(params = {}) {
  const res = await apiClient.get('/reminders', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getReminder(id) {
  const res = await apiClient.get(`/reminders/${id}`);
  return res.data.data;
}

export async function createReminder(payload) {
  const res = await apiClient.post('/reminders', payload);
  return res.data.data;
}

export async function updateReminder(id, payload) {
  const res = await apiClient.patch(`/reminders/${id}`, payload);
  return res.data.data;
}

export async function deleteReminder(id) {
  const res = await apiClient.delete(`/reminders/${id}`);
  return res.data.data;
}

export async function completeReminder(id) {
  const res = await apiClient.patch(`/reminders/${id}/complete`);
  return res.data.data;
}

export async function dismissReminder(id) {
  const res = await apiClient.patch(`/reminders/${id}/dismiss`);
  return res.data.data;
}

export async function getUpcomingReminders(params = {}) {
  const res = await apiClient.get('/reminders/upcoming', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getOverdueReminders(params = {}) {
  const res = await apiClient.get('/reminders/overdue', { params });
  return { items: res.data.data, meta: res.data.meta };
}

