import { Request, Response } from 'express';
import {
  User, Student, Faculty, LeaveRequest, AttendanceRecord, Registration, Department,
} from '../models';
import { UserRole, UserStatus, LeaveStatus, AttendanceStatus } from '../types';

export const getOverviewAnalytics = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [totalUsers, totalStudents, totalFaculty, pendingLeaves, pendingUsers] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: UserRole.STUDENT }),
      User.countDocuments({ role: UserRole.FACULTY }),
      LeaveRequest.countDocuments({ status: { $in: [LeaveStatus.PENDING, LeaveStatus.UNDER_REVIEW, LeaveStatus.FACULTY_APPROVED] } }),
      User.countDocuments({ status: UserStatus.PENDING }),
    ]);
    res.json({ success: true, totalUsers, totalStudents, totalFaculty, pendingLeaves, pendingUsers });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getDashboard = getOverviewAnalytics;

export const getAttendanceAnalytics = async (_req: Request, res: Response): Promise<void> => {
  try {
    const records = await AttendanceRecord.find().limit(500);
    const present = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
    const absent = records.filter((r) => r.status === AttendanceStatus.ABSENT).length;
    const leave = records.filter((r) => r.status === AttendanceStatus.LEAVE).length;
    res.json({
      success: true,
      trends: [
        { name: 'Present', value: present },
        { name: 'Absent', value: absent },
        { name: 'Leave', value: leave },
      ],
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getLeaveAnalytics = async (_req: Request, res: Response): Promise<void> => {
  try {
    const leaves = await LeaveRequest.find();
    const byStatus = Object.values(LeaveStatus).map((status) => ({
      name: status,
      value: leaves.filter((l) => l.status === status).length,
    }));
    res.json({ success: true, trends: byStatus });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getEnrollmentAnalytics = async (_req: Request, res: Response): Promise<void> => {
  try {
    const approved = await Registration.countDocuments({ status: 'approved' });
    const pending = await Registration.countDocuments({ status: 'pending' });
    const rejected = await Registration.countDocuments({ status: 'rejected' });
    res.json({
      success: true,
      enrollment: [
        { name: 'Approved', value: approved },
        { name: 'Pending', value: pending },
        { name: 'Rejected', value: rejected },
      ],
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getDepartmentAnalytics = async (req: Request, res: Response): Promise<void> => {
  try {
    const deptId = req.params.id;
    const students = await Student.countDocuments({ department: deptId });
    const faculty = await Faculty.countDocuments({ department: deptId });
    res.json({ success: true, students, faculty });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};
