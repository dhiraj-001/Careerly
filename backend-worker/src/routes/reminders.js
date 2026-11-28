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
import { addDays, getTimezoneDayBounds, parseDeadlineInput } from '../utils/date.js';
import { mapReminder } from '../utils/mappers.js';

const router = new Hono();
router.use('*', authenticate);

const SORT_MAP = {
  remindAt: 'r.remind_at',
  priority: 'r.priority',
  createdAt: 'r.created_at',
  updatedAt: 'r.updated_at',
};

const JOIN_SELECT = `
  SELECT r.*,
    o.title as opp_title, o.company_name as opp_company_name, o.status as opp_status, o.deadline as opp_deadline,
    a.status as app_status, a.applied_at as app_applied_at, a.current_stage as app_current_stage
  FROM reminders r
  LEFT JOIN opportunities o ON r.opportunity_id = o.id
  LEFT JOIN applications a ON r.application_id = a.id
`;

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  type: z.enum(['CHECK_ADVERTISEMENT', 'APPLICATION_DEADLINE', 'PREPARE_APPLICATION', 'FOLLOW_UP', 'INTERVIEW', 'CUSTOM']).optional(),
  remindAt: z.string().min(1),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  opportunity: z.string().nullable().optional(),
  application: z.string().nullable().optional(),
});

router.get('/upcoming', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const days = q.days ? Number(q.days) : 14;
  const now = new Date();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const upper = addDays(startUtc, days).toISOString();
  const nowIso = now.toISOString();

  const where = `r.owner_id = ? AND r.status = 'PENDING' AND r.remind_at >= ? AND r.remind_at <= ?`;
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`${JOIN_SELECT} WHERE ${where} ORDER BY r.remind_at ASC LIMIT ? OFFSET ?`)
      .bind(user._id, nowIso, upper, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM reminders r WHERE ${where}`)
      .bind(user._id, nowIso, upper)
      .first(),
  ]);

  return sendSuccess(c, {
    message: 'Upcoming reminders fetched successfully',
    data: (rows.results || []).map((r) => mapReminder(r, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/overdue', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const nowIso = new Date().toISOString();

  const where = `r.owner_id = ? AND r.status = 'PENDING' AND r.remind_at < ?`;
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`${JOIN_SELECT} WHERE ${where} ORDER BY r.remind_at ASC LIMIT ? OFFSET ?`)
      .bind(user._id, nowIso, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM reminders r WHERE ${where}`)
      .bind(user._id, nowIso)
      .first(),
  ]);

  return sendSuccess(c, {
    message: 'Overdue reminders fetched successfully',
    data: (rows.results || []).map((r) => mapReminder(r, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.post('/', async (c) => {
  const user = c.get('user');
  const body = validateBody(createSchema, await c.req.json());
  const parsed = parseDeadlineInput(body.remindAt, user.timezone);
  const id = generateId();
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `INSERT INTO reminders (
      id, owner_id, title, description, type, remind_at, remind_at_is_date_only,
      status, priority, opportunity_id, application_id, notification_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, 'NOT_CONFIGURED', ?, ?)`
  )
    .bind(
      id,
      user._id,
      body.title,
      body.description ?? null,
      body.type || 'CUSTOM',
      parsed.iso,
      parsed.isDateOnly ? 1 : 0,
      body.priority || 'MEDIUM',
      body.opportunity || null,
      body.application || null,
      now,
      now
    )
    .run();

  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE r.id = ?`).bind(id).first();
  return sendSuccess(c, {
    statusCode: 201,
    message: 'Reminder created successfully',
    data: mapReminder(row, user.timezone),
  });
});

router.get('/', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const orderBy = parseSort(q, SORT_MAP, 'remindAt', 'asc');

  const clauses = ['r.owner_id = ?'];
  const params = [user._id];
  if (q.status) {
    clauses.push('r.status = ?');
    params.push(q.status);
  }
  if (q.opportunity) {
    clauses.push('r.opportunity_id = ?');
    params.push(q.opportunity);
  }
  if (q.remindFrom) {
    clauses.push('r.remind_at >= ?');
    params.push(new Date(q.remindFrom).toISOString());
  }
  if (q.remindTo) {
    clauses.push('r.remind_at <= ?');
    params.push(parseDeadlineInput(q.remindTo, user.timezone).iso);
  }

  const where = clauses.join(' AND ');
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`${JOIN_SELECT} WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM reminders r WHERE ${where}`).bind(...params).first(),
  ]);

  return sendSuccess(c, {
    message: 'Reminders fetched successfully',
    data: (rows.results || []).map((r) => mapReminder(r, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE r.id = ? AND r.owner_id = ?`).bind(id, user._id).first();
  if (!row) throw new ApiError(404, 'Reminder not found');
  return sendSuccess(c, { message: 'Reminder fetched successfully', data: mapReminder(row, user.timezone) });
});

router.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const existing = await c.env.DB.prepare('SELECT * FROM reminders WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Reminder not found');

  const body = await c.req.json();
  let remindAt = existing.remind_at;
  let remindAtIsDateOnly = existing.remind_at_is_date_only;
  if (body.remindAt !== undefined) {
    const parsed = parseDeadlineInput(body.remindAt, user.timezone);
    remindAt = parsed.iso;
    remindAtIsDateOnly = parsed.isDateOnly ? 1 : 0;
  }

  await c.env.DB.prepare(
    `UPDATE reminders SET title = ?, description = ?, type = ?, remind_at = ?, remind_at_is_date_only = ?,
      priority = ?, opportunity_id = ?, application_id = ?, updated_at = ? WHERE id = ? AND owner_id = ?`
  )
    .bind(
      body.title ?? existing.title,
      body.description !== undefined ? body.description : existing.description,
      body.type ?? existing.type,
      remindAt,
      remindAtIsDateOnly,
      body.priority ?? existing.priority,
      body.opportunity !== undefined ? body.opportunity : existing.opportunity_id,
      body.application !== undefined ? body.application : existing.application_id,
      new Date().toISOString(),
      id,
      user._id
    )
    .run();

  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE r.id = ?`).bind(id).first();
  return sendSuccess(c, { message: 'Reminder updated successfully', data: mapReminder(row, user.timezone) });
});

router.patch('/:id/complete', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const now = new Date().toISOString();
  const res = await c.env.DB.prepare(
    `UPDATE reminders SET status = 'COMPLETED', completed_at = ?, dismissed_at = NULL, updated_at = ? WHERE id = ? AND owner_id = ?`
  )
    .bind(now, now, id, user._id)
    .run();
  if (!res.meta?.changes) throw new ApiError(404, 'Reminder not found');
  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE r.id = ?`).bind(id).first();
  return sendSuccess(c, { message: 'Reminder marked as completed', data: mapReminder(row, user.timezone) });
});

router.patch('/:id/dismiss', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const now = new Date().toISOString();
  const res = await c.env.DB.prepare(
    `UPDATE reminders SET status = 'DISMISSED', dismissed_at = ?, updated_at = ? WHERE id = ? AND owner_id = ?`
  )
    .bind(now, now, id, user._id)
    .run();
  if (!res.meta?.changes) throw new ApiError(404, 'Reminder not found');
  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE r.id = ?`).bind(id).first();
  return sendSuccess(c, { message: 'Reminder dismissed', data: mapReminder(row, user.timezone) });
});

router.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const res = await c.env.DB.prepare('DELETE FROM reminders WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .run();
  if (!res.meta?.changes) throw new ApiError(404, 'Reminder not found');
  return sendSuccess(c, { message: 'Reminder deleted successfully', data: null });
});

export default router;

