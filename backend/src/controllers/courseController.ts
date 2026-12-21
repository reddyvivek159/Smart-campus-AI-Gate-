import { Request, Response } from 'express';
import { Course, Faculty, Department, Program, Registration, Student } from '../models';
import { UserRole } from '../types';
import { getFacultyProfile, getStudentProfile } from '../utils/profileHelpers';
import { logAudit } from '../middlewares/auditLog';
import { createNotification } from '../services/notificationService';
import { getSocketServer } from '../services/socketRef';
import { NotificationCategory } from '../types';

export const getCourses = async (req: Request, res: Response): Promise<void> => {
  try {
    const filter: Record<string, unknown> = { isActive: true };
    if (req.query.departmentId) filter.department = req.query.departmentId;
    if (req.query.facultyId) filter.facultyId = req.query.facultyId;

    const courses = await Course.find(filter)
      .populate('department program facultyId')
      .sort({ createdAt: -1 });

    // Attach accurate enrolled / pending counts from Registration collection
    const courseIds = courses.map((c) => c._id);
    const counts = await Registration.aggregate([
      { $match: { course: { $in: courseIds } } },
      {
        $group: {
          _id: { course: '$course', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]);
    const enrolledMap = new Map<string, number>();
    const pendingMap = new Map<string, number>();
    for (const row of counts) {
      const cid = String(row._id.course);
      if (row._id.status === 'approved') enrolledMap.set(cid, row.count);
      if (row._id.status === 'pending') pendingMap.set(cid, row.count);
    }

    const enriched = courses.map((c) => ({
      ...c.toObject(),
      enrolledCount: enrolledMap.get(c._id.toString()) ?? 0,
      pendingCount: pendingMap.get(c._id.toString()) ?? 0,
    }));

    res.json({ success: true, courses: enriched });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch courses' });
  }
};

export const getMyCourses = async (req: Request, res: Response): Promise<void> => {
  try {
    if (req.user?.role === UserRole.FACULTY) {
      const faculty = await getFacultyProfile(req.user.userId);
      if (!faculty) {
        res.status(404).json({ success: false, message: 'Faculty profile not found' });
        return;
      }
      const courses = await Course.find({ facultyId: faculty._id, isActive: true })
        .populate('department program');
      res.json({ success: true, courses });
      return;
    }

    if (req.user?.role === UserRole.STUDENT) {
      const student = await getStudentProfile(req.user.userId);
      if (!student) {
        res.status(404).json({ success: false, message: 'Student profile not found' });
        return;
      }
      const registrations = await Registration.find({
        student: student._id,
        status: 'approved',
      }).populate({
        path: 'course',
        match: { isActive: true },
        populate: [{ path: 'department' }, { path: 'program' }, { path: 'facultyId', select: 'name employeeId' }],
      });
      const courses = registrations
        .map((r) => r.course)
        .filter((c): c is NonNullable<typeof c> => c != null);
      res.json({ success: true, courses });
      return;
    }

    res.json({ success: true, courses: [] });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch courses' });
  }
};

export const getCourseById = async (req: Request, res: Response): Promise<void> => {
  try {
    const course = await Course.findById(req.params.id).populate('department program facultyId');
    if (!course) {
      res.status(404).json({ success: false, message: 'Course not found' });
      return;
    }
    res.json({ success: true, course });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch course' });
  }
};

export const createCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    let facultyId = req.body.facultyId as string | undefined;
    if (req.user!.role === UserRole.FACULTY) {
      const faculty = await getFacultyProfile(req.user!.userId);
      if (!faculty) {
        res.status(404).json({ success: false, message: 'Faculty profile not found' });
        return;
      }
      facultyId = faculty._id.toString();
    } else if (!facultyId) {
      const anyFaculty = await Faculty.findOne();
      if (!anyFaculty) {
        res.status(400).json({ success: false, message: 'Please assign a faculty member to this course' });
        return;
      }
      facultyId = anyFaculty._id.toString();
    }

    const {
      courseCode, courseName, credits, departmentId, programId,
      semester, year, section, description,
      courseType, subjectCategory, courseCategory,
    } = req.body;

    const course = await Course.create({
      courseCode: courseCode.toUpperCase(),
      courseName,
      credits,
      department: departmentId,
      program: programId,
      semester,
      year,
      section,
      description,
      courseType:      courseType      || undefined,
      subjectCategory: subjectCategory || undefined,
      courseCategory:  courseCategory  || undefined,
      facultyId,
    });

    await logAudit(req, 'Course created', 'course', course._id.toString());
    const populated = await Course.findById(course._id).populate('department program facultyId');
    getSocketServer()?.emit('coursesUpdated', { courseId: course._id.toString(), action: 'created' });
    res.status(201).json({ success: true, message: 'Course created', course: populated });
  } catch (error) {
    console.error('createCourse:', error);
    const mongoErr = error as { code?: number };
    if (mongoErr.code === 11000) {
      res.status(409).json({
        success: false,
        message: 'A course with this code already exists for this section, year, and semester',
      });
      return;
    }
    res.status(500).json({ success: false, message: 'Failed to create course' });
  }
};

export const updateCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('department program facultyId');
    if (!course) {
      res.status(404).json({ success: false, message: 'Course not found' });
      return;
    }
    getSocketServer()?.emit('coursesUpdated', { courseId: course._id.toString(), action: 'updated' });
    res.json({ success: true, course });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update course' });
  }
};

export const deleteCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    await Course.findByIdAndUpdate(req.params.id, { isActive: false });
    getSocketServer()?.emit('coursesUpdated', { courseId: req.params.id, action: 'deleted' });
    res.json({ success: true, message: 'Course deactivated' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete course' });
  }
};

/** Student registers directly for a course — no slot required */
export const registerForCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await getStudentProfile(req.user!.userId);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    const course = await Course.findById(req.params.id).populate('facultyId');
    if (!course || !course.isActive) {
      res.status(400).json({ success: false, message: 'Course not found or inactive' });
      return;
    }

    // Prevent duplicate pending/approved registrations
    const existing = await Registration.findOne({
      student: student._id,
      course: course._id,
      status: { $in: ['pending', 'approved'] },
    });
    if (existing) {
      res.status(400).json({
        success: false,
        message: existing.status === 'approved'
          ? 'You are already enrolled in this course'
          : 'You already have a pending registration for this course',
      });
      return;
    }

    const reg = await Registration.create({
      student: student._id,
      course: course._id,
      status: 'pending',
    });

    // Notify the course faculty
    const facultyRef = course.facultyId as unknown as { _id?: unknown; userId?: { toString: () => string } };
    const facultyUserId = facultyRef?.userId
      ? facultyRef.userId.toString()
      : (await Faculty.findById(facultyRef?._id ?? course.facultyId))?.userId?.toString();
    if (facultyUserId) {
      await createNotification({
        userId: facultyUserId,
        title: 'New Course Registration',
        message: `${student.fullName} (${student.registerNumber}) has requested to join ${course.courseCode} — ${course.courseName}.`,
        category: NotificationCategory.COURSES,
        link: '/faculty/registrations',
      });
    }

    getSocketServer()?.emit('courseRegistrationCreated', {
      registrationId: reg._id.toString(),
      courseId: course._id.toString(),
      studentId: student._id.toString(),
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      message: 'Registration submitted. Awaiting faculty approval.',
      registration: reg,
    });
  } catch (err) {
    console.error('registerForCourse error:', err);
    const mongoErr = err as { code?: number; message?: string };
    if (mongoErr.code === 11000) {
      res.status(409).json({
        success: false,
        message: 'A registration record already exists for this request.',
      });
      return;
    }
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

/** Faculty gets registrations for their courses; Admin gets ALL registrations */
export const getCourseRegistrations = async (req: Request, res: Response): Promise<void> => {
  try {
    const filter: Record<string, unknown> = {};

    if (req.user!.role === UserRole.ADMIN) {
      if (req.query.courseId) filter.course = req.query.courseId;
    } else {
      const faculty = await getFacultyProfile(req.user!.userId);
      if (!faculty) {
        res.status(404).json({ success: false, message: 'Faculty not found' });
        return;
      }
      const courseIds = await Course.find({ facultyId: faculty._id, isActive: true }).distinct('_id');
      filter.course = req.query.courseId ? req.query.courseId : { $in: courseIds };
    }

    if (req.query.status) filter.status = req.query.status;

    const registrations = await Registration.find(filter)
      .populate('student', 'fullName registerNumber year semester section department program')
      .populate('course', 'courseCode courseName section year semester')
      .sort({ createdAt: -1 });

    res.json({ success: true, registrations });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch registrations' });
  }
};

/** Faculty/Admin reviews (approve/reject) a registration */
export const reviewCourseRegistration = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, remarks } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      res.status(400).json({ success: false, message: 'Status must be approved or rejected' });
      return;
    }

    const faculty = req.user!.role === UserRole.FACULTY ? await getFacultyProfile(req.user!.userId) : null;
    const reg = await Registration.findById(req.params.regId).populate('student');
    if (!reg) {
      res.status(404).json({ success: false, message: 'Registration not found' });
      return;
    }

    const course = await Course.findById(reg.course);
    if (req.user!.role === UserRole.FACULTY && faculty && course && course.facultyId.toString() !== faculty._id.toString()) {
      res.status(403).json({ success: false, message: 'Not authorized' });
      return;
    }

    if (reg.status !== 'pending') {
      res.status(400).json({ success: false, message: 'Registration already reviewed' });
      return;
    }

    reg.status = status;
    reg.remarks = remarks;
    if (faculty) reg.reviewedBy = faculty._id;
    reg.reviewedAt = new Date();
    await reg.save();

    const student = reg.student as typeof Student.prototype & { userId?: { toString: () => string } };
    if (student?.userId) {
      await createNotification({
        userId: student.userId.toString(),
        title: status === 'approved' ? 'Course Registration Approved' : 'Course Registration Rejected',
        message: status === 'approved'
          ? `Your registration for ${course?.courseCode} has been approved.`
          : remarks || `Your registration for ${course?.courseCode} was rejected.`,
        category: NotificationCategory.COURSES,
        link: '/student/courses',
      });
    }

    getSocketServer()?.emit('courseRegistrationUpdated', {
      registrationId: reg._id.toString(),
      courseId: reg.course.toString(),
      studentId: student?._id?.toString(),
      status,
    });

    res.json({ success: true, registration: reg });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to review registration' });
  }
};

/** Student gets their own course registrations */
export const getMyCourseRegistrations = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await getStudentProfile(req.user!.userId);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }
    const registrations = await Registration.find({ student: student._id })
      .populate('course', 'courseCode courseName section year semester courseType')
      .sort({ createdAt: -1 });
    res.json({ success: true, registrations });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch registrations' });
  }
};
