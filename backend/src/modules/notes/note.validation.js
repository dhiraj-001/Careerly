import { z } from 'zod';
import { objectIdSchema } from '../../utils/validation.js';
import { NOTE_ENTITY_TYPES } from './note.model.js';

export const createNoteSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(200),
    content: z.string().trim().min(1, 'Content is required').max(20000),
    relatedEntityType: z.enum(NOTE_ENTITY_TYPES).optional(),
    opportunity: objectIdSchema.nullable().optional(),
    application: objectIdSchema.nullable().optional(),
  })
  .refine(
    (data) => {
      const type = data.relatedEntityType || 'GENERAL';
      if (type === 'OPPORTUNITY' && !data.opportunity) return false;
      if (type === 'APPLICATION' && !data.application) return false;
      return true;
    },
    { message: 'Matching opportunity or application ID is required for the selected relatedEntityType' }
  );

export const updateNoteSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    content: z.string().trim().min(1).max(20000).optional(),
    relatedEntityType: z.enum(NOTE_ENTITY_TYPES).optional(),
    opportunity: objectIdSchema.nullable().optional(),
    application: objectIdSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listNotesQuerySchema = z.object({
  relatedEntityType: z.enum(NOTE_ENTITY_TYPES).optional(),
  opportunity: objectIdSchema.optional(),
  application: objectIdSchema.optional(),
  search: z.string().trim().max(120).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'title']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});
