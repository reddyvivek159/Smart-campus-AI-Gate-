import { Request, Response } from 'express';
import {
  User, Student, Faculty, Department, LeaveRequest, SecurityLog,
} from '../models';
import { UserRole, UserStatus, LeaveStatus } from '../types';

export const getInstitutionAnalytics = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [totalUsers, totalStudents, totalFaculty, departments, pendingLeaves, pendingUsers] =
      await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: UserRole.STUDENT, status: UserStatus.ACTIVE }),
        User.countDocuments({ role: UserRole.FACULTY, status: UserStatus.ACTIVE }),
        Department.countDocuments({ isActive: true }),
        LeaveRequest.countDocuments({
          status: { $in: [LeaveStatus.PENDING, LeaveStatus.UNDER_REVIEW, LeaveStatus.FACULTY_APPROVED] },
        }),
        User.countDocuments({ status: UserStatus.PENDING }),
      ]);
    res.json({
      success: true,
      totalUsers,
      totalStudents,
      totalFaculty,
      departments,
      pendingLeaves,
      pendingUsers,
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch analytics' });
  }
};

export const getDepartmentsOverview = async (_req: Request, res: Response): Promise<void> => {
  try {
    const departments = await Department.find({ isActive: true }).sort({ name: 1 });
    const overview = await Promise.all(
      departments.map(async (dept) => {
        const [students, faculty] = await Promise.all([
          Student.countDocuments({ department: dept._id }),
          Faculty.countDocuments({ department: dept._id }),
        ]);
        return {
          _id: dept._id,
          name: dept.name,
          code: dept.code,
          students,
          faculty,
        };
      })
    );
    res.json({ success: true, departments: overview });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch departments' });
  }
};

export const getSecurityLogs = async (_req: Request, res: Response): Promise<void> => {
  try {
    const logs = await SecurityLog.find()
      .populate('studentId', 'fullName registerNumber')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, logs });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch security logs' });
  }
};

export const getLeaveRequests = async (_req: Request, res: Response): Promise<void> => {
  try {
    const leaves = await LeaveRequest.find({ status: LeaveStatus.FACULTY_APPROVED })
      .populate({ path: 'student', populate: ['department', 'program'] })
      .populate('aiReviewId')
      .sort({ createdAt: -1 });
    res.json({ success: true, leaves });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch leaves' });
  }
};
