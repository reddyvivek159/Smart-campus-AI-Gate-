import { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
  AttendanceSession, AttendanceRecord, Course, Student, Faculty, Registration,
} from '../models';
import { AttendanceStatus, NotificationCategory } from '../types';
import { getFacultyProfile, getStudentProfile } from '../utils/profileHelpers';
import { calculateAttendancePercentage, getAttendanceColor } from '../utils/helpers';
import { createNotification } from '../services/notificationService';

/** Faculty UI may send Student._id; normalize in case a User._id was sent. */
const resolveStudentObjectId = async (studentId: string): Promise<mongoose.Types.ObjectId> => {
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    throw new Error('Invalid student ID');
  }
  const oid = new mongoose.Types.ObjectId(studentId);
  const byStudent = await Student.findById(oid).select('_id');
  if (byStudent) return byStudent._id as mongoose.Types.ObjectId;
  const byUser = await Student.findOne({ userId: oid }).select('_id');
  if (byUser) return byUser._id as mongoose.Types.ObjectId;
  return oid;
};

const recordCourseId = (course: unknown): string | null => {
  if (!course) return null;
  if (typeof course === 'object' && course !== null && '_id' in course) {
    return String((course as { _id: unknown })._id);
  }
  return String(course);
};

const recalculateStudentAttendance = async (studentId: string): Promise<number> => {
  const studentOid = new mongoose.Types.ObjectId(studentId);
  const records = await AttendanceRecord.find({ student: studentOid });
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

    const studentOid = await resolveStudentObjectId(studentId);

    const record = await AttendanceRecord.findOneAndUpdate(
      { session: session._id, student: studentOid },
      {
        session: session._id,
        student: studentOid,
        course: session.course,
        status,
        markedBy: faculty._id,
        remarks,
      },
      { upsert: true, new: true }
    );

    await notifyStudentAttendance(studentOid.toString(), status, session.sessionNumber);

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
      if (!item.studentId) continue;
      const status = item.status || defaultStatus || AttendanceStatus.ABSENT;
      const studentOid = await resolveStudentObjectId(item.studentId);
      await AttendanceRecord.findOneAndUpdate(
        { session: session._id, student: studentOid },
        {
          session: session._id,
          student: studentOid,
          course: session.course,
          status,
          markedBy: faculty._id,
        },
        { upsert: true }
      );
      await notifyStudentAttendance(studentOid.toString(), status, session.sessionNumber);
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
  const studentOid = new mongoose.Types.ObjectId(studentId);
  const records = await AttendanceRecord.find({ student: studentOid })
    .populate({ path: 'session', select: 'sessionDate sessionNumber topic course' })
    .populate({ path: 'course', select: 'courseCode courseName' })
    .sort({ createdAt: -1 });

  const present = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
  const absent = records.filter((r) => r.status === AttendanceStatus.ABSENT).length;
  const leave = records.filter((r) => r.status === AttendanceStatus.LEAVE).length;
  const total = records.length;
  const percentage = total === 0 ? 0 : calculateAttendancePercentage(present, total, leave);

  await Student.findByIdAndUpdate(studentOid, { attendancePercentage: percentage });

  const courseIds = [...new Set(records.map((r) => recordCourseId(r.course)).filter(Boolean))] as string[];
  const courses = courseIds.length > 0 ? await Course.find({ _id: { $in: courseIds } }) : [];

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
      .populate('student', 'fullName registerNumber userId');

    const summary = await Promise.all(
      registrations
        .filter((reg) => reg.student && typeof reg.student === 'object' && 'fullName' in reg.student)
        .map(async (reg) => {
          const student = reg.student as unknown as InstanceType<typeof Student>;
          const sid = student._id;
          const records = await AttendanceRecord.find({ student: sid, course: courseId });
          const present = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
          const total = records.length;
          const leave = records.filter((r) => r.status === AttendanceStatus.LEAVE).length;
          const pct = total === 0 ? 0 : calculateAttendancePercentage(present, total, leave);
          return {
            student: {
              _id: sid.toString(),
              fullName: student.fullName,
              registerNumber: student.registerNumber,
            },
            present,
            absent: records.filter((r) => r.status === AttendanceStatus.ABSENT).length,
            leave,
            total,
            percentage: pct,
          };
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
