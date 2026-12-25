import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';

/**
 * Tenant identification. The tenant is ALWAYS derived from the authenticated
 * user (set by auth middleware), never from a client-supplied field. If the
 * request body/query/params contain a mismatching tenantId, it is rejected.
 */
export function resolveTenant(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    return next(ApiError.unauthorized('Authentication required'));
  }
  const derived = req.user.tenantId;

  const supplied =
    (req.body && req.body.tenantId) ||
    (req.query && (req.query.tenantId as string)) ||
    (req.params && req.params.tenantId);

  if (supplied && supplied !== derived) {
    return next(ApiError.forbidden('Tenant mismatch'));
  }

  req.tenantId = derived;
  next();
}
