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
import { mapOpportunity } from '../utils/mappers.js';

const router = new Hono();
router.use('*', authenticate);

const SORT_MAP = {
  deadline: 'deadline',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  priority: 'priority',
  companyName: 'company_name',
};

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  companyName: z.string().trim().min(1).max(160),
  description: z.string().trim().max(15000).nullable().optional(),
  opportunityType: z.enum(['JOB', 'INTERNSHIP', 'APPRENTICESHIP', 'FELLOWSHIP', 'OTHER']).optional(),
  workMode: z.enum(['REMOTE', 'HYBRID', 'ONSITE', 'NOT_SPECIFIED']).optional(),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'NOT_SPECIFIED']).optional(),
  location: z.string().trim().max(160).nullable().optional(),
  sourceName: z.string().trim().max(120).nullable().optional(),
  sourceUrl: z.string().trim().max(1000).nullable().optional(),
  applicationUrl: z.string().trim().max(1000).nullable().optional(),
  advertisementDate: z.string().nullable().optional(),
  deadline: z.string().nullable().optional(),
  expectedStartDate: z.string().nullable().optional(),
  salary: z.any().optional(),
  eligibility: z.string().trim().max(2000).nullable().optional(),
  requiredSkills: z.array(z.string().trim().max(80)).max(100).optional(),
  tags: z.array(z.string().trim().max(50)).max(50).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  status: z.enum(['SAVED', 'PLANNED', 'READY_TO_APPLY', 'APPLIED', 'CLOSED', 'NOT_INTERESTED', 'ARCHIVED']).optional(),
  nextAction: z.string().trim().max(300).nullable().optional(),
  nextActionAt: z.string().nullable().optional(),
  isBookmarked: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
});

const updateSchema = createSchema.partial().refine((d) => Object.keys(d).length > 0, {
  message: 'At least one field must be provided',
});

function buildDedupeKey({ companyName, title, sourceUrl }) {
  return `${String(companyName || '').trim().toLowerCase()}|${String(title || '').trim().toLowerCase()}|${String(sourceUrl || '').trim().toLowerCase()}`;
}

router.get('/upcoming-deadlines', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const days = q.days ? Number(q.days) : 14;
  const now = new Date();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const upper = addDays(startUtc, days).toISOString();
  const nowIso = now.toISOString();

  const where = `owner_id = ? AND is_archived = 0 AND status NOT IN ('APPLIED','CLOSED','NOT_INTERESTED','ARCHIVED') AND deadline IS NOT NULL AND deadline >= ? AND deadline <= ?`;
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM opportunities WHERE ${where} ORDER BY deadline ASC LIMIT ? OFFSET ?`)
      .bind(user._id, nowIso, upper, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM opportunities WHERE ${where}`)
      .bind(user._id, nowIso, upper)
      .first(),
  ]);

  return sendSuccess(c, {
    message: 'Upcoming deadlines fetched successfully',
    data: (rows.results || []).map((r) => mapOpportunity(r, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/overdue-deadlines', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const nowIso = new Date().toISOString();

  const where = `owner_id = ? AND is_archived = 0 AND status NOT IN ('APPLIED','CLOSED','NOT_INTERESTED','ARCHIVED') AND deadline IS NOT NULL AND deadline < ?`;
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM opportunities WHERE ${where} ORDER BY deadline ASC LIMIT ? OFFSET ?`)
      .bind(user._id, nowIso, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM opportunities WHERE ${where}`)
      .bind(user._id, nowIso)
      .first(),
  ]);

  return sendSuccess(c, {
    message: 'Overdue deadlines fetched successfully',
    data: (rows.results || []).map((r) => mapOpportunity(r, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.post('/', async (c) => {
  const user = c.get('user');
  const body = validateBody(createSchema, await c.req.json());
  const dedupeKey = buildDedupeKey(body);

  const dup = await c.env.DB.prepare('SELECT id FROM opportunities WHERE owner_id = ? AND dedupe_key = ?')
    .bind(user._id, dedupeKey)
    .first();
  if (dup) {
    throw new ApiError(409, 'A matching opportunity with the same company, title, and source URL already exists');
  }

  const parsedDeadline = parseDeadlineInput(body.deadline, user.timezone);
  const id = generateId();
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `INSERT INTO opportunities (
      id, owner_id, title, company_name, description, opportunity_type, work_mode, employment_type,
      location, source_name, source_url, application_url, advertisement_date, deadline, deadline_is_date_only,
      expected_start_date, salary_json, eligibility, required_skills_json, tags_json, priority, status,
      next_action, next_action_at, is_bookmarked, is_archived, notes, dedupe_key, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user._id,
      body.title,
      body.companyName,
      body.description ?? null,
      body.opportunityType || 'JOB',
      body.workMode || 'NOT_SPECIFIED',
      body.employmentType || 'NOT_SPECIFIED',
      body.location ?? null,
      body.sourceName ?? null,
      body.sourceUrl ?? null,
      body.applicationUrl ?? null,
      body.advertisementDate ? new Date(body.advertisementDate).toISOString() : null,
      parsedDeadline.iso,
      parsedDeadline.isDateOnly ? 1 : 0,
      body.expectedStartDate ? new Date(body.expectedStartDate).toISOString() : null,
      body.salary ? JSON.stringify(body.salary) : null,
      body.eligibility ?? null,
      JSON.stringify(body.requiredSkills || []),
      JSON.stringify(body.tags || []),
      body.priority || 'MEDIUM',
      body.status || 'SAVED',
      body.nextAction ?? null,
      body.nextActionAt ? new Date(body.nextActionAt).toISOString() : null,
      body.isBookmarked ? 1 : 0,
      body.isArchived ? 1 : 0,
      body.notes ?? null,
      dedupeKey,
      now,
      now
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM opportunities WHERE id = ?').bind(id).first();
  return sendSuccess(c, {
    statusCode: 201,
    message: 'Opportunity created successfully',
    data: mapOpportunity(row, user.timezone),
  });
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
  if (q.opportunityType) {
    clauses.push('opportunity_type = ?');
    params.push(q.opportunityType);
  }
  if (q.workMode) {
    clauses.push('work_mode = ?');
    params.push(q.workMode);
  }
  if (q.priority) {
    clauses.push('priority = ?');
    params.push(q.priority);
  }
  if (q.isBookmarked !== undefined) {
    clauses.push('is_bookmarked = ?');
    params.push(q.isBookmarked === 'true' ? 1 : 0);
  }
  if (q.isArchived !== undefined) {
    clauses.push('is_archived = ?');
    params.push(q.isArchived === 'true' ? 1 : 0);
  }
  if (q.search) {
    const like = `%${q.search}%`;
    clauses.push('(title LIKE ? OR company_name LIKE ? OR description LIKE ? OR tags_json LIKE ?)');
    params.push(like, like, like, like);
  }

  const where = clauses.join(' AND ');
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM opportunities WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM opportunities WHERE ${where}`)
      .bind(...params)
      .first(),
  ]);

  return sendSuccess(c, {
    message: 'Opportunities fetched successfully',
    data: (rows.results || []).map((r) => mapOpportunity(r, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);

  const row = await c.env.DB.prepare('SELECT * FROM opportunities WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!row) throw new ApiError(404, 'Opportunity not found');

  return sendSuccess(c, {
    message: 'Opportunity fetched successfully',
    data: mapOpportunity(row, user.timezone),
  });
});

router.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);

  const existing = await c.env.DB.prepare('SELECT * FROM opportunities WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Opportunity not found');

  const body = validateBody(updateSchema, await c.req.json());
  const nextTitle = body.title ?? existing.title;
  const nextCompany = body.companyName ?? existing.company_name;
  const nextSourceUrl = body.sourceUrl !== undefined ? body.sourceUrl : existing.source_url;
  const nextDedupe = buildDedupeKey({ companyName: nextCompany, title: nextTitle, sourceUrl: nextSourceUrl });

  if (nextDedupe !== existing.dedupe_key) {
    const conflict = await c.env.DB.prepare(
      'SELECT id FROM opportunities WHERE owner_id = ? AND dedupe_key = ? AND id != ?'
    )
      .bind(user._id, nextDedupe, id)
      .first();
    if (conflict) {
      throw new ApiError(409, 'Another opportunity with the same company, title, and source URL already exists');
    }
  }

  let deadline = existing.deadline;
  let deadlineIsDateOnly = existing.deadline_is_date_only;
  if (body.deadline !== undefined) {
    const parsed = parseDeadlineInput(body.deadline, user.timezone);
    deadline = parsed.iso;
    deadlineIsDateOnly = parsed.isDateOnly ? 1 : 0;
  }

  const now = new Date().toISOString();
  await c.env.DB.prepare(
    `UPDATE opportunities SET
      title = ?, company_name = ?, description = ?, opportunity_type = ?, work_mode = ?,
      employment_type = ?, location = ?, source_name = ?, source_url = ?, application_url = ?,
      deadline = ?, deadline_is_date_only = ?, eligibility = ?, required_skills_json = ?,
      tags_json = ?, priority = ?, status = ?, next_action = ?, is_bookmarked = ?,
      is_archived = ?, notes = ?, dedupe_key = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`
  )
    .bind(
      nextTitle,
      nextCompany,
      body.description !== undefined ? body.description : existing.description,
      body.opportunityType ?? existing.opportunity_type,
      body.workMode ?? existing.work_mode,
      body.employmentType ?? existing.employment_type,
      body.location !== undefined ? body.location : existing.location,
      body.sourceName !== undefined ? body.sourceName : existing.source_name,
      nextSourceUrl,
      body.applicationUrl !== undefined ? body.applicationUrl : existing.application_url,
      deadline,
      deadlineIsDateOnly,
      body.eligibility !== undefined ? body.eligibility : existing.eligibility,
      body.requiredSkills !== undefined ? JSON.stringify(body.requiredSkills) : existing.required_skills_json,
      body.tags !== undefined ? JSON.stringify(body.tags) : existing.tags_json,
      body.priority ?? existing.priority,
      body.status ?? existing.status,
      body.nextAction !== undefined ? body.nextAction : existing.next_action,
      body.isBookmarked !== undefined ? (body.isBookmarked ? 1 : 0) : existing.is_bookmarked,
      body.isArchived !== undefined ? (body.isArchived ? 1 : 0) : existing.is_archived,
      body.notes !== undefined ? body.notes : existing.notes,
      nextDedupe,
      now,
      id,
      user._id
    )
    .run();

  const updated = await c.env.DB.prepare('SELECT * FROM opportunities WHERE id = ?').bind(id).first();
  return sendSuccess(c, {
    message: 'Opportunity updated successfully',
    data: mapOpportunity(updated, user.timezone),
  });
});

router.patch('/:id/status', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const { status } = validateBody(
    z.object({
      status: z.enum(['SAVED', 'PLANNED', 'READY_TO_APPLY', 'APPLIED', 'CLOSED', 'NOT_INTERESTED', 'ARCHIVED']),
    }),
    await c.req.json()
  );

  const res = await c.env.DB.prepare(
    'UPDATE opportunities SET status = ?, is_archived = ?, updated_at = ? WHERE id = ? AND owner_id = ?'
  )
    .bind(status, status === 'ARCHIVED' ? 1 : 0, new Date().toISOString(), id, user._id)
    .run();

  if (!res.meta?.changes) throw new ApiError(404, 'Opportunity not found');
  const updated = await c.env.DB.prepare('SELECT * FROM opportunities WHERE id = ?').bind(id).first();
  return sendSuccess(c, {
    message: 'Opportunity status updated successfully',
    data: mapOpportunity(updated, user.timezone),
  });
});

router.patch('/:id/bookmark', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const body = await c.req.json().catch(() => ({}));

  const existing = await c.env.DB.prepare('SELECT * FROM opportunities WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Opportunity not found');

  const next = body.isBookmarked !== undefined ? (body.isBookmarked ? 1 : 0) : existing.is_bookmarked ? 0 : 1;
  await c.env.DB.prepare('UPDATE opportunities SET is_bookmarked = ?, updated_at = ? WHERE id = ?')
    .bind(next, new Date().toISOString(), id)
    .run();

  const updated = await c.env.DB.prepare('SELECT * FROM opportunities WHERE id = ?').bind(id).first();
  return sendSuccess(c, {
    message: 'Opportunity bookmark updated successfully',
    data: mapOpportunity(updated, user.timezone),
  });
});

router.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const res = await c.env.DB.prepare('DELETE FROM opportunities WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .run();
  if (!res.meta?.changes) throw new ApiError(404, 'Opportunity not found');
  return sendSuccess(c, { message: 'Opportunity deleted successfully', data: null });
});

export default router;

