import bcrypt from 'bcryptjs';
import { Hono } from 'hono';
import { jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';
import { authenticate, sha256Hex } from '../middleware/auth.js';
import { ApiError, generateId, safeJsonParse, sendSuccess, validateBody } from '../utils/core.js';
import { isValidTimeZone } from '../utils/date.js';
import { mapUser } from '../utils/mappers.js';

const router = new Hono();

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), {
    message: 'Password must contain at least one letter and one number',
  });

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  password: passwordSchema,
  timezone: z.string().trim().refine(isValidTimeZone, { message: 'Invalid IANA timezone' }).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const logoutSchema = z.object({
  refreshToken: z.string().min(1).optional(),
  all: z.boolean().optional(),
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.union([z.string().trim().max(30), z.null()]).optional(),
    currentLocation: z.union([z.string().trim().max(150), z.null()]).optional(),
    skills: z.array(z.string().trim().min(1).max(80)).max(100).optional(),
    timezone: z.string().trim().refine(isValidTimeZone, { message: 'Invalid IANA timezone' }).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'At least one field must be provided' });

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

async function issueTokens(userId, env) {
  const accessSecret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
  const refreshSecret = new TextEncoder().encode(env.JWT_REFRESH_SECRET);
  const accessExp = env.JWT_ACCESS_EXPIRES_IN || '15m';
  const refreshExp = env.JWT_REFRESH_EXPIRES_IN || '7d';

  const accessToken = await new SignJWT({ type: 'access' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(accessExp)
    .sign(accessSecret);

  const refreshToken = await new SignJWT({ type: 'refresh', jti: crypto.randomUUID() })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(refreshExp)
    .sign(refreshSecret);

  const { payload } = await jwtVerify(refreshToken, refreshSecret);
  const expiresAt = new Date(payload.exp * 1000).toISOString();

  return { accessToken, refreshToken, expiresAt };
}

router.post('/register', async (c) => {
  const body = validateBody(registerSchema, await c.req.json());
  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(body.email)
    .first();
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const id = generateId();
  const now = new Date().toISOString();
  const passwordHash = await bcrypt.hash(body.password, 10);
  const tokens = await issueTokens(id, c.env);
  const refreshEntry = [{ tokenHash: await sha256Hex(tokens.refreshToken), expiresAt: tokens.expiresAt, createdAt: now }];

  await c.env.DB.prepare(
    `INSERT INTO users (id, name, email, password_hash, timezone, is_active, refresh_tokens_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`
  )
    .bind(
      id,
      body.name,
      body.email,
      passwordHash,
      body.timezone || c.env.DEFAULT_TIMEZONE || 'Asia/Kolkata',
      JSON.stringify(refreshEntry),
      now,
      now
    )
    .run();

  const created = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  return sendSuccess(c, {
    statusCode: 201,
    message: 'User registered successfully',
    data: {
      user: mapUser(created),
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: c.env.JWT_ACCESS_EXPIRES_IN || '15m',
      },
    },
  });
});

router.post('/login', async (c) => {
  const body = validateBody(loginSchema, await c.req.json());
  const userRow = await c.env.DB.prepare('SELECT * FROM users WHERE email = ? AND is_active = 1')
    .bind(body.email)
    .first();

  if (!userRow) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(body.password, userRow.password_hash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const now = new Date().toISOString();
  const existingTokens = safeJsonParse(userRow.refresh_tokens_json, []).filter((t) => t.expiresAt > now);
  const tokens = await issueTokens(userRow.id, c.env);
  existingTokens.push({
    tokenHash: await sha256Hex(tokens.refreshToken),
    expiresAt: tokens.expiresAt,
    createdAt: now,
  });

  const pruned = existingTokens.slice(-10);
  await c.env.DB.prepare('UPDATE users SET refresh_tokens_json = ?, updated_at = ? WHERE id = ?')
    .bind(JSON.stringify(pruned), now, userRow.id)
    .run();

  return sendSuccess(c, {
    statusCode: 200,
    message: 'Login successful',
    data: {
      user: mapUser(userRow),
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: c.env.JWT_ACCESS_EXPIRES_IN || '15m',
      },
    },
  });
});

router.post('/refresh', async (c) => {
  const { refreshToken } = validateBody(refreshSchema, await c.req.json());
  let payload;
  try {
    const secret = new TextEncoder().encode(c.env.JWT_REFRESH_SECRET);
    const verified = await jwtVerify(refreshToken, secret);
    payload = verified.payload;
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  if (payload.type !== 'refresh' || !payload.sub) {
    throw new ApiError(401, 'Invalid refresh token');
  }

  const userRow = await c.env.DB.prepare('SELECT * FROM users WHERE id = ? AND is_active = 1')
    .bind(payload.sub)
    .first();
  if (!userRow) {
    throw new ApiError(401, 'User account is inactive or no longer exists');
  }

  const incomingHash = await sha256Hex(refreshToken);
  const now = new Date().toISOString();
  const list = safeJsonParse(userRow.refresh_tokens_json, []);
  const idx = list.findIndex((t) => t.tokenHash === incomingHash && t.expiresAt > now);

  if (idx === -1) {
    await c.env.DB.prepare('UPDATE users SET refresh_tokens_json = ? WHERE id = ?')
      .bind('[]', userRow.id)
      .run();
    throw new ApiError(401, 'Refresh token has been revoked or expired');
  }

  list.splice(idx, 1);
  const active = list.filter((t) => t.expiresAt > now);
  const tokens = await issueTokens(userRow.id, c.env);
  active.push({
    tokenHash: await sha256Hex(tokens.refreshToken),
    expiresAt: tokens.expiresAt,
    createdAt: now,
  });

  await c.env.DB.prepare('UPDATE users SET refresh_tokens_json = ?, updated_at = ? WHERE id = ?')
    .bind(JSON.stringify(active.slice(-10)), now, userRow.id)
    .run();

  return sendSuccess(c, {
    statusCode: 200,
    message: 'Tokens refreshed successfully',
    data: {
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: c.env.JWT_ACCESS_EXPIRES_IN || '15m',
      },
    },
  });
});

router.post('/logout', authenticate, async (c) => {
  const body = validateBody(logoutSchema, await c.req.json().catch(() => ({})));
  const userRow = c.get('userRow');
  let nextTokens = [];

  if (!body.all && body.refreshToken) {
    const targetHash = await sha256Hex(body.refreshToken);
    nextTokens = safeJsonParse(userRow.refresh_tokens_json, []).filter((t) => t.tokenHash !== targetHash);
  }

  await c.env.DB.prepare('UPDATE users SET refresh_tokens_json = ?, updated_at = ? WHERE id = ?')
    .bind(JSON.stringify(nextTokens), new Date().toISOString(), userRow.id)
    .run();

  return sendSuccess(c, { statusCode: 200, message: 'Logged out successfully', data: null });
});

router.get('/me', authenticate, async (c) => {
  return sendSuccess(c, {
    statusCode: 200,
    message: 'Profile fetched successfully',
    data: c.get('user'),
  });
});

router.patch('/me', authenticate, async (c) => {
  const updates = validateBody(updateProfileSchema, await c.req.json());
  const user = c.get('user');
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `UPDATE users SET
      name = COALESCE(?, name),
      phone = ?,
      current_location = ?,
      skills_json = COALESCE(?, skills_json),
      timezone = COALESCE(?, timezone),
      updated_at = ?
     WHERE id = ?`
  )
    .bind(
      updates.name ?? null,
      updates.phone !== undefined ? updates.phone : user.phone,
      updates.currentLocation !== undefined ? updates.currentLocation : user.currentLocation,
      updates.skills !== undefined ? JSON.stringify(updates.skills) : null,
      updates.timezone ?? null,
      now,
      user._id
    )
    .run();

  const updated = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(user._id).first();
  return sendSuccess(c, { statusCode: 200, message: 'Profile updated successfully', data: mapUser(updated) });
});

router.patch('/change-password', authenticate, async (c) => {
  const { currentPassword, newPassword } = validateBody(changePasswordSchema, await c.req.json());
  const userRow = c.get('userRow');

  const isMatch = await bcrypt.compare(currentPassword, userRow.password_hash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from the current password');
  }

  const nextHash = await bcrypt.hash(newPassword, 10);
  await c.env.DB.prepare('UPDATE users SET password_hash = ?, refresh_tokens_json = ?, updated_at = ? WHERE id = ?')
    .bind(nextHash, '[]', new Date().toISOString(), userRow.id)
    .run();

  return sendSuccess(c, { statusCode: 200, message: 'Password changed successfully', data: null });
});

export default router;

