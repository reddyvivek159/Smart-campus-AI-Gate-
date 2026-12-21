import { Request, Response } from 'express';
import {
  User, Student, Faculty, Department, LeaveRequest, SecurityLog, AttendanceRecord,
} from '../models';
import { UserRole, UserStatus, LeaveStatus, AttendanceStatus } from '../types';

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

export const getDetailedAnalytics = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [
      totalUsers, totalStudents, totalFaculty, departments,
      pendingLeaves, approvedLeaves, rejectedLeaves,
      totalAttendance, presentCount,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: UserRole.STUDENT, status: UserStatus.ACTIVE }),
      User.countDocuments({ role: UserRole.FACULTY, status: UserStatus.ACTIVE }),
      Department.countDocuments({ isActive: true }),
      LeaveRequest.countDocuments({ status: { $in: [LeaveStatus.PENDING, LeaveStatus.UNDER_REVIEW, LeaveStatus.FACULTY_APPROVED] } }),
      LeaveRequest.countDocuments({ status: LeaveStatus.APPROVED }),
      LeaveRequest.countDocuments({ status: LeaveStatus.REJECTED }),
      AttendanceRecord.countDocuments(),
      AttendanceRecord.countDocuments({ status: AttendanceStatus.PRESENT }),
    ]);

    const overallAttendancePct = totalAttendance > 0
      ? Math.round((presentCount / totalAttendance) * 100)
      : 0;

    // Leave breakdown by type
    const leaveByType = await LeaveRequest.aggregate([
      { $group: { _id: '$leaveType', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Department-wise student counts
    const deptList = await Department.find({ isActive: true }).sort({ name: 1 });
    const deptStats = await Promise.all(
      deptList.map(async (dept) => {
        const [students, faculty] = await Promise.all([
          Student.countDocuments({ department: dept._id }),
          Faculty.countDocuments({ department: dept._id }),
        ]);
        return { name: dept.name, code: dept.code, students, faculty };
      })
    );

    // Recent 30-day leave trend
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentLeaves = await LeaveRequest.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
    });

    res.json({
      success: true,
      overview: {
        totalUsers, totalStudents, totalFaculty, departments,
        overallAttendancePct, recentLeaves,
      },
      leaves: { pending: pendingLeaves, approved: approvedLeaves, rejected: rejectedLeaves, byType: leaveByType },
      departments: deptStats,
    });
  } catch (err) {
    console.error('getDetailedAnalytics:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch detailed analytics' });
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
