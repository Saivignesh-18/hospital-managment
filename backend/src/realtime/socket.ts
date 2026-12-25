import { Server as HttpServer } from 'http';
import { Server as IOServer, Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt';
import { env } from '../config/env';
import { logger } from '../utils/logger';

let io: IOServer | null = null;

/** Room helpers keep broadcasts scoped so no tenant sees another's data. */
export const rooms = {
  tenant: (tenantId: string) => `tenant:${tenantId}`,
  user: (userId: string) => `user:${userId}`,
  department: (tenantId: string, deptId: string) => `tenant:${tenantId}:dept:${deptId}`,
  appointment: (tenantId: string, apptId: string) => `tenant:${tenantId}:appt:${apptId}`,
};

export function initSocket(server: HttpServer) {
  io = new IOServer(server, {
    cors: { origin: env.corsOrigin, credentials: true },
  });

  // Authenticate every socket via JWT and auto-join tenant + user rooms.
  io.use((socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string) ||
        (socket.handshake.headers.authorization?.replace('Bearer ', '') ?? '');
      if (!token) return next(new Error('unauthorized'));
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      socket.data.tenantId = payload.tenantId;
      socket.data.role = payload.role;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const { tenantId, userId } = socket.data;
    socket.join(rooms.tenant(tenantId));
    socket.join(rooms.user(userId));
    logger.debug('socket connected', { userId, tenantId });

    socket.on('appointment:subscribe', (apptId: string) => {
      socket.join(rooms.appointment(tenantId, apptId));
    });

    socket.on('disconnect', () => logger.debug('socket disconnected', { userId }));
  });

  logger.info('Socket.IO initialised');
  return io;
}

export function getIO(): IOServer {
  if (!io) throw new Error('Socket.IO not initialised');
  return io;
}

/** Emit an event to every connected client of a tenant. */
export function emitToTenant(tenantId: string, event: string, payload: unknown) {
  if (!io) return;
  io.to(rooms.tenant(tenantId)).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  if (!io) return;
  io.to(rooms.user(userId)).emit(event, payload);
}
