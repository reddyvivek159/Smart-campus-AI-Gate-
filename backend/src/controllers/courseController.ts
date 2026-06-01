import { Request, Response } from 'express';
import { Course, Faculty, Department, Program, Registration } from '../models';
import { UserRole } from '../types';
import { getFacultyProfile, getStudentProfile } from '../utils/profileHelpers';
import { logAudit } from '../middlewares/auditLog';

export const getCourses = async (req: Request, res: Response): Promise<void> => {
  try {
    const filter: Record<string, unknown> = { isActive: true };
    if (req.query.departmentId) filter.department = req.query.departmentId;
    if (req.query.facultyId) filter.facultyId = req.query.facultyId;

    const courses = await Course.find(filter)
      .populate('department program facultyId')
      .sort({ createdAt: -1 });
    res.json({ success: true, courses });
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
    const faculty = await getFacultyProfile(req.user!.userId);
    if (!faculty) {
      res.status(404).json({ success: false, message: 'Faculty profile not found' });
      return;
    }

    const {
      courseCode, courseName, credits, departmentId, programId,
      semester, year, section, description,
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
      facultyId: faculty._id,
    });

    await logAudit(req, 'Course created', 'course', course._id.toString());
    const populated = await Course.findById(course._id).populate('department program facultyId');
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
    res.json({ success: true, course });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update course' });
  }
};

export const deleteCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    await Course.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Course deactivated' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete course' });
  }
};
