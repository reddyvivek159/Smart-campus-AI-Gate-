import { Router } from 'express';
import {
  getAssignedStudents,
  getStudentAttendance,
  getLeaveRequests,
  generateMentorReport,
} from '../controllers/mentorController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate, authorize(UserRole.MENTOR));

router.get('/students', getAssignedStudents);
router.get('/students/:id/attendance', getStudentAttendance);
router.get('/leave-requests', getLeaveRequests);
router.get('/reports', generateMentorReport);

export default router;
