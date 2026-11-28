import { z } from 'zod';
import { optionalUrlSchema } from '../../utils/validation.js';
import { VAULT_CATEGORIES } from './vault.model.js';

export const createVaultItemSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(160),
    category: z.enum(VAULT_CATEGORIES).optional(),
    url: optionalUrlSchema,
    textValue: z.string().trim().max(5000).nullable().optional(),
    tag: z.string().trim().max(80).nullable().optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
    isPinned: z.boolean().optional(),
  })
  .refine((data) => Boolean(data.url) || Boolean(data.textValue), {
    message: 'Provide at least a URL or text value',
  });

export const updateVaultItemSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    category: z.enum(VAULT_CATEGORIES).optional(),
    url: optionalUrlSchema,
    textValue: z.string().trim().max(5000).nullable().optional(),
    tag: z.string().trim().max(80).nullable().optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
    isPinned: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listVaultQuerySchema = z.object({
  category: z.enum(VAULT_CATEGORIES).optional(),
  search: z.string().trim().max(120).optional(),
  isPinned: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().transform((v) => Math.min(v, 100)).optional(),
});

