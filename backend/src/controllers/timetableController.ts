import { Request, Response } from 'express';
import { Timetable } from '../models';
import { getStudentProfile, getFacultyProfile } from '../utils/profileHelpers';
import { getSocketServer } from '../services/socketRef';

const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

export const getTimetable = async (req: Request, res: Response): Promise<void> => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.department) filter.department = req.query.department;
    if (req.query.program) filter.program = req.query.program;
    if (req.query.year) filter.year = Number(req.query.year);
    if (req.query.semester) filter.semester = Number(req.query.semester);
    if (req.query.section) filter.section = req.query.section;

    if (Object.keys(filter).length === 0 && req.user) {
      const student = await getStudentProfile(req.user.userId);
      if (student) {
        filter.department = student.department;
        filter.program = student.program;
        filter.year = student.year;
        filter.semester = student.semester;
        filter.section = student.section;
      }
    }

    const timetables = await Timetable.find(filter)
      .populate({ path: 'entries.course', select: 'courseCode courseName' })
      .limit(5);
    res.json({ success: true, timetables });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch timetable' });
  }
};

export const getTodayClasses = async (req: Request, res: Response): Promise<void> => {
  try {
    const today = dayNames[new Date().getDay()];
    const { timetables } = await getTimetableData(req);
    const classes = timetables.flatMap((t) =>
      t.entries
        .filter((e) => e.day === today)
        .map((e) => ({ ...e, section: t.section, year: t.year, semester: t.semester }))
    );
    res.json({ success: true, day: today, classes });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

async function getTimetableData(req: Request) {
  const filter: Record<string, unknown> = {};
  const student = req.user ? await getStudentProfile(req.user.userId) : null;
  if (student) {
    filter.department = student.department;
    filter.program = student.program;
    filter.year = student.year;
    filter.semester = student.semester;
    filter.section = student.section;
  }
  const timetables = await Timetable.find(filter).populate('entries.course');
  return { timetables };
}

export const getCourseTimetable = async (req: Request, res: Response): Promise<void> => {
  try {
    const courseId = req.params.courseId;
    const timetables = await Timetable.find({ 'entries.course': courseId }).populate('entries.course');
    const entries = timetables.flatMap((t) =>
      t.entries.filter((e) => e.course.toString() === courseId)
    );
    res.json({ success: true, entries });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const createTimetable = async (req: Request, res: Response): Promise<void> => {
  try {
    const faculty = await getFacultyProfile(req.user!.userId);
    const timetable = await Timetable.create({
      ...req.body,
      createdBy: faculty?._id,
    });
    getSocketServer()?.emit('timetableUpdated', { timetableId: timetable._id.toString(), action: 'created' });
    res.status(201).json({ success: true, timetable });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to create timetable' });
  }
};

export const updateTimetable = async (req: Request, res: Response): Promise<void> => {
  try {
    const timetable = await Timetable.findByIdAndUpdate(req.params.id, req.body, { new: true });
    getSocketServer()?.emit('timetableUpdated', { timetableId: req.params.id, action: 'updated' });
    res.json({ success: true, timetable });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const deleteTimetable = async (req: Request, res: Response): Promise<void> => {
  try {
    await Timetable.findByIdAndDelete(req.params.id);
    getSocketServer()?.emit('timetableUpdated', { timetableId: req.params.id, action: 'deleted' });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};
