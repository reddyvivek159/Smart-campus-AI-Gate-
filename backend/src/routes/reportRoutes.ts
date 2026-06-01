import { Router } from 'express';
import {
  getAttendanceReport,
  getLeaveReport,
  getStudentReport,
  getFacultyReport,
  getSecurityReport,
  exportReport,
} from '../controllers/reportController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.use(
  authenticate,
  authorize(UserRole.ADMIN, UserRole.HOD, UserRole.PRINCIPAL, UserRole.MENTOR, UserRole.FACULTY)
);

router.get('/attendance', getAttendanceReport);
router.get('/leave', getLeaveReport);
router.get('/student/:id', getStudentReport);
router.get('/faculty/:id', getFacultyReport);
router.get('/security', getSecurityReport);
router.post('/export', exportReport);

export default router;
