import { generateQRToken } from '../utils/jwt';
import { QRPass, LeaveRequest, Student } from '../models';
import { Types } from 'mongoose';

export const getLeaveQrExpiry = (toDate: Date): Date => {
  const expiresAt = new Date(toDate);
  expiresAt.setHours(23, 59, 59, 999);
  return expiresAt;
};

export const isLeaveQrExpired = (toDate: Date): boolean =>
  getLeaveQrExpiry(toDate).getTime() < Date.now();

export const generateQRPass = async (leaveRequestId: string): Promise<{ pass: typeof QRPass.prototype; qrData: string }> => {
  const leave = await LeaveRequest.findById(leaveRequestId).populate('student');
  if (!leave || leave.status !== 'approved') {
    throw new Error('Leave must be approved to generate QR pass');
  }

  if (isLeaveQrExpired(leave.toDate)) {
    throw new Error('Leave period has ended');
  }

  const student = leave.student as typeof Student.prototype & { _id: Types.ObjectId };
  const expiresAt = getLeaveQrExpiry(leave.toDate);

  const token = generateQRToken({
    leaveId: leaveRequestId,
    studentId: student._id.toString(),
    expiresAt: expiresAt.getTime(),
  });

  const existingPass = await QRPass.findOne({ leaveRequest: leaveRequestId });
  if (existingPass) {
    return { pass: existingPass, qrData: existingPass.token };
  }

  const pass = await QRPass.create({
    leaveRequest: leaveRequestId,
    student: student._id,
    token,
    expiresAt,
  });

  leave.qrPassId = pass._id;
  await leave.save();

  return { pass, qrData: token };
};

export const validateQRPass = async (token: string): Promise<{
  valid: boolean;
  message: string;
  pass?: typeof QRPass.prototype;
  student?: typeof Student.prototype;
}> => {
  const pass = await QRPass.findOne({ token }).populate({
    path: 'student',
    populate: [{ path: 'department' }, { path: 'userId', select: 'email status' }],
  }).populate('leaveRequest');

  if (!pass) {
    return { valid: false, message: 'Invalid QR code' };
  }

  if (pass.expiresAt < new Date()) {
    return { valid: false, message: 'QR pass has expired' };
  }

  const leave = pass.leaveRequest as typeof LeaveRequest.prototype;
  if (leave.status !== 'approved') {
    return { valid: false, message: 'Leave not approved' };
  }

  return {
    valid: true,
    message: 'Access granted',
    pass,
    student: pass.student as typeof Student.prototype,
  };
};
