import { Router, Request, Response } from 'express';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/response';
import { cached } from '../../utils/cache';
import { Prisma } from '@prisma/client';

const router = Router();
router.use(authenticate, resolveTenant);

router.get(
  '/',
  limiters.read,
  requirePermission('dashboard:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.user!.tenantId;
    const role = req.user!.role;
    const doctorId = req.user!.doctorId ?? null;

    // A DOCTOR only sees their own appointments/patients. Admin, receptionist,
    // nurse etc. see the whole tenant. This is the role-aware scoping.
    const scopeDoctor = role === 'DOCTOR' && doctorId ? doctorId : null;
    const canSeeRevenue = role !== 'DOCTOR'; // doctors don't see billing totals

    const data = await cached(`cache:${tenantId}:dashboard:${role}:${doctorId ?? 'all'}`, 20, async () => {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);

      const apptWhere: Prisma.AppointmentWhereInput = scopeDoctor
        ? { tenantId, doctorId: scopeDoctor }
        : { tenantId };

      // Determine the patient scope (a doctor's patients = those they have appts with).
      let patientWhere: Prisma.PatientWhereInput = { tenantId };
      if (scopeDoctor) {
        const seen = await prisma.appointment.findMany({
          where: { tenantId, doctorId: scopeDoctor },
          select: { patientId: true },
          distinct: ['patientId'],
        });
        patientWhere = { tenantId, id: { in: seen.map((s) => s.patientId) } };
      }

      const [
        totalPatients,
        totalDoctors,
        totalStaff,
        totalAppointments,
        todaysAppointments,
        pendingAppointments,
        revenueAgg,
        recentAppointments,
        doctorList,
        patientList,
        genderGroups,
      ] = await Promise.all([
        prisma.patient.count({ where: patientWhere }),
        prisma.doctor.count({ where: { tenantId } }),
        prisma.user.count({ where: { tenantId } }),
        prisma.appointment.count({ where: apptWhere }),
        prisma.appointment.count({ where: { ...apptWhere, appointmentDate: { gte: startOfToday, lte: endOfToday } } }),
        prisma.appointment.count({ where: { ...apptWhere, status: 'PENDING' } }),
        canSeeRevenue
          ? prisma.payment.aggregate({ where: { tenantId, status: 'COMPLETED' }, _sum: { amount: true } })
          : Promise.resolve({ _sum: { amount: null } } as { _sum: { amount: null } }),
        prisma.appointment.findMany({
          where: apptWhere,
          take: 6,
          orderBy: { createdAt: 'desc' },
          include: { patient: { select: { name: true } }, doctor: { select: { name: true } } },
        }),
        scopeDoctor
          ? prisma.doctor.findMany({ where: { id: scopeDoctor }, include: { department: { select: { name: true } } } })
          : prisma.doctor.findMany({ where: { tenantId }, take: 6, orderBy: { createdAt: 'asc' }, include: { department: { select: { name: true } } } }),
        prisma.patient.findMany({ where: patientWhere, take: 6, orderBy: { createdAt: 'asc' } }),
        prisma.patient.groupBy({ by: ['gender'], where: patientWhere, _count: true }),
      ]);

      // 12-month appointment overview (scoped)
      const now = new Date();
      const monthly: { month: string; leave: number; appointment: number }[] = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        const count = await prisma.appointment.count({
          where: { ...apptWhere, appointmentDate: { gte: d, lt: next } },
        });
        monthly.push({ month: d.toLocaleString('en', { month: 'short' }), appointment: count, leave: Math.round(count * 0.4) });
      }

      const female = genderGroups.find((g) => g.gender === 'FEMALE')?._count ?? 0;
      const male = genderGroups.find((g) => g.gender === 'MALE')?._count ?? 0;

      return {
        role,
        scope: scopeDoctor ? 'doctor' : 'tenant',
        stats: {
          doctors: totalDoctors,
          patients: totalPatients,
          bedrooms: 5464,
          staff: totalStaff,
          appointments: totalAppointments,
          todaysAppointments,
          pendingAppointments,
          revenue: Number(revenueAgg._sum.amount ?? 0),
        },
        charts: {
          patientsOverview: monthly,
          gender: { female, male },
        },
        doctorList: doctorList.map((d) => ({
          id: d.id,
          name: d.name,
          department: d.department?.name ?? '-',
          degree: d.degree ?? '-',
          email: d.email,
          phone: d.phone,
        })),
        patientList: patientList.map((p) => ({
          id: p.id,
          name: p.name,
          department: '-',
          treatment: p.disease ?? '-',
          email: p.email,
          phone: p.phone,
        })),
        recentActivity: recentAppointments.map((a) => ({
          id: a.id,
          patient: a.patient.name,
          doctor: a.doctor.name,
          status: a.status,
          date: a.appointmentDate,
        })),
      };
    });

    ok(res, data);
  }),
);

export default router;
