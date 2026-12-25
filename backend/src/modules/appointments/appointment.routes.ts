import { Router } from 'express';
import { appointmentController } from './appointment.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import {
  bookAppointmentSchema,
  bookByDetailsSchema,
  updateStatusSchema,
  listAppointmentQuerySchema,
  idParamSchema,
} from './appointment.schema';

const router = Router();
router.use(authenticate, resolveTenant);

router.get('/', limiters.read, requirePermission('appointments:read'), validate({ query: listAppointmentQuerySchema }), appointmentController.list);
router.get('/:id', limiters.read, requirePermission('appointments:read'), validate({ params: idParamSchema }), appointmentController.get);
router.post('/', limiters.write, requirePermission('appointments:create'), validate({ body: bookAppointmentSchema }), appointmentController.book);
router.post('/book-by-details', limiters.write, requirePermission('appointments:create'), validate({ body: bookByDetailsSchema }), appointmentController.bookByDetails);
router.patch('/:id/status', limiters.write, requirePermission('appointments:update'), validate({ params: idParamSchema, body: updateStatusSchema }), appointmentController.updateStatus);
router.post('/:id/cancel', limiters.write, requirePermission('appointments:cancel'), validate({ params: idParamSchema }), appointmentController.cancel);

export default router;
