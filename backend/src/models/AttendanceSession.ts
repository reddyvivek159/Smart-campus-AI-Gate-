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

export const AttendanceSession = mongoose.model<IAttendanceSession>('AttendanceSession', attendanceSessionSchema);
