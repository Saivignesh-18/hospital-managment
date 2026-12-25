import { prisma } from '../../config/prisma';
import { Prisma, AppointmentStatus } from '@prisma/client';

const include = {
  patient: { select: { id: true, name: true, email: true, phone: true } },
  doctor: { select: { id: true, name: true, specialization: true } },
  department: { select: { id: true, name: true } },
};

export const appointmentRepository = {
  async list(params: {
    tenantId: string;
    skip: number;
    take: number;
    status?: AppointmentStatus;
    doctorId?: string;
    patientId?: string;
    search?: string;
    sortOrder: 'asc' | 'desc';
  }) {
    const where: Prisma.AppointmentWhereInput = { tenantId: params.tenantId };
    if (params.status) where.status = params.status;
    if (params.doctorId) where.doctorId = params.doctorId;
    if (params.patientId) where.patientId = params.patientId;
    if (params.search) {
      where.OR = [
        { patient: { name: { contains: params.search, mode: 'insensitive' } } },
        { doctor: { name: { contains: params.search, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.appointment.findMany({ where, skip: params.skip, take: params.take, orderBy: { appointmentDate: params.sortOrder }, include }),
      prisma.appointment.count({ where }),
    ]);
    return { items, total };
  },

  findById(tenantId: string, id: string) {
    return prisma.appointment.findFirst({ where: { id, tenantId }, include });
  },

  create(data: Prisma.AppointmentUncheckedCreateInput) {
    return prisma.appointment.create({ data, include });
  },

  updateStatus(tenantId: string, id: string, status: AppointmentStatus, notes?: string) {
    return prisma.appointment.updateMany({ where: { id, tenantId }, data: { status, ...(notes ? { notes } : {}) } });
  },

  // verify a doctor belongs to the tenant before booking
  doctorInTenant(tenantId: string, doctorId: string) {
    return prisma.doctor.findFirst({ where: { id: doctorId, tenantId } });
  },
  patientInTenant(tenantId: string, patientId: string) {
    return prisma.patient.findFirst({ where: { id: patientId, tenantId } });
  },
};
