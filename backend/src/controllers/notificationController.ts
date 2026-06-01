import { Request, Response } from 'express';
import { Notification } from '../models';

export const getNotifications = async (req: Request, res: Response): Promise<void> => {
  try {
    const notifications = await Notification.find({ userId: req.user!.userId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, notifications });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
  }
};

export const markAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { isRead: true }
    );
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const markAllAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    await Notification.updateMany({ userId: req.user!.userId }, { isRead: true });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const deleteNotification = async (req: Request, res: Response): Promise<void> => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user!.userId });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};
