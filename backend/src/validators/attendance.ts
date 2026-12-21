import { body, param, query } from 'express-validator';
import { AttendanceStatus } from '../types';

const parseDate = (value: unknown): boolean => {
  if (!value) return false;
  return !Number.isNaN(new Date(String(value)).getTime());
};

export const createSessionValidator = [
  body('courseId').isMongoId().withMessage('Valid course ID is required'),
  body('sessionDate')
    .custom((value) => parseDate(value))
    .withMessage('Valid session date is required'),
  body('sessionNumber').isInt({ min: 1 }).withMessage('Session number must be at least 1'),
  body('topic').optional().trim(),
];

export const markSingleAttendanceValidator = [
  param('sessionId').isMongoId().withMessage('Valid session ID is required'),
  body('studentId').isMongoId().withMessage('Valid student ID is required'),
  body('status')
    .isIn(Object.values(AttendanceStatus))
    .withMessage('Valid attendance status is required'),
  body('remarks').optional().trim(),
];

export const bulkMarkAttendanceValidator = [
  param('sessionId').isMongoId().withMessage('Valid session ID is required'),
  body('records')
    .isArray({ min: 1, max: 500 })
    .withMessage('Records must be an array of 1–500 items'),
  body('records.*.studentId').isMongoId().withMessage('Valid student ID is required'),
  body('records.*.status')
    .optional()
    .isIn(Object.values(AttendanceStatus))
    .withMessage('Valid attendance status is required'),
  body('defaultStatus')
    .optional()
    .isIn(Object.values(AttendanceStatus))
    .withMessage('Valid default status is required'),
];

export const sessionIdValidator = [
  param('sessionId').isMongoId().withMessage('Valid session ID is required'),
];

export const courseIdParamValidator = [
  param('courseId').isMongoId().withMessage('Valid course ID is required'),
];

export const studentIdParamValidator = [
  param('studentId').isMongoId().withMessage('Valid student ID is required'),
];

export const listAttendanceValidator = [
  query('course').optional().isMongoId(),
  query('fromDate').optional().custom((value) => parseDate(value)),
  query('toDate').optional().custom((value) => parseDate(value)),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

export const updateRecordValidator = [
  param('id').isMongoId().withMessage('Valid record ID is required'),
  body('status')
    .isIn(Object.values(AttendanceStatus))
    .withMessage('Valid attendance status is required'),
  body('remarks').optional().trim(),
];
