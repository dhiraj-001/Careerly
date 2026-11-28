import { Hono } from 'hono';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import {
  ApiError,
  assertValidId,
  buildPaginationMeta,
  generateId,
  parsePagination,
  parseSort,
  sendSuccess,
  validateBody,
} from '../utils/core.js';
import { addDays, getTimezoneDayBounds } from '../utils/date.js';
import { mapInterview } from '../utils/mappers.js';

const router = new Hono();
router.use('*', authenticate);

const SORT_MAP = {
  scheduledAt: 'i.scheduled_at',
  createdAt: 'i.created_at',
  status: 'i.status',
};

const JOIN_SELECT = `
  SELECT i.*,
    a.status as app_status, a.current_stage as app_current_stage,
    o.id as opp_id, o.title as opp_title, o.company_name as opp_company_name
  FROM interviews i
  LEFT JOIN applications a ON i.application_id = a.id
  LEFT JOIN opportunities o ON a.opportunity_id = o.id
`;

const createSchema = z.object({
  application: z.string().min(1),
  roundName: z.string().trim().min(1).max(160),
  interviewType: z.enum(['PHONE', 'VIDEO', 'IN_PERSON', 'ASSESSMENT', 'OTHER']).optional(),
  scheduledAt: z.string().min(1),
  timezone: z.string().trim().optional(),
  meetingUrl: z.string().trim().max(1000).nullable().optional(),
  location: z.string().trim().max(200).nullable().optional(),
  contactPerson: z.any().optional(),
  status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED']).optional(),
  preparationNotes: z.string().trim().max(5000).nullable().optional(),
  feedbackNotes: z.string().trim().max(5000).nullable().optional(),
});

router.get('/upcoming', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const days = q.days ? Number(q.days) : 30;
  const now = new Date();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const upper = addDays(startUtc, days).toISOString();

  const where = `i.owner_id = ? AND i.status IN ('SCHEDULED','RESCHEDULED') AND i.scheduled_at >= ? AND i.scheduled_at <= ?`;
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`${JOIN_SELECT} WHERE ${where} ORDER BY i.scheduled_at ASC LIMIT ? OFFSET ?`)
      .bind(user._id, now.toISOString(), upper, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM interviews i WHERE ${where}`)
      .bind(user._id, now.toISOString(), upper)
      .first(),
  ]);

  return sendSuccess(c, {
    message: 'Upcoming interviews fetched successfully',
    data: (rows.results || []).map(mapInterview),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.post('/', async (c) => {
  const user = c.get('user');
  const body = validateBody(createSchema, await c.req.json());
  assertValidId(body.application, 'application');

  const app = await c.env.DB.prepare('SELECT id FROM applications WHERE id = ? AND owner_id = ?')
    .bind(body.application, user._id)
    .first();
  if (!app) throw new ApiError(404, 'Application not found');

  const id = generateId();
  const now = new Date().toISOString();
  await c.env.DB.prepare(
    `INSERT INTO interviews (
      id, owner_id, application_id, round_name, interview_type, scheduled_at, timezone,
      meeting_url, location, contact_person_json, status, preparation_notes, feedback_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user._id,
      body.application,
      body.roundName,
      body.interviewType || 'VIDEO',
      new Date(body.scheduledAt).toISOString(),
      body.timezone || user.timezone,
      body.meetingUrl ?? null,
      body.location ?? null,
      body.contactPerson ? JSON.stringify(body.contactPerson) : null,
      body.status || 'SCHEDULED',
      body.preparationNotes ?? null,
      body.feedbackNotes ?? null,
      now,
      now
    )
    .run();

  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE i.id = ?`).bind(id).first();
  return sendSuccess(c, { statusCode: 201, message: 'Interview created successfully', data: mapInterview(row) });
});

router.get('/', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const orderBy = parseSort(q, SORT_MAP, 'scheduledAt', 'asc');

  const clauses = ['i.owner_id = ?'];
  const params = [user._id];
  if (q.application) {
    clauses.push('i.application_id = ?');
    params.push(q.application);
  }
  if (q.status) {
    clauses.push('i.status = ?');
    params.push(q.status);
  }

  const where = clauses.join(' AND ');
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`${JOIN_SELECT} WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM interviews i WHERE ${where}`).bind(...params).first(),
  ]);

  return sendSuccess(c, {
    message: 'Interviews fetched successfully',
    data: (rows.results || []).map(mapInterview),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE i.id = ? AND i.owner_id = ?`).bind(id, user._id).first();
  if (!row) throw new ApiError(404, 'Interview not found');
  return sendSuccess(c, { message: 'Interview fetched successfully', data: mapInterview(row) });
});

router.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const existing = await c.env.DB.prepare('SELECT * FROM interviews WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Interview not found');

  const body = await c.req.json();
  await c.env.DB.prepare(
    `UPDATE interviews SET
      round_name = ?, interview_type = ?, scheduled_at = ?, timezone = ?,
      meeting_url = ?, location = ?, status = ?, preparation_notes = ?, feedback_notes = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`
  )
    .bind(
      body.roundName ?? existing.round_name,
      body.interviewType ?? existing.interview_type,
      body.scheduledAt ? new Date(body.scheduledAt).toISOString() : existing.scheduled_at,
      body.timezone ?? existing.timezone,
      body.meetingUrl !== undefined ? body.meetingUrl : existing.meeting_url,
      body.location !== undefined ? body.location : existing.location,
      body.status ?? existing.status,
      body.preparationNotes !== undefined ? body.preparationNotes : existing.preparation_notes,
      body.feedbackNotes !== undefined ? body.feedbackNotes : existing.feedback_notes,
      new Date().toISOString(),
      id,
      user._id
    )
    .run();

  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE i.id = ?`).bind(id).first();
  return sendSuccess(c, { message: 'Interview updated successfully', data: mapInterview(row) });
});

router.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const res = await c.env.DB.prepare('DELETE FROM interviews WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .run();
  if (!res.meta?.changes) throw new ApiError(404, 'Interview not found');
  return sendSuccess(c, { message: 'Interview deleted successfully', data: null });
});

export default router;

