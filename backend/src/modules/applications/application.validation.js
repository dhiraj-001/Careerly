import { z } from 'zod';
import {
  isoDateOrDateOnlySchema,
  objectIdSchema,
  optionalDateSchema,
  optionalUrlSchema,
} from '../../utils/validation.js';
import { OPPORTUNITY_TYPES } from '../opportunities/opportunity.model.js';
import { APPLICATION_STATUSES } from './application.model.js';

const contactPersonSchema = z.object({
  name: z.string().trim().max(120).nullable().optional(),
  role: z.string().trim().max(120).nullable().optional(),
  email: z.union([z.string().trim().email(), z.literal(''), z.null()]).optional().transform((v) => (v === '' ? null : v)),
  phone: z.string().trim().max(30).nullable().optional(),
  profileUrl: optionalUrlSchema,
});

export const createApplicationSchema = z.object({
  opportunity: objectIdSchema,
  appliedAt: isoDateOrDateOnlySchema.optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  applicationMethod: z.string().trim().max(80).nullable().optional(),
  applicationReference: z.string().trim().max(160).nullable().optional(),
  resumeVersion: z.string().trim().max(160).nullable().optional(),
  coverLetterUsed: z.boolean().optional(),
  contactPerson: contactPersonSchema.optional(),
  currentStage: z.string().trim().max(120).nullable().optional(),
  followUpAt: optionalDateSchema,
  outcomeNotes: z.string().trim().max(4000).nullable().optional(),
  note: z.string().trim().max(1000).optional(),
});

export const updateApplicationSchema = createApplicationSchema
  .omit({ opportunity: true, note: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const updateApplicationStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
  currentStage: z.string().trim().max(120).nullable().optional(),
  note: z.string().trim().max(1000).optional(),
  outcomeNotes: z.string().trim().max(4000).nullable().optional(),
});

export const reapplyApplicationSchema = z.object({
  appliedAt: isoDateOrDateOnlySchema.optional(),
  applicationMethod: z.string().trim().max(80).nullable().optional(),
  applicationReference: z.string().trim().max(160).nullable().optional(),
  resumeVersion: z.string().trim().max(160).nullable().optional(),
  coverLetterUsed: z.boolean().optional(),
  currentStage: z.string().trim().max(120).nullable().optional(),
  followUpAt: optionalDateSchema,
  note: z.string().trim().max(1000).optional(),
});

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  companyName: z.string().trim().max(120).optional(),
  opportunityType: z.enum(OPPORTUNITY_TYPES).optional(),
  appliedFrom: optionalDateSchema,
  appliedTo: optionalDateSchema,
  followUpFrom: optionalDateSchema,
  followUpTo: optionalDateSchema,
  isActive: z.enum(['true', 'false']).optional(),
  sortBy: z.enum(['appliedAt', 'lastUpdatedAt', 'createdAt', 'followUpAt', 'status']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});
