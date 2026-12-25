import { Request, Response } from 'express';
import { authService } from './auth.service';
import { ok, created } from '../../utils/response';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiError } from '../../utils/ApiError';

function meta(req: Request) {
  return { userAgent: req.header('user-agent'), ip: req.ip, requestId: req.requestId };
}

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body, meta(req));
    created(res, result);
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body, meta(req));
    ok(res, result);
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.refresh(req.body.refreshToken, meta(req));
    ok(res, result);
  }),

  forgotPassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.forgotPassword(req.body, meta(req));
    ok(res, result);
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.resetPassword(req.body.token, req.body.password, meta(req));
    ok(res, result);
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    const result = await authService.logout(req.user.sessionId, meta(req));
    ok(res, result);
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    ok(res, {
      id: req.user.id,
      tenantId: req.user.tenantId,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      permissions: req.user.permissions,
      doctorId: req.user.doctorId,
      patientId: req.user.patientId,
    });
  }),
};
