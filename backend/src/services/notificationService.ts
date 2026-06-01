import { Server as SocketServer } from 'socket.io';
import { Notification } from '../models';
import type { INotification } from '../models/Notification';
import { NotificationCategory } from '../types';

const userRoom = (userId: string): string => `user:${userId}`;

let io: SocketServer | null = null;

export const initNotificationSocket = (socketServer: SocketServer): void => {
  io = socketServer;
};

/** @deprecated use initNotificationSocket */
export const initSocket = initNotificationSocket;

export const createNotification = async (data: {
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  link?: string;
  metadata?: Record<string, unknown>;
}): Promise<INotification> => {
  const notification = await Notification.create(data);

  if (io) {
    io.to(userRoom(data.userId)).emit('notification', {
      _id: notification._id,
      title: notification.title,
      message: notification.message,
      category: notification.category,
      link: notification.link,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    });
  }

  return notification;
};

export const emitToUser = (userId: string, event: string, data: unknown): void => {
  if (io) {
    io.to(userRoom(userId)).emit(event, data);
  }
};

export const emitToRole = (role: string, event: string, data: unknown): void => {
  if (io) {
    io.to(`role:${role}`).emit(event, data);
  }
};

export const broadcastAnnouncement = (announcement: unknown): void => {
  if (io) {
    io.emit('announcement', announcement);
  }
};
