import { z } from 'zod';
import { objectIdSchema, optionalDateSchema, optionalUrlSchema } from '../../utils/validation.js';
import { WATCH_STATUSES } from './watchlist.model.js';

export const createWatchSchema = z
  .object({
    companyName: z.string().trim().min(1, 'Company name is required').max(160),
    careersPageUrl: optionalUrlSchema,
    expectedAdDate: optionalDateSchema,
    expectedAdRangeStart: optionalDateSchema,
    expectedAdRangeEnd: optionalDateSchema,
    roleOrDepartment: z.string().trim().max(200).nullable().optional(),
    source: z.string().trim().max(200).nullable().optional(),
    notes: z.string().trim().max(3000).nullable().optional(),
    reminderDate: optionalDateSchema,
    status: z.enum(WATCH_STATUSES).optional(),
  })
  .refine(
    (data) => {
      if (data.expectedAdRangeStart && data.expectedAdRangeEnd) {
        return new Date(data.expectedAdRangeEnd) >= new Date(data.expectedAdRangeStart);
      }
      return true;
    },
    { message: 'expectedAdRangeEnd must be on or after expectedAdRangeStart' }
  );

export const updateWatchSchema = z
  .object({
    companyName: z.string().trim().min(1).max(160).optional(),
    careersPageUrl: optionalUrlSchema,
    expectedAdDate: optionalDateSchema,
    expectedAdRangeStart: optionalDateSchema,
    expectedAdRangeEnd: optionalDateSchema,
    roleOrDepartment: z.string().trim().max(200).nullable().optional(),
    source: z.string().trim().max(200).nullable().optional(),
    notes: z.string().trim().max(3000).nullable().optional(),
    reminderDate: optionalDateSchema,
    status: z.enum(WATCH_STATUSES).optional(),
    convertedOpportunity: objectIdSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const markWatchCheckedSchema = z.object({
  notes: z.string().trim().max(3000).optional(),
  convertedOpportunity: objectIdSchema.nullable().optional(),
});

export const listWatchesQuerySchema = z.object({
  status: z.enum(WATCH_STATUSES).optional(),
  companyName: z.string().trim().max(120).optional(),
  search: z.string().trim().max(120).optional(),
  reminderFrom: optionalDateSchema,
  reminderTo: optionalDateSchema,
  sortBy: z.enum(['reminderDate', 'expectedAdDate', 'companyName', 'createdAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});
