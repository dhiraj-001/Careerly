import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, registerAndLogin } from './helpers.js';

describe('Interviews, Notes, Dashboard & General API Behavior', () => {
  it('supports health check, 404 handling, and invalid ObjectId error format', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.success).toBe(true);
    expect(health.body.data.database).toBe('connected');

    const notFound = await request(app).get('/api/v1/nonexistent');
    expect(notFound.status).toBe(404);
    expect(notFound.body).toMatchObject({
      success: false,
      errors: [],
    });

    const { accessToken } = await registerAndLogin();
    const badId = await request(app)
      .get('/api/v1/opportunities/not-an-object-id')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(badId.status).toBe(422);
    expect(badId.body.success).toBe(false);
    expect(badId.body.errors[0].field).toBe('id');
  });

  it('manages interviews and notes and scopes dashboard summary to the current user', async () => {
    const userA = await registerAndLogin({ email: 'dasha@example.com' });
    const userB = await registerAndLogin({ email: 'dashb@example.com' });

    // User B data (should never appear in User A dashboard)
    await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({ title: 'User B Opp', companyName: 'OtherCo' });

    // User A data
    const oppRes = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Backend Engineer',
        companyName: 'UserA Corp',
        opportunityType: 'JOB',
        deadline: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
      });
    const oppId = oppRes.body.data._id;

    const appRes = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ opportunity: oppId });
    const appId = appRes.body.data._id;

    const interviewRes = await request(app)
      .post('/api/v1/interviews')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        application: appId,
        roundName: 'Technical Round 1',
        interviewType: 'VIDEO',
        scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        meetingUrl: 'https://meet.example.com/abc',
      });
    expect(interviewRes.status).toBe(201);

    const upcomingInterviews = await request(app)
      .get('/api/v1/interviews/upcoming')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(upcomingInterviews.status).toBe(200);
    expect(upcomingInterviews.body.data).toHaveLength(1);

    const noteRes = await request(app)
      .post('/api/v1/notes')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        title: 'Prep Checklist',
        content: 'Review system design and MongoDB indexing.',
        relatedEntityType: 'APPLICATION',
        application: appId,
      });
    expect(noteRes.status).toBe(201);

    await request(app)
      .post('/api/v1/watches')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ companyName: 'Future Co' });

    const dashRes = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${userA.accessToken}`);

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.counts.totalSavedOpportunities).toBe(1);
    expect(dashRes.body.data.counts.totalApplications).toBe(1);
    expect(dashRes.body.data.counts.upcomingInterviews).toBe(1);
    expect(dashRes.body.data.counts.activeCompanyWatches).toBe(1);
    expect(dashRes.body.data.applicationsByStatus.APPLIED).toBe(1);
    expect(dashRes.body.data.recentlyAddedOpportunities).toHaveLength(1);
    expect(dashRes.body.data.recentlyAddedOpportunities[0].title).toBe('Backend Engineer');
  });
});

