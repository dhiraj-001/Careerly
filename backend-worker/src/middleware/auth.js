import { jwtVerify } from 'jose';
import { ApiError } from '../utils/core.js';
import { mapUser } from '../utils/mappers.js';

export async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function authenticate(c, next) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let payload;
  try {
    const secret = new TextEncoder().encode(c.env.JWT_ACCESS_SECRET);
    const verified = await jwtVerify(token, secret);
    payload = verified.payload;
  } catch (err) {
    if (err?.code === 'ERR_JWT_EXPIRED') {
      throw new ApiError(401, 'Authentication token has expired');
    }
    throw new ApiError(401, 'Invalid authentication token');
  }

  if (payload.type !== 'access' || !payload.sub) {
    throw new ApiError(401, 'Invalid authentication token');
  }

  const row = await c.env.DB.prepare('SELECT * FROM users WHERE id = ? AND is_active = 1')
    .bind(payload.sub)
    .first();

  if (!row) {
    throw new ApiError(401, 'User account is inactive or no longer exists');
  }

  c.set('user', mapUser(row));
  c.set('userRow', row);
  await next();
}

