import { Router } from 'express';
import { patientController } from './patient.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import {
  createPatientSchema,
  updatePatientSchema,
  listPatientQuerySchema,
  idParamSchema,
} from './patient.schema';

const router = Router();

router.use(authenticate, resolveTenant);

router.get('/', limiters.read, requirePermission('patients:read'), validate({ query: listPatientQuerySchema }), patientController.list);
router.get('/:id', limiters.read, requirePermission('patients:read'), validate({ params: idParamSchema }), patientController.get);
router.post('/', limiters.write, requirePermission('patients:create'), validate({ body: createPatientSchema }), patientController.create);
router.put('/:id', limiters.write, requirePermission('patients:update'), validate({ params: idParamSchema, body: updatePatientSchema }), patientController.update);
router.delete('/:id', limiters.write, requirePermission('patients:delete'), validate({ params: idParamSchema }), patientController.remove);

export default router;
