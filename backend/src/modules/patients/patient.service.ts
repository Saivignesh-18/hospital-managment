import { patientRepository } from './patient.repository';
import { ApiError } from '../../utils/ApiError';
import { CreatePatientInput, UpdatePatientInput } from './patient.schema';
import { PaginationQuery } from '../../utils/pagination';
import { toSkipTake } from '../../utils/pagination';
import { invalidate } from '../../utils/cache';
import { publishDomainEvent } from '../../services/event.service';
import { audit } from '../../utils/audit';

interface Ctx {
  tenantId: string;
  userId: string;
  requestId?: string;
}

export const patientService = {
  async list(
    tenantId: string,
    query: PaginationQuery & { city?: string; disease?: string },
    ownPatientId?: string,
  ) {
    // PATIENT role: only ever return its own record.
    if (ownPatientId !== undefined) {
      const self = ownPatientId === '__none__' ? null : await patientRepository.findById(tenantId, ownPatientId);
      const items = self ? [self] : [];
      return { items, meta: { page: 1, pageSize: 10, total: items.length } };
    }
    const { skip, take } = toSkipTake(query.page, query.pageSize);
    const { items, total } = await patientRepository.list({
      tenantId,
      skip,
      take,
      search: query.search,
      city: query.city,
      disease: query.disease,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });
    return { items, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async get(tenantId: string, id: string, ownPatientId?: string) {
    // PATIENT role may only read its own record.
    if (ownPatientId !== undefined && id !== ownPatientId) throw ApiError.notFound('Patient not found');
    const patient = await patientRepository.findById(tenantId, id);
    if (!patient) throw ApiError.notFound('Patient not found');
    return patient;
  },

  async create(ctx: Ctx, input: CreatePatientInput) {
    const existing = await patientRepository.findByEmail(ctx.tenantId, input.email);
    if (existing) throw ApiError.conflict('A patient with this email already exists');

    const patient = await patientRepository.create({ ...input, tenantId: ctx.tenantId });
    await invalidate(`cache:${ctx.tenantId}:dashboard*`);

    audit({ tenantId: ctx.tenantId, userId: ctx.userId, action: 'patient.created', resource: 'patient', resourceId: patient.id, requestId: ctx.requestId });
    await publishDomainEvent({
      tenantId: ctx.tenantId,
      event: 'patient.created',
      payload: { id: patient.id, name: patient.name },
      notify: { type: 'SYSTEM', title: 'New patient registered', message: `${patient.name} was added.` },
    });
    return patient;
  },

  async update(ctx: Ctx, id: string, input: UpdatePatientInput) {
    await this.get(ctx.tenantId, id); // ensures existence + tenant scope
    const result = await patientRepository.update(ctx.tenantId, id, input);
    if (result.count === 0) throw ApiError.notFound('Patient not found');
    await invalidate(`cache:${ctx.tenantId}:dashboard*`);
    audit({ tenantId: ctx.tenantId, userId: ctx.userId, action: 'patient.updated', resource: 'patient', resourceId: id, requestId: ctx.requestId });
    return patientRepository.findById(ctx.tenantId, id);
  },

  async remove(ctx: Ctx, id: string) {
    const result = await patientRepository.delete(ctx.tenantId, id);
    if (result.count === 0) throw ApiError.notFound('Patient not found');
    await invalidate(`cache:${ctx.tenantId}:dashboard*`);
    audit({ tenantId: ctx.tenantId, userId: ctx.userId, action: 'patient.deleted', resource: 'patient', resourceId: id, requestId: ctx.requestId });
    return { success: true };
  },
};
