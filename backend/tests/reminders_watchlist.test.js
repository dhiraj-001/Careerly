import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { formatDateInTimezone } from '../src/utils/date.js';
import { app, registerAndLogin } from './helpers.js';

describe('Reminders & Company Watchlist', () => {
  it('creates a standalone reminder without an opportunity and supports complete/dismiss', async () => {
    const { accessToken } = await registerAndLogin();
    const futureDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

    const createRes = await request(app)
      .post('/api/v1/reminders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Check ABC Company careers page',
        type: 'CHECK_ADVERTISEMENT',
        remindAt: futureDate,
        priority: 'HIGH',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.status).toBe('PENDING');
    expect(createRes.body.data.opportunity).toBeNull();

    const completeRes = await request(app)
      .patch(`/api/v1/reminders/${createRes.body.data._id}/complete`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.status).toBe('COMPLETED');
    expect(completeRes.body.data.completedAt).toBeTruthy();

    const create2 = await request(app)
      .post('/api/v1/reminders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Follow up with recruiter',
        type: 'FOLLOW_UP',
        remindAt: futureDate,
      });

    const dismissRes = await request(app)
      .patch(`/api/v1/reminders/${create2.body.data._id}/dismiss`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(dismissRes.status).toBe(200);
    expect(dismissRes.body.data.status).toBe('DISMISSED');
  });

  it('keeps past-due reminders PENDING and separates upcoming vs overdue; treats date-only today as not overdue', async () => {
    const { accessToken } = await registerAndLogin({ timezone: 'Asia/Kolkata' });
    const pastIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const futureIso = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    const todayLocal = formatDateInTimezone(new Date(), 'Asia/Kolkata');

    const pastRes = await request(app)
      .post('/api/v1/reminders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Past due reminder',
        remindAt: pastIso,
      });
    expect(pastRes.status).toBe(201);
    expect(pastRes.body.data.status).toBe('PENDING');
    expect(pastRes.body.data.isOverdue).toBe(true);

    const todayRes = await request(app)
      .post('/api/v1/reminders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Due today date-only',
        remindAt: todayLocal,
      });
    expect(todayRes.status).toBe(201);
    expect(todayRes.body.data.isOverdue).toBe(false);

    await request(app)
      .post('/api/v1/reminders')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Future reminder',
        remindAt: futureIso,
      });

    const overdueList = await request(app)
      .get('/api/v1/reminders/overdue')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(overdueList.status).toBe(200);
    expect(overdueList.body.data).toHaveLength(1);
    expect(overdueList.body.data[0].title).toBe('Past due reminder');

    const upcomingList = await request(app)
      .get('/api/v1/reminders/upcoming?days=7')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(upcomingList.status).toBe(200);
    expect(upcomingList.body.data).toHaveLength(2);
  });

  it('creates, lists, checks, and isolates future-advertisement company watches', async () => {
    const userA = await registerAndLogin({ email: 'watcha@example.com' });
    const userB = await registerAndLogin({ email: 'watchb@example.com' });

    const createRes = await request(app)
      .post('/api/v1/watches')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        companyName: 'ABC Company',
        careersPageUrl: 'https://abc.example.com/careers',
        expectedAdDate: '2027-12-15',
        reminderDate: '2027-12-15',
        roleOrDepartment: 'Summer Internships',
        source: 'Campus Placement Cell',
        notes: 'Check ABC Company careers page on 15 December for summer internships',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.status).toBe('ACTIVE');
    const watchId = createRes.body.data._id;

    const listRes = await request(app)
      .get('/api/v1/watches?status=ACTIVE&search=ABC')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    const otherAccess = await request(app)
      .get(`/api/v1/watches/${watchId}`)
      .set('Authorization', `Bearer ${userB.accessToken}`);
    expect(otherAccess.status).toBe(404);

    const checkRes = await request(app)
      .patch(`/api/v1/watches/${watchId}/check`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ notes: 'Checked on Dec 15 - internship not posted yet' });
    expect(checkRes.status).toBe(200);
    expect(checkRes.body.data.status).toBe('CHECKED');
    expect(checkRes.body.data.checkedAt).toBeTruthy();
  });
});

