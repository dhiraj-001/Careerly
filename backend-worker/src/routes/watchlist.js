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
import { parseDeadlineInput } from '../utils/date.js';
import { mapWatch } from '../utils/mappers.js';

const router = new Hono();
router.use('*', authenticate);

const SORT_MAP = {
  reminderDate: 'reminder_date',
  expectedAdDate: 'expected_ad_date',
  companyName: 'company_name',
  createdAt: 'created_at',
};

const createSchema = z.object({
  companyName: z.string().trim().min(1).max(160),
  careersPageUrl: z.string().trim().max(1000).nullable().optional(),
  expectedAdDate: z.string().nullable().optional(),
  expectedAdRangeStart: z.string().nullable().optional(),
  expectedAdRangeEnd: z.string().nullable().optional(),
  roleOrDepartment: z.string().trim().max(200).nullable().optional(),
  source: z.string().trim().max(200).nullable().optional(),
  notes: z.string().trim().max(3000).nullable().optional(),
  reminderDate: z.string().nullable().optional(),
  status: z.enum(['ACTIVE', 'CHECKED', 'CANCELLED']).optional(),
});

router.post('/', async (c) => {
  const user = c.get('user');
  const body = validateBody(createSchema, await c.req.json());
  const id = generateId();
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `INSERT INTO company_watches (
      id, owner_id, company_name, careers_page_url, expected_ad_date, expected_ad_range_start,
      expected_ad_range_end, role_or_department, source, notes, reminder_date, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user._id,
      body.companyName,
      body.careersPageUrl ?? null,
      body.expectedAdDate ? parseDeadlineInput(body.expectedAdDate, user.timezone).iso : null,
      body.expectedAdRangeStart ? parseDeadlineInput(body.expectedAdRangeStart, user.timezone).iso : null,
      body.expectedAdRangeEnd ? parseDeadlineInput(body.expectedAdRangeEnd, user.timezone).iso : null,
      body.roleOrDepartment ?? null,
      body.source ?? null,
      body.notes ?? null,
      body.reminderDate ? parseDeadlineInput(body.reminderDate, user.timezone).iso : null,
      body.status || 'ACTIVE',
      now,
      now
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM company_watches WHERE id = ?').bind(id).first();
  return sendSuccess(c, { statusCode: 201, message: 'Company watch created successfully', data: mapWatch(row) });
});

router.get('/', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const orderBy = parseSort(q, SORT_MAP, 'createdAt', 'desc');

  const clauses = ['owner_id = ?'];
  const params = [user._id];
  if (q.status) {
    clauses.push('status = ?');
    params.push(q.status);
  }
  if (q.search) {
    const like = `%${q.search}%`;
    clauses.push('(company_name LIKE ? OR role_or_department LIKE ? OR source LIKE ? OR notes LIKE ?)');
    params.push(like, like, like, like);
  }

  const where = clauses.join(' AND ');
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM company_watches WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM company_watches WHERE ${where}`).bind(...params).first(),
  ]);

  return sendSuccess(c, {
    message: 'Company watches fetched successfully',
    data: (rows.results || []).map(mapWatch),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const row = await c.env.DB.prepare('SELECT * FROM company_watches WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!row) throw new ApiError(404, 'Company watch record not found');
  return sendSuccess(c, { message: 'Company watch fetched successfully', data: mapWatch(row) });
});

router.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const existing = await c.env.DB.prepare('SELECT * FROM company_watches WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Company watch record not found');

  const body = await c.req.json();
  await c.env.DB.prepare(
    `UPDATE company_watches SET
      company_name = ?, careers_page_url = ?, expected_ad_date = ?, role_or_department = ?,
      source = ?, notes = ?, reminder_date = ?, status = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`
  )
    .bind(
      body.companyName ?? existing.company_name,
      body.careersPageUrl !== undefined ? body.careersPageUrl : existing.careers_page_url,
      body.expectedAdDate !== undefined
        ? body.expectedAdDate
          ? parseDeadlineInput(body.expectedAdDate, user.timezone).iso
          : null
        : existing.expected_ad_date,
      body.roleOrDepartment !== undefined ? body.roleOrDepartment : existing.role_or_department,
      body.source !== undefined ? body.source : existing.source,
      body.notes !== undefined ? body.notes : existing.notes,
      body.reminderDate !== undefined
        ? body.reminderDate
          ? parseDeadlineInput(body.reminderDate, user.timezone).iso
          : null
        : existing.reminder_date,
      body.status ?? existing.status,
      new Date().toISOString(),
      id,
      user._id
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM company_watches WHERE id = ?').bind(id).first();
  return sendSuccess(c, { message: 'Company watch updated successfully', data: mapWatch(row) });
});

router.patch('/:id/check', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const body = await c.req.json().catch(() => ({}));
  const now = new Date().toISOString();

  const res = await c.env.DB.prepare(
    `UPDATE company_watches SET status = 'CHECKED', checked_at = ?, notes = COALESCE(?, notes), updated_at = ?
     WHERE id = ? AND owner_id = ?`
  )
    .bind(now, body.notes ?? null, now, id, user._id)
    .run();

  if (!res.meta?.changes) throw new ApiError(404, 'Company watch record not found');
  const row = await c.env.DB.prepare('SELECT * FROM company_watches WHERE id = ?').bind(id).first();
  return sendSuccess(c, { message: 'Company watch marked as checked', data: mapWatch(row) });
});

router.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const res = await c.env.DB.prepare('DELETE FROM company_watches WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .run();
  if (!res.meta?.changes) throw new ApiError(404, 'Company watch record not found');
  return sendSuccess(c, { message: 'Company watch deleted successfully', data: null });
});

export default router;

