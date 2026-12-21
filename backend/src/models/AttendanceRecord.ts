import mongoose, { Schema, Document, Types } from 'mongoose';
import { AttendanceStatus } from '../types';

export interface IAttendanceRecord extends Document {
  session: Types.ObjectId;
  student: Types.ObjectId;
  course: Types.ObjectId;
  status: AttendanceStatus;
  markedBy: Types.ObjectId;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceRecordSchema = new Schema<IAttendanceRecord>(
  {
    session: { type: Schema.Types.ObjectId, ref: 'AttendanceSession', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    status: { type: String, enum: Object.values(AttendanceStatus), required: true },
    markedBy: { type: Schema.Types.ObjectId, ref: 'Faculty', required: true },
    remarks: { type: String },
  },
  { timestamps: true }
);

attendanceRecordSchema.index({ session: 1, student: 1 }, { unique: true });
attendanceRecordSchema.index({ student: 1, course: 1 });    // course attendance summary
attendanceRecordSchema.index({ course: 1, status: 1 });     // status filter per course
attendanceRecordSchema.index({ student: 1, status: 1 });    // student attendance %
attendanceRecordSchema.index({ createdAt: -1 });            // date range queries

export const AttendanceRecord = mongoose.model<IAttendanceRecord>('AttendanceRecord', attendanceRecordSchema);
