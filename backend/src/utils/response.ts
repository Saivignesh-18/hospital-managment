import { Response } from 'express';

export function ok<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({
    success: true,
    data,
    requestId: res.locals.requestId,
  });
}

export function paginated<T>(
  res: Response,
  items: T[],
  meta: { page: number; pageSize: number; total: number },
) {
  return res.status(200).json({
    success: true,
    data: items,
    pagination: {
      ...meta,
      totalPages: Math.max(1, Math.ceil(meta.total / meta.pageSize)),
    },
    requestId: res.locals.requestId,
  });
}

export function created<T>(res: Response, data: T) {
  return ok(res, data, 201);
}
