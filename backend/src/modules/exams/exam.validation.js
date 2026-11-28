import { z } from 'zod';
import { objectIdSchema, optionalDateSchema, optionalUrlSchema } from '../../utils/validation.js';
import { EXAM_STATUSES } from './exam.model.js';

export const createExamSchema = z.object({
  examName: z.string().trim().min(1, 'Exam name is required').max(200),
  conductingBody: z.string().trim().max(160).nullable().optional(),
  examDate: optionalDateSchema,
  applicationDeadline: optionalDateSchema,
  appliedAt: optionalDateSchema,
  status: z.enum(EXAM_STATUSES).optional(),
  registrationNumber: z.string().trim().max(120).nullable().optional(),
  examCenter: z.string().trim().max(200).nullable().optional(),
  officialUrl: optionalUrlSchema,
  admitCardUrl: optionalUrlSchema,
  syllabusTopics: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
  preparationNotes: z.string().trim().max(5000).nullable().optional(),
  opportunity: objectIdSchema.nullable().optional(),
  application: objectIdSchema.nullable().optional(),
});

export const updateExamSchema = createExamSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listExamsQuerySchema = z.object({
  status: z.enum(EXAM_STATUSES).optional(),
  search: z.string().trim().max(120).optional(),
  upcomingOnly: z.enum(['true', 'false']).optional(),
  sortBy: z.enum(['examDate', 'appliedAt', 'createdAt', 'examName']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});

export const upcomingExamsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});

