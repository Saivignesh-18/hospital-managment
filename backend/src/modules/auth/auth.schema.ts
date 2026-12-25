import { z } from 'zod';
import { RoleName } from '@prisma/client';
import { SELF_REGISTRABLE_ROLES } from '../../config/permissions';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const registerSchema = z
  .object({
    tenantSlug: z.enum(['apollo', 'yashoda', 'kamineni']),
    name: z.string().min(2).max(100),
    email: z.string().email(),
    phone: z.string().min(6).max(20).optional(),
    password: passwordSchema,
    confirmPassword: z.string(),
    role: z
      .nativeEnum(RoleName)
      .refine((r) => SELF_REGISTRABLE_ROLES.includes(r), 'Role cannot be self-assigned')
      .optional(),
    licenseId: z.string().max(60).optional(),
    department: z.string().max(80).optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  tenantSlug: z.enum(['apollo', 'yashoda', 'kamineni']),
  email: z.string().email(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export const forgotPasswordSchema = z.object({
  tenantSlug: z.enum(['apollo', 'yashoda', 'kamineni']),
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
