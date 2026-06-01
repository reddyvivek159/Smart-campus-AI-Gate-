import { body, param, query } from 'express-validator';

export const createCourseValidator = [
  body('courseCode').trim().notEmpty().withMessage('Course code is required'),
  body('courseName').trim().notEmpty().withMessage('Course name is required'),
  body('credits').isInt({ min: 1 }).withMessage('Credits must be at least 1'),
  body('departmentId').isMongoId().withMessage('Valid department ID is required'),
  body('programId').isMongoId().withMessage('Valid program ID is required'),
  body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8'),
  body('year').isInt({ min: 1, max: 5 }).withMessage('Year must be between 1 and 5'),
  body('section').trim().notEmpty().withMessage('Section is required'),
  body('description').optional().trim(),
  body('facultyId').optional().isMongoId(),
];

export const updateCourseValidator = [
  param('id').isMongoId().withMessage('Valid course ID is required'),
  body('courseCode').optional().trim().notEmpty(),
  body('courseName').optional().trim().notEmpty(),
  body('credits').optional().isInt({ min: 1 }),
  body('department').optional().isMongoId(),
  body('program').optional().isMongoId(),
  body('semester').optional().isInt({ min: 1, max: 8 }),
  body('year').optional().isInt({ min: 1, max: 5 }),
  body('section').optional().trim().notEmpty(),
  body('description').optional().trim(),
  body('isActive').optional().isBoolean(),
];

export const courseIdValidator = [
  param('id').isMongoId().withMessage('Valid course ID is required'),
];

export const listCourseValidator = [
  query('department').optional().isMongoId(),
  query('program').optional().isMongoId(),
  query('year').optional().isInt({ min: 1, max: 5 }),
  query('semester').optional().isInt({ min: 1, max: 8 }),
  query('section').optional().trim(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];
