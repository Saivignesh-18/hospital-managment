import { Request, Response } from 'express';
import { doctorService } from './doctor.service';
import { ok, created, paginated } from '../../utils/response';
import { asyncHandler } from '../../utils/asyncHandler';

function ctx(req: Request) {
  return { tenantId: req.user!.tenantId, userId: req.user!.id, requestId: req.requestId };
}

export const doctorController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { items, meta } = await doctorService.list(req.user!.tenantId, req.query);
    paginated(res, items, meta);
  }),
  get: asyncHandler(async (req: Request, res: Response) => {
    ok(res, await doctorService.get(req.user!.tenantId, req.params.id));
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    created(res, await doctorService.create(ctx(req), req.body));
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    ok(res, await doctorService.update(ctx(req), req.params.id, req.body));
  }),
  remove: asyncHandler(async (req: Request, res: Response) => {
    ok(res, await doctorService.remove(ctx(req), req.params.id));
  }),
};
