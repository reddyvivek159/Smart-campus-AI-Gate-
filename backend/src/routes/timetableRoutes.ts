import { Router } from 'express';
import {
  getTimetable,
  getTodayClasses,
  getCourseTimetable,
  createTimetable,
  updateTimetable,
  deleteTimetable,
} from '../controllers/timetableController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate);

router.get('/', getTimetable);
router.get('/today', getTodayClasses);
router.get('/course/:courseId', getCourseTimetable);
router.post('/', authorize(UserRole.FACULTY, UserRole.ADMIN), createTimetable);
router.put('/:id', authorize(UserRole.FACULTY, UserRole.ADMIN), updateTimetable);
router.delete('/:id', authorize(UserRole.FACULTY, UserRole.ADMIN), deleteTimetable);

export default router;
