import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

export async function registerAndLogin(overrides = {}) {
  const payload = {
    name: overrides.name || 'Test User',
    email: overrides.email || `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}@example.com`,
    password: overrides.password || 'Password123',
    timezone: overrides.timezone || 'Asia/Kolkata',
  };

  const res = await request(app).post('/api/v1/auth/register').send(payload);
  return {
    status: res.status,
    user: res.body.data?.user,
    accessToken: res.body.data?.tokens?.accessToken,
    refreshToken: res.body.data?.tokens?.refreshToken,
    payload,
  };
}

