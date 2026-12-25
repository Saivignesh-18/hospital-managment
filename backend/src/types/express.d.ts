import { RoleName } from '@prisma/client';

export interface AuthUser {
  id: string;
  tenantId: string;
  role: RoleName;
  permissions: string[];
  sessionId: string;
  email: string;
  name: string;
  doctorId?: string | null;
  patientId?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      tenantId?: string;
      requestId?: string;
    }
  }
}

export {};
