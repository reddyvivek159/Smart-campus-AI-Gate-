import { Router } from 'express';
import {
  getDepartmentAnalytics,
  getFacultyList,
  getAttendanceReport,
  getDepartmentStudents,
} from '../controllers/hodController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate, authorize(UserRole.HOD));

router.get('/analytics', getDepartmentAnalytics);
router.get('/faculty', getFacultyList);
router.get('/attendance-report', getAttendanceReport);
router.get('/students', getDepartmentStudents);

export default router;
