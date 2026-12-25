import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination';

export const bookAppointmentSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  departmentId: z.string().optional(),
  appointmentDate: z.coerce.date(),
  reason: z.string().max(300).optional(),
  injury: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
});

// Book-by-details variant matching the "Book Appointment" UI form.
export const bookByDetailsSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  age: z.coerce.number().int().min(0).max(130),
  email: z.string().email(),
  phone: z.string().min(6).max(20),
  maritalStatus: z.enum(['SINGLE', 'MARRIED', 'OTHER']).optional(),
  doctorId: z.string().min(1),
  injury: z.string().max(200).optional(),
  appointmentDate: z.coerce.date(),
  address: z.string().max(300).optional(),
  city: z.string().max(100).optional(),
  bloodPressure: z.enum(['LOW', 'NORMAL', 'HIGH']).optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  notes: z.string().max(500).optional(),
});

export const listAppointmentQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  doctorId: z.string().optional(),
  patientId: z.string().optional(),
});

export const idParamSchema = z.object({ id: z.string().min(1) });
