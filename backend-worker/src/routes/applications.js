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
  safeJsonParse,
  sendSuccess,
  validateBody,
} from '../utils/core.js';
import { mapApplication } from '../utils/mappers.js';

const router = new Hono();
router.use('*', authenticate);

const STATUSES = ['APPLIED', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN', 'NO_RESPONSE'];
const SORT_MAP = {
  appliedAt: 'a.applied_at',
  lastUpdatedAt: 'a.last_updated_at',
  createdAt: 'a.created_at',
  followUpAt: 'a.follow_up_at',
  status: 'a.status',
};

const JOIN_SELECT = `
  SELECT a.*,
    o.title as opp_title, o.company_name as opp_company_name,
    o.opportunity_type as opp_opportunity_type, o.work_mode as opp_work_mode,
    o.location as opp_location, o.deadline as opp_deadline,
    o.status as opp_status, o.application_url as opp_application_url
  FROM applications a
  LEFT JOIN opportunities o ON a.opportunity_id = o.id
`;

router.get('/statistics', async (c) => {
  const user = c.get('user');
  const [rows, totalRow, activeRow] = await Promise.all([
    c.env.DB.prepare('SELECT status, COUNT(*) as count FROM applications WHERE owner_id = ? GROUP BY status')
      .bind(user._id)
      .all(),
    c.env.DB.prepare('SELECT COUNT(*) as total FROM applications WHERE owner_id = ?').bind(user._id).first(),
    c.env.DB.prepare('SELECT COUNT(*) as total FROM applications WHERE owner_id = ? AND is_active = 1')
      .bind(user._id)
      .first(),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const r of rows.results || []) byStatus[r.status] = r.count;

  const total = totalRow?.total || 0;
  return sendSuccess(c, {
    message: 'Application statistics fetched successfully',
    data: {
      totalApplications: total,
      activeApplications: activeRow?.total || 0,
      byStatus,
      metrics: {
        interviewConversionRatePercent:
          total > 0 ? Number((((byStatus.INTERVIEW + byStatus.OFFER) / total) * 100).toFixed(2)) : 0,
        offerRatePercent: total > 0 ? Number(((byStatus.OFFER / total) * 100).toFixed(2)) : 0,
      },
    },
  });
});

router.post('/', async (c) => {
  const user = c.get('user');
  const body = validateBody(
    z.object({
      opportunity: z.string().min(1),
      appliedAt: z.string().optional(),
      status: z.enum(STATUSES).optional(),
      applicationMethod: z.string().trim().max(80).nullable().optional(),
      applicationReference: z.string().trim().max(160).nullable().optional(),
      resumeVersion: z.string().trim().max(160).nullable().optional(),
      coverLetterUsed: z.boolean().optional(),
      contactPerson: z.any().optional(),
      currentStage: z.string().trim().max(120).nullable().optional(),
      followUpAt: z.string().nullable().optional(),
      outcomeNotes: z.string().trim().max(4000).nullable().optional(),
      note: z.string().trim().max(1000).optional(),
    }),
    await c.req.json()
  );

  assertValidId(body.opportunity, 'opportunity');
  const opp = await c.env.DB.prepare('SELECT * FROM opportunities WHERE id = ? AND owner_id = ?')
    .bind(body.opportunity, user._id)
    .first();
  if (!opp) throw new ApiError(404, 'Opportunity not found');

  const active = await c.env.DB.prepare(
    'SELECT id FROM applications WHERE owner_id = ? AND opportunity_id = ? AND is_active = 1'
  )
    .bind(user._id, opp.id)
    .first();
  if (active) {
    throw new ApiError(409, 'An active application already exists for this opportunity.');
  }

  const id = generateId();
  const now = new Date().toISOString();
  const appliedAt = body.appliedAt ? new Date(body.appliedAt).toISOString() : now;
  const status = body.status || 'APPLIED';
  const history = [{ status, stage: body.currentStage ?? null, note: body.note || 'Application submitted', changedAt: appliedAt }];

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO applications (
        id, owner_id, opportunity_id, applied_at, status, application_method, application_reference,
        resume_version, cover_letter_used, contact_person_json, current_stage, follow_up_at,
        last_updated_at, outcome_notes, attempt_number, is_active, status_history_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?)`
    ).bind(
      id,
      user._id,
      opp.id,
      appliedAt,
      status,
      body.applicationMethod ?? null,
      body.applicationReference ?? null,
      body.resumeVersion ?? null,
      body.coverLetterUsed ? 1 : 0,
      body.contactPerson ? JSON.stringify(body.contactPerson) : null,
      body.currentStage ?? null,
      body.followUpAt ? new Date(body.followUpAt).toISOString() : null,
      now,
      body.outcomeNotes ?? null,
      JSON.stringify(history),
      now,
      now
    ),
    c.env.DB.prepare("UPDATE opportunities SET status = 'APPLIED', updated_at = ? WHERE id = ?")
      .bind(now, opp.id),
  ]);

  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE a.id = ?`).bind(id).first();
  return sendSuccess(c, { statusCode: 201, message: 'Application created successfully', data: mapApplication(row) });
});

router.get('/', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const orderBy = parseSort(q, SORT_MAP, 'appliedAt', 'desc');

  const clauses = ['a.owner_id = ?'];
  const params = [user._id];
  if (q.status) {
    clauses.push('a.status = ?');
    params.push(q.status);
  }
  if (q.isActive !== undefined) {
    clauses.push('a.is_active = ?');
    params.push(q.isActive === 'true' ? 1 : 0);
  }
  if (q.search) {
    const like = `%${q.search}%`;
    clauses.push('(o.title LIKE ? OR o.company_name LIKE ? OR a.current_stage LIKE ? OR a.outcome_notes LIKE ?)');
    params.push(like, like, like, like);
  }

  const where = clauses.join(' AND ');
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`${JOIN_SELECT} WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM applications a LEFT JOIN opportunities o ON a.opportunity_id = o.id WHERE ${where}`)
      .bind(...params)
      .first(),
  ]);

  return sendSuccess(c, {
    message: 'Applications fetched successfully',
    data: (rows.results || []).map((r) => mapApplication(r)),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const row = await c.env.DB.prepare(`${JOIN_SELECT} WHERE a.id = ? AND a.owner_id = ?`).bind(id, user._id).first();
  if (!row) throw new ApiError(404, 'Application not found');
  return sendSuccess(c, { message: 'Application fetched successfully', data: mapApplication(row) });
});

router.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const existing = await c.env.DB.prepare('SELECT * FROM applications WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Application not found');

  const body = await c.req.json();
  const now = new Date().toISOString();
  const history = safeJsonParse(existing.status_history_json, []);
  if (body.status && body.status !== existing.status) {
    history.push({ status: body.status, stage: body.currentStage ?? existing.current_stage, note: 'Status updated', changedAt: now });
  }

  await c.env.DB.prepare(
    `UPDATE applications SET
      applied_at = ?, status = ?, application_method = ?, application_reference = ?,
      resume_version = ?, cover_letter_used = ?, contact_person_json = ?, current_stage = ?,
      follow_up_at = ?, outcome_notes = ?, status_history_json = ?, last_updated_at = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`
  )
    .bind(
      body.appliedAt ? new Date(body.appliedAt).toISOString() : existing.applied_at,
      body.status ?? existing.status,
      body.applicationMethod !== undefined ? body.applicationMethod : existing.application_method,
      body.applicationReference !== undefined ? body.applicationReference : existing.application_reference,
      body.resumeVersion !== undefined ? body.resumeVersion : existing.resume_version,
      body.coverLetterUsed !== undefined ? (body.coverLetterUsed ? 1 : 0) : existing.cover_letter_used,
      body.contactPerson !== undefined ? JSON.stringify(body.contactPerson) : existing.contact_person_json,
      body.currentStage !== undefined ? body.currentStage : existing.current_stage,
      body.followUpAt !== undefined ? (body.followUpAt ? new Date(body.followUpAt).toISOString() : null) : existing.follow_up_at,
      body.outcomeNotes !== undefined ? body.outcomeNotes : existing.outcome_notes,
      JSON.stringify(history),
      now,
      now,
      id,
      user._id
    )
    .run();

  const updated = await c.env.DB.prepare(`${JOIN_SELECT} WHERE a.id = ?`).bind(id).first();
  return sendSuccess(c, { message: 'Application updated successfully', data: mapApplication(updated) });
});

router.patch('/:id/status', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const existing = await c.env.DB.prepare('SELECT * FROM applications WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Application not found');

  const body = validateBody(
    z.object({
      status: z.enum(STATUSES),
      currentStage: z.string().trim().max(120).nullable().optional(),
      note: z.string().trim().max(1000).optional(),
      outcomeNotes: z.string().trim().max(4000).nullable().optional(),
    }),
    await c.req.json()
  );

  const now = new Date().toISOString();
  const history = safeJsonParse(existing.status_history_json, []);
  history.push({
    status: body.status,
    stage: body.currentStage !== undefined ? body.currentStage : existing.current_stage,
    note: body.note || null,
    changedAt: now,
  });

  await c.env.DB.prepare(
    `UPDATE applications SET status = ?, current_stage = ?, outcome_notes = ?, status_history_json = ?, last_updated_at = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`
  )
    .bind(
      body.status,
      body.currentStage !== undefined ? body.currentStage : existing.current_stage,
      body.outcomeNotes !== undefined ? body.outcomeNotes : existing.outcome_notes,
      JSON.stringify(history),
      now,
      now,
      id,
      user._id
    )
    .run();

  const updated = await c.env.DB.prepare(`${JOIN_SELECT} WHERE a.id = ?`).bind(id).first();
  return sendSuccess(c, { message: 'Application status updated successfully', data: mapApplication(updated) });
});

router.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const res = await c.env.DB.prepare('DELETE FROM applications WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .run();
  if (!res.meta?.changes) throw new ApiError(404, 'Application not found');
  return sendSuccess(c, { message: 'Application deleted successfully', data: null });
});

export default router;

