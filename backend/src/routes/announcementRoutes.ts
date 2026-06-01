import { Router } from 'express';
import {
  getAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcementController';
import { authenticate, authorize } from '../middlewares/auth';
import { upload } from '../middlewares/upload';
import { UserRole } from '../types';

const router = Router();

router.get('/', authenticate, getAnnouncements);
router.get('/:id', authenticate, getAnnouncementById);
router.post(
  '/',
  authenticate,
  authorize(UserRole.PRINCIPAL, UserRole.ADMIN),
  upload.single('attachment'),
  createAnnouncement
);
router.put(
  '/:id',
  authenticate,
  authorize(UserRole.PRINCIPAL, UserRole.ADMIN),
  upload.single('attachment'),
  updateAnnouncement
);
router.delete(
  '/:id',
  authenticate,
  authorize(UserRole.PRINCIPAL, UserRole.ADMIN),
  deleteAnnouncement
);

export default router;
