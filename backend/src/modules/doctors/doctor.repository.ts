import { prisma } from '../../config/prisma';
import { Prisma } from '@prisma/client';

const withDept = { department: { select: { id: true, name: true } } };

export const doctorRepository = {
  async list(params: {
    tenantId: string;
    skip: number;
    take: number;
    search?: string;
    departmentId?: string;
    specialization?: string;
    sortOrder: 'asc' | 'desc';
  }) {
    const where: Prisma.DoctorWhereInput = { tenantId: params.tenantId };
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { email: { contains: params.search, mode: 'insensitive' } },
        { specialization: { contains: params.search, mode: 'insensitive' } },
      ];
    }
    if (params.departmentId) where.departmentId = params.departmentId;
    if (params.specialization) where.specialization = { contains: params.specialization, mode: 'insensitive' };

    const [items, total] = await Promise.all([
      prisma.doctor.findMany({ where, skip: params.skip, take: params.take, orderBy: { createdAt: params.sortOrder }, include: withDept }),
      prisma.doctor.count({ where }),
    ]);
    return { items, total };
  },

  findById(tenantId: string, id: string) {
    return prisma.doctor.findFirst({ where: { id, tenantId }, include: withDept });
  },

  findByEmail(tenantId: string, email: string) {
    return prisma.doctor.findFirst({ where: { tenantId, email } });
  },

  create(data: Prisma.DoctorUncheckedCreateInput) {
    return prisma.doctor.create({ data, include: withDept });
  },

  update(tenantId: string, id: string, data: Prisma.DoctorUpdateInput) {
    return prisma.doctor.updateMany({ where: { id, tenantId }, data });
  },

  delete(tenantId: string, id: string) {
    return prisma.doctor.deleteMany({ where: { id, tenantId } });
  },
};
