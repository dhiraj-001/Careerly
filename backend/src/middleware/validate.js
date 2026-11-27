import { ApiError } from '../utils/ApiError.js';

/**
 * Validates request parts (body, query, params) against Zod schemas.
 * Validated values are written back to req.body / req.params and also stored on req.validated.
 */
export function validate(schemas = {}) {
  return (req, _res, next) => {
    const errors = [];
    req.validated = req.validated || {};

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;

      const parsed = schema.safeParse(req[part]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const field = issue.path.length > 0 ? issue.path.join('.') : part;
          errors.push({ field, message: issue.message });
        }
      } else {
        req.validated[part] = parsed.data;
        if (part === 'body') {
          req.body = parsed.data;
        } else if (part === 'params') {
          req.params = parsed.data;
        }
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(422, 'Validation failed', errors));
    }

    return next();
  };
}

