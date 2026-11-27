import { z } from 'zod';
import {
  EMPLOYMENT_TYPES,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
  PRIORITIES,
  WORK_MODES,
} from './opportunity.model.js';
import { optionalDateSchema, optionalUrlSchema } from '../../utils/validation.js';

const salarySchema = z
  .object({
    minimum: z.number().min(0).nullable().optional(),
    maximum: z.number().min(0).nullable().optional(),
    currency: z.string().trim().max(10).optional(),
    period: z.enum(['HOURLY', 'MONTHLY', 'YEARLY', 'STIPEND', 'OTHER']).optional(),
    displayText: z.string().trim().max(120).nullable().optional(),
  })
  .refine(
    (s) =>
      s.minimum === null ||
      s.minimum === undefined ||
      s.maximum === null ||
      s.maximum === undefined ||
      s.maximum >= s.minimum,
    { message: 'salary.maximum must be greater than or equal to salary.minimum' }
  );

export const createOpportunitySchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  companyName: z.string().trim().min(1, 'Company name is required').max(160),
  description: z.string().trim().max(15000).nullable().optional(),
  opportunityType: z.enum(OPPORTUNITY_TYPES).optional(),
  workMode: z.enum(WORK_MODES).optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  location: z.string().trim().max(160).nullable().optional(),
  sourceName: z.string().trim().max(120).nullable().optional(),
  sourceUrl: optionalUrlSchema,
  applicationUrl: optionalUrlSchema,
  advertisementDate: optionalDateSchema,
  deadline: optionalDateSchema,
  expectedStartDate: optionalDateSchema,
  salary: salarySchema.optional(),
  eligibility: z.string().trim().max(2000).nullable().optional(),
  requiredSkills: z.array(z.string().trim().min(1).max(80)).max(100).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(50).optional(),
  priority: z.enum(PRIORITIES).optional(),
  status: z.enum(OPPORTUNITY_STATUSES).optional(),
  nextAction: z.string().trim().max(300).nullable().optional(),
  nextActionAt: optionalDateSchema,
  isBookmarked: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
});

export const updateOpportunitySchema = createOpportunitySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const updateOpportunityStatusSchema = z.object({
  status: z.enum(OPPORTUNITY_STATUSES),
});

export const toggleBookmarkSchema = z.object({
  isBookmarked: z.boolean().optional(),
});

export const listOpportunitiesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(OPPORTUNITY_STATUSES).optional(),
  opportunityType: z.enum(OPPORTUNITY_TYPES).optional(),
  workMode: z.enum(WORK_MODES).optional(),
  location: z.string().trim().max(120).optional(),
  priority: z.enum(PRIORITIES).optional(),
  isBookmarked: z.enum(['true', 'false']).optional(),
  isArchived: z.enum(['true', 'false']).optional(),
  companyName: z.string().trim().max(120).optional(),
  sourceName: z.string().trim().max(120).optional(),
  deadlineFrom: optionalDateSchema,
  deadlineTo: optionalDateSchema,
  sortBy: z.enum(['deadline', 'createdAt', 'updatedAt', 'priority', 'companyName']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});

export const deadlineWindowQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});
