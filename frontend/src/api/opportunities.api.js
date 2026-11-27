import { apiClient } from './client';

export async function listOpportunities(params = {}) {
  const res = await apiClient.get('/opportunities', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getOpportunity(id) {
  const res = await apiClient.get(`/opportunities/${id}`);
  return res.data.data;
}

export async function createOpportunity(payload) {
  const res = await apiClient.post('/opportunities', payload);
  return res.data.data;
}

export async function updateOpportunity(id, payload) {
  const res = await apiClient.patch(`/opportunities/${id}`, payload);
  return res.data.data;
}

export async function deleteOpportunity(id) {
  const res = await apiClient.delete(`/opportunities/${id}`);
  return res.data.data;
}

export async function updateOpportunityStatus(id, status) {
  const res = await apiClient.patch(`/opportunities/${id}/status`, { status });
  return res.data.data;
}

export async function toggleOpportunityBookmark(id, isBookmarked) {
  const body = isBookmarked !== undefined ? { isBookmarked } : {};
  const res = await apiClient.patch(`/opportunities/${id}/bookmark`, body);
  return res.data.data;
}

export async function getUpcomingDeadlines(params = {}) {
  const res = await apiClient.get('/opportunities/upcoming-deadlines', { params });
  return { items: res.data.data, meta: res.data.meta };
}

export async function getOverdueDeadlines(params = {}) {
  const res = await apiClient.get('/opportunities/overdue-deadlines', { params });
  return { items: res.data.data, meta: res.data.meta };
}

