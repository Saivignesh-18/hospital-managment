import {
  PrismaClient,
  RoleName,
  Gender,
  AppointmentStatus,
  InvoiceStatus,
  PaymentMethod,
  BloodPressure,
  NotificationType,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PERMISSIONS, ROLE_PERMISSIONS, ROLE_LABELS } from '../src/config/permissions';
import { TENANT_SEEDS, TenantSeed } from './seed-data';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123!';

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/^dr\.?\s+/, '')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/(^\.|\.$)/g, '');
}

function monthsFromNow(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d;
}

async function seedPermissionsAndRoles() {
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  }

  for (const name of Object.values(RoleName)) {
    const role = await prisma.role.upsert({
      where: { name },
      update: { label: ROLE_LABELS[name] },
      create: { name, label: ROLE_LABELS[name] },
    });

    const perms = name === RoleName.SUPER_ADMIN ? [...PERMISSIONS] : ROLE_PERMISSIONS[name];
    const permRows = await prisma.permission.findMany({ where: { key: { in: perms } } });

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: permRows.map((p) => ({ roleId: role.id, permissionId: p.id })),
      skipDuplicates: true,
    });
  }
  console.log('Seeded permissions & roles');
}

async function seedTenant(seed: TenantSeed) {
  const tenant = await prisma.tenant.upsert({
    where: { slug: seed.slug },
    update: { name: seed.name },
    create: { slug: seed.slug, name: seed.name },
  });

  const roles = await prisma.role.findMany();
  const roleByName = new Map(roles.map((r) => [r.name, r.id]));
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // ---- departments ----
  const deptIds: Record<string, string> = {};
  for (const dName of seed.departments) {
    const d = await prisma.department.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: dName } },
      update: {},
      create: { tenantId: tenant.id, name: dName, description: `${dName} department at ${seed.name} Hospital` },
    });
    deptIds[dName] = d.id;
  }

  // ---- staff users (admin + role samples) ----
  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: `admin@${seed.slug}.lifecare.dev` } },
    update: {},
    create: {
      tenantId: tenant.id,
      roleId: roleByName.get(RoleName.HOSPITAL_ADMIN)!,
      name: `${seed.name} Administrator`,
      email: `admin@${seed.slug}.lifecare.dev`,
      phone: `${seed.phonePrefix} 4000 0000`,
      passwordHash,
    },
  });

  for (const role of [RoleName.NURSE, RoleName.RECEPTIONIST, RoleName.PHARMACIST, RoleName.ACCOUNTANT]) {
    const label = role.toLowerCase();
    await prisma.user.upsert({
      where: { tenantId_email: { tenantId: tenant.id, email: `${label}@${seed.slug}.lifecare.dev` } },
      update: {},
      create: {
        tenantId: tenant.id,
        roleId: roleByName.get(role)!,
        name: `${seed.name} ${ROLE_LABELS[role]}`,
        email: `${label}@${seed.slug}.lifecare.dev`,
        passwordHash,
      },
    });
  }

  const doctorUser = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: `doctor@${seed.slug}.lifecare.dev` } },
    update: {},
    create: {
      tenantId: tenant.id,
      roleId: roleByName.get(RoleName.DOCTOR)!,
      name: seed.doctors[0].name,
      email: `doctor@${seed.slug}.lifecare.dev`,
      passwordHash,
    },
  });

  // ---- doctors ----
  const doctorRecords = [];
  for (const doc of seed.doctors) {
    const email = `${slugify(doc.name)}@${seed.slug}.lifecare.dev`;
    const existing = await prisma.doctor.findFirst({ where: { tenantId: tenant.id, email } });
    const record =
      existing ??
      (await prisma.doctor.create({
        data: {
          tenantId: tenant.id,
          name: doc.name,
          email,
          phone: doc.phone,
          specialization: doc.specialization,
          degree: doc.degree,
          departmentId: deptIds[doc.dept],
          availability: { mon: ['09:00', '17:00'], tue: ['09:00', '17:00'], wed: ['09:00', '13:00'], thu: ['09:00', '17:00'], fri: ['09:00', '17:00'] },
        },
      }));
    doctorRecords.push(record);
  }
  if (doctorRecords[0] && !doctorRecords[0].userId) {
    await prisma.doctor.update({ where: { id: doctorRecords[0].id }, data: { userId: doctorUser.id } });
  }

  // ---- patients ----
  const patientRecords = [];
  for (const p of seed.patients) {
    const email = `${slugify(p.name)}@${seed.slug}.example.com`;
    const existing = await prisma.patient.findFirst({ where: { tenantId: tenant.id, email } });
    const record =
      existing ??
      (await prisma.patient.create({
        data: {
          tenantId: tenant.id,
          name: p.name,
          email,
          phone: p.phone,
          age: p.age,
          gender: p.gender as Gender,
          disease: p.disease,
          city: p.city,
          address: p.address,
          bloodPressure: p.bloodPressure as BloodPressure,
        },
      }));
    patientRecords.push(record);
  }

  // ---- medicines ----
  for (const m of seed.medicines) {
    await prisma.medicine.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: m.name } },
      update: { stock: m.stock, unitPrice: m.unitPrice },
      create: {
        tenantId: tenant.id,
        name: m.name,
        description: m.description,
        stock: m.stock,
        unitPrice: m.unitPrice,
        supplier: m.supplier,
        expiryDate: monthsFromNow(m.expiryInMonths),
      },
    });
  }

  // ---- appointments + records + prescriptions + invoices ----
  const existingAppts = await prisma.appointment.count({ where: { tenantId: tenant.id } });
  if (existingAppts === 0) {
    const statuses: AppointmentStatus[] = [
      AppointmentStatus.PENDING,
      AppointmentStatus.CONFIRMED,
      AppointmentStatus.IN_PROGRESS,
      AppointmentStatus.COMPLETED,
      AppointmentStatus.CANCELLED,
    ];

    for (let i = 0; i < patientRecords.length; i++) {
      const patient = patientRecords[i];
      const doctor = doctorRecords[i % doctorRecords.length];
      const status = statuses[i % statuses.length];
      const dayOffset = i - 3; // some past, some today/future

      const appt = await prisma.appointment.create({
        data: {
          tenantId: tenant.id,
          patientId: patient.id,
          doctorId: doctor.id,
          departmentId: doctor.departmentId,
          appointmentDate: new Date(Date.now() + dayOffset * 24 * 60 * 60 * 1000),
          status,
          reason: `Consultation for ${patient.disease}`,
        },
      });

      // completed appointments get a medical record + prescription + invoice
      if (status === AppointmentStatus.COMPLETED) {
        const record = await prisma.medicalRecord.create({
          data: {
            tenantId: tenant.id,
            patientId: patient.id,
            doctorId: doctor.id,
            appointmentId: appt.id,
            diagnosis: patient.disease ?? 'General checkup',
            notes: 'Patient responding well to treatment. Follow-up in 2 weeks.',
          },
        });

        const med = seed.medicines[i % seed.medicines.length];
        await prisma.prescription.create({
          data: {
            tenantId: tenant.id,
            patientId: patient.id,
            doctorId: doctor.id,
            medicalRecordId: record.id,
            notes: 'Take medication after meals.',
            items: {
              create: [
                { medicineName: med.name, dosage: '1 tablet', frequency: 'Twice daily', duration: '10 days', instructions: 'After food' },
              ],
            },
          },
        });

        const subtotal = 1500 + i * 250;
        const tax = Math.round(subtotal * 0.05);
        const total = subtotal + tax;
        const invoice = await prisma.invoice.create({
          data: {
            tenantId: tenant.id,
            patientId: patient.id,
            number: `${seed.slug.toUpperCase()}-INV-${1000 + i}`,
            status: InvoiceStatus.PAID,
            subtotal,
            tax,
            total,
            amountPaid: total,
            items: {
              create: [
                { description: 'Consultation Fee', quantity: 1, unitPrice: 800, amount: 800 },
                { description: 'Diagnostic Tests', quantity: 1, unitPrice: subtotal - 800, amount: subtotal - 800 },
              ],
            },
          },
        });
        await prisma.payment.create({
          data: {
            tenantId: tenant.id,
            invoiceId: invoice.id,
            amount: total,
            method: PaymentMethod.UPI,
            reference: `TXN${Date.now()}${i}`,
          },
        });
      }
    }
  }

  // ---- notifications ----
  const notifCount = await prisma.notification.count({ where: { tenantId: tenant.id } });
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        { tenantId: tenant.id, type: NotificationType.APPOINTMENT, title: 'New appointment booked', message: `${patientRecords[0]?.name ?? 'A patient'} booked an appointment.` },
        { tenantId: tenant.id, type: NotificationType.BILLING, title: 'Payment received', message: 'An invoice was paid successfully.' },
        { tenantId: tenant.id, type: NotificationType.SYSTEM, title: 'Welcome to Life Care', message: `${seed.name} hospital workspace is ready.` },
      ],
    });
  }

  console.log(`Seeded tenant: ${seed.name} (${seed.doctors.length} doctors, ${seed.patients.length} patients)`);
}

async function main() {
  await seedPermissionsAndRoles();
  for (const seed of TENANT_SEEDS) {
    await seedTenant(seed);
  }
  console.log('\nSeed complete. Demo password for all users:', DEMO_PASSWORD);
  console.log('Logins: admin@apollo.lifecare.dev / admin@yashoda.lifecare.dev / admin@kamineni.lifecare.dev');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
