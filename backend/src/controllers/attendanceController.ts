import { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
  AttendanceSession, AttendanceRecord, Course, Student, Faculty, Registration,
} from '../models';
import { AttendanceStatus, NotificationCategory } from '../types';
import { getFacultyProfile, getStudentProfile } from '../utils/profileHelpers';
import { calculateAttendancePercentage, getAttendanceColor } from '../utils/helpers';
import { createNotification } from '../services/notificationService';
import { getSocketServer } from '../services/socketRef';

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

const extractCourseObjectId = (course: unknown): mongoose.Types.ObjectId => {
  const cid = recordCourseId(course);
  if (!cid || !mongoose.Types.ObjectId.isValid(cid)) {
    throw new Error('Invalid course ID');
  }
  return new mongoose.Types.ObjectId(cid);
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
      sessionDate: sessionDate || new Date().toISOString(),
      sessionNumber,
      topic: topic || 'Class session',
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
      .sort({ sessionDate: -1, sessionNumber: -1, createdAt: -1 });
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

    const courseOid = extractCourseObjectId(session.course);
    const studentOid = await resolveStudentObjectId(studentId);

    const record = await AttendanceRecord.findOneAndUpdate(
      { session: session._id, student: studentOid },
      {
        session: session._id,
        student: studentOid,
        course: courseOid,
        status,
        markedBy: faculty._id,
        remarks,
      },
      { upsert: true, new: true }
    );

    const sessionCounts = await AttendanceRecord.find({ session: session._id }).select('status');
    const presentCount = sessionCounts.filter((r) => r.status === AttendanceStatus.PRESENT).length;
    const absentCount = sessionCounts.filter((r) => r.status === AttendanceStatus.ABSENT).length;
    const leaveCount = sessionCounts.filter((r) => r.status === AttendanceStatus.LEAVE).length;
    session.totalStudents = sessionCounts.length;
    session.updatedAt = new Date();
    await session.save();

    await notifyStudentAttendance(studentOid.toString(), status, session.sessionNumber);

    const io = getSocketServer();
    if (io) {
      const courseId = courseOid.toString();
      io.emit('attendanceMarked', {
        sessionId: session._id.toString(),
        courseId,
        studentId: studentOid.toString(),
        status,
        studentCount: sessionCounts.length,
        presentCount,
        absentCount,
        leaveCount,
        markedAt: session.updatedAt.toISOString(),
      });
      io.emit('attendanceUpdated', { courseId, sessionId: session._id.toString() });
    }

    res.json({
      success: true,
      record,
      count: sessionCounts.length,
      presentCount,
      absentCount,
      leaveCount,
    });
  } catch (err) {
    console.error('markAttendance error:', err);
    res.status(500).json({ success: false, message: 'Failed to mark attendance' });
  }
};

export const bulkMarkAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const faculty = await getFacultyProfile(req.user!.userId);
    const { records, defaultStatus } = req.body;
    const session = await AttendanceSession.findById(req.params.sessionId).populate('course', 'courseCode courseName');
    if (!session || !faculty) {
      res.status(404).json({ success: false, message: 'Session or faculty not found' });
      return;
    }

    const courseOid = extractCourseObjectId(session.course);
    const items = records as { studentId: string; status: AttendanceStatus }[];

    // Deduplicate by resolved studentId (last entry wins)
    const deduped = new Map<string, { studentOid: mongoose.Types.ObjectId; status: AttendanceStatus }>();
    for (const item of items) {
      if (!item.studentId) continue;
      const status = item.status || defaultStatus || AttendanceStatus.ABSENT;
      const studentOid = await resolveStudentObjectId(item.studentId);
      deduped.set(studentOid.toString(), { studentOid, status });
    }

    let savedCount = 0;
    for (const { studentOid, status } of deduped.values()) {
      await AttendanceRecord.findOneAndUpdate(
        { session: session._id, student: studentOid },
        {
          session: session._id,
          student: studentOid,
          course: courseOid,
          status,
          markedBy: faculty._id,
        },
        { upsert: true, new: true }
      );
      await notifyStudentAttendance(studentOid.toString(), status, session.sessionNumber);
      savedCount++;
    }

    // Recompute authoritative counts directly from DB after saving
    const savedRecords = await AttendanceRecord.find({ session: session._id }).select('status');
    const presentCount = savedRecords.filter((r) => r.status === AttendanceStatus.PRESENT).length;
    const absentCount = savedRecords.filter((r) => r.status === AttendanceStatus.ABSENT).length;
    const leaveCount = savedRecords.filter((r) => r.status === AttendanceStatus.LEAVE).length;
    const markedAt = new Date();

    session.totalStudents = savedRecords.length;
    session.updatedAt = markedAt;
    await session.save();

    // Emit real-time attendanceMarked event to all connected sockets (students + staff)
    const io = getSocketServer();
    if (io) {
      const course = session.course as unknown as { courseCode?: string; courseName?: string };
      const payload = {
        sessionId: session._id.toString(),
        courseId: courseOid.toString(),
        courseCode: course?.courseCode ?? '',
        courseName: course?.courseName ?? '',
        sessionNumber: session.sessionNumber,
        facultyId: faculty._id.toString(),
        facultyName: faculty.name,
        studentCount: savedRecords.length,
        presentCount,
        absentCount,
        leaveCount,
        markedAt: markedAt.toISOString(),
      };
      io.emit('attendanceMarked', payload);
      io.emit('attendanceUpdated', { courseId: payload.courseId, sessionId: payload.sessionId });
    }

    res.json({
      success: true,
      message: 'Attendance saved successfully',
      count: savedCount,
      totalRecords: savedRecords.length,
      presentCount,
      absentCount,
      leaveCount,
      sessionId: session._id.toString(),
      markedAt: markedAt.toISOString(),
    });
  } catch (err) {
    console.error('bulkMarkAttendance error:', err);
    res.status(500).json({ success: false, message: 'Failed to save attendance' });
  }
};

/** Returns today's attendance activity for the logged-in faculty */
export const getTodayActivity = async (req: Request, res: Response): Promise<void> => {
  try {
    const faculty = await getFacultyProfile(req.user!.userId);
    if (!faculty) {
      res.status(404).json({ success: false, message: 'Faculty not found' });
      return;
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Include sessions created today, updated today, OR having attendance records updated today
    const recordSessionIds = await AttendanceRecord.find({
      markedBy: faculty._id,
      updatedAt: { $gte: todayStart, $lte: todayEnd },
    }).distinct('session');

    const sessions = await AttendanceSession.find({
      faculty: faculty._id,
      $or: [
        { createdAt: { $gte: todayStart, $lte: todayEnd } },
        { updatedAt: { $gte: todayStart, $lte: todayEnd } },
        { _id: { $in: recordSessionIds } },
      ],
    })
      .populate('course', 'courseCode courseName')
      .limit(20);

    const activity = await Promise.all(
      sessions.map(async (s) => {
        const recs = await AttendanceRecord.find({ session: s._id })
          .select('status updatedAt')
          .sort({ updatedAt: -1 });
        const presentCount = recs.filter((r) => r.status === AttendanceStatus.PRESENT).length;
        const absentCount = recs.filter((r) => r.status === AttendanceStatus.ABSENT).length;
        const leaveCount = recs.filter((r) => r.status === AttendanceStatus.LEAVE).length;
        const latestRecordTime = recs[0]?.updatedAt;
        const course = s.course as unknown as { courseCode?: string; courseName?: string };
        return {
          sessionId: s._id.toString(),
          courseCode: course?.courseCode ?? '',
          courseName: course?.courseName ?? '',
          sessionNumber: s.sessionNumber,
          markedAt: latestRecordTime || s.updatedAt || s.createdAt,
          studentCount: recs.length,
          presentCount,
          absentCount,
          leaveCount,
          topic: s.topic,
        };
      })
    );

    // Sort newest activity first (prefer latest saved records)
    activity.sort((a, b) => new Date(b.markedAt).getTime() - new Date(a.markedAt).getTime());

    res.json({ success: true, activity: activity.slice(0, 10), facultyName: faculty.name });
  } catch (err) {
    console.error('getTodayActivity error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch today activity' });
  }
};

export const getStudentAttendance = async (req: Request, res: Response): Promise<void> => {
  try {
    const requestedId = String(req.params.studentId || '');
    if (req.user!.role === 'student') {
      const student = await getStudentProfile(req.user!.userId);
      if (!student) {
        res.status(404).json({ success: false, message: 'Student not found' });
        return;
      }
      if (requestedId && requestedId !== student._id.toString()) {
        res.status(403).json({ success: false, message: 'Insufficient permissions' });
        return;
      }
      await buildStudentAttendanceResponse(res, student._id.toString());
      return;
    }

    const studentOid = await resolveStudentObjectId(requestedId);
    const exists = await Student.findById(studentOid).select('_id');
    if (!exists) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }
    await buildStudentAttendanceResponse(res, exists._id.toString());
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
  const absent  = records.filter((r) => r.status === AttendanceStatus.ABSENT).length;
  const leave   = records.filter((r) => r.status === AttendanceStatus.LEAVE).length;
  const total   = records.length;
  const percentage = total === 0 ? 0 : calculateAttendancePercentage(present, total, leave);

  await Student.findByIdAndUpdate(studentOid, { attendancePercentage: percentage });

  // ── Course-wise breakdown ─────────────────────────────────────────────────
  // Group records by course
  const courseMap = new Map<string, {
    courseId: string;
    courseCode: string;
    courseName: string;
    classAttended: number;   // present + leave
    attendedHours: number;   // same value (1 session = 1 hour)
    totalClass: number;      // total sessions
    totalHours: number;      // same as totalClass
    records: typeof records;
  }>();

  for (const r of records) {
    const courseObj = r.course as unknown as { _id?: { toString: () => string }; courseCode?: string; courseName?: string } | null;
    if (!courseObj) continue;
    const cid = courseObj._id?.toString() ?? recordCourseId(r.course) ?? 'unknown';
    if (!courseMap.has(cid)) {
      courseMap.set(cid, {
        courseId: cid,
        courseCode: courseObj.courseCode ?? '—',
        courseName: courseObj.courseName ?? '—',
        classAttended: 0,
        attendedHours: 0,
        totalClass: 0,
        totalHours: 0,
        records: [],
      });
    }
    const entry = courseMap.get(cid)!;
    entry.totalClass += 1;
    entry.totalHours += 1;
    entry.records.push(r);
    if (r.status === AttendanceStatus.PRESENT || r.status === AttendanceStatus.LEAVE) {
      entry.classAttended += 1;
      entry.attendedHours += 1;
    }
  }

  const courseWise = Array.from(courseMap.values()).map((c) => {
    const pct = c.totalClass === 0 ? 0 : Math.round((c.classAttended / c.totalClass) * 100);
    return {
      courseId: c.courseId,
      courseCode: c.courseCode,
      courseName: c.courseName,
      classAttended: c.classAttended,
      attendedHours: c.attendedHours,
      totalClass: c.totalClass,
      totalHours: c.totalHours,
      percentage: pct,
    };
  });

  const courseIds = [...courseMap.keys()];
  const courses = courseIds.length > 0 ? await Course.find({ _id: { $in: courseIds } }) : [];

  res.json({
    success: true,
    records,
    courses,
    courseWise,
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
    const sessions = await AttendanceSession.find({ course: courseId }).sort({ sessionDate: -1 });
    const registrations = await Registration.find({ course: courseId, status: 'approved' })
      .populate('student', 'fullName registerNumber userId');

    // Deduplicate students in case multiple approved registrations exist
    const seenStudents = new Set<string>();
    const uniqueRegs = registrations.filter((reg) => {
      if (!reg.student || typeof reg.student !== 'object' || !('fullName' in reg.student)) return false;
      const sid = (reg.student as unknown as InstanceType<typeof Student>)._id.toString();
      if (seenStudents.has(sid)) return false;
      seenStudents.add(sid);
      return true;
    });

    const summary = await Promise.all(
      uniqueRegs.map(async (reg) => {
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
    const { status, remarks } = req.body;
    const record = await AttendanceRecord.findByIdAndUpdate(
      req.params.id,
      { ...(status ? { status } : {}), ...(remarks !== undefined ? { remarks } : {}) },
      { new: true }
    );
    if (!record) {
      res.status(404).json({ success: false, message: 'Attendance record not found' });
      return;
    }

    const session = await AttendanceSession.findById(record.session);
    if (session) {
      session.updatedAt = new Date();
      await session.save();
    }

    await notifyStudentAttendance(
      record.student.toString(),
      record.status,
      session?.sessionNumber ?? 1
    );

    const io = getSocketServer();
    if (io) {
      io.emit('attendanceUpdated', {
        courseId: record.course.toString(),
        sessionId: record.session.toString(),
        studentId: record.student.toString(),
      });
    }

    res.json({ success: true, record });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update record' });
  }
};
