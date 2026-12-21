import { Request, Response } from 'express';
import {
  CourseSlot, Registration, Course, Student, Faculty,
} from '../models';
import { SlotStatus, UserRole } from '../types';
import { getFacultyProfile, getStudentProfile } from '../utils/profileHelpers';
import { createNotification } from '../services/notificationService';
import { getSocketServer } from '../services/socketRef';
import { NotificationCategory } from '../types';

export const getSlots = async (req: Request, res: Response): Promise<void> => {
  try {
    const slots = await CourseSlot.find()
      .populate({ path: 'course', populate: ['department', 'facultyId'] })
      .sort({ createdAt: -1 });
    res.json({ success: true, slots });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch slots' });
  }
};

export const getSlotById = async (req: Request, res: Response): Promise<void> => {
  try {
    const slot = await CourseSlot.findById(req.params.id).populate('course');
    if (!slot) {
      res.status(404).json({ success: false, message: 'Slot not found' });
      return;
    }
    res.json({ success: true, slot });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch slot' });
  }
};

export const createSlot = async (req: Request, res: Response): Promise<void> => {
  try {
    const faculty = await getFacultyProfile(req.user!.userId);
    const { slotName, courseId, capacity, registrationStartDate, registrationEndDate } = req.body;

    if (!slotName?.trim()) {
      res.status(400).json({ success: false, message: 'Slot name is required' });
      return;
    }
    if (!courseId) {
      res.status(400).json({ success: false, message: 'Course is required' });
      return;
    }
    if (!registrationStartDate || !registrationEndDate) {
      res.status(400).json({ success: false, message: 'Registration start and end dates are required' });
      return;
    }

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ success: false, message: 'Course not found' });
      return;
    }
    if (faculty && course.facultyId.toString() !== faculty._id.toString()) {
      res.status(403).json({ success: false, message: 'You can only create slots for your own courses' });
      return;
    }

    const start = new Date(registrationStartDate);
    const end = new Date(registrationEndDate);
    end.setHours(23, 59, 59, 999);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      res.status(400).json({ success: false, message: 'Invalid registration dates' });
      return;
    }
    if (end < start) {
      res.status(400).json({ success: false, message: 'Registration end date must be on or after start date' });
      return;
    }

    // Reject registration windows entirely in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (end < today) {
      res.status(400).json({ success: false, message: 'Registration end date cannot be in the past' });
      return;
    }

    const slot = await CourseSlot.create({
      slotName: slotName.trim(),
      course: courseId,
      capacity: Math.max(1, Number(capacity) || 60),
      registrationStartDate: start,
      registrationEndDate: end,
      status: SlotStatus.OPEN,
    });
    const populated = await CourseSlot.findById(slot._id).populate('course');
    res.status(201).json({ success: true, slot: populated });
  } catch (error) {
    console.error('createSlot:', error);
    res.status(500).json({ success: false, message: 'Failed to create slot' });
  }
};

export const updateSlot = async (req: Request, res: Response): Promise<void> => {
  try {
    const slot = await CourseSlot.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate('course');
    res.json({ success: true, slot });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update slot' });
  }
};

export const deleteSlot = async (req: Request, res: Response): Promise<void> => {
  try {
    await CourseSlot.findByIdAndUpdate(req.params.id, { status: SlotStatus.CLOSED });
    res.json({ success: true, message: 'Slot closed' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete slot' });
  }
};

export const registerForSlot = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await getStudentProfile(req.user!.userId);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student profile not found' });
      return;
    }

    const slot = await CourseSlot.findById(req.params.id);
    if (!slot || slot.status !== SlotStatus.OPEN) {
      res.status(400).json({ success: false, message: 'Slot not available' });
      return;
    }

    const now = new Date();
    if (now < slot.registrationStartDate || now > slot.registrationEndDate) {
      res.status(400).json({ success: false, message: 'Registration period closed' });
      return;
    }

    if (slot.enrolled >= slot.capacity) {
      res.status(400).json({ success: false, message: 'Slot is full' });
      return;
    }

    const existing = await Registration.findOne({ student: student._id, slot: slot._id });
    if (existing) {
      res.status(400).json({ success: false, message: 'Already registered for this slot' });
      return;
    }

    const reg = await Registration.create({
      student: student._id,
      slot: slot._id,
      course: slot.course,
      status: 'pending',
    });

    getSocketServer()?.emit('courseRegistrationCreated', {
      registrationId: reg._id.toString(),
      courseId: slot.course.toString(),
      studentId: student._id.toString(),
      status: 'pending',
    });

    res.status(201).json({ success: true, message: 'Registration submitted for approval', registration: reg });
  } catch {
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

export const getMyRegistrations = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await getStudentProfile(req.user!.userId);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }
    const registrations = await Registration.find({ student: student._id })
      .populate({ path: 'slot', populate: 'course' })
      .populate('course');
    res.json({ success: true, registrations });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch registrations' });
  }
};

export const getFacultyRegistrations = async (req: Request, res: Response): Promise<void> => {
  try {
    const faculty = await getFacultyProfile(req.user!.userId);
    if (!faculty) {
      res.status(404).json({ success: false, message: 'Faculty profile not found' });
      return;
    }

    const courseIds = await Course.find({ facultyId: faculty._id, isActive: true }).distinct('_id');
    const slotIds = await CourseSlot.find({ course: { $in: courseIds } }).distinct('_id');

    const filter: Record<string, unknown> = { slot: { $in: slotIds } };
    if (req.query.status) filter.status = req.query.status;

    const registrations = await Registration.find(filter)
      .populate('student', 'fullName registerNumber year semester section department program')
      .populate({ path: 'slot', select: 'slotName capacity enrolled status' })
      .populate('course', 'courseCode courseName')
      .sort({ createdAt: -1 });

    res.json({ success: true, registrations });
  } catch (error) {
    console.error('getFacultyRegistrations:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch registrations' });
  }
};

export const reviewRegistration = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, remarks } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      res.status(400).json({ success: false, message: 'Status must be approved or rejected' });
      return;
    }

    const faculty = await getFacultyProfile(req.user!.userId);
    const reg = await Registration.findById(req.params.id).populate('student');
    if (!reg) {
      res.status(404).json({ success: false, message: 'Registration not found' });
      return;
    }

    const course = await Course.findById(reg.course);
    if (faculty && course && course.facultyId.toString() !== faculty._id.toString()) {
      res.status(403).json({ success: false, message: 'Not authorized to review this registration' });
      return;
    }

    if (reg.status !== 'pending') {
      res.status(400).json({ success: false, message: 'Registration already reviewed' });
      return;
    }

    reg.status = status;
    reg.remarks = remarks;
    reg.reviewedBy = faculty?._id;
    reg.reviewedAt = new Date();
    await reg.save();

    const student = reg.student as typeof Student.prototype & { userId?: { toString: () => string } };

    if (status === 'approved') {
      const slot = await CourseSlot.findById(reg.slot);
      if (slot) {
        if (slot.enrolled >= slot.capacity) {
          reg.status = 'pending';
          await reg.save();
          res.status(400).json({ success: false, message: 'Slot is full' });
          return;
        }
        slot.enrolled += 1;
        if (slot.enrolled >= slot.capacity) slot.status = SlotStatus.FULL;
        await slot.save();
      }
      if (student?.userId) {
        await createNotification({
          userId: student.userId.toString(),
          title: 'Course Registration Approved',
          message: 'Your course slot registration was approved.',
          category: NotificationCategory.COURSES,
        });
      }
    } else if (student?.userId) {
      await createNotification({
        userId: student.userId.toString(),
        title: 'Course Registration Rejected',
        message: remarks || 'Your course slot registration was rejected.',
        category: NotificationCategory.COURSES,
      });
    }

    getSocketServer()?.emit('courseRegistrationUpdated', {
      registrationId: reg._id.toString(),
      courseId: reg.course.toString(),
      studentId: student?._id?.toString(),
      status,
    });

    res.json({ success: true, registration: reg });
  } catch (error) {
    console.error('reviewRegistration:', error);
    res.status(500).json({ success: false, message: 'Failed to review registration' });
  }
};
