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
import { mapNote } from '../utils/mappers.js';

const router = new Hono();
router.use('*', authenticate);

const SORT_MAP = { createdAt: 'created_at', updatedAt: 'updated_at', title: 'title' };

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(20000),
  relatedEntityType: z.enum(['OPPORTUNITY', 'APPLICATION', 'GENERAL']).optional(),
  opportunity: z.string().nullable().optional(),
  application: z.string().nullable().optional(),
});

router.post('/', async (c) => {
  const user = c.get('user');
  const body = validateBody(createSchema, await c.req.json());
  const id = generateId();
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `INSERT INTO notes (id, owner_id, title, content, related_entity_type, opportunity_id, application_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user._id,
      body.title,
      body.content,
      body.relatedEntityType || 'GENERAL',
      body.opportunity || null,
      body.application || null,
      now,
      now
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(id).first();
  return sendSuccess(c, { statusCode: 201, message: 'Note created successfully', data: mapNote(row) });
});

router.get('/', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);
  const orderBy = parseSort(q, SORT_MAP, 'createdAt', 'desc');

  const clauses = ['owner_id = ?'];
  const params = [user._id];
  if (q.relatedEntityType) {
    clauses.push('related_entity_type = ?');
    params.push(q.relatedEntityType);
  }
  if (q.search) {
    const like = `%${q.search}%`;
    clauses.push('(title LIKE ? OR content LIKE ?)');
    params.push(like, like);
  }

  const where = clauses.join(' AND ');
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM notes WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM notes WHERE ${where}`).bind(...params).first(),
  ]);

  return sendSuccess(c, {
    message: 'Notes fetched successfully',
    data: (rows.results || []).map(mapNote),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const row = await c.env.DB.prepare('SELECT * FROM notes WHERE id = ? AND owner_id = ?').bind(id, user._id).first();
  if (!row) throw new ApiError(404, 'Note not found');
  return sendSuccess(c, { message: 'Note fetched successfully', data: mapNote(row) });
});

router.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const existing = await c.env.DB.prepare('SELECT * FROM notes WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Note not found');

  const body = await c.req.json();
  await c.env.DB.prepare('UPDATE notes SET title = ?, content = ?, updated_at = ? WHERE id = ? AND owner_id = ?')
    .bind(body.title ?? existing.title, body.content ?? existing.content, new Date().toISOString(), id, user._id)
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM notes WHERE id = ?').bind(id).first();
  return sendSuccess(c, { message: 'Note updated successfully', data: mapNote(row) });
});

router.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const res = await c.env.DB.prepare('DELETE FROM notes WHERE id = ? AND owner_id = ?').bind(id, user._id).run();
  if (!res.meta?.changes) throw new ApiError(404, 'Note not found');
  return sendSuccess(c, { message: 'Note deleted successfully', data: null });
});

export default router;

