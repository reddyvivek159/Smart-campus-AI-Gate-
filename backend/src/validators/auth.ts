import { body } from 'express-validator';
import { UserRole } from '../types';

const staffRoles = [
  UserRole.FACULTY,
  UserRole.MENTOR,
  UserRole.HOD,
  UserRole.PRINCIPAL,
  UserRole.SECURITY,
] as const;

export const registerStudentValidator = [
  body('fullName').trim().notEmpty().withMessage('Full name is required'),
  body('registerNumber').trim().notEmpty().withMessage('Register number is required'),
  body('departmentId').isMongoId().withMessage('Valid department ID is required'),
  body('programId').isMongoId().withMessage('Valid program ID is required'),
  body('year').isInt({ min: 1, max: 5 }).withMessage('Year must be between 1 and 5'),
  body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8'),
  body('section').trim().notEmpty().withMessage('Section is required'),
  body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }).withMessage('Valid email is required'),
  body('parentEmail').isEmail().normalizeEmail({ gmail_remove_dots: false }).withMessage('Valid parent email is required'),
  body('parentPhone').trim().notEmpty().withMessage('Parent phone is required'),
  body('phone').optional().trim().isLength({ min: 10 }).withMessage('Valid mobile number is required'),
  body('dateOfBirth').optional().isISO8601().withMessage('Valid date of birth is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

export const registerStaffPublicValidator = [
  body('role')
    .isIn(staffRoles)
    .withMessage('Valid staff role is required'),
  body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }).withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('employeeId')
    .if(body('role').not().equals(UserRole.SECURITY))
    .trim()
    .notEmpty()
    .withMessage('Employee ID is required'),
  body('securityId')
    .if(body('role').equals(UserRole.SECURITY))
    .trim()
    .notEmpty()
    .withMessage('Security ID is required'),
  body('departmentId')
    .if(body('role').isIn([UserRole.FACULTY, UserRole.MENTOR, UserRole.HOD]))
    .isMongoId()
    .withMessage('Department is required'),
  body('designation')
    .if(body('role').equals(UserRole.FACULTY))
    .trim()
    .notEmpty()
    .withMessage('Designation is required for faculty'),
];

export const registerStaffValidator = [
  body('role')
    .isIn(Object.values(UserRole))
    .withMessage('Valid role is required'),
  body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }).withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('employeeId').optional().trim().notEmpty(),
  body('name').optional().trim().notEmpty(),
  body('departmentId').optional().isMongoId(),
  body('designation').optional().trim(),
  body('securityId').optional().trim().notEmpty(),
];

export const verifyOtpValidator = [
  body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }).withMessage('Valid email is required'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
  body('type')
    .isIn(['student_email', 'parent_email', 'staff_email', 'password_reset'])
    .withMessage('Valid OTP type is required'),
];

export const resendOtpValidator = [
  body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }).withMessage('Valid email is required'),
  body('type')
    .isIn(['student_email', 'parent_email', 'staff_email', 'password_reset'])
    .withMessage('Valid OTP type is required'),
];

export const loginValidator = [
  body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }).withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  body('role').isIn(Object.values(UserRole)).withMessage('Valid role is required'),
];

export const refreshTokenValidator = [
  body('refreshToken').notEmpty().withMessage('Refresh token is required'),
];

export const forgotPasswordValidator = [
  body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }).withMessage('Valid email is required'),
];

export const resetPasswordValidator = [
  body('email').isEmail().normalizeEmail({ gmail_remove_dots: false }).withMessage('Valid email is required'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
  body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

export const changePasswordValidator = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
];
