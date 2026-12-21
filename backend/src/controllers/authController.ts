import { Request, Response } from 'express';
import {
  User, Student, Faculty, Mentor, HOD, Principal, Security, Admin,
  OtpVerification, Department, Program,
} from '../models';
import { hashPassword, comparePassword, validatePasswordStrength, generateOTP } from '../utils/password';
import {
  generateAccessToken, generateRefreshToken, verifyRefreshToken, createTokenPayload,
} from '../utils/jwt';
import { validateEmailDomain } from '../utils/helpers';
import { sendOTPEmail } from '../services/emailService';
import { uploadToCloudinary } from '../services/cloudinaryService';
import { logAudit } from '../middlewares/auditLog';
import { UserRole, UserStatus } from '../types';
import type { EmailResult } from '../services/emailService';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 30 * 60 * 1000;

const buildOtpResponse = (emailResult: EmailResult, baseMessage: string) => {
  const payload: Record<string, unknown> = {
    success: true,
    emailSent: emailResult.sent,
    message: emailResult.sent
      ? baseMessage
      : `${baseMessage} Email delivery failed — ${emailResult.error || 'unknown error'}.`,
  };

  if (!emailResult.sent) {
    payload.emailError = emailResult.error;
  }

  return payload;
};

export const registerStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      fullName, registerNumber, departmentId, programId, year, semester, section,
      email, parentEmail, parentPhone, phone, dateOfBirth, password,
    } = req.body;

    if (!validateEmailDomain(email, UserRole.STUDENT)) {
      res.status(400).json({ success: false, message: 'Email must be from saveetha.com or saveetha.ac.in' });
      return;
    }

    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.valid) {
      res.status(400).json({ success: false, message: pwdCheck.message });
      return;
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(400).json({ success: false, message: 'Email already registered' });
      return;
    }

    const existingStudent = await Student.findOne({ registerNumber: registerNumber.toUpperCase() });
    if (existingStudent) {
      res.status(400).json({ success: false, message: 'Register number already exists' });
      return;
    }

    let profilePhoto: string | undefined;
    if (req.file) {
      const upload = await uploadToCloudinary(req.file, 'profiles');
      profilePhoto = upload.url;
    }

    const hashedPassword = await hashPassword(password);
    const user = await User.create({
      email: email.toLowerCase(),
      password: hashedPassword,
      role: UserRole.STUDENT,
      status: UserStatus.PENDING,
    });

    await Student.create({
      userId: user._id,
      fullName,
      registerNumber: registerNumber.toUpperCase(),
      department: departmentId,
      program: programId,
      year,
      semester,
      section,
      parentEmail: parentEmail.toLowerCase(),
      parentPhone,
      ...(phone ? { phone: String(phone).trim() } : {}),
      ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
      profilePhoto,
    });

    const otp = generateOTP();
    await OtpVerification.create({
      email: email.toLowerCase(),
      otp,
      type: 'student_email',
      userId: user._id,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const emailResult = await sendOTPEmail(email, otp, 'student_email');

    res.status(201).json({
      ...buildOtpResponse(emailResult, 'Registration successful. Please verify your email with OTP.'),
      userId: user._id,
    });
  } catch (error) {
    console.error('Student registration error:', error);
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

export const registerStaffPublic = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, email, password, employeeId, name, departmentId, designation, securityId } = req.body;

    if (role === UserRole.ADMIN) {
      res.status(403).json({ success: false, message: 'Admin accounts cannot be self-registered' });
      return;
    }

    const needsSaveethaDomain = [UserRole.FACULTY, UserRole.MENTOR, UserRole.HOD].includes(role);
    if (needsSaveethaDomain && !validateEmailDomain(email, role)) {
      res.status(400).json({ success: false, message: 'Email must be from saveetha.com or saveetha.ac.in' });
      return;
    }

    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.valid) {
      res.status(400).json({ success: false, message: pwdCheck.message });
      return;
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(400).json({ success: false, message: 'Email already registered' });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const user = await User.create({
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      status: UserStatus.PENDING,
      isEmailVerified: false,
    });

    switch (role) {
      case UserRole.FACULTY:
        await Faculty.create({
          userId: user._id,
          employeeId: employeeId.toUpperCase(),
          name,
          department: departmentId,
          designation,
        });
        break;
      case UserRole.MENTOR:
        await Mentor.create({
          userId: user._id,
          employeeId: employeeId.toUpperCase(),
          name,
          department: departmentId,
        });
        break;
      case UserRole.HOD:
        await HOD.create({
          userId: user._id,
          employeeId: employeeId.toUpperCase(),
          name,
          department: departmentId,
        });
        break;
      case UserRole.PRINCIPAL:
        await Principal.create({
          userId: user._id,
          employeeId: employeeId.toUpperCase(),
          name,
        });
        break;
      case UserRole.SECURITY:
        await Security.create({
          userId: user._id,
          securityId: securityId.toUpperCase(),
          name: name || securityId,
        });
        break;
      default:
        await User.findByIdAndDelete(user._id);
        res.status(400).json({ success: false, message: 'Invalid role' });
        return;
    }

    const otp = generateOTP();
    await OtpVerification.create({
      email: email.toLowerCase(),
      otp,
      type: 'staff_email',
      userId: user._id,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const emailResult = await sendOTPEmail(email, otp, 'staff_email');

    res.status(201).json({
      ...buildOtpResponse(
        emailResult,
        'Registration submitted. Verify your email with OTP. Admin must activate your account before login.'
      ),
      userId: user._id,
      role,
      verifyType: 'staff_email',
    });
  } catch (error) {
    console.error('Staff public registration error:', error);
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

export const registerStaff = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, email, password, employeeId, name, departmentId, designation, securityId } = req.body;

    if ([UserRole.FACULTY].includes(role) && !validateEmailDomain(email, role)) {
      res.status(400).json({ success: false, message: 'Email must be from saveetha.com or saveetha.ac.in' });
      return;
    }

    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.valid) {
      res.status(400).json({ success: false, message: pwdCheck.message });
      return;
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(400).json({ success: false, message: 'Email already registered' });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const user = await User.create({
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      status: UserStatus.ACTIVE,
      isEmailVerified: true,
    });

    switch (role) {
      case UserRole.FACULTY:
        await Faculty.create({ userId: user._id, employeeId, name, department: departmentId, designation });
        break;
      case UserRole.MENTOR:
        await Mentor.create({ userId: user._id, employeeId, name, department: departmentId });
        break;
      case UserRole.HOD:
        await HOD.create({ userId: user._id, employeeId, name, department: departmentId });
        break;
      case UserRole.PRINCIPAL:
        await Principal.create({ userId: user._id, employeeId, name });
        break;
      case UserRole.SECURITY:
        await Security.create({ userId: user._id, securityId, name: name || securityId });
        break;
      case UserRole.ADMIN:
        if (!req.user || req.user.role !== UserRole.ADMIN) {
          await User.findByIdAndDelete(user._id);
          res.status(403).json({ success: false, message: 'Only admins can create admin accounts' });
          return;
        }
        await Admin.create({ userId: user._id, employeeId, name });
        break;
      default:
        await User.findByIdAndDelete(user._id);
        res.status(400).json({ success: false, message: 'Invalid role' });
        return;
    }

    await logAudit(req, `${role} registered`, 'user', user._id.toString());

    res.status(201).json({ success: true, message: 'Registration successful', userId: user._id });
  } catch (error) {
    console.error('Staff registration error:', error);
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

export const verifyEmailOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp, type } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const otpQuery: Record<string, unknown> = {
      otp,
      type,
      isUsed: false,
      expiresAt: { $gt: new Date() },
      userId: user._id,
    };

    if (type === 'student_email' || type === 'staff_email') {
      otpQuery.email = email.toLowerCase();
    }

    const otpRecord = await OtpVerification.findOne(otpQuery);

    if (!otpRecord) {
      res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
      return;
    }

    otpRecord.isUsed = true;
    await otpRecord.save();

    if (type === 'student_email') {
      user.isEmailVerified = true;
      await user.save();

      const student = await Student.findOne({ userId: user._id });
      if (student) {
        const parentOtp = generateOTP();
        await OtpVerification.create({
          email: student.parentEmail,
          otp: parentOtp,
          type: 'parent_email',
          userId: user._id,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        });
        const parentEmailResult = await sendOTPEmail(student.parentEmail, parentOtp, 'parent_email');
        res.json({
          ...buildOtpResponse(parentEmailResult, 'Email verified. OTP sent to parent email.'),
          parentEmail: student.parentEmail,
        });
        return;
      }

      res.json({ success: true, message: 'Email verified.' });
    } else if (type === 'parent_email') {
      user.isParentEmailVerified = true;
      user.status = UserStatus.PENDING;
      await user.save();
      res.json({
        success: true,
        message: 'Parent email verified. Your account is pending admin approval before you can login.',
      });
    } else if (type === 'staff_email') {
      user.isEmailVerified = true;
      user.status = UserStatus.PENDING;
      await user.save();
      res.json({
        success: true,
        message: 'Email verified. Your account is pending admin approval before you can login.',
      });
    } else {
      res.json({ success: true, message: 'OTP verified' });
    }
  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ success: false, message: 'Verification failed' });
  }
};

export const resendOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, type } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    let targetEmail = email.toLowerCase();
    if (type === 'parent_email') {
      const student = await Student.findOne({ userId: user._id });
      if (!student) {
        res.status(404).json({ success: false, message: 'Student profile not found' });
        return;
      }
      targetEmail = student.parentEmail;
    }

    const otp = generateOTP();
    await OtpVerification.create({
      email: targetEmail,
      otp,
      type,
      userId: user._id,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const emailResult = await sendOTPEmail(targetEmail, otp, type);
    res.json(buildOtpResponse(emailResult, 'OTP sent successfully'));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, role } = req.body;

    const user = await User.findOne({ email: email.toLowerCase(), role }).select('+password +refreshToken');
    if (!user) {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
      return;
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      // If the account is active, admin may have reactivated it — clear the lock
      if (user.status === UserStatus.ACTIVE) {
        user.lockUntil = undefined;
        user.loginAttempts = 0;
        await user.save();
      } else {
        res.status(423).json({ success: false, message: 'Account locked. Try again later.' });
        return;
      }
    }

    if (user.status === UserStatus.PENDING) {
      res.status(401).json({
        success: false,
        message: 'Account pending admin approval. Please wait until an administrator activates your account.',
      });
      return;
    }

    if (user.status === UserStatus.INACTIVE || user.status === UserStatus.SUSPENDED) {
      res.status(401).json({
        success: false,
        message: 'Account is deactivated. Contact the administrator.',
      });
      return;
    }

    if (user.status !== UserStatus.ACTIVE) {
      res.status(401).json({ success: false, message: 'Account is not active. Please contact support.' });
      return;
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      user.loginAttempts += 1;
      if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_TIME);
        user.loginAttempts = 0;
      }
      await user.save();
      res.status(401).json({ success: false, message: 'Invalid credentials' });
      return;
    }

    user.loginAttempts = 0;
    user.lockUntil = undefined;
    user.lastLogin = new Date();

    const payload = createTokenPayload(user._id.toString(), user.role, user.email);
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);
    user.refreshToken = refreshToken;
    await user.save();

    await logAudit(req, 'User logged in', 'user', user._id.toString());

    let profile = null;
    switch (user.role) {
      case UserRole.STUDENT:
        profile = await Student.findOne({ userId: user._id }).populate('department program');
        break;
      case UserRole.FACULTY:
        profile = await Faculty.findOne({ userId: user._id }).populate('department');
        break;
      case UserRole.MENTOR:
        profile = await Mentor.findOne({ userId: user._id }).populate('department');
        break;
      case UserRole.HOD:
        profile = await HOD.findOne({ userId: user._id }).populate('department');
        break;
      case UserRole.PRINCIPAL:
        profile = await Principal.findOne({ userId: user._id });
        break;
      case UserRole.SECURITY:
        profile = await Security.findOne({ userId: user._id });
        break;
      case UserRole.ADMIN:
        profile = await Admin.findOne({ userId: user._id });
        break;
    }

    res.json({
      success: true,
      accessToken,
      refreshToken,
      user: { id: user._id, email: user.email, role: user.role, profile },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
};

export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) {
      res.status(400).json({ success: false, message: 'Refresh token required' });
      return;
    }

    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.userId).select('+refreshToken');
    if (!user || user.refreshToken !== token) {
      res.status(401).json({ success: false, message: 'Invalid refresh token' });
      return;
    }

    const payload = createTokenPayload(user._id.toString(), user.role, user.email);
    const accessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);
    user.refreshToken = newRefreshToken;
    await user.save();

    res.json({ success: true, accessToken, refreshToken: newRefreshToken });
  } catch {
    res.status(401).json({ success: false, message: 'Invalid refresh token' });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user.userId, { $unset: { refreshToken: '' } });
      await logAudit(req, 'User logged out', 'user', req.user.userId);
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch {
    res.status(500).json({ success: false, message: 'Logout failed' });
  }
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res.json({ success: true, message: 'If email exists, OTP has been sent' });
      return;
    }

    const otp = generateOTP();
    await OtpVerification.create({
      email: email.toLowerCase(),
      otp,
      type: 'password_reset',
      userId: user._id,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    await sendOTPEmail(email, otp, 'password_reset');
    res.json({ success: true, message: 'If email exists, OTP has been sent' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to process request' });
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp, newPassword } = req.body;

    const pwdCheck = validatePasswordStrength(newPassword);
    if (!pwdCheck.valid) {
      res.status(400).json({ success: false, message: pwdCheck.message });
      return;
    }

    const otpRecord = await OtpVerification.findOne({
      email: email.toLowerCase(),
      otp,
      type: 'password_reset',
      isUsed: false,
      expiresAt: { $gt: new Date() },
    });

    if (!otpRecord) {
      res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
      return;
    }

    otpRecord.isUsed = true;
    await otpRecord.save();

    const hashedPassword = await hashPassword(newPassword);
    await User.findByIdAndUpdate(otpRecord.userId, { password: hashedPassword, $unset: { refreshToken: '' } });

    res.json({ success: true, message: 'Password reset successful' });
  } catch {
    res.status(500).json({ success: false, message: 'Password reset failed' });
  }
};

export const changePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user!.userId).select('+password');
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const isMatch = await comparePassword(currentPassword, user.password);
    if (!isMatch) {
      res.status(400).json({ success: false, message: 'Current password is incorrect' });
      return;
    }

    const pwdCheck = validatePasswordStrength(newPassword);
    if (!pwdCheck.valid) {
      res.status(400).json({ success: false, message: pwdCheck.message });
      return;
    }

    user.password = await hashPassword(newPassword);
    user.refreshToken = undefined;
    await user.save();

    await logAudit(req, 'Password changed', 'user', user._id.toString());
    res.json({ success: true, message: 'Password changed successfully' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to change password' });
  }
};

export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    let profile = null;
    switch (user.role) {
      case UserRole.STUDENT:
        profile = await Student.findOne({ userId: user._id }).populate('department program mentorId');
        break;
      case UserRole.FACULTY:
        profile = await Faculty.findOne({ userId: user._id }).populate('department');
        break;
      case UserRole.MENTOR:
        profile = await Mentor.findOne({ userId: user._id }).populate('department assignedStudents');
        break;
      case UserRole.HOD:
        profile = await HOD.findOne({ userId: user._id }).populate('department');
        break;
      case UserRole.PRINCIPAL:
        profile = await Principal.findOne({ userId: user._id });
        break;
      case UserRole.SECURITY:
        profile = await Security.findOne({ userId: user._id });
        break;
      case UserRole.ADMIN:
        profile = await Admin.findOne({ userId: user._id });
        break;
    }

    res.json({
      success: true,
      user: { id: user._id, email: user.email, role: user.role, status: user.status, profile },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch profile' });
  }
};

export const getDepartmentsPrograms = async (_req: Request, res: Response): Promise<void> => {
  const departments = await Department.find({ isActive: true });
  const programs = await Program.find({ isActive: true });
  res.json({ success: true, departments, programs });
};
