import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { Application } from '../src/modules/applications/application.model.js';
import { app, registerAndLogin } from './helpers.js';

describe('Opportunities', () => {
  it('creates a saved opportunity without creating an application and allows null deadline', async () => {
    const { accessToken } = await registerAndLogin();

    const res = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Backend Engineering Intern',
        companyName: 'Acme Corp',
        opportunityType: 'INTERNSHIP',
        workMode: 'REMOTE',
        sourceName: 'LinkedIn',
        sourceUrl: 'https://example.com/jobs/123',
        tags: ['nodejs', 'mongodb'],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('SAVED');
    expect(res.body.data.deadline).toBeNull();

    const appCount = await Application.countDocuments({});
    expect(appCount).toBe(0);
  });

  it('prevents duplicate opportunity with same company, title, and sourceUrl', async () => {
    const { accessToken } = await registerAndLogin();
    const payload = {
      title: 'Software Engineer',
      companyName: 'Beta Labs',
      sourceUrl: 'https://betalabs.example/jobs/swe',
    };

    const first = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(payload);
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(payload);
    expect(duplicate.status).toBe(409);
  });

  it('rejects invalid data and preserves date-only deadline calendar day in user timezone', async () => {
    const { accessToken } = await registerAndLogin({ timezone: 'Asia/Kolkata' });

    const invalid = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: '',
        sourceUrl: 'ftp://invalid-protocol.example',
      });
    expect(invalid.status).toBe(422);

    const created = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Summer Intern',
        companyName: 'Timezone Co',
        deadline: '2027-03-15',
      });

    expect(created.status).toBe(201);
    expect(created.body.data.deadlineIsDateOnly).toBe(true);
    expect(created.body.data.deadlineLocalDate).toBe('2027-03-15');
  });

  it('lists, filters, searches, sorts, and paginates opportunities safely', async () => {
    const { accessToken } = await registerAndLogin();

    await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Node.js Backend Developer',
        companyName: 'Alpha Tech',
        opportunityType: 'JOB',
        workMode: 'REMOTE',
        priority: 'HIGH',
        isBookmarked: true,
        tags: ['express', 'mongodb'],
      });

    await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Frontend Intern',
        companyName: 'Gamma Studio',
        opportunityType: 'INTERNSHIP',
        workMode: 'ONSITE',
        priority: 'LOW',
      });

    const filtered = await request(app)
      .get('/api/v1/opportunities?search=Node.js&opportunityType=JOB&isBookmarked=true&limit=200')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].companyName).toBe('Alpha Tech');
    // Max limit enforced at 100
    expect(filtered.body.meta.limit).toBe(100);

    const invalidSort = await request(app)
      .get('/api/v1/opportunities?sortBy=$where')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(invalidSort.status).toBe(422);
  });

  it('enforces ownership so user A cannot read, update, or delete user B opportunities', async () => {
    const userA = await registerAndLogin({ email: 'usera@example.com' });
    const userB = await registerAndLogin({ email: 'userb@example.com' });

    const created = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${userB.accessToken}`)
      .send({
        title: 'Private Role',
        companyName: 'Secret Corp',
      });
    const oppId = created.body.data._id;

    const readA = await request(app)
      .get(`/api/v1/opportunities/${oppId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(readA.status).toBe(404);

    const updateA = await request(app)
      .patch(`/api/v1/opportunities/${oppId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ title: 'Hacked' });
    expect(updateA.status).toBe(404);

    const deleteA = await request(app)
      .delete(`/api/v1/opportunities/${oppId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(deleteA.status).toBe(404);
  });

  it('returns upcoming and overdue deadlines separately', async () => {
    const { accessToken } = await registerAndLogin();
    const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const past = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

    await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Soon Opp', companyName: 'Co1', deadline: soon });

    await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Past Opp', companyName: 'Co2', deadline: past });

    const upcomingRes = await request(app)
      .get('/api/v1/opportunities/upcoming-deadlines?days=7')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.body.data).toHaveLength(1);
    expect(upcomingRes.body.data[0].title).toBe('Soon Opp');

    const overdueRes = await request(app)
      .get('/api/v1/opportunities/overdue-deadlines')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(overdueRes.status).toBe(200);
    expect(overdueRes.body.data).toHaveLength(1);
    expect(overdueRes.body.data[0].title).toBe('Past Opp');
  });
});

