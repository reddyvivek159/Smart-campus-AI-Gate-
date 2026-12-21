import { Router } from 'express';
import {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  getMyCourses,
  registerForCourse,
  getCourseRegistrations,
  reviewCourseRegistration,
  getMyCourseRegistrations,
} from '../controllers/courseController';
import { authenticate, authorize } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
  createCourseValidator,
  updateCourseValidator,
  courseIdValidator,
  listCourseValidator,
} from '../validators/course';
import { UserRole } from '../types';

const router = Router();

// Public-ish (requires auth)
router.get('/', listCourseValidator, validate, getCourses);
router.get('/my-courses', authenticate, getMyCourses);
router.get('/my-registrations', authenticate, authorize(UserRole.STUDENT), getMyCourseRegistrations);
router.get(
  '/registrations',
  authenticate,
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  getCourseRegistrations
);

router.get('/:id', courseIdValidator, validate, getCourseById);

router.post(
  '/',
  authenticate,
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  createCourseValidator,
  validate,
  createCourse
);

// Student registers for a course directly
router.post(
  '/:id/register',
  authenticate,
  authorize(UserRole.STUDENT),
  registerForCourse
);

// Faculty reviews a registration
router.patch(
  '/registrations/:regId/review',
  authenticate,
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  reviewCourseRegistration
);

router.put(
  '/:id',
  authenticate,
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  updateCourseValidator,
  validate,
  updateCourse
);
router.delete(
  '/:id',
  authenticate,
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  courseIdValidator,
  validate,
  deleteCourse
);

export default router;
