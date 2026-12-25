import { Request, Response, NextFunction } from 'express';
import { v4 as uuid } from 'uuid';

export function requestId(req: Request, res: Response, next: NextFunction) {
  const incoming = req.header('X-Request-ID');
  const id = incoming && incoming.length <= 100 ? incoming : uuid();
  req.requestId = id;
  res.locals.requestId = id;
  res.setHeader('X-Request-ID', id);
  next();
}
