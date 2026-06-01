import { Request, Response } from 'express';
import {
  Student, Faculty, AttendanceRecord, Department, LeaveRequest, User,
} from '../models';
import { UserRole, LeaveStatus, AttendanceStatus } from '../types';
import { getHodProfile } from '../utils/profileHelpers';

export const getDepartmentAnalytics = async (req: Request, res: Response): Promise<void> => {
  try {
    const hod = await getHodProfile(req.user!.userId);
    if (!hod) {
      res.status(404).json({ success: false, message: 'HOD profile not found' });
      return;
    }
    const deptId = hod.department;
    const [students, faculty, pendingLeaves, department] = await Promise.all([
      Student.countDocuments({ department: deptId }),
      Faculty.countDocuments({ department: deptId }),
      LeaveRequest.countDocuments({
        status: { $in: [LeaveStatus.PENDING, LeaveStatus.UNDER_REVIEW, LeaveStatus.FACULTY_APPROVED] },
      }),
      Department.findById(deptId),
    ]);
    const studentIds = await Student.find({ department: deptId }).distinct('_id');
    const records = await AttendanceRecord.find({ student: { $in: studentIds } }).limit(500);
    const present = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
    const total = records.length || 1;
    res.json({
      success: true,
      department: department?.name,
      students,
      faculty,
      pendingLeaves,
      attendanceRate: Math.round((present / total) * 100),
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch analytics' });
  }
};

export const getFacultyList = async (req: Request, res: Response): Promise<void> => {
  try {
    const hod = await getHodProfile(req.user!.userId);
    if (!hod) {
      res.status(404).json({ success: false, message: 'HOD not found' });
      return;
    }
    const faculty = await Faculty.find({ department: hod.department }).sort({ name: 1 });
    res.json({ success: true, faculty });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch faculty' });
  }
};

export const getAttendanceReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const hod = await getHodProfile(req.user!.userId);
    if (!hod) {
      res.status(404).json({ success: false, message: 'HOD not found' });
      return;
    }
    const studentIds = await Student.find({ department: hod.department }).distinct('_id');
    const records = await AttendanceRecord.find({ student: { $in: studentIds } })
      .populate('student', 'fullName registerNumber')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, records });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch report' });
  }
};

export const getDepartmentStudents = async (req: Request, res: Response): Promise<void> => {
  try {
    const hod = await getHodProfile(req.user!.userId);
    if (!hod) {
      res.status(404).json({ success: false, message: 'HOD not found' });
      return;
    }
    const students = await Student.find({ department: hod.department })
      .populate('program')
      .sort({ registerNumber: 1 })
      .limit(200);
    res.json({ success: true, students });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
};
