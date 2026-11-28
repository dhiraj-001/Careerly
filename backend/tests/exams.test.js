import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, registerAndLogin } from './helpers.js';

describe('Exams', () => {
  it('creates, lists, filters, updates, and deletes applied exams with date-only preservation and ownership isolation', async () => {
    const userA = await registerAndLogin({ email: 'exama@example.com', timezone: 'Asia/Kolkata' });
    const userB = await registerAndLogin({ email: 'examb@example.com' });

    const createRes = await request(app)
      .post('/api/v1/exams')
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({
        examName: 'GATE CS 2027',
        conductingBody: 'IIT',
        examDate: '2027-02-07',
        status: 'APPLIED',
        registrationNumber: 'CS27S10042',
        syllabusTopics: ['Algorithms', 'OS', 'DBMS'],
        preparationNotes: 'Revise dynamic programming and paging.',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.status).toBe('APPLIED');
    expect(createRes.body.data.examDateIsDateOnly).toBe(true);
    expect(createRes.body.data.examLocalDate).toBe('2027-02-07');
    const examId = createRes.body.data._id;

    const upcomingRes = await request(app)
      .get('/api/v1/exams/upcoming?days=365')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(upcomingRes.status).toBe(200);
    expect(upcomingRes.body.data).toHaveLength(1);

    const searchRes = await request(app)
      .get('/api/v1/exams?search=Algorithms')
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);

    // User B cannot access User A's exam
    const otherRes = await request(app)
      .get(`/api/v1/exams/${examId}`)
      .set('Authorization', `Bearer ${userB.accessToken}`);
    expect(otherRes.status).toBe(404);

    const updateRes = await request(app)
      .patch(`/api/v1/exams/${examId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`)
      .send({ status: 'ADMIT_CARD_OUT', examCenter: 'Bengaluru' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.status).toBe('ADMIT_CARD_OUT');

    const delRes = await request(app)
      .delete(`/api/v1/exams/${examId}`)
      .set('Authorization', `Bearer ${userA.accessToken}`);
    expect(delRes.status).toBe(200);
  });
});

