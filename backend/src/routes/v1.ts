import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import userRoutes from '../modules/users/user.routes';
import patientRoutes from '../modules/patients/patient.routes';
import doctorRoutes from '../modules/doctors/doctor.routes';
import departmentRoutes from '../modules/departments/department.routes';
import appointmentRoutes from '../modules/appointments/appointment.routes';
import dashboardRoutes from '../modules/dashboard/dashboard.routes';
import billingRoutes from '../modules/billing/billing.routes';
import notificationRoutes from '../modules/notifications/notification.routes';
import chatbotRoutes from '../modules/chatbot/chatbot.routes';
import webhookRoutes from '../modules/webhooks/webhook.routes';
import documentRoutes from '../modules/documents/document.routes';
import auditRoutes from '../modules/audit/audit.routes';

const router = Router();

router.get('/', (_req, res) =>
  res.json({ success: true, service: 'Life Care API', version: 'v1' }),
);

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/patients', patientRoutes);
router.use('/doctors', doctorRoutes);
router.use('/departments', departmentRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/billing', billingRoutes);
router.use('/notifications', notificationRoutes);
router.use('/chatbot', chatbotRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/documents', documentRoutes);
router.use('/audit', auditRoutes);

export default router;
