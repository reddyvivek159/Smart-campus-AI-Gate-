import { body, param, query } from 'express-validator';
import { LeaveStatus, LeaveType } from '../types';

const parseDate = (value: unknown): boolean => {
  if (!value) return false;
  const d = new Date(String(value));
  return !Number.isNaN(d.getTime());
};

const parseBoolean = (value: unknown): boolean => {
  if (value === true || value === 'true' || value === '1') return true;
  if (value === false || value === 'false' || value === '0' || value === '') return true;
  return false;
};

export const createLeaveValidator = [
  body('courseId').isMongoId().withMessage('Valid course is required'),
  body('leaveType')
    .isIn(Object.values(LeaveType))
    .withMessage('Valid leave type is required'),
  body('reason').trim().notEmpty().withMessage('Reason is required'),
  body('fromDate')
    .custom((value) => parseDate(value))
    .withMessage('Valid from date is required'),
  body('toDate')
    .custom((value) => parseDate(value))
    .withMessage('Valid to date is required'),
  body('isEmergency')
    .optional()
    .custom((value) => parseBoolean(value))
    .withMessage('Invalid emergency flag'),
];

export const leaveIdValidator = [
  param('id').isMongoId().withMessage('Valid leave ID is required'),
];

export const leaveIdParamValidator = [
  param('leaveId').isMongoId().withMessage('Valid leave ID is required'),
];

export const rejectLeaveValidator = [
  param('id').isMongoId().withMessage('Valid leave ID is required'),
  body('rejectionReason').optional().trim().notEmpty(),
  body('reason').optional().trim().notEmpty(),
  body().custom((_value, { req }) => {
    if (!req.body.rejectionReason && !req.body.reason) {
      throw new Error('Rejection reason is required');
    }
    return true;
  }),
];

export const listLeaveValidator = [
  query('status').optional().isIn(Object.values(LeaveStatus)),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];
