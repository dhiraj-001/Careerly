import { Hono } from 'hono';
import { cors } from 'hono/cors';
import applicationsRouter from './routes/applications.js';
import authRouter from './routes/auth.js';
import dashboardRouter from './routes/dashboard.js';
import examsRouter from './routes/exams.js';
import interviewsRouter from './routes/interviews.js';
import notesRouter from './routes/notes.js';
import opportunitiesRouter from './routes/opportunities.js';
import remindersRouter from './routes/reminders.js';
import vaultRouter from './routes/vault.js';
import watchlistRouter from './routes/watchlist.js';
import { ApiError, sendSuccess } from './utils/core.js';

export function createWorkerApp() {
  const app = new Hono();

  app.use('*', async (c, next) => {
    const origins = (c.env?.CLIENT_ORIGINS || 'http://localhost:3000,http://localhost:5173')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const corsMiddleware = cors({
      origin: (origin) => {
        if (!origin) return '*';
        if (origins.includes(origin)) return origin;
        return null;
      },
      allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
    });
    return corsMiddleware(c, next);
  });

  app.get('/health', async (c) => {
    let dbStatus = 'disconnected';
    try {
      await c.env.DB.prepare('SELECT 1').first();
      dbStatus = 'connected';
    } catch {
      dbStatus = 'error';
    }

    return sendSuccess(c, {
      message: 'Careerly API is healthy',
      data: {
        status: 'ok',
        runtime: 'cloudflare-workers',
        database: dbStatus,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.route('/api/v1/auth', authRouter);
  app.route('/api/v1/opportunities', opportunitiesRouter);
  app.route('/api/v1/applications', applicationsRouter);
  app.route('/api/v1/reminders', remindersRouter);
  app.route('/api/v1/watches', watchlistRouter);
  app.route('/api/v1/interviews', interviewsRouter);
  app.route('/api/v1/notes', notesRouter);
  app.route('/api/v1/exams', examsRouter);
  app.route('/api/v1/vault', vaultRouter);
  app.route('/api/v1/dashboard', dashboardRouter);

  app.notFound((c) => {
    return c.json(
      {
        success: false,
        message: `Route not found: ${c.req.method} ${c.req.path}`,
        errors: [],
      },
      404
    );
  });

  app.onError((err, c) => {
    if (err instanceof ApiError) {
      return c.json(
        {
          success: false,
          message: err.message,
          errors: err.errors || [],
        },
        err.statusCode
      );
    }

    if (err instanceof SyntaxError) {
      return c.json({ success: false, message: 'Malformed JSON request body', errors: [] }, 400);
    }

    console.error('[Worker Error]', err?.message || err);
    return c.json({ success: false, message: 'Internal server error', errors: [] }, 500);
  });

  return app;
}

const app = createWorkerApp();

export default app;

