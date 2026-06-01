import { Router } from 'express';
import {
  submitLeave,
  getLeaves,
  getLeaveById,
  getMyLeaves,
  facultyApproveLeave,
  mentorApproveLeave,
  principalApproveLeave,
  rejectLeave,
} from '../controllers/leaveController';
import { authenticate, authorize } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { upload } from '../middlewares/upload';
import {
  createLeaveValidator,
  leaveIdValidator,
  rejectLeaveValidator,
  listLeaveValidator,
} from '../validators/leave';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate);

router.get('/my-leaves', authorize(UserRole.STUDENT), getMyLeaves);
router.post(
  '/',
  authorize(UserRole.STUDENT),
  upload.single('document'),
  createLeaveValidator,
  validate,
  submitLeave
);
router.get('/', listLeaveValidator, validate, getLeaves);
router.get('/:id', leaveIdValidator, validate, getLeaveById);
router.patch(
  '/:id/faculty-approve',
  authorize(UserRole.FACULTY),
  leaveIdValidator,
  validate,
  facultyApproveLeave
);
router.patch(
  '/:id/mentor-approve',
  authorize(UserRole.MENTOR),
  leaveIdValidator,
  validate,
  mentorApproveLeave
);
router.patch(
  '/:id/principal-approve',
  authorize(UserRole.PRINCIPAL),
  leaveIdValidator,
  validate,
  principalApproveLeave
);
router.patch(
  '/:id/reject',
  authorize(UserRole.FACULTY, UserRole.MENTOR, UserRole.PRINCIPAL),
  rejectLeaveValidator,
  validate,
  rejectLeave
);

export default router;
