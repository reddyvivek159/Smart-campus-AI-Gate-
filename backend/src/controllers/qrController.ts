import { Request, Response } from 'express';
import { LeaveRequest, QRPass, Student } from '../models';
import { LeaveStatus } from '../types';
import { getStudentProfile } from '../utils/profileHelpers';
import { generateQRPass, isLeaveQrExpired, validateQRPass } from '../services/qrService';

export const getQRPass = async (req: Request, res: Response): Promise<void> => {
  try {
    const leave = await LeaveRequest.findById(req.params.leaveId).populate({
      path: 'student',
      populate: ['department', 'program'],
    });
    if (!leave || leave.status !== LeaveStatus.APPROVED) {
      res.status(400).json({ success: false, message: 'Leave not approved' });
      return;
    }

    if (isLeaveQrExpired(leave.toDate)) {
      res.status(400).json({ success: false, message: 'Leave period has ended' });
      return;
    }

    let pass = await QRPass.findOne({ leaveRequest: leave._id });
    if (!pass) {
      const result = await generateQRPass(leave._id.toString());
      pass = result.pass;
    }

    if (!pass) {
      res.status(500).json({ success: false, message: 'Failed to generate pass' });
      return;
    }

    res.json({
      success: true,
      pass,
      leave,
      qrData: pass.token,
    });
  } catch (error) {
    console.error('getQRPass:', error);
    res.status(500).json({ success: false, message: 'Failed to get QR pass' });
  }
};

export const getMyPasses = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await getStudentProfile(req.user!.userId);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }
    const passes = await QRPass.find({ student: student._id })
      .populate({ path: 'leaveRequest', select: 'reason fromDate toDate status leaveType' });
    res.json({ success: true, passes });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const generatePass = async (req: Request, res: Response): Promise<void> => {
  try {
    const leaveId = String(req.params.leaveId);
    const result = await generateQRPass(leaveId);
    res.json({ success: true, pass: result.pass, qrData: result.qrData });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
};

export const verifyQRPass = async (req: Request, res: Response): Promise<void> => {
  try {
    const token = req.body.token || req.body.qrData;
    const result = await validateQRPass(token);
    res.json({
      success: true,
      valid: result.valid,
      message: result.message,
      student: result.student
        ? {
            fullName: result.student.fullName,
            registerNumber: result.student.registerNumber,
            department: result.student.department,
          }
        : undefined,
      pass: result.pass,
    });
  } catch {
    res.status(500).json({ success: false, message: 'Verification failed' });
  }
};

export const downloadQRPassPDF = async (req: Request, res: Response): Promise<void> => {
  try {
    const leave = await LeaveRequest.findById(req.params.leaveId).populate('student');
    if (!leave) {
      res.status(404).json({ success: false, message: 'Not found' });
      return;
    }
    const pass = await QRPass.findOne({ leaveRequest: leave._id });
    res.json({
      success: true,
      downloadInfo: {
        studentName: (leave.student as typeof Student.prototype).fullName,
        registerNumber: (leave.student as typeof Student.prototype).registerNumber,
        token: pass?.token,
        expiresAt: pass?.expiresAt,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};
