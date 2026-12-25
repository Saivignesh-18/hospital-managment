import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination';

export const createPatientSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(6).max(20).optional(),
  age: z.number().int().min(0).max(130).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  disease: z.string().max(200).optional(),
  address: z.string().max(300).optional(),
  city: z.string().max(100).optional(),
  bloodPressure: z.enum(['LOW', 'NORMAL', 'HIGH']).optional(),
});

export const updatePatientSchema = createPatientSchema.partial();

export const listPatientQuerySchema = paginationQuerySchema.extend({
  city: z.string().max(100).optional(),
  disease: z.string().max(100).optional(),
});

export const idParamSchema = z.object({ id: z.string().min(1) });

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
