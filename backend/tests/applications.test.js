import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, registerAndLogin } from './helpers.js';

describe('Applications', () => {
  it('creates an application for an owned opportunity, updates opportunity status to APPLIED, and prevents duplicate active application', async () => {
    const { accessToken } = await registerAndLogin();

    const oppRes = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Backend Developer',
        companyName: 'CloudNine',
      });
    const oppId = oppRes.body.data._id;

    const appRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        opportunity: oppId,
        appliedAt: new Date().toISOString(),
        applicationMethod: 'company site',
        resumeVersion: 'v2-backend.pdf',
        coverLetterUsed: true,
      });

    expect(appRes.status).toBe(201);
    expect(appRes.body.data.status).toBe('APPLIED');
    expect(appRes.body.data.statusHistory).toHaveLength(1);

    const updatedOpp = await request(app)
      .get(`/api/v1/opportunities/${oppId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(updatedOpp.body.data.status).toBe('APPLIED');

    const dupRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ opportunity: oppId });
    expect(dupRes.status).toBe(409);
  });

  it('rejects creating an application for another user opportunity', async () => {
    const owner = await registerAndLogin({ email: 'owner@example.com' });
    const other = await registerAndLogin({ email: 'other@example.com' });

    const oppRes = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'Data Intern', companyName: 'DataCo' });

    const res = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${other.accessToken}`)
      .send({ opportunity: oppRes.body.data._id });

    expect(res.status).toBe(404);
  });

  it('tracks status history, supports deliberate reapplication, preserves opportunity on delete, and computes statistics', async () => {
    const { accessToken } = await registerAndLogin();

    const oppRes = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'SWE Intern', companyName: 'Orbit' });
    const oppId = oppRes.body.data._id;

    const createApp = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ opportunity: oppId });
    const appId = createApp.body.data._id;

    const statusRes = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        status: 'INTERVIEW',
        currentStage: 'Technical Round 1',
        note: 'Invited to technical interview',
      });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('INTERVIEW');
    expect(statusRes.body.data.statusHistory).toHaveLength(2);

    const reapplyRes = await request(app)
      .post(`/api/v1/applications/${appId}/reapply`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        resumeVersion: 'v3-updated.pdf',
        note: 'Reapplied for Spring cohort',
      });
    expect(reapplyRes.status).toBe(201);
    expect(reapplyRes.body.data.attemptNumber).toBe(2);
    expect(reapplyRes.body.data.isActive).toBe(true);

    const oldAppRes = await request(app)
      .get(`/api/v1/applications/${appId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(oldAppRes.body.data.isActive).toBe(false);

    const statsRes = await request(app)
      .get('/api/v1/applications/statistics')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.totalApplications).toBe(2);
    expect(statsRes.body.data.activeApplications).toBe(1);

    // Deleting application must not delete its opportunity
    const delRes = await request(app)
      .delete(`/api/v1/applications/${reapplyRes.body.data._id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(delRes.status).toBe(200);

    const oppCheck = await request(app)
      .get(`/api/v1/opportunities/${oppId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(oppCheck.status).toBe(200);
  });
});

