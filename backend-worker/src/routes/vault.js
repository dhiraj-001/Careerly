import { Hono } from 'hono';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import {
  ApiError,
  assertValidId,
  buildPaginationMeta,
  generateId,
  parsePagination,
  sendSuccess,
  validateBody,
} from '../utils/core.js';
import { mapVaultItem } from '../utils/mappers.js';

const router = new Hono();
router.use('*', authenticate);

const CATEGORIES = ['PROFILE', 'RESUME', 'DOCUMENT', 'OTHER'];

const createSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    category: z.enum(CATEGORIES).optional(),
    url: z.string().trim().max(1500).nullable().optional(),
    textValue: z.string().trim().max(5000).nullable().optional(),
    tag: z.string().trim().max(80).nullable().optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
    isPinned: z.boolean().optional(),
  })
  .refine((d) => Boolean(d.url) || Boolean(d.textValue), {
    message: 'Provide at least a URL or text value',
  });

router.post('/', async (c) => {
  const user = c.get('user');
  const body = validateBody(createSchema, await c.req.json());
  const id = generateId();
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `INSERT INTO vault_items (id, owner_id, title, category, url, text_value, tag, notes, is_pinned, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      user._id,
      body.title,
      body.category || 'PROFILE',
      body.url ?? null,
      body.textValue ?? null,
      body.tag ?? null,
      body.notes ?? null,
      body.isPinned ? 1 : 0,
      now,
      now
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM vault_items WHERE id = ?').bind(id).first();
  return sendSuccess(c, { statusCode: 201, message: 'Vault item saved successfully', data: mapVaultItem(row) });
});

router.get('/', async (c) => {
  const user = c.get('user');
  const q = c.req.query();
  const { page, limit, offset } = parsePagination(q);

  const clauses = ['owner_id = ?'];
  const params = [user._id];
  if (q.category) {
    clauses.push('category = ?');
    params.push(q.category);
  }
  if (q.search) {
    const like = `%${q.search}%`;
    clauses.push('(title LIKE ? OR tag LIKE ? OR url LIKE ? OR notes LIKE ?)');
    params.push(like, like, like, like);
  }

  const where = clauses.join(' AND ');
  const [rows, countRow] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM vault_items WHERE ${where} ORDER BY is_pinned DESC, updated_at DESC LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM vault_items WHERE ${where}`).bind(...params).first(),
  ]);

  return sendSuccess(c, {
    message: 'Vault items fetched successfully',
    data: (rows.results || []).map(mapVaultItem),
    meta: buildPaginationMeta({ page, limit, total: countRow?.total || 0 }),
  });
});

router.get('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const row = await c.env.DB.prepare('SELECT * FROM vault_items WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!row) throw new ApiError(404, 'Vault item not found');
  return sendSuccess(c, { message: 'Vault item fetched successfully', data: mapVaultItem(row) });
});

router.patch('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const existing = await c.env.DB.prepare('SELECT * FROM vault_items WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .first();
  if (!existing) throw new ApiError(404, 'Vault item not found');

  const body = await c.req.json();
  await c.env.DB.prepare(
    `UPDATE vault_items SET title = ?, category = ?, url = ?, text_value = ?, tag = ?, notes = ?, is_pinned = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`
  )
    .bind(
      body.title ?? existing.title,
      body.category ?? existing.category,
      body.url !== undefined ? body.url : existing.url,
      body.textValue !== undefined ? body.textValue : existing.text_value,
      body.tag !== undefined ? body.tag : existing.tag,
      body.notes !== undefined ? body.notes : existing.notes,
      body.isPinned !== undefined ? (body.isPinned ? 1 : 0) : existing.is_pinned,
      new Date().toISOString(),
      id,
      user._id
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM vault_items WHERE id = ?').bind(id).first();
  return sendSuccess(c, { message: 'Vault item updated successfully', data: mapVaultItem(row) });
});

router.delete('/:id', async (c) => {
  const user = c.get('user');
  const id = c.req.param('id');
  assertValidId(id);
  const res = await c.env.DB.prepare('DELETE FROM vault_items WHERE id = ? AND owner_id = ?')
    .bind(id, user._id)
    .run();
  if (!res.meta?.changes) throw new ApiError(404, 'Vault item not found');
  return sendSuccess(c, { message: 'Vault item deleted successfully', data: null });
});

export default router;

