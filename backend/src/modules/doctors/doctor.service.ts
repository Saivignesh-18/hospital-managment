import { doctorRepository } from './doctor.repository';
import { ApiError } from '../../utils/ApiError';
import { toSkipTake } from '../../utils/pagination';
import { cached, invalidate } from '../../utils/cache';
import { audit } from '../../utils/audit';
import { Prisma } from '@prisma/client';

interface Ctx {
  tenantId: string;
  userId: string;
  requestId?: string;
}

export const doctorService = {
  async list(tenantId: string, query: any) {
    const { skip, take } = toSkipTake(query.page, query.pageSize);
    // cache only the unfiltered first page for the tenant
    const cacheable = !query.search && !query.departmentId && !query.specialization && query.page === 1;
    const loader = async () => {
      const { items, total } = await doctorRepository.list({
        tenantId,
        skip,
        take,
        search: query.search,
        departmentId: query.departmentId,
        specialization: query.specialization,
        sortOrder: query.sortOrder,
      });
      return { items, meta: { page: query.page, pageSize: query.pageSize, total } };
    };
    if (cacheable) {
      return cached(`cache:${tenantId}:doctors:p1:${query.pageSize}`, 60, loader);
    }
    return loader();
  },

  async get(tenantId: string, id: string) {
    const doctor = await doctorRepository.findById(tenantId, id);
    if (!doctor) throw ApiError.notFound('Doctor not found');
    return doctor;
  },

  async create(ctx: Ctx, input: Prisma.DoctorUncheckedCreateInput) {
    const existing = await doctorRepository.findByEmail(ctx.tenantId, input.email);
    if (existing) throw ApiError.conflict('A doctor with this email already exists');
    const doctor = await doctorRepository.create({ ...input, tenantId: ctx.tenantId });
    await invalidate(`cache:${ctx.tenantId}:doctors*`);
    await invalidate(`cache:${ctx.tenantId}:dashboard*`);
    audit({ tenantId: ctx.tenantId, userId: ctx.userId, action: 'doctor.created', resource: 'doctor', resourceId: doctor.id, requestId: ctx.requestId });
    return doctor;
  },

  async update(ctx: Ctx, id: string, input: Prisma.DoctorUpdateInput) {
    await this.get(ctx.tenantId, id);
    const result = await doctorRepository.update(ctx.tenantId, id, input);
    if (result.count === 0) throw ApiError.notFound('Doctor not found');
    await invalidate(`cache:${ctx.tenantId}:doctors*`);
    audit({ tenantId: ctx.tenantId, userId: ctx.userId, action: 'doctor.updated', resource: 'doctor', resourceId: id, requestId: ctx.requestId });
    return doctorRepository.findById(ctx.tenantId, id);
  },

  async remove(ctx: Ctx, id: string) {
    const result = await doctorRepository.delete(ctx.tenantId, id);
    if (result.count === 0) throw ApiError.notFound('Doctor not found');
    await invalidate(`cache:${ctx.tenantId}:doctors*`);
    audit({ tenantId: ctx.tenantId, userId: ctx.userId, action: 'doctor.deleted', resource: 'doctor', resourceId: id, requestId: ctx.requestId });
    return { success: true };
  },
};
