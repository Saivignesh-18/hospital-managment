import { io, Socket } from 'socket.io-client';
import { tokenStore } from './api';

let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (socket?.connected) return socket;
  const url = import.meta.env.VITE_SOCKET_URL || undefined; // same origin via proxy
  socket = io(url, {
    auth: { token: tokenStore.access },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
