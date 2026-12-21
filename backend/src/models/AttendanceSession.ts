import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAttendanceSession extends Document {
  course: Types.ObjectId;
  faculty: Types.ObjectId;
  sessionDate: Date;
  sessionNumber: number;
  topic?: string;
  totalStudents: number;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSessionSchema = new Schema<IAttendanceSession>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    faculty: { type: Schema.Types.ObjectId, ref: 'Faculty', required: true },
    sessionDate: { type: Date, required: true },
    sessionNumber: { type: Number, required: true },
    topic: { type: String },
    totalStudents: { type: Number, default: 0 },
  },
  { timestamps: true }
);

attendanceSessionSchema.index({ course: 1, sessionDate: -1 });   // sessions per course
attendanceSessionSchema.index({ faculty: 1, createdAt: -1 });    // faculty today activity
attendanceSessionSchema.index({ course: 1, faculty: 1 });        // ownership check

export const AttendanceSession = mongoose.model<IAttendanceSession>('AttendanceSession', attendanceSessionSchema);
