import { Router } from 'express';
import {
  registerStudent,
  registerStaff,
  registerStaffPublic,
  verifyEmailOTP,
  resendOTP,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
  getDepartmentsPrograms,
} from '../controllers/authController';
import { authenticate, authorize } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { uploadImage } from '../middlewares/upload';
import {
  registerStudentValidator,
  registerStaffPublicValidator,
  registerStaffValidator,
  verifyOtpValidator,
  resendOtpValidator,
  loginValidator,
  refreshTokenValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  changePasswordValidator,
} from '../validators/auth';
import { UserRole } from '../types';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication and registration
 */
router.get('/departments-programs', getDepartmentsPrograms);
router.post('/register/student', uploadImage.single('profilePhoto'), registerStudentValidator, validate, registerStudent);
router.post('/register/staff', registerStaffPublicValidator, validate, registerStaffPublic);
router.post(
  '/register/staff/admin',
  authenticate,
  authorize(UserRole.ADMIN),
  registerStaffValidator,
  validate,
  registerStaff
);
router.post('/verify-otp', verifyOtpValidator, validate, verifyEmailOTP);
router.post('/resend-otp', resendOtpValidator, validate, resendOTP);
router.post('/login', loginValidator, validate, login);
router.post('/refresh-token', refreshTokenValidator, validate, refreshToken);
router.post('/logout', authenticate, logout);
router.post('/forgot-password', forgotPasswordValidator, validate, forgotPassword);
router.post('/reset-password', resetPasswordValidator, validate, resetPassword);
router.post('/change-password', authenticate, changePasswordValidator, validate, changePassword);
router.get('/me', authenticate, getMe);

export default router;
