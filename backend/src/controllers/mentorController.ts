import { Request, Response } from 'express';
import { Mentor, Student, AttendanceRecord, LeaveRequest } from '../models';
import { LeaveStatus } from '../types';
import { getMentorProfile } from '../utils/profileHelpers';

export const getAssignedStudents = async (req: Request, res: Response): Promise<void> => {
  try {
    const mentor = await getMentorProfile(req.user!.userId);
    if (!mentor) {
      res.status(404).json({ success: false, message: 'Mentor profile not found' });
      return;
    }
    const students = await Student.find({ _id: { $in: mentor.assignedStudents } })
      .populate('department program')
      .sort({ fullName: 1 });
    res.json({ success: true, students });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
};

export const getStudentAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const mentor = await getMentorProfile(req.user!.userId);
    if (!mentor) {
      res.status(404).json({ success: false, message: 'Mentor not found' });
      return;
    }
    const studentId = req.params.id;
    if (!mentor.assignedStudents.some((id) => id.toString() === studentId)) {
      res.status(403).json({ success: false, message: 'Student not assigned to you' });
      return;
    }
    const records = await AttendanceRecord.find({ student: studentId })
      .populate('session')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, records });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch attendance' });
  }
};

export const getLeaveRequests = async (req: Request, res: Response): Promise<void> => {
  try {
    const mentor = await getMentorProfile(req.user!.userId);
    if (!mentor) {
      res.status(404).json({ success: false, message: 'Mentor not found' });
      return;
    }
    const leaves = await LeaveRequest.find({
      student: { $in: mentor.assignedStudents },
      status: LeaveStatus.FACULTY_APPROVED,
    })
      .populate({ path: 'student', populate: ['department', 'program'] })
      .populate('aiReviewId')
      .sort({ createdAt: -1 });
    res.json({ success: true, leaves });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch leaves' });
  }
};

export const generateMentorReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const mentor = await Mentor.findOne({ userId: req.user!.userId });
    if (!mentor) {
      res.status(404).json({ success: false, message: 'Mentor not found' });
      return;
    }
    const studentCount = mentor.assignedStudents.length;
    const pendingLeaves = await LeaveRequest.countDocuments({
      student: { $in: mentor.assignedStudents },
      status: LeaveStatus.FACULTY_APPROVED,
    });
    const approvedLeaves = await LeaveRequest.countDocuments({
      student: { $in: mentor.assignedStudents },
      status: { $in: [LeaveStatus.APPROVED, LeaveStatus.MENTOR_APPROVED] },
    });
    res.json({
      success: true,
      report: { studentCount, pendingLeaves, approvedLeaves },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to generate report' });
  }
};
