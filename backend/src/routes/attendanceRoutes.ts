import { Router } from 'express';
import {
  createSession,
  getSessionsByCourse,
  getSessionRecords,
  markAttendance,
  bulkMarkAttendance,
  getMyAttendance,
  getStudentAttendance,
  getCourseAttendanceSummary,
  updateAttendanceRecord,
  getTodayActivity,
} from '../controllers/attendanceController';
import { authenticate, authorize } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
  createSessionValidator,
  markSingleAttendanceValidator,
  bulkMarkAttendanceValidator,
  courseIdParamValidator,
  studentIdParamValidator,
  sessionIdValidator,
  listAttendanceValidator,
  updateRecordValidator,
} from '../validators/attendance';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate);

router.get('/my', authorize(UserRole.STUDENT), getMyAttendance);

router.get(
  '/today-activity',
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  getTodayActivity
);

router.post(
  '/sessions',
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  createSessionValidator,
  validate,
  createSession
);
router.get(
  '/sessions/course/:courseId',
  courseIdParamValidator,
  validate,
  getSessionsByCourse
);
router.get(
  '/sessions/:sessionId/records',
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  sessionIdValidator,
  validate,
  getSessionRecords
);
router.post(
  '/sessions/:sessionId/mark',
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  markSingleAttendanceValidator,
  validate,
  markAttendance
);
router.post(
  '/sessions/:sessionId/bulk',
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  bulkMarkAttendanceValidator,
  validate,
  bulkMarkAttendance
);
router.get(
  '/student/:studentId',
  studentIdParamValidator,
  listAttendanceValidator,
  validate,
  getStudentAttendance
);
router.get(
  '/course/:courseId/summary',
  courseIdParamValidator,
  validate,
  getCourseAttendanceSummary
);
router.patch(
  '/records/:id',
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  updateRecordValidator,
  validate,
  updateAttendanceRecord
);

export default router;
