import { ApiError } from './ApiError.js';

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

export function parsePagination(query = {}) {
  const rawPage = query.page !== undefined ? Number(query.page) : DEFAULT_PAGE;
  const rawLimit = query.limit !== undefined ? Number(query.limit) : DEFAULT_LIMIT;

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : DEFAULT_PAGE;
  let limit = Number.isInteger(rawLimit) && rawLimit > 0 ? rawLimit : DEFAULT_LIMIT;

  if (limit > MAX_LIMIT) {
    limit = MAX_LIMIT;
  }

  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

/**
 * Validates sortBy against an explicit allowlist to prevent arbitrary field/operator injection.
 */
export function parseSort(query = {}, allowedFields = [], defaultField = 'createdAt', defaultOrder = 'desc') {
  const sortBy = query.sortBy ? String(query.sortBy) : defaultField;
  const sortOrder = query.sortOrder ? String(query.sortOrder).toLowerCase() : defaultOrder;

  if (!allowedFields.includes(sortBy)) {
    throw new ApiError(400, `Invalid sortBy field. Allowed: ${allowedFields.join(', ')}`);
  }

  if (sortOrder !== 'asc' && sortOrder !== 'desc') {
    throw new ApiError(400, 'Invalid sortOrder. Allowed: asc, desc');
  }

  return {
    [sortBy]: sortOrder === 'asc' ? 1 : -1,
  };
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

