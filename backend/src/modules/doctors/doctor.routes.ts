import { Router } from 'express';
import { doctorController } from './doctor.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import { createDoctorSchema, updateDoctorSchema, listDoctorQuerySchema, idParamSchema } from './doctor.schema';

const router = Router();
router.use(authenticate, resolveTenant);

router.get('/', limiters.read, requirePermission('doctors:read'), validate({ query: listDoctorQuerySchema }), doctorController.list);
router.get('/:id', limiters.read, requirePermission('doctors:read'), validate({ params: idParamSchema }), doctorController.get);
router.post('/', limiters.write, requirePermission('doctors:create'), validate({ body: createDoctorSchema }), doctorController.create);
router.put('/:id', limiters.write, requirePermission('doctors:update'), validate({ params: idParamSchema, body: updateDoctorSchema }), doctorController.update);
router.delete('/:id', limiters.write, requirePermission('doctors:delete'), validate({ params: idParamSchema }), doctorController.remove);

export default router;
