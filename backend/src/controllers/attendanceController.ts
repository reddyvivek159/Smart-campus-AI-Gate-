import { Request, Response } from 'express';
import {
  AttendanceSession, AttendanceRecord, Course, Student, Faculty, Registration,
} from '../models';
import { AttendanceStatus, NotificationCategory } from '../types';
import { getFacultyProfile, getStudentProfile } from '../utils/profileHelpers';
import { calculateAttendancePercentage, getAttendanceColor } from '../utils/helpers';
import { createNotification } from '../services/notificationService';

const recalculateStudentAttendance = async (studentId: string): Promise<number> => {
  const records = await AttendanceRecord.find({ student: studentId });
  const present = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
  const leave = records.filter((r) => r.status === AttendanceStatus.LEAVE).length;
  const total = records.length;
  const percentage = calculateAttendancePercentage(present, total, leave);
  await Student.findByIdAndUpdate(studentId, { attendancePercentage: percentage });
  return percentage;
};

const notifyStudentAttendance = async (
  studentId: string,
  status: AttendanceStatus,
  sessionNumber: number
): Promise<void> => {
  const student = await Student.findById(studentId).select('userId');
  if (!student?.userId) return;

  const percentage = await recalculateStudentAttendance(studentId);
  await createNotification({
    userId: student.userId.toString(),
    title: 'Attendance marked',
    message: `You were marked ${status} for session ${sessionNumber}. Overall attendance: ${percentage}%.`,
    category: NotificationCategory.ATTENDANCE,
    link: '/student/attendance',
  });
};

export const createSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const faculty = await getFacultyProfile(req.user!.userId);
    if (!faculty) {
      res.status(404).json({ success: false, message: 'Faculty not found' });
      return;
    }

    const { courseId, sessionDate, sessionNumber, topic } = req.body;
    const enrolled = await Registration.countDocuments({ course: courseId, status: 'approved' });

    const session = await AttendanceSession.create({
      course: courseId,
      faculty: faculty._id,
      sessionDate,
      sessionNumber,
      topic,
      totalStudents: enrolled,
    });

    res.status(201).json({ success: true, session });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to create session' });
  }
};

export const getSessionsByCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const sessions = await AttendanceSession.find({ course: req.params.courseId })
      .sort({ sessionDate: -1 });
    res.json({ success: true, sessions });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch sessions' });
  }
};

export const getSessionRecords = async (req: Request, res: Response): Promise<void> => {
  try {
    const records = await AttendanceRecord.find({ session: req.params.sessionId })
      .populate('student', 'fullName registerNumber');
    res.json({ success: true, records });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch session records' });
  }
};

export const markAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const faculty = await getFacultyProfile(req.user!.userId);
    const { studentId, status, remarks } = req.body;
    const session = await AttendanceSession.findById(req.params.sessionId);
    if (!session || !faculty) {
      res.status(404).json({ success: false, message: 'Session or faculty not found' });
      return;
    }

    const record = await AttendanceRecord.findOneAndUpdate(
      { session: session._id, student: studentId },
      {
        session: session._id,
        student: studentId,
        course: session.course,
        status,
        markedBy: faculty._id,
        remarks,
      },
      { upsert: true, new: true }
    );

    await notifyStudentAttendance(studentId, status, session.sessionNumber);

    res.json({ success: true, record });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to mark attendance' });
  }
};

export const bulkMarkAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const faculty = await getFacultyProfile(req.user!.userId);
    const { records, defaultStatus } = req.body;
    const session = await AttendanceSession.findById(req.params.sessionId);
    if (!session || !faculty) {
      res.status(404).json({ success: false, message: 'Not found' });
      return;
    }

    const items = records as { studentId: string; status: AttendanceStatus }[];
    for (const item of items) {
      const status = item.status || defaultStatus || AttendanceStatus.ABSENT;
      await AttendanceRecord.findOneAndUpdate(
        { session: session._id, student: item.studentId },
        {
          session: session._id,
          student: item.studentId,
          course: session.course,
          status,
          markedBy: faculty._id,
        },
        { upsert: true }
      );
      await notifyStudentAttendance(item.studentId, status, session.sessionNumber);
    }

    res.json({ success: true, message: 'Bulk attendance saved' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to bulk mark' });
  }
};

export const getStudentAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await getStudentProfile(req.user!.userId);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }
    const studentId = student._id.toString();
    await buildStudentAttendanceResponse(res, studentId);
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch attendance' });
  }
};

const buildStudentAttendanceResponse = async (res: Response, studentId: string): Promise<void> => {
  const records = await AttendanceRecord.find({ student: studentId })
    .populate('session course');

  const present = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
  const absent = records.filter((r) => r.status === AttendanceStatus.ABSENT).length;
  const leave = records.filter((r) => r.status === AttendanceStatus.LEAVE).length;
  const total = records.length;
  const percentage = calculateAttendancePercentage(present, total, leave);

  await Student.findByIdAndUpdate(studentId, { attendancePercentage: percentage });

  const courseIds = [...new Set(records.map((r) => r.course.toString()))];
  const courses = await Course.find({ _id: { $in: courseIds } });

  res.json({
    success: true,
    records,
    courses,
    summary: { present, absent, leave, total, percentage, color: getAttendanceColor(percentage) },
  });
};

export const getMyAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await getStudentProfile(req.user!.userId);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }
    await buildStudentAttendanceResponse(res, student._id.toString());
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch attendance' });
  }
};

export const getCourseAttendanceSummary = async (req: Request, res: Response): Promise<void> => {
  try {
    const courseId = req.params.courseId;
    const sessions = await AttendanceSession.find({ course: courseId });
    const registrations = await Registration.find({ course: courseId, status: 'approved' })
      .populate('student');

    const students = registrations.map((r) => r.student);

    const summary = await Promise.all(
      students.map(async (student) => {
        const sid = (student as typeof Student.prototype)._id;
        const records = await AttendanceRecord.find({ student: sid, course: courseId });
        const present = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
        const total = records.length;
        const leave = records.filter((r) => r.status === AttendanceStatus.LEAVE).length;
        const pct = calculateAttendancePercentage(present, total, leave);
        return { student, present, absent: records.filter((r) => r.status === AttendanceStatus.ABSENT).length, leave, total, percentage: pct };
      })
    );

    res.json({ success: true, sessions, summary });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch summary' });
  }
};

export const updateAttendanceRecord = async (req: Request, res: Response): Promise<void> => {
  try {
    const record = await AttendanceRecord.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, record });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update record' });
  }
};
