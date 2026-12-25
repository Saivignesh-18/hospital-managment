import { Request, Response } from 'express';
import { appointmentService } from './appointment.service';
import { ok, created, paginated } from '../../utils/response';
import { asyncHandler } from '../../utils/asyncHandler';

function ctx(req: Request) {
  return { tenantId: req.user!.tenantId, userId: req.user!.id, requestId: req.requestId };
}

function patientScope(req: Request): string | undefined {
  if (req.user!.role !== 'PATIENT') return undefined;
  return req.user!.patientId ?? '__none__';
}

export const appointmentController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const scope = patientScope(req);
    // PATIENT may only list its own appointments — force the filter server-side.
    if (scope !== undefined) (req.query as Record<string, unknown>).patientId = scope;
    const { items, meta } = await appointmentService.list(req.user!.tenantId, req.query);
    paginated(res, items, meta);
  }),
  get: asyncHandler(async (req: Request, res: Response) => {
    ok(res, await appointmentService.get(req.user!.tenantId, req.params.id, patientScope(req)));
  }),
  book: asyncHandler(async (req: Request, res: Response) => {
    created(res, await appointmentService.book(ctx(req), req.body));
  }),
  bookByDetails: asyncHandler(async (req: Request, res: Response) => {
    created(res, await appointmentService.bookByDetails(ctx(req), req.body));
  }),
  updateStatus: asyncHandler(async (req: Request, res: Response) => {
    ok(res, await appointmentService.updateStatus(ctx(req), req.params.id, req.body.status, req.body.notes));
  }),
  cancel: asyncHandler(async (req: Request, res: Response) => {
    ok(res, await appointmentService.updateStatus(ctx(req), req.params.id, 'CANCELLED' as never));
  }),
};
