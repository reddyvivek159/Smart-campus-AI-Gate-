import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IStudent extends Document {
  userId: Types.ObjectId;
  fullName: string;
  registerNumber: string;
  department: Types.ObjectId;
  program: Types.ObjectId;
  year: number;
  semester: number;
  section: string;
  parentEmail: string;
  parentPhone: string;
  phone?: string;
  dateOfBirth?: Date;
  profilePhoto?: string;
  mentorId?: Types.ObjectId;
  attendancePercentage: number;
  createdAt: Date;
  updatedAt: Date;
}

const studentSchema = new Schema<IStudent>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    registerNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    program: { type: Schema.Types.ObjectId, ref: 'Program', required: true },
    year: { type: Number, required: true, min: 1, max: 6 },
    semester: { type: Number, required: true, min: 1, max: 12 },
    section: { type: String, required: true, trim: true },
    parentEmail: { type: String, required: true, lowercase: true, trim: true },
    parentPhone: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    dateOfBirth: { type: Date },
    profilePhoto: { type: String },
    mentorId: { type: Schema.Types.ObjectId, ref: 'Mentor' },
    attendancePercentage: { type: Number, default: 100 },
  },
  { timestamps: true }
);

studentSchema.index({ registerNumber: 1 });
studentSchema.index({ department: 1, year: 1, section: 1 });
studentSchema.index({ department: 1, semester: 1 });        // HOD analytics
studentSchema.index({ attendancePercentage: 1 });           // low attendance filter
studentSchema.index({ userId: 1 });                         // profile lookup

export const Student = mongoose.model<IStudent>('Student', studentSchema);
