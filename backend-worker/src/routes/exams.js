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
import { mapExam } from '../utils/mappers.js';

const router = new Hono();
router.use('*', authenticate);

const EXAM_STATUSES = ['PLANNED', 'APPLIED', 'ADMIT_CARD_OUT', 'APPEARED', 'RESULT_OUT', 'PASSED', 'MISSED', 'CANCELLED'];
const SORT_MAP = {
  examDate: 'exam_date',
  appliedAt: 'applied_at',
  createdAt: 'created_at',
  examName: 'exam_name',
};

const createSchema = z.object({
  examName: z.string().trim().min(1).max(200),
  conductingBody: z.string().trim().max(160).nullable().optional(),
  examDate: z.string().nullable().optional(),
  applicationDeadline: z.string().nullable().optional(),
  appliedAt: z.string().nullable().optional(),
  status: z.enum(EXAM_STATUSES).optional(),
  registrationNumber: z.string().trim().max(120).nullable().optional(),
  examCenter: z.string().trim().max(200).nullable().optional(),
  officialUrl: z.string().trim().max(1000).nullable().optional(),
  admitCardUrl: z.string().trim().max(1000).nullable().optional(),
  syllabusTopics: z.array(z.string().trim().max(100)).max(100).optional(),
  preparationNotes: z.string().trim().max(5000).nullable().optional(),
});

router.get('/upcoming', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const days = q.days ? Number(q.days) : 90;
  const now = new Date();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const upper = addDays(startUtc, days).toISOString();

  const where = `owner_id = ? AND status IN ('PLANNED','APPLIED','ADMIT_CARD_OUT') AND exam_date IS NOT NULL AND exam_date >= ? AND exam_date <= ?`;
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM exams WHERE ${where} ORDER BY exam_date ASC LIMIT ? OFFSET ?`)
      .bind(user._id, now.toISOString(), upper, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM exams WHERE ${where}`)
      .bind(user._id, now.toISOString(), upper)
      .first(),
  ]);

  return sendSuccess(c, {
    message: 'Upcoming exams fetched successfully',
    data: (rows.results || []).map((r) => mapExam(r, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.post('/', async (c) => {
  const user = c.get('user');
  const body = validateBody(createSchema, await c.req.json());
  const parsedExam = parseDeadlineInput(body.examDate, user.timezone);
  const id = generateId();
  const now = new Date().toISOString();
  const status = body.status || 'APPLIED';

  await c.env.DB.prepare(
    `INSERT INTO exams (
      id, owner_id, exam_name, conducting_body, exam_date, exam_date_is_date_only,
      application_deadline, applied_at, status, registration_number, exam_center,
      official_url, admit_card_url, syllabus_topics_json, preparation_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user._id,
      body.examName,
      body.conductingBody ?? null,
      parsedExam.iso,
      parsedExam.isDateOnly ? 1 : 0,
      body.applicationDeadline ? parseDeadlineInput(body.applicationDeadline, user.timezone).iso : null,
      body.appliedAt ? new Date(body.appliedAt).toISOString() : status === 'PLANNED' ? null : now,
      status,
      body.registrationNumber ?? null,
      body.examCenter ?? null,
      body.officialUrl ?? null,
      body.admitCardUrl ?? null,
      JSON.stringify(body.syllabusTopics || []),
      body.preparationNotes ?? null,
      now,
      now
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM exams WHERE id = ?').bind(id).first();
  return sendSuccess(c, {
    statusCode: 201,
    message: 'Exam created successfully',
    data: mapExam(row, user.timezone),
  });
});

router.get('/', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const orderBy = parseSort(q, SORT_MAP, 'examDate', 'asc');

  const clauses = ['owner_id = ?'];
  const params = [user._id];
  if (q.status) {
    clauses.push('status = ?');
    params.push(q.status);
  }
  if (q.upcomingOnly === 'true') {
    clauses.push('exam_date IS NOT NULL AND exam_date >= ?');
    params.push(new Date().toISOString());
  }
  if (q.search) {
    const like = `%${q.search}%`;
    clauses.push('(exam_name LIKE ? OR conducting_body LIKE ? OR syllabus_topics_json LIKE ? OR preparation_notes LIKE ? OR registration_number LIKE ?)');
    params.push(like, like, like, like, like);
  }

  const where = clauses.join(' AND ');
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM exams WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM exams WHERE ${where}`).bind(...params).first(),
  ]);

  return sendSuccess(c, {
    message: 'Exams fetched successfully',
    data: (rows.results || []).map((r) => mapExam(r, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const row = await c.env.DB.prepare('SELECT * FROM exams WHERE id = ? AND owner_id = ?').bind(id, user._id).first();
  if (!row) throw new ApiError(404, 'Exam not found');
  return sendSuccess(c, { message: 'Exam fetched successfully', data: mapExam(row, user.timezone) });
});

router.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const existing = await c.env.DB.prepare('SELECT * FROM exams WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Exam not found');

  const body = await c.req.json();
  let examDate = existing.exam_date;
  let examDateIsDateOnly = existing.exam_date_is_date_only;
  if (body.examDate !== undefined) {
    const parsed = parseDeadlineInput(body.examDate, user.timezone);
    examDate = parsed.iso;
    examDateIsDateOnly = parsed.isDateOnly ? 1 : 0;
  }

  await c.env.DB.prepare(
    `UPDATE exams SET
      exam_name = ?, conducting_body = ?, exam_date = ?, exam_date_is_date_only = ?,
      applied_at = ?, status = ?, registration_number = ?, exam_center = ?,
      official_url = ?, admit_card_url = ?, syllabus_topics_json = ?, preparation_notes = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`
  )
    .bind(
      body.examName ?? existing.exam_name,
      body.conductingBody !== undefined ? body.conductingBody : existing.conducting_body,
      examDate,
      examDateIsDateOnly,
      body.appliedAt !== undefined ? (body.appliedAt ? new Date(body.appliedAt).toISOString() : null) : existing.applied_at,
      body.status ?? existing.status,
      body.registrationNumber !== undefined ? body.registrationNumber : existing.registration_number,
      body.examCenter !== undefined ? body.examCenter : existing.exam_center,
      body.officialUrl !== undefined ? body.officialUrl : existing.official_url,
      body.admitCardUrl !== undefined ? body.admitCardUrl : existing.admit_card_url,
      body.syllabusTopics !== undefined ? JSON.stringify(body.syllabusTopics) : existing.syllabus_topics_json,
      body.preparationNotes !== undefined ? body.preparationNotes : existing.preparation_notes,
      new Date().toISOString(),
      id,
      user._id
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM exams WHERE id = ?').bind(id).first();
  return sendSuccess(c, { message: 'Exam updated successfully', data: mapExam(row, user.timezone) });
});

router.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const res = await c.env.DB.prepare('DELETE FROM exams WHERE id = ? AND owner_id = ?').bind(id, user._id).run();
  if (!res.meta?.changes) throw new ApiError(404, 'Exam not found');
  return sendSuccess(c, { message: 'Exam deleted successfully', data: null });
});

export default router;

