import { Router } from 'express';
import {
  getAttendanceAnalytics,
  getLeaveAnalytics,
  getEnrollmentAnalytics,
  getDepartmentAnalytics,
  getOverviewAnalytics,
} from '../controllers/analyticsController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.use(
  authenticate,
  authorize(
    UserRole.ADMIN,
    UserRole.HOD,
    UserRole.PRINCIPAL,
    UserRole.MENTOR,
    UserRole.FACULTY
  )
);

router.get('/dashboard', getOverviewAnalytics);
router.get('/attendance-trends', getAttendanceAnalytics);
router.get('/leave-trends', getLeaveAnalytics);
router.get('/attendance', getAttendanceAnalytics);
router.get('/leave', getLeaveAnalytics);
router.get('/enrollment', getEnrollmentAnalytics);
router.get('/department/:id', getDepartmentAnalytics);

export default router;
