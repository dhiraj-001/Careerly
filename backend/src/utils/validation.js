import mongoose from 'mongoose';
import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Must be a valid ObjectId',
  });

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export const safeUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid URL')
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL must use http or https protocol' }
  );

export const optionalUrlSchema = z
  .union([safeUrlSchema, z.literal(''), z.null()])
  .optional()
  .transform((val) => (val === '' ? null : val));

export const isoDateOrDateOnlySchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        const [y, m, d] = val.split('-').map(Number);
        const check = new Date(Date.UTC(y, m - 1, d));
        return (
          check.getUTCFullYear() === y &&
          check.getUTCMonth() === m - 1 &&
          check.getUTCDate() === d
        );
      }
      const parsed = new Date(val);
      return !Number.isNaN(parsed.getTime());
    },
    { message: 'Must be a valid ISO 8601 date or YYYY-MM-DD date' }
  );

export const optionalDateSchema = z
  .union([isoDateOrDateOnlySchema, z.literal(''), z.null()])
  .optional()
  .transform((val) => (val === '' ? null : val));

