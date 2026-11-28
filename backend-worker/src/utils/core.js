export class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export function generateId() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function sendSuccess(c, { statusCode = 200, message = 'Success', data = null, meta = null }) {
  return c.json({ success: true, message, data, meta }, statusCode);
}

export function buildPaginationMeta({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

export function parsePagination(query = {}) {
  const rawPage = query.page !== undefined ? Number(query.page) : 1;
  const rawLimit = query.limit !== undefined ? Number(query.limit) : 20;
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  let limit = Number.isInteger(rawLimit) && rawLimit > 0 ? rawLimit : 20;
  if (limit > 100) limit = 100;
  return { page, limit, offset: (page - 1) * limit };
}

export function parseSort(query = {}, allowedMap = {}, defaultField = 'createdAt', defaultOrder = 'desc') {
  const sortBy = query.sortBy ? String(query.sortBy) : defaultField;
  const sortOrder = query.sortOrder ? String(query.sortOrder).toLowerCase() : defaultOrder;
  const column = allowedMap[sortBy];
  if (!column) {
    throw new ApiError(400, `Invalid sortBy field. Allowed: ${Object.keys(allowedMap).join(', ')}`);
  }
  if (sortOrder !== 'asc' && sortOrder !== 'desc') {
    throw new ApiError(400, 'Invalid sortOrder. Allowed: asc, desc');
  }
  return `${column} ${sortOrder.toUpperCase()}`;
}

export function validateBody(schema, body) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((i) => ({
      field: i.path.join('.') || 'body',
      message: i.message,
    }));
    throw new ApiError(422, 'Validation failed', errors);
  }
  return parsed.data;
}

export function isValidObjectId(id) {
  return typeof id === 'string' && /^[a-fA-F0-9]{24}$/.test(id.trim());
}

export function assertValidId(id, label = 'id') {
  if (!isValidObjectId(id)) {
    throw new ApiError(422, 'Validation failed', [{ field: label, message: 'Must be a valid ObjectId' }]);
  }
}

export function safeJsonParse(str, fallback) {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

