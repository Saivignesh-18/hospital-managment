import { appointmentRepository } from './appointment.repository';
import { patientRepository } from '../patients/patient.repository';
import { ApiError } from '../../utils/ApiError';
import { toSkipTake } from '../../utils/pagination';
import { publishDomainEvent } from '../../services/event.service';
import { invalidate } from '../../utils/cache';
import { audit } from '../../utils/audit';
import { AppointmentStatus } from '@prisma/client';

interface Ctx {
  tenantId: string;
  userId: string;
  requestId?: string;
}

// allowed status transitions
const TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const appointmentService = {
  async list(tenantId: string, query: any) {
    const { skip, take } = toSkipTake(query.page, query.pageSize);
    const { items, total } = await appointmentRepository.list({
      tenantId,
      skip,
      take,
      status: query.status,
      doctorId: query.doctorId,
      patientId: query.patientId,
      search: query.search,
      sortOrder: query.sortOrder,
    });
    return { items, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async get(tenantId: string, id: string, ownPatientId?: string) {
    const appt = await appointmentRepository.findById(tenantId, id);
    if (!appt) throw ApiError.notFound('Appointment not found');
    // PATIENT may only read its own appointments.
    if (ownPatientId !== undefined && appt.patientId !== ownPatientId) throw ApiError.notFound('Appointment not found');
    return appt;
  },

  async book(ctx: Ctx, input: { patientId: string; doctorId: string; departmentId?: string; appointmentDate: Date; reason?: string; injury?: string; notes?: string }) {
    // tenant-scoped existence checks prevent cross-tenant references
    const doctor = await appointmentRepository.doctorInTenant(ctx.tenantId, input.doctorId);
    if (!doctor) throw ApiError.badRequest('Doctor not found in this hospital');
    const patient = await appointmentRepository.patientInTenant(ctx.tenantId, input.patientId);
    if (!patient) throw ApiError.badRequest('Patient not found in this hospital');

    const appt = await appointmentRepository.create({
      tenantId: ctx.tenantId,
      patientId: input.patientId,
      doctorId: input.doctorId,
      departmentId: input.departmentId ?? doctor.departmentId ?? null,
      appointmentDate: input.appointmentDate,
      reason: input.reason,
      injury: input.injury,
      notes: input.notes,
      status: 'PENDING',
    });

    await invalidate(`cache:${ctx.tenantId}:dashboard*`);
    audit({ tenantId: ctx.tenantId, userId: ctx.userId, action: 'appointment.created', resource: 'appointment', resourceId: appt.id, requestId: ctx.requestId });
    await publishDomainEvent({
      tenantId: ctx.tenantId,
      event: 'appointment.created',
      payload: { id: appt.id, patient: patient.name, doctor: doctor.name, date: appt.appointmentDate },
      notify: { type: 'APPOINTMENT', title: 'New appointment', message: `${patient.name} booked with ${doctor.name}.` },
    });
    return appt;
  },

  async bookByDetails(ctx: Ctx, input: any) {
    // create or reuse a patient from the booking form, then book
    const name = `${input.firstName} ${input.lastName}`.trim();
    let patient = await patientRepository.findByEmail(ctx.tenantId, input.email);
    if (!patient) {
      patient = await patientRepository.create({
        tenantId: ctx.tenantId,
        name,
        email: input.email,
        phone: input.phone,
        age: input.age,
        address: input.address,
        city: input.city,
        bloodPressure: input.bloodPressure,
      });
    }
    return this.book(ctx, {
      patientId: patient.id,
      doctorId: input.doctorId,
      appointmentDate: input.appointmentDate,
      injury: input.injury,
    });
  },

  async updateStatus(ctx: Ctx, id: string, status: AppointmentStatus, notes?: string) {
    const appt = await this.get(ctx.tenantId, id);
    if (appt.status !== status && !TRANSITIONS[appt.status].includes(status)) {
      throw ApiError.badRequest(`Cannot change status from ${appt.status} to ${status}`);
    }
    await appointmentRepository.updateStatus(ctx.tenantId, id, status, notes);
    await invalidate(`cache:${ctx.tenantId}:dashboard*`);

    const event =
      status === 'CONFIRMED' ? 'appointment.confirmed' : status === 'CANCELLED' ? 'appointment.cancelled' : 'appointment.updated';
    audit({ tenantId: ctx.tenantId, userId: ctx.userId, action: event, resource: 'appointment', resourceId: id, requestId: ctx.requestId });
    await publishDomainEvent({
      tenantId: ctx.tenantId,
      event,
      payload: { id, status },
      notify: { type: 'APPOINTMENT', title: 'Appointment updated', message: `Appointment is now ${status.toLowerCase()}.` },
    });
    return appointmentRepository.findById(ctx.tenantId, id);
  },
};
