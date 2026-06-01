import { Request, Response } from 'express';
import { User, Student, Course, LeaveRequest } from '../models';

export const globalSearch = async (req: Request, res: Response): Promise<void> => {
  try {
    const q = (req.query.q as string)?.trim();
    if (!q || q.length < 2) {
      res.json({ success: true, students: [], courses: [], leaves: [], users: [] });
      return;
    }
    const regex = { $regex: q, $options: 'i' };

    const [students, courses, leaves, users] = await Promise.all([
      Student.find({
        $or: [{ fullName: regex }, { registerNumber: regex }],
      })
        .populate('department program')
        .limit(10),
      Course.find({
        $or: [{ courseCode: regex }, { courseName: regex }],
      })
        .limit(10),
      LeaveRequest.find({ reason: regex })
        .populate('student', 'fullName registerNumber')
        .limit(10),
      User.find({ email: regex }).select('-password').limit(10),
    ]);

    res.json({ success: true, students, courses, leaves, users });
  } catch {
    res.status(500).json({ success: false, message: 'Search failed' });
  }
};
