import { Request, Response } from 'express';
import { patientService } from './patient.service';
import { ok, created, paginated } from '../../utils/response';
import { asyncHandler } from '../../utils/asyncHandler';

function ctx(req: Request) {
  return { tenantId: req.user!.tenantId, userId: req.user!.id, requestId: req.requestId };
}

// PATIENT role may only see its own record. '__none__' = a patient user with no
// linked patient profile, which must match nothing.
function patientScope(req: Request): string | undefined {
  if (req.user!.role !== 'PATIENT') return undefined;
  return req.user!.patientId ?? '__none__';
}

export const patientController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await patientService.list(req.user!.tenantId, req.query as never, patientScope(req));
    paginated(res, items, meta);
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const patient = await patientService.get(req.user!.tenantId, req.params.id, patientScope(req));
    ok(res, patient);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const patient = await patientService.create(ctx(req), req.body);
    created(res, patient);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const patient = await patientService.update(ctx(req), req.params.id, req.body);
    ok(res, patient);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const result = await patientService.remove(ctx(req), req.params.id);
    ok(res, result);
  }),
};
