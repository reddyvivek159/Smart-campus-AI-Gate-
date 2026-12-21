import { Router } from 'express';
import {
  getQRPass,
  getMyPasses,
  generatePass,
  verifyQRPass,
  downloadQRPassPDF,
} from '../controllers/qrController';
import { authenticate, authorize } from '../middlewares/auth';
import { leaveIdParamValidator } from '../validators/leave';
import { validate } from '../middlewares/validate';
import { UserRole } from '../types';

const router = Router();

router.get(
  '/my-passes',
  authenticate,
  authorize(UserRole.STUDENT),
  getMyPasses
);
router.post(
  '/generate/:leaveId',
  authenticate,
  authorize(UserRole.STUDENT, UserRole.ADMIN),
  leaveIdParamValidator,
  validate,
  generatePass
);
router.post(
  '/verify',
  authenticate,
  authorize(UserRole.SECURITY, UserRole.ADMIN),
  verifyQRPass
);
// Single canonical route — /qr/leave/:leaveId
router.get(
  '/leave/:leaveId',
  authenticate,
  authorize(UserRole.STUDENT, UserRole.ADMIN),
  leaveIdParamValidator,
  validate,
  getQRPass
);
// PDF download route — must be declared BEFORE /:leaveId to avoid shadowing
router.get(
  '/:leaveId/pdf',
  authenticate,
  authorize(UserRole.STUDENT, UserRole.ADMIN),
  leaveIdParamValidator,
  validate,
  downloadQRPassPDF
);
// Fallback alias — kept for backward compat but declared AFTER pdf route
router.get(
  '/:leaveId',
  authenticate,
  authorize(UserRole.STUDENT, UserRole.ADMIN),
  leaveIdParamValidator,
  validate,
  getQRPass
);

export default router;
