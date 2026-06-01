import { Router } from 'express';
import {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  getMyCourses,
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

router.get('/', listCourseValidator, validate, getCourses);
router.get('/my-courses', authenticate, getMyCourses);
router.get('/:id', courseIdValidator, validate, getCourseById);
router.post(
  '/',
  authenticate,
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  createCourseValidator,
  validate,
  createCourse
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
