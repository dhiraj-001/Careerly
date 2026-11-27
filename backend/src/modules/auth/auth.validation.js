import { z } from 'zod';
import { isValidTimeZone } from '../../utils/date.js';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must be at most 128 characters long')
  .refine((val) => /[A-Za-z]/.test(val) && /\d/.test(val), {
    message: 'Password must contain at least one letter and one number',
  });

const timezoneSchema = z
  .string()
  .trim()
  .refine(isValidTimeZone, { message: 'Must be a valid IANA timezone (e.g. Asia/Kolkata)' });

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('Must be a valid email address').max(254),
  password: passwordSchema,
  timezone: timezoneSchema.optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Must be a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(1).optional(),
  all: z.boolean().optional(),
});

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.union([z.string().trim().max(30), z.null()]).optional(),
    currentLocation: z.union([z.string().trim().max(150), z.null()]).optional(),
    education: z
      .array(
        z.object({
          institution: z.string().trim().min(1).max(200),
          degree: z.string().trim().max(150).optional(),
          fieldOfStudy: z.string().trim().max(150).optional(),
          startYear: z.number().int().min(1950).max(2100).optional(),
          endYear: z.number().int().min(1950).max(2100).optional(),
        })
      )
      .max(20)
      .optional(),
    skills: z.array(z.string().trim().min(1).max(80)).max(100).optional(),
    preferences: z
      .object({
        jobTypes: z.array(z.string().trim().max(60)).max(20).optional(),
        locations: z.array(z.string().trim().max(100)).max(30).optional(),
        workModes: z.array(z.string().trim().max(60)).max(10).optional(),
        industries: z.array(z.string().trim().max(100)).max(30).optional(),
      })
      .optional(),
    timezone: timezoneSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

