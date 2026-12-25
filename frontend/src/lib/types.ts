export type Role =
  | 'SUPER_ADMIN'
  | 'HOSPITAL_ADMIN'
  | 'DOCTOR'
  | 'NURSE'
  | 'RECEPTIONIST'
  | 'PHARMACIST'
  | 'ACCOUNTANT'
  | 'PATIENT';

export interface AuthUser {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: Role;
  permissions: string[];
  doctorId?: string | null;
  patientId?: string | null;
}

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: string;
}

export interface Patient {
  id: string;
  name: string;
  email: string;
  phone?: string;
  age?: number;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  disease?: string;
  address?: string;
  city?: string;
  bloodPressure?: 'LOW' | 'NORMAL' | 'HIGH';
  createdAt: string;
}

export interface Doctor {
  id: string;
  name: string;
  email: string;
  phone?: string;
  specialization: string;
  degree?: string;
  isAvailable: boolean;
  department?: { id: string; name: string } | null;
}

export interface Department {
  id: string;
  name: string;
  description?: string;
  _count?: { doctors: number; appointments: number };
}

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: string;
  appointmentDate: string;
  status: AppointmentStatus;
  reason?: string;
  patient: { id: string; name: string; email: string; phone?: string };
  doctor: { id: string; name: string; specialization: string };
  department?: { id: string; name: string } | null;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface DashboardData {
  role?: string;
  scope?: 'doctor' | 'tenant';
  stats: {
    doctors: number;
    patients: number;
    bedrooms: number;
    staff: number;
    appointments: number;
    todaysAppointments: number;
    pendingAppointments: number;
    revenue: number;
  };
  charts: {
    patientsOverview: { month: string; leave: number; appointment: number }[];
    gender: { female: number; male: number };
  };
  doctorList: { id: string; name: string; department: string; degree: string; email: string; phone?: string }[];
  patientList: { id: string; name: string; department: string; treatment: string; email: string; phone?: string }[];
  recentActivity: { id: string; patient: string; doctor: string; status: AppointmentStatus; date: string }[];
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}
