import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/jwt';
import { User } from '../models';
import { UserStatus } from '../types';
import { config } from '../config';
import { initNotificationSocket } from '../services/notificationService';
import { setSocketServer } from '../services/socketRef';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

export const initSocket = (httpServer: HttpServer): Server => {
  const io = new Server(httpServer, {
    cors: {
      origin: true,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        next(new Error('Authentication required'));
        return;
      }

      const decoded = verifyAccessToken(token as string);
      const user = await User.findById(decoded.userId);

      if (!user || user.status !== UserStatus.ACTIVE) {
        next(new Error('Account inactive or not found'));
        return;
      }

      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    if (socket.userId) {
      socket.join(getUserRoom(socket.userId));
    }
    if (socket.userRole) {
      socket.join(getRoleRoom(socket.userRole));
    }

    socket.on('disconnect', () => {
      // Connection cleanup handled automatically by Socket.io
    });
  });

  initNotificationSocket(io);
  setSocketServer(io);
  return io;
};

export const getUserRoom = (userId: string): string => `user:${userId}`;
export const getRoleRoom = (role: string): string => `role:${role}`;
