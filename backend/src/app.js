import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { createCorsOptions } from './config/cors.js';
import { getDatabaseState } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import applicationRoutes from './modules/applications/application.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import examRoutes from './modules/exams/exam.routes.js';
import interviewRoutes from './modules/interviews/interview.routes.js';
import noteRoutes from './modules/notes/note.routes.js';
import opportunityRoutes from './modules/opportunities/opportunity.routes.js';
import reminderRoutes from './modules/reminders/reminder.routes.js';
import vaultRoutes from './modules/vault/vault.routes.js';
import watchlistRoutes from './modules/watchlist/watchlist.routes.js';
import { sendSuccess } from './utils/ApiResponse.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors(createCorsOptions()));
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('combined'));
  }

  app.get('/health', (_req, res) => {
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Career Tracker API is healthy',
      data: {
        status: 'ok',
        environment: env.NODE_ENV,
        database: getDatabaseState(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/v1', apiRateLimiter);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/opportunities', opportunityRoutes);
  app.use('/api/v1/applications', applicationRoutes);
  app.use('/api/v1/reminders', reminderRoutes);
  app.use('/api/v1/watches', watchlistRoutes);
  app.use('/api/v1/interviews', interviewRoutes);
  app.use('/api/v1/notes', noteRoutes);
  app.use('/api/v1/exams', examRoutes);
  app.use('/api/v1/vault', vaultRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;

