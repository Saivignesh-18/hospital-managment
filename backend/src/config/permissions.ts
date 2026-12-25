import { RoleName } from '@prisma/client';

// Canonical permission catalogue.
export const PERMISSIONS = [
  'patients:read',
  'patients:create',
  'patients:update',
  'patients:delete',

  'appointments:read',
  'appointments:create',
  'appointments:update',
  'appointments:cancel',

  'medical_records:read',
  'medical_records:create',
  'medical_records:update',

  'prescriptions:read',
  'prescriptions:create',
  'prescriptions:update',

  'medicines:read',
  'medicines:create',
  'medicines:update',
  'medicines:delete',

  'billing:read',
  'billing:create',
  'billing:update',

  'doctors:read',
  'doctors:create',
  'doctors:update',
  'doctors:delete',

  'departments:read',
  'departments:create',
  'departments:update',

  'users:read',
  'users:create',
  'users:update',
  'users:delete',

  'documents:read',
  'documents:create',

  'notifications:read',
  'webhooks:manage',
  'dashboard:read',
  'audit:read',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL = [...PERMISSIONS];

// Role -> permissions mapping. SUPER_ADMIN implicitly gets everything.
export const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  SUPER_ADMIN: ALL as Permission[],
  HOSPITAL_ADMIN: ALL as Permission[],
  DOCTOR: [
    'patients:read',
    'patients:update',
    'appointments:read',
    'appointments:create',
    'appointments:update',
    'appointments:cancel',
    'medical_records:read',
    'medical_records:create',
    'medical_records:update',
    'prescriptions:read',
    'prescriptions:create',
    'prescriptions:update',
    'medicines:read',
    'doctors:read',
    'departments:read',
    'documents:read',
    'documents:create',
    'notifications:read',
    'dashboard:read',
  ],
  NURSE: [
    'patients:read',
    'patients:update',
    'appointments:read',
    'appointments:update',
    'medical_records:read',
    'prescriptions:read',
    'medicines:read',
    'doctors:read',
    'departments:read',
    'notifications:read',
    'dashboard:read',
  ],
  RECEPTIONIST: [
    'patients:read',
    'patients:create',
    'patients:update',
    'appointments:read',
    'appointments:create',
    'appointments:update',
    'appointments:cancel',
    'doctors:read',
    'departments:read',
    'billing:read',
    'notifications:read',
    'dashboard:read',
  ],
  PHARMACIST: [
    'patients:read',
    'prescriptions:read',
    'medicines:read',
    'medicines:create',
    'medicines:update',
    'medicines:delete',
    'notifications:read',
    'dashboard:read',
  ],
  ACCOUNTANT: [
    'patients:read',
    'billing:read',
    'billing:create',
    'billing:update',
    'notifications:read',
    'dashboard:read',
  ],
  PATIENT: [
    'appointments:read',
    'appointments:create',
    'appointments:cancel',
    'medical_records:read',
    'prescriptions:read',
    'billing:read',
    'documents:read',
    'doctors:read',
    'departments:read',
    'notifications:read',
  ],
};

// Roles a public self-registration request is allowed to request.
export const SELF_REGISTRABLE_ROLES: RoleName[] = [
  RoleName.PATIENT,
  RoleName.DOCTOR,
  RoleName.NURSE,
  RoleName.RECEPTIONIST,
  RoleName.PHARMACIST,
  RoleName.ACCOUNTANT,
];

export const ROLE_LABELS: Record<RoleName, string> = {
  SUPER_ADMIN: 'Super Admin',
  HOSPITAL_ADMIN: 'Hospital Admin',
  DOCTOR: 'Doctor',
  NURSE: 'Nurse',
  RECEPTIONIST: 'Receptionist',
  PHARMACIST: 'Pharmacist',
  ACCOUNTANT: 'Accountant',
  PATIENT: 'Patient',
};
