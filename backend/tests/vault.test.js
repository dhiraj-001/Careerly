import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, registerAndLogin } from './helpers.js';

describe('Career Vault (Profiles, Resumes & Links)', () => {
  it('creates, lists, filters, updates, and deletes vault items with ownership isolation', async () => {
    const userA = await registerAndLogin({ email: 'vaulta@example.com' });
    const userB = await registerAndLogin({ email: 'vaultb@example.com' });

    const createRes = await request(app)
      .post('/api/v1/vault')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Backend Resume v3',
        category: 'RESUME',
        url: 'https://drive.google.com/file/d/example/view',
        tag: 'Primary',
        isPinned: true,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.category).toBe('RESUME');
    expect(createRes.body.data.isPinned).toBe(true);
    const id = createRes.body.data._id;

    const listRes = await request(app)
      .get('/api/v1/vault?category=RESUME&search=Backend')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    const otherRes = await request(app)
      .get(`/api/v1/vault/${id}`)
      .set('Authorization', `Bearer ${userB.accessToken}`);
    expect(otherRes.status).toBe(404);

    const updateRes = await request(app)
      .patch(`/api/v1/vault/${id}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ tag: 'Updated v4' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.tag).toBe('Updated v4');

    const delRes = await request(app)
      .delete(`/api/v1/vault/${id}`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(delRes.status).toBe(200);
  });
});

