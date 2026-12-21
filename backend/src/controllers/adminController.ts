import { Request, Response } from 'express';
import { User, Student, Faculty, Mentor, HOD, Principal, Security, Admin, AuditLog, Course, Registration, LeaveRequest } from '../models';
import { UserRole, UserStatus, LeaveStatus } from '../types';
import { logAudit } from '../middlewares/auditLog';
import { paginate } from '../utils/helpers';

const profileByRole = async (user: typeof User.prototype) => {
  switch (user.role) {
    case UserRole.STUDENT:
      return Student.findOne({ userId: user._id }).populate('department program');
    case UserRole.FACULTY:
      return Faculty.findOne({ userId: user._id }).populate('department');
    case UserRole.MENTOR:
      return Mentor.findOne({ userId: user._id }).populate('department');
    case UserRole.HOD:
      return HOD.findOne({ userId: user._id }).populate('department');
    case UserRole.PRINCIPAL:
      return Principal.findOne({ userId: user._id });
    case UserRole.SECURITY:
      return Security.findOne({ userId: user._id });
    case UserRole.ADMIN:
      return Admin.findOne({ userId: user._id });
    default:
      return null;
  }
};

export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const role = req.query.role as string;
    const status = req.query.status as string;
    const search = req.query.search as string;

    const filter: Record<string, unknown> = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    if (search) {
      const regex = { $regex: search, $options: 'i' };
      // Search profiles (Student, Faculty, etc.) for name/ID matches, then match their User IDs
      const profileCollections = [Student, Faculty, Mentor, HOD, Principal, Security, Admin];
      const matchedUserIdSets = await Promise.all(
        profileCollections.map((Model) =>
          (Model as typeof Student).find({
            $or: [{ fullName: regex }, { name: regex }, { registerNumber: regex }, { employeeId: regex }],
          }).distinct('userId')
        )
      );
      const matchedUserIds = ([] as unknown[]).concat(...matchedUserIdSets);
      filter.$or = [
        { email: regex },
        { _id: { $in: matchedUserIds } },
      ];
    }

    const { skip, limit: lim } = paginate(page, limit);
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(lim).select('-password'),
      User.countDocuments(filter),
    ]);

    const usersWithProfiles = await Promise.all(
      users.map(async (user) => ({
        id: user._id,
        email: user.email,
        role: user.role,
        status: user.status,
        isEmailVerified: user.isEmailVerified,
        isParentEmailVerified: user.isParentEmailVerified,
        createdAt: user.createdAt,
        profile: await profileByRole(user),
      }))
    );

    res.json({
      success: true,
      users: usersWithProfiles,
      pagination: { page, limit: lim, total, pages: Math.ceil(total / lim) },
    });
  } catch (error) {
    console.error('getUsers error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
};

export const getUserById = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }
    const profile = await profileByRole(user);
    res.json({ success: true, user: { ...user.toObject(), profile } });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
};

export const updateUserStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.body as { status: UserStatus };
    if (!Object.values(UserStatus).includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid status' });
      return;
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    if (user.role === UserRole.ADMIN && req.user?.userId === user._id.toString() && status !== UserStatus.ACTIVE) {
      res.status(400).json({ success: false, message: 'Cannot deactivate your own admin account' });
      return;
    }

    user.status = status;
    // When activating an account, clear any login lock so the user isn't stuck
    if (status === UserStatus.ACTIVE) {
      user.lockUntil = undefined;
      user.loginAttempts = 0;
    }
    await user.save();

    await logAudit(req, `User status changed to ${status}`, 'user', user._id.toString(), { status });

    res.json({
      success: true,
      message: `User ${status === UserStatus.ACTIVE ? 'activated' : status === UserStatus.INACTIVE ? 'deactivated' : 'updated'} successfully`,
      user: { id: user._id, email: user.email, role: user.role, status: user.status },
    });
  } catch (error) {
    console.error('updateUserStatus error:', error);
    res.status(500).json({ success: false, message: 'Failed to update user status' });
  }
};

export const activateUser = async (req: Request, res: Response): Promise<void> => {
  req.body.status = UserStatus.ACTIVE;
  return updateUserStatus(req, res);
};

export const deactivateUser = async (req: Request, res: Response): Promise<void> => {
  req.body.status = UserStatus.INACTIVE;
  return updateUserStatus(req, res);
};

export const suspendUser = async (req: Request, res: Response): Promise<void> => {
  req.body.status = UserStatus.SUSPENDED;
  return updateUserStatus(req, res);
};

export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    if (user.role === UserRole.ADMIN) {
      res.status(400).json({ success: false, message: 'Cannot delete admin accounts via API' });
      return;
    }

    await User.findByIdAndDelete(user._id);
    await logAudit(req, 'User deleted', 'user', user._id.toString());

    res.json({ success: true, message: 'User deleted successfully' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
};

export const resetUserPassword = async (req: Request, res: Response): Promise<void> => {
  res.status(501).json({ success: false, message: 'Use forgot-password flow or implement admin reset' });
};

export const changeUserRole = async (req: Request, res: Response): Promise<void> => {
  res.status(501).json({ success: false, message: 'Role change not implemented' });
};

export const transferDepartment = async (req: Request, res: Response): Promise<void> => {
  res.status(501).json({ success: false, message: 'Transfer not implemented' });
};

export const getAuditLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit);
    res.json({ success: true, logs });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch audit logs' });
  }
};

export const getDashboardStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalFaculty,
      pendingUsers,
      pendingLeaves,
      totalCourses,
      pendingRegistrations,
      approvedRegistrations,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: UserRole.STUDENT }),
      User.countDocuments({ role: UserRole.FACULTY }),
      User.countDocuments({ status: UserStatus.PENDING }),
      LeaveRequest.countDocuments({
        status: { $in: [LeaveStatus.PENDING, LeaveStatus.UNDER_REVIEW, LeaveStatus.FACULTY_APPROVED, LeaveStatus.MENTOR_APPROVED] },
      }),
      Course.countDocuments({ isActive: true }),
      Registration.countDocuments({ status: 'pending' }),
      Registration.countDocuments({ status: 'approved' }),
    ]);

    res.json({
      success: true,
      totalUsers,
      totalStudents,
      totalFaculty,
      pendingLeaves,
      pendingUsers,
      totalCourses,
      pendingRegistrations,
      approvedRegistrations,
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
};

// Aliases for route compatibility
export const getAllUsers = getUsers;

export const getMentors = async (_req: Request, res: Response): Promise<void> => {
  try {
    // Only return mentors whose user account is active
    const activeMentorUsers = await User.find({
      role: UserRole.MENTOR,
      status: UserStatus.ACTIVE,
    }).distinct('_id');

    const mentors = await Mentor.find({ userId: { $in: activeMentorUsers } })
      .populate('department', 'name code')
      .sort({ name: 1 });

    const list = mentors.map((m) => ({
      _id: m._id,
      name: m.name,
      employeeId: m.employeeId,
      department: m.department,
      assignedCount: m.assignedStudents.length,
    }));
    res.json({ success: true, mentors: list });
  } catch (err) {
    console.error('getMentors:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch mentors' });
  }
};

export const getMentorAssignments = async (req: Request, res: Response): Promise<void> => {
  try {
    const mentor = await Mentor.findById(req.params.mentorId).populate('department', 'name code');
    if (!mentor) {
      res.status(404).json({ success: false, message: 'Mentor not found' });
      return;
    }

    const assignedStudents = await Student.find({ _id: { $in: mentor.assignedStudents } })
      .populate('program', 'name')
      .sort({ registerNumber: 1 });

    const availableStudents = await Student.find({
      department: mentor.department,
      _id: { $nin: mentor.assignedStudents },
    })
      .populate('program', 'name')
      .sort({ registerNumber: 1 })
      .limit(200);

    res.json({
      success: true,
      mentor: {
        _id: mentor._id,
        name: mentor.name,
        employeeId: mentor.employeeId,
        department: mentor.department,
      },
      assignedStudents,
      availableStudents,
    });
  } catch (error) {
    console.error('getMentorAssignments:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch assignments' });
  }
};

export const updateMentorAssignments = async (req: Request, res: Response): Promise<void> => {
  try {
    const mentor = await Mentor.findById(req.params.mentorId);
    if (!mentor) {
      res.status(404).json({ success: false, message: 'Mentor not found' });
      return;
    }

    const studentIds: string[] = Array.isArray(req.body.studentIds) ? req.body.studentIds : [];
    const validStudents = await Student.find({
      _id: { $in: studentIds },
      department: mentor.department,
    }).distinct('_id');

    const validIdStrings = validStudents.map((id) => id.toString());
    const previousIds = mentor.assignedStudents.map((id) => id.toString());
    const removedIds = previousIds.filter((id) => !validIdStrings.includes(id));

    await Student.updateMany({ _id: { $in: removedIds } }, { $unset: { mentorId: 1 } });

    for (const sid of validIdStrings) {
      await Mentor.updateMany(
        { assignedStudents: sid, _id: { $ne: mentor._id } },
        { $pull: { assignedStudents: sid } }
      );
    }

    mentor.assignedStudents = validStudents as typeof mentor.assignedStudents;
    await mentor.save();

    await Student.updateMany(
      { _id: { $in: validStudents } },
      { mentorId: mentor._id }
    );

    await logAudit(req, 'Updated mentor student assignments', 'mentor', mentor._id.toString(), {
      studentCount: validIdStrings.length,
    });

    const assignedStudents = await Student.find({ _id: { $in: mentor.assignedStudents } })
      .populate('program', 'name');

    res.json({
      success: true,
      message: `${validIdStrings.length} student(s) assigned to mentor`,
      assignedStudents,
    });
  } catch (error) {
    console.error('updateMentorAssignments:', error);
    res.status(500).json({ success: false, message: 'Failed to update assignments' });
  }
};
