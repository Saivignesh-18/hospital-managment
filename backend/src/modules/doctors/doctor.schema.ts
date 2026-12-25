import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination';

export const createDoctorSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(6).max(20).optional(),
  specialization: z.string().min(2).max(120),
  degree: z.string().max(120).optional(),
  departmentId: z.string().optional(),
  isAvailable: z.boolean().optional(),
  availability: z.record(z.array(z.string())).optional(),
});

export const updateDoctorSchema = createDoctorSchema.partial();

export const listDoctorQuerySchema = paginationQuerySchema.extend({
  departmentId: z.string().optional(),
  specialization: z.string().optional(),
});

export const idParamSchema = z.object({ id: z.string().min(1) });
