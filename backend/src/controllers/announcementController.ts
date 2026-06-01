import { Request, Response } from 'express';
import { Announcement } from '../models';
import { AnnouncementAudience } from '../types';
import { uploadToCloudinary } from '../services/cloudinaryService';
import { broadcastAnnouncement } from '../services/notificationService';

const audienceForRole = (role: string): AnnouncementAudience[] => {
  const map: Record<string, AnnouncementAudience> = {
    student: AnnouncementAudience.STUDENTS,
    faculty: AnnouncementAudience.FACULTY,
    mentor: AnnouncementAudience.MENTORS,
    hod: AnnouncementAudience.HODS,
    security: AnnouncementAudience.SECURITY,
    admin: AnnouncementAudience.ADMIN,
  };
  return [AnnouncementAudience.EVERYONE, map[role] || AnnouncementAudience.EVERYONE];
};

export const getAnnouncements = async (req: Request, res: Response): Promise<void> => {
  try {
    const audiences = audienceForRole(req.user?.role || '');
    const announcements = await Announcement.find({
      isActive: true,
      audience: { $in: audiences },
    }).sort({ createdAt: -1 });
    res.json({ success: true, announcements });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getAnnouncementById = async (req: Request, res: Response): Promise<void> => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    res.json({ success: true, announcement });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const createAnnouncement = async (req: Request, res: Response): Promise<void> => {
  try {
    let imageUrl: string | undefined;
    let pdfUrl: string | undefined;
    let type = req.body.type || 'text';

    if (req.file) {
      const up = await uploadToCloudinary(req.file, 'announcements');
      if (req.file.mimetype.includes('pdf')) {
        pdfUrl = up.url;
        type = 'pdf';
      } else {
        imageUrl = up.url;
        type = 'image';
      }
    }

    const announcement = await Announcement.create({
      title: req.body.title,
      content: req.body.content,
      type,
      imageUrl,
      pdfUrl,
      audience: req.body.audience || AnnouncementAudience.EVERYONE,
      createdBy: req.user!.userId,
    });

    broadcastAnnouncement({
      title: announcement.title,
      content: announcement.content,
      audience: announcement.audience,
    });

    res.status(201).json({ success: true, announcement });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const updateAnnouncement = async (req: Request, res: Response): Promise<void> => {
  try {
    const announcement = await Announcement.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, announcement });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const deleteAnnouncement = async (req: Request, res: Response): Promise<void> => {
  try {
    await Announcement.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};
