import { Request, Response } from 'express';
import {
  LeaveRequest, Student, Faculty, Mentor, Principal, AIReview, User, Course, Registration,
} from '../models';
import {
  LeaveStatus, UserRole, AIRecommendation, NotificationCategory,
} from '../types';
import {
  getStudentProfile, getFacultyProfile, getMentorProfile, getPrincipalProfile,
} from '../utils/profileHelpers';
import { uploadToCloudinary } from '../services/cloudinaryService';
import { analyzeLeaveRequest } from '../services/aiService';
import { createNotification } from '../services/notificationService';
import { sendParentLeaveNotification, sendLeaveApprovalEmail } from '../services/emailService';
import { generateQRPass } from '../services/qrService';
import { logAudit } from '../middlewares/auditLog';

const populateLeave = [
  { path: 'student', populate: ['department', 'program'] },
  { path: 'course', select: 'courseCode courseName section facultyId', populate: { path: 'facultyId', select: 'name employeeId' } },
];

const notifyUser = async (
  userId: string,
  title: string,
  message: string,
  link?: string
): Promise<void> => {
  await createNotification({
    userId,
    title,
    message,
    category: NotificationCategory.LEAVE,
    link,
  });
};

const tryFinalizeLeave = async (
  leave: typeof LeaveRequest.prototype,
  req: Request
): Promise<{ pass: unknown; qrData: string } | null> => {
  if (leave.status === LeaveStatus.APPROVED) return null;
  if (!leave.facultyApproved) return null;
  if (!leave.mentorApproved && !leave.principalApproved) return null;
  const result = await finalizeLeave(leave, req);
  return result ?? null;
};

export const submitLeave = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await getStudentProfile(req.user!.userId);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    let documentUrl: string | undefined;
    let documentPublicId: string | undefined;
    if (req.file) {
      try {
        const up = await uploadToCloudinary(req.file, 'leave-documents');
        documentUrl = up.url;
        documentPublicId = up.publicId;
      } catch (uploadErr) {
        console.error('Leave document upload failed:', uploadErr);
        res.status(400).json({
          success: false,
          message: 'Could not upload document. Submit without attachment or try again.',
        });
        return;
      }
    }

    const fromDate = new Date(req.body.fromDate);
    const toDate = new Date(req.body.toDate);

    // Reject past dates — leave must start today or in the future
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (fromDate < today) {
      res.status(400).json({ success: false, message: 'Cannot apply leave for past dates. From date must be today or a future date.' });
      return;
    }
    if (toDate < fromDate) {
      res.status(400).json({ success: false, message: 'To date must be on or after from date' });
      return;
    }

    // Prevent overlapping leave requests for the same student
    const overlapping = await LeaveRequest.findOne({
      student: student._id,
      status: { $nin: [LeaveStatus.REJECTED] },
      $or: [
        { fromDate: { $lte: toDate }, toDate: { $gte: fromDate } },
      ],
    });
    if (overlapping) {
      res.status(400).json({ success: false, message: 'You already have a leave request overlapping these dates.' });
      return;
    }

    const courseId = req.body.courseId as string;
    const enrollment = await Registration.findOne({
      student: student._id,
      course: courseId,
      status: 'approved',
    });
    if (!enrollment) {
      res.status(400).json({
        success: false,
        message: 'You must be approved for this course before applying for leave',
      });
      return;
    }

    const course = await Course.findById(courseId).populate('facultyId');
    if (!course || !course.isActive) {
      res.status(400).json({ success: false, message: 'Invalid or inactive course' });
      return;
    }

    const leave = await LeaveRequest.create({
      student: student._id,
      course: course._id,
      leaveType: req.body.leaveType,
      reason: req.body.reason,
      fromDate,
      toDate,
      isEmergency: req.body.isEmergency === 'true' || req.body.isEmergency === true,
      documentUrl,
      documentPublicId,
      status: LeaveStatus.PENDING,
    });

    const previousLeaves = await LeaveRequest.countDocuments({ student: student._id });
    const ai = await analyzeLeaveRequest({
      reason: leave.reason,
      leaveType: leave.leaveType,
      fromDate: new Date(leave.fromDate).toISOString(),
      toDate: new Date(leave.toDate).toISOString(),
      isEmergency: leave.isEmergency,
      previousLeaves,
      attendancePercentage: student.attendancePercentage,
      hasDocument: !!documentUrl,
    });

    const review = await AIReview.create({
      leaveRequest: leave._id,
      recommendation: ai.recommendation,
      confidenceScore: ai.confidenceScore,
      explanation: ai.explanation,
      abuseDetected: ai.abuseDetected,
      abuseReasons: ai.abuseReasons,
    });

    leave.aiReviewId = review._id;
    leave.status = LeaveStatus.UNDER_REVIEW;
    await leave.save();

    const courseFaculty = await Faculty.findById(course.facultyId);
    if (courseFaculty?.userId) {
      await notifyUser(
        courseFaculty.userId.toString(),
        'New leave request',
        `${student.fullName} (${student.registerNumber}) applied for ${leave.leaveType} leave in ${course.courseCode}.`,
        '/faculty/leaves'
      );
    }

    res.status(201).json({
      success: true,
      message: 'Leave submitted and AI reviewed',
      leave: await LeaveRequest.findById(leave._id).populate(populateLeave),
      aiReview: review,
    });
  } catch (error) {
    console.error('submitLeave:', error);
    res.status(500).json({ success: false, message: 'Failed to submit leave' });
  }
};

export const getMyLeaves = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await getStudentProfile(req.user!.userId);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }
    const leaves = await LeaveRequest.find({ student: student._id })
      .populate(populateLeave)
      .populate('aiReviewId')
      .sort({ createdAt: -1 });
    res.json({ success: true, leaves });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch leaves' });
  }
};

export const getLeaves = async (req: Request, res: Response): Promise<void> => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.status) filter.status = req.query.status;

    if (req.user?.role === UserRole.STUDENT) {
      const student = await getStudentProfile(req.user.userId);
      if (student) filter.student = student._id;
    }

    if (req.user?.role === UserRole.FACULTY) {
      const faculty = await getFacultyProfile(req.user.userId);
      if (!faculty) {
        res.status(404).json({ success: false, message: 'Faculty not found' });
        return;
      }
      const courseIds = await Course.find({ facultyId: faculty._id }).distinct('_id');
      filter.course = { $in: courseIds };
      filter.status = { $in: [LeaveStatus.PENDING, LeaveStatus.UNDER_REVIEW] };
    }

    const leaves = await LeaveRequest.find(filter)
      .populate(populateLeave)
      .populate('aiReviewId')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, leaves });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch leaves' });
  }
};

export const getLeaveById = async (req: Request, res: Response): Promise<void> => {
  try {
    const leave = await LeaveRequest.findById(req.params.id)
      .populate(populateLeave)
      .populate('aiReviewId');
    if (!leave) {
      res.status(404).json({ success: false, message: 'Leave not found' });
      return;
    }
    res.json({ success: true, leave });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch leave' });
  }
};

const notifyStudent = async (studentId: string, title: string, message: string) => {
  const student = await Student.findById(studentId);
  if (!student) return;
  const user = await User.findById(student.userId);
  if (!user) return;
  await createNotification({
    userId: user._id.toString(),
    title,
    message,
    category: NotificationCategory.LEAVE,
  });
  await sendLeaveApprovalEmail(user.email, student.fullName, message);
};

export const facultyApproveLeave = async (req: Request, res: Response): Promise<void> => {
  try {
    const faculty = await getFacultyProfile(req.user!.userId);
    const leave = await LeaveRequest.findById(req.params.id).populate('student').populate('course');
    if (!leave || !faculty) {
      res.status(404).json({ success: false, message: 'Not found' });
      return;
    }

    const course = await Course.findById(leave.course);
    if (!course || course.facultyId.toString() !== faculty._id.toString()) {
      res.status(403).json({ success: false, message: 'Not the faculty for this course' });
      return;
    }

    if (![LeaveStatus.PENDING, LeaveStatus.UNDER_REVIEW].includes(leave.status as LeaveStatus)) {
      res.status(400).json({ success: false, message: 'Leave is not awaiting faculty approval' });
      return;
    }

    leave.facultyApproved = true;
    leave.facultyApprovedBy = faculty._id;
    leave.status = LeaveStatus.FACULTY_APPROVED;
    await leave.save();

    const student = leave.student as typeof Student.prototype;
    await notifyStudent(
      student._id.toString(),
      'Leave Update',
      `Course faculty approved your leave for ${course.courseCode}. Awaiting mentor or principal approval.`
    );

    if (student.mentorId) {
      const mentor = await Mentor.findById(student.mentorId);
      if (mentor?.userId) {
        await notifyUser(
          mentor.userId.toString(),
          'Leave awaiting your approval',
          `${student.fullName} needs mentor approval for ${course.courseCode} leave.`,
          '/mentor/leaves'
        );
      }
    }

    const principals = await Principal.find();
    await Promise.all(
      principals.map((p) =>
        notifyUser(
          p.userId.toString(),
          'Leave awaiting your approval',
          `${student.fullName} needs principal approval for ${course.courseCode} leave.`,
          '/principal/leaves'
        )
      )
    );

    await logAudit(req, 'Faculty approved leave', 'leave', leave._id.toString());

    const updated = await LeaveRequest.findById(leave._id).populate(populateLeave).populate('aiReviewId');
    res.json({ success: true, message: 'Faculty approval recorded — sent to mentor and principal', leave: updated });
  } catch {
    res.status(500).json({ success: false, message: 'Approval failed' });
  }
};

const finalizeLeave = async (leave: typeof LeaveRequest.prototype, req: Request) => {
  leave.status = LeaveStatus.APPROVED;
  await leave.save();

  const student = await Student.findById(leave.student).populate('department');
  if (!student) return;

  const { pass, qrData } = await generateQRPass(leave._id.toString());

  const user = await User.findById(student.userId);
  if (user) {
    await sendParentLeaveNotification({
      parentEmail: student.parentEmail,
      studentName: student.fullName,
      registerNumber: student.registerNumber,
      reason: leave.reason,
      fromDate: new Date(leave.fromDate).toLocaleDateString(),
      toDate: new Date(leave.toDate).toLocaleDateString(),
      status: 'Approved',
      qrReference: pass._id.toString().slice(-8),
    });
    await createNotification({
      userId: user._id.toString(),
      title: 'Leave Approved',
      message: 'Your leave is fully approved. QR pass is ready.',
      category: NotificationCategory.LEAVE,
      link: `/student/qr-pass`,
    });
  }

  return { pass, qrData };
};

export const mentorApproveLeave = async (req: Request, res: Response): Promise<void> => {
  try {
    const mentor = await getMentorProfile(req.user!.userId);
    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave || !mentor) {
      res.status(404).json({ success: false, message: 'Not found' });
      return;
    }
    if (!leave.facultyApproved) {
      res.status(400).json({ success: false, message: 'Faculty approval required first' });
      return;
    }
    if (leave.status === LeaveStatus.APPROVED) {
      res.status(400).json({ success: false, message: 'Leave already approved' });
      return;
    }
    if (!mentor.assignedStudents.some((id) => id.toString() === leave.student.toString())) {
      res.status(403).json({ success: false, message: 'Student is not assigned to you' });
      return;
    }

    leave.mentorApproved = true;
    leave.mentorApprovedBy = mentor._id;
    await leave.save();

    const finalized = await tryFinalizeLeave(leave, req);
    await logAudit(req, 'Mentor approved leave', 'leave', leave._id.toString());

    const updated = await LeaveRequest.findById(leave._id).populate(populateLeave).populate('aiReviewId');
    res.json({
      success: true,
      message: finalized ? 'Leave fully approved — QR pass generated' : 'Mentor approval recorded',
      leave: updated,
      qrGenerated: !!finalized,
    });
  } catch (error) {
    console.error('mentorApprove:', error);
    res.status(500).json({ success: false, message: 'Approval failed' });
  }
};

export const principalApproveLeave = async (req: Request, res: Response): Promise<void> => {
  try {
    const principal = await getPrincipalProfile(req.user!.userId);
    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave || !principal) {
      res.status(404).json({ success: false, message: 'Not found' });
      return;
    }
    if (!leave.facultyApproved) {
      res.status(400).json({ success: false, message: 'Faculty approval required first' });
      return;
    }
    if (leave.status === LeaveStatus.APPROVED) {
      res.status(400).json({ success: false, message: 'Leave already approved' });
      return;
    }

    leave.principalApproved = true;
    leave.principalApprovedBy = principal._id;
    await leave.save();

    const finalized = await tryFinalizeLeave(leave, req);
    await logAudit(req, 'Principal approved leave', 'leave', leave._id.toString());

    const updated = await LeaveRequest.findById(leave._id).populate(populateLeave).populate('aiReviewId');
    res.json({
      success: true,
      message: finalized ? 'Leave fully approved — QR pass generated' : 'Principal approval recorded',
      leave: updated,
      qrGenerated: !!finalized,
    });
  } catch (error) {
    console.error('principalApprove:', error);
    res.status(500).json({ success: false, message: 'Approval failed' });
  }
};

export const rejectLeave = async (req: Request, res: Response): Promise<void> => {
  try {
    const { rejectionReason, reason } = req.body;
    const rejectReason = rejectionReason || reason;
    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) {
      res.status(404).json({ success: false, message: 'Leave not found' });
      return;
    }

    if (req.user?.role === UserRole.FACULTY) {
      const faculty = await getFacultyProfile(req.user.userId);
      const course = await Course.findById(leave.course);
      if (!faculty || !course || course.facultyId.toString() !== faculty._id.toString()) {
        res.status(403).json({ success: false, message: 'Not authorized to reject this leave' });
        return;
      }
    }

    if (req.user?.role === UserRole.MENTOR) {
      const mentor = await getMentorProfile(req.user.userId);
      if (!mentor || !mentor.assignedStudents.some((id) => id.toString() === leave.student.toString())) {
        res.status(403).json({ success: false, message: 'Not authorized to reject this leave' });
        return;
      }
      if (!leave.facultyApproved) {
        res.status(400).json({ success: false, message: 'Faculty approval required first' });
        return;
      }
    }

    if (leave.status === LeaveStatus.APPROVED) {
      res.status(400).json({ success: false, message: 'Cannot reject an approved leave' });
      return;
    }

    leave.status = LeaveStatus.REJECTED;
    leave.rejectionReason = rejectReason;
    leave.rejectedBy = req.user?.userId as unknown as typeof leave.rejectedBy;
    await leave.save();
    await notifyStudent(leave.student.toString(), 'Leave Rejected', rejectReason);
    await logAudit(req, 'Leave rejected', 'leave', leave._id.toString());
    res.json({ success: true, message: 'Leave rejected', leave });
  } catch {
    res.status(500).json({ success: false, message: 'Rejection failed' });
  }
};
