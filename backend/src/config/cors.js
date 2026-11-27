import { env } from './env.js';
import { ApiError } from '../utils/ApiError.js';

export function createCorsOptions() {
  const allowlist = new Set(env.clientOrigins);

  return {
    origin(origin, callback) {
      // Allow requests without an Origin header (curl, mobile apps, server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      if (allowlist.has(origin)) {
        return callback(null, true);
      }

      if (env.NODE_ENV !== 'production' && allowlist.has('*')) {
        return callback(null, true);
      }

      return callback(new ApiError(403, 'Origin not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}

