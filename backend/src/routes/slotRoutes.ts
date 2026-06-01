import { Router } from 'express';
import {
  getSlots,
  getSlotById,
  createSlot,
  updateSlot,
  deleteSlot,
  registerForSlot,
  getMyRegistrations,
  getFacultyRegistrations,
  reviewRegistration,
} from '../controllers/slotController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.get('/', authenticate, getSlots);
router.get('/my-registrations', authenticate, authorize(UserRole.STUDENT), getMyRegistrations);
router.get(
  '/registrations',
  authenticate,
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  getFacultyRegistrations
);
router.patch(
  '/registrations/:id',
  authenticate,
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  reviewRegistration
);
router.get('/:id', authenticate, getSlotById);
router.post('/', authenticate, authorize(UserRole.FACULTY, UserRole.ADMIN), createSlot);
router.put('/:id', authenticate, authorize(UserRole.FACULTY, UserRole.ADMIN), updateSlot);
router.delete('/:id', authenticate, authorize(UserRole.FACULTY, UserRole.ADMIN), deleteSlot);
router.post('/:id/register', authenticate, authorize(UserRole.STUDENT), registerForSlot);

export default router;
