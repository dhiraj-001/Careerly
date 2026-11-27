import { z } from 'zod';
import { isValidTimeZone } from '../../utils/date.js';
import {
  isoDateOrDateOnlySchema,
  objectIdSchema,
  optionalDateSchema,
  optionalUrlSchema,
} from '../../utils/validation.js';
import { INTERVIEW_STATUSES, INTERVIEW_TYPES } from './interview.model.js';

const contactPersonSchema = z.object({
  name: z.string().trim().max(120).nullable().optional(),
  role: z.string().trim().max(120).nullable().optional(),
  email: z
    .union([z.string().trim().email(), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v === '' ? null : v)),
  phone: z.string().trim().max(30).nullable().optional(),
});

export const createInterviewSchema = z.object({
  application: objectIdSchema,
  roundName: z.string().trim().min(1, 'Round name is required').max(160),
  interviewType: z.enum(INTERVIEW_TYPES).optional(),
  scheduledAt: isoDateOrDateOnlySchema,
  timezone: z
    .string()
    .trim()
    .refine(isValidTimeZone, { message: 'Must be a valid IANA timezone' })
    .optional(),
  meetingUrl: optionalUrlSchema,
  location: z.string().trim().max(200).nullable().optional(),
  contactPerson: contactPersonSchema.optional(),
  status: z.enum(INTERVIEW_STATUSES).optional(),
  preparationNotes: z.string().trim().max(5000).nullable().optional(),
  feedbackNotes: z.string().trim().max(5000).nullable().optional(),
});

export const updateInterviewSchema = createInterviewSchema
  .omit({ application: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listInterviewsQuerySchema = z.object({
  application: objectIdSchema.optional(),
  status: z.enum(INTERVIEW_STATUSES).optional(),
  interviewType: z.enum(INTERVIEW_TYPES).optional(),
  scheduledFrom: optionalDateSchema,
  scheduledTo: optionalDateSchema,
  sortBy: z.enum(['scheduledAt', 'createdAt', 'status']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});

export const upcomingInterviewsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});
