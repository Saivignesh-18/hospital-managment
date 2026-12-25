import { prisma } from '../../config/prisma';
import { Prisma } from '@prisma/client';

export const patientRepository = {
  async list(params: {
    tenantId: string;
    skip: number;
    take: number;
    search?: string;
    city?: string;
    disease?: string;
    sortBy?: string;
    sortOrder: 'asc' | 'desc';
  }) {
    // tenantId is ALWAYS part of the where clause -> hard tenant isolation
    const where: Prisma.PatientWhereInput = { tenantId: params.tenantId };
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { email: { contains: params.search, mode: 'insensitive' } },
        { phone: { contains: params.search, mode: 'insensitive' } },
      ];
    }
    if (params.city) where.city = { contains: params.city, mode: 'insensitive' };
    if (params.disease) where.disease = { contains: params.disease, mode: 'insensitive' };

    const orderBy: Prisma.PatientOrderByWithRelationInput = params.sortBy
      ? { [params.sortBy]: params.sortOrder }
      : { createdAt: params.sortOrder };

    const [items, total] = await Promise.all([
      prisma.patient.findMany({ where, skip: params.skip, take: params.take, orderBy }),
      prisma.patient.count({ where }),
    ]);
    return { items, total };
  },

  findById(tenantId: string, id: string) {
    return prisma.patient.findFirst({ where: { id, tenantId } });
  },

  findByEmail(tenantId: string, email: string) {
    return prisma.patient.findFirst({ where: { tenantId, email } });
  },

  create(data: Prisma.PatientUncheckedCreateInput) {
    return prisma.patient.create({ data });
  },

  update(tenantId: string, id: string, data: Prisma.PatientUpdateInput) {
    // updateMany with tenantId guard prevents cross-tenant writes
    return prisma.patient.updateMany({ where: { id, tenantId }, data });
  },

  delete(tenantId: string, id: string) {
    return prisma.patient.deleteMany({ where: { id, tenantId } });
  },
};
