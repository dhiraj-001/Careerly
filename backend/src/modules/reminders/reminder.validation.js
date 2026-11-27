import { z } from 'zod';
import { isoDateOrDateOnlySchema, objectIdSchema, optionalDateSchema } from '../../utils/validation.js';
import { REMINDER_PRIORITIES, REMINDER_STATUSES, REMINDER_TYPES } from './reminder.model.js';

export const createReminderSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  type: z.enum(REMINDER_TYPES).optional(),
  remindAt: isoDateOrDateOnlySchema,
  priority: z.enum(REMINDER_PRIORITIES).optional(),
  opportunity: objectIdSchema.nullable().optional(),
  application: objectIdSchema.nullable().optional(),
});

export const updateReminderSchema = createReminderSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listRemindersQuerySchema = z.object({
  status: z.enum(REMINDER_STATUSES).optional(),
  type: z.enum(REMINDER_TYPES).optional(),
  priority: z.enum(REMINDER_PRIORITIES).optional(),
  opportunity: objectIdSchema.optional(),
  application: objectIdSchema.optional(),
  remindFrom: optionalDateSchema,
  remindTo: optionalDateSchema,
  sortBy: z.enum(['remindAt', 'priority', 'createdAt', 'updatedAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});

export const reminderWindowQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});
